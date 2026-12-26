import api from './api';

export interface UploadedAudioResponse {
  id: string;
  url: string;
  sizeBytes: number;
  durationSeconds: number;
  contentType: string;
}

export function extractAudioIdFromUrl(url?: string | null): string | null {
  if (!url) return null;
  const clean = url.split('?')[0].replace(/\/$/, '');
  const seg = clean.split('/').pop() || '';
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg) ? seg : null;
}

export const audioService = {
  uploadProfessorAudio: (
    blob: Blob,
    fileName: string,
    durationSeconds: number,
    contextType: 'sheet' | 'question',
    previousAudioUrl?: string | null
  ) => {
    const fd = new FormData();
    fd.append('file', blob, fileName);
    fd.append('durationSeconds', String(durationSeconds));
    fd.append('contextType', contextType);
    if (previousAudioUrl) {
      fd.append('previousAudioUrl', previousAudioUrl);
    }
    return api.post<UploadedAudioResponse>('/audio/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  uploadStudentAnswerAudio: (
    activityId: string,
    blob: Blob,
    fileName: string,
    durationSeconds: number,
    previousAudioUrl?: string | null
  ) => {
    const fd = new FormData();
    fd.append('file', blob, fileName);
    fd.append('durationSeconds', String(durationSeconds));
    if (previousAudioUrl) {
      fd.append('previousAudioUrl', previousAudioUrl);
    }
    return api.post<UploadedAudioResponse>(`/public/audio/student-answer/${activityId}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  deleteAudioByUrlOrId: (urlOrId: string) => {
    const id = extractAudioIdFromUrl(urlOrId) || urlOrId;
    return api.delete(`/audio/${id}`);
  }
};
