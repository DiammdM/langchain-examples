import * as z from "zod";
import { ChatOllama } from "@langchain/ollama";
import { createAgent, HumanMessage, tool } from "langchain";
import { InMemoryStore } from "@langchain/langgraph";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0.5,
});

// namespace → key → value
// {
//   "users": {
//     "abc123": {
//       "name": "Foo",
//       "age": 25,
//       "email": "foo@langchain.dev"
//     }
//   }
// }
const store = new InMemoryStore();

const getUserInfo = tool(
  async ({ user_id }) => {
    const value = await store.get(["users"], user_id);
    console.log("get_user_info", user_id, value);
    return value;
  },
  {
    name: "get_user_info",
    description: "Look up user info",
    schema: z.object({
      user_id: z.string(),
    }),
  },
);

// update memory
const saveUserInfo = tool(
  async ({ user_id, name, age, email }) => {
    console.log("save_user_info", user_id, name, age, email);
    await store.put(["users"], user_id, { name, age, email });
    return "Successfully saved user info.";
  },
  {
    name: "save_user_info",
    description: "Save user info.",
    schema: z.object({
      user_id: z.string(),
      name: z.string(),
      age: z.number(),
      email: z.string(),
    }),
  },
);

const agent = createAgent({
  model,
  tools: [getUserInfo, saveUserInfo],
  store,
});

// first session: save user info
await agent.invoke({
  messages: [
    new HumanMessage(
      "Save the following user: userid: abc123, name: Foo, age: 25, email: foo@langchain.dev",
    ),
  ],
});

// second session: get user info
const result = await agent.invoke({
  messages: [new HumanMessage("Get user info for user with id 'abc123'")],
});

// console.log(result);
console.log(result.messages.at(-1)?.content);
