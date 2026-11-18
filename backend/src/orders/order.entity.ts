import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Generated, Index,
} from 'typeorm';

export type OrderStatus = 'NEW' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export const ORDER_STATUSES: OrderStatus[] = ['NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export interface OrderItem {
  productId: string;
  title: string;
  image?: string;
  category: string;
  price: number;
  qty: number;
  lineTotal: number;
}

/** A store order (books, posters, cards). Paid cash on delivery — no online payment. */
@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // running number shown to customers as TH-1001, TH-1002...
  @Column()
  @Generated('increment')
  seq: number;

  @Index({ unique: true })
  @Column()
  number: string;

  @Column()
  customerName: string;

  @Index()
  @Column()
  phone: string;

  @Column({ default: '' })
  email: string;

  @Column()
  governorate: string;

  @Column()
  city: string;

  @Column({ type: 'text' })
  address: string;

  @Column({ type: 'text', default: '' })
  notes: string;

  @Column({ type: 'jsonb' })
  items: OrderItem[];

  @Column({ type: 'numeric', precision: 10, scale: 3, default: 0 })
  subtotal: number;

  @Column({ type: 'numeric', precision: 10, scale: 3, default: 0 })
  deliveryFee: number;

  @Column({ type: 'numeric', precision: 10, scale: 3, default: 0 })
  total: number;

  @Column({ default: 'د.ت' })
  currency: string;

  @Column({ default: 'COD' })
  paymentMethod: string;

  @Index()
  @Column({ default: 'NEW' })
  status: OrderStatus;

  @Column({ type: 'text', default: '' })
  adminNote: string;

  // set when the customer was logged in
  @Column({ nullable: true })
  userId: string;

  // partner orders: discount on the books and the group they are for
  @Column({ type: 'int', default: 0 })
  discountPercent: number;

  @Column({ type: 'numeric', precision: 10, scale: 3, default: 0 })
  discount: number;

  @Column({ nullable: true })
  groupId: string;

  @Column({ default: '' })
  groupName: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
