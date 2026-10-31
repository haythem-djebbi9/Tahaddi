import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn, Unique,
} from 'typeorm';
import { User } from '../users/user.entity';
import { LearningPackage } from './learning-package.entity';

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED';

// A student's access to a package. No payment: an admin approves or rejects.
@Entity('package_requests')
@Unique(['studentId', 'packageId'])
export class PackageRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  studentId: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column()
  packageId: string;

  @ManyToOne(() => LearningPackage, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'packageId' })
  package: LearningPackage;

  @Column({ default: 'PENDING' })
  status: RequestStatus;

  // Who asked: the student themself or their parent.
  @Column({ nullable: true })
  requestedById: string;

  @Column({ default: 'STUDENT' })
  requestedByRole: string;

  @Column({ type: 'text', nullable: true })
  message: string;

  // Admin's note on approval / rejection.
  @Column({ type: 'text', nullable: true })
  note: string;

  @Column({ nullable: true })
  decidedById: string;

  @Column({ type: 'timestamp', nullable: true })
  decidedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
