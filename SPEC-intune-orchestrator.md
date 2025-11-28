# Intune Troubleshooting Orchestrator – MCP + Copilot Spec

## 1. Goal

Build a **local-only Intune troubleshooting hub** that:

- Orchestrates multiple **MCP servers**:
  - `IntuneUtils`, `intune`
  - `KustoGlobal`, `KustoEurope`, `KustoInternal`
  - `MSGraph`, `MSGraph_GlobalAggregator`
  - `ado`
  - `docs`
  - `kusto-mcp`
  - `icm-mcp`
- Exposes **specialist agents**:
  - Kusto Agent(s)
  - Docs Agent
  - Intune Agent
  - ICM Agent
  - ADO Agent
- Exposes an **Orchestrator/Manager Agent** that coordinates the specialists.
- Integrates with **GitHub Copilot in VS Code** via MCP and/or extension-contributed tools.
- Provides a **local web UI** where users can:
  - Prompt the orchestrator/agents
  - Select the LLM model to use
  - Inspect steps, Kusto queries, docs, and ticket/work item links
- Uses MCP resources to **troubleshoot and investigate Intune issues**.
- ICM acts as the **ticket management system**; ADO is the **engineering/work management** back-end.

All orchestration logic runs **on the local machine** (no Azure hosting for the orchestrator or web UI).

---

## 2. Constraints & Assumptions

- Environment:
  - Machine has **VS Code** and **GitHub Copilot** installed.
  - MCP support for Copilot is enabled/configured.
  - Node.js and `npx` are available for stdio MCP servers.
- Secure/Internal endpoints:
  - Kusto/ADX access is via org-approved AAD auth.
  - Azure DevOps access via PAT or AAD (depending on MCP server configuration).
  - ICM / Intune internal MCP endpoints use existing corp auth patterns.
- Orchestrator:
  - Runs as a **local Node.js service** (Node + TypeScript).
  - Exposes:
    - HTTP REST API for the web UI + possible VS Code extension.
    - Optionally, an **MCP server interface** so Copilot can talk to the orchestrator as a single “meta MCP server”.
- No Azure App Service or Azure-hosted middle tier for this orchestrator/web UI.

---

## 3. High-Level Architecture

### 3.1 Components Overview

1. **MCP Orchestrator Service (Local)**
   - Node/TypeScript process.
   - Reads MCP config (e.g. `mcp.servers.json`).
   - Starts/attaches to configured MCP servers (`stdio` via child processes, `http` via HTTP client).
   - Implements **specialist agents** and the **orchestrator/manager agent**.
   - Exposes REST + WebSocket API to the web front end.
   - Optionally exposes an **MCP-compatible server** (“intune-orchestrator”) for VS Code Copilot.

2. **Specialist Agents (logical, in-process)**
   - **Kusto Agent(s)**:
     - KustoGlobal
     - KustoEurope
     - KustoInternal
     - MSGraph
     - MSGraph_GlobalAggregator
   - **Docs Agent** (learn.microsoft.com MCP).
   - **Intune Agent** (IntuneUtils/intune MCP).
   - **ICM Agent** (icm-mcp).
   - **ADO Agent** (ado).
   - Each agent encapsulates:
     - Awareness of which MCP tools/resources it can call.
     - Domain-specific prompting & reasoning.

3. **Orchestrator/Manager Agent**
   - High-level planner and coordinator.
   - Receives a user task (prompt + optional incident/device context).
   - Decides:
     - Which specialist agents to use.
     - What order to call them in.
     - How to combine outputs into a single answer.

4. **Local Web Front End**
   - Single-page app (React or similar) served by the orchestrator.
   - Allows:
     - Prompting agents/orchestrator.
     - Selecting model.
     - Viewing step-by-step actions, Kusto queries, docs, ticket/work item details.
   - Exposed on a local port (e.g. `http://localhost:3000`) and accessible from other LAN users (optional and configurable).

