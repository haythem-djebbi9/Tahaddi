import { BadRequestException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.module';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { existsSync, readFileSync, statSync } from 'fs';
import { basename, extname, join } from 'path';
import { Assessment, AssessmentAttempt, Question, QuestionResult, TestRequest } from './assessment.entities';
import { Role } from '../common/roles.enum';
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
    @InjectRepository(TestRequest) private requests: Repository<TestRequest>,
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
    const t: Assessment = this.tests.create({ ...this.pick(dto), questions, createdBy: userId } as Partial<Assessment>);
    if (t.published) this.checkReady(t);
    return this.tests.save(t);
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
    if (t.published) this.checkReady(t);
    return this.tests.save(t);
  }

  private pick(dto: any) {
    const o: any = {};
    for (const k of ['title', 'instructions', 'track', 'subject', 'grade', 'sourcePdf']) if (dto[k] !== undefined) o[k] = String(dto[k]).slice(0, k === 'instructions' ? 2000 : 200);
    if (o.sourcePdf && !/^\/uploads\/[\w.-]+\.pdf$/i.test(o.sourcePdf)) throw new BadRequestException('ملف الاختبار غير صالح');
    if (dto.answerKey !== undefined) o.answerKey = String(dto.answerKey).slice(0, 4000);
    if (dto.mode !== undefined) {
      if (!['ONLINE', 'PAPER'].includes(dto.mode)) throw new BadRequestException('نوع الاختبار غير معروف');
      o.mode = dto.mode;
    }
    if (dto.audience !== undefined) {
      if (!['ALL', 'ASSIGNED'].includes(dto.audience)) throw new BadRequestException('اختر لمن يظهر الاختبار');
      o.audience = dto.audience;
    }
    for (const k of ['ageMin', 'ageMax', 'durationMin']) if (dto[k] !== undefined) o[k] = Math.max(0, Math.min(k === 'durationMin' ? 240 : 18, Number(dto[k]) || 0));
    if (dto.published !== undefined) o.published = !!dto.published;
    return o;
  }

  /** A test can be given to children only when it has what the child needs: questions online, the PDF on paper. */
  private checkReady(t: Assessment) {
    if (t.mode === 'PAPER' && !t.sourcePdf) throw new BadRequestException('ارفع ملف PDF للاختبار قبل نشره أو إرساله');
    if (t.mode !== 'PAPER' && !t.questions.length) throw new BadRequestException('أضف سؤالاً واحداً على الأقل قبل النشر');
  }

  async one(id: string) {
    const t = await this.tests.findOne({ where: { id } });
    if (!t) throw new NotFoundException('الاختبار غير موجود');
    return t;
  }

  /** Deleting a test: a parent's request that was still waiting for the child goes back to «to send»; the rest leaves with the test. */
  async remove(id: string) {
    const answered = new Set((await this.attempts.find({ where: { assessmentId: id }, select: ['studentId'] })).map((a) => a.studentId));
    for (const r of await this.requests.find({ where: { assessmentId: id } })) {
      if (r.parentId && !answered.has(r.studentId)) await this.requests.update(r.id, { status: 'PENDING', assessmentId: null, sentAt: null });
      else await this.requests.delete(r.id);
    }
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
    const sent = await this.requests.find({ where: { assessmentId: id, status: 'SENT' }, order: { sentAt: 'DESC' } });
    const answered = new Set(list.map((a) => a.studentId));
    return {
      assessment: t, levels, perQuestion,
      waiting: sent.filter((r) => !answered.has(r.studentId)).map((r) => ({ requestId: r.id, sentAt: r.sentAt, student: { id: r.student.id, fullName: r.student.fullName, age: r.student.age } })),
      attempts: list.map((a) => ({ ...a, student: { id: a.student.id, fullName: a.student.fullName, age: a.student.age, username: a.student.username, region: a.student.region } })),
    };
  }

  // ---------------- students ----------------
  async forStudent(studentId: string) {
    const st = await this.users.findOne({ where: { id: studentId } });
    const list = await this.tests.find({ where: { published: true }, order: { createdAt: 'DESC' } });
    const mine = await this.attempts.find({ where: { studentId } });
    const sent = new Set((await this.requests.find({ where: { studentId, status: 'SENT' } })).map((r) => r.assessmentId));
    return list
      .filter((t) => sent.has(t.id) || mine.some((a) => a.assessmentId === t.id)
        || (t.audience !== 'ASSIGNED' && (!st?.age || (st.age >= t.ageMin && st.age <= t.ageMax))))
      .map((t) => {
        const a = mine.find((x) => x.assessmentId === t.id);
        return {
          id: t.id, title: t.title, track: t.track, subject: t.subject, grade: t.grade, durationMin: t.durationMin, questionsCount: t.questions.length,
          mode: t.mode, forMe: sent.has(t.id),
          attempt: a ? { status: a.status, released: a.released, submittedAt: a.submittedAt, ...(a.released ? { grade20: a.grade20, level: a.level, score: a.score, maxScore: a.maxScore, reviewerNote: a.reviewerNote } : {}) } : null,
        };
      });
  }

  /** The test as the child may see it: published and meant for him (sent to him, or open to every child). */
  private async openFor(id: string, studentId: string) {
    const t = await this.one(id);
    if (!t.published) throw new NotFoundException('الاختبار غير متاح');
    if (t.audience === 'ASSIGNED' && !(await this.requests.count({ where: { assessmentId: id, studentId, status: 'SENT' } })))
      throw new NotFoundException('الاختبار غير متاح');
    if (await this.attempts.count({ where: { assessmentId: id, studentId } })) throw new BadRequestException('لقد أجبت عن هذا الاختبار من قبل');
    return t;
  }

  async take(id: string, studentId: string) {
    const { answerKey, createdBy, ...t } = await this.openFor(id, studentId);
    return { ...t, questions: t.mode === 'PAPER' ? [] : t.questions.map(({ answer, answerIndex, ...q }) => q) };
  }

  /** Paper test: the child sends photos (or a PDF) of the pages he wrote on. */
  async submitPaper(id: string, studentId: string, files: string[], timeSpentSec = 0) {
    const t = await this.openFor(id, studentId);
    if (t.mode !== 'PAPER') throw new BadRequestException('هذا الاختبار يُجاب عنه في الموقع');
    if (!files.length) throw new BadRequestException('أرسل صورة واحدة على الأقل لورقة إجابتك');
    const attempt = this.attempts.create({
      assessmentId: id, studentId, answers: {}, results: [], answerFiles: files, score: 0, maxScore: 20, grade20: null as any, level: '',
      status: 'SUBMITTED', timeSpentSec: Math.max(0, Math.min(36000, timeSpentSec | 0)),
    });
    await this.attempts.save(attempt);
    const st = await this.users.findOne({ where: { id: studentId } });
    await this.notes.notifyAdmins({ kind: 'test', title: '📝 ورقة اختبار جديدة', body: `${st?.fullName || 'تلميذ'} أرسل ورقة «${t.title}» — تحتاج تصحيحاً`, link: `/admin/tests/${t.id}` });
    return { ok: true, status: attempt.status };
  }

  /** Objective questions are graded at once; short answers that match exactly too; the rest waits for the AI or the admin. */
  async submit(id: string, studentId: string, answers: Record<string, any>, timeSpentSec = 0) {
    const t = await this.openFor(id, studentId);
    if (t.mode === 'PAPER') throw new BadRequestException('أرسل صور ورقة إجابتك');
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
    if (!a.results.length) { // paper test: the mark /20 is given directly
      a.maxScore = 20;
      a.score = a.grade20 ?? 0;
      if (a.grade20 !== null && a.grade20 !== undefined && (!a.level || a.status !== 'REVIEWED')) a.level = levelOf(a.grade20 * 5);
      return;
    }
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
    if (t.mode === 'PAPER') return this.aiGradePaper(a);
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

  /** The AI reads the test PDF and the photos of the child's pages, and proposes a mark out of 20. The admin checks it. */
  private async aiGradePaper(a: AssessmentAttempt) {
    const t = a.assessment;
    if (a.released) throw new BadRequestException('النتيجة أُرسلت إلى الولي — عدّل العلامة يدوياً إن لزم');
    if (!this.gemini.enabled) throw new ServiceUnavailableException('الذكاء الاصطناعي غير مفعّل — صحّح الورقة يدوياً');
    const read = (url: string) => {
      const path = join(process.cwd(), 'uploads', basename(url || ''));
      if (!url || !existsSync(path)) return null;
      const ext = extname(path).toLowerCase();
      const mimeType = ext === '.pdf' ? 'application/pdf' : ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.heic' ? 'image/heic' : 'image/jpeg';
      return { path, mimeType };
    };
    const test = read(t.sourcePdf);
    const pages = (a.answerFiles || []).map(read).filter(Boolean) as { path: string; mimeType: string }[];
    if (!pages.length) throw new BadRequestException('لا توجد صور لورقة الإجابة');
    const all = test ? [test, ...pages] : pages;
    if (all.reduce((s, f) => s + statSync(f.path).size, 0) > 18 * 1024 * 1024) throw new BadRequestException('الملفات كبيرة جداً على الذكاء الاصطناعي — صحّح الورقة يدوياً');
    let out: any;
    try {
      out = await this.gemini.generateJSONWithFiles(`أنت مصحّح عادل ولطيف في أكاديمية تحدي. ${test ? 'الملف الأول هو نص الاختبار، وما بعده' : 'هذه'} صور ورقة إجابة تلميذ عمره ${a.student?.age || '?'} سنوات في اختبار «${t.title}».
${t.answerKey ? `دليل التصحيح من المعلم:\n${t.answerKey}\n` : 'لا يوجد دليل تصحيح: حدّد أنت الإجابات الصحيحة.\n'}خطوات التصحيح:
1. لكل سؤال في الاختبار: انسخ جواب التلميذ كما هو مكتوب بخطه في الصور حرفياً (أو "فارغ" إن لم يُجب أو لم تستطع قراءته)، ثم اكتب الجواب الصحيح.
2. قارن بينهما بدقة: إن اختلف الجواب عن الصحيح فالنقطة 0 (أو جزء منها للأسئلة المفتوحة إن كان جزء من الشرح صحيحاً). تسامح مع الأخطاء الإملائية فقط إن كان المعنى صحيحاً.
3. لا تمنح أي نقطة لجواب غير مكتوب فعلاً في صور التلميذ. إن كانت الصور فارغة أو لا علاقة لها بالاختبار فاجعل readable=false.
4. استعمل نقاط الأسئلة كما في الاختبار (أو نقطة لكل سؤال إن لم تُذكر).
ثم اكتب ملاحظة قصيرة مشجّعة لكل سؤال أخطأ فيه، وملخصاً من جملتين بالعربية عن مستوى التلميذ ونقاط قوته وما يحتاج تقويته.
أعِد JSON فقط: {"readable":true,"questions":[{"n":"1","child":"جواب التلميذ","correct":"الجواب الصحيح","points":0,"max":1,"feedback":".."}],"summary":".."}`,
        all.map((f) => ({ base64: readFileSync(f.path).toString('base64'), mimeType: f.mimeType })), 120000);
    } catch {
      throw new ServiceUnavailableException('تعذّر التصحيح بالذكاء الاصطناعي الآن، حاول مرة أخرى أو صحّح يدوياً.');
    }
    // the mark is computed here from the question-by-question points (the AI is not trusted to add up)
    const qs = (Array.isArray(out?.questions) ? out.questions : []).slice(0, 60).map((q: any) => {
      const max = Math.max(0.5, Math.min(20, Number(q?.max) || 1));
      const pts = Math.max(0, Math.min(max, Math.round((Number(q?.points) || 0) * 2) / 2));
      return { n: String(q?.n ?? '').slice(0, 8), child: String(q?.child ?? '').slice(0, 120), correct: String(q?.correct ?? '').slice(0, 120), pts, max, feedback: String(q?.feedback || '').slice(0, 200) };
    });
    if (out?.readable !== false && !qs.length) throw new ServiceUnavailableException('لم يقرأ الذكاء الاصطناعي الأسئلة، صحّح الورقة يدوياً.');
    const got = qs.reduce((x: number, q: any) => x + q.pts, 0);
    const total = qs.reduce((x: number, q: any) => x + q.max, 0);
    a.grade20 = out?.readable === false || !total ? 0 : Math.round((got / total) * 20 * 2) / 2;
    const lines = qs.map((q: any) => `${q.pts >= q.max ? '✓' : q.pts > 0 ? '◐' : '✗'} س${q.n}: «${q.child || 'فارغ'}»${q.pts >= q.max ? '' : ` — الصحيح: «${q.correct}»`} (${q.pts}/${q.max})${q.feedback && q.pts < q.max ? ` — ${q.feedback}` : ''}`);
    a.aiSummary = [String(out?.summary || (out?.readable === false ? 'الصور فارغة أو غير مقروءة.' : '')).slice(0, 800), total ? `المجموع: ${got} من ${total}` : '', ...lines].filter(Boolean).join('\n').slice(0, 4000);
    if (a.status !== 'REVIEWED') a.status = 'GRADED';
    this.totals(a);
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
  async review(attemptId: string, dto: { points?: Record<string, number>; feedback?: Record<string, string>; grade20?: number | null; level?: string; reviewerNote?: string; released?: boolean }) {
    const a = await this.attempts.findOne({ where: { id: attemptId }, relations: ['assessment'] });
    if (!a) throw new NotFoundException('الإجابة غير موجودة');
    const wasReleased = a.released;
    if (a.assessment?.mode === 'PAPER') return this.reviewPaper(a, dto, wasReleased);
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

  /** Paper test: the admin gives (or confirms) the mark out of 20, the level and a note, then sends the result. */
  private async reviewPaper(a: AssessmentAttempt, dto: { grade20?: number | null; level?: string; reviewerNote?: string; released?: boolean }, wasReleased: boolean) {
    if (dto.grade20 !== undefined && dto.grade20 !== null && String(dto.grade20) !== '') {
      const g = Number(dto.grade20);
      if (!Number.isFinite(g) || g < 0 || g > 20) throw new BadRequestException('العلامة بين 0 و20');
      a.grade20 = Math.round(g * 2) / 2;
      a.level = levelOf(a.grade20 * 5);
      a.status = 'REVIEWED';
    }
    if (dto.reviewerNote !== undefined) a.reviewerNote = String(dto.reviewerNote).slice(0, 1500);
    a.maxScore = 20; a.score = a.grade20 ?? 0;
    if (dto.level && LEVELS.includes(dto.level) && a.grade20 !== null) a.level = dto.level;
    if (dto.released !== undefined) {
      if (dto.released && (a.grade20 === null || a.grade20 === undefined)) throw new BadRequestException('أعطِ علامة من 20 قبل نشر النتيجة');
      a.released = !!dto.released;
      if (a.released) a.status = 'REVIEWED';
    }
    const saved = await this.attempts.save(a);
    if (a.released && !wasReleased) {
      await this.notes.notifyStudentAndParents(a.studentId, {
        kind: 'test', title: '📊 نتيجة الاختبار جاهزة', body: `«${a.assessment?.title || ''}»: ${a.grade20}/20 — ${a.level}`, link: `/learn/tests/${a.assessmentId}`,
      });
    }
    return saved;
  }

  // ---------------- level-test requests (parent → admin → child) ----------------
  private requestView(r: TestRequest, attempt?: AssessmentAttempt | null) {
    const state = r.status !== 'SENT' ? r.status : !attempt ? 'WAITING_CHILD' : attempt.released ? 'RESULT' : 'TO_GRADE';
    return {
      id: r.id, status: r.status, state, note: r.note, adminNote: r.adminNote, createdAt: r.createdAt, sentAt: r.sentAt, byParent: !!r.parentId,
      student: r.student ? { id: r.student.id, fullName: r.student.fullName, age: r.student.age, username: r.student.username } : null,
      assessment: r.assessment ? { id: r.assessment.id, title: r.assessment.title, mode: r.assessment.mode } : null,
      result: attempt ? { attemptId: attempt.id, status: attempt.status, released: attempt.released, ...(attempt.released ? { grade20: attempt.grade20, level: attempt.level } : {}) } : null,
    };
  }

  private async attemptsFor(rs: TestRequest[]) {
    const pairs = rs.filter((r) => r.assessmentId);
    if (!pairs.length) return [] as AssessmentAttempt[];
    return this.attempts.find({ where: pairs.map((r) => ({ assessmentId: r.assessmentId!, studentId: r.studentId })) });
  }

  /** A parent asks for a level test for one of his children (one open request per child). */
  async requestTest(parentId: string, studentId: string, note = '') {
    if (!studentId || !(await this.links.count({ where: { parentId, studentId } }))) throw new ForbiddenException('هذا الطفل غير مرتبط بحسابك');
    if (await this.requests.count({ where: { studentId, status: 'PENDING' } })) throw new BadRequestException('طلبت اختباراً لهذا الطفل وهو قيد التحضير — ستصلك رسالة عند إرساله');
    const r = await this.requests.save(this.requests.create({ studentId, parentId, note: String(note || '').trim().slice(0, 600), status: 'PENDING' }));
    const st = await this.users.findOne({ where: { id: studentId } });
    await this.notes.notifyAdmins({ kind: 'test', title: '📥 طلب اختبار تقييم مستوى', body: `ولي ${st?.fullName || 'طفل'} (${st?.age || '?'} سنوات) يطلب اختبار مستوى${r.note ? `: ${r.note.slice(0, 120)}` : ''}`, link: '/admin/tests?tab=requests' });
    return this.requestView({ ...r, student: st! } as TestRequest);
  }

  async childRequests(parentId: string, studentId: string, asAdmin = false) {
    if (!asAdmin && !(await this.links.count({ where: { parentId, studentId } }))) throw new ForbiddenException('هذا الطفل غير مرتبط بحسابك');
    const rs = await this.requests.find({ where: { studentId }, relations: ['assessment'], order: { createdAt: 'DESC' } });
    const at = await this.attemptsFor(rs);
    return rs.map((r) => this.requestView(r, at.find((a) => a.assessmentId === r.assessmentId && a.studentId === r.studentId)));
  }

  async adminRequests() {
    const rs = await this.requests.find({ relations: ['assessment'], order: { createdAt: 'DESC' }, take: 200 });
    const at = await this.attemptsFor(rs);
    const parents = await this.users.find({ where: { id: In([...new Set(rs.map((r) => r.parentId).filter(Boolean))] as string[]) } });
    return rs.map((r) => {
      const p = parents.find((x) => x.id === r.parentId);
      return { ...this.requestView(r, at.find((a) => a.assessmentId === r.assessmentId && a.studentId === r.studentId)), parent: p ? { fullName: p.fullName, phone: p.phone, email: p.email } : null };
    });
  }

  /** Puts a test in a child's space and tells the child and the parents. */
  private async deliver(r: TestRequest, t: Assessment, adminNote?: string) {
    if (await this.attempts.count({ where: { assessmentId: t.id, studentId: r.studentId } })) throw new BadRequestException(`${r.student?.fullName || 'الطفل'} أجاب عن هذا الاختبار من قبل — اختر اختباراً آخر`);
    r.status = 'SENT'; r.assessmentId = t.id; r.assessment = t; r.sentAt = new Date();
    if (adminNote !== undefined) r.adminNote = String(adminNote).slice(0, 600);
    await this.requests.save(r);
    await this.notes.notifyStudentAndParents(r.studentId, {
      kind: 'test', title: '📝 اختبار تقييم المستوى جاهز', link: `/learn/tests/${t.id}`,
      body: `«${t.title}» ${t.mode === 'PAPER' ? '— افتح الملف، أجب على ورقة ثم أرسل صورها' : '— يُجاب عنه في الموقع'}`,
    });
  }

  private async readyTest(assessmentId: string) {
    const t = await this.one(assessmentId);
    this.checkReady(t);
    if (!t.published) { t.published = true; await this.tests.save(t); }
    return t;
  }

  /** Admin answers a parent's request with a test. */
  async sendForRequest(requestId: string, assessmentId: string, adminNote?: string) {
    const r = await this.requests.findOne({ where: { id: requestId } });
    if (!r) throw new NotFoundException('الطلب غير موجود');
    if (r.status === 'SENT') throw new BadRequestException('أُرسل اختبار لهذا الطلب من قبل');
    await this.deliver(r, await this.readyTest(assessmentId), adminNote);
    return this.requestView(r);
  }

  async declineRequest(requestId: string, adminNote = '') {
    const r = await this.requests.findOne({ where: { id: requestId } });
    if (!r) throw new NotFoundException('الطلب غير موجود');
    if (r.status !== 'PENDING') throw new BadRequestException('لا يمكن رفض طلب أُرسل اختباره');
    r.status = 'DECLINED'; r.adminNote = String(adminNote || '').slice(0, 600);
    await this.requests.save(r);
    if (r.parentId) await this.notes.notify(r.parentId, { kind: 'test', title: 'بخصوص طلب اختبار المستوى', body: `${r.student?.fullName || ''}: ${r.adminNote || 'تواصل معنا لمزيد من التفاصيل'}`, link: `/parent/children/${r.studentId}` });
    return this.requestView(r);
  }

  /** Admin sends a test straight to some children (an open request of theirs is answered at the same time). */
  async sendToStudents(assessmentId: string, studentIds: string[], adminNote?: string) {
    const ids = [...new Set((studentIds || []).filter((x) => typeof x === 'string'))].slice(0, 100);
    if (!ids.length) throw new BadRequestException('اختر طفلاً واحداً على الأقل');
    const t = await this.readyTest(assessmentId);
    const kids = await this.users.find({ where: { id: In(ids), role: Role.STUDENT } });
    if (kids.length !== ids.length) throw new BadRequestException('بعض الحسابات ليست حسابات أطفال');
    const sent: string[] = []; const skipped: string[] = [];
    for (const k of kids) {
      if (await this.requests.count({ where: { studentId: k.id, assessmentId: t.id, status: 'SENT' } })
        || await this.attempts.count({ where: { studentId: k.id, assessmentId: t.id } })) { skipped.push(k.fullName); continue; }
      const r = (await this.requests.findOne({ where: { studentId: k.id, status: 'PENDING' }, order: { createdAt: 'ASC' } }))
        || this.requests.create({ studentId: k.id, parentId: null, note: '', status: 'PENDING' });
      r.student = k;
      await this.deliver(r, t, adminNote);
      sent.push(k.fullName);
    }
    return { sent, skipped };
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
      mode: t.mode, answerFiles: a.answerFiles || [],
      title: t.title, grade20: a.grade20, level: a.level, score: a.score, maxScore: a.maxScore, reviewerNote: a.reviewerNote, aiSummary: a.aiSummary,
      items: t.mode === 'PAPER' ? [] : t.questions.map((q) => ({ prompt: q.prompt, type: q.type, options: q.options, yourAnswer: a.answers[q.id], result: a.results.find((r) => r.qid === q.id),
        correct: q.type === 'MCQ' ? q.options?.[q.answerIndex!] : q.type === 'TF' ? (q.answer === 'true' ? 'صح' : 'خطأ') : q.answer })),
    };
  }

  async statsSummary() {
    const rows = await this.attempts.createQueryBuilder('a').select('a.level', 'level').addSelect('COUNT(*)', 'n').addSelect('AVG(a.grade20)', 'avg').groupBy('a.level').getRawMany();
    return rows;
  }
}
