import { Link } from 'react-router-dom';
import { SectionHeader, IconCard, Testimonials, CtaBanner } from '../../components/marketing';
import { Mascot } from '../../components/Mascot';

const values = [
  { emoji: '💗', label: 'المتعة' },
  { emoji: '🤝', label: 'الاحترام' },
  { emoji: '💡', label: 'الإبداع' },
  { emoji: '🛡️', label: 'الجودة' },
  { emoji: '⭐', label: 'تمكين الطفل' },
];

const stats = [
  { emoji: '🧒', n: '+120,000', l: 'طفل مستفيد' },
  { emoji: '📕', n: '+50', l: 'كتاب تعليمي' },
  { emoji: '🖼️', n: '+80', l: 'معلقة تعليمية' },
  { emoji: '🃏', n: '+100', l: 'بطاقة تعليمية' },
  { emoji: '🌍', n: '+15', l: 'دولة عربية' },
];

const whyUs = [
  { emoji: '💗', title: 'محتوى ممتع وجذاب للأطفال', sub: '' },
  { emoji: '🎯', title: 'مبني على أسس تعليمية صحيحة', sub: '' },
  { emoji: '📚', title: 'تنوع في الكتب والمعلقات والبطاقات', sub: '' },
  { emoji: '🧠', title: 'تنمية شاملة (قراءة - تفكير - تركيز)', sub: '' },
  { emoji: '💻', title: 'يدعم التعلم الذاتي والمنزلي', sub: '' },
  { emoji: '👨‍👩‍👧', title: 'مناسب للأهل والمعلمين', sub: '' },
];

const damdoomBubbles = ['صديق الأطفال في كل مكان', 'يجعل التعلم ممتعاً', 'يشجع على القراءة والتفكير', 'يشارك في الكتب والأنشطة والمعلقات'];

const testimonials = [
  { name: 'أم محمد - السعودية', text: 'أطفالي أصبحوا يحبون القراءة بفضل أسلوب دمدوم الممتع.' },
  { name: 'أب أحمد - الإمارات', text: 'الكتب والمعلقات رائعة، والتصميم جذاب جداً للأطفال.' },
  { name: 'أم فاطمة - مصر', text: 'أفضل محتوى تعليمي شاهدناه لأطفالنا، ممتع ومفيد.' },
];

export default function About() {
  return (
    <div className="overflow-hidden">
      <section className="relative bg-gradient-to-b from-sky-100 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black text-brand-pink">من نحن ؟</h1>
            <p className="mt-2 text-2xl font-black text-brand-ink">أكاديمية تحدي للأطفال</p>
            <p className="text-sm font-bold text-brand-blue">TAHADDI Academy Kids</p>
            <p className="mt-4 text-lg text-slate-600 leading-relaxed">نؤمن أن كل طفل قادر على التعلم .. عندما يكون ممتعاً !</p>
          </div>
          <div className="grid place-items-center"><Mascot size={200} /></div>
        </div>
      </section>

      {/* STORY */}
      <section className="mx-auto max-w-7xl px-4 py-12 grid md:grid-cols-2 gap-8 items-center">
        <div>
          <h2 className="text-2xl font-black text-brand-pink">📖 قصتنا</h2>
          <p className="mt-3 text-slate-600 leading-relaxed">بدأت أكاديمية تحدي من حلم بسيط... أن نجعل تعلم القراءة واللغة العربية والتنمية الذهنية رحلة ممتعة لكل طفل في العالم العربي.</p>
          <p className="mt-3 text-slate-600 leading-relaxed">من خلال شخصية دمدوم العالمية، صممنا محتوى تعليمياً ممتعاً يجمع بين القصص، الألعاب، الأنشطة، والوسائل البصرية، لنزرع في قلوب أطفالنا حب التعلم والثقة بالنفس، ونساعدهم على بناء أساس قوي لمستقبل مشرق.</p>
          <button className="btn-pink mt-5">▶ شاهد قصتنا</button>
        </div>
        <div className="relative grid place-items-center">
          <div className="bg-gradient-to-br from-sky-100 to-pink-100 rounded-[2rem] p-8 shadow-card grid place-items-center">
            <Mascot size={160} />
            <div className="absolute -bottom-3 right-6 bg-brand-yellow text-brand-ink font-black rounded-2xl px-4 py-2 shadow-soft -rotate-3">معاً نصنع المستقبل لأطفالنا!</div>
          </div>
        </div>
      </section>

      {/* VISION / MISSION / VALUES */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="card bg-green-50">
            <h3 className="font-black text-xl text-brand-green">🔭 رؤيتنا</h3>
            <p className="text-slate-600 mt-2 text-sm leading-relaxed">أن نكون المنصة التعليمية الأولى للأطفال في العالم العربي، في مجال القراءة وتنمية المهارات.</p>
          </div>
          <div className="card bg-blue-50">
            <h3 className="font-black text-xl text-brand-blue">🎯 رسالتنا</h3>
            <p className="text-slate-600 mt-2 text-sm leading-relaxed">تقديم محتوى تعليمي مبتكر وممتع يساعد الأطفال على التعلم بسهولة وبناء مهاراتهم بثقة وسعادة.</p>
          </div>
          <div className="card bg-pink-50">
            <h3 className="font-black text-xl text-brand-pink">💎 قيمنا</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {values.map((v) => <span key={v.label} className="chip bg-white text-slate-700 text-sm">{v.emoji} {v.label}</span>)}
            </div>
          </div>
        </div>
      </section>

      {/* DAMDOOM */}
      <section className="bg-gradient-to-b from-amber-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4 grid md:grid-cols-2 gap-8 items-center">
          <div className="grid place-items-center"><Mascot size={170} /></div>
          <div>
            <h2 className="text-2xl font-black text-brand-ink">من هو دمدوم ؟</h2>
            <p className="mt-3 text-slate-600 leading-relaxed">دمدوم هو شخصية مرحة ومحبوبة ترافق الأطفال في رحلتهم التعليمية، ويحوّل المفاهيم الصعبة إلى مغامرات ممتعة وسهلة الفهم.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {damdoomBubbles.map((b) => <span key={b} className="chip bg-white shadow-soft text-slate-700 text-sm">{b}</span>)}
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {stats.map((s) => (
            <div key={s.l} className="card text-center">
              <div className="text-2xl">{s.emoji}</div>
              <div className="text-2xl font-black text-brand-pink mt-1">{s.n}</div>
              <div className="text-xs text-slate-500 mt-1">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* WHY US */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="⭐ لماذا تختار أكاديمية تحدي ؟" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {whyUs.map((w) => <IconCard key={w.title} {...w} />)}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeader title="ماذا يقول أولياء الأمور ؟ ♥" />
          <Testimonials items={testimonials} />
        </div>
      </section>

      <CtaBanner title="انضم إلى عالم تحدي اليوم !" subtitle="اجعل التعلم رحلة ممتعة لطفلك." to="/store" label="تسوق الآن 🛒" />
    </div>
  );
}
