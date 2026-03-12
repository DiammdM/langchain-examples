import { MongoClient } from "mongodb";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";
import { createAgent, HumanMessage } from "langchain";
import { ChatOllama } from "@langchain/ollama";
import "dotenv/config";

const DBURI = process.env.MONGODB as string;
const client = new MongoClient(DBURI);

await client.connect();

const checkpointer = new MongoDBSaver({
  client,
  dbName: "testdb",
  checkpointCollectionName: "chathistory",
});

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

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

// console.log(result);

// print checkpointer
// ---------------------------------
const tuple = await checkpointer.getTuple(config);
console.dir(tuple, { depth: null });

const checkpoint = await checkpointer.get(config);
console.dir(checkpoint, { depth: null });

for await (const item of checkpointer.list(config, { limit: 5 })) {
  console.dir(item, { depth: null });
}
