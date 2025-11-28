# Intune Troubleshooting Orchestrator

This project implements a local-only Intune troubleshooting hub that orchestrates multiple MCP servers.

## Structure

- `orchestrator-server`: Node.js backend service (Express + MCP SDK).
- `orchestrator-ui`: React frontend (Vite).
- `shared`: Shared TypeScript types.

## Prerequisites

- Node.js (v18+)
- npm

## Setup & Run

### 1. Server

```bash
cd orchestrator-server
npm install
npm run dev
```

The server will start on `http://localhost:3000`.
By default, it runs in **Mock Mode** (defined in `mcp.servers.json`), so it won't try to connect to real MCP servers.

### 2. UI

```bash
cd orchestrator-ui
npm install
npm run dev
```

The UI will start on `http://localhost:3001`.

## Configuration

Edit `orchestrator-server/mcp.servers.json` to configure your MCP servers.
To disable mock mode and connect to real servers, set `"mockMode": false`.

## Features

- **Prompt Interface**: Submit troubleshooting tasks.
- **Orchestrator**: Automatically plans and executes steps using configured agents.
- **Mock Mode**: Simulates agent responses for development.
- **Status Panel**: View status of connected MCP servers.
