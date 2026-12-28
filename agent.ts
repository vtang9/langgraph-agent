// agent.ts

// IMPORTANT - Add your API keys here
//process.env.GOOGLE_API_KEY = "sk-...";
//process.env.TAVILY_API_KEY = "tvly-...";

import "dotenv/config";
import { createInterface } from "node:readline/promises";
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
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let threadId = crypto.randomUUID();

  console.log('Type a message for the agent. Enter "New Thread" to start a new thread, or "exit" or "quit" to stop.');
  console.log(`Thread: ${threadId}`);

  try {
    while (true) {
      const message = (await rl.question("You: ")).trim();

      if (["exit", "quit", "q"].includes(message.toLowerCase())) {
        break;
      }

      if (message.toLowerCase() === "new thread") {
        threadId = crypto.randomUUID();
        console.log(`New thread started: ${threadId}`);
        continue;
      }

      if (!message) {
        continue;
      }

      const state = await agent.invoke(
        { messages: [new HumanMessage(message)] },
        { configurable: { thread_id: threadId } },
      );
      const content = state.messages[state.messages.length - 1].content;

      console.log(
        "Agent:",
        typeof content === "string" ? content : JSON.stringify(content),
      );
    }
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
