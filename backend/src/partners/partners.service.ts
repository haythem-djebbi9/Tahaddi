import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.module';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { GroupMember, PartnerGroup, PartnerProfile, PartnerStatus } from './partner.entities';
import { AdminPartnerDto, ApplyPartnerDto, GroupDto, GroupStudentDto, UpdatePartnerDto } from './dto';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { Course } from '../courses/course.entity';
import { Enrollment } from '../courses/enrollment.entity';
import { Order } from '../orders/order.entity';
import { ProgressService } from '../progress/progress.service';
import { AuthService } from '../auth/auth.service';
import { Role } from '../common/roles.enum';
import { isRegion } from '../common/regions';

@Injectable()
export class PartnersService {
  constructor(
    @InjectRepository(PartnerProfile) private profiles: Repository<PartnerProfile>,
    @InjectRepository(PartnerGroup) private groups: Repository<PartnerGroup>,
    @InjectRepository(GroupMember) private members: Repository<GroupMember>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Course) private courses: Repository<Course>,
    @InjectRepository(Enrollment) private enrollments: Repository<Enrollment>,
    @InjectRepository(Order) private orders: Repository<Order>,
    private usersService: UsersService,
    private progress: ProgressService,
    private auth: AuthService,
    private notes: NotificationsService,
  ) {}

  // ---------------- application & profile ----------------
  async apply(dto: ApplyPartnerDto) {
    const email = dto.email.trim().toLowerCase();
    if (await this.usersService.findByEmail(email)) throw new ConflictException('هذا البريد الإلكتروني مستخدم بالفعل');
    if (!isRegion(dto.region)) throw new BadRequestException('اختر ولاية صحيحة');
    const user = await this.users.save(this.users.create({
      email, password: await bcrypt.hash(dto.password, 10), fullName: dto.fullName.trim(),
      role: Role.PARTNER, region: dto.region, phone: dto.phone.replace(/\s/g, ''),
    }));
    await this.profiles.save(this.profiles.create({
      userId: user.id, organization: dto.organization.trim(), kind: dto.kind, region: dto.region,
      city: (dto.city || '').trim(), bio: (dto.bio || '').trim(),
    }));
    await this.notes.notifyAdmins({ kind: 'partner', title: '🤝 طلب شراكة جديد', body: `${dto.organization.trim()} — ${dto.region}`, link: '/admin/partners' });
    return this.auth.login({ email, password: dto.password });
  }

  async profileOf(userId: string) {
    const p = await this.profiles.findOne({ where: { userId } });
    if (!p) throw new NotFoundException('ملف الشريك غير موجود');
    return p;
  }

  /** Partners whose account is approved by the admin (groups, books discount). Null otherwise. */
  async approvedProfile(userId: string) {
    const p = await this.profiles.findOne({ where: { userId } });
    return p?.status === 'APPROVED' ? p : null;
  }

  private async assertApproved(userId: string) {
    const p = await this.profileOf(userId);
    if (p.status !== 'APPROVED') {
      throw new ForbiddenException(p.status === 'PENDING' ? 'حسابك قيد المراجعة من الإدارة — ستتمكن من إنشاء المجموعات بعد الموافقة' : 'حساب الشريك موقوف، تواصل مع الإدارة');
    }
    return p;
  }

  async me(userId: string) {
    const profile = await this.profileOf(userId);
    const groups = await this.groups.find({ where: { partnerId: userId } });
    const gIds = groups.map((g) => g.id);
    const students = gIds.length ? await this.members.createQueryBuilder('m').select('COUNT(DISTINCT m.studentId)', 'n').where('m.groupId IN (:...ids)', { ids: gIds }).getRawOne() : { n: 0 };
    const courses = await this.courses.count({ where: { teacherId: userId } });
    const ord = await this.orders.createQueryBuilder('o').select('COUNT(*)', 'n').addSelect('COALESCE(SUM(o.total), 0)', 'total').addSelect('COALESCE(SUM(o.discount), 0)', 'saved')
      .where('o.userId = :id AND o.status <> :c', { id: userId, c: 'CANCELLED' }).getRawOne();
    return {
      profile,
      stats: { groups: groups.length, students: Number(students.n), courses, orders: Number(ord.n), spent: Number(ord.total), saved: Number(ord.saved) },
    };
  }

  async updateMe(userId: string, dto: UpdatePartnerDto) {
    const p = await this.profileOf(userId);
    if (dto.region && !isRegion(dto.region)) throw new BadRequestException('اختر ولاية صحيحة');
    Object.assign(p, { ...dto, phone: undefined });
    await this.profiles.save(p);
    const userPatch: Partial<User> = {};
    if (dto.phone) userPatch.phone = dto.phone.replace(/\s/g, '');
    if (dto.region) userPatch.region = dto.region;
    if (Object.keys(userPatch).length) await this.users.update(userId, userPatch);
    return this.me(userId);
  }

  // ---------------- groups ----------------
  private async ownGroup(groupId: string, partnerId: string) {
    const g = await this.groups.findOne({ where: { id: groupId }, relations: ['courses'] });
    if (!g) throw new NotFoundException('المجموعة غير موجودة');
    if (g.partnerId !== partnerId) throw new ForbiddenException('هذه المجموعة ليست لك');
    return g;
  }

  private async newJoinCode() {
    for (;;) {
      const code = `GRP-${Math.floor(1000 + Math.random() * 9000)}`;
      if (!(await this.groups.count({ where: { joinCode: code } }))) return code;
    }
  }

  async listGroups(partnerId: string) {
    const gs = await this.groups.find({ where: { partnerId }, relations: ['courses'], order: { createdAt: 'DESC' } });
    const counts = gs.length
      ? await this.members.createQueryBuilder('m').select('m.groupId', 'groupId').addSelect('COUNT(*)', 'n').where('m.groupId IN (:...ids)', { ids: gs.map((g) => g.id) }).groupBy('m.groupId').getRawMany()
      : [];
    return gs.map((g) => ({
      ...g, courses: g.courses.map((c) => ({ id: c.id, title: c.title })),
      members: Number(counts.find((c) => c.groupId === g.id)?.n || 0),
    }));
  }

  async createGroup(partnerId: string, dto: GroupDto) {
    await this.assertApproved(partnerId);
    return this.groups.save(this.groups.create({ ...dto, partnerId, joinCode: await this.newJoinCode() }));
  }

  async updateGroup(partnerId: string, id: string, dto: GroupDto) {
    const g = await this.ownGroup(id, partnerId);
    Object.assign(g, dto);
    return this.groups.save(g);
  }

  async removeGroup(partnerId: string, id: string) {
    const g = await this.ownGroup(id, partnerId);
    await this.groups.remove(g);
    return { ok: true };
  }

  /** Group page: members with their progress in each of the group's courses. */
  async groupDetail(partnerId: string, id: string) {
    const g = await this.ownGroup(id, partnerId);
    const ms = await this.members.find({ where: { groupId: id }, order: { joinedAt: 'ASC' } });
    const lessonsOf = new Map<string, number>();
    const fullCourses = g.courses.length ? await this.courses.find({ where: { id: In(g.courses.map((c) => c.id)) } }) : [];
    for (const c of fullCourses) lessonsOf.set(c.id, c.lessons?.length || 0);
    const members = [];
    for (const m of ms) {
      const perCourse = [];
      for (const c of fullCourses) {
        const prog = await this.progress.courseProgress(m.studentId, c.id);
        const done = Object.values(prog).filter((p: any) => p.completed).length;
        const total = lessonsOf.get(c.id) || 0;
        perCourse.push({ courseId: c.id, done, total, percent: total ? Math.round((done / total) * 100) : 0 });
      }
      const s = m.student;
      members.push({
        id: m.id, joinedAt: m.joinedAt, perCourse,
        student: { id: s.id, fullName: s.fullName, username: s.username, age: s.age, points: s.points, level: s.level },
        average: perCourse.length ? Math.round(perCourse.reduce((a, p) => a + p.percent, 0) / perCourse.length) : 0,
      });
    }
    return { group: { ...g, courses: fullCourses.map((c) => ({ id: c.id, title: c.title, lessons: c.lessons?.length || 0, published: c.published })) }, members };
  }

  private async enrollMembers(studentIds: string[], courseIds: string[]) {
    for (const studentId of studentIds) {
      for (const courseId of courseIds) {
        if (!(await this.enrollments.count({ where: { studentId, courseId } }))) {
          await this.enrollments.save(this.enrollments.create({ studentId, courseId }));
        }
      }
    }
  }

  /** The partner creates a child account directly in the group (username + password to hand out). */
  async addStudent(partnerId: string, groupId: string, dto: GroupStudentDto) {
    const p = await this.assertApproved(partnerId);
    const g = await this.ownGroup(groupId, partnerId);
    const base = (dto.username || dto.fullName).toLowerCase().replace(/[^a-z0-9_]/g, '') || 'kid';
    let username = base.length >= 3 ? base : `kid${base}`;
    if (await this.usersService.findByUsername(username)) username = `${username}${Math.floor(10 + Math.random() * 989)}`;
    const email = `${username}@tahaddi.kids`;
    if (await this.usersService.findByEmail(email)) throw new BadRequestException('اسم المستخدم مستخدم بالفعل، اختر اسماً آخر');
    const password = dto.password || `tah${Math.floor(1000 + Math.random() * 9000)}`;
    const student = await this.users.save(this.users.create({
      email, username, password: await bcrypt.hash(password, 10), fullName: dto.fullName.trim(), role: Role.STUDENT,
      age: dto.age, linkCode: await this.usersService.generateLinkCode(), region: p.region || null,
    }));
    await this.members.save(this.members.create({ groupId, studentId: student.id }));
    await this.enrollMembers([student.id], g.courses.map((c) => c.id));
    return { student: { id: student.id, fullName: student.fullName, username, linkCode: student.linkCode }, password };
  }

  async removeMember(partnerId: string, groupId: string, studentId: string) {
    await this.ownGroup(groupId, partnerId);
    await this.members.delete({ groupId, studentId });
    return { ok: true };
  }

  /** Assign the partner's own courses to a group; every member gets enrolled. */
  async setCourses(partnerId: string, groupId: string, courseIds: string[]) {
    const g = await this.ownGroup(groupId, partnerId);
    const own = courseIds.length ? await this.courses.find({ where: { id: In(courseIds), teacherId: partnerId } }) : [];
    if (own.length !== courseIds.length) throw new ForbiddenException('يمكنك ربط دوراتك فقط بمجموعاتك');
    g.courses = own;
    await this.groups.save(g);
    const ms = await this.members.find({ where: { groupId } });
    await this.enrollMembers(ms.map((m) => m.studentId), own.map((c) => c.id));
    return this.groupDetail(partnerId, groupId);
  }

  // ---------------- students ----------------
  async join(studentId: string, code: string) {
    const g = await this.groups.findOne({ where: { joinCode: (code || '').trim().toUpperCase() }, relations: ['courses'] });
    if (!g) throw new NotFoundException('رمز المجموعة غير صحيح');
    const partner = await this.profiles.findOne({ where: { userId: g.partnerId } });
    if (partner?.status !== 'APPROVED') throw new ForbiddenException('هذه المجموعة غير متاحة حالياً');
    if (!(await this.members.count({ where: { groupId: g.id, studentId } }))) {
      await this.members.save(this.members.create({ groupId: g.id, studentId }));
    }
    await this.enrollMembers([studentId], g.courses.map((c) => c.id));
    const st = await this.users.findOne({ where: { id: studentId } });
    await this.notes.notify(g.partnerId, { kind: 'group', title: '👋 تلميذ جديد في مجموعتك', body: `${st?.fullName || 'تلميذ'} انضمّ إلى «${g.name}»`, link: `/partner/groups/${g.id}` });
    return { ok: true, group: { id: g.id, name: g.name } };
  }

  async studentGroups(studentId: string) {
    const ms = await this.members.find({ where: { studentId } });
    if (!ms.length) return [];
    const all = await this.groups.find({ where: { id: In(ms.map((m) => m.groupId)) }, relations: ['courses'] });
    const partners = await this.profiles.find({ where: { userId: In(all.map((g) => g.partnerId)) } });
    // a suspended (or not yet approved) partner's groups disappear for the students
    const gs = all.filter((g) => partners.find((p) => p.userId === g.partnerId)?.status === 'APPROVED');
    return gs.map((g) => {
      const p = partners.find((x) => x.userId === g.partnerId);
      return {
        id: g.id, name: g.name, emoji: g.emoji, grade: g.grade,
        partner: p ? { organization: p.organization, teacher: p.user?.fullName, region: p.region } : null,
        courses: g.courses.filter((c) => c.published).map((c) => ({ id: c.id, title: c.title, program: c.program, lessons: c.lessons?.length || 0 })),
      };
    });
  }

  // ---------------- public directory (regions page) ----------------
  async directory(region?: string) {
    const where: any = { status: 'APPROVED' };
    if (region) where.region = region;
    const ps = await this.profiles.find({ where, order: { createdAt: 'DESC' } });
    return ps.map((p) => ({ id: p.id, organization: p.organization, kind: p.kind, region: p.region, city: p.city, bio: p.bio }));
  }

  // ---------------- admin ----------------
  async adminList(status?: string) {
    const where: any = status ? { status } : {};
    const ps = await this.profiles.find({ where, order: { createdAt: 'DESC' } });
    const out = [];
    for (const p of ps) {
      const s = (await this.me(p.userId)).stats;
      const { password, ...user } = (p.user || {}) as any;
      out.push({ ...p, user, stats: s });
    }
    return out;
  }

  /** Admin: every student who belongs to a partner group, with partner, group, progress and last test level. */
  async adminStudents(f: { partnerId?: string; q?: string }) {
    const profiles = await this.profiles.find({ where: f.partnerId ? { id: f.partnerId } : {} });
    if (!profiles.length) return { partners: [], students: [] };
    const groups = await this.groups.find({ where: { partnerId: In(profiles.map((p) => p.userId)) } });
    const members = groups.length ? await this.members.find({ where: { groupId: In(groups.map((g) => g.id)) } }) : [];
    const ids = [...new Set(members.map((m) => m.studentId))];
    const prog = ids.length ? await this.courses.query(
      `SELECT e."studentId" sid, COUNT(DISTINCT e."courseId") courses,
              COUNT(DISTINCT p."lessonId") FILTER (WHERE p.completed) done
         FROM enrollments e LEFT JOIN progress p ON p."studentId"::text = e."studentId"::text AND p."courseId"::text = e."courseId"::text
        WHERE e."studentId"::text = ANY($1) GROUP BY e."studentId"`, [ids]) : [];
    const tests = ids.length ? await this.courses.query(
      `SELECT DISTINCT ON (a."studentId") a."studentId" sid, a.grade20, a.level, a.released
         FROM assessment_attempts a WHERE a."studentId"::text = ANY($1) ORDER BY a."studentId", a."submittedAt" DESC`, [ids]) : [];
    const q = (f.q || '').trim().toLowerCase();
    const students = members.map((m) => {
      const g = groups.find((x) => x.id === m.groupId)!;
      const p = profiles.find((x) => x.userId === g.partnerId)!;
      const pr = prog.find((x: any) => x.sid === m.studentId);
      const t = tests.find((x: any) => x.sid === m.studentId);
      const s = m.student;
      return {
        id: s.id, fullName: s.fullName, username: s.username, age: s.age, points: s.points, level: s.level, region: s.region, joinedAt: m.joinedAt,
        partner: { id: p.id, organization: p.organization, status: p.status }, group: { id: g.id, name: g.name, emoji: g.emoji },
        courses: Number(pr?.courses || 0), lessonsDone: Number(pr?.done || 0),
        lastTest: t ? { grade20: t.grade20, level: t.level, released: t.released } : null,
      };
    }).filter((s) => !q || [s.fullName, s.username, s.partner.organization, s.group.name].some((v) => (v || '').toLowerCase().includes(q)));
    return { partners: profiles.map((p) => ({ id: p.id, organization: p.organization, status: p.status })), students };
  }

  /** Everything about one partner for the admin: groups with members, courses, book orders. */
  async adminDetail(id: string) {
    const p = await this.profiles.findOne({ where: { id } });
    if (!p) throw new NotFoundException('الشريك غير موجود');
    const groups = await this.groups.find({ where: { partnerId: p.userId }, relations: ['courses'], order: { createdAt: 'ASC' } });
    const members = groups.length ? await this.members.find({ where: { groupId: In(groups.map((g) => g.id)) } }) : [];
    const courses = await this.courses.find({ where: { teacherId: p.userId }, order: { createdAt: 'DESC' } });
    const orders = await this.orders.find({ where: { userId: p.userId }, order: { createdAt: 'DESC' }, take: 50 });
    const { password, ...user } = (p.user || {}) as any;
    return {
      profile: { ...p, user }, stats: (await this.me(p.userId)).stats,
      groups: groups.map((g) => ({
        id: g.id, name: g.name, emoji: g.emoji, grade: g.grade, joinCode: g.joinCode, createdAt: g.createdAt,
        courses: g.courses.map((c) => ({ id: c.id, title: c.title })),
        members: members.filter((m) => m.groupId === g.id).map((m) => ({ id: m.student.id, fullName: m.student.fullName, username: m.student.username, age: m.student.age, points: m.student.points, joinedAt: m.joinedAt })),
      })),
      courses: courses.map((c) => ({ id: c.id, title: c.title, program: c.program, published: c.published, lessons: c.lessons?.length || 0, createdAt: c.createdAt })),
      orders: orders.map((o) => ({ id: o.id, number: o.number, status: o.status, total: o.total, discount: o.discount, groupName: o.groupName, createdAt: o.createdAt })),
    };
  }

  async adminUpdate(id: string, dto: AdminPartnerDto) {
    const p = await this.profiles.findOne({ where: { id } });
    if (!p) throw new NotFoundException('الشريك غير موجود');
    const changed = !!dto.status && dto.status !== p.status;
    if (changed) {
      p.status = dto.status as PartnerStatus;
      if (dto.status === 'APPROVED' && !p.approvedAt) p.approvedAt = new Date();
    }
    if (dto.discountPercent !== undefined) p.discountPercent = dto.discountPercent;
    if (dto.adminNote !== undefined) p.adminNote = dto.adminNote;
    const saved = await this.profiles.save(p);
    if (changed && p.status === 'APPROVED') {
      await this.notes.notify(p.userId, { kind: 'partner', title: '🎉 تم اعتماد حسابك كشريك', body: `يمكنك الآن إنشاء مجموعاتك — تخفيضك على الكتب ${p.discountPercent}%`, link: '/partner' });
    } else if (changed && p.status === 'SUSPENDED') {
      await this.notes.notify(p.userId, { kind: 'partner', title: '⛔ تم إيقاف حساب الشريك', body: p.adminNote || 'تواصل مع الإدارة لمزيد من المعلومات', link: '/partner' });
    }
    return saved;
  }
}
