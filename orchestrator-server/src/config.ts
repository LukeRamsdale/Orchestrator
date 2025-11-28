import fs from 'fs';
import path from 'path';

export interface MCPServerConfig {
  type: 'stdio' | 'http';
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
}

export interface Config {
  mockMode: boolean;
  servers: Record<string, MCPServerConfig>;
}

export function loadConfig(): Config {
  const configPath = path.join(process.cwd(), 'mcp.servers.json');
  if (!fs.existsSync(configPath)) {
    throw new Error(`Config file not found at ${configPath}`);
  }
  const rawConfig = fs.readFileSync(configPath, 'utf-8');
  return JSON.parse(rawConfig);
}
