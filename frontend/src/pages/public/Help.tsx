import { useState } from 'react';
import { HowToVideo } from '../../components/HowToVideo';
import { Link } from 'react-router-dom';
import { useAuth, homeFor } from '../../auth';
import { Mascot } from '../../components/Mascot';

type Guide = { key: string; emoji: string; label: string; intro: string; steps: { t: string; d: string; to?: string }[] };

/** One short guide per role: the few steps that matter, each with a link to the right screen. */
const GUIDES: Guide[] = [
  {
    key: 'PARENT', emoji: '👨‍👩‍👧', label: 'الأولياء',
    intro: 'حساب واحد للعائلة: تضيف أطفالك، تطلب لهم الباقات، وتتابع تقدّمهم ونتائجهم.',
    steps: [
      { t: 'أنشئ حساب العائلة', d: 'بالبريد الإلكتروني وكلمة مرور، مرة واحدة فقط.', to: '/register' },
      { t: 'أضف طفلك', d: 'من «أطفالي» ← «إضافة طفل»: تختار له اسم مستخدم وكلمة مرور يدخل بهما من أي جهاز.', to: '/parent' },
      { t: 'اطلب اختبار تقييم المستوى', d: 'في تقرير الطفل اضغط «+ طلب اختبار مستوى». ترسل الإدارة اختباراً مناسباً يظهر في فضاء طفلك، ثم تصلك العلامة من 20 والمستوى في الجرس 🔔.', to: '/parent' },
      { t: 'اطلب باقة', d: 'من صفحة الباقات اختر الباقة واطلبها لطفلك. تفعّلها الإدارة وتصلك رسالة في الجرس 🔔.', to: '/packages' },
      { t: 'تابع التقدّم', d: 'اضغط على بطاقة الطفل: الدورات، الوقت، النقاط، نتائج الاختبارات وملاحظات المصحّح.' },
      { t: 'نسي طفلك كلمة المرور؟', d: 'في بطاقة الطفل اضغط «🔑 كلمة مرور جديدة».' },
      { t: 'الكتب والاستشارات', d: 'اطلب كتب تحدي من المتجر (الدفع عند الاستلام)، أو اطلب استشارة تربوية مع مختص.', to: '/store' },
    ],
  },
  {
    key: 'STUDENT', emoji: '🧒', label: 'الأطفال',
    intro: 'عالمك في تحدي: دوراتك، ألعابك الذكية، واختباراتك — وكل نشاط يعطيك نقاطاً ⭐.',
    steps: [
      { t: 'ادخل باسم المستخدم', d: 'الذي أعطاك إياه والداك (أو معلمك)، وكلمة المرور.', to: '/login' },
      { t: 'عالمي', d: 'هنا دوراتك: افتح الدرس، شاهد الفيديو، ثم حلّ النشاط لتربح النقاط.', to: '/learn' },
      { t: 'ألعابي الذكية', d: 'اختر موضوعاً ويصنع لك الذكاء الاصطناعي لعبة على مقاسك.', to: '/learn/games' },
      { t: 'اختباراتي', d: 'أجب على الأسئلة بهدوء ثم أرسل. اختبار على ورقة؟ افتح الملف، أجب على ورقة، ثم صوّر صفحاتك وأرسلها. تظهر النتيجة بعد التصحيح.', to: '/learn#tests' },
      { t: 'مجموعة معلمك', d: 'إن أعطاك معلمك رمزاً مثل GRP-1234 اكتبه في «مجموعاتي» ثم «انضم».' },
    ],
  },
  {
    key: 'PARTNER', emoji: '🤝', label: 'الشركاء',
    intro: 'للمعلمين والروضات والمراكز: مجموعاتك، دوراتك الخاصة، وكتب تحدي بتخفيض.',
    steps: [
      { t: 'قدّم طلب الشراكة', d: 'املأ الاستمارة؛ بعد اعتماد الإدارة يصلك إشعار وتُفعّل نسبة تخفيضك على الكتب.', to: '/partners' },
      { t: 'أنشئ مجموعة', d: 'من «مجموعاتي» ← مجموعة جديدة. لكل مجموعة رمز (GRP-…) تعطيه لتلاميذك، أو تنشئ حساباتهم بنفسك.', to: '/partner?tab=groups' },
      { t: 'أنشئ دوراتك', d: 'دورة فارغة أو بالذكاء الاصطناعي، ثم اربطها بمجموعاتك: لا يراها إلا تلاميذك.', to: '/partner?tab=courses' },
      { t: 'اطلب الكتب', d: 'أضف الكتب للسلة واختر المجموعة؛ يُطبّق تخفيضك تلقائياً.', to: '/partner?tab=books' },
      { t: 'تابع تلاميذك', d: 'في صفحة المجموعة: تقدّم كل تلميذ في الدورات.' },
    ],
  },
  {
    key: 'TEACHER', emoji: '👩‍🏫', label: 'المعلمون',
    intro: 'تصنع دورات تحدي: دروس بالفيديو وملفات PDF وألعاب ذكية.',
    steps: [
      { t: 'دورة جديدة', d: 'عنوان + برنامج + عمر الطفل… أو «✨ دورة بالذكاء الاصطناعي» لتحصل على مسودة كاملة.', to: '/teacher' },
      { t: 'أضف الدروس', d: 'لكل درس: فيديو، ملف PDF، ولعبة أو اختبار قصير يولّده الذكاء الاصطناعي.' },
      { t: 'انشر', d: 'قائمة «الجاهزية» تقول لك ما ينقص؛ عندما تكتمل اضغط «نشر».' },
    ],
  },
  {
    key: 'ADMIN', emoji: '🛡️', label: 'الإدارة',
    intro: 'كل يوم: افتح «الرئيسية» — تجد فيها كل ما ينتظرك، مرتّباً، وزرّاً يأخذك إليه.',
    steps: [
      { t: 'الرئيسية والجرس 🔔', d: 'الطلبات الجديدة (باقات، كتب، شراكات، استشارات، اختبارات، آراء) تظهر هنا مع إشعار فوري.', to: '/admin' },
      { t: 'الباقات والطلبات', d: 'أنشئ الباقات (سعر + دورات) واقبل طلبات الأولياء لتُفتح الدورات للطفل.', to: '/admin/packages' },
      { t: 'دليل الإدارة المفصّل 📘', d: 'جولة مصوّرة وخطوات كل شاشة، وإدارة فيديو «كيف تستعمل الموقع».', to: '/admin/guide' },
      { t: 'طلبات اختبار المستوى', d: 'الولي يطلب اختباراً لطفله ← في «الاختبارات ← طلبات الأولياء» ترسل له اختباراً جاهزاً أو ترفع ملف PDF جديداً ← يجيب الطفل ← تصحّح بنفسك أو بالذكاء الاصطناعي ← ترسل العلامة من 20 للولي.', to: '/admin/tests?tab=requests' },
      { t: 'الاختبارات', d: 'نوعان: «ورقي» (يستلم الطفل ملف PDF، يجيب على ورقة ويرسل صورها، والذكاء الاصطناعي يقارن كل جواب بالصحيح ويقترح علامة تراجعها) أو «في الموقع» (يستخرج الذكاء الاصطناعي الأسئلة من الـ PDF ويُصحَّح أغلبها آلياً).', to: '/admin/tests' },
      { t: 'البرامج', d: 'بطاقات «برامجنا» في الصفحة الرئيسية: أنشئ برنامجاً (صورة، لون، وصف، دورات مرتبطة)، رتّبها أو أخفها. يمرّرها الزائر ليرى كل البرامج.', to: '/admin/programs' },
      { t: 'الدورات', d: 'كل دورات المنصة ومن أنشأها. «✨ دورة بالذكاء الاصطناعي» تكتب لك دورة كاملة.', to: '/admin/courses' },
      { t: 'المستخدمون', d: 'ابحث عن أي حساب، افتح تقرير أي طفل، أنشئ حسابات المعلمين، أوقف حساباً أو أعطِ كلمة مرور جديدة.', to: '/admin/users' },
      { t: 'الشركاء', d: 'اعتمد طلبات الشراكة، حدّد نسبة التخفيض، وشاهد مجموعات كل شريك وتلاميذه.', to: '/admin/partners' },
      { t: 'طلبات الكتب', d: 'اتصل بالعميل ← «تأكيد» ← «شحن» ← «تسليم». الإلغاء يعيد الكمية للمخزون.', to: '/admin/orders' },
      { t: 'لوحة القيادة', d: 'كل المؤشرات: التلاميذ، الولايات، المبيعات، النتائج… مع تصفية حسب الفترة والولاية.', to: '/admin/stats' },
    ],
  },
];

