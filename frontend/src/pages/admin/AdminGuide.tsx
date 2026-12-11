import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { AnimatedGuide, HowToVideo, useHowTo } from '../../components/HowToVideo';

type Section = { id: string; icon: string; title: string; what: string; steps: string[]; to?: string; tip?: string };

/** The admin's day, in 8 scenes (plays like a video). */
const ADMIN_SLIDES = [
  { tag: 'الإدارة', img: '/assets/heroes/platform.jpg', title: 'مرحباً في فضاء الإدارة', text: 'من هنا تدير كل أكاديمية تحدي: البرامج، الدورات، الباقات، الاختبارات، المستخدمين، الشركاء والمتجر. القائمة على اليمين، وكل شاشة بنقرة واحدة.' },
  { tag: 'كل صباح', img: '/assets/heroes/faq-l.jpg', title: 'ابدأ بـ «ما ينتظرك»', text: 'الصفحة الرئيسية تعرض كل ما ينتظر قرارك: طلبات الباقات، طلبات الاختبارات، الأوراق للتصحيح، الطلبات والشراكات. اضغط على أي سطر لتذهب مباشرة إلى الشاشة المعنية.' },
  { tag: 'التعليم', img: '/assets/heroes/programs.jpg', title: 'البرامج والدورات', text: 'في «البرامج» تصنع بطاقات الصفحة الرئيسية وترتّبها. في «الدورات» تنشئ دورة فارغة أو بالذكاء الاصطناعي، وتضيف الدروس والفيديو والألعاب ثم تنشرها.' },
  { tag: 'الباقات', img: '/assets/heroes/journey-r.jpg', title: 'فعّل الباقات بعد الدفع', text: 'يطلب الولي باقة لطفله، فيصلك الطلب. بعد الدفع نقداً أو بالتحويل اضغط «قبول»: تُفتح الدورات للطفل ويصله إشعار.' },
  { tag: 'الاختبارات', img: '/assets/heroes/intelligence.jpg', title: 'اختبار تقييم المستوى', text: 'في «طلبات الأولياء» أرسل للطفل اختباراً جاهزاً أو ملف PDF جديداً. صحّح الورقة بنفسك أو بالذكاء الاصطناعي، راجع العلامة، ثم اضغط «اعتماد وإرسال النتيجة للولي».' },
  { tag: 'الأشخاص', img: '/assets/heroes/teachers.jpg', title: 'المستخدمون والشركاء', text: 'ابحث عن أي حساب، افتح تقرير طفل، أنشئ حساب معلّم، أو أعطِ كلمة مرور جديدة. وفي «الشركاء» وافق على الروضات والمراكز وحدّد نسبة تخفيض الكتب.' },
  { tag: 'المتجر', img: '/assets/heroes/store-r.jpg', title: 'الكتب والطلبات', text: 'أضف الكتب وصورها وأسعارها في «الكتب والمنتجات». كل طلب جديد يظهر في «طلبات الكتب»: اتصل بالعميل، ثم غيّر الحالة إلى مؤكَّد، مشحون، ثم مُسلَّم.' },
  { tag: 'الأمان', img: '/assets/heroes/contact-r.jpg', title: 'احفظ نسخة كل أسبوع', text: 'على الخادم تُحفَظ قاعدة البيانات والملفات كل ليلة تلقائياً. انسخ هذه النسخ على حاسوبك أو قرص خارجي كل أسبوع، وأوقف الحسابات التجريبية قبل الإطلاق.' },
];

