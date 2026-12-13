import api from './api';
import type { AuthResponse, Professor } from '../types';

export const authService = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }),
  register: (name: string, email: string, password: string, confirmPassword: string) =>
    api.post<AuthResponse>('/auth/register', { name, email, password, confirmPassword }),
  getProfile: () => api.get<Professor>('/auth/profile'),
  updateProfile: (data: Partial<Professor>) => api.put<Professor>('/auth/profile', data),
  changePassword: (data: any) => api.post('/auth/change-password', data),
  uploadPhoto: (imageBase64: string) =>
    api.post<Professor>('/auth/photo', { imageBase64 }),
  removePhoto: () => api.delete<Professor>('/auth/photo'),
};
