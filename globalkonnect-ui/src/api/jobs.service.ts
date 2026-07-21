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
  
  // NEW: Added to match the Go backend struct updates
  roleLevel: string; 
  companyStage: string; 

  postedAt: string;
  matchScore: number;
  sponsorship: boolean;
  logoGradient: string;
  culture: string[];
  about: string;
  requirements: string[];
  benefits: string[];
  aiAnalysis: AIAnalysis;
  
  // Routing, Source & Deadline
  deadline: string;
  isActive: boolean;
  applicationMethod: 'INTERNAL' | 'EMAIL' | 'EXTERNAL';
  applyTarget?: string;
  source: 'INTERNAL' | 'REMOTIVE';
}

export interface GetJobsParams {
  search?: string;
  location?: string;
  filter?: string; // Legacy quick filter
  
  // NEW: Advanced array filters (Passed as comma-separated strings to backend)
  workModel?: string; 
  roleLevel?: string;
  companyStage?: string;
  type?: string;
}

export interface ApplyResponse {
  success: boolean;
  message: string;
  isExternal?: boolean;
  applyTarget?: string;
  appId?: string;
}

// =========================
// Jobs Service Engine
// =========================

export const jobsService = {
  // 1. Fetch & Filter Jobs (Protected / Authenticated Pipeline)
  getJobs: async (params?: GetJobsParams): Promise<Job[]> => {
    const response = await apiClient.get<Job[]>('/jobs', { params });
    return response.data;
  },

  // NEW: Fetch & Filter Jobs (Public Pipeline - No Auth Required)
  getPublicJobs: async (params?: GetJobsParams): Promise<Job[]> => {
    const response = await apiClient.get<Job[]>('/jobs/public', { params });
    return response.data;
  },

// 2. Apply for a Job (Smart-handles physical files vs JSON)
  applyForJob: async (jobId: string, payload: any): Promise<ApplyResponse> => {
    // Check if ANY field in the payload is a physical File
    const hasFiles = Object.values(payload).some(value => value instanceof File || value instanceof Blob);

    if (hasFiles) {
      const formData = new FormData();
      
      Object.keys(payload).forEach(key => {
        const value = payload[key];
        
        // Skip null/undefined values
        if (value !== null && value !== undefined) {
          // Safety catch: If your modal is still sending 'file', map it to 'resume' for the backend
          if (key === 'file') {
            formData.append('resume', value);
          } else {
            formData.append(key, value);
          }
        }
      });

      const response = await apiClient.post<ApplyResponse>(`/jobs/${jobId}/apply`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } 
    
    // No physical files attached (e.g. Database CV + AI Cover Letter), safe to send as JSON
    const response = await apiClient.post<ApplyResponse>(`/jobs/${jobId}/apply`, payload);
    return response.data;
  },

  // 3. AI Cover Letter Draft (Extended Timeout)
  draftCoverLetter: async (jobId: string, tone: string = 'Professional') => {
    const response = await apiClient.post<{ coverLetter: string }>(
      `/jobs/${jobId}/draft-cover-letter`, 
      { tone },
      { timeout: 30000 } // Wait up to 30 seconds for AI ghostwriting
    );
    return response.data;
  },

  // 4. Generate AI Markdown CV (Extended Timeout)
  generateCV: async () => {
    const response = await apiClient.get<{ success: boolean; cvText: string }>(
      '/profile/generate-cv',
      { timeout: 45000 } // Wait up to 45 seconds to account for backend retry loops
    );
    return response.data;
  },

  async extractDocumentText(file: File): Promise<{ text: string }> {
  const formData = new FormData();
  formData.append('file', file);
  // Send this to a new backend route (like your ParseCV one) that returns { "text": "extracted content..." }
  const response = await apiClient.post('/api/tools/extract-text', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
}
};