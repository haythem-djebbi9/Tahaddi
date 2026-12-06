import { BadRequestException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.module';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Assessment, AssessmentAttempt, Question, QuestionResult } from './assessment.entities';
import { User } from '../users/user.entity';
import { ParentLink } from '../parent/parent-link.entity';
import { GeminiService } from '../ai/gemini.service';

export const LEVELS = ['ممتاز', 'جيد', 'متوسط', 'يحتاج دعماً'];
export const levelOf = (pct: number) => (pct >= 85 ? 'ممتاز' : pct >= 70 ? 'جيد' : pct >= 50 ? 'متوسط' : 'يحتاج دعماً');
const norm = (s: any) => String(s ?? '').trim().replace(/[ً-ْ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ').toLowerCase();
const round1 = (n: number) => Math.round(n * 10) / 10;

const SHAPE = `{"title":"عنوان الاختبار","instructions":"تعليمات قصيرة للتلميذ","questions":[
 {"type":"MCQ","prompt":"..","options":["..",".."],"answerIndex":0,"points":1},
 {"type":"TF","prompt":"جملة","answer":"true","points":1},
 {"type":"SHORT","prompt":"..","answer":"الجواب القصير المتوقع","points":1},
 {"type":"OPEN","prompt":"سؤال مفتوح","answer":"عناصر الإجابة النموذجية","points":2}]}`;

@Injectable()
export class AssessmentsService {
  constructor(
    @InjectRepository(Assessment) private tests: Repository<Assessment>,
    @InjectRepository(AssessmentAttempt) private attempts: Repository<AssessmentAttempt>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(ParentLink) private links: Repository<ParentLink>,
    private gemini: GeminiService,
    private notes: NotificationsService,
  ) {}

  /** Clean questions from the AI or the editor: ids, types, options, points. */
  normalizeQuestions(qs: any[]): Question[] {
    return (qs || []).map((q: any, i: number) => {
      const type = ['MCQ', 'TF', 'SHORT', 'OPEN'].includes(q?.type) ? q.type : Array.isArray(q?.options) && q.options.length >= 2 ? 'MCQ' : 'OPEN';
      const out: Question = { id: q?.id || `q${i + 1}-${Math.random().toString(36).slice(2, 7)}`, type, prompt: String(q?.prompt || '').trim(), points: Math.max(0.5, Math.min(20, Number(q?.points) || 1)) };
      if (type === 'MCQ') {
        out.options = (q.options || []).map((o: any) => String(o).trim()).filter(Boolean).slice(0, 6);
        const ai = Number(q.answerIndex);
        out.answerIndex = ai >= 0 && ai < out.options.length ? ai : 0;
      } else if (type === 'TF') {
        out.answer = String(q.answer).toLowerCase() === 'false' || q.answer === false ? 'false' : 'true';
      } else {
        out.answer = String(q?.answer || '').trim();
      }
      return out;
    }).filter((q) => q.prompt && (q.type !== 'MCQ' || (q.options?.length || 0) >= 2));
  }

  // ---------------- AI: read a PDF / make a test ----------------
  async extractFromPdf(filePath: string, buf: Buffer, hint?: string) {
    if (!this.gemini.enabled) throw new ServiceUnavailableException('الذكاء الاصطناعي غير مفعّل');
    try {
      const out: any = await this.gemini.generateJSONWithFile(
        `أنت مساعد معلم في أكاديمية تحدي. هذا ملف PDF يحتوي على اختبار للأطفال${hint ? ` (${hint})` : ''}.
استخرج كل الأسئلة كما هي بالعربية (أو بلغة الملف)، وصنّف كل سؤال: MCQ (اختيار من متعدد) أو TF (صح/خطأ) أو SHORT (جواب قصير) أو OPEN (سؤال مفتوح).
إن كانت الإجابة الصحيحة واضحة أو موجودة في الملف فاكتبها، وإلا فاقترح الإجابة الصحيحة. وزّع النقاط كما في الملف أو نقطة لكل سؤال قصير ونقطتين لكل سؤال مفتوح.
أعِد JSON فقط بهذا الشكل: ${SHAPE}`, buf.toString('base64'), 'application/pdf');
      const questions = this.normalizeQuestions(out?.questions);
      if (!questions.length) throw new Error('no questions');
      return { title: String(out.title || 'اختبار مستورد').slice(0, 120), instructions: String(out.instructions || ''), questions, sourcePdf: filePath };
    } catch {
      throw new ServiceUnavailableException('تعذّر على الذكاء الاصطناعي قراءة الملف الآن. حاول مرة أخرى أو أضف الأسئلة يدوياً.');
    }
  }

  async generate(dto: { topic: string; grade?: string; subject?: string; age?: number; count?: number }) {
    if (!this.gemini.enabled) throw new ServiceUnavailableException('الذكاء الاصطناعي غير مفعّل');
    try {
      const out: any = await this.gemini.generateJSONLong(`أنت معلم في أكاديمية تحدي. أنشئ اختبار تقييم مستوى للأطفال${dto.age ? ` بعمر ${dto.age} سنوات` : ''}${dto.grade ? ` (${dto.grade})` : ''}${dto.subject ? ` في مادة ${dto.subject}` : ''} حول: «${dto.topic}».
${Math.min(dto.count || 8, 20)} أسئلة متدرجة الصعوبة: أغلبها MCQ وTF، مع سؤالين SHORT وسؤال OPEN واحد يقيس الفهم. بالعربية الفصحى المبسطة، مناسب للعمر.
أعِد JSON فقط بهذا الشكل: ${SHAPE}`, 60000, 0.6);
      const questions = this.normalizeQuestions(out?.questions);
      if (!questions.length) throw new Error('empty');
      return { title: String(out.title || `تقييم: ${dto.topic}`).slice(0, 120), instructions: String(out.instructions || ''), questions };
    } catch {
      throw new ServiceUnavailableException('تعذّر توليد الاختبار الآن، حاول مرة أخرى.');
    }
  }

  // ---------------- admin CRUD ----------------
  async create(dto: any, userId: string) {
    const questions = this.normalizeQuestions(dto.questions);
    if (!String(dto.title || '').trim()) throw new BadRequestException('عنوان الاختبار مطلوب');
    if (dto.published && !questions.length) throw new BadRequestException('أضف سؤالاً واحداً على الأقل قبل النشر');
    return this.tests.save(this.tests.create({ ...this.pick(dto), questions, createdBy: userId }));
  }

  async update(id: string, dto: any) {
    const t = await this.one(id);
    if (dto.questions && (await this.attempts.count({ where: { assessmentId: id } }))) {
      // answers are stored per question id: keep ids, do not allow removing answered questions silently
      const keep = new Set(this.normalizeQuestions(dto.questions).map((q) => q.id));
      if (t.questions.some((q) => !keep.has(q.id))) throw new BadRequestException('لا يمكن حذف أسئلة بعد أن أجاب عنها التلاميذ');
    }
    Object.assign(t, this.pick(dto));
    if (dto.questions) t.questions = this.normalizeQuestions(dto.questions);
    if (t.published && !t.questions.length) throw new BadRequestException('أضف سؤالاً واحداً على الأقل قبل النشر');
    return this.tests.save(t);
  }

  private pick(dto: any) {
    const o: any = {};
    for (const k of ['title', 'instructions', 'track', 'subject', 'grade', 'sourcePdf']) if (dto[k] !== undefined) o[k] = String(dto[k]).slice(0, k === 'instructions' ? 2000 : 200);
    for (const k of ['ageMin', 'ageMax', 'durationMin']) if (dto[k] !== undefined) o[k] = Math.max(0, Math.min(k === 'durationMin' ? 240 : 18, Number(dto[k]) || 0));
    if (dto.published !== undefined) o.published = !!dto.published;
    return o;
  }

  async one(id: string) {
    const t = await this.tests.findOne({ where: { id } });
    if (!t) throw new NotFoundException('الاختبار غير موجود');
    return t;
  }

  async remove(id: string) {
    await this.tests.delete(id);
    return { ok: true };
  }

  async adminList() {
    const list = await this.tests.find({ order: { createdAt: 'DESC' } });
    const stats = list.length ? await this.attempts.createQueryBuilder('a').select('a.assessmentId', 'id').addSelect('COUNT(*)', 'n')
      .addSelect('AVG(a.grade20)', 'avg').addSelect(`SUM(CASE WHEN a.status = 'SUBMITTED' THEN 1 ELSE 0 END)`, 'toGrade')
      .addSelect(`SUM(CASE WHEN a.status <> 'REVIEWED' THEN 1 ELSE 0 END)`, 'toReview')
      .where('a.assessmentId IN (:...ids)', { ids: list.map((t) => t.id) }).groupBy('a.assessmentId').getRawMany() : [];
    return list.map((t) => {
      const s = stats.find((x) => x.id === t.id);
      return {
        ...t, questionsCount: t.questions.length, maxScore: t.questions.reduce((a, q) => a + q.points, 0),
        attempts: Number(s?.n || 0), average: s?.avg ? round1(Number(s.avg)) : null, toGrade: Number(s?.toGrade || 0), toReview: Number(s?.toReview || 0),
      };
    });
  }

  async adminDetail(id: string) {
    const t = await this.one(id);
    const list = await this.attempts.find({ where: { assessmentId: id }, order: { submittedAt: 'DESC' } });
    const levels = Object.fromEntries(LEVELS.map((l) => [l, list.filter((a) => a.level === l).length]));
    // which questions students miss most (for the teacher's analysis)
    const perQuestion = t.questions.map((q) => {
      const rs = list.map((a) => a.results.find((r) => r.qid === q.id)).filter((r) => r && r.points !== null) as QuestionResult[];
      return { qid: q.id, prompt: q.prompt, type: q.type, success: rs.length ? Math.round((rs.reduce((a, r) => a + (r.points || 0) / r.max, 0) / rs.length) * 100) : null };
    });
    return {
      assessment: t, levels, perQuestion,
      attempts: list.map((a) => ({ ...a, student: { id: a.student.id, fullName: a.student.fullName, age: a.student.age, username: a.student.username, region: a.student.region } })),
    };
  }

  // ---------------- students ----------------
  async forStudent(studentId: string) {
    const st = await this.users.findOne({ where: { id: studentId } });
    const list = await this.tests.find({ where: { published: true }, order: { createdAt: 'DESC' } });
    const mine = await this.attempts.find({ where: { studentId } });
    return list
      .filter((t) => !st?.age || (st.age >= t.ageMin && st.age <= t.ageMax) || mine.some((a) => a.assessmentId === t.id))
      .map((t) => {
        const a = mine.find((x) => x.assessmentId === t.id);
        return {
          id: t.id, title: t.title, track: t.track, subject: t.subject, grade: t.grade, durationMin: t.durationMin, questionsCount: t.questions.length,
          attempt: a ? { status: a.status, released: a.released, submittedAt: a.submittedAt, ...(a.released ? { grade20: a.grade20, level: a.level, score: a.score, maxScore: a.maxScore, reviewerNote: a.reviewerNote } : {}) } : null,
        };
      });
  }

  async take(id: string, studentId: string) {
    const t = await this.one(id);
    if (!t.published) throw new NotFoundException('الاختبار غير متاح');
    if (await this.attempts.count({ where: { assessmentId: id, studentId } })) throw new BadRequestException('لقد أجبت عن هذا الاختبار من قبل');
    return { ...t, questions: t.questions.map(({ answer, answerIndex, ...q }) => q) };
  }

  /** Objective questions are graded at once; short answers that match exactly too; the rest waits for the AI or the admin. */
  async submit(id: string, studentId: string, answers: Record<string, any>, timeSpentSec = 0) {
    const t = await this.one(id);
    if (!t.published) throw new NotFoundException('الاختبار غير متاح');
    if (await this.attempts.count({ where: { assessmentId: id, studentId } })) throw new BadRequestException('لقد أجبت عن هذا الاختبار من قبل');
    const results: QuestionResult[] = t.questions.map((q) => {
      const a = answers?.[q.id];
      if (q.type === 'MCQ') { const ok = Number(a) === q.answerIndex; return { qid: q.id, points: ok ? q.points : 0, max: q.points, correct: ok, by: 'AUTO' }; }
      if (q.type === 'TF') { const ok = a !== undefined && String(a) === q.answer; return { qid: q.id, points: ok ? q.points : 0, max: q.points, correct: ok, by: 'AUTO' }; }
      if (a === undefined || !String(a).trim()) return { qid: q.id, points: 0, max: q.points, correct: false, feedback: 'لم يُجب', by: 'AUTO' };
      if (q.type === 'SHORT' && q.answer && norm(a) === norm(q.answer)) return { qid: q.id, points: q.points, max: q.points, correct: true, by: 'AUTO' };
      return { qid: q.id, points: null, max: q.points, by: 'PENDING' };
    });
    const attempt = this.attempts.create({ assessmentId: id, studentId, answers: answers || {}, results, timeSpentSec: Math.max(0, Math.min(36000, timeSpentSec | 0)) });
    this.totals(attempt);
    attempt.status = results.some((r) => r.by === 'PENDING') ? 'SUBMITTED' : 'GRADED';
    const saved = await this.attempts.save(attempt);
    const st = await this.users.findOne({ where: { id: studentId } });
    await this.notes.notifyAdmins({ kind: 'test', title: '📝 إجابة اختبار جديدة', body: `${st?.fullName || 'تلميذ'} أجاب عن «${t.title}»${saved.status === 'SUBMITTED' ? ' — تحتاج تصحيحاً' : ''}`, link: `/admin/tests/${t.id}` });
    return { ok: true, status: saved.status };
  }

  private totals(a: AssessmentAttempt) {
    a.maxScore = a.results.reduce((s, r) => s + r.max, 0);
    a.score = round1(a.results.reduce((s, r) => s + (r.points || 0), 0));
    const pct = a.maxScore ? (a.score / a.maxScore) * 100 : 0;
    a.grade20 = round1((pct / 100) * 20);
    if (!a.level || a.status !== 'REVIEWED') a.level = levelOf(pct);
  }

  // ---------------- grading ----------------
  async aiGrade(attemptId: string) {
    const a = await this.attempts.findOne({ where: { id: attemptId }, relations: ['assessment'] });
    if (!a) throw new NotFoundException('الإجابة غير موجودة');
    const t = a.assessment;
    const open = t.questions.filter((q) => q.type === 'SHORT' || q.type === 'OPEN');
    if (!this.gemini.enabled) throw new ServiceUnavailableException('الذكاء الاصطناعي غير مفعّل');
    let out: any;
    try {
      out = await this.gemini.generateJSONLong(`أنت مصحّح عادل ولطيف في أكاديمية تحدي. صحّح إجابات تلميذ عمره ${a.student.age || '?'} سنوات في اختبار «${t.title}».
لكل سؤال: أعطِ نقطة بين 0 والحد الأقصى (يمكن نصف نقطة)، وملاحظة قصيرة مشجّعة بالعربية تشرح الخطأ إن وُجد. كن متسامحاً مع الأخطاء الإملائية إن كان المعنى صحيحاً.
الأسئلة:
${open.map((q) => `- id=${q.id} | الحد الأقصى=${q.points} | السؤال: ${q.prompt} | الإجابة النموذجية: ${q.answer || 'غير محددة'} | إجابة التلميذ: ${a.answers[q.id] ?? '(فارغة)'}`).join('\n')}
ثم اكتب ملخصاً عاماً من جملتين عن مستوى التلميذ ونقاط قوته وما يحتاج تقويته، مع الأخذ بعين الاعتبار نتيجته في الأسئلة الموضوعية (${a.results.filter((r) => r.by === 'AUTO').reduce((s, r) => s + (r.points || 0), 0)} من ${a.results.filter((r) => r.by === 'AUTO').reduce((s, r) => s + r.max, 0)}).
أعِد JSON فقط: {"grades":[{"id":"..","points":1,"feedback":".."}],"summary":".."}`, 60000, 0.2);
    } catch {
      throw new ServiceUnavailableException('تعذّر التصحيح بالذكاء الاصطناعي الآن، حاول مرة أخرى أو صحّح يدوياً.');
    }
    const grades: any[] = Array.isArray(out?.grades) ? out.grades : [];
    a.results = a.results.map((r) => {
      const q = t.questions.find((x) => x.id === r.qid);
      if (!q || (q.type !== 'SHORT' && q.type !== 'OPEN') || r.by === 'ADMIN' || (r.by === 'AUTO' && r.correct)) return r;
      const g = grades.find((x) => x.id === r.qid);
      if (!g) return r;
      const pts = Math.max(0, Math.min(r.max, Math.round(Number(g.points) * 2) / 2 || 0));
      return { ...r, points: pts, correct: pts >= r.max, feedback: String(g.feedback || '').slice(0, 300), by: 'AI' as const };
    });
    a.aiSummary = String(out?.summary || '').slice(0, 800);
    this.totals(a);
    if (a.status !== 'REVIEWED') a.status = a.results.some((r) => r.by === 'PENDING') ? 'SUBMITTED' : 'GRADED';
    return this.attempts.save(a);
  }

  async aiGradeAll(assessmentId: string) {
    const list = await this.attempts.find({ where: { assessmentId, status: 'SUBMITTED' } });
    let done = 0;
    for (const a of list) {
      try { await this.aiGrade(a.id); done++; } catch { /* keep going */ }
    }
    return { graded: done, total: list.length };
  }

  /** Admin review: change any question's points, the level and the note, then release the result. */
  async review(attemptId: string, dto: { points?: Record<string, number>; feedback?: Record<string, string>; level?: string; reviewerNote?: string; released?: boolean }) {
    const a = await this.attempts.findOne({ where: { id: attemptId }, relations: ['assessment'] });
    if (!a) throw new NotFoundException('الإجابة غير موجودة');
    const wasReleased = a.released;
    a.results = a.results.map((r) => {
      const p = dto.points?.[r.qid];
      const f = dto.feedback?.[r.qid];
      if (p === undefined && f === undefined) return r;
      const pts = p === undefined ? r.points : Math.max(0, Math.min(r.max, Number(p)));
      return { ...r, points: pts, correct: (pts || 0) >= r.max, feedback: f ?? r.feedback, by: p === undefined ? r.by : 'ADMIN' };
    });
    if (dto.reviewerNote !== undefined) a.reviewerNote = String(dto.reviewerNote).slice(0, 1500);
    this.totals(a);
    if (dto.level && LEVELS.includes(dto.level)) a.level = dto.level;
    if (dto.released !== undefined) {
      if (dto.released && a.results.some((r) => r.points === null)) throw new BadRequestException('صحّح كل الأسئلة قبل نشر النتيجة');
      a.released = !!dto.released;
    }
    a.status = a.results.some((r) => r.points === null) ? 'SUBMITTED' : 'REVIEWED';
    const saved = await this.attempts.save(a);
    if (a.released && !wasReleased) {
      await this.notes.notifyStudentAndParents(a.studentId, {
        kind: 'test', title: '📊 نتيجة الاختبار جاهزة', body: `«${a.assessment?.title || ''}»: ${a.grade20}/20 — ${a.level}`, link: `/learn/tests/${a.assessmentId}`,
      });
    }
    return saved;
  }

  // ---------------- parents ----------------
  async forChild(parentId: string, studentId: string, asAdmin = false) {
    if (!asAdmin && !(await this.links.count({ where: { parentId, studentId } }))) throw new ForbiddenException('هذا الطفل غير مرتبط بحسابك');
    const list = await this.attempts.find({ where: asAdmin ? { studentId } : { studentId, released: true }, relations: ['assessment'], order: { submittedAt: 'DESC' } });
    return list.map((a) => ({
      id: a.id, title: a.assessment.title, subject: a.assessment.subject, grade: a.assessment.grade, submittedAt: a.submittedAt,
      score: a.score, maxScore: a.maxScore, grade20: a.grade20, level: a.level, reviewerNote: a.reviewerNote, aiSummary: a.aiSummary,
    }));
  }

  /** Student's own released result with per-question feedback. */
  async myResult(id: string, studentId: string) {
    const a = await this.attempts.findOne({ where: { assessmentId: id, studentId }, relations: ['assessment'] });
    if (!a || !a.released) throw new NotFoundException('النتيجة غير متاحة بعد');
    const t = a.assessment;
    return {
      title: t.title, grade20: a.grade20, level: a.level, score: a.score, maxScore: a.maxScore, reviewerNote: a.reviewerNote, aiSummary: a.aiSummary,
      items: t.questions.map((q) => ({ prompt: q.prompt, type: q.type, options: q.options, yourAnswer: a.answers[q.id], result: a.results.find((r) => r.qid === q.id),
        correct: q.type === 'MCQ' ? q.options?.[q.answerIndex!] : q.type === 'TF' ? (q.answer === 'true' ? 'صح' : 'خطأ') : q.answer })),
    };
  }

  async statsSummary() {
    const rows = await this.attempts.createQueryBuilder('a').select('a.level', 'level').addSelect('COUNT(*)', 'n').addSelect('AVG(a.grade20)', 'avg').groupBy('a.level').getRawMany();
    return rows;
  }
}
