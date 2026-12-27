// agent.ts

// IMPORTANT - Add your API keys here
//process.env.GOOGLE_API_KEY = "sk-...";
//process.env.TAVILY_API_KEY = "tvly-...";

import "dotenv/config";
import { TavilySearch } from "@langchain/tavily";
import { MemorySaver } from "@langchain/langgraph";
import { HumanMessage } from "@langchain/core/messages";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// 1. Define Tools
const agentTools = [new TavilySearch({ maxResults: 3 })];

// 2. Choose your LLM model
const agentModel = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  temperature:1.0,
});

// 3. Initialize memory
const agentCheckpointer = new MemorySaver();

// 4. Create the ReAct Agent
const agent = createReactAgent({
  llm: agentModel,
  tools: agentTools,
  checkpointSaver: agentCheckpointer,
});

// 5. Use the Agent
async function main() {
  const agentFinalState = await agent.invoke(
    { messages: [new HumanMessage("what is the current weather in sf")] },
    { configurable: { thread_id: "42" } },
  );

  console.log(
    agentFinalState.messages[agentFinalState.messages.length - 1].content,
  );

  const agentNextState = await agent.invoke(
    { messages: [new HumanMessage("what about ny")] },
    { configurable: { thread_id: "42" } },
  );

  console.log(
    agentNextState.messages[agentNextState.messages.length - 1].content,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