5. **VS Code Integration**
   - Two possible modes (can support both):
     - **Orchestrator as MCP server**:
       - VS Code Copilot configured with a single `intune-orchestrator` MCP server.
       - Copilot calls orchestrator tools (e.g. `analyseIncident`, `triageDevice`) which in turn call underlying MCP servers.
     - **VS Code extension + extension-contributed tools**:
       - Custom VS Code extension that calls the orchestrator’s REST API.
       - Exposes tools into Copilot Chat (e.g. `orchestrator.analyseIncident`), plus side panels for tickets/devices.

---

## 4. MCP Server Configuration

The orchestrator reads a JSON config (e.g. `mcp.servers.json`) with the provided MCP definitions:

```jsonc
{
  "servers": {
    "IntuneUtils": {
      "url": "https://intuneutilsmcpserver.azurewebsites.net",
      "type": "http"
    },
    "intune": {
      "url": "https://intuneutilsmcpserver.azurewebsites.net",
      "type": "http"
    },
    "KustoGlobal": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@mcp-apps/kusto-mcp-server"
      ],
      "env": {
        "KUSTO_SERVICE_URI": "https://qrybkradxus01pe.westus2.kusto.windows.net",
        "KUSTO_DATABASE": "qrybkradxglobaldb",
        "KUSTO_AUTH_METHOD": "interactive"
      }
    },
    "KustoEurope": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@mcp-apps/kusto-mcp-server"
      ],
      "env": {
        "KUSTO_SERVICE_URI": "https://qrybkradxeu01pe.northeurope.kusto.windows.net",
        "KUSTO_DATABASE": "qrybkradxglobaldb",
        "KUSTO_AUTH_METHOD": "interactive"
      }
    },
    "KustoInternal": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@mcp-apps/kusto-mcp-server"
      ],
      "env": {
        "KUSTO_SERVICE_URI": "https://intune.kusto.windows.net",
        "KUSTO_DATABASE": "Intune",
        "KUSTO_AUTH_METHOD": "interactive"
      }
    },
    "MSGraph": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@mcp-apps/kusto-mcp-server"
      ],
      "env": {
        "KUSTO_SERVICE_URI": "https://msgraphkus.kusto.windows.net",
        "KUSTO_DATABASE": "msgraphdb",
        "KUSTO_AUTH_METHOD": "interactive"
      }
    },
    "MSGraph_GlobalAggregator": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@mcp-apps/kusto-mcp-server"
      ],
      "env": {
        "KUSTO_SERVICE_URI": "https://msgraphkus.kusto.windows.net",
        "KUSTO_DATABASE": "msgraphdb",
        "KUSTO_AUTH_METHOD": "interactive"
      }
    },
    "ado": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@azure-devops/mcp",
        "msazure"
      ]
    },
    "docs": {
      "url": "https://learn.microsoft.com/api/mcp",
      "type": "http"
    },
    "kusto-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "kusto-mcp"
      ],
      "env": {
        "KUSTO_SERVICE_URI": "https://intune.kusto.windows.net",
        "KUSTO_DATABASE": "Intune"
      },
      "type": "stdio"
    },
    "icm-mcp": {
      "url": "https://icm-mcp-prod.azure-api.net/v1/",
      "type": "http"
    }
  },
  "inputs": []
}
```

### Orchestrator responsibilities:

- Parse config and maintain an in-memory registry of servers.
- For `stdio` servers:
  - Spawn and manage child processes.
  - Restart on crash with back-off.
  - Capture logs.
- For `http` servers:
  - Provide HTTP clients with robust error handling and retries.
- Maintain **status** (up/down, last error, last latency) and expose it via API for the UI.

---

## 5. Specialist Agents – Behavior

Agents are implemented as in-process strategies that call underlying MCP tools. Think “policy + tools + prompting”.

### 5.1 Kusto Agents

**Scope**

- Execute KQL queries across:
  - `KustoGlobal`, `KustoEurope`, `KustoInternal`
  - `MSGraph`, `MSGraph_GlobalAggregator`
