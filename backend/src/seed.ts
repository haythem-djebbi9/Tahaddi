import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';

import { User } from './users/user.entity';
import { Role, Program } from './common/roles.enum';
import { Course } from './courses/course.entity';
import { Lesson } from './courses/lesson.entity';
import { Enrollment } from './courses/enrollment.entity';
import { ParentLink } from './parent/parent-link.entity';
import { CoursesService } from './courses/courses.service';
import { GamesService } from './games/games.service';
import { ProgressService } from './progress/progress.service';

async function run() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const users = app.get<Repository<User>>(getRepositoryToken(User));
  const courses = app.get<Repository<Course>>(getRepositoryToken(Course));
  const lessons = app.get<Repository<Lesson>>(getRepositoryToken(Lesson));
  const enrollments = app.get<Repository<Enrollment>>(getRepositoryToken(Enrollment));
  const links = app.get<Repository<ParentLink>>(getRepositoryToken(ParentLink));
  const coursesService = app.get(CoursesService);
  const gamesService = app.get(GamesService);
  const progressService = app.get(ProgressService);

  const hash = (p: string) => bcrypt.hash(p, 10);

  const upsertUser = async (data: Partial<User>) => {
    let u = await users.findOne({ where: { email: data.email } });
    if (u) return u;
    return users.save(users.create(data));
  };

  console.log('🌱 Seeding users...');
  const admin = await upsertUser({
    email: 'admin@tahaddi.kids', password: await hash('admin123'),
    fullName: 'المدير العام', role: Role.ADMIN,
  });
  const teacher = await upsertUser({
    email: 'teacher@tahaddi.kids', password: await hash('teacher123'),
    fullName: 'الأستاذة نورة', role: Role.TEACHER,
  });
  const parent = await upsertUser({
    email: 'parent@tahaddi.kids', password: await hash('parent123'),
    fullName: 'أم محمد', role: Role.PARENT,
  });
  const student = await upsertUser({
    email: 'student@tahaddi.kids', password: await hash('student123'),
    fullName: 'سامي', role: Role.STUDENT, age: 8, linkCode: 'TAH-1001', points: 120, level: 1,
  });

  // link parent -> student
  const existingLink = await links.findOne({ where: { parentId: parent.id, studentId: student.id } });
  if (!existingLink) await links.save(links.create({ parentId: parent.id, studentId: student.id }));

  console.log('🌱 Seeding courses...');
  const defs = [
    {
      title: 'برنامج تنمية الذكاء والتركيز - المستوى الأول',
      slug: 'intelligence-focus-level-1',
      program: Program.INTELLIGENCE, ageMin: 4, ageMax: 6,
      description: 'ما هو برنامج تنمية الذكاء والتركيز؟ برنامج متكامل من الأنشطة والألعاب التفاعلية المصممة خصيصاً لتنمية قدرات الطفل العقلية والتركيز والانتباه بطريقة ممتعة وآمنة للأطفال من 4 إلى 6 سنوات. يساعد البرنامج على تحسين التركيز، تقوية الذاكرة العاملة، وتنمية مهارات حل المشكلات من خلال خطوات واضحة ومتدرجة.',
      keywords: ['تنمية الذكاء', 'تركيز الأطفال', 'ألعاب تعليمية', 'مهارات التفكير'],
      metaTitle: 'برنامج تنمية الذكاء والتركيز للأطفال - تحدي',
      metaDescription: 'برنامج تفاعلي ممتع لتنمية ذكاء وتركيز الأطفال من 4 إلى 6 سنوات عبر أنشطة وألعاب مصممة على أسس تربوية حديثة وآمنة.',
      lessons: [
        { title: 'ما هو التركيز ولماذا هو مهم؟', content: 'نتعرف في هذا الدرس على معنى التركيز وكيف نقوّيه. التركيز هو قدرة الطفل على الانتباه لمهمة واحدة. سنتعلم خطوات بسيطة: 1) نختار مكاناً هادئاً 2) نبدأ بمهمة قصيرة 3) نكافئ أنفسنا. أمثلة وأنشطة ممتعة تساعد على ترسيخ المهارة.', durationMin: 12, points: 15 },
        { title: 'لعبة الذاكرة البصرية', content: 'كيف نقوّي الذاكرة؟ من خلال ألعاب الذاكرة البصرية. نعرض للطفل صوراً ثم نخفيها ونسأله عنها. هذه الأنشطة تطوّر الذاكرة العاملة والانتباه للتفاصيل عند الأطفال.', durationMin: 10, points: 15 },
        { title: 'ألغاز منطقية بسيطة', content: 'الألغاز المنطقية تنمّي التفكير. سنحل معاً ألغازاً مناسبة للعمر خطوة بخطوة لتطوير مهارة حل المشكلات.', durationMin: 15, points: 20 },
      ],
    },
    {
      title: 'برنامج تحدي القراءة - المستوى المبتدئ',
      slug: 'reading-challenge-beginner',
      program: Program.READING, ageMin: 6, ageMax: 8,
      description: 'ما هو برنامج تحدي القراءة؟ رحلة شيقة لإتقان مهارات القراءة والكتابة والفهم بطريقة ممتعة وتفاعلية للأطفال من 6 إلى 8 سنوات. كيف يعمل البرنامج؟ عبر قصص مصوّرة وأنشطة تدريجية تغرس حب القراءة وتوسّع الحصيلة اللغوية. يحسّن الفهم القرائي ويبني الثقة بالنفس في القراءة.',
      keywords: ['تعلم القراءة', 'تحدي القراءة', 'قصص أطفال', 'مهارات الفهم'],
      metaTitle: 'برنامج تحدي القراءة للأطفال - أكاديمية تحدي',
      metaDescription: 'رحلة ممتعة لتعليم القراءة والكتابة والفهم للأطفال من 6 إلى 8 سنوات عبر قصص وأنشطة تفاعلية تغرس حب القراءة.',
      lessons: [
        { title: 'الحروف والأصوات', content: 'ما هي الحروف الهجائية؟ نتعرف على الحروف وأصواتها بطريقة ممتعة. كيف ننطق كل حرف؟ خطوات: 1) نسمع الصوت 2) نكرره 3) نجد كلمة تبدأ به. أنشطة صوتية وبصرية ممتعة.', durationMin: 12, points: 15 },
        { title: 'قراءة الكلمات القصيرة', content: 'نتعلم دمج الحروف لتكوين كلمات قصيرة مثل: قمر، شمس، بيت. تمارين تدريجية لبناء الطلاقة في القراءة.', durationMin: 14, points: 15 },
        { title: 'فهم القصة القصيرة', content: 'نقرأ قصة قصيرة ثم نجيب عن أسئلة الفهم: من؟ ماذا؟ أين؟ لماذا؟ لتنمية الفهم القرائي والتفكير.', durationMin: 16, points: 20 },
      ],
    },
    {
      title: 'برنامج تحدي الدماغ - المستوى الأساسي',
      slug: 'brain-challenge-basic',
      program: Program.BRAIN, ageMin: 6, ageMax: 8,
      description: 'ما هو برنامج تحدي الدماغ؟ برنامج تفاعلي ممتع يساعد طفلك على تطوير مهاراته العقلية والذهنية من خلال أنشطة وألعاب مصممة بعناية على أسس تربوية وعلمية. قوة التركيز، ذاكرة أقوى، تفكير أكثر إبداعاً. يستهدف تطوير أهم القدرات العقلية لدى الطفل للأطفال من 6 إلى 8 سنوات.',
      keywords: ['تحدي الدماغ', 'مهارات عقلية', 'التفكير الإبداعي', 'ألعاب ذهنية'],
      metaTitle: 'برنامج تحدي الدماغ للأطفال - أكاديمية تحدي',
      metaDescription: 'برنامج تفاعلي لتطوير المهارات العقلية والذهنية للأطفال عبر ألعاب وأنشطة مصممة على أسس تربوية لمستقبل أقوى.',
      lessons: [
        { title: 'تمارين الرياضة الدماغية', content: 'ما هي الرياضة الدماغية؟ تمارين ذهنية تنشّط الدماغ. نبدأ بتمارين الانتباه ثم الذاكرة ثم المنطق. كل تمرين يستغرق دقائق ويطوّر قدرة عقلية محددة.', durationMin: 12, points: 15 },
        { title: 'التفكير الإبداعي', content: 'كيف نفكر بإبداع؟ من خلال أنشطة تحفّز الخيال: ماذا لو؟ استخدامات جديدة للأشياء. تنمّي الطلاقة والمرونة الفكرية.', durationMin: 14, points: 20 },
      ],
    },
  ];

  const createdCourses: Course[] = [];
  for (const d of defs) {
    let course = await courses.findOne({ where: { slug: d.slug } });
    if (!course) {
      course = courses.create({
        title: d.title, slug: d.slug, description: d.description, program: d.program,
        ageMin: d.ageMin, ageMax: d.ageMax, keywords: d.keywords, metaTitle: d.metaTitle,
        metaDescription: d.metaDescription, published: true, teacherId: teacher.id,
        level: 'المستوى الأول',
      });
      course = await courses.save(course);
      let order = 0;
      for (const l of d.lessons) {
        await lessons.save(lessons.create({ ...l, courseId: course.id, order: order++ }));
      }
      course = await courses.findOne({ where: { id: course.id }, relations: ['lessons'] });
      await coursesService.rescoreSeo(course);
    }
    createdCourses.push(course);
  }

  console.log('🌱 Enrolling student + progress + game...');
  const firstCourse = await courses.findOne({ where: { slug: 'reading-challenge-beginner' }, relations: ['lessons'] });
  const enrolled = await enrollments.findOne({ where: { studentId: student.id, courseId: firstCourse.id } });
  if (!enrolled) await enrollments.save(enrollments.create({ studentId: student.id, courseId: firstCourse.id }));
  // Also enroll in intelligence course
  const intel = await courses.findOne({ where: { slug: 'intelligence-focus-level-1' } });
  if (!(await enrollments.findOne({ where: { studentId: student.id, courseId: intel.id } }))) {
    await enrollments.save(enrollments.create({ studentId: student.id, courseId: intel.id }));
  }

  // mark first lesson complete -> generates parentNote
  if (firstCourse.lessons?.length) {
    const l0 = firstCourse.lessons.sort((a, b) => a.order - b.order)[0];
    await progressService.completeLesson(student.id, l0.id, 90, 540);
  }

  // generate a game for the first lesson (fallback template if no key)
  if (firstCourse.lessons?.length) {
    const existingGames = await gamesService.listForLesson(firstCourse.lessons[0].id);
    if (!existingGames.length) {
      await gamesService.generateForLesson(firstCourse.lessons[0].id, 'QUIZ', 4);
    }
  }

  console.log('\n✅ Seed complete!');
  console.log('----------------------------------------');
  console.log('Admin   : admin@tahaddi.kids   / admin123');
  console.log('Teacher : teacher@tahaddi.kids / teacher123');
  console.log('Parent  : parent@tahaddi.kids  / parent123   (linked to سامي)');
  console.log('Student : student@tahaddi.kids / student123  (code TAH-1001)');
  console.log('----------------------------------------\n');

  await app.close();
  process.exit(0);
}

run().catch((e) => {
  console.error('Seed failed:', e);
  process.exit(1);
});
