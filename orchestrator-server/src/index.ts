import express from 'express';
import cors from 'cors';
import { loadConfig } from './config';
import { MCPManager } from './mcp-manager';
import { Orchestrator } from './orchestrator';
import { OrchestratorTask } from '../../shared/types';

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Load Config & Init Services
const config = loadConfig();
const mcpManager = new MCPManager(config);
const orchestrator = new Orchestrator(mcpManager);

// API Endpoints

// Run Task
app.post('/api/orchestrator/run', async (req, res) => {
  try {
    const task: OrchestratorTask = req.body;
    // Basic validation
    if (!task.prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }
    
    const response = await orchestrator.runTask(task);
    res.json(response);
  } catch (error: any) {
    console.error('Error running task:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get Server Status
app.get('/api/servers/status', (req, res) => {
  const statuses = mcpManager.getAllStatuses();
  res.json(statuses);
});

// Restart Server (Mock)
app.post('/api/servers/restart', (req, res) => {
    const { name } = req.body;
    // In a real app, we'd trigger a restart in MCPManager
    console.log(`[API] Requested restart for ${name}`);
    res.json({ success: true });
});

app.listen(port, () => {
  console.log(`Orchestrator server running at http://localhost:${port}`);
  console.log(`Mock Mode: ${config.mockMode}`);
});
