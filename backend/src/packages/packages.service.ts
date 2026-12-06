import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.module';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Subject } from './subject.entity';
import { LearningPackage } from './learning-package.entity';
import { PackageRequest, RequestStatus } from './package-request.entity';
import { Course } from '../courses/course.entity';
import { Enrollment } from '../courses/enrollment.entity';
import { ParentLink } from '../parent/parent-link.entity';
import { User } from '../users/user.entity';
import { Role } from '../common/roles.enum';

export const GRADES = [
  'السنة الأولى ابتدائي', 'السنة الثانية ابتدائي', 'السنة الثالثة ابتدائي',
  'السنة الرابعة ابتدائي', 'السنة الخامسة ابتدائي', 'السنة السادسة ابتدائي',
];

type PackageDto = Partial<Pick<LearningPackage, 'title' | 'description' | 'subjectId' | 'grade' | 'published' | 'price' | 'oldPrice' | 'billing' | 'track'>> & { courseIds?: string[] };

/** Keep only known fields and valid prices (a body can carry anything). */
function cleanPack(dto: any): PackageDto {
  const o: any = {};
  for (const k of ['title', 'description', 'subjectId', 'grade']) if (dto[k] !== undefined) o[k] = dto[k] === '' && k === 'subjectId' ? null : dto[k];
  if (dto.published !== undefined) o.published = !!dto.published;
  if (dto.price !== undefined) o.price = Math.max(0, Math.min(100000, Math.round(Number(dto.price) * 1000) / 1000 || 0));
  if (dto.oldPrice !== undefined) o.oldPrice = dto.oldPrice === null || dto.oldPrice === '' ? null : Math.max(0, Number(dto.oldPrice) || 0);
  if (o.oldPrice !== undefined && o.oldPrice !== null && o.oldPrice <= (o.price ?? 0)) o.oldPrice = null;
  if (['ONE_TIME', 'MONTHLY', 'YEARLY'].includes(dto.billing)) o.billing = dto.billing;
  if (['', 'DEVELOPMENT', 'FOUNDATION', 'EDUCATION'].includes(dto.track)) o.track = dto.track;
  if (Array.isArray(dto.courseIds)) o.courseIds = dto.courseIds.map(String);
  return o;
}

@Injectable()
export class PackagesService {
  constructor(
    @InjectRepository(Subject) private subjects: Repository<Subject>,
    @InjectRepository(LearningPackage) private packages: Repository<LearningPackage>,
    @InjectRepository(PackageRequest) private requests: Repository<PackageRequest>,
    @InjectRepository(Course) private courses: Repository<Course>,
    @InjectRepository(Enrollment) private enrollments: Repository<Enrollment>,
    @InjectRepository(ParentLink) private links: Repository<ParentLink>,
    @InjectRepository(User) private users: Repository<User>,
    private notes: NotificationsService,
  ) {}

  // ---------------- Subjects ----------------
  listSubjects() {
    return this.subjects.find({ order: { order: 'ASC', name: 'ASC' } });
  }

  async createSubject(dto: Partial<Subject>) {
    if (!dto.name?.trim()) throw new BadRequestException('اسم المادة مطلوب');
    if (await this.subjects.findOne({ where: { name: dto.name.trim() } })) {
      throw new BadRequestException('هذه المادة موجودة بالفعل');
    }
    const count = await this.subjects.count();
    return this.subjects.save(this.subjects.create({ ...dto, name: dto.name.trim(), order: dto.order ?? count }));
  }

  async updateSubject(id: string, dto: Partial<Subject>) {
    const s = await this.subjects.findOne({ where: { id } });
    if (!s) throw new NotFoundException('المادة غير موجودة');
    Object.assign(s, dto);
    return this.subjects.save(s);
  }

  async removeSubject(id: string) {
    await this.subjects.delete(id);
    return { ok: true };
  }

  // ---------------- Packages ----------------
  private summarize(p: LearningPackage) {
    const courses = (p.courses || []).map((c) => ({
      id: c.id, title: c.title, program: c.program, published: c.published,
      lessons: c.lessons?.length || 0, ageMin: c.ageMin, ageMax: c.ageMax,
    }));
    return {
      id: p.id, title: p.title, description: p.description, grade: p.grade, published: p.published,
      price: Number(p.price) || 0, oldPrice: p.oldPrice === null || p.oldPrice === undefined ? null : Number(p.oldPrice), billing: p.billing, track: p.track,
      subjectId: p.subjectId, subject: p.subject,
      courses, courseCount: courses.length, lessonCount: courses.reduce((s, c) => s + c.lessons, 0),
      createdAt: p.createdAt,
    };
  }

