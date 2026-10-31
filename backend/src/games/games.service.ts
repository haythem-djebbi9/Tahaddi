import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Game, GameType } from './game.entity';
import { GameAttempt } from './game-attempt.entity';
import { Lesson } from '../courses/lesson.entity';
import { Course } from '../courses/course.entity';
import { GeminiService } from '../ai/gemini.service';
import { UsersService } from '../users/users.service';

// ---- Curated educational content (original, age-appropriate) ----
const Q = (q: string, options: string[], answerIndex: number, explain: string) => ({ q, options, answerIndex, explain });

const THEME_BANK: Record<string, { questions: any[]; pairs?: any[]; cards?: string[] }> = {
  letters: {
    questions: [
      Q('ما هو أول حرف في الأبجدية العربية؟', ['أ', 'ب', 'ت', 'ث'], 0, 'الألف (أ) هو أول حرف.'),
      Q('بأي حرف تبدأ كلمة "قمر"؟', ['ف', 'ق', 'ك', 'ع'], 1, 'كلمة قمر تبدأ بحرف القاف.'),
      Q('كم عدد حروف كلمة "شمس"؟', ['2', '3', '4', '5'], 1, 'شمس = ش + م + س = ثلاثة حروف.'),
      Q('أي كلمة تبدأ بحرف الباء؟', ['تفاحة', 'بطة', 'جمل', 'دب'], 1, 'بطة تبدأ بحرف الباء.'),
      Q('ما الحرف الذي يأتي بعد حرف الجيم؟', ['ح', 'خ', 'د', 'ث'], 0, 'بعد الجيم يأتي حرف الحاء.'),
      Q('أي الكلمات التالية تدل على حيوان؟', ['باب', 'قلم', 'أسد', 'شمس'], 2, 'الأسد حيوان.'),
    ],
    pairs: [{ left: 'أ', right: 'أرنب' }, { left: 'ب', right: 'بطة' }, { left: 'ت', right: 'تفاحة' }, { left: 'ج', right: 'جمل' }, { left: 'د', right: 'دُب' }],
    cards: ['أ', 'ب', 'ت', 'ث', 'ج', 'ح'],
  },
  numbers: {
    questions: [
      Q('كم يساوي 2 + 3؟', ['4', '5', '6', '7'], 1, 'اثنان زائد ثلاثة يساوي خمسة.'),
      Q('ما العدد الذي يأتي بعد 9؟', ['8', '10', '11', '7'], 1, 'بعد تسعة يأتي عشرة.'),
      Q('كم يساوي 10 - 4؟', ['5', '6', '7', '8'], 1, 'عشرة ناقص أربعة يساوي ستة.'),
      Q('أي عدد هو الأكبر؟', ['3', '7', '5', '2'], 1, 'العدد سبعة هو الأكبر.'),
      Q('كم يساوي 2 × 2؟', ['2', '3', '4', '6'], 2, 'اثنان في اثنين يساوي أربعة.'),
      Q('إذا كان لديك 5 تفاحات وأكلت واحدة، كم بقي؟', ['3', '4', '5', '6'], 1, 'خمسة ناقص واحد يساوي أربعة.'),
    ],
    pairs: [{ left: '1', right: 'واحد' }, { left: '2', right: 'اثنان' }, { left: '3', right: 'ثلاثة' }, { left: '4', right: 'أربعة' }, { left: '5', right: 'خمسة' }],
    cards: ['1', '2', '3', '4', '5', '6'],
  },
  animals: {
    questions: [
      Q('أي حيوان يُعرف بأنه "ملك الغابة"؟', ['الفيل', 'الأسد', 'الزرافة', 'الأرنب'], 1, 'الأسد يُلقّب بملك الغابة.'),
      Q('أي حيوان يعيش في الماء؟', ['القطة', 'السمكة', 'الحصان', 'الدجاجة'], 1, 'السمكة تعيش في الماء.'),
      Q('ماذا يأكل الأرنب؟', ['اللحم', 'الجزر', 'السمك', 'الحجر'], 1, 'الأرنب يحب أكل الجزر.'),
      Q('أي حيوان له رقبة طويلة جداً؟', ['الزرافة', 'القط', 'الأرنب', 'الضفدع'], 0, 'الزرافة لها أطول رقبة.'),
      Q('ماذا ينتج النحل؟', ['الحليب', 'العسل', 'البيض', 'الصوف'], 1, 'النحل ينتج العسل.'),
      Q('أي طائر لا يستطيع الطيران؟', ['العصفور', 'النسر', 'البطريق', 'الحمامة'], 2, 'البطريق طائر لا يطير لكنه يسبح.'),
    ],
    pairs: [{ left: '🦁', right: 'أسد' }, { left: '🐟', right: 'سمكة' }, { left: '🐰', right: 'أرنب' }, { left: '🐘', right: 'فيل' }, { left: '🐝', right: 'نحلة' }],
    cards: ['🦁', '🐟', '🐰', '🐘', '🐝', '🦒'],
  },
  colors: {
    questions: [
      Q('ما لون السماء في النهار الصافي؟', ['أحمر', 'أزرق', 'أخضر', 'أسود'], 1, 'السماء زرقاء في النهار.'),
      Q('ما لون العشب؟', ['أزرق', 'أخضر', 'أصفر', 'بنفسجي'], 1, 'العشب أخضر.'),
      Q('كم ضلعاً للمثلث؟', ['2', '3', '4', '5'], 1, 'المثلث له ثلاثة أضلاع.'),
      Q('ما لون الشمس المعتاد في الرسم؟', ['أصفر', 'أزرق', 'بني', 'أسود'], 0, 'نرسم الشمس باللون الأصفر.'),
      Q('أي شكل ليس له زوايا؟', ['المربع', 'المثلث', 'الدائرة', 'المستطيل'], 2, 'الدائرة ليس لها زوايا.'),
      Q('عند خلط الأزرق والأصفر نحصل على؟', ['البرتقالي', 'الأخضر', 'الوردي', 'البني'], 1, 'الأزرق + الأصفر = الأخضر.'),
    ],
    cards: ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠'],
  },
  science: {
    questions: [
      Q('ماذا نحتاج لنتنفس؟', ['الماء', 'الهواء', 'الرمل', 'الورق'], 1, 'نتنفس الهواء (الأكسجين).'),
      Q('ماذا يحتاج النبات لينمو؟', ['الظلام فقط', 'الماء والشمس', 'الحجارة', 'البلاستيك'], 1, 'النبات يحتاج ماءً وضوء الشمس.'),
      Q('أين نجد الماء المالح؟', ['النهر', 'البحر', 'المطر', 'البئر'], 1, 'ماء البحر مالح.'),
      Q('متى نرى الشمس؟', ['في الليل', 'في النهار', 'لا نراها أبداً', 'عند النوم'], 1, 'نرى الشمس في النهار.'),
      Q('ما حالة الماء عندما يتجمد؟', ['بخار', 'ثلج', 'سائل', 'هواء'], 1, 'الماء المتجمد يصبح ثلجاً.'),
      Q('أي الحواس نستخدمه للرؤية؟', ['السمع', 'البصر', 'الشم', 'اللمس'], 1, 'نرى بحاسة البصر (العينين).'),
    ],
  },
  body: {
    questions: [
      Q('بأي عضو نرى؟', ['الأذن', 'العين', 'الأنف', 'اليد'], 1, 'نرى بالعين.'),
      Q('بأي عضو نسمع؟', ['العين', 'الأذن', 'الفم', 'القدم'], 1, 'نسمع بالأذن.'),
      Q('كم عدد أصابع اليد الواحدة؟', ['4', '5', '6', '3'], 1, 'لليد الواحدة خمسة أصابع.'),
      Q('ماذا نستخدم للمشي؟', ['اليدين', 'القدمين', 'الأذنين', 'العينين'], 1, 'نمشي على القدمين.'),
      Q('ما العضو الذي يضخ الدم؟', ['المعدة', 'القلب', 'الرئة', 'الكبد'], 1, 'القلب يضخ الدم في الجسم.'),
    ],
  },
  fruits: {
    questions: [
      Q('أي هذه فاكهة؟', ['الجزر', 'التفاح', 'الخيار', 'البصل'], 1, 'التفاح فاكهة.'),
      Q('ما لون الموز الناضج؟', ['أحمر', 'أصفر', 'أزرق', 'أسود'], 1, 'الموز الناضج أصفر.'),
      Q('أي هذه من الخضروات؟', ['الموز', 'الجزر', 'البرتقال', 'العنب'], 1, 'الجزر من الخضروات.'),
      Q('أي فاكهة تحتوي على فيتامين C وبرتقالية اللون؟', ['التفاح', 'البرتقال', 'العنب', 'الموز'], 1, 'البرتقال غني بفيتامين C.'),
      Q('ماذا نأكل لنكون أصحاء؟', ['الحلوى فقط', 'الفواكه والخضار', 'الرقائق فقط', 'المشروبات الغازية'], 1, 'الفواكه والخضار تجعلنا أصحاء.'),
    ],
    pairs: [{ left: '🍎', right: 'تفاح' }, { left: '🍌', right: 'موز' }, { left: '🥕', right: 'جزر' }, { left: '🍊', right: 'برتقال' }, { left: '🍇', right: 'عنب' }],
    cards: ['🍎', '🍌', '🥕', '🍊', '🍇', '🍓'],
  },
  space: {
    questions: [
      Q('ما النجم الذي يضيء نهارنا؟', ['القمر', 'الشمس', 'المريخ', 'الأرض'], 1, 'الشمس نجم يضيء نهارنا.'),
      Q('على أي كوكب نعيش؟', ['المريخ', 'الأرض', 'المشتري', 'الزهرة'], 1, 'نعيش على كوكب الأرض.'),
      Q('ماذا نرى في السماء ليلاً؟', ['الشمس', 'النجوم والقمر', 'قوس قزح', 'المطر'], 1, 'نرى النجوم والقمر ليلاً.'),
      Q('ما اسم مركبة تسافر إلى الفضاء؟', ['السيارة', 'الصاروخ', 'الدراجة', 'القارب'], 1, 'الصاروخ يسافر إلى الفضاء.'),
      Q('أي هذه كوكب؟', ['الشمس', 'القمر', 'المريخ', 'النجمة'], 2, 'المريخ كوكب.'),
    ],
    cards: ['⭐', '🌙', '🚀', '🪐', '☀️', '🌍'],
  },
  values: {
    questions: [
      Q('ماذا نقول عندما يساعدنا أحد؟', ['اذهب', 'شكراً', 'لا', 'توقف'], 1, 'نقول "شكراً" عند المساعدة.'),
      Q('ما التصرف الصحيح مع زميلك؟', ['الضرب', 'المشاركة والتعاون', 'الصراخ', 'الأنانية'], 1, 'المشاركة والتعاون تصرف جميل.'),
      Q('قول الحقيقة يسمى؟', ['الكذب', 'الصدق', 'الخوف', 'الكسل'], 1, 'قول الحقيقة هو الصدق.'),
      Q('كيف نعامل كبار السن؟', ['بالاحترام', 'بالتجاهل', 'بالسخرية', 'بالإزعاج'], 0, 'نعامل الكبار بالاحترام.'),
      Q('ماذا نفعل قبل الأكل؟', ['نلعب', 'نغسل أيدينا', 'ننام', 'نصرخ'], 1, 'نغسل أيدينا قبل الأكل للنظافة.'),
    ],
  },
  general: {
    questions: [
      Q('ما أهمية القراءة؟', ['تضيع الوقت', 'تزيد المعرفة والخيال', 'تسبب التعب', 'لا فائدة منها'], 1, 'القراءة تنمي معرفتنا وخيالنا.'),
      Q('ماذا نفعل عندما نتعلم شيئاً جديداً؟', ['ننساه فوراً', 'نمارسه ونكرره', 'نتجاهله', 'نغضب'], 1, 'الممارسة والتكرار يثبّتان التعلم.'),
      Q('ما التصرف الصحيح عند الخطأ؟', ['نخفيه', 'نتعلم منه ونصلحه', 'نكرره', 'نبكي'], 1, 'نتعلم من أخطائنا ونصلحها.'),
      Q('كيف نصبح أذكى؟', ['بالنوم فقط', 'بالتعلم وحل الألغاز', 'باللعب فقط', 'بالأكل'], 1, 'التعلم وحل الألغاز ينمّيان الذكاء.'),
      Q('ما الذي يجعل التعلم ممتعاً؟', ['الملل', 'الألعاب والأنشطة', 'الصمت', 'الخوف'], 1, 'الألعاب والأنشطة تجعل التعلم ممتعاً.'),
    ],
  },
};

