import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Game, GameType, GAME_TYPES } from './game.entity';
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

export type Level = 'easy' | 'normal' | 'hard';
const LEVEL_SHIFT: Record<Level, number> = { easy: -2, normal: 0, hard: 1 };
const LEVEL_HINT: Record<Level, string> = {
  easy: 'اجعل اللعبة سهلة جداً ومشجّعة، بكلمات قليلة وخيارات واضحة.',
  normal: '',
  hard: 'اجعلها تحدياً أصعب قليلاً يحتاج تفكيراً، لكن بلا معادلات أو عمليات معقدة، وتبقى مناسبة تماماً للعمر.',
};

// Words to build letter by letter (WORD) and sequences to put in order (ORDER), per theme.
const W = (word: string, emoji: string, hint: string) => ({ word, emoji, hint });
const EXTRA: Record<string, { words: { word: string; emoji: string; hint: string }[]; order?: { instruction: string; items: string[] } }> = {
  letters: {
    words: [W('باب', '🚪', 'ندخل منه إلى البيت'), W('قلم', '✏️', 'نكتب به'), W('بيت', '🏠', 'نسكن فيه'), W('كتاب', '📖', 'نقرأ فيه القصص'), W('شمس', '☀️', 'تضيء النهار')],
    order: { instruction: 'رتّب الحروف حسب الترتيب الأبجدي', items: ['أ', 'ب', 'ت', 'ث', 'ج'] },
  },
  numbers: {
    words: [W('واحد', '1️⃣', 'العدد 1'), W('اثنان', '2️⃣', 'العدد 2'), W('ثلاثة', '3️⃣', 'العدد 3'), W('خمسة', '5️⃣', 'العدد 5'), W('عشرة', '🔟', 'العدد 10')],
    order: { instruction: 'رتّب الأعداد من الأصغر إلى الأكبر', items: ['2', '5', '8', '11', '15'] },
  },
  animals: {
    words: [W('أسد', '🦁', 'ملك الغابة'), W('قطة', '🐱', 'تقول مياو'), W('فيل', '🐘', 'له خرطوم طويل'), W('سمكة', '🐟', 'تعيش في الماء'), W('أرنب', '🐰', 'يحب الجزر')],
    order: { instruction: 'رتّب الحيوانات من الأصغر إلى الأكبر', items: ['النملة', 'الفأر', 'القطة', 'الحصان', 'الفيل'] },
  },
  colors: {
    words: [W('أحمر', '🔴', 'لون الفراولة'), W('أزرق', '🔵', 'لون السماء'), W('أخضر', '🟢', 'لون العشب'), W('أصفر', '🟡', 'لون الموز'), W('دائرة', '⚪', 'شكل بلا زوايا')],
    order: { instruction: 'رتّب الأشكال حسب عدد أضلاعها من الأقل إلى الأكثر', items: ['المثلث', 'المربع', 'المخمس', 'المسدس'] },
  },
  science: {
    words: [W('ماء', '💧', 'نشربه كل يوم'), W('شجرة', '🌳', 'تعطينا الظل والثمار'), W('مطر', '🌧️', 'ينزل من السحاب'), W('ثلج', '❄️', 'ماء متجمد'), W('بذرة', '🌱', 'منها تنمو النبتة')],
    order: { instruction: 'رتّب مراحل نمو النبتة', items: ['بذرة في التربة', 'نسقيها بالماء', 'تخرج نبتة صغيرة', 'تكبر وتصبح شجرة'] },
  },
  body: {
    words: [W('عين', '👁️', 'نرى بها'), W('أذن', '👂', 'نسمع بها'), W('يد', '✋', 'لها خمسة أصابع'), W('قدم', '🦶', 'نمشي عليها'), W('قلب', '❤️', 'يضخ الدم')],
    order: { instruction: 'رتّب خطوات غسل اليدين', items: ['أفتح الماء', 'أضع الصابون', 'أفرك يديّ جيداً', 'أشطفهما بالماء', 'أجففهما بالمنشفة'] },
  },
  fruits: {
    words: [W('موز', '🍌', 'فاكهة صفراء طويلة'), W('تفاح', '🍎', 'فاكهة حمراء مقرمشة'), W('عنب', '🍇', 'حبات صغيرة في عنقود'), W('جزر', '🥕', 'خضار برتقالي'), W('ليمون', '🍋', 'طعمه حامض')],
    order: { instruction: 'رتّب خطوات تحضير عصير البرتقال', items: ['أغسل البرتقال', 'أقطعه نصفين', 'أعصره', 'أصب العصير في الكأس'] },
  },
  space: {
    words: [W('شمس', '☀️', 'نجم يضيء نهارنا'), W('قمر', '🌙', 'نراه في الليل'), W('نجمة', '⭐', 'تلمع في السماء'), W('صاروخ', '🚀', 'يسافر إلى الفضاء'), W('أرض', '🌍', 'كوكبنا الجميل')],
    order: { instruction: 'رتّب الكواكب من الأقرب إلى الشمس', items: ['عطارد', 'الزهرة', 'الأرض', 'المريخ'] },
  },
  values: {
    words: [W('صدق', '💗', 'قول الحقيقة'), W('شكرا', '🙏', 'نقولها لمن يساعدنا'), W('تعاون', '🤝', 'نعمل معاً'), W('احترام', '🌟', 'نعامل الكبار به'), W('نظافة', '🧼', 'نحافظ على أجسامنا')],
    order: { instruction: 'رتّب روتين الصباح', items: ['أستيقظ من النوم', 'أغسل وجهي وأسناني', 'أتناول الفطور', 'أذهب إلى المدرسة'] },
  },
  general: {
    words: [W('مدرسة', '🏫', 'نتعلم فيها'), W('كتاب', '📖', 'نقرأ فيه'), W('قلم', '✏️', 'نكتب به'), W('لعبة', '🧸', 'نلعب بها'), W('صديق', '🤗', 'نلعب معه')],
    order: { instruction: 'رتّب روتين الصباح', items: ['أستيقظ من النوم', 'أغسل وجهي وأسناني', 'أتناول الفطور', 'أذهب إلى المدرسة'] },
  },
};

