import axios from 'axios';
import { OrchestratorTask, OrchestratorResponse, ServerStatusResponse } from '../../shared/types';

const api = axios.create({
  baseURL: '/api'
});

export const runTask = async (task: OrchestratorTask): Promise<OrchestratorResponse> => {
  const response = await api.post<OrchestratorResponse>('/orchestrator/run', task);
  return response.data;
};

export const getServerStatus = async (): Promise<ServerStatusResponse> => {
  const response = await api.get<ServerStatusResponse>('/servers/status');
  return response.data;
};

export const restartServer = async (name: string): Promise<void> => {
  await api.post('/servers/restart', { name });
};
