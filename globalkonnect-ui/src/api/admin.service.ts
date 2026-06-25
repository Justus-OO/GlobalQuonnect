import { apiClient } from '../api/client'; // Adjust this path as needed

export type ReportType = 'Financial' | 'UserActivity' | 'SystemHealth' | 'AIUsage';
export type ReportFormat = 'CSV' | 'XLSX' | 'PDF';

export interface GenerateReportInput {
  type: ReportType;
  format: ReportFormat;
  startDate?: string;
  endDate?: string;
}

// --- Billing & Plans ---
export interface CreateTransactionInput {
  amount: number;
  currency?: string;
  method?: 'MPesa' | 'Stripe' | 'PayPal';
  status?: 'Success' | 'Failed' | 'Refunded' | 'Pending';
  category?: 'SaaS License' | 'Pay Per Post' | 'AI Credits' | 'Boost';
  description?: string;
  gatewayId?: string;
  userId?: string;
  companyId?: string;
}

export interface RefundTransactionInput {
  reason: string;
  amount?: number;
}

export interface BulkBillingActionInput {
  ids: string[];
  action: 'refund' | 'export';
}

export interface UpdateSubscriptionPlanInput {
  tier: string;
}

export interface GrantCreditsInput {
  jobCredits: number;
  aiTokens: number;
}

export interface UpsertPricingPlanInput {
  name: string;
  price: number;
  currency?: string;
  billingInterval?: string;
  jobLimit?: number | null;
  aiTokenLimit: number;
  features: string[];
  isPopular?: boolean;
  isActive?: boolean;
}

export interface GatewayEventInput {
  gateway: string;
  type: string;
  status?: number;
  payload?: any;
  processed: boolean;
  error?: string;
}

// --- Users ---
export type UserRole = 'Candidate' | 'Employer' | 'Admin';
export type UserStatus = 'Active' | 'Pending' | 'Suspended';

export interface CreateAdminUserInput {
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  location?: string;
}

export interface UpdateAdminUserInput {
  name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  phone?: string;
  location?: string;
}

export interface BulkUserActionInput {
  ids: string[];
  action: 'suspend' | 'activate' | 'unsuspend' | 'delete';
}

// --- System Jobs (Requisition Control) ---
export interface SystemActionPayload {
  jobIds: string[];
  action: 'Approve' | 'Quarantine' | 'Purge' | 'Force Retry API Sync' | string;
}

export interface JobConfigUpdatePayload {
  systemReqId: string;
  dataRegion: string;
  owner: string;
}

// ============================================================================
// 2. ADMIN SERVICE EXPORTS
// ============================================================================

