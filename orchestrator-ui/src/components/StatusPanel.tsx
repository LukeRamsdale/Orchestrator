import React, { useEffect, useState } from 'react';
import { ServerStatus } from '../../../shared/types';
import { getServerStatus, restartServer } from '../api';

export const StatusPanel: React.FC = () => {
  const [statuses, setStatuses] = useState<ServerStatus[]>([]);

  const fetchStatus = async () => {
    try {
      const data = await getServerStatus();
      setStatuses(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleRestart = async (name: string) => {
    await restartServer(name);
    fetchStatus();
  };

  return (
    <div className="card">
      <h3>MCP Server Status</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ textAlign: 'left' }}>
            <th>Name</th>
            <th>Type</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {statuses.map(s => (
            <tr key={s.name} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '8px 0' }}>{s.name}</td>
              <td>{s.type}</td>
              <td>
                <span className={`status-badge status-${s.isRunning ? 'running' : 'down'}`}>
                  {s.isRunning ? 'Running' : 'Down'}
                </span>
              </td>
              <td>
                <button 
                    onClick={() => handleRestart(s.name)} 
                    style={{ padding: '2px 8px', fontSize: '0.8em' }}
                >
                  Restart
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
