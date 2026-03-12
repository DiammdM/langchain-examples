import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { ChatOllama } from "@langchain/ollama";
import { createAgent } from "langchain";

const client = new MultiServerMCPClient({
  math: {
    transport: "stdio",
    command: "node",
    args: ["/Users/mengweidong/code/learn/langchain/dist/mcp/MathServer.js"],
  },
  weather: {
    transport: "http",
    url: "http://127.0.0.1:8000/mcp",
  },
});

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const tools = await client.getTools();
const agent = createAgent({ model, tools });

// const mathResponse = await agent.invoke({
//   messages: [{ role: "user", content: "what's (3 + 5) x 12?" }],
// });

// console.log(mathResponse);

const weatherResponse = await agent.invoke({
  messages: [{ role: "user", content: "what is the weather in nyc?" }],
});

console.log(weatherResponse);
