# LangGraph ReAct Agent

A LangGraph ReAct agent combines reasoning with action. ReAct means **Reason + Act**: the model reasons about what to do, may call an external tool, and uses the tool's result to continue toward an answer rather than answering in one pass.

This project is a small LangGraph ReAct agent built in [agent.ts](agent.ts). It uses Google Gemini to reason and Tavily to search for current external information. At the terminal, the user can enter messages interactively, and follow-up messages can use the same conversation thread.

## What is a LangGraph ReAct agent?

LangGraph is an agent runtime and low-level orchestration framework for building agents that coordinate models, tools, state, and control flow. LangChain describes LangGraph as balancing agent control with agency: developers can set deterministic structure where needed while allowing the model to decide the next action when appropriate ([LangGraph](https://www.langchain.com/langgraph)).

A ReAct agent is one kind of LangGraph application that uses the ReAct pattern:

1. **Receive:** the agent receives a message or task.
2. **Reason:** the model examines the task, conversation state, and descriptions of available tools.
3. **Act:** if needed, the model selects a tool and supplies tool arguments.
4. **Observe:** LangGraph runs the tool and adds its result to the agent state.
5. **Continue:** the model reasons again using the observation.
6. **Respond:** once the task is sufficiently answered, the model produces the final response.

The key difference from a normal single-prompt model call is that the model can perform intermediate steps instead of returning one answer immediately. For example, a weather question may require search, tool results may be evaluated, and another step may be needed before a final response.

```text
User message
    |
    v
Model reasons
    |
    +-- Enough information --> final answer
    |
    +-- Tool needed --> run tool --> observe result --> model reasons again
```

LangGraph provides the orchestration around this loop. Depending on an application's graph, it can add persisted state and checkpoints, branching, human approval or intervention, retries, streaming, and control over when execution proceeds. This project currently demonstrates the core ReAct tool loop, a shared in-memory thread/checkpoint, and normal model final responses; it does not demonstrate every LangGraph production feature.

## What the code is trying to accomplish

The agent follows a loop:

1. Receive a user message.
2. Give the message, available tools, and current conversation state to Gemini.
3. Let Gemini reason about whether it has enough information or should take an action.
4. If it chooses Tavily, run the Tavily search tool and return the result to the model.
5. Let Gemini inspect the result and decide whether to search again or produce a final answer.
6. Print the final answer.

The repeated reason-act-observe cycle is the “ReAct” pattern. LangGraph represents that cycle and the agent's state as a graph, which makes branching and tool calls easier to manage as the agent grows.

Normal terminal prompts are sent through the current thread ID. The checkpointer preserves conversation state for that thread, so a follow-up can refer to earlier messages. Enter `New Thread` to generate a new UUID and start a separate conversation.

### Terms for newcomers

- **LLM:** the language model that reasons and generates text. In this project it is Gemini.
- **Tool:** an external action the agent can call. In this project it is Tavily web search.
- **Agent:** a program that uses an LLM to decide what to do, which may include calling tools.
- **ReAct loop:** the cycle of reasoning, taking an action, observing the result, and reasoning again.
- **LangGraph:** the framework used to define and run that loop and manage agent state.
- **State:** information carried through the run, such as messages and tool results.
- **Thread ID:** an identifier that separates one conversation/checkpoint from another.
- **Checkpointer:** storage for graph state. `MemorySaver` keeps state only in memory for the current process.

## Files

- `agent.ts`: application entry point and agent configuration.
- `package.json`: npm scripts and dependencies.
- `tsconfig.json`: TypeScript compiler/editor configuration, including Node.js type definitions.
- `.env`: local API keys and optional LangSmith settings. It must not be committed.
- `.gitignore`: prevents local sensitive/unwanted files such as `.env` from being committed.
- `node_modules/`: installed dependencies; normally not committed.

## Prerequisites

- Node.js 20 or newer (Node 24 was used in the project testing)
- npm
- A Google Gemini API key
- A Tavily API key
- LangSmith is optional

## Installation

Run the following from the project directory.

### Recommended: install everything from `package.json`

For a normal npm setup:

```powershell
npm install
```

This also installs Node.js TypeScript declarations used for globals such as `process`.

For a reproducible install from `package-lock.json`:

```powershell
npm ci
```

If `npm ci` reports dependency peer conflicts, use the legacy peer resolver:

```powershell
npm ci --legacy-peer-deps
```

If dependencies are missing and `npm install` reports peer conflicts, use:

```powershell
npm install --legacy-peer-deps
```

### Explicit package installation commands

The project dependencies and development tools can also be installed explicitly. These commands are equivalent to the package groups in `package.json`; run them only when you need to rebuild or modify the dependency list, not in addition to `npm install`/`npm ci` for every setup.

Runtime dependencies:

```powershell
npm install "@langchain/community@^1.1.29" "@langchain/core@^1.5.7" "@langchain/google-genai@^2.3.12" "@langchain/langgraph@^1.8.2" "@langchain/tavily@^1.2.2" "dotenv@^18.0.10"
```

Development dependencies:

```powershell
npm install --save-dev "@types/node@^26.6.12" "tsx@^4.23.16" "typescript@^7.1.2"
```

If peer conflicts occur with the explicit runtime command:

```powershell
npm install "@langchain/community@^1.1.29" "@langchain/core@^1.5.7" "@langchain/google-genai@^2.3.12" "@langchain/langgraph@^1.8.2" "@langchain/tavily@^1.2.2" "dotenv@^18.0.10" --legacy-peer-deps
npm install --save-dev "@types/node@^26.6.12" "tsx@^4.23.16" "typescript@^7.1.2" --legacy-peer-deps
```

`@langchain/community` is currently listed in `package.json`, although `agent.ts` imports its Tavily tool from `@langchain/tavily` instead.

### Verify the installation

```powershell
npm ls --depth=0
npx tsc --noEmit
npm start
```

- `npm ls --depth=0` checks top-level installed packages.
- `npx tsc --noEmit` type-checks the project.
- `npm start` runs `tsx agent.ts`.

## Environment variables

Create `.env` in the project root:

```dotenv
GOOGLE_API_KEY="your-google-api-key"
TAVILY_API_KEY="your-tavily-api-key"

# Optional: disable LangSmith tracing
LANGSMITH_TRACING="false"

# Optional: disable callback background uploads
LANGCHAIN_CALLBACKS_BACKGROUND="false"
```

Do not put real keys in source code or commit `.env`. Replace the example values locally and rotate keys if they have been exposed.

`dotenv/config` loads `.env` when [agent.ts](agent.ts) starts.

### `GOOGLE_API_KEY`

Used by `@langchain/google-genai` to call Gemini. Model availability can differ by account and API configuration. The code currently selects `gemini-3.5-flash-lite`; if it is unavailable, list models available to your key and choose a model that supports `generateContent`.

PowerShell example:

```powershell
$key = "your-google-api-key"
$response = Invoke-RestMethod "https://generativelanguage.googleapis.com/v1beta/models?key=$key"
$response.models |
  Where-Object { $_.supportedGenerationMethods -contains "generateContent" } |
  Select-Object name
```

Update `model` in `agent.ts` to a listed model name without the `models/` prefix.

### `TAVILY_API_KEY`

Used by `@langchain/tavily` for live web searches. Test it directly:

```powershell
$key = "your-tavily-api-key"
$body = @{
  query = "Tavily API test"
  max_results = 1
} | ConvertTo-Json

Invoke-RestMethod `
  -Method Post `
  -Uri "https://api.tavily.com/search" `
  -Headers @{ Authorization = "Bearer $key" } `
  -ContentType "application/json" `
  -Body $body
```

## Running

```powershell
npm start
```

This runs:

```text
tsx agent.ts
```

`tsx` executes the TypeScript file without requiring a separate compiled JavaScript build.

## Code walkthrough

### Imports

- `dotenv/config`: loads `.env`.
- `@langchain/tavily`: provides the Tavily search tool.
- `@langchain/langgraph`: provides `MemorySaver`.
- `@langchain/core/messages`: provides `HumanMessage`.
- `@langchain/langgraph/prebuilt`: provides `createReactAgent`.
- `@langchain/google-genai`: provides `ChatGoogleGenerativeAI`.

### Tools

```ts
const agentTools = [new TavilySearch({ maxResults: 3 })];
```

The agent can call Tavily. `maxResults: 3` asks Tavily to return up to three search results for each tool call.

### Model

```ts
const agentModel = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  temperature: 1.0,
});
```

- `model` chooses the Gemini model.
- `temperature` controls output randomness. Higher values generally produce more varied output, while lower values are usually more deterministic.

Model names are account/API-dependent. A 404 usually means the model is unavailable, removed, or unsupported for `generateContent`.

### Memory/checkpointer

```ts
const agentCheckpointer = new MemorySaver();
```

`MemorySaver` stores graph state in process memory. It is suitable for this local example and is lost when the process exits. Normal prompts reuse the current thread ID, while entering `New Thread` creates a new UUID so subsequent prompts start a separate conversation.

For persistent or multi-process memory, a durable checkpointer or database-backed state implementation would be needed.

### ReAct agent

```ts
const agent = createReactAgent({
  llm: agentModel,
  tools: agentTools,
  checkpointSaver: agentCheckpointer,
});
```

`createReactAgent` assembles a reasoning-and-acting graph:

- `llm`: model used to reason and decide.
- `tools`: actions the model may call.
- `checkpointSaver`: stores state between invocations.

The installed LangGraph typings/editor may mark `createReactAgent` as deprecated. The code can still execute, but the package may provide a newer recommended API. A migration should follow the installed package's type definitions and documentation rather than guessing from older examples.

### Invoking the agent

The code wraps top-level `await` in `main()` because the project uses a CommonJS package setting and older/simple CommonJS runners do not support top-level `await`.

The terminal prompts the user for a message and invokes the agent once per submitted line. The current `thread_id` is reused for follow-up messages. Enter `New Thread` (case-insensitive) to replace it with a randomly generated UUID.

`agent.invoke(...)` returns graph state. The code prints the content of the final message:

```ts
const content = state.messages[state.messages.length - 1].content;
```

## Troubleshooting

### Gemini 404

- The model name may not be available to the API key/account.
- The model may not support `generateContent`.
- List available models and update `agent.ts`.

### Tavily 403

- Verify `TAVILY_API_KEY`.
- Confirm the key belongs to the Tavily project/account used.
- Test Tavily directly using the direct API example above.

### LangSmith 403

LangSmith is optional. If tracing or callback upload fails:

```dotenv
LANGSMITH_TRACING="false"
LANGCHAIN_CALLBACKS_BACKGROUND="false"
```

If variables are absent, LangSmith should not be required for the agent to run. Remove stale LangSmith keys from `.env` if they are not intentionally used.

### Npm peer-dependency conflict

Try:

```powershell
npm install --legacy-peer-deps
```

This can resolve an existing peer-dependency disagreement, but it should not replace checking dependency compatibility for a production project.

## Security

- Never commit `.env`.
- `.gitignore` should contain at least:

  ```gitignore
  .env
  ```

- Rotate a key immediately if it is pasted into logs, chat, screenshots, or source control.
- Restrict API keys to required services and use separate keys for development and production.

## Dependencies

- `@langchain/google-genai`: Gemini chat model integration.
- `@langchain/tavily`: Tavily search tools.
- `@langchain/langgraph`: graph runtime and memory/checkpoint support.
- `@langchain/core`: LangChain messages and core abstractions.
- `@langchain/community`: community integrations listed by this project; it is not the import used for Tavily in `agent.ts`.
- `dotenv`: loads `.env`.
- `@types/node`: Node.js TypeScript declarations.
- `tsx`: runs TypeScript for the `npm start` script.
- `typescript`: TypeScript tooling.

## Limitations

- `MemorySaver` is in-memory and process-local.
- The terminal interface keeps thread IDs in memory for the current process. Restarting the process clears `MemorySaver` state.
- Results depend on Gemini's and Tavily's current availability, model support, quotas, and account permissions.
- Weather answers should be treated as model/tool-generated and verified for real-world decisions.
