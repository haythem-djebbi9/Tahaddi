import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

// A school subject (المادة), e.g. العربية، الرياضيات، الإيقاظ العلمي.
@Entity('subjects')
export class Subject {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ type: 'text', default: '' })
  description: string;

  // Name of a 3D icon from the frontend library (e.g. 'book', 'numbers').
  @Column({ default: 'book' })
  icon: string;

  // Colour key used by the UI: pink | blue | amber | green | purple | sky | rose | orange.
  @Column({ default: 'blue' })
  color: string;

  @Column({ type: 'int', default: 0 })
  order: number;

  @CreateDateColumn()
  createdAt: Date;
}
