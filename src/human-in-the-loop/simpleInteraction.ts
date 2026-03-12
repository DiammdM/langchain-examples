import { Command, MemorySaver } from "@langchain/langgraph";
import { ChatOllama } from "@langchain/ollama";
import {
  type HITLRequest,
  type HITLResponse,
  createAgent,
  humanInTheLoopMiddleware,
  tool,
} from "langchain";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import z from "zod";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0.5,
});

const checkpointer = new MemorySaver();

const getWeather = tool((input) => `It's always sunny in ${input.city}!`, {
  name: "get_weather",
  description: "Get the weather for a given city",
  schema: z.object({
    city: z.string().describe("The city to get the weather for"),
  }),
});

const agent = createAgent({
  model,
  tools: [getWeather],
  checkpointer,
  middleware: [
    humanInTheLoopMiddleware({
      interruptOn: {
        write_file: true, // All decisions (approve, edit, reject) allowed
        execute_sql: {
          allowedDecisions: ["approve", "reject"],
          // No editing allowed
          description: "🚨 SQL execution requires DBA approval",
        },
        get_weather: {
          allowedDecisions: ["approve", "reject"],
          description: "Query weather requires approval",
        },
        // Safe operation, no approval needed
        read_data: false,
      },
      descriptionPrefix: "Tool execution pending approval",
    }),
  ],
});

const config = {
  configurable: { thread_id: "1" },
};

function isInterruptedResult(value: unknown): value is { __interrupt__: Array<{ value: HITLRequest }> } {
  return (
    typeof value === "object" &&
    value !== null &&
    "__interrupt__" in value &&
    Array.isArray((value as { __interrupt__: unknown }).__interrupt__) &&
    (value as { __interrupt__: unknown[] }).__interrupt__.length > 0
  );
}

async function askDecision(
  promptText: string,
  allowedDecisions: string[],
  rl: ReturnType<typeof createInterface>,
): Promise<"approve" | "reject"> {
  const hint = `可选: ${allowedDecisions.join("/")}`;
  while (true) {
    const answer = (await rl.question(`${promptText} (${hint}): `)).trim().toLowerCase();

    if (["approve", "a", "yes", "y", "同意", "通过"].includes(answer) && allowedDecisions.includes("approve")) {
      return "approve";
    }

    if (["reject", "r", "no", "n", "拒绝"].includes(answer) && allowedDecisions.includes("reject")) {
      return "reject";
    }

    console.log("输入无效，请输入 approve/a/同意 或 reject/r/拒绝。");
  }
}

async function collectHumanDecisions(hitlRequest: HITLRequest, rl: ReturnType<typeof createInterface>): Promise<HITLResponse> {
  const decisions: HITLResponse["decisions"] = [];

  for (const action of hitlRequest.actionRequests) {
    const reviewConfig = hitlRequest.reviewConfigs.find((configItem) => configItem.actionName === action.name);
    const allowedDecisions = reviewConfig?.allowedDecisions ?? ["approve", "reject"];
    const description = action.description ?? `工具调用待审批: ${action.name}`;

    console.log("\n================ HITL 审批 =================");
    console.log(`工具: ${action.name}`);
    console.log(`参数: ${JSON.stringify(action.args, null, 2)}`);
    console.log(`说明: ${description}`);

    const decisionType = await askDecision("请输入你的决策", allowedDecisions, rl);
    if (decisionType === "approve") {
      decisions.push({ type: "approve" });
    } else {
      decisions.push({ type: "reject", message: "Rejected by human reviewer from terminal input." });
    }
  }

  return { decisions };
}

async function main(): Promise<void> {
  const rl = createInterface({ input, output });

  try {
    let response = await agent.invoke(
      {
        messages: [{ role: "user", content: "What's the weather in NY?" }],
      } as any,
      config,
    );

    while (isInterruptedResult(response)) {
      const hitlRequest = response.__interrupt__[0]?.value;
      if (!hitlRequest) {
        throw new Error("Interrupted result has no HITL request payload.");
      }

      const resume = await collectHumanDecisions(hitlRequest, rl);
      response = await agent.invoke(new Command({ resume }), config);
    }

    console.log("\n=============== 最终结果 ===============");
    console.log(response);
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error("运行失败:", error);
  process.exit(1);
});
