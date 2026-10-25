import { useState } from 'react';
import { Mascot } from '../../components/Mascot';
import { SectionHeader } from '../../components/marketing';

const methods = [
  { emoji: '🎧', title: 'دعم سريع ومتجاوب', color: 'bg-pink-50' },
  { emoji: '💬', title: 'مراسلة عبر واتساب', color: 'bg-green-50' },
  { emoji: '📞', title: 'اتصال مباشر', color: 'bg-blue-50' },
  { emoji: '✉️', title: 'البريد الإلكتروني', color: 'bg-amber-50' },
  { emoji: '📍', title: 'موقعنا في تونس', color: 'bg-rose-50' },
  { emoji: '🕐', title: 'أوقات العمل', color: 'bg-purple-50' },
];

const info = [
  { emoji: '💬', title: 'واتساب', value: '20 993 843' },
  { emoji: '📞', title: 'هاتف', value: '52 524 028 / 20 993 843' },
  { emoji: '✉️', title: 'البريد الإلكتروني', value: 'info@tahaddikids.com' },
  { emoji: '📍', title: 'موقعنا', value: 'تونس' },
  { emoji: '🕐', title: 'أوقات العمل', value: 'من الإثنين إلى السبت — 09:00 إلى 17:00' },
];

const quick = [
  { q: 'ما هي طرق الدفع المتاحة ؟', a: 'نوفر وسائل دفع متعددة وآمنة حسب بلدك.' },
  { q: 'كم تستغرق مدة التوصيل ؟', a: 'تختلف حسب البلد، وعادة من 3 إلى 7 أيام عمل.' },
  { q: 'هل يمكن طلب عرض سعر للمؤسسات ؟', a: 'نعم، تواصل معنا لنوفر لك باقة مخصصة للمدارس والمؤسسات.' },
];

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [open, setOpen] = useState(-1);

  return (
    <div className="overflow-hidden">
      <section className="relative bg-gradient-to-b from-sky-100 to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-6 items-center">
          <div className="text-center md:text-right">
            <h1 className="text-4xl md:text-5xl font-black text-brand-pink">تواصل معنا</h1>
            <p className="mt-2 text-2xl font-black text-brand-ink">نحن دائماً هنا لمساعدتكم !</p>
            <p className="mt-4 text-slate-600 leading-relaxed">لأي سؤال، استفسار أو طلب مخصص، فريقنا جاهز للرد عليكم في أقرب وقت ممكن.</p>
          </div>
          <div className="grid place-items-center"><Mascot size={160} /></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 -mt-4 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {methods.map((m) => (
            <div key={m.title} className={`rounded-2xl p-4 text-center shadow-soft ${m.color}`}>
              <div className="text-3xl mb-1">{m.emoji}</div>
              <div className="text-xs font-bold text-slate-700">{m.title}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 grid md:grid-cols-2 gap-8">
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="card space-y-4">
          <h2 className="text-2xl font-black text-brand-pink">أرسل لنا رسالة</h2>
          <p className="text-sm text-slate-500">أخبرنا كيف يمكننا مساعدتك وسنعود إليك في أقرب وقت.</p>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">الاسم الكامل *</label><input className="input" required /></div>
            <div><label className="label">رقم الهاتف</label><input className="input" placeholder="+216" /></div>
          </div>
          <div><label className="label">البريد الإلكتروني *</label><input type="email" className="input" required /></div>
          <div>
            <label className="label">نوع الاستفسار *</label>
            <select className="input" required defaultValue="">
              <option value="" disabled>اختر نوع الاستفسار</option>
              <option>البرامج التعليمية</option><option>المنصة الرقمية</option>
              <option>الاشتراك والدفع</option><option>المتجر</option><option>أخرى</option>
            </select>
          </div>
          <div><label className="label">رسالتك *</label><textarea className="input" rows={4} required /></div>
          <button className="btn-pink w-full">{sent ? '✓ تم إرسال الرسالة' : 'إرسال الرسالة ←'}</button>
        </form>

        <div className="space-y-4">
          <h2 className="text-2xl font-black text-brand-ink">معلومات التواصل</h2>
          {info.map((it) => (
            <div key={it.title} className="card flex items-center gap-4 py-4">
              <span className="text-2xl">{it.emoji}</span>
              <div><div className="font-black text-brand-ink text-sm">{it.title}</div><div className="text-slate-600 text-sm">{it.value}</div></div>
            </div>
          ))}
          <div className="card p-0 overflow-hidden">
            <div className="bg-gradient-to-br from-green-100 to-sky-100 h-48 grid place-items-center text-slate-500 font-bold">
              📍 تونس — Tahaddi Academy Kids
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-14">
        <SectionHeader title="💡 أسئلة سريعة" subtitle="قد تجد إجابة سريعة هنا" />
        <div className="space-y-3">
          {quick.map((it, i) => (
            <div key={i} className="bg-white rounded-2xl shadow-soft overflow-hidden">
              <button onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex items-center justify-between gap-3 p-4 text-right font-black text-brand-ink">
                <span>{it.q}</span>
                <span className={`shrink-0 w-7 h-7 grid place-items-center rounded-full ${open === i ? 'bg-brand-pink text-white' : 'bg-slate-100 text-slate-500'}`}>{open === i ? '−' : '+'}</span>
              </button>
              {open === i && <div className="px-4 pb-4 text-slate-600 text-sm">{it.a}</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden bg-gradient-to-b from-sky-200 to-green-200">
        <div className="relative z-10 mx-auto max-w-3xl px-4 py-14 text-center">
          <div className="flex justify-center mb-3"><Mascot size={80} /></div>
          <h2 className="text-2xl md:text-3xl font-black text-brand-ink">نحن هنا من أجل أطفالنا ...</h2>
          <p className="mt-1 text-xl font-black text-brand-pink">لنصنع معاً مستقبلاً أفضل !</p>
        </div>
      </section>
    </div>
  );
}
