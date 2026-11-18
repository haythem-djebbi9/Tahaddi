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
  BRAIN: 'المهارات العقلية',
  INTELLIGENCE: 'المهارات الذكية',
  READING: 'تأسيس القراءة والكتابة',
  NUMBERS: 'تأسيس الحساب',
  CURRICULUM: 'المنظومة الدراسية',
};

export const PROGRAM_COLORS: Record<string, string> = {
  BRAIN: 'bg-blue-100 text-blue-700',
  INTELLIGENCE: 'bg-amber-100 text-amber-700',
  READING: 'bg-pink-100 text-pink-700',
  NUMBERS: 'bg-emerald-100 text-emerald-700',
  CURRICULUM: 'bg-violet-100 text-violet-700',
};

export const PROGRAM_ICONS: Record<string, string> = { BRAIN: '🧠', INTELLIGENCE: '💡', READING: '📖', NUMBERS: '🔢', CURRICULUM: '🎒' };

/** «برامجنا» in three tracks; every program belongs to one. */
export const TRACKS = [
  {
    key: 'DEVELOPMENT', label: 'التطوير', title: 'برامج التطوير', path: '/programs/development', emoji: '🚀',
    tagline: 'المهارات العقلية والمهارات الذكية', color: 'from-blue-100 to-sky-50', accent: 'text-brand-blue', btn: 'btn-blue',
    desc: 'برامج تنمّي التفكير والذاكرة والتركيز وحل المشكلات، لبناء طفل أذكى وأكثر ثقة.',
    programs: ['BRAIN', 'INTELLIGENCE'], hero: '/assets/heroes/brain.jpg',
  },
  {
    key: 'FOUNDATION', label: 'التأسيسية', title: 'البرامج التأسيسية', path: '/programs/foundation', emoji: '🌱',
    tagline: 'تأسيس القراءة والكتابة والحساب', color: 'from-pink-100 to-rose-50', accent: 'text-brand-pink', btn: 'btn-pink',
    desc: 'نؤسّس الطفل خطوة بخطوة: الحروف والأصوات، القراءة الأولى، الأعداد والعدّ والحساب.',
    programs: ['READING', 'NUMBERS'], hero: '/assets/heroes/reading.jpg',
  },
  {
    key: 'EDUCATION', label: 'التعليمية', title: 'البرامج التعليمية', path: '/programs/education', emoji: '🎒',
    tagline: 'المنظومة الدراسية للابتدائي', color: 'from-violet-100 to-purple-50', accent: 'text-brand-purple', btn: 'btn-yellow',
    desc: 'دروس المواد حسب السنة الدراسية (العربية، الرياضيات، الإيقاظ العلمي، الفرنسية…) في باقات تُفعَّل بموافقة الإدارة.',
    programs: ['CURRICULUM'], hero: '/assets/heroes/platform.jpg',
  },
] as const;

export const trackOf = (program?: string) => TRACKS.find((t) => (t.programs as readonly string[]).includes(program || ''));

export const PARTNER_KINDS: Record<string, string> = {
  TEACHER: 'معلم / معلمة', KINDERGARTEN: 'روضة أطفال', CENTER: 'مركز تعليمي', SCHOOL: 'مدرسة خاصة', ASSOCIATION: 'جمعية',
};
