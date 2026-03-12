import { ChatOllama } from "@langchain/ollama";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const responses = await model.batch(
  [
    "Why do parrots have colorful feathers?",
    "How do airplanes fly?",
    "What is quantum computing?",
    "Why do parrots have colorful feathers?",
    "How do airplanes fly?",
    "What is quantum computing?",
  ],
  {
    maxConcurrency: 3, // Limit to 5 parallel calls
  },
);

for (const response of responses) {
  console.log(response.text);
  console.log(
    "------------------------------------------------------------------------------------------",
  );
}
