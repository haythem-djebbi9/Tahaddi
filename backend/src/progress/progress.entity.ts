import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Unique,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Lesson } from '../courses/lesson.entity';

@Entity('progress')
@Unique(['studentId', 'lessonId'])
export class Progress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  studentId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column()
  lessonId: string;

  @ManyToOne(() => Lesson, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lessonId' })
  lesson: Lesson;

  @Column()
  courseId: string;

  @Column({ default: false })
  completed: boolean;

  @Column({ type: 'int', default: 0 })
  score: number; // quiz / game score 0-100

  @Column({ type: 'int', default: 0 })
  timeSpentSec: number;

  // Parent-only analytic note (generated / teacher). Student never sees this.
  @Column({ type: 'text', nullable: true })
  parentNote: string;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
