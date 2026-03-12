import { MemorySaver } from "@langchain/langgraph";
import { ChatOllama } from "@langchain/ollama";
import { createAgent, summarizationMiddleware } from "langchain";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0,
});

const checkpointer = new MemorySaver();

const agent = createAgent({
  model,
  tools: [],
  checkpointer,
  middleware: [
    summarizationMiddleware({
      model: model,
      trigger: { tokens: 100 },
      keep: { messages: 2 },
    }),
  ],
});

const config = { configurable: { thread_id: "1" } };
await agent.invoke({ messages: "hi, my name is bob" }, config);
await agent.invoke({ messages: "write a short poem about cats" }, config);
await agent.invoke({ messages: "now do the same but for dogs" }, config);
const finalResponse = await agent.invoke(
  { messages: "what's my name?" },
  config,
);

console.log(finalResponse);

/**
 * 
 * HumanMessage {
      "id": "ec66cf14-6aca-44b9-ad31-4d7deedd2dea",
      "content": "Here is a summary of the conversation to date:\n\nUser's name is Bob. User requested a short poem about cats (which was provided). Now requesting a short poem about dogs in the same style/format.",
      "additional_kwargs": {
        "lc_source": "summarization"
      },
      "response_metadata": {}
    },
  AIMessage {
      "id": "000d5b47-b87c-4328-9a91-40229b9f1067",
      "content": "Here's a short poem about dogs:\n\n**Faithful Heart**\n\nWagging tail at the door,\nA friend forevermore,\nEyes that shine with loyalty,\nThe dog stands faithfully.\n\nA bark, a run, a play,\nThey brighten up the day,\nBy your side through joy and strife,\nThe dog enriches life.\n\n---\n\nHope you enjoyed it! 🐶 Are you more of a cat person or a dog person? Or both like many of us!",
      "name": "model",
      "additional_kwargs": {
        "reasoning_content": "The user wants a short poem about dogs, similar to the one I wrote about cats. I'll write a short poem about dogs with a similar structure and style."
      },
      "usage_metadata": {
        "input_tokens": 180,
        "output_tokens": 128,
        "total_tokens": 308,
        "input_token_details": {},
        "output_token_details": {}
      }
    },
    HumanMessage {
      "id": "d7fe5b1f-9f06-43e9-9cf3-ab931254f66a",
      "content": "what's my name?",
      "additional_kwargs": {},
      "response_metadata": {}
    },
    AIMessage {
      "id": "9f21fa88-c3e3-40a4-b679-b01b4da86ba6",
      "content": "Your name is Bob!",
      "name": "model",
      "additional_kwargs": {
        "reasoning_content": "The user is asking me what their name is. Based on the conversation summary provided at the beginning, the user's name is Bob."
      },
      "usage_metadata": {
        "input_tokens": 188,
        "output_tokens": 34,
        "total_tokens": 222,
        "input_token_details": {},
        "output_token_details": {}
      }
    }
 */
