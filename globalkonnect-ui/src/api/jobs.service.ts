import { apiClient } from './client';

// =========================
// TypeScript Interfaces
// =========================

export interface AIAnalysis {
  strengths: string[];
  gaps: string[];
  summary: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  type: string;
  workModel: string;
  postedAt: string;
  matchScore: number;
  sponsorship: boolean;
  logoGradient: string;
  culture: string[];
  about: string;
  requirements: string[];
  benefits: string[];
  aiAnalysis: AIAnalysis;
  
  // --- NEW: Routing, Source & Deadline Properties ---
  deadline: string;
  isActive: boolean;
  applicationMethod: 'INTERNAL' | 'EMAIL' | 'EXTERNAL';
  applyTarget: string;
  source: 'INTERNAL' | 'REMOTIVE';
}

export interface GetJobsParams {
  search?: string;
  location?: string;
  filter?: string;
}

export interface ApplyResponse {
  success: boolean;
  message: string;
  isExternal?: boolean;
  applyMethod: 'INTERNAL' | 'EMAIL' | 'EXTERNAL';
  applyTarget?: string;
}

// =========================
// Jobs Service Engine
// =========================

export const jobsService = {
  // 1. Fetch & Filter Jobs
  getJobs: async (params?: GetJobsParams): Promise<Job[]> => {
    // Axios automatically serializes the `params` object into a query string
    const response = await apiClient.get<Job[]>('/jobs', { params });
    return response.data;
  },

  // 2. Apply for a Job (Handles dynamic routing & external tracking)
  applyForJob: async (jobId: string, formData: Record<string, any>): Promise<ApplyResponse> => {
    const response = await apiClient.post<ApplyResponse>(`/jobs/${jobId}/apply`, formData);
    return response.data;
  },

  // 3. AI Cover Letter Draft
  draftCoverLetter: async (jobId: string, tone: string = 'Professional') => {
    const response = await apiClient.post<{ coverLetter: string }>(
      `/jobs/${jobId}/draft-cover-letter`, 
      { tone }
    );
    return response.data;
  },

  // 4. Generate AI Markdown CV
  generateCV: async () => {
    const response = await apiClient.get<{ success: boolean; cvText: string }>('/profile/generate-cv');
    return response.data;
  }
};