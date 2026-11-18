import { BadRequestException, Body, Controller, Get, HttpException, Injectable, Module, Post, Req } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { Course } from '../courses/course.entity';
import { GeminiService } from '../ai/gemini.service';
import { PROGRAM_LABELS, Program, TRACK_LABELS, Track, programsOf } from '../common/roles.enum';
import { rateLimited } from '../common/regions';

class ActivityDto {
  @IsIn(['BRAIN', 'INTELLIGENCE'])
  skill: 'BRAIN' | 'INTELLIGENCE';

  @IsInt() @Min(3) @Max(14)
  age: number;

  @IsOptional() @IsString() @MaxLength(60)
  topic?: string;
}

class WorksheetDto {
  @IsIn(['LETTERS', 'NUMBERS'])
  kind: 'LETTERS' | 'NUMBERS';

  @IsInt() @Min(3) @Max(10)
  age: number;

  @IsOptional() @IsString() @MaxLength(40)
  focus?: string; // a letter («ب») or a range («1 إلى 10»)
}

class TutorDto {
  @IsString() @MinLength(2) @MaxLength(40)
  grade: string;

  @IsString() @MinLength(2) @MaxLength(40)
  subject: string;

  @IsString() @MinLength(3, { message: 'اكتب سؤالك أو الدرس' }) @MaxLength(300)
  question: string;
}

const SAFE = 'المحتوى بالعربية الفصحى المبسطة، آمن ولطيف وإيجابي ومناسب تماماً للأطفال، دون أي محتوى مخيف أو غير لائق.';

@Injectable()
class ProgramsService {
  constructor(@InjectRepository(Course) private courses: Repository<Course>, private gemini: GeminiService) {}

  async tracks() {
    const rows = await this.courses.createQueryBuilder('c').select('c.program', 'program').addSelect('COUNT(*)', 'n')
      .where('c.published = true AND c.visibility = :v', { v: 'PUBLIC' }).groupBy('c.program').getRawMany();
    const n = (p: Program) => Number(rows.find((r) => r.program === p)?.n || 0);
    return (Object.values(Track) as Track[]).map((t) => ({
      key: t, label: TRACK_LABELS[t],
      programs: programsOf(t).map((p) => ({ key: p, label: PROGRAM_LABELS[p], courses: n(p) })),
    }));
  }

  private async ask<T>(prompt: string, fallback: T, ok: (x: any) => boolean): Promise<T & { ai: boolean }> {
    if (this.gemini.enabled) {
      try {
        const out = await this.gemini.generateJSON(prompt);
        if (ok(out)) return { ...out, ai: true };
      } catch {
        // fall back below
      }
    }
    return { ...fallback, ai: false };
  }

