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
import { Material } from './courses/material.entity';

// Short open-licensed demo clips (replace with real lesson videos).
const BUNNY = 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4';
const FLOWER = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
import { Enrollment } from './courses/enrollment.entity';
import { ParentLink } from './parent/parent-link.entity';
import { CoursesService } from './courses/courses.service';
import { GamesService } from './games/games.service';
import { ProgressService } from './progress/progress.service';
import { Product } from './products/product.entity';
import { ProductsService } from './products/products.service';

async function run() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const users = app.get<Repository<User>>(getRepositoryToken(User));
  const courses = app.get<Repository<Course>>(getRepositoryToken(Course));
  const lessons = app.get<Repository<Lesson>>(getRepositoryToken(Lesson));
  const materials = app.get<Repository<Material>>(getRepositoryToken(Material));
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
        { title: 'ما هو التركيز ولماذا هو مهم؟', content: 'نتعرف في هذا الدرس على معنى التركيز وكيف نقوّيه. التركيز هو قدرة الطفل على الانتباه لمهمة واحدة. سنتعلم خطوات بسيطة: 1) نختار مكاناً هادئاً 2) نبدأ بمهمة قصيرة 3) نكافئ أنفسنا. أمثلة وأنشطة ممتعة تساعد على ترسيخ المهارة.', durationMin: 12, points: 15, section: 'الوحدة الأولى: التركيز والانتباه', videoUrl: FLOWER, pdf: { title: 'ورقة عمل: تمارين التركيز', url: '/assets/docs/worksheet-focus.pdf' } },
        { title: 'لعبة الذاكرة البصرية', content: 'كيف نقوّي الذاكرة؟ من خلال ألعاب الذاكرة البصرية. نعرض للطفل صوراً ثم نخفيها ونسأله عنها. هذه الأنشطة تطوّر الذاكرة العاملة والانتباه للتفاصيل عند الأطفال.', durationMin: 10, points: 15, section: 'الوحدة الثانية: الذاكرة والتفكير', videoUrl: BUNNY },
        { title: 'ألغاز منطقية بسيطة', content: 'الألغاز المنطقية تنمّي التفكير. سنحل معاً ألغازاً مناسبة للعمر خطوة بخطوة لتطوير مهارة حل المشكلات.', durationMin: 15, points: 20, section: 'الوحدة الثانية: الذاكرة والتفكير' },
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
        { title: 'الحروف والأصوات', content: 'ما هي الحروف الهجائية؟ نتعرف على الحروف وأصواتها بطريقة ممتعة. كيف ننطق كل حرف؟ خطوات: 1) نسمع الصوت 2) نكرره 3) نجد كلمة تبدأ به. أنشطة صوتية وبصرية ممتعة.', durationMin: 12, points: 15, section: 'الوحدة الأولى: الحروف والكلمات', videoUrl: BUNNY, pdf: { title: 'ورقة عمل: الحروف والأصوات', url: '/assets/docs/worksheet-letters.pdf' } },
        { title: 'قراءة الكلمات القصيرة', content: 'نتعلم دمج الحروف لتكوين كلمات قصيرة مثل: قمر، شمس، بيت. تمارين تدريجية لبناء الطلاقة في القراءة.', durationMin: 14, points: 15, section: 'الوحدة الأولى: الحروف والكلمات', videoUrl: FLOWER },
        { title: 'فهم القصة القصيرة', content: 'نقرأ قصة قصيرة ثم نجيب عن أسئلة الفهم: من؟ ماذا؟ أين؟ لماذا؟ لتنمية الفهم القرائي والتفكير.', durationMin: 16, points: 20, section: 'الوحدة الثانية: الفهم والقراءة' },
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
        { title: 'تمارين الرياضة الدماغية', content: 'ما هي الرياضة الدماغية؟ تمارين ذهنية تنشّط الدماغ. نبدأ بتمارين الانتباه ثم الذاكرة ثم المنطق. كل تمرين يستغرق دقائق ويطوّر قدرة عقلية محددة.', durationMin: 12, points: 15, section: 'الوحدة الأولى: تمارين الدماغ', videoUrl: BUNNY, pdf: { title: 'ورقة عمل: الرياضة الدماغية', url: '/assets/docs/worksheet-brain.pdf' } },
        { title: 'التفكير الإبداعي', content: 'كيف نفكر بإبداع؟ من خلال أنشطة تحفّز الخيال: ماذا لو؟ استخدامات جديدة للأشياء. تنمّي الطلاقة والمرونة الفكرية.', durationMin: 14, points: 20, section: 'الوحدة الأولى: تمارين الدماغ', videoUrl: FLOWER },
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
      for (const l of d.lessons as any[]) {
        const { pdf, ...data } = l;
        const saved = await lessons.save(lessons.create({ ...data, courseId: course.id, order: order++ } as Partial<Lesson>));
        if (pdf) {
          await materials.save(materials.create({ type: 'PDF', title: pdf.title, fileUrl: pdf.url, lessonId: saved.id }));
        }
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

  console.log('🌱 Seeding store products...');
  const productsRepo = app.get<Repository<Product>>(getRepositoryToken(Product));
  const productsService = app.get(ProductsService);
  const S = '/assets/store';
  const productDefs = [
    // books
    { title: 'موسوعة أصدقاء مكتبة دمدوم', category: 'BOOK', price: 10, image: `${S}/book6.jpg`, ageRange: '5 - 6 سنوات', keywords: ['كتب أطفال', 'تعلم القراءة', 'حروف هجائية'] },
    { title: 'تحدي القراءة - المستوى الثالث', category: 'BOOK', price: 8, image: `${S}/book5.jpg`, ageRange: '5 - 6 سنوات', keywords: ['تحدي القراءة', 'كتب تعليمية'] },
    { title: 'تحدي القراءة - المستوى الثاني (ب)', category: 'BOOK', price: 8, image: `${S}/book4.jpg`, ageRange: '5 - 6 سنوات', keywords: ['تحدي القراءة', 'كتب تعليمية'] },
    { title: 'تحدي القراءة - المستوى الثاني', category: 'BOOK', price: 8, image: `${S}/book3.jpg`, ageRange: '5 - 6 سنوات', keywords: ['تحدي القراءة', 'كتب تعليمية'] },
    { title: 'اكتب وأمرح - المستوى الأول', category: 'BOOK', price: 8, image: `${S}/book2.jpg`, ageRange: '5 - 6 سنوات', keywords: ['كراسة أنشطة', 'كتابة'] },
    { title: 'تحدي القراءة - المستوى الأول', category: 'BOOK', price: 8, image: `${S}/book1.jpg`, ageRange: '5 - 6 سنوات', keywords: ['تحدي القراءة', 'كتب تعليمية'] },
    // posters
    { title: 'معلقة الحروف الهجائية', category: 'POSTER', price: 5, image: `${S}/poster6.jpg`, ageRange: 'للأطفال', keywords: ['معلقة تعليمية', 'حروف هجائية'] },
    { title: 'معلقة الأحرف القمرية والشمسية', category: 'POSTER', price: 5, image: `${S}/poster5.jpg`, ageRange: 'للأطفال', keywords: ['معلقة تعليمية', 'الأحرف القمرية'] },
    { title: 'معلقة الحركات القصيرة', category: 'POSTER', price: 5, image: `${S}/poster4.jpg`, ageRange: 'للأطفال', keywords: ['معلقة تعليمية', 'الحركات القصيرة'] },
    { title: 'معلقة الحركات الطويلة', category: 'POSTER', price: 5, image: `${S}/poster3.jpg`, ageRange: 'للأطفال', keywords: ['معلقة تعليمية', 'الحركات الطويلة'] },
    { title: 'معلقة التنوين', category: 'POSTER', price: 5, image: `${S}/poster2.jpg`, ageRange: 'للأطفال', keywords: ['معلقة تعليمية', 'التنوين'] },
    { title: 'معلقة المقطع الساكن', category: 'POSTER', price: 5, image: `${S}/poster1.jpg`, ageRange: 'للأطفال', keywords: ['معلقة تعليمية', 'المقطع الساكن'] },
    // cards
    { title: 'بطاقات الحروف والكلمات المصورة (1)', category: 'CARD', price: 6, image: `${S}/card6.jpg`, ageRange: 'للأطفال', keywords: ['بطاقات تعليمية', 'حروف وكلمات'] },
    { title: 'بطاقات الحروف والكلمات المصورة (2)', category: 'CARD', price: 6, image: `${S}/card5.jpg`, ageRange: 'للأطفال', keywords: ['بطاقات تعليمية', 'حروف وكلمات'] },
    { title: 'بطاقات الحروف والكلمات المصورة (3)', category: 'CARD', price: 6, image: `${S}/card4.jpg`, ageRange: 'للأطفال', keywords: ['بطاقات تعليمية', 'حروف وكلمات'] },
    { title: 'بطاقات أشكال الحروف (1)', category: 'CARD', price: 6, image: `${S}/card3.jpg`, ageRange: 'للأطفال', keywords: ['بطاقات تعليمية', 'أشكال الحروف'] },
    { title: 'بطاقات أشكال الحروف (2)', category: 'CARD', price: 6, image: `${S}/card2.jpg`, ageRange: 'للأطفال', keywords: ['بطاقات تعليمية', 'أشكال الحروف'] },
    { title: 'بطاقات موضع الحرف', category: 'CARD', price: 6, image: `${S}/card1.jpg`, ageRange: 'للأطفال', keywords: ['بطاقات تعليمية', 'موضع الحرف'] },
  ];
  if ((await productsRepo.count()) === 0) {
    let order = 0;
    for (const d of productDefs) {
      await productsService.create({
        ...(d as any),
        description: `${d.title} — منتج تعليمي أصلي من عالم دمدوم مناسب ${d.ageRange}. يساعد طفلك على تعلم الحروف والقراءة بطريقة ممتعة وتفاعلية، بجودة عالية وتصميم جذاب للأطفال.`,
        metaTitle: `${d.title} - متجر دمدوم التعليمي`,
        metaDescription: `اشترِ ${d.title} من متجر دمدوم التعليمي، منتج تعليمي أصلي للأطفال ${d.ageRange} يجعل تعلم القراءة ممتعاً.`,
        published: true,
      });
      order++;
    }
    console.log(`   + ${order} products`);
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
