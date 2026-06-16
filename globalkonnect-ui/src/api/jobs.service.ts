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
}

export interface GetJobsParams {
  search?: string;
  location?: string;
  filter?: string;
}

// =========================
// Jobs Service Methods
// =========================

export const jobsService = {
  // 1. Fetch & Filter Jobs
  getJobs: async (params?: GetJobsParams): Promise<Job[]> => {
    // Axios automatically serializes the `params` object into a query string
    // e.g., /api/jobs?search=dev&location=london&filter=Remote
    const response = await apiClient.get<Job[]>('/jobs', { params });
    return response.data;
  },

  // 2. Apply for a Job
  applyForJob: async (jobId: string, formData: Record<string, any>) => {
    const response = await apiClient.post(`/jobs/${jobId}/apply`, formData);
    return response.data;
  },

  // 3. AI Cover Letter Draft
  draftCoverLetter: async (jobId: string, tone: string = 'Professional') => {
    const response = await apiClient.post<{ coverLetter: string }>(
      `/jobs/${jobId}/draft-cover-letter`, 
      { tone }
    );
    return response.data;
  }
};