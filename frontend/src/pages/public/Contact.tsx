import { useState } from 'react';

export default function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="text-center mb-8">
        <h1 className="section-title text-brand-pink">تواصل معنا</h1>
        <p className="text-slate-600 mt-2">نحن دائماً هنا لمساعدتكم !</p>
      </div>
      <div className="grid md:grid-cols-2 gap-8">
        <form
          onSubmit={(e) => { e.preventDefault(); setSent(true); }}
          className="card space-y-4"
        >
          <h2 className="text-xl font-black text-brand-pink">أرسل لنا رسالة</h2>
          <div>
            <label className="label">الاسم الكامل *</label>
            <input className="input" required placeholder="اسمك" />
          </div>
          <div>
            <label className="label">البريد الإلكتروني *</label>
            <input type="email" className="input" required placeholder="you@email.com" />
          </div>
          <div>
            <label className="label">رسالتك *</label>
            <textarea className="input" rows={4} required placeholder="كيف يمكننا مساعدتك؟" />
          </div>
          <button className="btn-pink w-full">{sent ? '✓ تم الإرسال' : 'إرسال الرسالة'}</button>
        </form>
        <div className="space-y-4">
          <div className="card flex items-center gap-4"><span className="text-3xl">💬</span><div><div className="font-black">واتساب</div><div className="text-slate-600 text-sm">20 993 843</div></div></div>
          <div className="card flex items-center gap-4"><span className="text-3xl">📞</span><div><div className="font-black">هاتف</div><div className="text-slate-600 text-sm">52 524 028 / 20 993 843</div></div></div>
          <div className="card flex items-center gap-4"><span className="text-3xl">✉️</span><div><div className="font-black">البريد الإلكتروني</div><div className="text-slate-600 text-sm">info@tahaddikids.com</div></div></div>
          <div className="card flex items-center gap-4"><span className="text-3xl">📍</span><div><div className="font-black">موقعنا</div><div className="text-slate-600 text-sm">تونس</div></div></div>
          <div className="card flex items-center gap-4"><span className="text-3xl">🕐</span><div><div className="font-black">أوقات العمل</div><div className="text-slate-600 text-sm">الإثنين إلى السبت — 09:00 إلى 17:00</div></div></div>
        </div>
      </div>
    </div>
  );
}
