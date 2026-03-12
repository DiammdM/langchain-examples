import {
  tool,
  createAgent,
  toolStrategy,
  providerStrategy,
  type ToolRuntime,
} from "langchain";
import { ChatOllama } from "@langchain/ollama";
import { MemorySaver } from "@langchain/langgraph";
import * as z from "zod";

const model = new ChatOllama({
  model: "minimax-m2.5:cloud",
  temperature: 0.5,
});

const getWeather = tool((input) => `It's always sunny in ${input.city}!`, {
  name: "get_weather",
  description: "Get the weather for a given city",
  schema: z.object({
    city: z.string().describe("The city to get the weather for"),
  }),
});

type AgentRuntime = ToolRuntime<unknown, { user_id: string }>;

const getUserLocation = tool(
  (_, config: AgentRuntime) => {
    const { user_id } = config.context;
    return user_id === "1" ? "Florida" : "Beijing";
  },
  {
    name: "get_user_location",
    description: "Retrieve user information based on user ID",
  },
);

const systemPrompt = `You are an expert weather forecaster, who speaks in puns.

You have access to two tools:

- get_weather: use this to get the weather for a specific location
- get_user_location: use this to get the user's location

If a user asks you for the weather, make sure you know the location.
If you can tell from the question that they mean wherever they are, use the get_user_location tool to find their location.
The most important thing: in the final answer, always use the extract-* tool to struct the answer to json structure. Although the answer isn't related with weather, noly response to the punny_response field, the weather_conditions is empty
`;

// add memory to agent to maintain state across interactions
const checkpointer = new MemorySaver();

const agent = createAgent({
  model,
  tools: [getWeather, getUserLocation],
  systemPrompt,

  // use a provider strategy if supported by the model
  // responseFormat: providerStrategy(
  //   z.object({
  //     punny_response: z.string(),
  //     weather_conditions: z.string().optional(),
  //   }),
  // ),

  // or enforce a tool strategy (minimax doesn't support native structed output)
  responseFormat: toolStrategy(
    z.object({
      punny_response: z.string(),
      weather_conditions: z.string().optional(),
    }),
  ),
  checkpointer,
});

const config = {
  configurable: { thread_id: "1" },
  context: { user_id: "1" },
};

// -----------------------first question----------------------------
const bjresponse = await agent.invoke(
  {
    messages: [{ role: "user", content: "What's the weather in Beijing?" }],
  },
  config,
);

// console.log(bjresponse);
const answer1 = bjresponse.structuredResponse;
console.log(answer1);
// ------------------------------------------------------------------

// -----------------------second question----------------------------
const localresponse = await agent.invoke(
  {
    messages: [
      {
        role: "user",
        content: "What's the weather outside from my current location?",
      },
    ],
  },
  config,
);

// console.log(localresponse);
const answer2 = localresponse.structuredResponse;
console.log(answer2);

// -------------------------------------------------------------------

// -----------------------contextual question----------------------------
const contextualresponse = await agent.invoke(
  {
    messages: [
      {
        role: "user",
        content: "How many place's weather I asked?",
      },
    ],
  },
  config,
);

// console.log(contextualresponse);
const answer3 = contextualresponse.structuredResponse;
console.log(answer3);
// ----------------------------------------------------------------------
