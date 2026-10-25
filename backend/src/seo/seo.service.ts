import { Injectable } from '@nestjs/common';
import { GeminiService } from '../ai/gemini.service';

export interface SeoInput {
  title?: string;
  slug?: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string[];
  content?: string; // combined lesson content
}

export interface Check {
  id: string;
  label: string;
  ok: boolean;
  weight: number;
  hint: string;
}

const len = (s?: string) => (s || '').trim().length;
const words = (s?: string) => (s || '').trim().split(/\s+/).filter(Boolean);
const lc = (s?: string) => (s || '').toLowerCase();

@Injectable()
export class SeoService {
  constructor(private gemini: GeminiService) {}

  /** Deterministic SEO + GEO analysis. Always works, no AI required. */
  analyze(input: SeoInput) {
    const title = input.metaTitle || input.title || '';
    const desc = input.metaDescription || input.description || '';
    const kws = (input.keywords || []).map((k) => k.trim()).filter(Boolean);
    const content = input.content || input.description || '';
    const primaryKw = kws[0] || '';

    // ---------- SEO ----------
    const seoChecks: Check[] = [
      {
        id: 'title_len', label: 'طول عنوان الصفحة (30–60 حرفاً)',
        ok: len(title) >= 30 && len(title) <= 60, weight: 15,
        hint: 'اجعل عنوان الـ SEO بين 30 و60 حرفاً ليظهر كاملاً في نتائج البحث.',
      },
      {
        id: 'desc_len', label: 'وصف الميتا (120–160 حرفاً)',
        ok: len(desc) >= 120 && len(desc) <= 160, weight: 15,
        hint: 'الوصف المثالي بين 120 و160 حرفاً ويلخّص محتوى الدورة بجاذبية.',
      },
      {
        id: 'kw_count', label: 'كلمات مفتاحية كافية (3 على الأقل)',
        ok: kws.length >= 3, weight: 10,
        hint: 'أضف 3 كلمات مفتاحية على الأقل تصف الدورة (مثال: تعلم القراءة، أنشطة أطفال).',
      },
      {
        id: 'kw_in_title', label: 'الكلمة المفتاحية في العنوان',
        ok: !!primaryKw && lc(title).includes(lc(primaryKw)), weight: 15,
        hint: 'ضَع كلمتك المفتاحية الأساسية داخل عنوان الـ SEO.',
      },
      {
        id: 'kw_in_desc', label: 'الكلمة المفتاحية في الوصف',
        ok: !!primaryKw && lc(desc).includes(lc(primaryKw)), weight: 10,
        hint: 'اذكر الكلمة المفتاحية الأساسية مرة واحدة على الأقل في الوصف.',
      },
      {
        id: 'slug', label: 'رابط (slug) نظيف وقصير',
        ok: !!input.slug && /^[a-z0-9؀-ۿ-]+$/.test(input.slug) && input.slug.length <= 60 && !input.slug.includes(' '),
        weight: 10,
        hint: 'استخدم رابطاً قصيراً بدون مسافات أو رموز، مثل: reading-challenge-level-1.',
      },
      {
        id: 'content_len', label: 'محتوى كافٍ (150+ كلمة)',
        ok: words(content).length >= 150, weight: 15,
        hint: 'أضف محتوى وصفياً للدروس لا يقل عن 150 كلمة ليفهمه محرك البحث.',
      },
      {
        id: 'kw_density', label: 'كثافة الكلمة المفتاحية معقولة',
        ok: this.density(content, primaryKw) >= 0.3 && this.density(content, primaryKw) <= 3,
        weight: 10,
        hint: 'اجعل تكرار الكلمة المفتاحية بين 0.3% و3% من المحتوى (لا حشو).',
      },
    ];

    // ---------- GEO (Generative Engine Optimization) ----------
    const geoChecks: Check[] = [
      {
        id: 'question', label: 'يجيب عن أسئلة واضحة',
        ok: /[؟?]/.test(content) || /(ما هو|كيف|لماذا|متى|هل)/.test(content), weight: 20,
        hint: 'اكتب المحتوى على شكل سؤال وجواب (ما هو؟ كيف؟ لماذا؟) لتقتبسه نماذج الذكاء الاصطناعي.',
      },
      {
        id: 'summary', label: 'ملخص مباشر في البداية',
        ok: len(desc) >= 80 && words(content).length >= 40, weight: 15,
        hint: 'ابدأ بفقرة تلخّص الفكرة مباشرة — هكذا تقتبسها محركات الذكاء التوليدي.',
      },
      {
        id: 'entities', label: 'كيانات ومصطلحات محددة',
        ok: kws.length >= 3 && new Set(words(content)).size >= 60, weight: 15,
        hint: 'اذكر مصطلحات ومفاهيم واضحة (التركيز، الذاكرة، القراءة...) ليفهم السياق نموذج اللغة.',
      },
      {
        id: 'structure', label: 'بنية منظمة (نقاط / خطوات)',
        ok: /(\n-|\n•|\n\d\.|،|:)/.test(content) || content.includes('\n'), weight: 15,
        hint: 'نظّم المحتوى في نقاط وخطوات مرقّمة — المحتوى المهيكل يُقتبس أكثر.',
      },
      {
        id: 'audience', label: 'جمهور وعمر محددان',
        ok: /(سنة|سنوات|أطفال|عمر|المستوى)/.test(title + ' ' + desc + ' ' + content), weight: 15,
        hint: 'حدّد الفئة العمرية بوضوح (مثال: للأطفال من 6 إلى 8 سنوات).',
      },
      {
        id: 'natural', label: 'لغة طبيعية محادثية',
        ok: words(content).length >= 120, weight: 20,
        hint: 'اكتب بلغة طبيعية تشرح الفكرة كما تشرحها لإنسان، لا كلمات مفتاحية مبعثرة.',
      },
    ];

    const seoScore = this.score(seoChecks);
    const geoScore = this.score(geoChecks);

    const suggestions = [
      ...seoChecks.filter((c) => !c.ok).map((c) => `🔍 SEO: ${c.hint}`),
      ...geoChecks.filter((c) => !c.ok).map((c) => `🤖 GEO: ${c.hint}`),
    ];

    return {
      seo: { score: seoScore, checks: seoChecks },
      geo: { score: geoScore, checks: geoChecks },
      overall: Math.round((seoScore + geoScore) / 2),
      suggestions,
    };
  }