  activity(dto: ActivityDto) {
    const skill = dto.skill === 'BRAIN' ? 'المهارات العقلية (الذاكرة، المنطق، حل المشكلات، التفكير الإبداعي)' : 'المهارات الذكية (التركيز، الانتباه، الملاحظة، سرعة البديهة)';
    return this.ask(`أنت خبير في تنمية مهارات الأطفال في أكاديمية تحدي (برنامج «التطوير»).
صمّم نشاطاً منزلياً ممتعاً لطفل عمره ${dto.age} سنوات ينمّي ${skill}${dto.topic ? ` حول موضوع «${dto.topic}»` : ''}.
النشاط يُنجز في 10 إلى 20 دقيقة بأدوات بسيطة موجودة في البيت. ${SAFE}
أعِد JSON فقط: {"title":"..","goal":"الهدف في جملة","duration":"15 دقيقة","materials":[".."],"steps":["الخطوة 1",".."],"challenge":{"question":"تحدٍّ ذكي في النهاية","answer":".."},"tip":"نصيحة للولي"}`,
    {
      title: dto.skill === 'BRAIN' ? 'لعبة «ماذا تغيّر؟»' : 'تحدي «العين الصقرية»',
      goal: dto.skill === 'BRAIN' ? 'تقوية الذاكرة البصرية والانتباه للتفاصيل.' : 'تنمية التركيز وسرعة الملاحظة.',
      duration: '15 دقيقة',
      materials: dto.skill === 'BRAIN' ? ['6 أغراض صغيرة من البيت', 'منديل أو قطعة قماش'] : ['صفحة من مجلة أو كتاب مصوّر', 'قلم ملوّن', 'مؤقت'],
      steps: dto.skill === 'BRAIN'
        ? ['ضع 6 أغراض على الطاولة واترك الطفل يتأملها 30 ثانية.', 'غطِّ الأغراض بالمنديل واطلب منه أن يغمض عينيه.', 'أزل غرضاً واحداً أو غيّر مكان غرضين.', 'اكشف الأغراض واسأله: ماذا تغيّر؟', 'زد عدد الأغراض تدريجياً كلما نجح.']
        : ['اختر صفحة مليئة بالصور.', 'اطلب من الطفل أن يجد كل الأشياء الحمراء خلال دقيقة واحدة.', 'كرّر مع شكل آخر (دوائر، حيوانات…).', 'سجّل عدد ما وجده في كل مرة ليتحدى نفسه.'],
      challenge: dto.skill === 'BRAIN' ? { question: 'إذا كان أمامك 3 تفاحات وأخذت منها 2، كم تفاحة معك؟', answer: '2 — التفاحتان اللتان أخذتهما!' } : { question: 'كم حرف «ا» في كلمة «ألعاب الأطفال»؟', answer: '4' },
      tip: 'امدح المجهود لا النتيجة فقط، وتوقف والطفل ما زال مستمتعاً.',
    },
    (x) => x && x.title && Array.isArray(x.steps) && x.steps.length >= 2);
  }

  worksheet(dto: WorksheetDto) {
    const what = dto.kind === 'LETTERS' ? `الحروف العربية${dto.focus ? ` مع التركيز على «${dto.focus}»` : ''}` : `الأعداد والحساب${dto.focus ? ` (${dto.focus})` : ' المناسب للعمر'}`;
    return this.ask(`أنت معلم «التأسيس» في أكاديمية تحدي. أنشئ ورقة عمل قابلة للطباعة لطفل عمره ${dto.age} سنوات حول ${what}.
4 تمارين متنوعة (اختيار، إكمال، عدّ، ربط…)، كل تمرين فيه 3 إلى 5 بنود قصيرة مع الإجابة. ${SAFE}
أعِد JSON فقط: {"title":"..","instructions":"تعليمات للطفل","exercises":[{"title":"..","items":[{"prompt":"..","answer":".."}]}],"tip":"نصيحة للولي أو المعلم"}`,
    dto.kind === 'LETTERS' ? {
      title: `ورقة عمل: ${dto.focus || 'حرف الباء'}`, instructions: 'اقرأ مع ولي أمرك، ثم أجب بالقلم.',
      exercises: [
        { title: 'ضع دائرة حول الكلمات التي تبدأ بالحرف', items: [{ prompt: 'بطة', answer: 'نعم' }, { prompt: 'قلم', answer: 'لا' }, { prompt: 'باب', answer: 'نعم' }, { prompt: 'بيت', answer: 'نعم' }] },
        { title: 'أكمل الكلمة بالحرف الناقص', items: [{ prompt: '_ـاب', answer: 'ب' }, { prompt: 'كتا_', answer: 'ب' }, { prompt: '_ـقرة', answer: 'ب' }] },
        { title: 'كم مرة يظهر الحرف؟', items: [{ prompt: 'بابا', answer: '2' }, { prompt: 'بطيخ', answer: '1' }, { prompt: 'حبيب', answer: '2' }] },
        { title: 'صِل الصورة بالكلمة', items: [{ prompt: '🦆', answer: 'بطة' }, { prompt: '🚪', answer: 'باب' }, { prompt: '🏠', answer: 'بيت' }] },
      ], tip: 'اطلب من طفلك أن يقول الصوت بصوت عالٍ قبل أن يكتب.',
    } : {
      title: `ورقة عمل: ${dto.focus || 'الأعداد من 1 إلى 10'}`, instructions: 'عدّ جيداً ثم اكتب الجواب.',
      exercises: [
        { title: 'عدّ واكتب العدد', items: [{ prompt: '🍎🍎🍎', answer: '3' }, { prompt: '⭐⭐⭐⭐⭐', answer: '5' }, { prompt: '🐟🐟', answer: '2' }] },
        { title: 'ما العدد التالي؟', items: [{ prompt: '1، 2، 3، …', answer: '4' }, { prompt: '5، 6، 7، …', answer: '8' }, { prompt: '2، 4، 6، …', answer: '8' }] },
        { title: 'احسب', items: [{ prompt: '2 + 3 =', answer: '5' }, { prompt: '4 + 1 =', answer: '5' }, { prompt: '6 - 2 =', answer: '4' }] },
        { title: 'أيّهما أكبر؟', items: [{ prompt: '7 أم 4', answer: '7' }, { prompt: '3 أم 9', answer: '9' }, { prompt: '5 أم 5', answer: 'متساويان' }] },
      ], tip: 'استعمل أشياء حقيقية (حبات، أقلام) للعدّ قبل الكتابة.',
    },
    (x) => x && x.title && Array.isArray(x.exercises) && x.exercises.length >= 1);
  }

