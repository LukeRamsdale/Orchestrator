import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { Config, MCPServerConfig } from "./config";
import { ServerStatus } from "../../shared/types";

export class MCPManager {
  private clients: Map<string, Client> = new Map();
  private serverStatuses: Map<string, ServerStatus> = new Map();

  constructor(private config: Config) {
    this.initializeServers();
  }

  private async initializeServers() {
    for (const [name, serverConfig] of Object.entries(this.config.servers)) {
      this.serverStatuses.set(name, {
        name,
        type: serverConfig.type,
        isRunning: false,
      });

      if (this.config.mockMode) {
        console.log(`[MockMode] Skipping connection to ${name}`);
        this.serverStatuses.set(name, {
            name,
            type: serverConfig.type,
            isRunning: true, // Pretend it's running in mock mode
        });
        continue;
      }

      try {
        await this.connectToServer(name, serverConfig);
      } catch (error: any) {
        console.error(`Failed to connect to ${name}:`, error);
        this.serverStatuses.set(name, {
          name,
          type: serverConfig.type,
          isRunning: false,
          lastError: error.message,
        });
      }
    }
  }

  private async connectToServer(name: string, config: MCPServerConfig) {
    let transport;
    if (config.type === 'stdio') {
      if (!config.command) throw new Error(`Command required for stdio server ${name}`);
      transport = new StdioClientTransport({
        command: config.command,
        args: config.args,
        env: { ...process.env, ...config.env },
      });
    } else if (config.type === 'http') {
      if (!config.url) throw new Error(`URL required for http server ${name}`);
      transport = new SSEClientTransport(new URL(config.url));
    } else {
      throw new Error(`Unknown server type for ${name}`);
    }

    const client = new Client({
      name: "intune-orchestrator",
      version: "1.0.0",
    }, {
      capabilities: {}
    });

    await client.connect(transport);
    this.clients.set(name, client);
    
    this.serverStatuses.set(name, {
      name,
      type: config.type,
      isRunning: true,
    });
    
    console.log(`Connected to ${name}`);
  }

  public getClient(name: string): Client | undefined {
    return this.clients.get(name);
  }

  public getAllStatuses(): ServerStatus[] {
    return Array.from(this.serverStatuses.values());
  }

  public async callTool(serverName: string, toolName: string, args: any): Promise<any> {
    if (this.config.mockMode) {
        return this.mockToolCall(serverName, toolName, args);
    }

    const client = this.clients.get(serverName);
    if (!client) {
      throw new Error(`Server ${serverName} not connected`);
    }
    
    return client.callTool({
        name: toolName,
        arguments: args
    });
  }

  private mockToolCall(serverName: string, toolName: string, args: any): any {
      console.log(`[MockToolCall] ${serverName}.${toolName}`, args);
      // Return dummy data based on server/tool
      if (serverName.includes('Kusto')) {
          return {
              content: [{ type: 'text', text: `Mock Kusto Result for ${toolName}: Found 50 errors.` }]
          };
      }
      if (serverName === 'icm-mcp') {
          return {
              content: [{ type: 'text', text: `Mock ICM Result: Incident ${args.incidentId} is Active.` }]
          };
      }
      if (serverName === 'docs') {
          return {
              content: [{ type: 'text', text: `Mock Docs Result: Found article "Troubleshooting Intune".` }]
          };
      }
      return { content: [{ type: 'text', text: `Mock result for ${serverName}.${toolName}` }] };
  }
}
