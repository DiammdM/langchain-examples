import { ChatDeepSeek } from "@langchain/deepseek";
import { ChatOllama } from "@langchain/ollama";
import "dotenv/config";

const modeldeepseek = new ChatDeepSeek({ model: "deepseek-chat" });
console.log(modeldeepseek.profile);

const modelOllama = new ChatOllama({ model: "minimax-m2.5:cloud" });
console.log(modelOllama.profile);
