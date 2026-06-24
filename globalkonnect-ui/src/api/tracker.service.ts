import { apiClient } from './client';

// =========================
// TypeScript Interfaces
// =========================

export interface HistoryEvent {
  type: 'system' | 'interview' | 'email';
  text: string;
  date: string;
}

export interface NextStep {
  title: string;
  date: string | null;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  location: string;
  salary: string;
  status: 'Saved' | 'Applied' | 'Interviewing' | 'Offered' | 'Rejected';
  appliedDate: string | null;
  lastUpdate: string;
  matchScore: number;
  logoGradient: string;
  nextStep: NextStep | null;
  notes: string;
  history: HistoryEvent[];
  documents: string[];
}

export interface AIPrepPayload {
  company: string;
  role: string;
  nextStep: string;
}

// =========================
// Tracker Service Methods
// =========================

export const trackerService = {
  // 1. Fetch the entire pipeline
  getPipeline: async (): Promise<Application[]> => {
    const response = await apiClient.get<Application[]>('/tracker/pipeline');
    return response.data;
  },

  // 2. Update status (e.g., changing dropdown from 'Applied' to 'Interviewing')
  updateStatus: async (id: string, status: Application['status']) => {
    const response = await apiClient.put(`/tracker/${id}/status`, { status });
    return response.data;
  },

  // 3. Generate AI Prep Strategy via Gemini (Fixed to accept a single payload object)
  generateAIPrep: async (payload: AIPrepPayload) => {
    const response = await apiClient.post<{ prepText: string }>('/tracker/ai-prep', payload);
    return response.data;
  }
};