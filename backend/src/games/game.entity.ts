import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Lesson } from '../courses/lesson.entity';

export type GameType = 'QUIZ' | 'TRUEFALSE' | 'MATCH' | 'MEMORY' | 'ORDER' | 'WORD';
export const GAME_TYPES: GameType[] = ['QUIZ', 'TRUEFALSE', 'MATCH', 'MEMORY', 'ORDER', 'WORD'];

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
  // TRUEFALSE => { statements:[{s, answer, explain}] }  MATCH / MEMORY => { pairs:[{left,right}] }
  // ORDER => { instruction, items:[in correct order] }  WORD => { words:[{word, hint, emoji}] }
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