const FAQ = [
  ['نسيت كلمة المرور', 'الأولياء والشركاء: تواصلوا مع إدارة تحدي فترسل لكم كلمة جديدة. الأطفال: يغيّرها الولي من بطاقة الطفل.'],
  ['متى تُفتح دورات الباقة؟', 'بعد موافقة الإدارة على الطلب (عادة بعد الدفع). يصلك إشعار في الجرس 🔔 وتظهر الدورات في «عالمي» عند الطفل.'],
  ['كيف أدفع ثمن الكتب؟', 'نقداً عند الاستلام. تتصل بك الإدارة لتأكيد الطلب قبل الشحن، وتتابع حالته من «طلباتي».'],
  ['هل يعمل الموقع على الهاتف؟', 'نعم، على الهاتف واللوحة والحاسوب. القائمة تصبح شريطاً أفقياً أعلى الصفحة.'],
];

export default function Help() {
  const { user } = useAuth();
  // the guide of the signed-in role opens first (the session may still be loading on first render)
  const [picked, setTab] = useState('');
  const tab = picked || (user?.role && GUIDES.some((g) => g.key === user.role) ? user.role : 'PARENT');
  const g = GUIDES.find((x) => x.key === tab)!;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="text-center mb-8">
        <div className="flex justify-center"><Mascot size={84} /></div>
        <h1 className="text-3xl font-black text-brand-navy mt-2">دليل الاستخدام</h1>
        <p className="text-slate-500 mt-1">خطوات قليلة لكل مستخدم — اضغط على الخطوة لتذهب إلى الصفحة المعنية.</p>
        {user && <Link to={homeFor(user.role)} className="btn-pink inline-block mt-4 text-sm">← العودة إلى فضائي</Link>}
      </div>

      <div className="mb-10">
        <h2 className="text-xl font-black text-brand-navy mb-3 text-center">🎬 فيديو: كيف تستعمل الموقع؟</h2>
        <HowToVideo />
      </div>

      <div className="flex gap-2 justify-center flex-wrap mb-6">
        {GUIDES.map((x) => (
          <button key={x.key} onClick={() => setTab(x.key)}
            className={`rounded-full px-4 py-2 text-sm font-black transition ${tab === x.key ? 'bg-brand-navy text-white shadow-soft' : 'bg-white text-slate-600 border border-slate-200'}`}>
            {x.emoji} {x.label}
          </button>
        ))}
      </div>

      <div className="card mb-8">
        <div className="text-lg font-black text-brand-navy">{g.emoji} دليل {g.label}</div>
        <p className="text-slate-600 text-sm mt-1 mb-4">{g.intro}</p>
        <ol className="space-y-3">
          {g.steps.map((s, i) => {
            const body = (
              <>
                <span className="w-8 h-8 rounded-full bg-brand-sky text-white grid place-items-center font-black shrink-0">{i + 1}</span>
                <span className="flex-1">
                  <span className="block font-black text-brand-ink">{s.t}</span>
                  <span className="block text-sm text-slate-600">{s.d}</span>
                </span>
                {s.to && <span className="text-brand-blue font-bold text-sm shrink-0">افتح ←</span>}
              </>
            );
            return (
              <li key={i}>
                {s.to
                  ? <Link to={s.to} className="flex items-start gap-3 rounded-2xl p-3 bg-slate-50 hover:bg-sky-50 transition">{body}</Link>
                  : <div className="flex items-start gap-3 rounded-2xl p-3 bg-slate-50">{body}</div>}
              </li>
            );
          })}
        </ol>
      </div>

      <h2 className="text-xl font-black text-brand-navy mb-3">أسئلة متكررة</h2>
      <div className="space-y-2">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card py-3 group">
            <summary className="font-black text-brand-ink cursor-pointer list-none flex justify-between items-center">{q}<span className="text-slate-400 group-open:rotate-45 transition text-xl">+</span></summary>
            <p className="text-sm text-slate-600 mt-2">{a}</p>
          </details>
        ))}
      </div>
      <p className="text-center text-sm text-slate-500 mt-8">لم تجد الجواب؟ <Link to="/contact" className="font-bold text-brand-blue">تواصل معنا</Link></p>
    </div>
  );
}