  /** AI-enhanced: deterministic report + Gemini-written meta + keyword ideas. */
  async analyzeWithAI(input: SeoInput) {
    const report = this.analyze(input);
    let ai: any = null;
    if (this.gemini.enabled) {
      try {
        const prompt = `أنت خبير SEO وGEO لمحتوى تعليمي عربي للأطفال.
الدورة: "${input.title}"
الوصف الحالي: "${input.description || ''}"
الكلمات المفتاحية الحالية: ${(input.keywords || []).join('، ') || 'لا يوجد'}

أعِد كائن JSON فقط بهذا الشكل:
{
  "metaTitle": "عنوان SEO مثالي 30-60 حرف بالعربية",
  "metaDescription": "وصف ميتا جذّاب 120-160 حرف بالعربية",
  "keywords": ["كلمة1","كلمة2","كلمة3","كلمة4","كلمة5"],
  "geoTip": "نصيحة واحدة قصيرة لتحسين الظهور في محركات الذكاء التوليدي",
  "faq": [{"q":"سؤال شائع","a":"إجابة قصيرة"},{"q":"سؤال آخر","a":"إجابة قصيرة"}]
}`;
        ai = await this.gemini.generateJSON(prompt);
      } catch (e) {
        ai = null;
      }
    }
    return { ...report, ai, aiEnabled: this.gemini.enabled };
  }

  private density(content: string, kw: string): number {
    if (!kw) return 1;
    const w = words(content);
    if (!w.length) return 0;
    const count = w.filter((x) => lc(x).includes(lc(kw))).length;
    return (count / w.length) * 100;
  }

  private score(checks: Check[]): number {
    const total = checks.reduce((s, c) => s + c.weight, 0);
    const got = checks.filter((c) => c.ok).reduce((s, c) => s + c.weight, 0);
    return Math.round((got / total) * 100);
  }
}
