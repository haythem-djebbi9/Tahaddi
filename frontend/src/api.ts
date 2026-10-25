import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tahaddi_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const fileUrl = (path?: string) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return path; // vite proxies /uploads
};

export const PROGRAM_LABELS: Record<string, string> = {
  INTELLIGENCE: 'تنمية الذكاء والتركيز',
  READING: 'تحدي القراءة',
  BRAIN: 'تحدي الدماغ',
};

export const PROGRAM_COLORS: Record<string, string> = {
  INTELLIGENCE: 'bg-amber-100 text-amber-700',
  READING: 'bg-pink-100 text-pink-700',
  BRAIN: 'bg-blue-100 text-blue-700',
};
