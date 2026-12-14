import api from './api';
import type { Student, StudentDetail, StudentLevelHistoryItem } from '../types';

export const studentService = {
  getAll: () => api.get<Student[]>('/students'),
  getById: (id: string) => api.get<StudentDetail>(`/students/${id}`),
  create: (data: Partial<Student>) => api.post<Student>('/students', data),
  update: (id: string, data: Partial<Student>) => api.put<Student>(`/students/${id}`, data),
  delete: (id: string) => api.delete(`/students/${id}`),
  uploadPhoto: (id: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<{ photoUrl: string }>(`/students/${id}/photo`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadPhotoBase64: (id: string, imageBase64: string) =>
    api.post<{ photoUrl: string; message?: string }>(`/students/${id}/photo-base64`, { imageBase64 }),
  removePhoto: (id: string) =>
    api.delete<{ photoUrl: null; message?: string }>(`/students/${id}/photo`),
  getLevelHistory: (id: string) =>
    api.get<StudentLevelHistoryItem[]>(`/students/${id}/level-history`),
  addLevelHistory: (id: string, data: { subjectId: string; levelId: string; startedAt: string; endedAt?: string | null; notes?: string }) =>
    api.post<StudentLevelHistoryItem>(`/students/${id}/level-history`, data),
  updateLevelHistory: (id: string, historyId: string, data: { subjectId?: string; levelId?: string; startedAt?: string; endedAt?: string | null; notes?: string }) =>
    api.put<StudentLevelHistoryItem>(`/students/${id}/level-history/${historyId}`, data),
  deleteLevelHistory: (id: string, historyId: string) =>
    api.delete(`/students/${id}/level-history/${historyId}`),
};
