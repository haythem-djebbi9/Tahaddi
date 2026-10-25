import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Progress } from './progress.entity';
import { Lesson } from '../courses/lesson.entity';
import { Enrollment } from '../courses/enrollment.entity';
import { UsersService } from '../users/users.service';
import { GeminiService } from '../ai/gemini.service';

@Injectable()
export class ProgressService {
  constructor(
    @InjectRepository(Progress) private repo: Repository<Progress>,
    @InjectRepository(Lesson) private lessons: Repository<Lesson>,
    @InjectRepository(Enrollment) private enrollments: Repository<Enrollment>,
    private users: UsersService,
    private gemini: GeminiService,
  ) {}

  /** Student completes a lesson -> upsert progress, award points, build parent-only note. */
  async completeLesson(studentId: string, lessonId: string, score = 100, timeSpentSec = 0) {
    const lesson = await this.lessons.findOne({ where: { id: lessonId } });
    if (!lesson) throw new Error('الدرس غير موجود');

    let row = await this.repo.findOne({ where: { studentId, lessonId } });
    const firstTime = !row || !row.completed;
    if (!row) {
      row = this.repo.create({ studentId, lessonId, courseId: lesson.courseId, timeSpentSec: 0, score: 0 });
    }
    row.score = Number(score) || 0;
    row.timeSpentSec = (row.timeSpentSec || 0) + (Number(timeSpentSec) || 0);
    row.completed = true;
    row.completedAt = new Date();
    row.parentNote = await this.buildParentNote(lesson, score, row.timeSpentSec);
    await this.repo.save(row);

    let awarded = 0;
    if (firstTime) {
      awarded = lesson.points || 10;
      await this.users.addPoints(studentId, awarded);
    }
    return { progress: row, awardedPoints: awarded };
  }

  /** Parent-only analytic note. Student never receives this field. */
  private async buildParentNote(lesson: Lesson, score: number, timeSec: number): Promise<string> {
    const level = score >= 85 ? 'ممتاز' : score >= 60 ? 'جيد' : 'يحتاج دعماً';
    if (this.gemini.enabled) {
      try {
        const txt = await this.gemini.generateText(
          `اكتب جملة واحدة قصيرة (بالعربية، لولي الأمر فقط) تلخّص أداء الطفل في درس "${lesson.title}". ` +
          `النتيجة ${score}/100 والوقت ${Math.round(timeSec / 60)} دقيقة. ` +
          `كن إيجابياً وقدّم نصيحة عملية واحدة. بدون مقدمات.`,
        );
        return txt.trim().slice(0, 300);
      } catch {}
    }
    const tips: Record<string, string> = {
      'ممتاز': 'أداء رائع! شجّع طفلك على الانتقال لدرس أصعب.',
      'جيد': 'أداء جيد، راجعوا النقاط الصعبة معاً لترسيخ الفهم.',
      'يحتاج دعماً': 'يُنصح بإعادة الدرس ومرافقة الطفل خلال التمارين.',
    };
    return `مستوى الأداء: ${level} (${score}/100). ${tips[level]}`;
  }

  async forStudent(studentId: string) {
    return this.repo.find({ where: { studentId }, order: { updatedAt: 'DESC' } });
  }

  /** Student-facing summary — gamified, NO parentNote exposed. */
  async summary(studentId: string) {
    const prog = await this.repo.find({ where: { studentId } });
    const student = await this.users.findById(studentId);
    const enrolls = await this.enrollments.find({ where: { studentId } });
    const completed = prog.filter((p) => p.completed);
    return {
      points: student?.points || 0,
      level: student?.level || 1,
      badges: Math.floor((student?.points || 0) / 100),
      lessonsCompleted: completed.length,
      courses: enrolls.length,
      perCourse: enrolls.map((e) => {
        const lessons = e.course.lessons?.length || 0;
        const done = prog.filter((p) => p.courseId === e.courseId && p.completed).length;
        return {
          courseId: e.courseId,
          title: e.course.title,
          program: e.course.program,
          percent: lessons ? Math.round((done / lessons) * 100) : 0,
        };
      }),
    };
  }

  // completed lesson ids for a course (to render checkmarks)
  async courseProgress(studentId: string, courseId: string) {
    const rows = await this.repo.find({ where: { studentId, courseId } });
    return rows.reduce((acc, r) => {
      acc[r.lessonId] = { completed: r.completed, score: r.score };
      return acc;
    }, {} as Record<string, any>);
  }
}
