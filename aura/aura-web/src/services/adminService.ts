import api from './api';
import type { AdminDashboardData } from '../types';

const ADMIN_BASE = '/ops/aura-vault-7x';

export const adminService = {
  getDashboard: () => api.get<AdminDashboardData>(`${ADMIN_BASE}/dashboard`),

  updateProfessorLicense: (
    targetProfessorId: string,
    data: {
      action:
        | 'activate_monthly'
        | 'activate_annual'
        | 'activate_lifetime'
        | 'extend_trial'
        | 'block'
        | 'toggle_admin';
      customDays?: number;
      recordRevenue?: boolean;
    }
  ) => api.post<AdminDashboardData>(`${ADMIN_BASE}/professors/${targetProfessorId}/license`, data),

  preActivateEmail: (data: {
    email: string;
    name?: string;
    planType: 'monthly' | 'annual' | 'lifetime';
    initialPassword?: string;
  }) => api.post<AdminDashboardData>(`${ADMIN_BASE}/pre-activate-email`, data),

  updateGatewayConfig: (apiKey: string) =>
    api.post<AdminDashboardData>(`${ADMIN_BASE}/gateway-config`, { apiKey }),
};
