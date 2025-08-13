import { apiRequest } from "./queryClient";

export interface User {
  id: string;
  email: string;
  fullName?: string;
}

export interface AuthResponse {
  user: User;
}

export const authApi = {
  register: async (data: { email: string; password: string; fullName: string }) => {
    const response = await apiRequest("POST", "/api/auth/register", data);
    return response.json() as Promise<AuthResponse>;
  },

  login: async (data: { email: string; password: string }) => {
    const response = await apiRequest("POST", "/api/auth/login", data);
    return response.json() as Promise<AuthResponse>;
  },

  logout: async () => {
    const response = await apiRequest("POST", "/api/auth/logout");
    return response.json();
  },

  me: async () => {
    const response = await apiRequest("GET", "/api/auth/me");
    return response.json() as Promise<{ user: User }>;
  },
};
