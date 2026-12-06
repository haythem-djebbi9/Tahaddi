import { INestApplicationContext } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { User } from './users/user.entity';
import { Course } from './courses/course.entity';
import { Lesson } from './courses/lesson.entity';
import { Game } from './games/game.entity';
import { Subject } from './packages/subject.entity';
import { LearningPackage } from './packages/learning-package.entity';
import { Assessment, AssessmentAttempt } from './assessments/assessment.entities';

/**
 * Demo content made with the AI studio (courses + lessons + games, subject packs, level tests),
 * kept in seed/content.json so that every fresh installation starts with the same rich catalogue.
 * Idempotent: anything that already exists (same title) is left untouched.
 */
export async function importDemoContent(app: INestApplicationContext) {
  const file = join(process.cwd(), 'seed', 'content.json');
  if (!existsSync(file)) return;
  const data = JSON.parse(readFileSync(file, 'utf-8'));
  const repo = <T>(e: any) => app.get<Repository<T>>(getRepositoryToken(e));
  const users = repo<User>(User);
  const courses = repo<Course>(Course);
  const lessons = repo<Lesson>(Lesson);
  const games = repo<Game>(Game);
  const subjects = repo<Subject>(Subject);
  const packages = repo<LearningPackage>(LearningPackage);
  const tests = repo<Assessment>(Assessment);
  const attempts = repo<AssessmentAttempt>(AssessmentAttempt);

  const admin = await users.findOne({ where: { email: 'admin@tahaddi.kids' } });
  const userByEmail = async (email?: string) => (email && (await users.findOne({ where: { email } }))) || admin;
  const subjectByName = async (name?: string) => (name ? (await subjects.findOne({ where: { name } }))?.id || null : null);

  let nc = 0, np = 0, nt = 0;
  for (const c of data.courses || []) {
    if (await courses.findOne({ where: { title: c.title } })) continue;
    const teacher = await userByEmail(c.teacherEmail);
    let slug = c.slug;
    if (await courses.findOne({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    const course = await courses.save(courses.create({
      title: c.title, slug, description: c.description, program: c.program, ageMin: c.ageMin, ageMax: c.ageMax, level: c.level,
      coverImage: c.coverImage, published: c.published, metaTitle: c.metaTitle, metaDescription: c.metaDescription,
      keywords: c.keywords, seoScore: c.seoScore, geoScore: c.geoScore, seoReport: c.seoReport, visibility: c.visibility || 'PUBLIC',
      teacherId: teacher!.id, subjectId: await subjectByName(c.subjectName),
    } as Partial<Course>));
    for (const l of c.lessons || []) {
      const lesson = await lessons.save(lessons.create({
        title: l.title, content: l.content, videoUrl: l.videoUrl, durationMin: l.durationMin, order: l.order,
        section: l.section, points: l.points, courseId: course.id,
      } as Partial<Lesson>));
      for (const g of l.games || []) {
        await games.save(games.create({
          title: g.title, type: g.type, prompt: g.prompt, content: g.content, rewardPoints: g.rewardPoints,
          aiGenerated: g.aiGenerated, lessonId: lesson.id, courseId: course.id,
        } as Partial<Game>));
      }
    }
    nc++;
  }

  for (const p of data.packages || []) {
    if (await packages.findOne({ where: { title: p.title } })) continue;
    const list: Course[] = [];
    for (const t of p.courses || []) { const c = await courses.findOne({ where: { title: t } }); if (c) list.push(c); }
    await packages.save(packages.create({
      title: p.title, description: p.description, grade: p.grade, published: p.published, price: p.price, oldPrice: p.oldPrice,
      billing: p.billing, track: p.track, subjectId: await subjectByName(p.subjectName), courses: list,
    } as Partial<LearningPackage>));
    np++;
  }

  for (const a of data.assessments || []) {
    if (await tests.findOne({ where: { title: a.title } })) continue;
    await tests.save(tests.create({
      title: a.title, instructions: a.instructions, track: a.track, subject: a.subject, grade: a.grade, ageMin: a.ageMin, ageMax: a.ageMax,
      durationMin: a.durationMin, questions: a.questions, sourcePdf: a.sourcePdf, published: a.published, createdBy: admin!.id,
    } as Partial<Assessment>));
    nt++;
  }

  for (const x of data.attempts || []) {
    const student = await users.findOne({ where: { email: x.studentEmail } });
    const test = await tests.findOne({ where: { title: x.assessmentTitle } });
    if (!student || !test || (await attempts.findOne({ where: { studentId: student.id, assessmentId: test.id } }))) continue;
    await attempts.save(attempts.create({
      assessmentId: test.id, studentId: student.id, answers: x.answers, results: x.results, score: x.score, maxScore: x.maxScore,
      grade20: x.grade20, level: x.level, status: x.status, aiSummary: x.aiSummary, reviewerNote: x.reviewerNote, released: x.released,
      timeSpentSec: x.timeSpentSec, submittedAt: x.submittedAt,
    } as Partial<AssessmentAttempt>));
  }
  console.log(`📚 Demo content: +${nc} courses, +${np} packs, +${nt} level tests`);
}
