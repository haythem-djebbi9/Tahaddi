import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Game } from './game.entity';

@Entity('game_attempts')
export class GameAttempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  studentId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column()
  gameId: string;

  @ManyToOne(() => Game, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'gameId' })
  game: Game;

  @Column({ type: 'int', default: 0 })
  score: number;

  @Column({ type: 'int', default: 0 })
  maxScore: number;

  @Column({ type: 'jsonb', nullable: true })
  answers: any;

  @CreateDateColumn()
  playedAt: Date;
}