- Use Kusto MCP server tools to run queries, inspect schemas, etc.

**Behavior**

- Given natural language requests like:
  - “Show all MDM failures for device X in the last 24h.”
  - “Find patterns for error code 0x80284001 in the last 7 days.”
- Steps:
  1. Parse context (device ID, UPN, region hints).
  2. Select appropriate cluster (e.g. Global vs Europe vs Internal).
  3. Generate KQL.
  4. Execute via corresponding MCP tool.
  5. Summarise results back to orchestrator.

### 5.2 Docs Agent

**Scope**

- Interact with `docs` MCP server pointing to `learn.microsoft.com`.

**Behavior**

- Given feature names, error codes, or problem descriptions:
  1. Use docs search tools to fetch top N results.
  2. Rank/filter for Intune relevance.
  3. Summarise content, keeping citations/links.

### 5.3 Intune Agent

**Scope**

- Work with Intune-related MCP servers:
  - `IntuneUtils`, `intune`
  - `kusto-mcp` (for some scenarios)

**Behavior**

- For a problem statement, e.g.:
  - “Device not getting policy X”
  - “User cannot enroll Windows 11 laptop”
- Steps:
  1. If incident/device context is provided, pull data via ICM/Kusto as needed.
  2. Use Intune MCP tools for device/policy state.
  3. Call Docs Agent for official guidance.
  4. Return:
     - Diagnosis summary.
     - Suggested remediation steps.
     - Snippets (e.g. KQL, PowerShell) where useful.

### 5.4 ICM Agent

**Scope**

- Interact with `icm-mcp` (ticket management).

**Behavior**

- Capabilities:
  - Fetch incident details by ID.
  - Read comments, attachments, linked items.
  - Draft (but not automatically send) responses.
- Non-goals:
  - No automatic ticket updates/closing without explicit user confirmation.

### 5.5 ADO Agent

**Scope**

- Interact with `ado` MCP server.

**Behavior**

- Link incidents to engineering context:
  - Find related work items by keywords or IDs.
  - Surface relevant PRs, builds, pipelines.
- Provide suggestions:
  - “Consider referencing work item X in this incident.”
  - “Related bug Y was fixed in build Z.”

---

## 6. Orchestrator/Manager Agent Logic

### 6.1 Input

The orchestrator receives a **Task** object (see API contracts section) containing:

- `prompt`: free text.
- Optional:
  - `incidentId` (ICM).
  - `deviceId`, `userPrincipalName`.
  - `regionPreference` (e.g. `global`, `eu`).
  - `modelId`.
  - `agentPreference` (`auto`, `kusto`, `docs`, `intune`, `icm`, `ado`).

### 6.2 Planning

- Uses a configured LLM (or rules) to generate a **plan**:
  - Example:
    1. Fetch ICM details (ICM Agent).
    2. Run KustoInternal query for device + error code (Kusto Agent).
    3. Fetch docs for the error (Docs Agent).
    4. Summarise and draft ICM response (ICM Agent).
- Plan is represented as a list of **PlanStep** objects.

### 6.3 Execution

- Executes steps in order:
  - Calls specialist agents.
  - Passes intermediate results (e.g. error codes from Kusto → Docs Agent).
- Handles failures gracefully:
  - If one agent fails, proceed with others where possible.
  - Return partial results and explicit error information.

### 6.4 Output

- **OrchestratorResponse** (see API contracts):
  - High-level `summary`.
  - `steps`: executed steps, tools used, errors.
  - `kustoQueries`: any generated queries.
  - `docsReferences`: titles + URLs.
  - `icmDraftComment`: suggested comment for incident.
  - `adoSuggestions`: related work items / PRs.
  - Raw MCP responses optionally included for debugging.

---

## 7. Web Front End Requirements

### 7.1 Features

1. **Prompt Screen**
   - Textarea for prompt.
   - Optional fields:
     - Incident ID
     - Device ID
     - UPN
     - Region preference
   - Dropdown for:
     - Model selection.
     - Agent selection (Auto vs specific).

