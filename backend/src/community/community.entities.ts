import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index, ManyToOne, JoinColumn, Generated } from 'typeorm';

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'HIDDEN';

/** A parent's review of Tahaddi; shown publicly once the admin approves it. */
@Entity('parent_reviews')
export class ParentReview {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ nullable: true })
  userId: string;

  @Column()
  parentName: string;

  @Column({ type: 'int', nullable: true })
  childAge: number;

  @Column({ default: '' })
  region: string;

  @Column({ default: '' })
  track: string; // DEVELOPMENT / FOUNDATION / EDUCATION / '' (general)

  @Column({ type: 'int' })
  rating: number; // 1..5

  @Column({ type: 'text' })
  text: string;

  @Index()
  @Column({ default: 'PENDING' })
  status: ReviewStatus;

  @CreateDateColumn()
  createdAt: Date;
}

export type ConsultationStatus = 'NEW' | 'SCHEDULED' | 'DONE' | 'CLOSED';
export const CONSULT_CATEGORIES = ['LEARNING', 'ATTENTION', 'READING', 'BEHAVIOR', 'ORIENTATION', 'SPEECH', 'OTHER'] as const;
export type ConsultCategory = (typeof CONSULT_CATEGORIES)[number];

/** A parent's request for an educational consultation (استشارة) — kept as data for follow-up and statistics. */
@Entity('consultations')
export class Consultation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Generated('increment')
  seq: number;

  @Column({ default: '' })
  number: string; // CS-1001

  @Column({ nullable: true })
  userId: string;

  @Column()
  parentName: string;

  @Column()
  phone: string;

  @Column({ default: '' })
  email: string;

  @Index()
  @Column({ default: '' })
  region: string;

  @Column({ type: 'int' })
  childAge: number;

  @Column({ default: '' })
  grade: string;

  @Index()
  @Column({ default: 'OTHER' })
  category: ConsultCategory;

  @Column({ type: 'text' })
  message: string;

  @Column({ default: 'PHONE' })
  contactBy: string; // PHONE / WHATSAPP / EMAIL

  @Column({ default: '' })
  preferredTime: string;

  @Index()
  @Column({ default: 'NEW' })
  status: ConsultationStatus;

  @Column({ default: '' })
  assignedTo: string;

  @Column({ type: 'timestamp', nullable: true })
  scheduledAt: Date;

  @Column({ type: 'text', default: '' })
  adminNote: string;

  // Gemini: first tips for the parent + triage for the team ({ tips[], summary, urgency, suggestedCategory })
  @Column({ type: 'jsonb', nullable: true })
  ai: any;

  @CreateDateColumn()
  createdAt: Date;
}

export type SalonKind = 'SALON' | 'WORKSHOP' | 'FAIR' | 'MEETUP';

/** Salons, fairs and workshops Tahaddi takes part in, by region. */
@Entity('salons')
export class Salon {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ default: 'SALON' })
  kind: SalonKind;

  @Index()
  @Column()
  region: string;

  @Column({ default: '' })
  city: string;

  @Column({ default: '' })
  venue: string;

  @Column({ type: 'timestamp' })
  startDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  endDate: Date;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ default: '' })
  image: string;

  @Column({ type: 'int', default: 0 })
  capacity: number; // 0 = unlimited

  @Column({ default: true })
  published: boolean;

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('salon_registrations')
export class SalonRegistration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  salonId: string;

  @ManyToOne(() => Salon, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'salonId' })
  salon: Salon;

  @Column({ nullable: true })
  userId: string;

  @Column()
  name: string;

  @Column()
  phone: string;

  @Column({ default: '' })
  region: string;

  @Column({ type: 'int', default: 1 })
  kidsCount: number;

  @CreateDateColumn()
  createdAt: Date;
}
