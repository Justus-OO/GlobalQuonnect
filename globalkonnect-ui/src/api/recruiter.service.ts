import type { ConnectionUser } from '../pages/user/chat/Chat';
import { apiClient } from './client';

// ============================================================================
// 1. JOBS MANAGEMENT INTERFACES & SERVICE
// ============================================================================

export interface FunnelMetrics {
  total: number;
  screening: number;
  interview: number;
  offer: number;
}

export interface CompanyJob {
  id: string;
  title: string;
  location: string;
  type: string;
  workModel: string;
  status: string;
  salary: string;
  postedAt: string;
  metrics: FunnelMetrics;
}

export const recruiterJobsService = {
  // Fetch all jobs for the dashboard/manage jobs table
  getCompanyJobs: async (): Promise<CompanyJob[]> => {
    const response = await apiClient.get<CompanyJob[]>('/recruiter/jobs');
    return response.data;
  },

  // Create a new requisition
  createJob: async (jobData: Record<string, any>) => {
    const response = await apiClient.post('/recruiter/jobs', jobData);
    return response.data;
  },

  // Update details from the drawer
  updateJob: async (jobId: string, updateData: Record<string, any>) => {
    const response = await apiClient.put(`/recruiter/jobs/${jobId}`, updateData);
    return response.data;
  },

  // Bulk actions for the top toolbar
  bulkUpdateStatus: async (jobIds: string[], status: string) => {
    const response = await apiClient.post('/recruiter/jobs/bulk-status', { jobIds, status });
    return response.data;
  },

  bulkDeleteJobs: async (jobIds: string[]) => {
    const response = await apiClient.post('/recruiter/jobs/bulk-delete', { jobIds });
    return response.data;
  },

  // Duplicate an existing job
  duplicateJob: async (jobId: string) => {
    const response = await apiClient.post(`/recruiter/jobs/${jobId}/duplicate`);
    return response.data;
  }
};


// ============================================================================
// 2. ATS (APPLICANT TRACKING) INTERFACES & SERVICE
// ============================================================================

export interface ATSJobOption {
  id: string;
  label: string;
}

export interface ApplicantAIAnalysis {
  pros: string[];
  cons: string[];
  summary: string;
}

export interface AIScreeningResult {
  match_score: number;
  summary: string;
  strengths: string[];
  gaps_and_weaknesses: string[];
  recommended_questions: string[];
  automated_action: string;
}

export interface Applicant {
  id: string;
  name: string;
  jobId: string;
  jobTitle: string;
  matchScore: number;
  stage: 'New' | 'Screening' | 'Interview' | 'Offer' | 'Rejected';
  appliedDate: string;
  lastActive: string;
  avatarInitials: string;
  avatarColor: string;
  experience: string;
  location: string;
  currentRole: string;
  expectedSalary: string;
  skills: string[];
  aiAnalysis: ApplicantAIAnalysis;
  interviewDate?: string;
}

export const recruiterATSService = {
  // Fetch the list of active jobs for the top-right ATS dropdown
  getJobDropdown: async (): Promise<ATSJobOption[]> => {
    const response = await apiClient.get<ATSJobOption[]>('/recruiter/ats/dropdown');
    return response.data;
  },

  // Load all applicants for the selected job board
  getApplicants: async (jobId: string): Promise<Applicant[]> => {
    const response = await apiClient.get<Applicant[]>(`/recruiter/ats/jobs/${jobId}/applicants`);
    return response.data;
  },

  // Move candidate to a new stage (New, Screening, Interview, Offer, Rejected)
  updateStage: async (applicantId: string, stage: string, interviewDate?: string) => {
    const response = await apiClient.put(`/recruiter/ats/applicants/${applicantId}/stage`, {
      stage,
      interviewDate
    });
    return response.data;
  },

  // Fetch the secure URL to view/download the candidate's resume
  getResumeUrl: async (applicantId: string): Promise<{ url: string }> => {
    const response = await apiClient.get<{ url: string }>(`/recruiter/ats/applicants/${applicantId}/resume`);
    return response.data;
  },

  analyzeApplicant: async (applicantId: string): Promise<AIScreeningResult> => {
    const response = await apiClient.post(`/recruiter/ats/applicants/${applicantId}/analyze`);
    return response.data;
  },
};


// ============================================================================
// 3. SOURCING SERVICE
// ============================================================================

export interface Candidate {
  id: string;
  name: string;
  headline: string;
  currentCompany: string;
  location: string;
  experience: number;
  expectedSalary: string;
  matchScore: number;
  skills: string[];
  status: 'Open to work' | 'Passive' | 'Interviewing' | 'Do Not Contact';
  visaRequired: boolean;
  avatarInitials: string;
  avatarColor: string;
  education: string;
  lastActive: string;
  aiSummary: string;
  isSaved?: boolean;
}

export const recruiterSourcingService = {
  searchTalent: async (filters: {
    q: string;
    status: string;
    visa: string;
    minExperience: number;
    pool: string;
  }): Promise<Candidate[]> => {
    const params = new URLSearchParams({
      q: filters.q,
      status: filters.status,
      visa: filters.visa,
      minExperience: filters.minExperience.toString(),
      pool: filters.pool
    });
    const response = await apiClient.get<Candidate[]>(`/recruiter/talent/search?${params.toString()}`);
    return response.data;
  },

  toggleSave: async (candidateId: string): Promise<{ saved: boolean }> => {
    const response = await apiClient.post<{ saved: boolean }>(`/recruiter/talent/${candidateId}/save`);
    return response.data;
  },

  inviteToJob: async (candidateId: string, jobId: string) => {
    const response = await apiClient.post(`/recruiter/talent/${candidateId}/invite`, { jobId });
    return response.data;
  },
  autoSourceCandidates: async (jobId: string): Promise<{ invited_count: number; message: string }> => {
    const response = await apiClient.post<{ invited_count: number; message: string }>(
      '/recruiter/ats/auto-source', 
      { jobId }
    );
    return response.data;
  }
};


