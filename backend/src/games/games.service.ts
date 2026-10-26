import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Game, GameType } from './game.entity';
import { GameAttempt } from './game-attempt.entity';
import { Lesson } from '../courses/lesson.entity';
import { Course } from '../courses/course.entity';
import { GeminiService } from '../ai/gemini.service';
import { UsersService } from '../users/users.service';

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
    const game = this.games.create({
      title: `${this.typeLabel(type)} - ${lesson.title}`,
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

  /** Deterministic fallback so games always work (even without a Gemini key). */
  private template(type: GameType, count: number, label: string) {
    if (type === 'MATCH') {
      return {
        pairs: [
          { left: 'أ', right: 'أرنب' },
          { left: 'ب', right: 'بطة' },
          { left: 'ت', right: 'تفاحة' },
          { left: 'ث', right: 'ثعلب' },
        ].slice(0, count),
        _fallback: true,
      };
    }
    if (type === 'MEMORY') {
      return { cards: ['🍎', '🍌', '⭐', '🎈', '🐤', '🚀'].slice(0, count), _fallback: true };
    }
    if (type === 'ORDER') {
      return { items: ['١', '٢', '٣', '٤'].slice(0, count), correctOrder: [0, 1, 2, 3].slice(0, count), _fallback: true };
    }
    const qs = Array.from({ length: Math.min(count, 5) }).map((_, i) => ({
      q: `سؤال ${i + 1} حول: ${label}؟`,
      options: ['الخيار أ', 'الخيار ب', 'الخيار ج', 'الخيار د'],
      answerIndex: i % 4,
      explain: 'أضف مفتاح Gemini للحصول على أسئلة ذكية من محتوى الدرس.',
    }));
    return { questions: qs, _fallback: true };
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
