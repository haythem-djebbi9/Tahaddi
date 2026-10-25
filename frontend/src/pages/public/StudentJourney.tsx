import { SectionHeader, IconCard, CtaBanner, HeroArt } from '../../components/marketing';

const steps = [
  { n: 1, title: 'يدخل التلميذ إلى حسابه', emoji: '🔐' },
  { n: 2, title: 'يختار حسابه', emoji: '🧒' },
  { n: 3, title: 'يصل إلى عالمه التعليمي الخاص', emoji: '🌍' },
  { n: 4, title: 'يختار البرنامج أو الدرس ويبدأ التعلم', emoji: '📚' },
  { n: 5, title: 'يلعب ويحل التحديات التفاعلية', emoji: '🎮' },
  { n: 6, title: 'يجمع النقاط والجوائز ويتابع تقدمه', emoji: '🏆' },
];

const features = [
  { emoji: '▶️', title: 'دروسي', sub: 'دروس تُقدّم بأسلوب ممتع بالفيديو والأنشطة والأسئلة.', color: 'bg-pink-50' },
  { emoji: '🎮', title: 'الألعاب والتحديات', sub: 'ألعاب تعليمية ممتعة لتطبيق ما يتعلمه وجمع النقاط.', color: 'bg-amber-50' },
  { emoji: '📚', title: 'الكتب الرقمية', sub: 'مجموعة كبيرة من الكتب التفاعلية للقراءة داخل المنصة.', color: 'bg-blue-50' },
  { emoji: '🃏', title: 'المعلقات والبطاقات', sub: 'ملصقات وبطاقات جميلة لتثبيت الحروف والكلمات والمفاهيم.', color: 'bg-green-50' },
  { emoji: '🏆', title: 'الجوائز والمكافآت', sub: 'يجمع الطفل النقاط ويحصل على مكافآت وشهادات إنجاز.', color: 'bg-purple-50' },
  { emoji: '📊', title: 'تقدمي', sub: 'يتابع الطفل رحلته ومستواه وإنجازاته بطريقة واضحة ومشجعة.', color: 'bg-sky-50' },
];

export default function StudentJourney() {
  return (
    <div className="overflow-hidden">
      <section className="relative bg-gradient-to-b from-sky-100 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black text-brand-pink">رحلة التلميذ</h1>
            <p className="mt-2 text-2xl font-black text-brand-ink">داخل المنصة التعليمية</p>
            <p className="mt-3 text-lg text-slate-600">عالم كامل من التعلم الممتع ينتظر طفلك !</p>
            <div className="mt-5 flex flex-wrap gap-2 justify-center md:justify-start text-sm font-bold">
              <span className="chip bg-white shadow-soft text-brand-pink">دروس تفاعلية</span>
              <span className="chip bg-white shadow-soft text-brand-blue">ألعاب تعليمية</span>
              <span className="chip bg-white shadow-soft text-brand-purple">كتب رقمية</span>
              <span className="chip bg-white shadow-soft text-amber-600">تحديات وجوائز</span>
            </div>
          </div>
          <HeroArt src="/assets/hero-journey.jpg" alt="رحلة التلميذ" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader title="كيف يبدأ طفلك رحلته ؟" />
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {steps.map((s) => (
            <div key={s.n} className="card text-center">
              <div className="mx-auto w-9 h-9 grid place-items-center rounded-full bg-brand-pink text-white font-black mb-2">{s.n}</div>
              <div className="text-3xl mb-1">{s.emoji}</div>
              <div className="font-bold text-sm text-brand-ink leading-snug">{s.title}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gradient-to-b from-pink-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="ماذا يجد التلميذ داخل المنصة ؟" subtitle="كل ما يحتاجه الطفل في مكان واحد ... بطريقة ممتعة وتفاعلية !" />
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((f) => <IconCard key={f.title} {...f} />)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="card bg-gradient-to-l from-purple-100 to-pink-100 text-center">
          <h2 className="text-2xl md:text-3xl font-black text-brand-ink">منصة مصممة خصيصاً للأطفال</h2>
          <p className="mt-2 text-slate-600 max-w-2xl mx-auto">تجمع بين التعليم واللعب والقراءة والتحفيز لتجعل التعلّم عادة جميلة في حياة طفلك.</p>
          <div className="mt-5 flex flex-wrap gap-2 justify-center text-sm font-bold">
            <span className="chip bg-white">💗 محتوى آمن</span>
            <span className="chip bg-white">👍 سهل الاستخدام</span>
            <span className="chip bg-white">🎮 ممتع وتفاعلي</span>
            <span className="chip bg-white">⭐ ينمي مهارات طفلك</span>
          </div>
        </div>
      </section>

      <CtaBanner title="ابدأ رحلة طفلك التعليمية الآن !" subtitle="سجّل في أكاديمية تحدي ودعه يعيش تجربة تعلم ممتعة ومختلفة." to="/login" label="دخول التلميذ إلى المنصة ←" />
    </div>
  );
}
