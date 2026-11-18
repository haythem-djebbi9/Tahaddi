export enum Role {
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER',
  PARENT = 'PARENT',
  STUDENT = 'STUDENT',
  PARTNER = 'PARTNER', // teacher / kindergarten / centre with its own groups
}

export enum Program {
  INTELLIGENCE = 'INTELLIGENCE', // المهارات الذكية — تنمية الذكاء والتركيز
  BRAIN = 'BRAIN', // المهارات العقلية — تحدي الدماغ
  READING = 'READING', // تأسيس القراءة والكتابة — تحدي القراءة
  NUMBERS = 'NUMBERS', // تأسيس الحساب
  CURRICULUM = 'CURRICULUM', // المنظومة الدراسية (المواد والباقات)
}

/** The three tracks of "برامجنا": each program belongs to exactly one. */
export enum Track {
  DEVELOPMENT = 'DEVELOPMENT', // التطوير
  FOUNDATION = 'FOUNDATION', // التأسيسية
  EDUCATION = 'EDUCATION', // التعليمية
}

export const TRACK_OF: Record<Program, Track> = {
  [Program.BRAIN]: Track.DEVELOPMENT,
  [Program.INTELLIGENCE]: Track.DEVELOPMENT,
  [Program.READING]: Track.FOUNDATION,
  [Program.NUMBERS]: Track.FOUNDATION,
  [Program.CURRICULUM]: Track.EDUCATION,
};

export const programsOf = (t: Track) => (Object.keys(TRACK_OF) as Program[]).filter((p) => TRACK_OF[p] === t);

export const TRACK_LABELS: Record<Track, string> = {
  [Track.DEVELOPMENT]: 'التطوير',
  [Track.FOUNDATION]: 'التأسيسية',
  [Track.EDUCATION]: 'التعليمية',
};

export const PROGRAM_LABELS: Record<Program, string> = {
  [Program.BRAIN]: 'المهارات العقلية',
  [Program.INTELLIGENCE]: 'المهارات الذكية',
  [Program.READING]: 'تأسيس القراءة والكتابة',
  [Program.NUMBERS]: 'تأسيس الحساب',
  [Program.CURRICULUM]: 'المنظومة الدراسية',
};