  tutor(dto: TutorDto) {
    return this.ask(`أنت مساعد دراسي لطيف في أكاديمية تحدي (برنامج «التعليمية» — المنظومة الدراسية التونسية للابتدائي).
تلميذ في ${dto.grade}، مادة ${dto.subject}، يسأل: """${dto.question}"""
اشرح الفكرة ببساطة شديدة تناسب مستواه (4 إلى 6 جمل)، ثم مثالاً واحداً من الحياة اليومية، ثم 3 أسئلة تحقق قصيرة مع إجاباتها. ${SAFE}
إن لم يكن السؤال دراسياً أو كان غير مناسب، اشرح بلطف أنك تساعد في الدروس فقط.
أعِد JSON فقط: {"title":"..","explanation":"..","example":"..","check":[{"q":"..","a":".."}],"tip":"نصيحة للمراجعة"}`,
    {
      title: `${dto.subject} — ${dto.grade}`,
      explanation: 'لنقرأ الدرس معاً بهدوء: نبدأ بالفكرة الأساسية، ثم نبحث عن الكلمات المهمة، ثم نحاول أن نشرحها بكلماتنا. الفهم أهم من الحفظ!',
      example: 'جرّب أن تشرح الدرس لأحد أفراد عائلتك كأنك المعلم.',
      check: [{ q: 'ما الفكرة الأساسية في الدرس؟', a: 'اكتبها في جملة واحدة.' }, { q: 'ما الكلمات الجديدة التي تعلمتها؟', a: 'اكتب كلمتين.' }, { q: 'أعطِ مثالاً من حياتك.', a: 'مثال من اختيارك.' }],
      tip: 'راجع 15 دقيقة يومياً أفضل من ساعتين مرة واحدة.',
    },
    (x) => x && x.explanation && Array.isArray(x.check));
  }
}

@Controller('programs')
class ProgramsController {
  constructor(private programs: ProgramsService) {}

  @Get('tracks')
  tracks() {
    return this.programs.tracks();
  }

  private guard(req: any) {
    const ip = (req.headers['x-forwarded-for'] || req.ip || 'anon').toString().split(',')[0];
    if (rateLimited(`programs-ai:${ip}`, 40)) throw new HttpException('لقد استعملت الأدوات الذكية كثيراً هذه الساعة، حاول لاحقاً 🙏', 429);
  }

  @Post('ai/activity')
  activity(@Body() dto: ActivityDto, @Req() req: any) {
    this.guard(req);
    return this.programs.activity(dto);
  }

  @Post('ai/worksheet')
  worksheet(@Body() dto: WorksheetDto, @Req() req: any) {
    this.guard(req);
    return this.programs.worksheet(dto);
  }

  @Post('ai/tutor')
  tutor(@Body() dto: TutorDto, @Req() req: any) {
    this.guard(req);
    if (!dto.question.trim()) throw new BadRequestException('اكتب سؤالك');
    return this.programs.tutor(dto);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Course])],
  providers: [ProgramsService],
  controllers: [ProgramsController],
})
export class ProgramsModule {}

