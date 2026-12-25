import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { GOVERNORATES } from '../../cart';
import { InnerHero, SectionHeader } from '../../components/marketing';
import { picSet } from '../../pic';

export const CONSULT_CATS: Record<string, { label: string; emoji: string }> = {
  LEARNING: { label: 'صعوبات التعلّم', emoji: '📚' }, ATTENTION: { label: 'التركيز والانتباه', emoji: '🎯' },
  READING: { label: 'القراءة والكتابة', emoji: '📖' }, BEHAVIOR: { label: 'السلوك والانفعالات', emoji: '💗' },
  ORIENTATION: { label: 'التوجيه الدراسي', emoji: '🧭' }, SPEECH: { label: 'النطق واللغة', emoji: '🗣️' }, OTHER: { label: 'أخرى', emoji: '💬' },
};

export default function Consultations() {
  const { user } = useAuth();
  const [f, setF] = useState({ parentName: '', phone: '', email: '', region: '', childAge: 7, grade: '', category: 'ATTENTION', message: '', contactBy: 'PHONE', preferredTime: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<any>(null);
  const [mine, setMine] = useState<any[]>([]);
  const set = (k: string, v: any) => setF((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    if (!user) return;
    setF((s) => ({ ...s, parentName: s.parentName || user.fullName || '', email: s.email || (user.email?.includes('@tahaddi.kids') ? '' : user.email || '') }));
    api.get('/consultations/mine').then((r) => setMine(r.data)).catch(() => {});
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { setDone((await api.post('/consultations', { ...f, email: f.email || undefined })).data); window.scrollTo({ top: 300, behavior: 'smooth' }); }
    catch (e: any) { setErr([].concat(e?.response?.data?.message || 'تعذّر الإرسال').join(' • ')); }
    finally { setBusy(false); }
  };

  return (
    <div className="overflow-hidden">
      <InnerHero img="/assets/heroes/parents.jpg"
        title={<>الاستشارات <span className="text-brand-pink">التربوية</span></>}
        subtitle="مختصون يرافقونك في رحلة طفلك"
        desc="صعوبة في القراءة؟ تشتت في التركيز؟ سؤال حول التوجيه الدراسي؟ اطلب استشارة، وتصلك فوراً نصائح أولية من مساعد دمدوم الذكي، ثم يتصل بك مختص."
        cta={{ to: '#form', label: 'اطلب استشارة ←' }}
        trust={[{ icon: 'heart', text: 'سرية تامة' }, { icon: 'person', text: 'مختصون' }, { icon: 'bulb', text: 'نصائح فورية' }, { icon: 'chart', text: 'متابعة' }]} />

      <section className="mx-auto max-w-6xl px-4 py-12">
        <SectionHeader title="في ماذا نساعدك؟" />
        <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
          {Object.entries(CONSULT_CATS).map(([k, c]) => (
            <button key={k} onClick={() => { set('category', k); document.getElementById('form')?.scrollIntoView({ behavior: 'smooth' }); }}
              className={`tile ${f.category === k ? 'bg-pink-50 ring-2 ring-brand-pink' : 'bg-white'}`}>
              <div className="text-3xl">{c.emoji}</div><div className="font-black text-brand-navy text-sm mt-1">{c.label}</div>
            </button>
          ))}
        </div>
      </section>

      <section id="form" className="mx-auto max-w-4xl px-4 pb-14 scroll-mt-24">
        {done ? (
          <div className="card game-pop">
            <div className="flex items-center gap-4">
              <img loading="lazy" decoding="async" {...picSet('/assets/mascot/call.jpg', '80px')} alt="دمدوم" className="w-20 h-20 rounded-full object-cover ring-4 ring-pink-100" />
              <div>
                <h2 className="text-2xl font-black text-brand-navy">تم استلام طلبك ✓</h2>
                <p className="text-slate-600">رقم الاستشارة <b dir="ltr" className="text-brand-pink">{done.number}</b> — سيتصل بك مختص قريباً.</p>
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-violet-50 p-5">
              <div className="font-black text-brand-purple mb-2">💡 نصائح أولية حتى موعد الاستشارة {done.ai && <span className="chip bg-white text-xs mr-1">✨ Gemini</span>}</div>
              <ul className="space-y-2">{done.tips.map((t: string, i: number) => <li key={i} className="flex gap-2 text-slate-700"><span>✔️</span><span>{t}</span></li>)}</ul>
              <p className="text-xs text-slate-400 mt-3">هذه نصائح عامة ولا تعوّض رأي المختص أو الطبيب.</p>
            </div>
            <button onClick={() => { setDone(null); set('message', ''); }} className="btn-ghost mt-4 text-sm">طلب استشارة أخرى</button>
          </div>
        ) : (
          <form onSubmit={submit} className="card space-y-4">
            <h2 className="text-xl font-black text-brand-navy">📝 استمارة طلب استشارة</h2>
            {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className="label">اسم الولي *</label><input className="input" required minLength={3} value={f.parentName} onChange={(e) => set('parentName', e.target.value)} /></div>
              <div><label className="label">الهاتف *</label><input className="input" dir="ltr" required pattern="\+?[0-9 ]{8,15}" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
              <div><label className="label">الولاية *</label><select className="input" required value={f.region} onChange={(e) => set('region', e.target.value)}><option value="">— اختر —</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select></div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className="label">عمر الطفل *</label><input type="number" min={2} max={18} className="input" value={f.childAge} onChange={(e) => set('childAge', +e.target.value)} /></div>
              <div><label className="label">السنة الدراسية</label><input className="input" placeholder="مثال: السنة الثانية" value={f.grade} onChange={(e) => set('grade', e.target.value)} /></div>
              <div><label className="label">المجال *</label><select className="input" value={f.category} onChange={(e) => set('category', e.target.value)}>{Object.entries(CONSULT_CATS).map(([k, c]) => <option key={k} value={k}>{c.emoji} {c.label}</option>)}</select></div>
            </div>
            <div><label className="label">صِف الحالة *</label><textarea className="input" rows={4} required minLength={15} maxLength={2000} placeholder="ماذا لاحظت؟ منذ متى؟ في أي مواقف؟" value={f.message} onChange={(e) => set('message', e.target.value)} /></div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className="label">التواصل عبر</label><select className="input" value={f.contactBy} onChange={(e) => set('contactBy', e.target.value)}><option value="PHONE">📞 الهاتف</option><option value="WHATSAPP">💬 واتساب</option><option value="EMAIL">✉️ البريد</option></select></div>
              <div><label className="label">الوقت المناسب</label><input className="input" placeholder="مثال: بعد الخامسة مساءً" value={f.preferredTime} onChange={(e) => set('preferredTime', e.target.value)} /></div>
              <div><label className="label">البريد (اختياري)</label><input type="email" dir="ltr" className="input" value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
            </div>
            <button disabled={busy} className="btn-pink w-full text-lg">{busy ? '✨ دمدوم يقرأ طلبك…' : 'أرسل طلب الاستشارة'}</button>
            <p className="text-xs text-slate-400 text-center">نستعمل هذه المعلومات فقط لمتابعة طلبك وتحسين خدماتنا، ولا نشاركها مع أي طرف.</p>
          </form>
        )}

        {mine.length > 0 && (
          <div className="mt-8">
            <h3 className="font-black text-brand-navy mb-2">استشاراتي</h3>
            <div className="space-y-2">{mine.map((c) => (
              <div key={c.id} className="card flex flex-wrap items-center gap-3 text-sm">
                <b dir="ltr">{c.number}</b><span>{CONSULT_CATS[c.category]?.emoji} {CONSULT_CATS[c.category]?.label}</span>
                <span className="text-slate-400">{new Date(c.createdAt).toLocaleDateString('ar-TN')}</span>
                <span className="chip bg-slate-100 text-xs mr-auto">{({ NEW: 'جديدة', SCHEDULED: 'موعد محدد', DONE: 'تمت', CLOSED: 'مغلقة' } as any)[c.status]}</span>
                {c.scheduledAt && <span className="text-xs text-brand-blue">📅 {new Date(c.scheduledAt).toLocaleString('ar-TN', { dateStyle: 'short', timeStyle: 'short' })}</span>}
              </div>
            ))}</div>
          </div>
        )}
      </section>
    </div>
  );
}
