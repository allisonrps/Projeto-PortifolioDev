import api from './api';
import type {
  ClassGroup,
  ClassGroupDetail,
  ClassGroupLesson,
  ClassGroupSchedule,
  ClassGroupOnlineActivityBatch,
  ClassGroupManualAssessmentBatch,
} from '../types';

export const classGroupService = {
  getAll: () => api.get<ClassGroup[]>('/classes'),
  getDetail: (id: string) => api.get<ClassGroupDetail>(`/classes/${id}`),
  create: (data: {
    name: string;
    subjectId: string;
    levelId: string;
    description?: string;
    isActive?: boolean;
    studentIds?: string[];
  }) => api.post<ClassGroup>('/classes', data),
  update: (id: string, data: {
    name?: string;
    subjectId?: string;
    levelId?: string;
    description?: string;
    isActive?: boolean;
  }) => api.put<ClassGroup>(`/classes/${id}`, data),
  delete: (id: string) => api.delete(`/classes/${id}`),

  // Membros
  addMembers: (id: string, studentIds: string[], syncActiveSchedules = true) =>
    api.post<ClassGroupDetail>(`/classes/${id}/members`, { studentIds, syncActiveSchedules }),
  removeMember: (id: string, studentId: string) =>
    api.delete(`/classes/${id}/members/${studentId}`),

  // Aulas (anotação compartilhada, presença individual)
  createLesson: (id: string, data: {
    title?: string;
    scheduledAt: string;
    durationMinutes?: number;
    status?: string;
    notes?: string;
    attendances?: { studentId: string; status: string }[];
  }) => api.post<ClassGroupLesson>(`/classes/${id}/lessons`, data),
  updateLesson: (id: string, groupLessonId: string, data: {
    title?: string;
    scheduledAt?: string;
    durationMinutes?: number;
    status?: string;
    notes?: string;
    attendances?: { studentId: string; status: string }[];
  }) => api.put<ClassGroupLesson>(`/classes/${id}/lessons/${groupLessonId}`, data),
  deleteLesson: (id: string, groupLessonId: string) =>
    api.delete(`/classes/${id}/lessons/${groupLessonId}`),

  // Horários
  createSchedule: (id: string, data: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    frequency?: string;
    isRecurring?: boolean;
    validFrom: string;
    validUntil?: string | null;
  }) => api.post<ClassGroupSchedule>(`/classes/${id}/schedules`, data),
  updateSchedule: (id: string, groupScheduleId: string, data: {
    dayOfWeek?: number;
    startTime?: string;
    endTime?: string;
    frequency?: string;
    isRecurring?: boolean;
    validFrom?: string;
    validUntil?: string | null;
  }) => api.put<ClassGroupSchedule>(`/classes/${id}/schedules/${groupScheduleId}`, data),
  endSchedule: (id: string, groupScheduleId: string, endDate: string) =>
    api.post(`/classes/${id}/schedules/${groupScheduleId}/end`, { endDate }),
  deleteSchedule: (id: string, groupScheduleId: string) =>
    api.delete(`/classes/${id}/schedules/${groupScheduleId}`),

  // Atividades Online (replicadas individualmente)
  assignOnlineActivity: (id: string, templateActivityId: string, scheduledAt?: string) =>
    api.post<ClassGroupOnlineActivityBatch>(`/classes/${id}/activities/assign`, { templateActivityId, scheduledAt }),
  deleteOnlineActivityBatch: (id: string, batchId: string) =>
    api.delete(`/classes/${id}/activities/${batchId}`),

  // Lançamentos Manuais (Provas / Exercícios com notas individuais)
  createManualAssessment: (id: string, data: {
    assessmentType: 'exam' | 'exercise';
    title: string;
    scheduledAt: string;
    maxGrade: number;
    notes?: string;
    studentGrades?: { studentId: string; grade?: number | null; notes?: string }[];
  }) => api.post<ClassGroupManualAssessmentBatch>(`/classes/${id}/assessments`, data),
  updateManualAssessment: (id: string, batchId: string, data: {
    assessmentType: 'exam' | 'exercise';
    title?: string;
    scheduledAt?: string;
    maxGrade?: number;
    notes?: string;
    studentGrades: { studentId: string; grade?: number | null; notes?: string }[];
  }) => api.put<ClassGroupManualAssessmentBatch>(`/classes/${id}/assessments/${batchId}`, data),
  deleteManualAssessment: (id: string, batchId: string, type: 'exam' | 'exercise') =>
    api.delete(`/classes/${id}/assessments/${batchId}?type=${type}`),

  // Fichas Pedagógicas
  toggleSheet: (id: string, sheetId: string) =>
    api.post<{ released: boolean }>(`/classes/${id}/sheets/${sheetId}/toggle`),
};
