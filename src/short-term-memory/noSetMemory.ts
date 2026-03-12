import { ChatOllama } from "@langchain/ollama";
import { createAgent, HumanMessage } from "langchain";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const agent = createAgent({
  model,
  tools: [],
});

await agent.invoke({ messages: new HumanMessage("h1! I am Bob") });

const result = await agent.invoke({
  messages: new HumanMessage("what's my name?"),
});

console.log(result);
