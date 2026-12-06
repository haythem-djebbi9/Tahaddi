import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.module';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { Consultation, ParentReview, Salon, SalonRegistration } from './community.entities';
import { ConsultationAdminDto, ConsultationDto, ReviewDto, SalonDto, SalonRegisterDto } from './dto';
import { User } from '../users/user.entity';
import { GeminiService } from '../ai/gemini.service';
import { isRegion } from '../common/regions';

export const CATEGORY_LABELS: Record<string, string> = {
  LEARNING: 'صعوبات التعلّم', ATTENTION: 'التركيز والانتباه', READING: 'القراءة والكتابة', BEHAVIOR: 'السلوك والانفعالات',
  ORIENTATION: 'التوجيه الدراسي', SPEECH: 'النطق واللغة', OTHER: 'أخرى',
};

// Offline first tips when Gemini is unavailable (general, safe advice).
const BASE_TIPS: Record<string, string[]> = {
  LEARNING: ['قسّم المراجعة إلى فترات قصيرة (15–20 دقيقة) مع راحة بينها.', 'ابدأ بما يتقنه طفلك ليبني ثقته، ثم انتقل للصعب تدريجياً.', 'لاحظ متى يتعب أو يتشتت ودوّن ذلك لنناقشه معاً في الاستشارة.'],
  ATTENTION: ['خصّص مكاناً هادئاً للدراسة بعيداً عن الشاشات.', 'استعمل مؤقتاً مرئياً ومهام قصيرة واضحة البداية والنهاية.', 'امدح المجهود فور حدوثه، ولو كان صغيراً.'],
  READING: ['اقرآ معاً 10 دقائق يومياً قصصاً يحبها طفلك.', 'العب ألعاب الحروف والأصوات (ما الكلمة التي تبدأ بـ…؟).', 'لا تقاطعه عند الخطأ، ساعده بعد أن يُنهي الجملة.'],
  BEHAVIOR: ['ضع قواعد قليلة وواضحة وطبّقها بهدوء وثبات.', 'سمِّ مشاعر طفلك معه («أراك غاضباً…») قبل التوجيه.', 'خصّص وقتاً يومياً قصيراً للعب معه دون أوامر.'],
  ORIENTATION: ['تحدّث مع طفلك عمّا يحبه من مواد وأنشطة.', 'راقب نتائجه في كل مادة على مدى أسابيع لا يوم واحد.', 'شجّع الفضول: الزيارات والكتب والتجارب البسيطة.'],
  SPEECH: ['تحدّث معه ببطء وجمل قصيرة واضحة.', 'كرّر الكلمة صحيحة دون أن تطلب منه تكرارها بإلحاح.', 'الغناء والقصص المصوّرة تنمّي اللغة بشكل ممتع.'],
  OTHER: ['دوّن ملاحظاتك عن الحالة (متى، أين، كم مرة).', 'حافظ على روتين نوم وأكل منتظم.', 'خصّص وقتاً هادئاً للحوار مع طفلك يومياً.'],
};

@Injectable()
export class CommunityService {
  constructor(
    @InjectRepository(ParentReview) private reviews: Repository<ParentReview>,
    @InjectRepository(Consultation) private consults: Repository<Consultation>,
    @InjectRepository(Salon) private salons: Repository<Salon>,
    @InjectRepository(SalonRegistration) private regs: Repository<SalonRegistration>,
    @InjectRepository(User) private users: Repository<User>,
    private gemini: GeminiService,
    private notes: NotificationsService,
  ) {}

  // ---------------- reviews ----------------
  async addReview(userId: string, dto: ReviewDto) {
    const u = await this.users.findOne({ where: { id: userId } });
    await this.notes.notifyAdmins({ kind: 'review', title: '⭐ رأي جديد بانتظار النشر', body: `${u?.fullName || 'ولي'} — ${'★'.repeat(dto.rating)}`, link: '/admin/community?tab=reviews' });
    return this.reviews.save(this.reviews.create({
      userId, parentName: u?.fullName || 'ولي أمر', region: u?.region || '', rating: dto.rating,
      text: dto.text.trim(), childAge: dto.childAge, track: dto.track || '',
    }));
  }