const SECTIONS: Section[] = [
  { id: 'home', icon: '🏠', title: 'الرئيسية و«ما ينتظرك» والجرس 🔔', to: '/admin',
    what: 'نقطة البداية كل يوم: قائمة بكل ما ينتظر قرارك، مع عدد كل نوع وزرّ يفتح الشاشة المعنية.',
    steps: ['افتح «الرئيسية»: كل سطر في «ما ينتظرك» مهمة (طلب باقة، طلب اختبار، ورقة للتصحيح، طلب كتب، شراكة، استشارة، رأي).', 'اضغط على السطر لتذهب مباشرة إلى العنصر.', 'الجرس 🔔 أعلى الشاشة يعرض الإشعارات الجديدة؛ والأرقام الوردية في القائمة تعني أشياء تنتظرك.'],
    tip: 'إذا كانت القائمة فارغة فكل شيء مُنجز ✨.' },
  { id: 'programs', icon: '🎯', title: 'البرامج (بطاقات الصفحة الرئيسية)', to: '/admin/programs',
    what: 'البطاقات التي تمرّ تلقائياً في قسم «برامجنا» في الصفحة الرئيسية، ولكل برنامج صفحته.',
    steps: ['اضغط «+ برنامج جديد» واكتب العنوان.', 'اضغط «✨ اكتب النصوص بالذكاء الاصطناعي» ثم راجع النص، أو اكتبه بنفسك.', 'اختر صورة من المعرض أو ارفع صورة، واختر اللون وفئة الدورات.', 'رتّب البرامج بالأسهم ▲▼، وأخفِ أي برنامج بزر «إخفاء» دون حذفه.'],
    tip: 'البطاقات تمرّ وحدها بعد وقت يكفي لقراءتها، وتتوقف عندما يضع الزائر الفأرة عليها.' },
  { id: 'courses', icon: '🎬', title: 'الدورات', to: '/admin/courses',
    what: 'دروس المنصة: فيديو، ملفات PDF، أنشطة وألعاب ذكية.',
    steps: ['اضغط «+ دورة جديدة» (فارغة أو ✨ بالذكاء الاصطناعي) واكتب الموضوع والعمر.', 'أضف الدروس: فيديو (رفع ملف أو رابط)، ملف PDF، ولعبة أو اختبار قصير.', 'اضغط «🚀 نشر الدورة» لتظهر للأطفال.'],
    tip: 'الدورة غير المنشورة لا يراها أحد: يمكنك تحضيرها بهدوء.' },
  { id: 'packs', icon: '📦', title: 'الباقات وطلبات الأولياء', to: '/admin/packages',
    what: 'الباقة تجمع دورات مادة واحدة بسعر. الولي يطلبها، وأنت تفعّلها بعد الدفع (لا دفع إلكتروني).',
    steps: ['في «الباقات» أنشئ باقة واختر دوراتها وسعرها.', 'في «الطلبات» تجد طلبات الأولياء: بعد استلام المبلغ اضغط «✓ قبول».', 'يمكنك «✕ رفض» طلب، أو «⊘ إلغاء الوصول» لباقة مفعّلة، فيصل الولي إشعار.'] },
  { id: 'tests', icon: '📝', title: 'اختبارات تقييم المستوى', to: '/admin/tests?tab=requests',
    what: 'الولي يطلب اختباراً لطفله، أنت ترسله، الطفل يجيب، ثم تصحّح وترسل العلامة من 20.',
    steps: ['في «الاختبارات ← 📥 طلبات الأولياء» اضغط «📨 إرسال اختبار».', 'اختر اختباراً جاهزاً، أو «📤 رفع PDF جديد» (اختبار ورقي): يستلم الطفل الملف، يجيب على ورقة ويرسل صورها.', 'عند وصول الورقة افتحها: اكتب العلامة بنفسك، أو اضغط «✨ تصحيح بالذكاء الاصطناعي» فيعرض جواب الطفل مقابل الجواب الصحيح لكل سؤال.', 'راجع العلامة والمستوى، اكتب ملاحظة، ثم «✓ اعتماد وإرسال النتيجة للولي».', 'يمكنك أيضاً إرسال اختبار مباشرة لأي طفل من صفحة الاختبار «📨 إرسال إلى طفل».'],
    tip: 'الذكاء الاصطناعي يقترح فقط: راجع دائماً قبل الإرسال. ضع «دليل التصحيح» في الاختبار الورقي ليكون التصحيح أدق.' },
  { id: 'users', icon: '👥', title: 'المستخدمون', to: '/admin/users',
    what: 'كل الحسابات: أولياء، أطفال، معلمون، شركاء، إدارة.',
    steps: ['ابحث بالاسم أو البريد أو الهاتف، أو صفِّ حسب النوع والولاية.', 'افتح حساب طفل لترى تقريره الكامل (الدورات، الاختبارات، الباقات).', 'أنشئ حساب معلّم أو مدير من «حساب جديد».', 'أعطِ «🔑 كلمة مرور جديدة»، أو «إيقاف الحساب» مؤقتاً.'] },
  { id: 'partners', icon: '🤝', title: 'الشركاء وتلاميذهم', to: '/admin/partners',
    what: 'الروضات والمراكز والمعلمون المستقلّون الذين يطلبون الشراكة.',
    steps: ['الطلبات الجديدة تظهر أولاً: راجع المؤسسة، حدّد نسبة تخفيض الكتب ثم «✓ اعتماد».', 'افتح الشريك لترى مجموعاته وتلاميذه وتقدّمهم.', 'يمكنك «⛔ إيقاف» الشراكة عند الحاجة.'] },
  { id: 'community', icon: '💬', title: 'الاستشارات، الآراء، الصالونات', to: '/admin/community?tab=consultations',
    what: 'التواصل مع العائلات.',
    steps: ['الاستشارات: عيّن مختصاً وحدّد موعداً، فيصل الولي إشعار.', 'آراء الأولياء: اضغط «✓ نشر» على الآراء المناسبة لتظهر في صفحة «آراء الأولياء» والصفحة الرئيسية.', 'الصالونات: أضف الفعاليات والورشات مع التاريخ والولاية.'] },
  { id: 'store', icon: '🧾', title: 'المتجر وطلبات الكتب', to: '/admin/orders',
    what: 'الكتب والبطاقات والمعلقات، والطلبات بالدفع عند الاستلام.',
    steps: ['في «الكتب والمنتجات» أضف المنتج: الصورة، السعر، المخزون والفئة.', 'كل طلب جديد يظهر في «طلبات الكتب ← جديدة»: اتصل بالعميل للتأكيد.', 'اضغط بالترتيب: «✔️ تأكيد الطلب» ← «🚚 تم الشحن» ← «🎁 تم التسليم». العميل يتابع طلبه ويصله إشعار.'] },
  { id: 'bi', icon: '📊', title: 'لوحة القيادة', to: '/admin/stats',
    what: 'الأرقام المهمة: التسجيلات، النشاط، الاختبارات، المبيعات، حسب الفترة والولاية.',
    steps: ['اختر الفترة والولاية أعلى الصفحة.', 'قارن مع الفترة السابقة (الأسهم الخضراء والحمراء).', 'استعمل توزيع المستويات لاختيار الدورات التي يحتاجها الأطفال.'] },
  { id: 'video', icon: '🎬', title: 'فيديو «كيف تستعمل الموقع»',
    what: 'يظهر في الصفحة الرئيسية وفي «دليل الاستخدام». بدون فيديو منك يعرض الموقع عرضاً متحركاً جاهزاً.',
    steps: ['في أعلى هذه الصفحة: «📤 رفع فيديو» (MP4 حتى 300 ميغابايت) أو ألصق رابط يوتيوب.', 'شاهد المعاينة، ثم تحقّق من الصفحة الرئيسية.', '«↩ العودة إلى العرض المتحرك» يحذف اختيارك.'] },
  { id: 'care', icon: '🛟', title: 'التشغيل والنسخ الاحتياطي والأمان',
    what: 'ما تحتاجه لإبقاء الموقع يعمل بأمان.',
    steps: ['على الخادم (VPS): الموقع يعمل وحده ويعود بعد كل إعادة تشغيل، وتُحفَظ نسخة احتياطية كل ليلة في /var/backups/tahaddi.', 'انسخ مجلد النسخ الاحتياطية إلى حاسوبك أو قرص خارجي كل أسبوع (الأوامر في deploy/DEPLOIEMENT.md).', 'على حاسوب Windows: التشغيل بـ tahaddi-start.bat، الإيقاف بـ tahaddi-stop.bat، والنسخ الاحتياطي بـ tahaddi-backup.bat.', 'قبل الإطلاق: أوقف الحسابات التجريبية أو غيّر كلمات مرورها (المستخدمون ← 🔑).', 'الذكاء الاصطناعي يحتاج مفتاح Gemini في ملف .env؛ بدونه تعمل المنصة بنماذج جاهزة.'],
    tip: 'لا ترسل ملف .env لأي شخص: فيه مفتاح الذكاء الاصطناعي وأسرار الموقع.' },
];

