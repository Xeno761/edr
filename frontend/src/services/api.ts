import axios from 'axios';
import { Event, Alert, AttackChain, MatrixData, Statistics } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Batch fetch all dashboard data at once - reduces round trips
export const fetchAllDashboardData = async () => {
  const [events, alerts, chains, stats, matrix] = await Promise.all([
    api.get<{ events: Event[]; total: number }>('/events', { params: { limit: 50 } }),
    api.get<{ alerts: Alert[]; total: number }>('/alerts', { params: { limit: 100 } }),
    api.get<{ chains: AttackChain[]; total: number }>('/attack-chains', { params: { limit: 20 } }),
    api.get<Statistics>('/stats'),
    api.get<{ matrix: MatrixData; tactics: string[] }>('/attack-matrix'),
  ]);

  return {
    events: events.data.events,
    alerts: alerts.data.alerts,
    chains: chains.data.chains,
    stats: stats.data,
    matrix: matrix.data.matrix,
    tactics: matrix.data.tactics,
  };
};

export const apiService = {
  // Events
  getEvents: async (limit: number = 100, eventType?: string) => {
    const params: Record<string, unknown> = { limit };
    if (eventType) params.event_type = eventType;
    
    const response = await api.get<{ events: Event[]; total: number }>('/events', { params });
    return response.data;
  },

  // Alerts
  getAlerts: async (limit: number = 100, minSeverity?: number, technique?: string) => {
    const params: Record<string, unknown> = { limit };
    if (minSeverity) params.min_severity = minSeverity;
    if (technique) params.technique = technique;
    
    const response = await api.get<{ alerts: Alert[]; total: number }>('/alerts', { params });
    return response.data;
  },

  // Attack Chains
  getAttackChains: async (limit: number = 50) => {
    const response = await api.get<{ chains: AttackChain[]; total: number }>('/attack-chains', { 
      params: { limit } 
    });
    return response.data;
  },

  // ATT&CK Matrix
  getAttackMatrix: async () => {
    const response = await api.get<{ matrix: MatrixData; tactics: string[] }>('/attack-matrix');
    return response.data;
  },

  // Statistics
  getStatistics: async () => {
    const response = await api.get<Statistics>('/stats');
    return response.data;
  },

  // Health Check
  healthCheck: async () => {
    const response = await api.get<{ status: string; service: string }>('/health');
    return response.data;
  },

  // Reset Database
  resetDatabase: async () => {
    const response = await api.post<{ status: string; message: string }>('/reset-database');
    return response.data;
  },

  // Batch fetch
  fetchAllDashboardData,
};

export default apiService;
