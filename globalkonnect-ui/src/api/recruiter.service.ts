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

export interface UpgradePayload {
  planName: string;
  gateway: 'STRIPE' | 'PAYSTACK' | 'MPESA';
  amount: number;
  currency: string;
  idempotencyKey: string;
  phone?: string;
}

export interface UpgradeResponse {
  isImmediate: boolean;
  message?: string;
  checkoutUrl?: string;
  reference?: string;
}

export const recruiterBillingService = {
  // --------------------------------------------------------------------------
  // READ OPERATIONS
  // --------------------------------------------------------------------------

  // Get Plan quotas and limits
  getOverview: async () => {
    const response = await apiClient.get('/recruiter/billing/overview');
    return response.data;
  },

  // Get invoice ledger
  getInvoices: async () => {
    const response = await apiClient.get('/recruiter/billing/invoices');
    return response.data;
  },

  // Get company tax/billing details
  getComplianceInfo: async () => {
    const response = await apiClient.get('/recruiter/billing/compliance');
    return response.data;
  },

  // Get saved cards and M-Pesa numbers
  getPaymentMethods: async () => {
    const response = await apiClient.get('/recruiter/billing/methods');
    return response.data;
  },

  // --------------------------------------------------------------------------
  // WRITE OPERATIONS
  // --------------------------------------------------------------------------

  // Update company tax/billing details
  updateComplianceInfo: async (data: { taxId: string; billingAddress: string; billingEmails: string[] }) => {
    const response = await apiClient.put('/recruiter/billing/compliance', data);
    return response.data;
  },
initializeStripeUpgrade: async (data: { planName: string, amount: number }) => {
  // This hits the NEW endpoint we just created
  const response = await apiClient.post('/recruiter/billing/verify-upgrade', data);
  return response.data;
},
  /**
   * Initializes secure checkout with the backend Go engine.
   * Required for M-Pesa STK Pushes to generate the prompt.
   */
  initializeUpgrade: async (data: UpgradePayload): Promise<UpgradeResponse> => {
    const response = await apiClient.post<UpgradeResponse>('/recruiter/billing/upgrade', data);
    return response.data;
  },

  // Inside your recruiterBillingService object
verifyAndUpgradePlan: async (data: { planName: string, gateway: string, gatewayReference: string }) => {
  const response = await apiClient.post('/recruiter/billing/verify-upgrade', data);
  return response.data;
},
  /**
   * Acts as the post-payment verification callback for Stripe and Paystack modals.
   * Informs the backend that the client-side gateway reports success.
   */
  upgradePlan: async (planName: string, gatewayReference?: string) => {
    const response = await apiClient.post('/recruiter/billing/upgrade', { 
      planName,
      reference: gatewayReference 
    });
    return response.data;
  },

  // Cancel subscription (downgrade to free tier)
  cancelPlan: async () => {
    const response = await apiClient.post('/recruiter/billing/cancel');
    return response.data;
  },

  // Add a new payment method (Card or M-Pesa)
  addPaymentMethod: async (data: { type: 'card' | 'mpesa'; details: string }) => {
    const response = await apiClient.post('/recruiter/billing/methods', data);
    return response.data;
  },

  // Set a specific payment method as the default billed
  setDefaultPaymentMethod: async (id: string) => {
    const response = await apiClient.put(`/recruiter/billing/methods/${id}/default`);
    return response.data;
  },

  // Export invoices as a downloadable binary file blob
  exportStatement: async () => {
    const response = await apiClient.get('/recruiter/billing/export', {
      responseType: 'blob' 
    });
    return response.data;
  }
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