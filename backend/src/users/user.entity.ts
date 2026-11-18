import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany,
} from 'typeorm';
import { Role } from '../common/roles.enum';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  // Simple login name (used mainly by children: set by their parent).
  @Column({ nullable: true, unique: true })
  username: string;

  @Column({ select: false })
  password: string;

  @Column()
  fullName: string;

  @Column({ type: 'enum', enum: Role, default: Role.STUDENT })
  role: Role;

  @Column({ nullable: true })
  avatarUrl: string;

  // For students: age + the public code a parent uses to link.
  @Column({ type: 'int', nullable: true })
  age: number;

  @Column({ nullable: true, unique: true })
  linkCode: string; // student link code (e.g. "TAH-4821")

  @Column({ type: 'int', default: 0 })
  points: number;

  @Column({ type: 'int', default: 1 })
  level: number;

  @Column({ default: true })
  active: boolean;

  // One of the 24 governorates (parents, partners; children inherit their parent's)
  @Column({ nullable: true })
  region: string;

  @Column({ nullable: true })
  phone: string;

  @CreateDateColumn()
  createdAt: Date;
}
