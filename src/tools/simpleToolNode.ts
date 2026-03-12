import { ToolNode } from "@langchain/langgraph/prebuilt";
import { tool } from "@langchain/core/tools";
import * as z from "zod";
import { AIMessage } from "langchain";

/**
 * ToolNode 已经被agent封装了，一般不用底层ToolNode.
 * 对于langgraph，node编程，则需要ToolNode
 */

const search = tool(
  async ({ query }) => {
    return `Results for: ${query}`;
  },
  {
    name: "search",
    description: "Search for information",
    schema: z.object({ query: z.string() }),
  },
);

const calculator = tool(
  async ({ expression }) => {
    // 这里只是演示，真实项目不要直接 eval 用户输入
    return String(eval(expression));
  },
  {
    name: "calculator",
    description: "Evaluate a math expression.",
    schema: z.object({ expression: z.string() }),
  },
);

const toolNode = new ToolNode([search, calculator]);

async function main() {
  // 模拟 “模型已经决定要调用工具”  一般langgraph workflow工作流才做这么底层
  const aiMessage = new AIMessage({
    content: "",
    tool_calls: [
      {
        name: "search",
        args: { query: "LangChain ToolNode" },
        id: "call_1",
        type: "tool_call",
      },
      {
        name: "calculator",
        args: { expression: "2 + 3 * 4" },
        id: "call_2",
        type: "tool_call",
      },
    ],
  });

  // ToolNode 的输入通常是 graph state，至少包含messages
  const result = await toolNode.invoke({
    messages: [aiMessage],
  });

  console.log(JSON.stringify(result, null, 2));
}

main().catch(console.error);
