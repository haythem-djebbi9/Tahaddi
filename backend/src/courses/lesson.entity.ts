import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Course } from './course.entity';
import { Material } from './material.entity';

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', default: '' })
  content: string;

  @Column({ nullable: true })
  videoUrl: string;

  @Column({ type: 'int', default: 10 })
  durationMin: number;

  @Column({ type: 'int', default: 0 })
  order: number;

  // Chapter / unit name used to group lessons in the course player.
  @Column({ default: '' })
  section: string;

  @Column({ type: 'int', default: 10 })
  points: number;

  @Column()
  courseId: string;

  @ManyToOne(() => Course, (c) => c.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @OneToMany(() => Material, (m) => m.lesson, { cascade: true, eager: true })
  materials: Material[];

  @CreateDateColumn()
  createdAt: Date;
}
