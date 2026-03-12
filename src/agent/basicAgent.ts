import { ChatOllama } from "@langchain/ollama";
import { tool, createAgent } from "langchain";
import * as z from "zod";

const getWeather = tool((input) => `It's always sunny in ${input.city}!`, {
  name: "get_weather",
  description: "Get the weather for a given city",
  schema: z.object({
    city: z.string().describe("The city to get the weather for"),
  }),
});

const llm = new ChatOllama({
  model: "minimax-m2.5:cloud",
});

const agent = createAgent({
  model: llm,
  tools: [getWeather],
});

const result = await agent.invoke({
  messages: [{ role: "user", content: "What's the weather in Beijing?" }],
});

// console.log(result);

const finalAnswer = result.messages.at(-1)?.content;
console.log(finalAnswer);
