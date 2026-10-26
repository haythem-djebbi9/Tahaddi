import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';

export type ProductCategory = 'BOOK' | 'POSTER' | 'CARD' | 'OTHER';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ unique: true })
  slug: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ default: 'BOOK' })
  category: ProductCategory;

  @Column({ type: 'numeric', precision: 8, scale: 3, default: 0 })
  price: number;

  @Column({ default: 'د.ت' })
  currency: string;

  @Column({ nullable: true })
  image: string;

  @Column({ default: '' })
  ageRange: string;

  @Column({ type: 'int', default: 100 })
  stock: number;

  @Column({ default: true })
  published: boolean;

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
  seoReport: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
