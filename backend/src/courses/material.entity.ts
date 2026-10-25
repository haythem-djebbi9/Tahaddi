import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Lesson } from './lesson.entity';

export type MaterialType = 'PDF' | 'IMAGE' | 'LINK' | 'VIDEO';

@Entity('materials')
export class Material {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 'PDF' })
  type: MaterialType;

  @Column()
  title: string;

  @Column()
  fileUrl: string;

  @Column({ nullable: true })
  originalName: string;

  @Column({ type: 'int', default: 0 })
  sizeBytes: number;

  @Column()
  lessonId: string;

  @ManyToOne(() => Lesson, (l) => l.materials, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lessonId' })
  lesson: Lesson;

  @CreateDateColumn()
  createdAt: Date;
}