2. **Results Screen**
   - Header:
     - Summary of findings.
     - Confidence/notes.
   - Tabs or accordions:
     - **Steps & Tools**: which agents/tools were used, in what order.
     - **Kusto Queries**: view/copy generated KQL.
     - **Docs**: titles, short summary, links.
     - **ICM Draft**: suggested incident comment.
     - **ADO Context**: related work items, PRs, builds.

3. **MCP Server/Agent Status Page**
   - List of all configured servers:
     - Name
     - Type (`http`/`stdio`)
     - Status (`running`/`down`/`error`)
     - Last error message
   - Buttons:
     - Restart server
     - Open logs

### 7.2 Front-End Tech

- SPA using React (or equivalent).
- Communicates with orchestrator via:
  - REST endpoints (JSON).
  - WebSockets for streaming logs/tokens (optional).

---

## 8. VS Code / Copilot Integration

### 8.1 Orchestrator as MCP Server (Recommended)

- Implement orchestrator with an MCP server adapter:
  - Expose tools like:
    - `orchestrator.analyseIncident`
    - `orchestrator.triageDevice`
    - `orchestrator.findDocs`
- Configure in VS Code Copilot as a single MCP server:
  - Simplifies Copilot setup for engineers.
  - Allows Copilot to delegate complex tasks to the orchestrator.

### 8.2 VS Code Extension Option

- Custom VS Code extension that:
  - Connects to the local orchestrator REST API.
  - Provides:
    - Copilot tools that wrap orchestrator endpoints.
    - Side views (e.g. “Intune Troubleshooting” panel):
      - Quick search for incidents.
      - Quick search for devices.
      - One-click “Analyse in Orchestrator”.

---

## 9. Model Selection & Routing

- Orchestrator reads a `models.config.json` mapping logical model IDs to providers:

```jsonc
{
  "defaultModelId": "gpt-4.1",
  "models": [
    {
      "id": "gpt-4.1",
      "provider": "openai",
      "deploymentName": "gpt-4.1"
    },
    {
      "id": "gpt-4o",
      "provider": "openai",
      "deploymentName": "gpt-4o"
    },
    {
      "id": "local-llm",
      "provider": "local",
      "endpoint": "http://localhost:11434/v1/chat/completions"
    }
  ]
}
```

- For each request, the orchestrator:
  - Uses `modelId` from the Task, or falls back to `defaultModelId`.
  - Calls the correct provider adapter (OpenAI, Azure OpenAI, local engine, etc.).

---

## 10. Security & Auth

- Secrets and tokens:
  - Stored via OS credential store or encrypted local config.
- MCP processes:
  - Only from vetted npm packages (`@mcp-apps/*`, `@azure-devops/mcp`, internal).
- Access control:
  - Orchestrator web UI:
    - Defaults to localhost only.
    - Optionally configurable to listen on LAN with auth token.
- Data handling:
  - Any logs that include customer/tenant data must respect corp policies (e.g. PII rules, retention).

---

## 11. Non-Functional Requirements

- **Local-first**:
  - Orchestrator, web UI, and VS Code integration all run on the local machine.
- **Performance**:
  - Caching layer for:
    - Recent Kusto queries (small TTL).
    - Docs search results.
- **Resilience**:
  - If specific MCP server is down:
    - Orchestrator flags it in status.
    - Continues with other servers where possible.
- **Logging**:
  - Structured logs for:
    - Requests.
    - Agent steps.
    - Tool calls.
    - Errors.
  - Optional toggle for verbose debug logs.

---

## 12. Alternative Approaches in VS Code Ecosystem

The orchestrator pattern is primary, but other patterns are possible:

1. **Direct MCP Connections Only**
   - Add each MCP server (Kusto, ADO, Docs, ICM, IntuneUtils) directly to Copilot.
   - Rely on prompt engineering and Copilot’s internal reasoning.
   - Pros: No orchestrator service needed.
   - Cons: No shared multi-agent workflow, no web UI, more configuration burden.

