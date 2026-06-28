import { apiClient } from './client';

// ==========================================
// PROFILE DOMAIN INTERFACES
// ==========================================

export interface ExperienceItem {
  id?: number;
  role: string;
  company: string;
  dates: string;
  desc: string;
}

export interface EducationItem {
  id?: number;
  degree: string;
  school: string;
  dates: string;
}

export interface ProfileLinks {
  linkedin: string;
  github: string;
  portfolio: string;
}

// SEEKER/USER PROFILE
export interface SeekerProfileData {
  userType: 'seeker';
  name: string;
  headline: string;
  location: string;
  about: string;
  skills: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
  links: ProfileLinks;
  views?: number;
  ats_matches?: number;
  availabilityStatus?: string;
  expectedSalary?: string;
  currentCompany?: string;
  visaRequired?: boolean;
  yearsOfExperience?: number;
}

// RECRUITER/COMPANY PROFILE
export interface RecruiterProfileData {
  userType: 'recruiter';
  companyName: string;
  companyTagline: string;
  companyLocation: string;
  companyAbout: string;
  companyWebsite?: string;
  companyLogo?: string;
  companySize?: string;
  companyIndustry?: string;
  companyHQ?: string;
  companyOffices?: string[];
  supportEmail?: string;
  supportPhone?: string;
  socialLinks?: {
    linkedin?: string;
    twitter?: string;
    github?: string;
  };
}

export type ProfileData = SeekerProfileData | RecruiterProfileData;

// ==========================================
// NETWORK USER
// ==========================================

export interface NetworkUser {
  id: string;
  name: string;
  role: string;
  company: string;
  isFollowing: boolean;
  avatarInit: string;
  grad: string;
}

// ==========================================
// RESPONSE TYPES
// ==========================================

export interface ToggleFollowResponse {
  success: boolean;
  isFollowing: boolean;
  message?: string;
}

export interface UpgradePremiumResponse {
  success: boolean;
  message: string;
  isPremium: boolean;
}

// ==========================================
// PROFILE SERVICES ENGINE
// ==========================================

export const profileService = {
  // ========================================
  // FETCH PROFILE
  // ========================================

  getProfile: async (): Promise<ProfileData> => {
    const response =
      await apiClient.get<ProfileData>(
        '/profile'
      );

    return response.data;
  },

  // ========================================
  // UPDATE PROFILE
  // ========================================

  updateProfile: async (
    data: Partial<ProfileData>
  ): Promise<ProfileData> => {
    const response =
      await apiClient.put<ProfileData>(
        '/profile',
        data
      );

    return response.data;
  },

parseCV: async (file: File): Promise<Partial<ProfileData>> => { const formData = new FormData(); formData.append('cv', file); try { const response = await apiClient.post<Partial<ProfileData>>('/profile/parse-cv', formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 45000, }); return response.data; } catch (error: any) { if (error.code === 'ECONNABORTED') { throw new Error("CV analysis service is timing out. Please check your connection or try a smaller file."); } throw error; } },


  getNetwork: async (): Promise<
    NetworkUser[]
  > => {
    const response =
      await apiClient.get<NetworkUser[]>(
        '/network'
      );

    return response.data;
  },

  // ========================================
  // FOLLOW / UNFOLLOW
  // ========================================

  toggleFollow: async (
    targetId: string
  ): Promise<ToggleFollowResponse> => {
    const response =
      await apiClient.post<ToggleFollowResponse>(
        `/network/follow/${targetId}`
      );

    return response.data;
  },

  // ========================================
  // PREMIUM BILLING
  // ========================================

  upgradePremium: async (): Promise<UpgradePremiumResponse> => {
    const response =
      await apiClient.post<UpgradePremiumResponse>(
        '/billing/upgrade'
      );

    return response.data;
  },
};
