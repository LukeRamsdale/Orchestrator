import React, { useState } from 'react';
import { PromptForm } from './components/PromptForm';
import { ResultsView } from './components/ResultsView';
import { StatusPanel } from './components/StatusPanel';
import { runTask } from './api';
import { OrchestratorTask, OrchestratorResponse } from '../../shared/types';

function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<OrchestratorResponse | null>(null);

  const handleTaskSubmit = async (task: OrchestratorTask) => {
    setIsLoading(true);
    setResponse(null);
    try {
      const result = await runTask(task);
      setResponse(result);
    } catch (error) {
      console.error('Failed to run task:', error);
      alert('Failed to run task. Check console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Intune Troubleshooting Orchestrator</h1>
      
      <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
        <div style={{ flex: 2 }}>
          <PromptForm onSubmit={handleTaskSubmit} isLoading={isLoading} />
          
          {response && <ResultsView response={response} />}
        </div>
        
        <div style={{ flex: 1 }}>
          <StatusPanel />
        </div>
      </div>
    </div>
  );
}

export default App;
