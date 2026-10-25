import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Lesson } from '../courses/lesson.entity';

export type GameType = 'QUIZ' | 'MATCH' | 'MEMORY' | 'ORDER';

@Entity('games')
export class Game {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ default: 'QUIZ' })
  type: GameType;

  @Column({ type: 'text', default: '' })
  prompt: string;

  // Generated structure: QUIZ => { questions:[{q, options[], answerIndex, explain}] }
  // MATCH => { pairs:[{left,right}] }  MEMORY => { cards:[...] }
  @Column({ type: 'jsonb' })
  content: any;

  @Column({ type: 'int', default: 20 })
  rewardPoints: number;

  @Column({ default: true })
  aiGenerated: boolean;

  @Column({ nullable: true })
  lessonId: string;

  @ManyToOne(() => Lesson, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'lessonId' })
  lesson: Lesson;

  @Column({ nullable: true })
  courseId: string;

  @CreateDateColumn()
  createdAt: Date;
}
