import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn, ManyToMany, JoinTable,
} from 'typeorm';
import { Subject } from './subject.entity';
import { Course } from '../courses/course.entity';

// A package (الباقة): a set of courses for one subject and one school grade.
// Students request a package; an admin approves it to unlock its courses.
@Entity('packages')
export class LearningPackage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ nullable: true })
  subjectId: string;

  @ManyToOne(() => Subject, { eager: true, nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'subjectId' })
  subject: Subject;

  // e.g. "السنة الأولى ابتدائي"
  @Column({ default: '' })
  grade: string;

  @Column({ default: true })
  published: boolean;

  // ---- pricing: a pack bundles existing courses at a price (0 = free); access stays on admin approval
  @Column({ type: 'numeric', precision: 10, scale: 3, default: 0 })
  price: number;

  // shown struck through to display a discount (null = none)
  @Column({ type: 'numeric', precision: 10, scale: 3, nullable: true })
  oldPrice: number;

  @Column({ default: 'ONE_TIME' })
  billing: 'ONE_TIME' | 'MONTHLY' | 'YEARLY';

  @Column({ default: '' })
  track: string; // DEVELOPMENT / FOUNDATION / EDUCATION / '' (mixed)

  @ManyToMany(() => Course, { eager: true })
  @JoinTable({ name: 'package_courses', joinColumn: { name: 'packageId' }, inverseJoinColumn: { name: 'courseId' } })
  courses: Course[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
