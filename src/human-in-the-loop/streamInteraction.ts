import { Command, MemorySaver } from "@langchain/langgraph";
import { ChatOllama } from "@langchain/ollama";
import {
  createAgent,
  humanInTheLoopMiddleware,
  HumanMessage,
  tool,
} from "langchain";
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

const resposne = await agent.stream(
  {
    messages: new HumanMessage("What's the weather in NY?"),
  },
  { ...config, streamMode: ["updates", "messages"] },
);

for await (const [mode, chunk] of resposne) {
  if (mode === "messages") {
    // LLM token
    const [token, metadata] = chunk;
    if (token.content) {
      process.stdout.write(token.content.toString());
    }
  } else if (mode === "updates") {
    // Check for interrupt
    if ("__interrupt__" in chunk) {
      console.log(`\n\nInterrupt: ${JSON.stringify(chunk.__interrupt__)}`);
    }
  }
}

// Resume with streaming after human decision
for await (const [mode, chunk] of await agent.stream(
  new Command({ resume: { decisions: [{ type: "approve" }] } }),
  { ...config, streamMode: ["updates", "messages"] },
)) {
  if (mode === "messages") {
    const [token, metadata] = chunk;
    if (token.content) {
      process.stdout.write(token.content.toString());
    }
  }
}
