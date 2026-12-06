import { BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { User } from '../users/user.entity';
import { isRegion } from '../common/regions';

const ROLES = Object.values(Role) as string[];
const randomPassword = () => `tah${Math.floor(100000 + Math.random() * 900000)}`;

/** Admin: every account of the platform in one place (search, details, create, deactivate, reset password). */
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/users')
export class UsersAdminController {
  constructor(@InjectRepository(User) private users: Repository<User>, private db: DataSource) {}

  @Get()
  async list(@Query('role') role?: string, @Query('q') q?: string, @Query('region') region?: string, @Query('active') active?: string, @Query('page') pageQ?: string) {
    const page = Math.max(1, Number(pageQ) || 1);
    const base: any = {};
    if (role && ROLES.includes(role)) base.role = role;
    if (region) base.region = region;
    if (active === 'true' || active === 'false') base.active = active === 'true';
    const term = (q || '').trim();
    const where = term ? ['fullName', 'email', 'username', 'phone'].map((k) => ({ ...base, [k]: ILike(`%${term}%`) })) : base;
    const [rows, total] = await this.users.findAndCount({ where, order: { createdAt: 'DESC' }, take: 50, skip: (page - 1) * 50 });
    const ids = rows.map((u) => u.id);
    const counts = ids.length ? await this.db.query(
      `SELECT u.id,
         (SELECT COUNT(*) FROM parent_links l WHERE l."parentId"::text = u.id::text) children,
         (SELECT string_agg(p."fullName", '، ') FROM parent_links l JOIN users p ON p.id::text = l."parentId"::text WHERE l."studentId"::text = u.id::text) parents,
         (SELECT COUNT(*) FROM enrollments e WHERE e."studentId"::text = u.id::text) courses,
         (SELECT COUNT(*) FROM courses c WHERE c."teacherId"::text = u.id::text) taught,
         (SELECT string_agg(DISTINCT pp.organization, '، ') FROM group_members m JOIN partner_groups g ON g.id = m."groupId" JOIN partner_profiles pp ON pp."userId"::text = g."partnerId" WHERE m."studentId"::text = u.id::text) partners
       FROM users u WHERE u.id::text = ANY($1)`, [ids]) : [];
    const roleCounts = await this.db.query(`SELECT role, COUNT(*) n FROM users GROUP BY role`);
    return {
      total, page, pages: Math.max(1, Math.ceil(total / 50)),
      byRole: Object.fromEntries(roleCounts.map((r: any) => [r.role, Number(r.n)])),
      items: rows.map((u) => {
        const c = counts.find((x: any) => x.id === u.id) || {};
        return {
          id: u.id, fullName: u.fullName, email: u.email, username: u.username, role: u.role, region: u.region, phone: u.phone, age: u.age,
          active: u.active, points: u.points, linkCode: u.linkCode, createdAt: u.createdAt,
          children: Number(c.children || 0), parents: c.parents || '', courses: Number(c.courses || 0), taught: Number(c.taught || 0), partners: c.partners || '',
        };
      }),
    };
  }

  @Get(':id')
  async detail(@Param('id') id: string) {
    const u = await this.users.findOne({ where: { id } });
    if (!u) throw new NotFoundException('الحساب غير موجود');
    const q = (sql: string) => this.db.query(sql, [id]);
    const [children, parents, courses, packs, tests, orders, groups, taught, partner] = await Promise.all([
      q(`SELECT s.id, s."fullName", s.age, s.username, s.points FROM parent_links l JOIN users s ON s.id::text = l."studentId"::text WHERE l."parentId"::text = $1`),
      q(`SELECT p.id, p."fullName", p.email, p.phone FROM parent_links l JOIN users p ON p.id::text = l."parentId"::text WHERE l."studentId"::text = $1`),
      q(`SELECT c.id, c.title, c.program,
           (SELECT COUNT(*) FROM lessons x WHERE x."courseId"::text = c.id::text) lessons,
           (SELECT COUNT(*) FROM progress pr WHERE pr."studentId"::text = $1 AND pr."courseId"::text = c.id::text AND pr.completed) done
         FROM enrollments e JOIN courses c ON c.id::text = e."courseId"::text WHERE e."studentId"::text = $1 ORDER BY e."enrolledAt" DESC`),
      q(`SELECT r.id, r.status, p.title, r."createdAt" FROM package_requests r JOIN packages p ON p.id::text = r."packageId"::text WHERE r."studentId"::text = $1 ORDER BY r."createdAt" DESC`),
      q(`SELECT a.id, a."assessmentId", t.title, a.grade20, a.level, a.status, a.released, a."submittedAt" FROM assessment_attempts a JOIN assessments t ON t.id::text = a."assessmentId"::text WHERE a."studentId"::text = $1 ORDER BY a."submittedAt" DESC`),
      q(`SELECT id, number, status, total, "createdAt" FROM orders WHERE "userId"::text = $1 ORDER BY "createdAt" DESC LIMIT 20`),
      q(`SELECT g.id, g.name, g.emoji, pp.organization FROM group_members m JOIN partner_groups g ON g.id = m."groupId" JOIN partner_profiles pp ON pp."userId"::text = g."partnerId" WHERE m."studentId"::text = $1`),
      q(`SELECT id, title, program, published, visibility FROM courses WHERE "teacherId"::text = $1 ORDER BY "createdAt" DESC`),
      q(`SELECT id, organization, status, "discountPercent" FROM partner_profiles WHERE "userId"::text = $1`),
    ]);
    const { password, ...user } = u as any;
    return {
      user,
      children, parents, groups, taught, partner: partner[0] || null, packs, tests, orders,
      courses: courses.map((c: any) => ({ ...c, lessons: Number(c.lessons), done: Number(c.done), percent: Number(c.lessons) ? Math.round((Number(c.done) / Number(c.lessons)) * 100) : 0 })),
    };
  }

  /** Staff accounts (teachers, admins) are created here; families sign up themselves, partners apply. */
  @Post()
  async create(@Body() b: { fullName: string; email: string; password?: string; role: string; phone?: string; region?: string }) {
    if (!b?.fullName?.trim() || b.fullName.trim().length < 3) throw new BadRequestException('الاسم قصير جداً');
    const email = String(b.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('البريد الإلكتروني غير صحيح');
    if (![Role.TEACHER, Role.ADMIN, Role.PARENT].includes(b.role as Role)) throw new BadRequestException('اختر نوع الحساب: معلم أو مدير أو ولي');
    if (await this.users.findOne({ where: { email } })) throw new ConflictException('هذا البريد الإلكتروني مستخدم بالفعل');
    const password = b.password && b.password.length >= 6 ? b.password : randomPassword();
    const u = await this.users.save(this.users.create({
      email, fullName: b.fullName.trim(), role: b.role as Role, password: await bcrypt.hash(password, 10),
      phone: b.phone?.replace(/\s/g, '') || null, region: isRegion(b.region) ? b.region : null,
    }));
    return { id: u.id, email: u.email, role: u.role, password };
  }

  @Put(':id')
  async update(@Param('id') id: string, @CurrentUser() me: AuthUser, @Body() b: { fullName?: string; phone?: string; region?: string; active?: boolean }) {
    const u = await this.users.findOne({ where: { id } });
    if (!u) throw new NotFoundException('الحساب غير موجود');
    if (b.active === false && id === me.id) throw new BadRequestException('لا يمكنك إيقاف حسابك أنت');
    if (b.fullName !== undefined && b.fullName.trim().length >= 2) u.fullName = b.fullName.trim();
    if (b.phone !== undefined) u.phone = b.phone.replace(/\s/g, '') || null;
    if (b.region !== undefined) u.region = isRegion(b.region) ? b.region : null;
    if (b.active !== undefined) u.active = !!b.active;
    await this.users.save(u);
    return { ok: true, active: u.active };
  }

  @Post(':id/password')
  async resetPassword(@Param('id') id: string, @Body('password') wanted?: string) {
    const u = await this.users.findOne({ where: { id } });
    if (!u) throw new NotFoundException('الحساب غير موجود');
    const password = wanted && wanted.length >= 6 ? wanted : randomPassword();
    await this.users.update(id, { password: await bcrypt.hash(password, 10) });
    return { ok: true, login: u.username || u.email, password };
  }
}
