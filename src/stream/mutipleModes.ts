import { ChatOllama } from "@langchain/ollama";
import { createAgent, tool } from "langchain";
import z from "zod";
import type { LangGraphRunnableConfig } from "@langchain/langgraph";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const getWeather = tool(
  async (input, config: LangGraphRunnableConfig) => {
    // Stream any arbitrary data
    config.writer?.(`Looking up data for city: ${input.city}`);
    // ... fetch city data
    config.writer?.(`Acquired data for city: ${input.city}`);
    return `It's always sunny in ${input.city}!`;
  },
  {
    name: "get_weather",
    description: "Get weather for a given city.",
    schema: z.object({
      city: z.string().describe("The city to get weather for."),
    }),
  },
);

const agent = createAgent({
  model,
  tools: [getWeather],
});

const response = await agent.stream(
  {
    messages: [{ role: "user", content: "what is the weather in sf" }],
  },
  {
    streamMode: ["updates", "messages", "custom"],
  },
);

for await (const [streamMode, chunk] of response) {
  console.log(`${streamMode}: ${JSON.stringify(chunk, null, 2)}`);
}
