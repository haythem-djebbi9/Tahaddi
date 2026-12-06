import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.module';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, In, Repository } from 'typeorm';
import { Order, OrderItem, OrderStatus, ORDER_STATUSES } from './order.entity';
import { Product } from '../products/product.entity';
import { PartnerGroup, PartnerProfile } from '../partners/partner.entities';
import { CreateOrderDto, UpdateOrderDto } from './dto';

export const DELIVERY_FEE = 7;
export const FREE_DELIVERY_FROM = 100;
const round3 = (n: number) => Math.round(n * 1000) / 1000;

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private orders: Repository<Order>,
    @InjectRepository(Product) private products: Repository<Product>,
    @InjectRepository(PartnerProfile) private partners: Repository<PartnerProfile>,
    @InjectRepository(PartnerGroup) private groups: Repository<PartnerGroup>,
    private db: DataSource,
    private notes: NotificationsService,
  ) {}

  /** Place an order: prices and stock come from the database, never from the browser. */
  async create(dto: CreateOrderDto, userId?: string) {
    // merge duplicate lines of the same product
    const qtyById = new Map<string, number>();
    for (const it of dto.items) qtyById.set(it.productId, Math.min(20, (qtyById.get(it.productId) || 0) + it.qty));

    // approved partners get their discount; they may order for one of their groups
    const partner = userId ? await this.partners.findOne({ where: { userId } }) : null;
    const pct = partner?.status === 'APPROVED' ? partner.discountPercent : 0;
    let group: PartnerGroup | null = null;
    if (dto.groupId) {
      group = await this.groups.findOne({ where: { id: dto.groupId } });
      if (!group || !partner || group.partnerId !== userId) throw new BadRequestException('المجموعة غير صحيحة');
    }

    const order = await this.db.transaction(async (m) => {
      const products = await m.getRepository(Product).find({ where: { id: In([...qtyById.keys()]) } });
      const items: OrderItem[] = [];
      for (const [id, qty] of qtyById) {
        const p = products.find((x) => x.id === id);
        if (!p || !p.published) throw new BadRequestException('أحد المنتجات لم يعد متوفراً، حدّث السلة');
        if (p.stock < qty) throw new BadRequestException(`الكمية المتوفرة من «${p.title}» هي ${p.stock} فقط`);
        const price = Number(p.price);
        items.push({ productId: p.id, title: p.title, image: p.image, category: p.category, price, qty, lineTotal: round3(price * qty) });
      }
      for (const it of items) await m.getRepository(Product).decrement({ id: it.productId }, 'stock', it.qty);

      const subtotal = round3(items.reduce((s, it) => s + it.lineTotal, 0));
      const discount = round3((subtotal * pct) / 100);
      const deliveryFee = subtotal - discount >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
      const repo = m.getRepository(Order);
      const saved = await repo.save(repo.create({
        number: `TMP-${Date.now()}-${Math.random()}`,
        customerName: dto.customerName.trim(), phone: dto.phone.replace(/\s/g, ''), email: (dto.email || '').trim(),
        governorate: dto.governorate.trim(), city: dto.city.trim(), address: dto.address.trim(), notes: (dto.notes || '').trim(),
        items, subtotal, deliveryFee, total: round3(subtotal - discount + deliveryFee), userId: userId || null,
        discountPercent: pct, discount, groupId: group?.id || null, groupName: group?.name || '',
      }));
      saved.number = `TH-${1000 + saved.seq}`;
      await repo.update(saved.id, { number: saved.number });
      return saved;
    });
    await this.notes.notifyAdmins({
      kind: 'order', title: '🧾 طلب كتب جديد', body: `${order.number} — ${order.customerName} (${order.governorate}) — ${Number(order.total).toFixed(3)} د.ت${order.groupName ? ` • للمجموعة ${order.groupName}` : ''}`,
      link: '/admin/orders?status=NEW',
    });
    return order;
  }

  mine(userId: string) {
    return this.orders.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  /** Guests follow their order with its number + the phone used to place it. */
  async track(number: string, phone: string) {
    const o = await this.orders.findOne({ where: { number: (number || '').trim().toUpperCase() } });
    if (!o || o.phone.slice(-8) !== (phone || '').replace(/\D/g, '').slice(-8)) throw new NotFoundException('لم نجد طلباً بهذا الرقم وهذا الهاتف');
    return o;
  }

  list(status?: string, q?: string) {
    const base: any = status && ORDER_STATUSES.includes(status as OrderStatus) ? { status } : {};
    const where = q?.trim()
      ? [{ ...base, number: ILike(`%${q.trim()}%`) }, { ...base, customerName: ILike(`%${q.trim()}%`) }, { ...base, phone: ILike(`%${q.trim()}%`) }]
      : base;
    return this.orders.find({ where, order: { createdAt: 'DESC' }, take: 200 });
  }

  async stats() {
    const rows = await this.orders.createQueryBuilder('o')
      .select('o.status', 'status').addSelect('COUNT(*)', 'count').addSelect('COALESCE(SUM(o.total), 0)', 'sum')
      .groupBy('o.status').getRawMany();
    const byStatus: Record<string, number> = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
    let revenue = 0;
    for (const r of rows) {
      byStatus[r.status] = Number(r.count);
      if (r.status === 'DELIVERED') revenue = Number(r.sum);
    }
    return { byStatus, total: Object.values(byStatus).reduce((a, b) => a + b, 0), revenue: round3(revenue) };
  }

  /** Admin changes status / note. Cancelling gives the stock back; un-cancelling takes it again. */
  async update(id: string, dto: UpdateOrderDto) {
    const before = await this.orders.findOne({ where: { id } });
    const updated = await this.db.transaction(async (m) => {
      const repo = m.getRepository(Order);
      const o = await repo.findOne({ where: { id } });
      if (!o) throw new NotFoundException('الطلب غير موجود');
      const prods = m.getRepository(Product);
      if (dto.status && dto.status !== o.status) {
        if (dto.status === 'CANCELLED') {
          for (const it of o.items) await prods.increment({ id: it.productId }, 'stock', it.qty);
        } else if (o.status === 'CANCELLED') {
          for (const it of o.items) {
            const p = await prods.findOne({ where: { id: it.productId } });
            if (!p || p.stock < it.qty) throw new BadRequestException(`المخزون لا يكفي لإعادة فتح الطلب («${it.title}»)`);
            await prods.decrement({ id: it.productId }, 'stock', it.qty);
          }
        }
        o.status = dto.status;
      }
      if (dto.adminNote !== undefined) o.adminNote = dto.adminNote;
      return repo.save(o);
    });
    if (updated.userId && before && before.status !== updated.status) {
      const t: Record<string, string> = { CONFIRMED: '✔️ تم تأكيد طلبك', SHIPPED: '🚚 طلبك في الطريق', DELIVERED: '🎁 تم تسليم طلبك', CANCELLED: '✕ تم إلغاء طلبك', NEW: 'تم إعادة فتح طلبك' };
      await this.notes.notify(updated.userId, { kind: 'order', title: t[updated.status] || 'تحديث على طلبك', body: `${updated.number}${updated.adminNote ? ` — ${updated.adminNote}` : ''}`, link: '/store/orders' });
    }
    return updated;
  }
}
