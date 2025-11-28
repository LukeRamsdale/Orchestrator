import { v4 as uuidv4 } from 'uuid';
import { MCPManager } from './mcp-manager';
import { 
  OrchestratorTask, 
  OrchestratorResponse, 
  PlanStep, 
  KustoQueryInfo, 
  DocsReference, 
  AdoSuggestion 
} from '../../shared/types';

export class Orchestrator {
  constructor(private mcpManager: MCPManager) {}

  public async runTask(task: OrchestratorTask): Promise<OrchestratorResponse> {
    const taskId = uuidv4();
    console.log(`[Orchestrator] Starting task ${taskId}: ${task.prompt}`);

    // 1. Plan
    const steps = this.generatePlan(task);
    
    // 2. Execute
    const executedSteps: PlanStep[] = [];
    const kustoQueries: KustoQueryInfo[] = [];
    const docsReferences: DocsReference[] = [];
    const adoSuggestions: AdoSuggestion[] = [];
    let icmDraftComment = "";

    for (const step of steps) {
      step.status = 'running';
      try {
        const result = await this.executeStep(step, task);
        step.status = 'completed';
        step.outputSummary = typeof result === 'string' ? result : JSON.stringify(result);
        
        // Collect artifacts (Mock logic for now)
        if (step.agent === 'kusto') {
            kustoQueries.push({
                clusterName: step.mcpServerName || 'Unknown',
                database: 'Intune',
                query: 'DeviceEnrollmentEvents | take 10', // Mock
                description: step.description
            });
        }
        if (step.agent === 'docs') {
            docsReferences.push({
                title: 'Troubleshooting Intune Enrollment',
                url: 'https://learn.microsoft.com/mem/intune/enrollment/troubleshoot-windows-enrollment-errors',
                description: 'Relevant docs found.'
            });
        }

      } catch (error: any) {
        step.status = 'failed';
        step.errorMessage = error.message;
      }
      executedSteps.push(step);
    }

    // 3. Summarize
    const summary = `Processed task with ${executedSteps.length} steps. Found relevant telemetry and documentation.`;
    icmDraftComment = "Based on the investigation, the device is failing enrollment due to error 0x80180026. Please check the user's license.";

    return {
      taskId,
      summary,
      steps: executedSteps,
      kustoQueries,
      docsReferences,
      icmDraftComment,
      adoSuggestions
    };
  }

  private generatePlan(task: OrchestratorTask): PlanStep[] {
    // Simple heuristic planner
    const steps: PlanStep[] = [];
    
    if (task.incidentId) {
      steps.push({
        id: uuidv4(),
        agent: 'icm',
        description: `Fetch details for incident ${task.incidentId}`,
        status: 'pending',
        mcpServerName: 'icm-mcp',
        mcpToolName: 'getIncident'
      });
    }

    if (task.deviceId || task.prompt.toLowerCase().includes('device')) {
      steps.push({
        id: uuidv4(),
        agent: 'kusto',
        description: 'Query device telemetry for errors',
        status: 'pending',
        mcpServerName: 'KustoInternal',
        mcpToolName: 'executeQuery'
      });
    }

    steps.push({
      id: uuidv4(),
      agent: 'docs',
      description: 'Search documentation for errors found',
      status: 'pending',
      mcpServerName: 'docs',
      mcpToolName: 'search'
    });

    return steps;
  }

  private async executeStep(step: PlanStep, task: OrchestratorTask): Promise<any> {
    console.log(`[Orchestrator] Executing step: ${step.description}`);
    
    if (!step.mcpServerName || !step.mcpToolName) {
        return "No MCP tool defined for this step.";
    }

    // Construct args based on task and step type
    const args: any = {};
    if (step.agent === 'icm') args.incidentId = task.incidentId;
    if (step.agent === 'kusto') args.query = "DeviceEvents | take 10"; // Mock query
    if (step.agent === 'docs') args.query = task.prompt;

    return this.mcpManager.callTool(step.mcpServerName, step.mcpToolName, args);
  }
}
