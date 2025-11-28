import React, { useState } from 'react';
import { OrchestratorTask } from '../../../shared/types';

interface Props {
  onSubmit: (task: OrchestratorTask) => void;
  isLoading: boolean;
}

export const PromptForm: React.FC<Props> = ({ onSubmit, isLoading }) => {
  const [prompt, setPrompt] = useState('');
  const [incidentId, setIncidentId] = useState('');
  const [deviceId, setDeviceId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      prompt,
      incidentId: incidentId || undefined,
      deviceId: deviceId || undefined,
      agentPreference: 'auto'
    });
  };

  return (
    <div className="card">
      <h2>New Troubleshooting Task</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Prompt</label>
          <textarea 
            value={prompt} 
            onChange={e => setPrompt(e.target.value)} 
            placeholder="Describe the issue (e.g. 'Device X failing enrollment with error Y')"
            rows={3}
            required
          />
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ flex: 1 }}>
            <label>Incident ID (Optional)</label>
            <input 
              value={incidentId} 
              onChange={e => setIncidentId(e.target.value)} 
              placeholder="123456789"
            />
          </div>
          <div style={{ flex: 1 }}>
            <label>Device ID (Optional)</label>
            <input 
              value={deviceId} 
              onChange={e => setDeviceId(e.target.value)} 
              placeholder="GUID"
            />
          </div>
        </div>
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Analyzing...' : 'Start Investigation'}
        </button>
      </form>
    </div>
  );
};
