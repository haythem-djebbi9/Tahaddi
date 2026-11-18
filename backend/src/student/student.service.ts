import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, In } from 'typeorm';
import { Enrollment } from '../courses/enrollment.entity';
import { Course } from '../courses/course.entity';
import { ProgressService } from '../progress/progress.service';
import { PackagesService } from '../packages/packages.service';

@Injectable()
export class StudentService {
  constructor(
    @InjectRepository(Enrollment) private enrollments: Repository<Enrollment>,
    @InjectRepository(Course) private courses: Repository<Course>,
    private progress: ProgressService,
    private packs: PackagesService,
  ) {}

  async enroll(studentId: string, courseId: string) {
    await this.packs.assertCourseAccess(studentId, courseId);
    const course = await this.courses.findOne({ where: { id: courseId } });
    if (!course) throw new BadRequestException('الدورة غير موجودة');
    const existing = await this.enrollments.findOne({ where: { studentId, courseId } });
    if (existing) return existing;
    return this.enrollments.save(this.enrollments.create({ studentId, courseId }));
  }

  async myCourses(studentId: string) {
    const enrolls = await this.enrollments.find({ where: { studentId } });
    const out = [];
    for (const e of enrolls) {
      const prog = await this.progress.courseProgress(studentId, e.courseId);
      const total = e.course.lessons?.length || 0;
      const done = Object.values(prog).filter((p: any) => p.completed).length;
      out.push({
        ...e.course,
        enrolledAt: e.enrolledAt,
        percent: total ? Math.round((done / total) * 100) : 0,
      });
    }
    return out;
  }

  async home(studentId: string) {
    const summary = await this.progress.summary(studentId);
    const mine = await this.myCourses(studentId);
    const enrolledIds = mine.map((c) => c.id);
    const recommended = await this.courses.find({
      where: enrolledIds.length
        ? { published: true, visibility: 'PUBLIC', id: Not(In(enrolledIds)) }
        : { published: true, visibility: 'PUBLIC' },
      take: 6,
      order: { createdAt: 'DESC' },
    });
    const withLock = await Promise.all(recommended.map(async (c) => ({
      ...c, locked: !(await this.packs.canAccessCourse(studentId, c.id)),
    })));
    return { summary, myCourses: mine, recommended: withLock };
  }
}
