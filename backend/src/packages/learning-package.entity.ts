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

  @ManyToMany(() => Course, { eager: true })
  @JoinTable({ name: 'package_courses', joinColumn: { name: 'packageId' }, inverseJoinColumn: { name: 'courseId' } })
  courses: Course[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
