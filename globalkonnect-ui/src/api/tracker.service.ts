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

// =========================
// Tracker Service Methods
// =========================

export const trackerService = {
  // 1. Fetch the entire pipeline
  getPipeline: async (): Promise<Application[]> => {
    const response = await apiClient.get<Application[]>('/tracker/pipeline');
    return response.data;
  },

  // 2. Update status (e.g., dragging a card from 'Applied' to 'Interviewing')
  updateStatus: async (id: string, status: Application['status']) => {
    const response = await apiClient.put(`/tracker/${id}/status`, { status });
    return response.data;
  },

  // 3. Generate AI Prep Strategy via Gemini
  generateAiPrep: async (company: string, role: string, nextStep: string = 'General Interview') => {
    const response = await apiClient.post<{ prepText: string }>('/tracker/ai-prep', { 
      company, 
      role,
      nextStep
    });
    return response.data;
  }
};