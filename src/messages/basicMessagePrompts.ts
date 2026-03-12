import { ChatOllama } from "@langchain/ollama";
import { HumanMessage, SystemMessage, AIMessage } from "langchain";

const model = new ChatOllama({ model: "minimax-m2.5:cloud", temperature: 0 });

const messages = [
  new SystemMessage("You are a poetry expert"),
  new HumanMessage("Write a haiku about spring"),
  new AIMessage("Cherry blossoms bloom..."),
];

const response = await model.invoke(messages);

console.log(response);
