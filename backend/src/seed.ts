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
import { Subject } from './packages/subject.entity';
import { LearningPackage } from './packages/learning-package.entity';
import { PackagesService } from './packages/packages.service';
import { GroupMember, PartnerGroup, PartnerProfile } from './partners/partner.entities';
import { Consultation, ParentReview, Salon } from './community/community.entities';
import { importDemoContent } from './seed-content';
import { ShowcaseProgram } from './showcase/showcase.module';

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


  console.log('🌱 Seeding subjects & packages...');
  const subjectsRepo = app.get<Repository<Subject>>(getRepositoryToken(Subject));
  const packagesRepo = app.get<Repository<LearningPackage>>(getRepositoryToken(LearningPackage));
  const packagesService = app.get(PackagesService);

  const subjectDefs = [
    { name: 'العربية', icon: 'book', color: 'pink', description: 'القراءة والكتابة والتعبير والقواعد' },
    { name: 'الرياضيات', icon: 'numbers', color: 'blue', description: 'الأعداد والحساب والهندسة وحل المسائل' },
    { name: 'الإيقاظ العلمي', icon: 'bulb', color: 'green', description: 'اكتشاف الطبيعة والجسم والتجارب البسيطة' },
    { name: 'الفرنسية', icon: 'play', color: 'purple', description: 'Lecture, écriture et vocabulaire' },
    { name: 'الإنجليزية', icon: 'rocket', color: 'sky', description: 'Vocabulary, songs and first sentences' },
    { name: 'التربية الإسلامية', icon: 'heart', color: 'amber', description: 'القيم والأخلاق والآداب' },
  ];
  const subj: Record<string, Subject> = {};
  let sOrder = 0;
  for (const d of subjectDefs) {
    let s = await subjectsRepo.findOne({ where: { name: d.name } });
    if (!s) s = await subjectsRepo.save(subjectsRepo.create({ ...d, order: sOrder }));
    subj[d.name] = s;
    sOrder++;
  }

  // Subject courses for primary school (created once).
  const subjectCourses = [
    {
      slug: 'math-grade1-numbers', subject: 'الرياضيات', title: 'الرياضيات - السنة الأولى: الأعداد والجمع',
      description: 'ما هي الأعداد؟ كيف نجمع؟ دورة ممتعة للسنة الأولى ابتدائي لتعلّم الأعداد من 1 إلى 20 والجمع والطرح البسيط عبر أمثلة من الحياة اليومية وأنشطة تفاعلية وألعاب حسابية مناسبة للأطفال من 6 إلى 7 سنوات.',
      ageMin: 6, ageMax: 7, keywords: ['رياضيات', 'الأعداد', 'الجمع', 'السنة الأولى ابتدائي'],
      lessons: [
        { section: 'الوحدة الأولى: الأعداد', title: 'الأعداد من 1 إلى 10', content: 'نتعرف على الأعداد من 1 إلى 10: كيف نكتبها وكيف نعدّ الأشياء من حولنا. نعدّ التفاح والأقلام والنجوم.', videoUrl: BUNNY, durationMin: 10, points: 15 },
        { section: 'الوحدة الأولى: الأعداد', title: 'الأعداد من 11 إلى 20', content: 'نكمل العدّ حتى 20 ونقارن بين الأعداد: أيهما أكبر؟ أيهما أصغر؟', videoUrl: FLOWER, durationMin: 12, points: 15 },
        { section: 'الوحدة الثانية: الجمع والطرح', title: 'الجمع البسيط', content: 'ما هو الجمع؟ عندما نضيف أشياء إلى أشياء. 2 + 3 = 5. نتدرّب بأمثلة ممتعة من الحياة اليومية.', durationMin: 12, points: 20 },
      ],
    },
    {
      slug: 'science-grade2-living', subject: 'الإيقاظ العلمي', title: 'الإيقاظ العلمي - السنة الثانية: النبات والحيوان',
      description: 'ماذا يحتاج النبات لينمو؟ كيف يعيش الحيوان؟ دورة الإيقاظ العلمي للسنة الثانية ابتدائي تكتشف فيها الطفلة والطفل عالم النبات والحيوان عبر تجارب بسيطة وصور وفيديوهات وأسئلة ممتعة.',
      ageMin: 7, ageMax: 8, keywords: ['إيقاظ علمي', 'النبات', 'الحيوان', 'السنة الثانية ابتدائي'],
      lessons: [
        { section: 'الوحدة الأولى: النبات', title: 'ماذا يحتاج النبات لينمو؟', content: 'النبات يحتاج إلى الماء وضوء الشمس والتربة. نجرّب زراعة بذرة ونراقبها كل يوم.', videoUrl: FLOWER, durationMin: 10, points: 15 },
        { section: 'الوحدة الثانية: الحيوان', title: 'الحيوانات من حولنا', content: 'نتعرف على الحيوانات الأليفة والبرية: أين تعيش؟ ماذا تأكل؟ كيف تتحرك؟', videoUrl: BUNNY, durationMin: 12, points: 15 },
        { section: 'الوحدة الثانية: الحيوان', title: 'غذاء الحيوانات', content: 'بعض الحيوانات تأكل النبات وبعضها يأكل اللحم. نصنّف الحيوانات حسب غذائها.', durationMin: 12, points: 20 },
      ],
    },
    {
      slug: 'french-grade1-sounds', subject: 'الفرنسية', title: 'Le français - 1ère année : les sons et les lettres',
      description: 'Comment lire les premières lettres ? Un cours de français pour la première année primaire : les voyelles, les premiers sons et les mots simples, avec des vidéos, des activités et des jeux adaptés aux enfants de 6 à 7 ans.',
      ageMin: 6, ageMax: 7, keywords: ['français', 'les sons', 'lecture', '1ère année'],
      lessons: [
        { section: 'Unité 1 : les voyelles', title: 'Les voyelles a, e, i, o, u', content: 'Nous découvrons les voyelles et leurs sons avec des mots simples : ami, île, olive.', videoUrl: BUNNY, durationMin: 10, points: 15 },
        { section: 'Unité 2 : les premiers mots', title: 'Lire mes premiers mots', content: 'Nous assemblons les lettres pour lire : papa, maman, la lune.', videoUrl: FLOWER, durationMin: 12, points: 20 },
      ],
    },
  ];
  for (const d of subjectCourses) {
    let course = await courses.findOne({ where: { slug: d.slug } });
    if (!course) {
      course = await courses.save(courses.create({
        title: d.title, slug: d.slug, description: d.description, program: Program.INTELLIGENCE,
        ageMin: d.ageMin, ageMax: d.ageMax, keywords: d.keywords, metaTitle: d.title.slice(0, 60),
        metaDescription: d.description.slice(0, 158), published: true, teacherId: teacher.id,
        level: 'المستوى الأول', subjectId: subj[d.subject].id,
      }));
      let order = 0;
      for (const l of d.lessons) {
        const saved = await lessons.save(lessons.create({ ...l, courseId: course.id, order: order++ } as Partial<Lesson>));
        await gamesService.generateForLesson(saved.id, 'QUIZ', 4).catch(() => null);
      }
      course = await courses.findOne({ where: { id: course.id }, relations: ['lessons'] });
      await coursesService.rescoreSeo(course);
    }
  }
  // the existing reading course belongs to العربية
  const reading = await courses.findOne({ where: { slug: 'reading-challenge-beginner' } });
  if (reading && !reading.subjectId) await courses.update(reading.id, { subjectId: subj['العربية'].id });

  const packDefs = [
    { title: 'باقة العربية - السنة الأولى', subject: 'العربية', grade: 'السنة الأولى ابتدائي', slugs: ['reading-challenge-beginner'],
      description: 'تعلّم الحروف والأصوات وقراءة الكلمات القصيرة وفهم القصة، مع أوراق عمل واختبارات.' },
    { title: 'باقة الرياضيات - السنة الأولى', subject: 'الرياضيات', grade: 'السنة الأولى ابتدائي', slugs: ['math-grade1-numbers'],
      description: 'الأعداد من 1 إلى 20 والجمع والطرح البسيط بأنشطة وألعاب حسابية.' },
    { title: 'باقة الإيقاظ العلمي - السنة الثانية', subject: 'الإيقاظ العلمي', grade: 'السنة الثانية ابتدائي', slugs: ['science-grade2-living'],
      description: 'اكتشاف عالم النبات والحيوان بالتجارب والصور والفيديوهات.' },
    { title: 'باقة الفرنسية - السنة الأولى', subject: 'الفرنسية', grade: 'السنة الأولى ابتدائي', slugs: ['french-grade1-sounds'],
      description: 'Les voyelles, les premiers sons et la lecture des premiers mots.' },
  ];
  const packByTitle: Record<string, LearningPackage> = {};
  for (const d of packDefs) {
    let pk = await packagesRepo.findOne({ where: { title: d.title } });
    if (!pk) {
      const list = await courses.find({ where: d.slugs.map((slug) => ({ slug })) });
      pk = await packagesRepo.save(packagesRepo.create({
        title: d.title, description: d.description, grade: d.grade, subjectId: subj[d.subject].id,
        published: true, courses: list,
      }));
    }
    packByTitle[d.title] = pk;
  }
  // سامي already learns Arabic -> approved; his parent asked for maths -> pending (admin decides).
  const sami = await users.findOne({ where: { email: 'student@tahaddi.kids' } });
  if (sami) {
    const mine = await packagesService.forStudent(sami.id);
    if (!mine.length) {
      await packagesService.grant(sami.id, packByTitle['باقة العربية - السنة الأولى'].id, admin.id);
      await packagesService.request(sami.id, packByTitle['باقة الرياضيات - السنة الأولى'].id,
        { id: parent.id, role: Role.PARENT }, 'أرجو تفعيل باقة الرياضيات لسامي');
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

  // ---------------------------------------------------------------- tracks
  console.log('🌱 Tracks: curriculum courses + foundation numbers course...');
  // the school-subject courses belong to «التعليمية»; the reading challenge stays a foundation program even inside a package
  await courses.query(`UPDATE courses SET program = 'CURRICULUM' WHERE slug IN ('math-grade1-numbers', 'science-grade2-living', 'french-grade1-sounds')`);
  await courses.query(`UPDATE courses SET program = 'READING' WHERE slug = 'reading-challenge-beginner'`);
  await users.update({ id: parent.id }, { region: 'تونس', phone: '20111222' });
  await users.update({ id: student.id }, { region: 'تونس' });
  if (!(await courses.findOne({ where: { slug: 'foundation-numbers-1-20' } }))) {
    const c = await courses.save(courses.create({
      title: 'تأسيس الحساب: الأعداد من 1 إلى 20', slug: 'foundation-numbers-1-20', program: Program.NUMBERS,
      description: 'برنامج تأسيسي ممتع يتعرّف فيه الطفل على الأعداد من 1 إلى 20: العدّ، الكتابة، المقارنة، والجمع البسيط بالألعاب والصور.',
      ageMin: 4, ageMax: 7, level: 'التأسيس', published: true, teacherId: teacher.id, keywords: ['تأسيس', 'الحساب', 'الأعداد'],
      metaTitle: 'تأسيس الحساب للأطفال: الأعداد من 1 إلى 20', metaDescription: 'تعلم الأعداد والعدّ والجمع البسيط للأطفال من 4 إلى 7 سنوات بطريقة ممتعة.',
    }));
    const defs = [
      { title: 'نعدّ من 1 إلى 10', content: 'نعدّ الأشياء من حولنا: التفاح، الأصابع، الألعاب. كل شيء نعدّه مرة واحدة فقط ونشير إليه بإصبعنا.', section: 'الوحدة الأولى: العدّ', videoUrl: BUNNY },
      { title: 'نكتب الأعداد', content: 'نتعلم كتابة الأعداد 1، 2، 3… خطوة بخطوة، ونربط كل عدد بكمية من الصور.', section: 'الوحدة الأولى: العدّ' },
      { title: 'أكبر أم أصغر؟', content: 'نقارن بين عددين: أي مجموعة فيها أشياء أكثر؟ العدد الأكبر يعني كمية أكثر.', section: 'الوحدة الثانية: المقارنة والجمع' },
      { title: 'الجمع بالأصابع', content: 'نجمع عددين صغيرين بالأصابع: 2 + 3 = 5. نعدّ الأولى ثم نكمل العدّ مع الثانية.', section: 'الوحدة الثانية: المقارنة والجمع', videoUrl: FLOWER },
    ];
    let order = 0;
    for (const d of defs) {
      const l = await lessons.save(lessons.create({ ...d, courseId: c.id, order: order++, durationMin: 10, points: 15 } as Partial<Lesson>));
      await gamesService.generateForLesson(l.id, order % 2 ? 'QUIZ' : 'ORDER', 4).catch(() => null);
    }
    await coursesService.rescoreSeo(await courses.findOne({ where: { id: c.id }, relations: ['lessons'] }));
    console.log('   + foundation numbers course');
  }

  // ---------------------------------------------------------------- partner
  console.log('🌱 Partner demo: profile, group, students, group course...');
  const profiles = app.get<Repository<PartnerProfile>>(getRepositoryToken(PartnerProfile));
  const groupsRepo = app.get<Repository<PartnerGroup>>(getRepositoryToken(PartnerGroup));
  const membersRepo = app.get<Repository<GroupMember>>(getRepositoryToken(GroupMember));
  const partner = await upsertUser({
    email: 'partner@tahaddi.kids', password: await hash('partner123'), fullName: 'الأستاذ كريم', role: Role.PARTNER,
    region: 'صفاقس', phone: '22333444',
  });
  if (!(await profiles.findOne({ where: { userId: partner.id } }))) {
    await profiles.save(profiles.create({
      userId: partner.id, organization: 'روضة النجاح', kind: 'KINDERGARTEN', region: 'صفاقس', city: 'صفاقس المدينة',
      bio: 'روضة تهتم بتأسيس الأطفال في القراءة والحساب منذ 2015.', status: 'APPROVED', discountPercent: 15, approvedAt: new Date(),
    }));
  }
  let group = await groupsRepo.findOne({ where: { joinCode: 'GRP-1001' }, relations: ['courses'] });
  if (!group) {
    group = await groupsRepo.save(groupsRepo.create({
      partnerId: partner.id, name: 'قسم التحضيري (أ)', description: 'أطفال التحضيري — حصص القراءة والحساب', grade: 'التحضيري', emoji: '🌟', joinCode: 'GRP-1001',
    }));
  }
  let pCourse = await courses.findOne({ where: { slug: 'partner-najah-letters' } });
  if (!pCourse) {
    pCourse = await courses.save(courses.create({
      title: 'أنشطة الحروف لقسم التحضيري', slug: 'partner-najah-letters', program: Program.READING, visibility: 'GROUPS',
      description: 'دورة خاصة بأطفال روضة النجاح: نتعلم الحروف بالأناشيد والأنشطة اليدوية.', ageMin: 4, ageMax: 6,
      level: 'التحضيري', published: true, teacherId: partner.id, keywords: ['الحروف', 'روضة'],
    }));
    const pl = [
      { title: 'نشيد الحروف', content: 'نغني نشيد الحروف معاً ونصفق مع كل حرف: أ ب ت ث…', videoUrl: BUNNY },
      { title: 'حرف الألف', content: 'الألف أول حرف. كلمات تبدأ بالألف: أرنب، أسد، أم. نرسم الألف بالأصابع في الهواء.' },
    ];
    let o = 0;
    for (const d of pl) await lessons.save(lessons.create({ ...d, courseId: pCourse.id, order: o++, durationMin: 10, points: 10 } as Partial<Lesson>));
  }
  if (!group.courses?.some((c) => c.id === pCourse.id)) {
    group.courses = [...(group.courses || []), pCourse];
    await groupsRepo.save(group);
  }
  for (const k of [{ username: 'amine', fullName: 'أمين', age: 5 }, { username: 'salma', fullName: 'سلمى', age: 5 }]) {
    const kid = await upsertUser({
      email: `${k.username}@tahaddi.kids`, username: k.username, password: await hash('kid123'), fullName: k.fullName,
      role: Role.STUDENT, age: k.age, region: 'صفاقس', linkCode: `TAH-${k.username === 'amine' ? 2001 : 2002}`,
    });
    if (!(await membersRepo.findOne({ where: { groupId: group.id, studentId: kid.id } }))) await membersRepo.save(membersRepo.create({ groupId: group.id, studentId: kid.id }));
    if (!(await enrollments.findOne({ where: { studentId: kid.id, courseId: pCourse.id } }))) await enrollments.save(enrollments.create({ studentId: kid.id, courseId: pCourse.id }));
  }

  // ---------------------------------------------------------------- community (demo data)
  console.log('🌱 Community demo: reviews, salons, consultations...');
  const reviewsRepo = app.get<Repository<ParentReview>>(getRepositoryToken(ParentReview));
  if ((await reviewsRepo.count()) === 0) {
    const R = (parentName: string, region: string, rating: number, text: string, track: string, childAge: number, status: any = 'APPROVED') =>
      reviewsRepo.create({ parentName, region, rating, text, track, childAge, status, userId: parent.id });
    await reviewsRepo.save([
      R('أم محمد', 'تونس', 5, 'ابني أصبح يطلب بنفسه أن يدخل المنصة كل مساء، والألعاب الذكية جعلته يحب الحساب.', 'FOUNDATION', 7),
      R('أب ياسين', 'صفاقس', 5, 'برنامج المهارات العقلية رائع، لاحظت تحسناً في تركيز ابني خلال شهر واحد فقط.', 'DEVELOPMENT', 9),
      R('أم سلمى', 'سوسة', 4, 'المحتوى الدراسي منظّم حسب السنة وسهل المتابعة، والتقارير تساعدني كثيراً.', 'EDUCATION', 8),
      R('أم آدم', 'نابل', 5, 'كتب تحدي القراءة جميلة جداً وطفلي يقرأ قصة كل ليلة قبل النوم.', 'FOUNDATION', 6),
      R('أب ريان', 'بنزرت', 4, 'تجربة ممتازة، أتمنى إضافة دروس أكثر في الإيقاظ العلمي.', 'EDUCATION', 10, 'PENDING'),
    ]);
  }
  const salonsRepo = app.get<Repository<Salon>>(getRepositoryToken(Salon));
  if ((await salonsRepo.count()) === 0) {
    const day = (n: number) => new Date(Date.now() + n * 86400000);
    await salonsRepo.save([
      salonsRepo.create({ title: 'صالون تحدي للقراءة', kind: 'SALON', region: 'صفاقس', city: 'صفاقس', venue: 'دار الثقافة صفاقس', startDate: day(12), endDate: day(14),
        description: 'ثلاثة أيام من ورشات القراءة والقصص التفاعلية مع دمدوم، وتخفيضات على كتب تحدي القراءة.', image: '/assets/heroes/store-l.jpg', capacity: 300 }),
      salonsRepo.create({ title: 'ورشة المهارات العقلية للأطفال', kind: 'WORKSHOP', region: 'تونس', city: 'تونس العاصمة', venue: 'المكتبة الجهوية', startDate: day(20),
        description: 'ورشة تطبيقية من برنامج التطوير: ألغاز وألعاب ذاكرة وتحديات تفكير للأطفال من 6 إلى 12 سنة.', image: '/assets/heroes/brain.jpg', capacity: 40 }),
      salonsRepo.create({ title: 'معرض كتاب الطفل', kind: 'FAIR', region: 'سوسة', city: 'سوسة', venue: 'قصر المعارض', startDate: day(35), endDate: day(40),
        description: 'جناح تحدي في معرض كتاب الطفل: الكتب والمعلقات والبطاقات التعليمية، وأنشطة للأطفال طوال اليوم.', image: '/assets/heroes/about-l.jpg', capacity: 0 }),
    ]);
  }
  const consultsRepo = app.get<Repository<Consultation>>(getRepositoryToken(Consultation));
  if ((await consultsRepo.count()) === 0) {
    const C = (parentName: string, region: string, childAge: number, category: any, message: string, status: any, urgency: string) =>
      consultsRepo.create({ parentName, phone: '20000000', region, childAge, grade: '', category, message, status,
        ai: { tips: [], summary: message.slice(0, 80), urgency, suggestedCategory: category, ai: false } });
    const saved = await consultsRepo.save([
      C('ولي أمر (مثال)', 'تونس', 7, 'ATTENTION', 'ابني يتشتت بسرعة أثناء المراجعة ولا يكمل التمارين.', 'SCHEDULED', 'MEDIUM'),
      C('ولية أمر (مثال)', 'صفاقس', 6, 'READING', 'ابنتي تخلط بين بعض الحروف المتشابهة مثل ب و ت.', 'NEW', 'LOW'),
      C('ولي أمر (مثال)', 'سوسة', 9, 'ORIENTATION', 'نريد نصيحة حول تنظيم وقت المراجعة في السنة الثالثة.', 'DONE', 'LOW'),
    ]);
    for (const c of saved) await consultsRepo.update(c.id, { number: `CS-${1000 + c.seq}` });
  }

  // ---------------------------------------------------------------- «برامجنا» cards (home carousel), editable by the admin
  const showcase = app.get<Repository<ShowcaseProgram>>(getRepositoryToken(ShowcaseProgram));
  if ((await showcase.count()) === 0) {
    console.log('🌱 Program cards of the home page...');
    const cards: Partial<ShowcaseProgram>[] = [
      { slug: 'brain', title: 'تحدي الدماغ', image: '/assets/prog-brain.jpg', color: 'blue', courseProgram: Program.BRAIN, link: '/programs/brain', ages: '6 - 12 سنة',
        description: 'أنشطة وتمارين لتطوير التركيز والذاكرة والتفكير الإبداعي وبناء الثقة بالنفس.',
        points: ['تقوية الذاكرة', 'تنمية التفكير الإبداعي', 'حل المشكلات', 'بناء الثقة بالنفس'] },
      { slug: 'reading', title: 'تحدي القراءة', image: '/assets/prog-reading.jpg', color: 'pink', courseProgram: Program.READING, link: '/programs/reading', ages: '4 - 9 سنوات',
        description: 'رحلة شيقة لإتقان مهارات القراءة والكتابة والفهم بطريقة ممتعة وتفاعلية.',
        points: ['تعزيز حب القراءة', 'تنمية الفهم والاستيعاب', 'تطوير مهارات الكتابة', 'قصص وأنشطة تفاعلية'] },
      { slug: 'intelligence', title: 'تنمية الذكاء والتركيز', image: '/assets/prog-intelligence.jpg', color: 'amber', courseProgram: Program.INTELLIGENCE, link: '/programs/intelligence', ages: '4 - 12 سنة',
        description: 'أنشطة وتمارين ممتعة لتنمية الذكاء والتركيز ومجموعة من القدرات والمهارات الأساسية بطريقة تفاعلية.',
        points: ['تحسين التركيز والانتباه', 'تقوية الذاكرة العاملة', 'تنمية مهارات حل المشكلات', 'تعزيز التفكير المنطقي والإبداعي'] },
      { slug: 'numbers', title: 'تأسيس الحساب', image: '/assets/heroes/journey-l.jpg', color: 'emerald', courseProgram: Program.NUMBERS, link: '', ages: '4 - 7 سنوات',
        description: 'العدّ والأعداد والمقارنة والجمع والطرح البسيط باللعب والصور، خطوة بخطوة.',
        points: ['العدّ وقراءة الأعداد', 'المقارنة والترتيب', 'الجمع والطرح البسيط', 'الأشكال والقياس'],
        details: 'يبني برنامج «تأسيس الحساب» علاقة طفلك بالأعداد على الفهم لا على الحفظ: يعدّ ويقارن ويرتّب ثم يجمع ويطرح بالصور والألعاب. كل درس قصير، فيه فيديو ونشاط ولعبة ذكية، ويتابع الولي التقدّم في تقرير واضح.' },
      { slug: 'curriculum', title: 'المنظومة الدراسية', image: '/assets/heroes/teachers.jpg', color: 'violet', courseProgram: Program.CURRICULUM, link: '/programs/education', ages: 'السنة 1 - 6',
        description: 'دروس المواد حسب البرنامج الرسمي للابتدائي (العربية، الرياضيات، الإيقاظ العلمي، الفرنسية) في باقات لكل سنة.',
        points: ['دروس حسب البرنامج الرسمي', 'تمارين وأنشطة لكل درس', 'باقات لكل سنة دراسية', 'متابعة النتائج مع الولي'] },
    ];
    await showcase.save(cards.map((c, i) => showcase.create({ ...c, label: 'برنامج', order: i + 1, published: true })));
  }

  // AI-made courses, packs and level tests (seed/content.json)
  await importDemoContent(app);

  console.log('\n✅ Seed complete!');
  console.log('----------------------------------------');
  console.log('Admin   : admin@tahaddi.kids   / admin123');
  console.log('Teacher : teacher@tahaddi.kids / teacher123');
  console.log('Parent  : parent@tahaddi.kids  / parent123   (linked to سامي)');
  console.log('Student : student@tahaddi.kids / student123  (code TAH-1001)');
  console.log('Partner : partner@tahaddi.kids / partner123  (روضة النجاح, group code GRP-1001, kids amine / salma : kid123)');
  console.log('----------------------------------------\n');

  await app.close();
  process.exit(0);
}

run().catch((e) => {
  console.error('Seed failed:', e);
  process.exit(1);
});
