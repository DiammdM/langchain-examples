import { MemorySaver } from "@langchain/langgraph";
import { ChatOllama } from "@langchain/ollama";
import { createAgent, HumanMessage } from "langchain";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const checkpointer = new MemorySaver();

const agent = createAgent({
  model,
  tools: [],
  checkpointer,
});

const config = {
  configurable: { thread_id: "1" },
};

await agent.invoke({ messages: new HumanMessage("h1! I am Bob") }, config);

const result = await agent.invoke(
  {
    messages: new HumanMessage("what's my name?"),
  },
  config,
);

console.log(result);
