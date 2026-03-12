import { ChatOllama } from "@langchain/ollama";
import { HumanMessage, SystemMessage } from "langchain";

const model = new ChatOllama({ model: "minimax-m2.5:cloud", temperature: 0 });

const basciSystemMsg = new SystemMessage("You are a helpful coding assistant.");

let messages = [
  basciSystemMsg,
  new HumanMessage("How do I create a REST API?"),
];

let response = await model.invoke(messages);
console.log(response.content);

// -----------------------------------------------------------

const systemMsg = new SystemMessage(`
You are a senior TypeScript developer with expertise in web frameworks.
Always provide code examples and explain your reasoning.
Be concise but thorough in your explanations.
`);

messages = [systemMsg, new HumanMessage("How do I create a REST API?")];

response = await model.invoke(messages);
console.log(response.content);
