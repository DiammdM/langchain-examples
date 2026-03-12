import { MemorySaver } from "@langchain/langgraph";
import { ChatOllama } from "@langchain/ollama";
import {
  createAgent,
  createMiddleware,
  dynamicSystemPromptMiddleware,
  tool,
} from "langchain";
import * as z from "zod";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const checkpointer = new MemorySaver();

const config = {
  configurable: { thread_id: "1" },
};

const getWeather = tool(
  async ({ city }) => {
    return `The weather in ${city} is always sunny!`;
  },
  {
    name: "get_weather",
    description: "Get user info",
    schema: z.object({
      city: z.string(),
    }),
  },
);

const stateSchema = z.object({
  userName: z.string(),
});

const promptMiddleware = createMiddleware({
  name: "PromptUseMemory",
  stateSchema,
  wrapModelCall: async (request, handler) => {
    return handler({
      ...request,
      systemPrompt: `You are a helpful assistant. Address the user as ${request.state.userName}.`,
    });
  },
});

const agent = createAgent({
  model,
  tools: [getWeather],
  checkpointer,
  stateSchema,
  middleware: [promptMiddleware],
});

// const result = await agent.invoke(
//   {
//     messages: [{ role: "user", content: "What is the weather in SF?" }],
//     userName: "John Smith",
//   },
//   config,
// );
const result = await agent.invoke(
  {
    messages: [{ role: "user", content: "Who am I?" }],
    userName: "John Smith",
  },
  config,
);

for (const message of result.messages) {
  console.log(message);
}
