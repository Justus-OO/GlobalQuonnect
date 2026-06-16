import { apiClient } from './client';

// =========================================
// Dashboard Types (Self-Contained)
// =========================================

export interface KPI {
  label: string;
  value: string;
  trend: string;
  status: 'good' | 'excellent' | 'neutral' | 'bad';
  icon: string;
}

export interface ChartData {
  month: string;
  apps: number;
  views: number;
}

export interface RecommendedJob {
  id: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  match: number;
  type: string;
}

export interface PipelineItem {
  id: string;
  company: string;
  role: string;
  date: string;
}

export interface KanbanPipeline {
  saved: PipelineItem[];
  applied: PipelineItem[];
  interviewing: PipelineItem[];
  offers: PipelineItem[];
}

export interface DashboardResponse {
  kpis: KPI[];
  chartData: ChartData[];
  pipeline: KanbanPipeline;
  recommendedJobs: RecommendedJob[];
}

// =========================================
// Dashboard Service
// =========================================

export const dashboardService = {
  getMetrics: async (): Promise<DashboardResponse> => {
    try {
      const { data } = await apiClient.get<DashboardResponse>('/dashboard/metrics');
      return data;
    } catch (error) {
      console.error("Dashboard Service Error:", error);
      throw error;
    }
  }
};