  async listPublic(subjectId?: string, grade?: string) {
    const where: any = { published: true };
    if (subjectId) where.subjectId = subjectId;
    if (grade) where.grade = grade;
    const list = await this.packages.find({ where, order: { createdAt: 'ASC' } });
    return list.map((p) => this.summarize(p));
  }

  async listAll() {
    const list = await this.packages.find({ order: { createdAt: 'DESC' } });
    const counts = await this.requests
      .createQueryBuilder('r')
      .select('r.packageId', 'packageId')
      .addSelect(`SUM(CASE WHEN r.status = 'PENDING' THEN 1 ELSE 0 END)`, 'pending')
      .addSelect(`SUM(CASE WHEN r.status = 'APPROVED' THEN 1 ELSE 0 END)`, 'approved')
      .groupBy('r.packageId')
      .getRawMany();
    const byId = new Map(counts.map((c) => [c.packageId, c]));
    return list.map((p) => ({
      ...this.summarize(p),
      pending: Number(byId.get(p.id)?.pending || 0),
      approved: Number(byId.get(p.id)?.approved || 0),
    }));
  }

  async findOne(id: string) {
    const p = await this.packages.findOne({ where: { id } });
    if (!p) throw new NotFoundException('الباقة غير موجودة');
    return this.summarize(p);
  }

  private async applyCourses(p: LearningPackage, courseIds?: string[]) {
    if (courseIds) p.courses = courseIds.length ? await this.courses.find({ where: { id: In(courseIds) } }) : [];
  }

  async create(raw: PackageDto) {
    const dto = cleanPack(raw);
    if (!dto.title?.trim()) throw new BadRequestException('عنوان الباقة مطلوب');
    const { courseIds, ...data } = dto;
    const p = this.packages.create({ ...data, title: data.title!.trim() });
    await this.applyCourses(p, courseIds || []);
    return this.summarize(await this.packages.save(p));
  }

  async update(id: string, raw: PackageDto) {
    const dto = cleanPack(raw);
    const p = await this.packages.findOne({ where: { id } });
    if (!p) throw new NotFoundException('الباقة غير موجودة');
    const { courseIds, ...data } = dto;
    // an old price is only a discount if it is above the (new or current) price
    if (data.oldPrice !== undefined && data.oldPrice !== null && data.oldPrice <= Number(data.price ?? p.price)) data.oldPrice = null;
    Object.assign(p, data);
    await this.applyCourses(p, courseIds);
    return this.summarize(await this.packages.save(p));
  }

  async remove(id: string) {
    const p = await this.packages.findOne({ where: { id } });
    if (!p) throw new NotFoundException('الباقة غير موجودة');
    await this.packages.remove(p);
    return { ok: true };
  }

  // ---------------- Requests ----------------
  private shapeRequest(r: PackageRequest) {
    const { password, ...student } = (r.student || {}) as any;
    return {
      id: r.id, status: r.status, message: r.message, note: r.note,
      requestedByRole: r.requestedByRole, createdAt: r.createdAt, decidedAt: r.decidedAt,
      student: { id: student.id, fullName: student.fullName, age: student.age, linkCode: student.linkCode, username: student.username },
      package: r.package ? this.summarize(r.package) : null,
    };
  }

  /** Student (or parent for their child) asks for a package. Re-asking after a rejection re-opens it. */
  async request(studentId: string, packageId: string, by: { id: string; role: string }, message?: string) {
    const p = await this.packages.findOne({ where: { id: packageId } });
    if (!p || !p.published) throw new NotFoundException('الباقة غير متاحة');
    let r = await this.requests.findOne({ where: { studentId, packageId } });
    if (r && (r.status === 'APPROVED' || r.status === 'PENDING')) return this.shapeRequest(r);
    if (!r) r = this.requests.create({ studentId, packageId });
    Object.assign(r, {
      status: 'PENDING' as RequestStatus, requestedById: by.id, requestedByRole: by.role,
      message: message || null, note: null, decidedAt: null, decidedById: null,
    });
    await this.requests.save(r);
    const st = await this.users.findOne({ where: { id: studentId } });
    await this.notes.notifyAdmins({ kind: 'pack', title: '📥 طلب باقة جديد', body: `${st?.fullName || 'تلميذ'} طلب «${p.title}»`, link: '/admin/packages?tab=requests' });
    return this.shapeRequest(await this.requests.findOne({ where: { id: r.id } }));
  }

  async assertParentOf(parentId: string, studentId: string) {
    const link = await this.links.findOne({ where: { parentId, studentId } });
    if (!link) throw new ForbiddenException('هذا الطالب غير مرتبط بحسابك');
  }