export const AdminService = {
  // --------------------------------------------------------------------------
  // REPORTS
  // --------------------------------------------------------------------------
  Reports: {
    getDashboard: async (type?: string) => {
      const response = await apiClient.get('/admin/reports', { params: { type } });
      return response.data;
    },

    generate: async (payload: GenerateReportInput) => {
      const response = await apiClient.post('/admin/reports', payload);
      return response.data;
    },

    download: async (id: string, filename: string) => {
      const response = await apiClient.get(`/admin/reports/${id}/download`, {
        responseType: 'blob', // Critical for file downloads
      });
      triggerBrowserDownload(response.data, filename);
      return response.data;
    },
  },

  // --------------------------------------------------------------------------
  // BILLING & SUBSCRIPTIONS
  // --------------------------------------------------------------------------
  Billing: {
    getDashboard: async (params?: { search?: string; category?: string; status?: string }) => {
      const response = await apiClient.get('/admin/billing', { params });
      return response.data;
    },

    // Transactions
    listTransactions: async (params?: { search?: string; category?: string; status?: string }) => {
      const response = await apiClient.get('/admin/billing/transactions', { params });
      return response.data;
    },
    getTransaction: async (id: string) => {
      const response = await apiClient.get(`/admin/billing/transactions/${id}`);
      return response.data;
    },
    createTransaction: async (payload: CreateTransactionInput) => {
      const response = await apiClient.post('/admin/billing/transactions', payload);
      return response.data;
    },
    refundTransaction: async (id: string, payload: RefundTransactionInput) => {
      const response = await apiClient.post(`/admin/billing/transactions/${id}/refund`, payload);
      return response.data;
    },
    bulkTransactions: async (payload: BulkBillingActionInput) => {
      const response = await apiClient.post('/admin/billing/transactions/bulk', payload);
      return response.data;
    },
    exportLedger: async () => {
      const response = await apiClient.get('/admin/billing/transactions/export', { responseType: 'blob' });
      triggerBrowserDownload(response.data, 'billing-ledger.csv');
    },

    // Subscriptions
    listSubscriptions: async (params?: { search?: string; status?: string }) => {
      const response = await apiClient.get('/admin/billing/subscriptions', { params });
      return response.data;
    },
    getSubscription: async (id: string) => {
      const response = await apiClient.get(`/admin/billing/subscriptions/${id}`);
      return response.data;
    },
    updatePlan: async (companyId: string, payload: UpdateSubscriptionPlanInput) => {
      const response = await apiClient.put(`/admin/billing/subscriptions/${companyId}/plan`, payload);
      return response.data;
    },
    grantCredits: async (companyId: string, payload: GrantCreditsInput) => {
      const response = await apiClient.post(`/admin/billing/subscriptions/${companyId}/credits`, payload);
      return response.data;
    },
    cancelSubscription: async (companyId: string) => {
      const response = await apiClient.post(`/admin/billing/subscriptions/${companyId}/cancel`);
      return response.data;
    },

    // Pricing Plans
    listPricingPlans: async (includeInactive: boolean = false) => {
      const response = await apiClient.get('/admin/pricing-plans', { params: { includeInactive } });
      return response.data;
    },
    createPricingPlan: async (payload: UpsertPricingPlanInput) => {
      const response = await apiClient.post('/admin/pricing-plans', payload);
      return response.data;
    },
    updatePricingPlan: async (id: string, payload: UpsertPricingPlanInput) => {
      const response = await apiClient.put(`/admin/pricing-plans/${id}`, payload);
      return response.data;
    },
    deactivatePricingPlan: async (id: string) => {
      const response = await apiClient.post(`/admin/pricing-plans/${id}/deactivate`);
      return response.data;
    },

    // Gateway Logs
    listGatewayLogs: async () => {
      const response = await apiClient.get('/admin/gateway-logs');
      return response.data;
    },
    recordGatewayEvent: async (payload: GatewayEventInput) => {
      const response = await apiClient.post('/admin/gateway-logs', payload);
      return response.data;
    },
    replayGatewayEvent: async (id: string) => {
      const response = await apiClient.post(`/admin/gateway-logs/${id}/replay`);
      return response.data;
    },
  },

  // --------------------------------------------------------------------------
  // USERS
  // --------------------------------------------------------------------------
  Users: {
    list: async (params?: { search?: string; role?: string; status?: string }) => {
      const response = await apiClient.get('/admin/users', { params });
      return response.data;
    },
    exportCSV: async () => {
      const response = await apiClient.get('/admin/users/export', { responseType: 'blob' });
      triggerBrowserDownload(response.data, 'globalkonnect-users.csv');
    },
    create: async (payload: CreateAdminUserInput) => {
      const response = await apiClient.post('/admin/users', payload);
      return response.data;
    },
    update: async (id: string, payload: UpdateAdminUserInput) => {
      const response = await apiClient.put(`/admin/users/${id}`, payload);
      return response.data;
    },
    setStatus: async (id: string, status: UserStatus) => {
      const response = await apiClient.put(`/admin/users/${id}/status`, { status });
      return response.data;
    },
    delete: async (id: string) => {
      const response = await apiClient.delete(`/admin/users/${id}`);
      return response.data;
    },
    bulkAction: async (payload: BulkUserActionInput) => {
      const response = await apiClient.post('/admin/users/bulk', payload);
      return response.data;
    },
    sendPasswordReset: async (data: { token: string; new_password: string }) => {
    const response = await apiClient.post('/auth/reset-password', data);
      return response.data;
    },
    forceLogout: async (id: string) => {
      const response = await apiClient.post(`/admin/users/${id}/force-logout`);
      return response.data;
    },
  },

  // --------------------------------------------------------------------------
  // SYSTEM JOBS (REQUISITION CONTROL CENTER)
  // --------------------------------------------------------------------------
  SystemJobs: {
    list: async () => {
      const response = await apiClient.get('/admin/jobs');
      return response.data;
    },
    executeAction: async (payload: SystemActionPayload) => {
      const response = await apiClient.post('/admin/jobs/action', payload);
      return response.data;
    },
    updateConfig: async (id: string, payload: JobConfigUpdatePayload) => {
      const response = await apiClient.put(`/admin/jobs/${id}`, payload);
      return response.data;
    }
  }
};

// ============================================================================
// 3. UTILS
// ============================================================================

/**
 * Helper utility to trigger a file download from a Blob response in the browser
 */
function triggerBrowserDownload(blobData: Blob | any, filename: string) {
  // Ensure it's a blob
  const blob = blobData instanceof Blob ? blobData : new Blob([blobData]);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  link.parentNode?.removeChild(link);
  window.URL.revokeObjectURL(url);
}