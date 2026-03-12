import { ChatDeepSeek } from "@langchain/deepseek";
import * as z from "zod";
import "dotenv/config";

// 我使用ollama的 minimax-m2.5:cloud 模型，不支持模型的结构化输出
// 使用deepseek 就可以
const modle = new ChatDeepSeek({ model: "deepseek-chat", temperature: 0 });

const Movie = z.object({
  title: z.string().describe("The title of the movie"),
  year: z.number().describe("The year the movie was released"),
  director: z.string().describe("The director of the movie"),
  rating: z.number().describe("The movie's rating out of 10"),
});

const structModel = modle.withStructuredOutput(Movie);

const response = await structModel.invoke(
  "Provide details about the movie Inception",
);
console.log(response);
