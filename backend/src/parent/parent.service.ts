import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { ParentLink } from './parent-link.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { Role } from '../common/roles.enum';
import { Enrollment } from '../courses/enrollment.entity';
import { Progress } from '../progress/progress.entity';
import { CreateChildDto } from '../auth/dto';

@Injectable()
export class ParentService {
  constructor(
    @InjectRepository(ParentLink) private links: Repository<ParentLink>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Enrollment) private enrollments: Repository<Enrollment>,
    @InjectRepository(Progress) private progress: Repository<Progress>,
    private usersService: UsersService,
  ) {}

  private sanitize(u: User) {
    const { password, ...rest } = u as any;
    return rest;
  }

  private slugifyUser(s: string) {
    return (s || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9؀-ۿ]+/g, '')
      .slice(0, 20);
  }

  /** Parent creates a child account (sets its username + password) and is auto-linked. */
  async createChild(parentId: string, dto: CreateChildDto) {
    const linkCode = await this.usersService.generateLinkCode();

    // Username the child will use to log in: parent's choice, else derived from name.
    let username = this.slugifyUser(dto.username || dto.fullName) || linkCode.toLowerCase().replace('-', '');
    if (await this.usersService.findByUsername(username)) {
      username = `${username}${Math.floor(10 + Math.random() * 89)}`;
    }
    const email = `${username}@tahaddi.kids`;
    if (await this.usersService.findByEmail(email)) {
      throw new BadRequestException('اسم المستخدم مستخدم بالفعل، اختر اسماً آخر');
    }

    const rawPassword = dto.password || 'tahaddi123';
    const hash = await bcrypt.hash(rawPassword, 10);

    const child = await this.users.save(
      this.users.create({
        email,
        username,
        password: hash,
        fullName: dto.fullName,
        role: Role.STUDENT,
        age: dto.age,
        avatarUrl: dto.avatarUrl,
        linkCode,
      }),
    );

    await this.links.save(this.links.create({ parentId, studentId: child.id }));

    return {
      child: this.sanitize(child),
      credentials: { username, email, password: rawPassword, linkCode },
    };
  }

  /** Parent links an EXISTING student account by its link code. */
  async linkByCode(parentId: string, code: string) {
    const student = await this.usersService.findByLinkCode(code.trim().toUpperCase());
    if (!student || student.role !== Role.STUDENT) {
      throw new NotFoundException('رمز الطالب غير صحيح');
    }
    const existing = await this.links.findOne({ where: { parentId, studentId: student.id } });
    if (existing) throw new BadRequestException('هذا الطالب مرتبط بحسابك بالفعل');
    await this.links.save(this.links.create({ parentId, studentId: student.id }));
    return this.sanitize(student);
  }

  async myChildren(parentId: string) {
    const links = await this.links.find({ where: { parentId } });
    return links.map((l) => ({ linkId: l.id, ...this.sanitize(l.student) }));
  }

  async setChildPassword(parentId: string, studentId: string, password: string) {
    await this.assertOwns(parentId, studentId);
    const pwd = String(password || '').trim();
    if (pwd.length < 4) throw new BadRequestException('كلمة المرور 4 أحرف على الأقل');
    const u = await this.users.findOne({ where: { id: studentId } });
    if (!u || u.role !== Role.STUDENT) throw new NotFoundException('الطفل غير موجود');
    await this.users.update(studentId, { password: await bcrypt.hash(pwd, 10) });
    return { ok: true, username: u.username || u.email, password: pwd };
  }

  private async assertOwns(parentId: string, studentId: string) {
    const link = await this.links.findOne({ where: { parentId, studentId } });
    if (!link) throw new ForbiddenException('هذا الطالب غير مرتبط بحسابك');
  }

  /** Full analytics view for the parent — includes data students never see (parentNote). */
  async childOverview(parentId: string, studentId: string, asAdmin = false) {
    if (!asAdmin) await this.assertOwns(parentId, studentId);
    const student = await this.users.findOne({ where: { id: studentId } });
    const enrollments = await this.enrollments.find({ where: { studentId } });
    const prog = await this.progress.find({ where: { studentId }, order: { updatedAt: 'DESC' } });

    const completed = prog.filter((p) => p.completed);
    const totalTime = prog.reduce((s, p) => s + p.timeSpentSec, 0);
    const avgScore = completed.length
      ? Math.round(completed.reduce((s, p) => s + p.score, 0) / completed.length)
      : 0;

    // per-course completion %
    const perCourse = enrollments.map((e) => {
      const lessons = e.course.lessons?.length || 0;
      const done = prog.filter((p) => p.courseId === e.courseId && p.completed).length;
      return {
        courseId: e.courseId,
        title: e.course.title,
        program: e.course.program,
        lessons,
        done,
        percent: lessons ? Math.round((done / lessons) * 100) : 0,
      };
    });

    return {
      student: this.sanitize(student),
      stats: {
        points: student.points,
        level: student.level,
        enrollments: enrollments.length,
        lessonsCompleted: completed.length,
        totalTimeMin: Math.round(totalTime / 60),
        avgScore,
      },
      perCourse,
      // parentNote included — this is the parent-only insight layer.
      recentActivity: prog.slice(0, 15).map((p) => ({
        lesson: p.lesson?.title,
        courseId: p.courseId,
        completed: p.completed,
        score: p.score,
        timeSpentSec: p.timeSpentSec,
        parentNote: p.parentNote,
        when: p.updatedAt,
      })),
    };
  }

  async unlink(parentId: string, studentId: string) {
    await this.links.delete({ parentId, studentId });
    return { ok: true };
  }
}
