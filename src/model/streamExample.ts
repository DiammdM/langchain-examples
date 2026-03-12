import { ChatOllama } from "@langchain/ollama";
import { HumanMessage, SystemMessage } from "langchain";

const modle = new ChatOllama({ model: "minimax-m2.5:cloud", temperature: 0 });

// 设置上下文
const conversation = [
  new SystemMessage(
    "I want to test stream, so you should response more than 300 tokens so that we could see the whole streaming output",
  ),
  new HumanMessage("Explain yourself and how you can do for me?"),
];

// only return a full repsonse
// const response = await modle.invoke(conversation);
// console.log(response);

// response with stream approach
const stream = await modle.stream(conversation);
for await (const chunk of stream) {
  console.log(chunk.text);
}
