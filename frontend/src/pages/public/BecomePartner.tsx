import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, PARTNER_KINDS } from '../../api';
import { useAuth } from '../../auth';
import { GOVERNORATES } from '../../cart';
import { InnerHero, SectionHeader, IconCard, StepsRow, CtaBanner } from '../../components/marketing';

const BENEFITS = [
  { emoji: '👥', title: 'مجموعاتك الخاصة', sub: 'أنشئ أقسامك ومجموعاتك وأضف تلاميذك برمز انضمام أو بحسابات جاهزة' },
  { emoji: '🎬', title: 'دوراتك على منصتنا', sub: 'أنشئ دروسك بالفيديو والـ PDF والألعاب الذكية لمجموعاتك فقط' },
  { emoji: '📚', title: 'تخفيضات على الكتب', sub: 'اطلب كتب ومعلقات تحدي لمجموعتك بسعر الشريك' },
  { emoji: '📊', title: 'متابعة التقدّم', sub: 'نسبة تقدّم كل تلميذ في كل دورة، في لوحة واحدة' },
  { emoji: '🤖', title: 'أدوات الذكاء الاصطناعي', sub: 'اختبارات وألعاب وأوراق عمل يصنعها Gemini من دروسك' },
  { emoji: '🗺️', title: 'حضور في ولايتك', sub: 'تظهر في دليل شركاء تحدي في صفحة الولايات' },
];

const STEPS = [
  { n: 1, title: 'قدّم طلبك', sub: 'املأ الاستمارة: حسابك يُنشأ فوراً' },
  { n: 2, title: 'موافقة الإدارة', sub: 'نراجع الطلب ونحدد نسبة تخفيضك' },
  { n: 3, title: 'أنشئ مجموعاتك', sub: 'أضف تلاميذك أو شارك رمز الانضمام' },
  { n: 4, title: 'درّس واطلب الكتب', sub: 'دوراتك لمجموعاتك + كتب بسعر الشريك' },
];

export default function BecomePartner() {
  const nav = useNavigate();
  const { login, user } = useAuth();
  const [f, setF] = useState({ fullName: '', email: '', password: '', phone: '', organization: '', kind: 'TEACHER', region: '', city: '', bio: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api.post('/partners/apply', f);
      await login(f.email, f.password);
      nav('/partner');
    } catch (e: any) {
      setErr([].concat(e?.response?.data?.message || 'تعذّر إرسال الطلب').join(' • '));
    } finally { setBusy(false); }
  };

  return (
    <div className="overflow-hidden">
      <InnerHero img="/assets/heroes/teachers.jpg"
        title={<>كن <span className="text-brand-pink">شريكاً</span> لتحدي</>}
        subtitle="للمعلمين والروضات والمراكز والمدارس"
        desc="أنشئ مجموعاتك على منصة تحدي، قدّم دوراتك لتلاميذك، واطلب كتب تحدي لمجموعتك بتخفيض الشريك — مع متابعة تقدّم كل طفل."
        cta={{ to: '#apply', label: 'قدّم طلب الشراكة ←' }}
        trust={[{ icon: 'people', text: 'مجموعات' }, { icon: 'play', text: 'دوراتك' }, { icon: 'book', text: 'تخفيض الكتب' }, { icon: 'chart', text: 'متابعة' }]} />

      <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHeader title="ماذا يحصل عليه الشريك؟" subtitle="كل ما تحتاجه لتدريس مجموعتك بطريقة حديثة وممتعة" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {BENEFITS.map((b, i) => <IconCard key={b.title} {...b} index={i} />)}
        </div>
      </section>

      <section className="bg-sky-50 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <SectionHeader title="كيف تصبح شريكاً؟" subtitle="أربع خطوات بسيطة" />
          <div className="pt-6"><StepsRow steps={STEPS} /></div>
        </div>
      </section>

      <section id="apply" className="mx-auto max-w-3xl px-4 py-14 scroll-mt-24">
        <SectionHeader title="استمارة طلب الشراكة" subtitle="يُنشأ حسابك فوراً، وتُفعَّل المجموعات والتخفيض بعد موافقة الإدارة" />
        {user ? (
          <div className="card text-center">
            {user.role === 'PARTNER'
              ? <Link to="/partner" className="btn-pink">أنت شريك بالفعل — اذهب إلى لوحتك ←</Link>
              : <p className="text-slate-600">أنت مسجّل بحساب آخر. سجّل الخروج لتقديم طلب شراكة بحساب جديد.</p>}
          </div>
        ) : (
          <form onSubmit={submit} className="card space-y-4">
            {err && <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className="label">الاسم واللقب *</label><input className="input" required minLength={3} value={f.fullName} onChange={(e) => set('fullName', e.target.value)} /></div>
              <div><label className="label">رقم الهاتف *</label><input className="input" dir="ltr" required pattern="\+?[0-9 ]{8,15}" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
              <div><label className="label">البريد الإلكتروني *</label><input type="email" dir="ltr" className="input" required value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
              <div><label className="label">كلمة المرور *</label><input type="password" className="input" required minLength={6} value={f.password} onChange={(e) => set('password', e.target.value)} /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className="label">اسم المؤسسة أو القسم *</label><input className="input" required minLength={2} placeholder="مثال: روضة النجاح" value={f.organization} onChange={(e) => set('organization', e.target.value)} /></div>
              <div><label className="label">الصفة *</label>
                <select className="input" value={f.kind} onChange={(e) => set('kind', e.target.value)}>{Object.entries(PARTNER_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <div><label className="label">الولاية *</label>
                <select className="input" required value={f.region} onChange={(e) => set('region', e.target.value)}><option value="">— اختر —</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select></div>
              <div><label className="label">المدينة</label><input className="input" value={f.city} onChange={(e) => set('city', e.target.value)} /></div>
            </div>
            <div><label className="label">نبذة قصيرة (اختياري)</label><textarea className="input" rows={3} maxLength={600} placeholder="عدد التلاميذ، المستويات، ما تريد تقديمه على المنصة…" value={f.bio} onChange={(e) => set('bio', e.target.value)} /></div>
            <button disabled={busy} className="btn-pink w-full text-lg">{busy ? 'يرسل…' : 'أرسل طلب الشراكة ←'}</button>
          </form>
        )}
      </section>

      <CtaBanner title="أسئلة عن الشراكة؟" subtitle="فريقنا يرافقك في إنشاء مجموعاتك الأولى" to="/contact" label="تواصل معنا ←" />
    </div>
  );
}
