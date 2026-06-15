// src/config/env.ts

export const config = {
  // Fallback to localhost if the env variable is missing
  apiUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  
  // You can add other configs here later (e.g., Google OAuth Client ID)
  isProduction: import.meta.env.PROD,
};