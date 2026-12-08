import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Unique, Index } from 'typeorm';
import { User } from '../users/user.entity';

export type TestMode = 'ONLINE' | 'PAPER';
export type TestAudience = 'ALL' | 'ASSIGNED';
export type QuestionType = 'MCQ' | 'TF' | 'SHORT' | 'OPEN';
export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[]; // MCQ
  answerIndex?: number; // MCQ
  answer?: string; // TF: 'true' | 'false'; SHORT: expected answer; OPEN: model answer / rubric
  points: number;
}

/** A level test (تقييم) built by the admin, often imported from a PDF. */
@Entity('assessments')
export class Assessment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', default: '' })
  instructions: string;

  @Column({ default: '' })
  track: string; // DEVELOPMENT / FOUNDATION / EDUCATION / '' (general)

  @Column({ default: '' })
  subject: string;

  @Column({ default: '' })
  grade: string;

  @Column({ type: 'int', default: 4 })
  ageMin: number;

  @Column({ type: 'int', default: 12 })
  ageMax: number;

  @Column({ type: 'int', default: 0 })
  durationMin: number; // 0 = no time limit

  @Column({ type: 'jsonb', default: [] })
  questions: Question[];

  @Column({ default: '' })
  sourcePdf: string;

  // ONLINE: the child answers the questions on the site. PAPER: the child gets the PDF itself, answers on paper
  // and sends photos of the pages; the admin (or the AI) marks it out of 20.
  @Column({ default: 'ONLINE' })
  mode: TestMode;

  // ALL: every child whose age fits sees it. ASSIGNED: only the children the admin sent it to.
  @Column({ default: 'ALL' })
  audience: TestAudience;

  // correction guide for paper tests (seen by the admin and the AI only)
  @Column({ type: 'text', default: '' })
  answerKey: string;

  @Column({ default: false })
  published: boolean;

  @Column()
  createdBy: string;

  @CreateDateColumn()
  createdAt: Date;
}

export type AttemptStatus = 'SUBMITTED' | 'GRADED' | 'REVIEWED';
export interface QuestionResult { qid: string; points: number | null; max: number; correct?: boolean; feedback?: string; by: 'AUTO' | 'AI' | 'ADMIN' | 'PENDING' }

@Entity('assessment_attempts')
@Unique(['assessmentId', 'studentId'])
export class AssessmentAttempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  assessmentId: string;

  @ManyToOne(() => Assessment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assessmentId' })
  assessment: Assessment;

  @Index()
  @Column()
  studentId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column({ type: 'jsonb', default: {} })
  answers: Record<string, any>;

  @Column({ type: 'jsonb', default: [] })
  results: QuestionResult[];

  @Column({ type: 'float', default: 0 })
  score: number;

  @Column({ type: 'float', default: 0 })
  maxScore: number;

  @Column({ type: 'float', nullable: true })
  grade20: number; // mark out of 20

  @Column({ default: '' })
  level: string; // ممتاز / جيد / متوسط / يحتاج دعماً

  @Column({ default: 'SUBMITTED' })
  status: AttemptStatus;

  @Column({ type: 'text', default: '' })
  aiSummary: string;

  @Column({ type: 'text', default: '' })
  reviewerNote: string;

  // results are shown to the student and the parent only once the admin releases them
  @Column({ default: false })
  released: boolean;

  @Column({ type: 'int', default: 0 })
  timeSpentSec: number;

  // paper tests: photos / PDF of the child's pages
  @Column({ type: 'jsonb', default: [] })
  answerFiles: string[];

  @CreateDateColumn()
  submittedAt: Date;
}

export type TestRequestStatus = 'PENDING' | 'SENT' | 'DECLINED';

/**
 * «اختبار تقييم المستوى» asked by a parent for a child (or sent directly by the admin): the admin answers by
 * sending a test, which then appears in the child's space.
 */
@Entity('test_requests')
export class TestRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  studentId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column({ type: 'uuid', nullable: true })
  parentId: string | null; // null = sent by the admin without a request

  @Column({ type: 'text', default: '' })
  note: string; // the parent's message (class, subject, worries…)

  @Column({ default: 'PENDING' })
  status: TestRequestStatus;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  assessmentId: string | null;

  @ManyToOne(() => Assessment, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assessmentId' })
  assessment: Assessment | null;

  @Column({ type: 'text', default: '' })
  adminNote: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  sentAt: Date | null;
}