2. **VS Code Extension-Only Orchestration**
   - Implement all orchestration logic inside a VS Code extension using Copilot & MCP APIs.
   - Pros: Integrated, fewer moving parts.
   - Cons: Harder to have a separate web UI; tightly coupled to VS Code.

3. **Generic MCP Gateway**
   - Implement a generic MCP “gateway” server that routes to other MCP servers with some routing configuration.
   - Your orchestrator is effectively a more Intune-focused version of this idea.

---

## 13. Example API Contracts

This section defines example REST + TypeScript interfaces and JSON Schemas for key orchestrator endpoints.

### 13.1 TypeScript Types (Core)

```ts
// High-level task coming from UI or VS Code extension
export interface OrchestratorTask {
  prompt: string;
  incidentId?: string;
  deviceId?: string;
  userPrincipalName?: string;
  regionPreference?: "global" | "eu" | "internal";
  modelId?: string;
  agentPreference?:
    | "auto"
    | "kusto"
    | "docs"
    | "intune"
    | "icm"
    | "ado";
}

// A single plan step generated by the orchestrator
export interface PlanStep {
  id: string;
  agent: "kusto" | "docs" | "intune" | "icm" | "ado";
  description: string;
  status: "pending" | "running" | "completed" | "failed";
  errorMessage?: string;
  mcpServerName?: string;
  mcpToolName?: string;
  inputSummary?: string;
  outputSummary?: string;
}

// Kusto query info surfaced to the UI
export interface KustoQueryInfo {
  clusterName: string;
  database: string;
  query: string;
  description?: string;
}

// Docs reference
export interface DocsReference {
  title: string;
  url: string;
  description?: string;
}

// ADO suggestions
export interface AdoSuggestion {
  type: "workItem" | "pullRequest" | "build" | "pipeline";
  id: string;
  title: string;
  url?: string;
  description?: string;
}

// Top-level response
export interface OrchestratorResponse {
  taskId: string;
  summary: string;
  steps: PlanStep[];
  kustoQueries: KustoQueryInfo[];
  docsReferences: DocsReference[];
  icmDraftComment?: string;
  adoSuggestions?: AdoSuggestion[];
  rawAgentOutputs?: Record<string, unknown>;
}
```

### 13.2 REST Endpoints (Example)

#### POST `/api/orchestrator/run`

- **Description**: Run orchestrator on a given task.
- **Request body**: `OrchestratorTask`
- **Response**: `OrchestratorResponse`

```http
POST /api/orchestrator/run
Content-Type: application/json

{
  "prompt": "User cannot enroll Win11 device, error 0x80180026.",
  "incidentId": "ICM123456789",
  "deviceId": "1234abcd-5678-efgh",
  "userPrincipalName": "user@contoso.com",
  "regionPreference": "eu",
  "modelId": "gpt-4.1",
  "agentPreference": "auto"
}
```

```jsonc
{
  "taskId": "task-2025-11-28-001",
  "summary": "Enrollment issue appears related to conditional access. Recommended remediation...",
  "steps": [
    {
      "id": "step-1",
      "agent": "icm",
      "description": "Fetch ICM incident details",
      "status": "completed",
      "mcpServerName": "icm-mcp",
      "mcpToolName": "getIncident",
      "outputSummary": "Incident shows enrollment failures since 2025-11-27..."
    },
    {
      "id": "step-2",
      "agent": "kusto",
      "description": "Query Intune Kusto cluster for enrollment failures",
      "status": "completed",
      "mcpServerName": "KustoInternal",
      "mcpToolName": "executeQuery",
      "outputSummary": "Found 125 failures for device in last 24h with error 0x80180026..."
    }
  ],
  "kustoQueries": [
    {
      "clusterName": "KustoInternal",
      "database": "Intune",
      "query": "DeviceEnrollmentEvents | where DeviceId == '1234abcd-5678-efgh' and Timestamp > ago(24h) ..."
    }
  ],
  "docsReferences": [
    {
      "title": "Troubleshoot Windows enrollment errors",
      "url": "https://learn.microsoft.com/...",
      "description": "Official Intune documentation for Windows enrollment error codes."
    }
  ],
  "icmDraftComment": "Based on Kusto telemetry and documentation, the root cause is likely...",
  "adoSuggestions": [
    {
      "type": "workItem",
      "id": "123456",
      "title": "[Intune][Enrollment] Known issue with 0x80180026 on Win11 24H2",
      "url": "https://dev.azure.com/...",
      "description": "Existing bug related to same error code and OS build."
    }
  ]
}
```

