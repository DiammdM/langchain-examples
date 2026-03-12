import { ChatDeepSeek } from "@langchain/deepseek";
import "dotenv/config";

const model = new ChatDeepSeek({ model: "deepseek-reasoner" });

const response = await model.invoke("Why do parrots have colorful feathers?");
console.log(response);
const reasoningSteps = response.contentBlocks.filter(
  (b) => b.type === "reasoning",
);
console.log(reasoningSteps.map((step) => step.reasoning).join(" "));
