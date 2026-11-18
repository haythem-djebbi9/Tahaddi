import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  OneToMany, ManyToOne, JoinColumn,
} from 'typeorm';
import { Program } from '../common/roles.enum';
import { User } from '../users/user.entity';
import { Lesson } from './lesson.entity';

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ unique: true })
  slug: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'enum', enum: Program, default: Program.INTELLIGENCE })
  program: Program;

  @Column({ type: 'int', default: 4 })
  ageMin: number;

  @Column({ type: 'int', default: 12 })
  ageMax: number;

  @Column({ default: 'المستوى الأول' })
  level: string;

  @Column({ nullable: true })
  coverImage: string;

  @Column({ default: false })
  published: boolean;

  // Optional school subject (المادة) this course belongs to.
  @Column({ nullable: true })
  subjectId: string;

  // ---- SEO / GEO ----
  @Column({ default: '' })
  metaTitle: string;

  @Column({ type: 'text', default: '' })
  metaDescription: string;

  @Column({ type: 'simple-array', nullable: true })
  keywords: string[];

  @Column({ type: 'int', default: 0 })
  seoScore: number;

  @Column({ type: 'int', default: 0 })
  geoScore: number;

  @Column({ type: 'jsonb', nullable: true })
  seoReport: any; // { seo:{score,checks[]}, geo:{score,checks[]}, suggestions[] }

  // PUBLIC: catalogue course. GROUPS: a partner's course, only for the members of the groups it is assigned to.
  @Column({ default: 'PUBLIC' })
  visibility: 'PUBLIC' | 'GROUPS';

  @Column()
  teacherId: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @OneToMany(() => Lesson, (l) => l.course, { cascade: true, eager: true })
  lessons: Lesson[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
