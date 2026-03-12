import { ChatOllama } from "@langchain/ollama";
import { createAgent, tool } from "langchain";
import z from "zod";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const getWeather = tool(
  async ({ city }) => {
    return `The weather in ${city} is always sunny!`;
  },
  {
    name: "get_weather",
    description: "Get weather for a given city.",
    schema: z.object({
      city: z.string(),
    }),
  },
);

const agent = createAgent({
  model,
  tools: [getWeather],
});

const response = await agent.stream(
  { messages: [{ role: "user", content: "what is the weather in sf" }] },
  { streamMode: "updates" },
);

for await (const chunk of response) {
  const [step, content] = Object.entries(chunk)[0];
  console.log(`step: ${step}`);
  console.log(`content: ${JSON.stringify(content, null, 2)}`);
}
