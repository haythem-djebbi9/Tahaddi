import { BadRequestException, Body, Controller, Injectable, Module, Post, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CoursesModule } from '../courses/courses.module';
import { CoursesService } from '../courses/courses.service';
import { GamesModule } from '../games/games.module';
import { GamesService } from '../games/games.service';
import { PackagesModule } from '../packages/packages.module';
import { PackagesService } from '../packages/packages.service';
import { Subject } from '../packages/subject.entity';
import { GeminiService } from '../ai/gemini.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { PROGRAM_LABELS, Program, Role, TRACK_LABELS, TRACK_OF } from '../common/roles.enum';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { GameType } from '../games/game.entity';

type CourseRequest = { program: Program; topic: string; ageMin?: number; ageMax?: number; lessons?: number; subjectId?: string; grade?: string; publish?: boolean; withGames?: boolean };

const GAME_ROTATION: GameType[] = ['QUIZ', 'MATCH', 'TRUEFALSE', 'ORDER', 'WORD', 'STORY'];

/** AI studio: Gemini writes a whole course (units, lessons, SEO) and a game per lesson; or a full education pack. */
@Injectable()
class StudioService {
  constructor(
    private gemini: GeminiService,
    private courses: CoursesService,
    private games: GamesService,
    private packs: PackagesService,
    @InjectRepository(Subject) private subjects: Repository<Subject>,
  ) {}

  async course(req: CourseRequest, user: AuthUser) {
    if (!Object.values(Program).includes(req.program)) throw new BadRequestException('اختر برنامجاً صحيحاً');
    if (!req.topic?.trim()) throw new BadRequestException('اكتب موضوع الدورة');
    if (!this.gemini.enabled) throw new ServiceUnavailableException('الذكاء الاصطناعي غير مفعّل');
    const n = Math.max(2, Math.min(8, req.lessons || 4));
    const ageMin = Math.max(3, Math.min(14, req.ageMin || 5));
    const ageMax = Math.max(ageMin, Math.min(16, req.ageMax || ageMin + 3));
    const subject = req.subjectId ? await this.subjects.findOne({ where: { id: req.subjectId } }) : null;
    const where = `مسار «${TRACK_LABELS[TRACK_OF[req.program]]}» — برنامج «${PROGRAM_LABELS[req.program]}»${subject ? ` — مادة ${subject.name}` : ''}${req.grade ? ` — ${req.grade} ابتدائي` : ''}`;
    let out: any;
    try {
      out = await this.gemini.generateJSONLong(`أنت مصمم مناهج للأطفال في أكاديمية تحدي (تونس). صمّم دورة كاملة ضمن ${where}.
الموضوع: «${req.topic.trim()}». الفئة العمرية: ${ageMin} إلى ${ageMax} سنوات.
${n} دروس متدرجة مقسّمة على وحدتين أو ثلاث. لكل درس: عنوان جذاب، وشرح واضح من 120 إلى 200 كلمة بالعربية الفصحى المبسطة موجّه للطفل
(فكرة الدرس، أمثلة من الحياة، نشاط صغير في النهاية)، ومدة بالدقائق. ${req.program === Program.CURRICULUM ? 'التزم بالبرنامج الرسمي التونسي لهذه السنة والمادة.' : ''}
أضف أيضاً وصفاً للدورة (جملتان)، وعنوان SEO (30–60 حرفاً) ووصف ميتا (120–160 حرفاً) و5 كلمات مفتاحية.
أعِد JSON فقط: {"title":"..","description":"..","metaTitle":"..","metaDescription":"..","keywords":[".."],"level":"..","lessons":[{"section":"الوحدة الأولى: ..","title":"..","content":"..","durationMin":10}]}`, 90000, 0.7);
    } catch {
      throw new ServiceUnavailableException('تعذّر توليد الدورة الآن (الذكاء الاصطناعي بطيء أو غير متاح). حاول مرة أخرى.');
    }
    const lessons = (out?.lessons || []).filter((l: any) => l?.title && l?.content).slice(0, n);
    if (!out?.title || lessons.length < 2) throw new ServiceUnavailableException('جاءت الدورة ناقصة من الذكاء الاصطناعي، حاول مرة أخرى.');

    const course = await this.courses.create({
      title: String(out.title).slice(0, 150), description: String(out.description || ''), program: req.program, ageMin, ageMax,
      level: String(out.level || 'المستوى الأول').slice(0, 60), published: req.publish !== false, subjectId: subject?.id,
      metaTitle: String(out.metaTitle || out.title).slice(0, 70), metaDescription: String(out.metaDescription || out.description || '').slice(0, 170),
      keywords: (out.keywords || []).map(String).slice(0, 8),
    } as any, user.id, user.role as Role);
    const made = [];
    for (const [i, l] of lessons.entries()) {
      const saved = await this.courses.addLesson(course.id, {
        title: String(l.title).slice(0, 150), content: String(l.content), section: String(l.section || '').slice(0, 100),
        durationMin: Math.max(5, Math.min(45, Number(l.durationMin) || 10)), points: 15, order: i,
      } as any, { id: user.id, role: user.role as Role });
      let game = null;
      if (req.withGames !== false) game = await this.games.generateForLesson(saved.id, GAME_ROTATION[i % GAME_ROTATION.length], 4).catch(() => null);
      made.push({ id: saved.id, title: saved.title, game: game ? game.type : null });
    }
    const full = await this.courses.findOne(course.id);
    await this.courses.rescoreSeo(full);
    return { course: { id: course.id, title: course.title, program: course.program, visibility: course.visibility }, lessons: made };
  }

  /** «التعليمية»: a subject + grade pack = an AI course following the curriculum + the pack that contains it. */
  async pack(req: { subjectId: string; grade: string; topic?: string; lessons?: number }, user: AuthUser) {
    const subject = await this.subjects.findOne({ where: { id: req.subjectId } });
    if (!subject) throw new BadRequestException('اختر مادة');
    if (!req.grade?.trim()) throw new BadRequestException('اختر السنة');
    const gradeNo = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'].findIndex((g) => req.grade.includes(g));
    const age = gradeNo >= 0 ? gradeNo + 6 : 8;
    const res = await this.course({
      program: Program.CURRICULUM, topic: req.topic?.trim() || `${subject.name} — ${req.grade}: أهم دروس الثلاثي الأول`, ageMin: age, ageMax: age + 1,
      lessons: req.lessons || 5, subjectId: subject.id, grade: req.grade, publish: true,
    }, user);
    const pack = await this.packs.create({
      title: `باقة ${subject.name} - ${req.grade.replace(' ابتدائي', '')}`, description: `دروس ${subject.name} لتلاميذ ${req.grade} مع اختبارات وألعاب ذكية.`,
      subjectId: subject.id, grade: req.grade, published: true, courseIds: [res.course.id],
    });
    return { ...res, pack };
  }
}

@Controller('studio')
class StudioController {
  constructor(private studio: StudioService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER, Role.PARTNER)
  @Post('course')
  course(@Body() body: CourseRequest, @CurrentUser() user: AuthUser) {
    return this.studio.course(body, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('pack')
  pack(@Body() body: { subjectId: string; grade: string; topic?: string; lessons?: number }, @CurrentUser() user: AuthUser) {
    return this.studio.pack(body, user);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Subject]), CoursesModule, GamesModule, PackagesModule],
  providers: [StudioService],
  controllers: [StudioController],
})
export class StudioModule {}