// Short interactive stories used when Gemini is unavailable (one per theme family).
const SC = (text: string, emoji: string, question: string, options: string[], answerIndex: number, explain: string) => ({ text, emoji, question, options, answerIndex, explain });
const STORIES: Record<string, { title: string; scenes: any[]; moral: string }> = {
  animals: {
    title: 'دمدوم في حديقة الحيوانات',
    scenes: [
      SC('ذهب دمدوم مع أصدقائه إلى حديقة الحيوانات. أول ما رأوه كان حيواناً كبيراً جداً له خرطوم طويل.', '🐘', 'ما اسم هذا الحيوان؟', ['الفيل', 'الزرافة', 'الأسد'], 0, 'الفيل له خرطوم طويل يشرب به الماء.'),
      SC('بعدها سمعوا زئيراً قوياً! كان حيواناً يُلقّب بملك الغابة يجلس تحت الشجرة.', '🦁', 'من هو ملك الغابة؟', ['القرد', 'الأسد', 'الأرنب'], 1, 'الأسد يُلقّب بملك الغابة.'),
      SC('رأى دمدوم أرنباً صغيراً جائعاً. أراد أن يطعمه شيئاً يحبه.', '🐰', 'ماذا يحب الأرنب أن يأكل؟', ['الجزر', 'السمك', 'الحلوى'], 0, 'الأرنب يحب الجزر والخضار.'),
      SC('في النهاية وجدوا علبة عصير فارغة على الأرض قرب قفص البطريق.', '🐧', 'ماذا يفعل دمدوم بالعلبة؟', ['يتركها على الأرض', 'يرميها في سلة المهملات', 'يرميها في الماء'], 1, 'نحافظ على نظافة المكان لنحمي الحيوانات.'),
    ],
    moral: 'نحب الحيوانات ونحافظ على نظافة المكان الذي تعيش فيه.',
  },
  space: {
    title: 'رحلة دمدوم إلى الفضاء',
    scenes: [
      SC('ركب دمدوم صاروخاً لامعاً وانطلق نحو السماء: ثلاثة… اثنان… واحد… انطلق!', '🚀', 'ما اسم المركبة التي تسافر إلى الفضاء؟', ['القطار', 'الصاروخ', 'السفينة'], 1, 'الصاروخ يحمل رواد الفضاء إلى الفضاء.'),
      SC('رأى دمدوم من النافذة كرة زرقاء جميلة فيها بحار وغابات… إنها بيتنا!', '🌍', 'ما اسم الكوكب الذي نعيش عليه؟', ['المريخ', 'الأرض', 'زحل'], 1, 'نعيش على كوكب الأرض، الكوكب الأزرق.'),
      SC('اقترب الصاروخ من كوكب أحمر اللون مليء بالصخور والغبار.', '🔴', 'أي كوكب يُسمى الكوكب الأحمر؟', ['المريخ', 'الزهرة', 'المشتري'], 0, 'المريخ يُسمى الكوكب الأحمر بسبب لون تربته.'),
      SC('كان هناك نجم كبير جداً يضيء كل الكواكب ويدفئها.', '☀️', 'ما هو النجم الذي يضيء نهارنا؟', ['القمر', 'الشمس', 'النجمة القطبية'], 1, 'الشمس نجم يعطينا الضوء والدفء.'),
    ],
    moral: 'العلم يأخذنا في رحلات مدهشة — كلما تعلّمنا اكتشفنا أكثر!',
  },
  general: {
    title: 'دمدوم وصديقه الجديد',
    scenes: [
      SC('في أول يوم دراسي، رأى دمدوم طفلاً جديداً يجلس وحيداً في الساحة.', '🏫', 'ماذا يفعل دمدوم؟', ['يتجاهله', 'يذهب ويسلّم عليه', 'يضحك عليه'], 1, 'نرحّب بالأصدقاء الجدد ونجعلهم يشعرون بالراحة.'),
      SC('عرّف الطفل نفسه: اسمه سامي ويحب القراءة. أخرج كتاباً فيه قصص جميلة.', '📖', 'لماذا القراءة مفيدة؟', ['تزيد معرفتنا وخيالنا', 'تضيّع الوقت', 'تجعلنا نتعب'], 0, 'القراءة تنمّي معرفتنا وخيالنا.'),
      SC('وقت الفطور، نسي سامي طعامه في البيت. كان مع دمدوم تفاحتان.', '🍎', 'ماذا يفعل دمدوم؟', ['يأكل التفاحتين وحده', 'يعطي سامي تفاحة', 'يخفي التفاح'], 1, 'المشاركة تجعلنا أصدقاء أوفياء.'),
      SC('شكر سامي دمدوم كثيراً وقال: أنت صديق رائع!', '🤝', 'ماذا نقول عندما يساعدنا أحد؟', ['شكراً', 'اذهب', 'لا شيء'], 0, 'نقول شكراً لمن يساعدنا.'),
    ],
    moral: 'الصداقة الحقيقية تبدأ بابتسامة وتكبر بالمشاركة.',
  },
};