  myReviews(userId: string) {
    return this.reviews.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  async publicReviews(limit = 24) {
    const items = await this.reviews.find({ where: { status: 'APPROVED' }, order: { createdAt: 'DESC' }, take: Math.min(limit, 60) });
    const agg = await this.reviews.createQueryBuilder('r').select('COUNT(*)', 'n').addSelect('COALESCE(AVG(r.rating), 0)', 'avg')
      .where('r.status = :s', { s: 'APPROVED' }).getRawOne();
    return {
      count: Number(agg.n), average: Math.round(Number(agg.avg) * 10) / 10,
      // public: at most two words of the name (e.g. «أم محمد»), never the account id
      items: items.map(({ userId, ...r }) => ({ ...r, parentName: r.parentName.split(/\s+/).slice(0, 2).join(' ') })),
    };
  }

  adminReviews(status?: string) {
    return this.reviews.find({ where: status ? { status: status as any } : {}, order: { createdAt: 'DESC' }, take: 300 });
  }

  async setReviewStatus(id: string, status: 'PENDING' | 'APPROVED' | 'HIDDEN') {
    const r = await this.reviews.findOne({ where: { id } });
    if (!r) throw new NotFoundException('الرأي غير موجود');
    const was = r.status;
    r.status = status;
    const saved = await this.reviews.save(r);
    if (status === 'APPROVED' && was !== 'APPROVED') await this.notes.notify(r.userId, { kind: 'review', title: '🌟 تم نشر رأيك', body: 'شكراً لمشاركتك تجربتك مع تحدي', link: '/reviews' });
    return saved;
  }

  // ---------------- consultations ----------------
  private async aiFirstLook(dto: ConsultationDto) {
    const fallback = { tips: BASE_TIPS[dto.category] || BASE_TIPS.OTHER, summary: '', urgency: 'MEDIUM', suggestedCategory: dto.category, ai: false };
    if (!this.gemini.enabled) return fallback;
    try {
      const out: any = await this.gemini.generateJSON(`أنت مختص تربوي في أكاديمية تحدي للأطفال. وليّ أمر طلب استشارة.
عمر الطفل: ${dto.childAge} سنوات. المستوى: ${dto.grade || 'غير محدد'}. المجال: ${CATEGORY_LABELS[dto.category]}.
وصف وليّ الأمر: """${dto.message.slice(0, 1500)}"""
1) اكتب 3 نصائح أولية عملية وقصيرة ولطيفة يطبقها الولي في البيت حتى موعد الاستشارة (بالعربية المبسطة، دون تشخيص طبي ودون أدوية).
2) اكتب ملخصاً من جملة واحدة لفريق المختصين.
3) قدّر الأولوية: LOW أو MEDIUM أو HIGH (HIGH فقط عند وجود خطر على سلامة الطفل أو ضيق شديد).
4) اقترح المجال الأنسب من: ${Object.keys(CATEGORY_LABELS).join(', ')}.
أعِد JSON فقط: {"tips":["..","..",".."],"summary":"..","urgency":"MEDIUM","suggestedCategory":"${dto.category}"}`);
      const tips = (out?.tips || []).map((t: any) => String(t).trim()).filter(Boolean).slice(0, 4);
      if (!tips.length) return fallback;
      return {
        tips, summary: String(out.summary || '').slice(0, 300),
        urgency: ['LOW', 'MEDIUM', 'HIGH'].includes(out.urgency) ? out.urgency : 'MEDIUM',
        suggestedCategory: CATEGORY_LABELS[out.suggestedCategory] ? out.suggestedCategory : dto.category, ai: true,
      };
    } catch {
      return fallback;
    }
  }

  async requestConsultation(dto: ConsultationDto, userId?: string) {
    if (!isRegion(dto.region)) throw new BadRequestException('اختر ولاية صحيحة');
    const ai = await this.aiFirstLook(dto);
    const saved = await this.consults.save(this.consults.create({
      ...dto, phone: dto.phone.replace(/\s/g, ''), email: (dto.email || '').trim(), grade: dto.grade || '',
      contactBy: dto.contactBy || 'PHONE', preferredTime: dto.preferredTime || '', category: dto.category as any, userId: userId || null, ai,
    }));
    saved.number = `CS-${1000 + saved.seq}`;
    await this.consults.update(saved.id, { number: saved.number });
    await this.notes.notifyAdmins({
      kind: 'consultation', title: ai.urgency === 'HIGH' ? '⚠️ استشارة ذات أولوية عالية' : '💬 طلب استشارة جديد',
      body: `${saved.number} — ${dto.parentName} • ${CATEGORY_LABELS[dto.category] || ''} • ${dto.region}`, link: '/admin/community?tab=consultations',
    });
    return { id: saved.id, number: saved.number, tips: ai.tips, ai: ai.ai };
  }

  myConsultations(userId: string) {
    return this.consults.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  adminConsultations(f: { status?: string; category?: string; region?: string }) {
    const where: any = {};
    if (f.status) where.status = f.status;
    if (f.category) where.category = f.category;
    if (f.region) where.region = f.region;
    return this.consults.find({ where, order: { createdAt: 'DESC' }, take: 500 });
  }

  async updateConsultation(id: string, dto: ConsultationAdminDto) {
    const c = await this.consults.findOne({ where: { id } });
    if (!c) throw new NotFoundException('الاستشارة غير موجودة');
    Object.assign(c, { ...dto, scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : c.scheduledAt });
    if (dto.scheduledAt && c.status === 'NEW') c.status = 'SCHEDULED';
    const before = await this.consults.findOne({ where: { id } });
    const saved = await this.consults.save(c);
    const newDate = dto.scheduledAt && String(before?.scheduledAt?.toISOString?.()) !== new Date(dto.scheduledAt).toISOString();
    if (c.userId && (newDate || before?.status !== c.status)) {
      const when = c.scheduledAt ? new Date(c.scheduledAt).toLocaleString('ar-TN', { dateStyle: 'medium', timeStyle: 'short' }) : '';
      const title = newDate ? '📅 تم تحديد موعد استشارتك' : c.status === 'DONE' ? '✓ تمت استشارتك' : 'تحديث على استشارتك';
      await this.notes.notify(c.userId, { kind: 'consultation', title, body: `${c.number}${when ? ` — ${when}` : ''}${c.assignedTo ? ` مع ${c.assignedTo}` : ''}`, link: '/consultations' });
    }
    return saved;
  }

  /** CSV (Excel-friendly, UTF-8 with BOM) of all consultations for analysis. */
  async consultationsCsv() {
    const rows = await this.consults.find({ order: { createdAt: 'DESC' } });
    const head = ['number', 'date', 'parent', 'phone', 'region', 'childAge', 'grade', 'category', 'status', 'urgency', 'assignedTo', 'message'];
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
    const lines = rows.map((c) => [c.number, c.createdAt.toISOString().slice(0, 10), c.parentName, c.phone, c.region, c.childAge, c.grade,
      CATEGORY_LABELS[c.category] || c.category, c.status, c.ai?.urgency || '', c.assignedTo, c.message].map(esc).join(','));
    return '﻿' + [head.join(','), ...lines].join('\r\n');
  }

  // ---------------- salons ----------------
  async publicSalons(region?: string) {
    const where: any = { published: true, startDate: MoreThanOrEqual(new Date(Date.now() - 2 * 86400000)) };
    if (region) where.region = region;
    const list = await this.salons.find({ where, order: { startDate: 'ASC' } });
    return Promise.all(list.map(async (s) => ({ ...s, registered: await this.regs.count({ where: { salonId: s.id } }) })));
  }

  async registerSalon(id: string, dto: SalonRegisterDto, userId?: string) {
    const s = await this.salons.findOne({ where: { id, published: true } });
    if (!s) throw new NotFoundException('الفعالية غير موجودة');
    if ((s.endDate || s.startDate) < new Date(Date.now() - 86400000)) throw new BadRequestException('انتهت هذه الفعالية');
    if (s.capacity && (await this.regs.count({ where: { salonId: id } })) >= s.capacity) throw new BadRequestException('اكتمل العدد في هذه الفعالية');
    const phone = dto.phone.replace(/\s/g, '');
    if (await this.regs.count({ where: { salonId: id, phone } })) throw new BadRequestException('هذا الرقم مسجّل مسبقاً في الفعالية');
    return this.regs.save(this.regs.create({ salonId: id, name: dto.name.trim(), phone, region: dto.region || s.region, kidsCount: dto.kidsCount ?? 1, userId: userId || null }));
  }

  async adminSalons() {
    const list = await this.salons.find({ order: { startDate: 'DESC' } });
    return Promise.all(list.map(async (s) => ({ ...s, registered: await this.regs.count({ where: { salonId: s.id } }) })));
  }

  createSalon(dto: SalonDto) {
    if (!isRegion(dto.region)) throw new BadRequestException('اختر ولاية صحيحة');
    return this.salons.save(this.salons.create({ ...dto, startDate: new Date(dto.startDate), endDate: dto.endDate ? new Date(dto.endDate) : null }));
  }

  async updateSalon(id: string, dto: SalonDto) {
    const s = await this.salons.findOne({ where: { id } });
    if (!s) throw new NotFoundException('الفعالية غير موجودة');
    Object.assign(s, { ...dto, startDate: new Date(dto.startDate), endDate: dto.endDate ? new Date(dto.endDate) : null });
    return this.salons.save(s);
  }

  async removeSalon(id: string) {
    await this.salons.delete(id);
    return { ok: true };
  }

  salonRegistrations(id: string) {
    return this.regs.find({ where: { salonId: id }, order: { createdAt: 'DESC' } });
  }
}
