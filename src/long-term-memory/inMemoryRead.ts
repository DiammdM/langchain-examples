import { ChatOllama } from "@langchain/ollama";
import { createAgent, tool, type ToolRuntime } from "langchain";
import { InMemoryStore } from "@langchain/langgraph";
import * as z from "zod";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0.5,
});

const store = new InMemoryStore();
const contextSchema = z.object({
  userId: z.string(),
});

// load data in advance
await store.put(["users"], "user_123", {
  name: "John Smith",
  language: "English",
});

const getUserInfo = tool(
  async (_, runtime: ToolRuntime<unknown, z.infer<typeof contextSchema>>) => {
    const userId = runtime.context.userId;
    if (!userId) {
      throw new Error("userId is required");
    }

    // @ts-expect-error LangChain v1.2.30 has a known type mismatch for runtime.store in ToolRuntime.
    const userInfo = await runtime.store.get(["users"], userId);
    return userInfo?.value ? JSON.stringify(userInfo.value) : "Unknown user";
  },
  {
    name: "getUserInfo",
    description: "Look up user info by userId from the store.",
    schema: z.object({}),
  },
);

const agent = createAgent({
  model,
  tools: [getUserInfo],
  contextSchema,
  store,
});

// Run the agent
const result = await agent.invoke(
  { messages: [{ role: "user", content: "look up user information" }] } as any,
  { context: { userId: "user_123" } },
);

console.log(result.messages.at(-1)?.content);
