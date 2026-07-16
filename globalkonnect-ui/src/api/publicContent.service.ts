import { apiClient } from './client';

export interface AboutContent {
  name: string;
  tagline: string;
  story: string;
  mission: string;
  values: Array<{ title: string; description: string }>;
  stats: Array<{ label: string; value: string }>;
  cta: string;
  ctaButton: string;
}

export interface ContactContent {
  name: string;
  tagline: string;
  description: string;
  supportEmail: string;
  supportPhone: string;
  headquarters: string;
  offices: string[];
  contactMethods: Array<{ title: string; value: string }>;
  formTitle: string;
  formSubtitle: string;
}

export interface PricingContent {
  name: string;
  tagline: string;
  description: string;
  plans: Array<{
    name: string;
    price: string;
    description: string;
    features: string[];
    popular?: boolean;
    buttonText: string;
  }>;
}

export const publicContentService = {
  getAbout: async (): Promise<AboutContent> => {
    const response = await apiClient.get<AboutContent>('/public/about');
    return response.data;
  },
  getContact: async (): Promise<ContactContent> => {
    const response = await apiClient.get<ContactContent>('/public/contact');
    return response.data;
  },
  getPricing: async (): Promise<PricingContent> => {
    const response = await apiClient.get<PricingContent>('/public/pricing');
    return response.data;
  },
  
};