#### GET `/api/servers/status`

- **Description**: List MCP server status.

```ts
export interface ServerStatus {
  name: string;
  type: "http" | "stdio";
  isRunning: boolean;
  lastError?: string;
  lastLatencyMs?: number;
}

export type ServerStatusResponse = ServerStatus[];
```

#### POST `/api/servers/restart`

- **Body**: `{ "name": "KustoInternal" }`
- **Response**: `{ "success": true }` or error.

---

### 13.3 JSON Schema (Example for `OrchestratorTask`)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/OrchestratorTask.json",
  "title": "OrchestratorTask",
  "type": "object",
  "properties": {
    "prompt": {
      "type": "string"
    },
    "incidentId": {
      "type": "string"
    },
    "deviceId": {
      "type": "string"
    },
    "userPrincipalName": {
      "type": "string",
      "format": "email"
    },
    "regionPreference": {
      "type": "string",
      "enum": ["global", "eu", "internal"]
    },
    "modelId": {
      "type": "string"
    },
    "agentPreference": {
      "type": "string",
      "enum": ["auto", "kusto", "docs", "intune", "icm", "ado"]
    }
  },
  "required": ["prompt"],
  "additionalProperties": false
}
```

### 13.4 JSON Schema (Example for `OrchestratorResponse`)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://example.com/schemas/OrchestratorResponse.json",
  "title": "OrchestratorResponse",
  "type": "object",
  "properties": {
    "taskId": { "type": "string" },
    "summary": { "type": "string" },
    "steps": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": { "type": "string" },
          "agent": {
            "type": "string",
            "enum": ["kusto", "docs", "intune", "icm", "ado"]
          },
          "description": { "type": "string" },
          "status": {
            "type": "string",
            "enum": ["pending", "running", "completed", "failed"]
          },
          "errorMessage": { "type": "string" },
          "mcpServerName": { "type": "string" },
          "mcpToolName": { "type": "string" },
          "inputSummary": { "type": "string" },
          "outputSummary": { "type": "string" }
        },
        "required": ["id", "agent", "description", "status"],
        "additionalProperties": true
      }
    },
    "kustoQueries": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "clusterName": { "type": "string" },
          "database": { "type": "string" },
          "query": { "type": "string" },
          "description": { "type": "string" }
        },
        "required": ["clusterName", "database", "query"],
        "additionalProperties": false
      }
    },
    "docsReferences": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "title": { "type": "string" },
          "url": { "type": "string", "format": "uri" },
          "description": { "type": "string" }
        },
        "required": ["title", "url"],
        "additionalProperties": false
      }
    },
    "icmDraftComment": { "type": "string" },
    "adoSuggestions": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "type": {
            "type": "string",
            "enum": ["workItem", "pullRequest", "build", "pipeline"]
          },
          "id": { "type": "string" },
          "title": { "type": "string" },
          "url": { "type": "string", "format": "uri" },
          "description": { "type": "string" }
        },
        "required": ["type", "id", "title"],
        "additionalProperties": false
      }
    },
    "rawAgentOutputs": {
      "type": "object",
      "additionalProperties": true
    }
  },
  "required": ["taskId", "summary", "steps"],
  "additionalProperties": false
}
```

---

