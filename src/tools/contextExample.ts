import { ChatOllama } from "@langchain/ollama";
import { createAgent, tool } from "langchain";
import * as z from "zod";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const getUserName = tool(
  (_, config) => {
    return config.context.user_name;
  },
  {
    name: "get_user_name",
    description: "Get the user's name.",
    schema: z.object({}),
  },
);

const agent = createAgent({
  model,
  tools: [getUserName],
  contextSchema: z.object({
    user_name: z.string(),
  }),
});

const response = await agent.invoke(
  {
    messages: [{ role: "user", content: "What is my name?" }],
  },
  {
    context: { user_name: "John Smith" },
  },
);

console.log(response.messages);
console.log("--------------------------------------------");
console.log(response.messages.at(-1)?.content);
