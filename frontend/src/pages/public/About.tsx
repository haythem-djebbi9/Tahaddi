import { Mascot } from '../../components/Mascot';

const stats = [
  { n: '+120,000', l: 'طفل مستفيد' },
  { n: '+50', l: 'كتاب تعليمي' },
  { n: '+80', l: 'معلقة تعليمية' },
  { n: '+100', l: 'بطاقة تعليمية' },
  { n: '+15', l: 'دولة عربية' },
];

export default function About() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="text-center mb-10">
        <div className="flex justify-center mb-3"><Mascot size={110} /></div>
        <h1 className="section-title text-brand-pink">من نحن ؟</h1>
        <p className="text-slate-600 mt-2 text-lg">أكاديمية تحدي للأطفال — نؤمن أن كل طفل قادر على التعلم عندما يكون ممتعاً!</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-12">
        <div className="card bg-green-50">
          <h3 className="font-black text-xl text-brand-green">🔭 رؤيتنا</h3>
          <p className="text-slate-600 mt-2 text-sm">أن نكون المنصة التعليمية الأولى للأطفال في العالم العربي في مجال القراءة وتنمية المهارات.</p>
        </div>
        <div className="card bg-blue-50">
          <h3 className="font-black text-xl text-brand-blue">🎯 رسالتنا</h3>
          <p className="text-slate-600 mt-2 text-sm">تقديم محتوى تعليمي مبتكر وممتع يساعد الأطفال على التعلم بسهولة وبناء مهاراتهم بثقة وسعادة.</p>
        </div>
        <div className="card bg-pink-50">
          <h3 className="font-black text-xl text-brand-pink">💎 قيمنا</h3>
          <p className="text-slate-600 mt-2 text-sm">المتعة • الاحترام • الإبداع • الجودة • تمكين الطفل.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {stats.map((s) => (
          <div key={s.l} className="card text-center">
            <div className="text-2xl font-black text-brand-pink">{s.n}</div>
            <div className="text-xs text-slate-500 mt-1">{s.l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