const DEFAULT_PAIRS = THEME_BANK.letters.pairs!;

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(Game) private games: Repository<Game>,
    @InjectRepository(GameAttempt) private attempts: Repository<GameAttempt>,
    @InjectRepository(Lesson) private lessons: Repository<Lesson>,
    @InjectRepository(Course) private courses: Repository<Course>,
    private gemini: GeminiService,
    private users: UsersService,
  ) {}

  listForLesson(lessonId: string) {
    return this.games.find({ where: { lessonId }, order: { createdAt: 'DESC' } });
  }

  listForCourse(courseId: string) {
    return this.games.find({ where: { courseId }, order: { createdAt: 'DESC' } });
  }

  async getGame(id: string) {
    const g = await this.games.findOne({ where: { id } });
    if (!g) throw new NotFoundException('اللعبة غير موجودة');
    return g;
  }

  /** Teacher generates an AI game from a lesson. Falls back to a template without a key. */
  async generateForLesson(lessonId: string, type: GameType = 'QUIZ', count = 5) {
    const lesson = await this.lessons.findOne({ where: { id: lessonId }, relations: ['course'] });
    if (!lesson) throw new NotFoundException('الدرس غير موجود');
    const content = await this.buildContent(lesson, type, count);
    // number extra games of the same type so a lesson never shows two identical titles
    const same = await this.games.count({ where: { lessonId, type } });
    const label = same ? `${this.typeLabel(type)} ${same + 1}` : this.typeLabel(type);
    const game = this.games.create({
      title: `${label} - ${lesson.title}`,
      type,
      prompt: lesson.title,
      content,
      lessonId,
      courseId: lesson.courseId,
      aiGenerated: this.gemini.enabled,
      rewardPoints: 20,
    });
    return this.games.save(game);
  }

  /** Free-form AI game from a topic (for the student arcade / teacher quick-make). */
  async generateFromTopic(topic: string, age = 8, type: GameType = 'QUIZ', count = 5, courseId?: string) {
    const content = await this.buildContentFromTopic(topic, age, type, count);
    const game = this.games.create({
      title: `${this.typeLabel(type)} - ${topic}`,
      type,
      prompt: topic,
      content,
      courseId,
      aiGenerated: this.gemini.enabled,
      rewardPoints: 20,
    });
    return this.games.save(game);
  }

  /** Kid-facing: generate an age-appropriate educational game for a student. */
  async generateKidsGame(studentId: string, theme: string, type: GameType = 'QUIZ', count = 5) {
    const student = await this.users.findById(studentId);
    const age = student?.age || 7;
    const content = await this.buildKidsContent(theme, age, type, count);
    const game = this.games.create({
      title: `${this.typeLabel(type)} - ${theme}`,
      type,
      prompt: theme,
      content,
      aiGenerated: this.gemini.enabled,
      rewardPoints: 25,
    });
    return this.games.save(game);
  }

  private ageBand(age: number) {
    if (age <= 5) return 'سهل جداً: حروف وأرقام بسيطة حتى 10، كلمات من مقطعين، صور وألوان';
    if (age <= 7) return 'سهل: كلمات قصيرة، جمع وطرح بسيط حتى 20، حيوانات وأشكال';
    if (age <= 9) return 'متوسط: فهم جمل قصيرة، ضرب بسيط، معلومات عامة ممتعة';
    return 'متقدم: استيعاب أعمق، تفكير منطقي، معلومات علمية مناسبة للعمر';
  }

  private async buildKidsContent(theme: string, age: number, type: GameType, count: number) {
    if (this.gemini.enabled) {
      try {
        let shape = type === 'MATCH'
          ? `{"pairs":[{"left":"عنصر","right":"المقابل"}]}  (عدد الأزواج: ${count})`
          : `{"questions":[{"q":"سؤال","options":["أ","ب","ج","د"],"answerIndex":0,"explain":"شرح لطيف ومشجّع"}]}  (عدد الأسئلة: ${count})`;
        const prompt = `أنت مصمم ألعاب تعليمية للأطفال العرب. صمّم لعبة تعليمية ممتعة وآمنة تماماً للأطفال.
الطفل عمره ${age} سنوات. مستوى الصعوبة: ${this.ageBand(age)}.
الموضوع التعليمي: "${theme}".
المحتوى بالعربية الفصحى المبسّطة، إيجابي ومحفّز، بلا أي محتوى مخيف أو غير مناسب.
اجعل الأسئلة واضحة ومناسبة تماماً لعمر ${age} سنوات، مع شرح قصير مشجّع لكل إجابة.
أعِد JSON فقط بهذا الشكل بالضبط: ${shape}`;
        return await this.gemini.generateJSON(prompt);
      } catch {
        // fall through to template
      }
    }
    return this.template(type, count, theme);
  }

  private typeLabel(t: GameType) {
    return { QUIZ: 'اختبار', MATCH: 'توصيل', MEMORY: 'ذاكرة', ORDER: 'ترتيب' }[t] || 'لعبة';
  }

  private async buildContent(lesson: Lesson, type: GameType, count: number) {
    const age = lesson.course ? Math.round((lesson.course.ageMin + lesson.course.ageMax) / 2) : 8;
    const source = `${lesson.title}. ${lesson.content}`.slice(0, 2000);
    return this.buildContentFromTopic(source, age, type, count, lesson.title);
  }

  private async buildContentFromTopic(topic: string, age: number, type: GameType, count: number, label?: string) {
    if (this.gemini.enabled) {
      try {
        return await this.aiGenerate(topic, age, type, count);
      } catch {
        // fall through to template
      }
    }
    return this.template(type, count, label || topic);
  }

  private async aiGenerate(topic: string, age: number, type: GameType, count: number) {
    let shape = '';
    if (type === 'QUIZ') {
      shape = `{"questions":[{"q":"نص السؤال","options":["أ","ب","ج","د"],"answerIndex":0,"explain":"شرح قصير"}]}  (عدد الأسئلة: ${count})`;
    } else if (type === 'MATCH') {
      shape = `{"pairs":[{"left":"كلمة","right":"المقابل"}]}  (عدد الأزواج: ${count})`;
    } else if (type === 'MEMORY') {
      shape = `{"cards":["عنصر1","عنصر2"]}  (عدد العناصر: ${count})`;
    } else {
      shape = `{"items":["الخطوة الأولى","الخطوة الثانية"],"correctOrder":[0,1]}  (عدد العناصر: ${count})`;
    }
    const prompt = `أنت مصمم ألعاب تعليمية للأطفال العرب بعمر ~${age} سنوات.
أنشئ لعبة تعليمية من نوع ${type} حول الموضوع التالي:
"""${topic}"""
المحتوى يجب أن يكون بالعربية، مناسباً للعمر، ممتعاً وصحيحاً تربوياً.
أعِد JSON فقط بهذا الشكل بالضبط: ${shape}`;
    return this.gemini.generateJSON(prompt);
  }

  /** Rich, curated educational content so games are always good (Gemini optional). */
  private template(type: GameType, count: number, label: string) {
    const bank = this.pickBank(label);
    if (type === 'MATCH') {
      return { pairs: (bank.pairs || DEFAULT_PAIRS).slice(0, count), _fallback: true };
    }
    if (type === 'MEMORY') {
      return { cards: (bank.cards || ['🍎', '🍌', '⭐', '🎈', '🐤', '🚀', '🌸', '🐠']).slice(0, count), _fallback: true };
    }
    if (type === 'ORDER') {
      return { items: ['١', '٢', '٣', '٤', '٥'].slice(0, count), correctOrder: [0, 1, 2, 3, 4].slice(0, count), _fallback: true };
    }
    const qs = this.shuffle(bank.questions).slice(0, Math.min(count, bank.questions.length));
    return { questions: qs, _fallback: true };
  }

  private shuffle<T>(a: T[]): T[] {
    const r = [...a];
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }

  /** Choose the best curated bank for a theme/lesson label by keyword match. */
  private pickBank(label: string): { questions: any[]; pairs?: any[]; cards?: string[] } {
    const t = (label || '').toLowerCase();
    const has = (...k: string[]) => k.some((x) => t.includes(x));
    if (has('حرف', 'حروف', 'كلمة', 'كلمات', 'هجائ', 'قراءة', 'قصة', 'قصص')) return THEME_BANK.letters;
    if (has('رقم', 'أرقام', 'عدد', 'أعداد', 'حساب', 'جمع', 'طرح', 'ضرب', 'رياضيات')) return THEME_BANK.numbers;
    if (has('حيوان', 'طبيعة', 'طيور', 'أسد', 'قطة')) return THEME_BANK.animals;
    if (has('لون', 'ألوان', 'شكل', 'أشكال')) return THEME_BANK.colors;
    if (has('علوم', 'علم', 'ماء', 'نبات', 'شمس')) return THEME_BANK.science;
    if (has('جسم', 'صحة', 'أعضاء')) return THEME_BANK.body;
    if (has('فواكه', 'فاكهة', 'خضار', 'خضروات', 'غذاء', 'طعام')) return THEME_BANK.fruits;
    if (has('فضاء', 'كوكب', 'كواكب', 'نجوم', 'قمر')) return THEME_BANK.space;
    if (has('قيم', 'أخلاق', 'تعاون', 'صدق', 'احترام')) return THEME_BANK.values;
    return THEME_BANK.general;
  }

  async remove(id: string) {
    await this.games.delete(id);
    return { ok: true };
  }

  /** Student plays a game; we grade it and award points. */
  async submit(studentId: string, gameId: string, answers: any) {
    const game = await this.getGame(gameId);
    let score = 0;
    let maxScore = 0;

    if (game.type === 'QUIZ') {
      const qs = game.content?.questions || [];
      maxScore = qs.length;
      qs.forEach((q: any, i: number) => {
        if (answers && Number(answers[i]) === Number(q.answerIndex)) score++;
      });
    } else if (game.type === 'MATCH') {
      const pairs = game.content?.pairs || [];
      maxScore = pairs.length;
      pairs.forEach((p: any, i: number) => {
        if (answers && answers[i] === p.right) score++;
      });
    } else {
      // MEMORY / ORDER: accept client-reported correctness
      maxScore = 1;
      score = answers?.won ? 1 : 0;
    }

    const percent = maxScore ? Math.round((score / maxScore) * 100) : 0;
    const earned = Math.round((percent / 100) * game.rewardPoints);
    await this.users.addPoints(studentId, earned);
    await this.attempts.save(
      this.attempts.create({ studentId, gameId, score, maxScore, answers }),
    );
    return { score, maxScore, percent, earnedPoints: earned };
  }
}