// JSON shape Gemini must return for each game type.
function shapeFor(type: GameType, count: number) {
  switch (type) {
    case 'TRUEFALSE':
      return `{"statements":[{"s":"جملة قصيرة","answer":true,"explain":"شرح قصير مشجّع"}]} (عدد الجمل: ${count}، نصفها صحيح ونصفها خطأ)`;
    case 'MATCH':
      return `{"pairs":[{"left":"عنصر أو إيموجي","right":"ما يقابله"}]} (عدد الأزواج: ${count}، كل طرف كلمة أو عبارة قصيرة من 1 إلى 3 كلمات)`;
    case 'MEMORY':
      return `{"pairs":[{"left":"إيموجي واحد","right":"كلمة قصيرة"}]} (عدد الأزواج: ${Math.min(count, 6)}، الطرف الأيسر إيموجي فقط)`;
    case 'ORDER':
      return `{"instruction":"رتّب ...","items":["الأول","الثاني","الثالث","الرابع"]} (من 4 إلى 5 عناصر مكتوبة بالترتيب الصحيح)`;
    case 'WORD':
      return `{"words":[{"word":"كلمة","emoji":"🙂","hint":"تلميح قصير"}]} (عدد الكلمات: ${count}، كلمات عربية شائعة يعرفها الطفل، كل كلمة من 2 إلى 6 حروف بدون تشكيل ولا مسافات، والتلميح لا يذكر الكلمة نفسها)`;
    case 'STORY':
      return `{"title":"عنوان القصة","scenes":[{"text":"مشهد قصير من 1 إلى 3 جمل بطله دمدوم","emoji":"🌳","question":"سؤال عن المشهد","options":["أ","ب","ج"],"answerIndex":0,"explain":"شرح قصير مشجّع"}],"moral":"العبرة من القصة"} (4 مشاهد متسلسلة تكوّن قصة واحدة ممتعة، دمدوم هو الدماغ الصغير اللطيف بطل القصة)`;
    default:
      return `{"questions":[{"q":"نص السؤال","options":["أ","ب","ج","د"],"answerIndex":0,"explain":"شرح قصير مشجّع"}]} (عدد الأسئلة: ${count})`;
  }
}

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
      aiGenerated: !content?._fallback,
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
      aiGenerated: !content?._fallback,
      rewardPoints: 20,
    });
    return this.games.save(game);
  }

  /** Kid-facing: generate an age-appropriate educational game for a student. */
  async generateKidsGame(studentId: string, theme: string, requested: GameType | 'RANDOM' = 'QUIZ', count = 5, level: Level = 'normal') {
    const type: GameType = GAME_TYPES.includes(requested as GameType)
      ? (requested as GameType) : GAME_TYPES[Math.floor(Math.random() * GAME_TYPES.length)];
    theme = (theme || '').trim().slice(0, 60) || 'معلومات عامة ممتعة';
    const student = await this.users.findById(studentId);
    const age = student?.age || 7;
    const content = await this.buildKidsContent(theme, age, type, count, level);
    const game = this.games.create({
      title: `${this.typeLabel(type)} - ${theme}`,
      type,
      prompt: theme,
      content,
      aiGenerated: !content?._fallback,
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

  private async buildKidsContent(theme: string, age: number, type: GameType, count: number, level: Level = 'normal') {
    if (this.gemini.enabled) {
      try {
        const shape = shapeFor(type, count);
        const prompt = `أنت مصمم ألعاب تعليمية للأطفال العرب. صمّم لعبة تعليمية ممتعة وآمنة تماماً للأطفال.
الطفل عمره ${age} سنوات. مستوى الصعوبة: ${this.ageBand(age + LEVEL_SHIFT[level])}. ${LEVEL_HINT[level]}
الموضوع التعليمي: "${theme}".
المحتوى بالعربية الفصحى المبسّطة، إيجابي ومحفّز، بلا أي محتوى مخيف أو غير مناسب.
اجعل الأسئلة واضحة ومناسبة تماماً لعمر ${age} سنوات، مع شرح قصير مشجّع لكل إجابة.
أعِد JSON فقط بهذا الشكل بالضبط: ${shape}`;
        const out = this.normalize(type, await this.gemini.generateJSON(prompt));
        if (out) return out;
      } catch {
        // fall through to template
      }
    }
    return this.template(type, count, theme);
  }

  /** Validate / clean an AI result so the player never receives a broken game (null = unusable). */
  private normalize(type: GameType, c: any): any {
    if (!c || typeof c !== 'object') return null;
    const str = (x: any) => (typeof x === 'string' || typeof x === 'number' ? String(x).trim() : '');
    if (type === 'QUIZ') {
      const qs = (c.questions || []).filter((q: any) => q && str(q.q) && Array.isArray(q.options) && q.options.length >= 2
        && Number(q.answerIndex) >= 0 && Number(q.answerIndex) < q.options.length);
      return qs.length ? { questions: qs.map((q: any) => ({ ...q, answerIndex: Number(q.answerIndex) })) } : null;
    }
    if (type === 'TRUEFALSE') {
      const st = (c.statements || []).filter((x: any) => x && str(x.s) && (x.answer === true || x.answer === false || x.answer === 'true' || x.answer === 'false'))
        .map((x: any) => ({ s: str(x.s), answer: x.answer === true || x.answer === 'true', explain: str(x.explain) }));
      return st.length >= 2 ? { statements: st } : null;
    }
    if (type === 'MATCH' || type === 'MEMORY') {
      let pairs = (c.pairs || []).filter((x: any) => x && str(x.left) && str(x.right)).map((x: any) => ({ left: str(x.left), right: str(x.right) }));
      if (!pairs.length && Array.isArray(c.cards)) pairs = c.cards.map((x: any) => ({ left: str(x), right: str(x) }));
      // the "right" values must be distinct or matching becomes ambiguous
      const seen = new Set<string>();
      pairs = pairs.filter((x: any) => !seen.has(x.right) && seen.add(x.right));
      return pairs.length >= 2 ? { pairs: pairs.slice(0, type === 'MEMORY' ? 6 : 8) } : null;
    }
    if (type === 'ORDER') {
      let items: string[] = (c.items || []).map(str).filter(Boolean);
      if (Array.isArray(c.correctOrder) && c.correctOrder.length === items.length) items = c.correctOrder.map((i: number) => items[i]).filter(Boolean);
      return items.length >= 3 ? { instruction: str(c.instruction) || 'رتّب العناصر بالترتيب الصحيح', items: items.slice(0, 6) } : null;
    }
    if (type === 'STORY') {
      const scenes = (c.scenes || []).filter((x: any) => x && str(x.text) && str(x.question) && Array.isArray(x.options) && x.options.length >= 2
        && Number(x.answerIndex) >= 0 && Number(x.answerIndex) < x.options.length)
        .map((x: any) => ({ text: str(x.text), emoji: str(x.emoji) || '📖', question: str(x.question), options: x.options.map(str), answerIndex: Number(x.answerIndex), explain: str(x.explain) }));
      return scenes.length >= 2 ? { title: str(c.title) || 'قصة دمدوم', scenes: scenes.slice(0, 6), moral: str(c.moral) } : null;
    }
    if (type === 'WORD') {
      const words = (c.words || []).map((x: any) => (typeof x === 'string' ? { word: x } : x))
        .map((x: any) => ({ word: str(x.word).replace(/[\u064B-\u0652\s]/g, ''), emoji: str(x.emoji), hint: str(x.hint) }))
        .filter((x: any) => x.word.length >= 2 && x.word.length <= 7);
      return words.length ? { words: words.slice(0, 6) } : null;
    }
    return null;
  }

  private typeLabel(t: GameType) {
    return { QUIZ: 'اختبار', TRUEFALSE: 'صح أم خطأ', MATCH: 'توصيل', MEMORY: 'ذاكرة', ORDER: 'ترتيب', WORD: 'كوّن الكلمة', STORY: 'قصة تفاعلية' }[t] || 'لعبة';
  }

  private async buildContent(lesson: Lesson, type: GameType, count: number) {
    const age = lesson.course ? Math.round((lesson.course.ageMin + lesson.course.ageMax) / 2) : 8;
    const source = `${lesson.title}. ${lesson.content}`.slice(0, 2000);
    return this.buildContentFromTopic(source, age, type, count, lesson.title);
  }

  private async buildContentFromTopic(topic: string, age: number, type: GameType, count: number, label?: string) {
    if (this.gemini.enabled) {
      try {
        const out = this.normalize(type, await this.aiGenerate(topic, age, type, count));
        if (out) return out;
      } catch {
        // fall through to template
      }
    }
    return this.template(type, count, label || topic);
  }

  private async aiGenerate(topic: string, age: number, type: GameType, count: number) {
    const shape = shapeFor(type, count);
    const prompt = `أنت مصمم ألعاب تعليمية للأطفال العرب بعمر ~${age} سنوات.
أنشئ لعبة تعليمية من نوع "${this.typeLabel(type)}" حول الموضوع التالي:
"""${topic}"""
المحتوى يجب أن يكون بالعربية، مناسباً للعمر، ممتعاً وصحيحاً تربوياً.
أعِد JSON فقط بهذا الشكل بالضبط: ${shape}`;
    return this.gemini.generateJSON(prompt);
  }

  /** Rich, curated educational content so games are always good (Gemini optional). */
  private template(type: GameType, count: number, label: string) {
    const key = this.pickKey(label);
    const bank = THEME_BANK[key];
    const extra = EXTRA[key] || EXTRA.general;
    if (type === 'MATCH') {
      return { pairs: (bank.pairs || extra.words.map((w) => ({ left: w.emoji, right: w.word }))).slice(0, count), _fallback: true };
    }
    if (type === 'MEMORY') {
      return { pairs: this.shuffle(extra.words).slice(0, Math.min(count, 6)).map((w) => ({ left: w.emoji, right: w.word })), _fallback: true };
    }
    if (type === 'ORDER') {
      return { ...(extra.order || EXTRA.general.order!), _fallback: true };
    }
    if (type === 'WORD') {
      return { words: this.shuffle(extra.words).slice(0, Math.min(count, 5)), _fallback: true };
    }
    if (type === 'STORY') {
      const story = STORIES[key] || (key === 'fruits' || key === 'science' ? STORIES.animals : STORIES.general);
      return { ...story, _fallback: true };
    }
    if (type === 'TRUEFALSE') {
      // turn curated questions into true / false statements, alternating true and false
      const statements = this.shuffle(bank.questions).slice(0, count).map((q: any, i: number) => {
        const truthy = i % 2 === 0;
        const wrong = q.options.find((_: string, k: number) => k !== q.answerIndex);
        return { s: `${q.q.replace(/[؟?]$/, '')}؟ ← ${truthy ? q.options[q.answerIndex] : wrong}`, answer: truthy, explain: q.explain };
      });
      return { statements, _fallback: true };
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
  private pickKey(label: string): string {
    const t = (label || '').toLowerCase();
    const has = (...k: string[]) => k.some((x) => t.includes(x));
    if (has('حرف', 'حروف', 'كلمة', 'كلمات', 'هجائ', 'قراءة', 'قصة', 'قصص')) return 'letters';
    if (has('رقم', 'أرقام', 'عدد', 'أعداد', 'حساب', 'جمع', 'طرح', 'ضرب', 'رياضيات')) return 'numbers';
    if (has('حيوان', 'طبيعة', 'طيور', 'أسد', 'قطة')) return 'animals';
    if (has('لون', 'ألوان', 'شكل', 'أشكال')) return 'colors';
    if (has('علوم', 'علم', 'ماء', 'نبات', 'شمس')) return 'science';
    if (has('جسم', 'صحة', 'أعضاء')) return 'body';
    if (has('فواكه', 'فاكهة', 'خضار', 'خضروات', 'غذاء', 'طعام')) return 'fruits';
    if (has('فضاء', 'كوكب', 'كواكب', 'نجوم', 'قمر')) return 'space';
    if (has('قيم', 'أخلاق', 'تعاون', 'صدق', 'احترام')) return 'values';
    return 'general';
  }

  /** "Help me" button: a short clue for one step of the game that never gives the answer away. */
  async hint(gameId: string, index: number) {
    const game = await this.getGame(gameId);
    const c = game.content || {};
    const item = game.type === 'QUIZ' ? c.questions?.[index] : game.type === 'STORY' ? c.scenes?.[index] : game.type === 'TRUEFALSE' ? c.statements?.[index] : null;
    if (!item) return { hint: 'فكّر جيداً، أنت تستطيع! 💪' };
    const question = item.q || item.question || item.s;
    const options: string[] = item.options || ['صح', 'خطأ'];
    const answer = game.type === 'TRUEFALSE' ? (item.answer ? 'صح' : 'خطأ') : options[item.answerIndex];
    if (this.gemini.enabled) {
      try {
        const out: any = await this.gemini.generateJSON(`أنت دمدوم، صديق الأطفال المرح. طفل يحتاج مساعدة في سؤال لعبة تعليمية.
السؤال: "${question}"${game.type === 'STORY' ? `\nالمشهد: "${item.text}"` : ''}
الخيارات: ${options.join(' / ')}
الإجابة الصحيحة (سرّية — لا تذكرها أبداً ولا تذكر أي خيار بالاسم): "${answer}"
اكتب تلميحاً واحداً قصيراً جداً (جملة واحدة، أقل من 20 كلمة) بالعربية المبسّطة يساعد الطفل على التفكير حتى يصل وحده للإجابة.
أعِد JSON فقط: {"hint":"..."}`);
        const h = String(out?.hint || '').trim();
        if (h && !h.includes(answer)) return { hint: h, ai: true };
      } catch {
        // fall back below
      }
    }
    // offline: rule out one wrong option
    if (game.type === 'TRUEFALSE') return { hint: item.explain ? 'تذكّر: ' + String(item.explain).split(/[.!،]/)[0].replace(answer, '…') : 'اقرأ الجملة مرة أخرى بهدوء 🤔' };
    const wrong = options.filter((_, i) => i !== item.answerIndex);
    return { hint: `تلميح: الإجابة ليست «${wrong[Math.floor(Math.random() * wrong.length)]}» 😉`, eliminate: options.indexOf(wrong[0]) };
  }

  /** Last games a student played, for the "my games" strip. */
  async recent(studentId: string) {
    const rows = await this.attempts.find({ where: { studentId }, order: { playedAt: 'DESC' }, take: 12 });
    return rows.map((r) => ({
      id: r.id, gameId: r.gameId, title: r.game?.title, type: r.game?.type, playedAt: r.playedAt,
      percent: r.maxScore ? Math.round((r.score / r.maxScore) * 100) : 0,
    }));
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
    } else if (game.type === 'STORY') {
      const sc = game.content?.scenes || [];
      maxScore = sc.length;
      sc.forEach((x: any, i: number) => {
        if (answers && answers[i] !== undefined && Number(answers[i]) === Number(x.answerIndex)) score++;
      });
    } else if (game.type === 'TRUEFALSE') {
      const st = game.content?.statements || [];
      maxScore = st.length;
      st.forEach((x: any, i: number) => {
        if (answers && answers[i] !== undefined && (answers[i] === true || answers[i] === 'true') === x.answer) score++;
      });
    } else {
      // MEMORY / ORDER / WORD are played step by step in the browser: it reports how many steps were right first time
      maxScore = Math.max(1, Math.min(50, Number(answers?.total) || 1));
      score = answers?.won && answers?.score === undefined ? maxScore : Math.max(0, Math.min(maxScore, Number(answers?.score) || 0));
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