export default function AdminGuide() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>('home');
  const list = useMemo(() => {
    // forgiving Arabic search: أ/إ/آ = ا, ة = ه, no diacritics, word endings ignored («نسخة» finds «النسخ»)
    const norm = (x: string) => x.replace(/[ً-ْ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
    const words = norm(q).split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/^ال/, '').slice(0, Math.max(3, w.length - 1)));
    if (!words.length) return SECTIONS;
    return SECTIONS.filter((s) => { const text = norm([s.title, s.what, ...s.steps, s.tip || ''].join(' ')); return words.every((w) => text.includes(w)); });
  }, [q]);
  return (
    <DashboardShell title="دليل الإدارة" accent="purple">
      <div className="card mb-5 bg-gradient-to-l from-violet-50 to-sky-50 flex items-start gap-3">
        <span className="text-4xl">📘</span>
        <div className="text-sm text-slate-600">
          <div className="font-black text-brand-navy text-lg">دليل استخدام فضاء الإدارة</div>
          شاهد الجولة المصوّرة (دقيقتان)، ثم ابحث عن أي شاشة لترى خطواتها. كل قسم فيه زر يفتح الشاشة مباشرة.
        </div>
      </div>

      <div className="grid xl:grid-cols-2 gap-5 mb-6">
        <div>
          <h2 className="font-black text-brand-navy mb-2">🎥 جولة في فضاء الإدارة</h2>
          <AnimatedGuide slides={ADMIN_SLIDES} />
        </div>
        <VideoManager />
      </div>

      <div className="card mb-4 flex items-center gap-3 flex-wrap">
        <input className="input flex-1 min-w-[220px]" placeholder="🔍 ابحث: باقة، اختبار، كلمة مرور، نسخة احتياطية…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button key={s.id} onClick={() => { setQ(''); setOpen(s.id); document.getElementById(`g-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
              className="chip bg-slate-100 hover:bg-violet-100 text-xs" title={s.title}>{s.icon}</button>
          ))}
        </div>
      </div>

      {list.length === 0 && <div className="card text-center text-slate-400 py-8">لا نتيجة لـ «{q}» — جرّب كلمة أخرى.</div>}
      <div className="space-y-3">
        {list.map((s) => {
          const on = open === s.id || !!q.trim();
          return (
            <div key={s.id} id={`g-${s.id}`} className="card p-0 overflow-hidden scroll-mt-24">
              <button onClick={() => setOpen(on && !q ? null : s.id)} className="w-full flex items-center gap-3 px-5 py-4 text-right hover:bg-slate-50" aria-expanded={on}>
                <span className="text-2xl">{s.icon}</span>
                <span className="flex-1"><b className="text-brand-navy text-lg">{s.title}</b><span className="block text-sm text-slate-500">{s.what}</span></span>
                <span className={`text-slate-400 transition ${on ? 'rotate-180' : ''}`}>▾</span>
              </button>
              {on && (
                <div className="px-5 pb-5">
                  <ol className="space-y-2">
                    {s.steps.map((x, i) => (
                      <li key={i} className="flex gap-3 items-start">
                        <span className="w-7 h-7 rounded-full bg-brand-purple text-white grid place-items-center font-black text-sm shrink-0">{i + 1}</span>
                        <span className="text-slate-700 leading-relaxed pt-0.5">{x}</span>
                      </li>
                    ))}
                  </ol>
                  {s.tip && <div className="mt-3 rounded-xl bg-amber-50 text-amber-800 p-3 text-sm font-bold">💡 {s.tip}</div>}
                  {s.to && <Link to={s.to} className="btn-pink text-sm mt-4 inline-flex">افتح الشاشة ←</Link>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
}

/** The «how to use the site» video shown to visitors: the built-in animation, an uploaded MP4, or a YouTube link. */
function VideoManager() {
  const { howTo, reload } = useHowTo();
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const err = (e: any) => [].concat(e?.response?.data?.message || 'خطأ').join(' • ');
  const save = async (value: string) => {
    setBusy('link'); setMsg('');
    try { await api.put('/site/admin/howto', { link: value }); setLink(''); setMsg(value ? '✓ حُفظ الفيديو' : '✓ عاد الموقع إلى العرض المتحرك'); reload(); }
    catch (e) { setMsg('✗ ' + err(e)); } finally { setBusy(''); }
  };
  const upload = async (f: File) => {
    setBusy('up'); setMsg('');
    try {
      const fd = new FormData(); fd.append('file', f);
      await api.post('/site/admin/howto/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 600000 });
      setMsg('✓ رُفع الفيديو ويظهر الآن في الموقع'); reload();
    } catch (e) { setMsg('✗ ' + err(e)); } finally { setBusy(''); }
  };
  const mode = howTo?.youtubeId ? 'يوتيوب' : howTo?.videoUrl ? 'فيديو مرفوع' : 'العرض المتحرك الجاهز';
  return (
    <div>
      <h2 className="font-black text-brand-navy mb-2">🎬 فيديو «كيف تستعمل الموقع» للزوار</h2>
      {howTo && <HowToVideo howTo={howTo} />}
      <div className="card mt-3 space-y-3">
        <div className="text-sm"><b>المعروض الآن:</b> <span className="chip bg-violet-50 text-brand-purple">{mode}</span> — في الصفحة الرئيسية و«دليل الاستخدام».</div>
        <div className="flex flex-wrap gap-2">
          <label className="btn-blue text-sm cursor-pointer">{busy === 'up' ? '… جارٍ رفع الفيديو' : '📤 رفع فيديو (MP4)'}
            <input type="file" hidden accept="video/mp4,video/webm,video/quicktime" disabled={!!busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} /></label>
          {(howTo?.youtubeId || howTo?.videoUrl) && <button onClick={() => save('')} disabled={!!busy} className="btn-ghost text-sm">↩ العودة إلى العرض المتحرك</button>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (link.trim()) save(link.trim()); }} className="flex gap-2">
          <input className="input flex-1" dir="ltr" placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={(e) => setLink(e.target.value)} />
          <button disabled={!!busy || !link.trim()} className="btn-pink text-sm disabled:opacity-50">حفظ الرابط</button>
        </form>
        {msg && <div className={`rounded-xl p-3 text-sm font-bold ${msg.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg}</div>}
      </div>
    </div>
  );
}