  async forStudent(studentId: string) {
    const list = await this.requests.find({ where: { studentId }, order: { createdAt: 'DESC' } });
    return list.map((r) => this.shapeRequest(r));
  }

  async listRequests(status?: string) {
    const where: any = {};
    if (status) where.status = status;
    const list = await this.requests.find({ where, order: { createdAt: 'DESC' } });
    return list.map((r) => this.shapeRequest(r));
  }

  pendingCount() {
    return this.requests.count({ where: { status: 'PENDING' } });
  }

  private async enrollAll(studentId: string, p: LearningPackage) {
    for (const c of p.courses || []) {
      const exists = await this.enrollments.findOne({ where: { studentId, courseId: c.id } });
      if (!exists) await this.enrollments.save(this.enrollments.create({ studentId, courseId: c.id }));
    }
  }

  private async decide(id: string, status: RequestStatus, adminId: string, note?: string) {
    const r = await this.requests.findOne({ where: { id } });
    if (!r) throw new NotFoundException('الطلب غير موجود');
    Object.assign(r, { status, note: note || null, decidedById: adminId, decidedAt: new Date() });
    await this.requests.save(r);
    if (status === 'APPROVED') await this.enrollAll(r.studentId, r.package);
    const title = status === 'APPROVED' ? '✅ تم تفعيل باقة' : status === 'REJECTED' ? '❌ لم يُقبل طلب الباقة' : '⏸️ تم إيقاف باقة';
    await this.notes.notifyStudentAndParents(r.studentId, { kind: 'pack', title, body: `«${r.package?.title || ''}»${note ? ` — ${note}` : ''}`, link: '/learn' });
    return this.shapeRequest(r);
  }

  approve(id: string, adminId: string, note?: string) { return this.decide(id, 'APPROVED', adminId, note); }
  reject(id: string, adminId: string, note?: string) { return this.decide(id, 'REJECTED', adminId, note); }
  revoke(id: string, adminId: string, note?: string) { return this.decide(id, 'REVOKED', adminId, note); }

  /** Admin gives a package to a student directly (no request needed). */
  async grant(studentId: string, packageId: string, adminId: string) {
    const student = await this.users.findOne({ where: { id: studentId } });
    if (!student || student.role !== Role.STUDENT) throw new BadRequestException('الطالب غير موجود');
    let r = await this.requests.findOne({ where: { studentId, packageId } });
    if (!r) {
      r = await this.requests.save(this.requests.create({
        studentId, packageId, requestedById: adminId, requestedByRole: Role.ADMIN,
      }));
    }
    return this.decide(r.id, 'APPROVED', adminId, 'تم المنح مباشرة من الإدارة');
  }

  listStudents() {
    return this.users.find({ where: { role: Role.STUDENT }, order: { fullName: 'ASC' } })
      .then((us) => us.map((u) => ({ id: u.id, fullName: u.fullName, age: u.age, linkCode: u.linkCode, username: u.username })));
  }

  // ---------------- Access control ----------------
  /** A course that belongs to a published package is locked until the student has that package approved. */
  async canAccessCourse(studentId: string, courseId: string): Promise<boolean> {
    const course = await this.courses.findOne({ where: { id: courseId }, select: ['id', 'visibility'] });
    if (course?.visibility === 'GROUPS') {
      const rows = await this.courses.query(
        `SELECT 1 FROM group_members m
           JOIN group_courses gc ON gc."groupId" = m."groupId"
           JOIN partner_groups g ON g.id = m."groupId"
           JOIN partner_profiles p ON p."userId"::text = g."partnerId" AND p.status = 'APPROVED'
         WHERE m."studentId" = $1 AND gc."courseId" = $2 LIMIT 1`,
        [studentId, courseId],
      );
      return rows.length > 0;
    }
    const gating = await this.packages
      .createQueryBuilder('p')
      .innerJoin('p.courses', 'c', 'c.id = :courseId', { courseId })
      .where('p.published = true')
      .select('p.id', 'id')
      .getRawMany();
    if (!gating.length) return true;
    const ok = await this.requests.count({
      where: { studentId, status: 'APPROVED', packageId: In(gating.map((g) => g.id)) },
    });
    return ok > 0;
  }

  async assertCourseAccess(studentId: string, courseId: string) {
    if (!(await this.canAccessCourse(studentId, courseId))) {
      throw new ForbiddenException('هذه الدورة ضمن باقة تحتاج موافقة الإدارة. اطلب الباقة من صفحة «الباقات».');
    }
  }
}
