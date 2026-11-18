import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, ManyToMany, JoinTable, Unique, Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Course } from '../courses/course.entity';

export type PartnerStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED';
export type PartnerKind = 'TEACHER' | 'KINDERGARTEN' | 'CENTER' | 'SCHOOL' | 'ASSOCIATION';
export const PARTNER_KINDS: PartnerKind[] = ['TEACHER', 'KINDERGARTEN', 'CENTER', 'SCHOOL', 'ASSOCIATION'];

/** A partner (teacher, kindergarten, centre…): creates groups, teaches its own courses, orders books at a discount. */
@Entity('partner_profiles')
export class PartnerProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column()
  userId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  organization: string;

  @Column({ default: 'TEACHER' })
  kind: PartnerKind;

  @Column({ default: '' })
  region: string;

  @Column({ default: '' })
  city: string;

  @Column({ type: 'text', default: '' })
  bio: string;

  @Column({ default: 'PENDING' })
  status: PartnerStatus;

  // discount on Tahaddi books, set by the admin
  @Column({ type: 'int', default: 15 })
  discountPercent: number;

  @Column({ type: 'text', default: '' })
  adminNote: string;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('partner_groups')
export class PartnerGroup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  partnerId: string; // the partner's user id

  @Column()
  name: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ default: '' })
  grade: string;

  @Column({ default: '📚' })
  emoji: string;

  // students type this code to join the group
  @Index({ unique: true })
  @Column()
  joinCode: string;

  @ManyToMany(() => Course)
  @JoinTable({ name: 'group_courses', joinColumn: { name: 'groupId' }, inverseJoinColumn: { name: 'courseId' } })
  courses: Course[];

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('group_members')
@Unique(['groupId', 'studentId'])
export class GroupMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  groupId: string;

  @ManyToOne(() => PartnerGroup, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupId' })
  group: PartnerGroup;

  @Index()
  @Column()
  studentId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student: User;

  @CreateDateColumn()
  joinedAt: Date;
}