// ============================================================================
// 4. BILLING & UPGRADES SERVICE
// ============================================================================

export interface UpgradePayload {
  planName: string;
  gateway: 'STRIPE' | 'PAYSTACK' | 'MPESA';
  idempotencyKey: string;
  amount?: number;
  currency?: string;
  phone?: string;
}

export interface UpgradeResponse {
  isImmediate?: boolean;
  success?: boolean;
  status?: string;
  message?: string;
  checkoutUrl?: string;
  actionUrl?: string;
  reference?: string;
}

export interface BillingPlan {
  id?: number | string;
  name: string;
  price?: string;
  priceUSD?: number | string;
  amount?: number | string;
  description?: string;
  limit?: string;
  features?: string[];
  popular?: boolean;
  buttonText?: string;
}

export const recruiterBillingService = {
  // --- READ OPERATIONS ---
  getOverview: async () => (await apiClient.get('/recruiter/billing/overview')).data,
  getInvoices: async () => (await apiClient.get('/billing/invoices')).data,
  getSeekerInvoices: async () => (await apiClient.get('/billing/invoices')).data,
  getComplianceInfo: async () => (await apiClient.get('/recruiter/billing/compliance')).data,
  getPaymentMethods: async () => (await apiClient.get('/recruiter/billing/methods')).data,





// Inside recruiterBillingService
pollPaymentStatus: async (gatewayRef: string, maxAttempts = 15, intervalMs = 4000) => {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const response = await apiClient.get(`/payment/status/${gatewayRef}`);
      const status = response.data.status;

      // 🚀 CRITICAL FIX: Break loop if terminal state is reached
      if (status === 'SUCCESS' || status === 'FAILED') {
        return status;
      }
      
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    } catch (err) {
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
  }
  return 'PENDING';
},


  getPricingPlans: async (): Promise<{ plans?: BillingPlan[] } | BillingPlan[]> => {
    const response = await apiClient.get('/public/pricing');
    return response.data;
  },

  // --- WRITE OPERATIONS ---
  updateComplianceInfo: async (data: { taxId: string; billingAddress: string; billingEmails: string[] }) => 
    (await apiClient.put('/recruiter/billing/compliance', data)).data,

  /**
   * INITIALIZE RECRUITER: Calls the backend to start the checkout (Stripe Intent / M-Pesa STK)
   * Added 45-second timeout to prevent premature drops while waiting for gateway networks.
   */
  initializeUpgrade: async (data: UpgradePayload): Promise<UpgradeResponse> => {
    const response = await apiClient.post<UpgradeResponse>('/recruiter/billing/upgrade', data, {
      timeout: 45000 
    });
    return response.data;
  },

  /**
   * VERIFY & FULFILL RECRUITER: After Stripe/Paystack modal closes with a reference.
   * Added 45-second timeout.
   */
  verifyAndUpgradePlan: async (data: { planName: string; gateway: string; gatewayReference: string }) => {
    const response = await apiClient.post('/recruiter/billing/verify-upgrade', data, {
      timeout: 45000
    });
    return response.data;
  },

  /**
   * INITIALIZE SEEKER: Starts checkout for standard seeker accounts (Credits / Premium Passport)
   * Added 45-second timeout to prevent premature drops while waiting for gateway networks.
   */
  initializeSeekerUpgrade: async (data: UpgradePayload): Promise<UpgradeResponse> => {
    const response = await apiClient.post<UpgradeResponse>('/billing/upgrade', data, {
      timeout: 45000
    });
    return response.data;
  },

  /**
   * VERIFY & FULFILL SEEKER: Verifies payment and instantly credits the seeker account.
   * Added 45-second timeout.
   */
  verifySeekerUpgrade: async (data: { planName: string; gateway: string; gatewayReference: string }) => {
    const response = await apiClient.post('/billing/verify-upgrade', data, {
      timeout: 45000
    });
    return response.data;
  },

  cancelPlan: async () => (await apiClient.post('/recruiter/billing/cancel')).data,
  addPaymentMethod: async (data: { type: 'card' | 'mpesa'; details: string }) => 
    (await apiClient.post('/recruiter/billing/methods', data)).data,
  
  setDefaultPaymentMethod: async (id: string) => 
    (await apiClient.put(`/recruiter/billing/methods/${id}/default`)).data,

  exportStatement: async () => 
    (await apiClient.get('/recruiter/billing/export', { responseType: 'blob' })).data
};


// ============================================================================
// 5. DASHBOARD SERVICE
// ============================================================================

export const recruiterDashboardService = {
  getSnapshot: async () => {
    const response = await apiClient.get('/recruiter/dashboard');
    return response.data;
  },

  getMessageableApplicants: async (): Promise<ConnectionUser[]> => {
    const response = await apiClient.get('/recruiter/ats/applicants/messageable');
    return response.data;
  }
};