import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, PROGRAM_LABELS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { GOVERNORATES, money, ORDER_STATUS } from '../../cart';
import { useAuth } from '../../auth';

const ROLES = [
  { k: '', label: 'الكل', emoji: '👥' },
  { k: 'STUDENT', label: 'التلاميذ', emoji: '🧒' },
  { k: 'PARENT', label: 'الأولياء', emoji: '👨‍👩‍👧' },
  { k: 'PARTNER', label: 'الشركاء', emoji: '🤝' },
  { k: 'TEACHER', label: 'المعلمون', emoji: '👩‍🏫' },
  { k: 'ADMIN', label: 'الإدارة', emoji: '🛡️' },
];
const ROLE_ONE: Record<string, string> = { STUDENT: 'تلميذ', PARENT: 'ولي أمر', PARTNER: 'شريك', TEACHER: 'معلم', ADMIN: 'مدير' };
const ROLE_EMOJI: Record<string, string> = { STUDENT: '🧒', PARENT: '👨‍👩‍👧', PARTNER: '🤝', TEACHER: '👩‍🏫', ADMIN: '🛡️' };
const ROLE_CLS: Record<string, string> = {
  STUDENT: 'bg-purple-100 text-purple-700', PARENT: 'bg-pink-100 text-pink-700', PARTNER: 'bg-sky-100 text-sky-700',
  TEACHER: 'bg-blue-100 text-blue-700', ADMIN: 'bg-slate-800 text-white',
};
const PACK_STATUS: Record<string, string> = { PENDING: '⏳ بانتظار الموافقة', APPROVED: '✅ مفعّلة', REJECTED: '❌ مرفوضة', REVOKED: '⏸️ موقوفة' };
const TEST_STATUS: Record<string, string> = { SUBMITTED: '⏳ بانتظار التصحيح', GRADED: '🤖 صحّحها الذكاء الاصطناعي', REVIEWED: '✅ راجعتها الإدارة' };
const date = (d?: string) => (d ? new Date(d).toLocaleDateString('ar-TN') : '—');

export default function AdminUsers() {
  const [params, setParams] = useSearchParams();
  const role = params.get('role') || '';
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [region, setRegion] = useState('');
  const [active, setActive] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [open, setOpen] = useState<string | null>(params.get('id'));
  const [creating, setCreatingState] = useState(params.get('new') === '1');
  const setCreating = (on: boolean) => { setCreatingState(on); if (!on && params.get('new')) { const p = new URLSearchParams(params); p.delete('new'); setParams(p, { replace: true }); } };

  useEffect(() => { const t = setTimeout(() => setTerm(q), 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setPage(1); }, [role, term, region, active]);
  const load = () => api.get('/admin/users', { params: { role: role || undefined, q: term || undefined, region: region || undefined, active: active || undefined, page } })
    .then((r) => setData(r.data)).catch(() => setData({ items: [], total: 0, pages: 1, byRole: {} }));
  useEffect(() => { load(); }, [role, term, region, active, page]);

  const setRole = (k: string) => { const p = new URLSearchParams(params); if (k) p.set('role', k); else p.delete('role'); setParams(p, { replace: true }); };
  const all = Object.values(data?.byRole || {}).reduce((a: number, b: any) => a + Number(b), 0) as number;

  return (
    <DashboardShell title="المستخدمون" accent="purple"
      right={<button onClick={() => setCreating(true)} className="bg-white text-brand-purple rounded-full px-4 py-1.5 text-sm font-black">+ حساب جديد</button>}>
      {/* role tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 mb-4 scrollbar-thin">
        {ROLES.map((r) => {
          const n = r.k ? data?.byRole?.[r.k] || 0 : all;
          return (
            <button key={r.k} onClick={() => setRole(r.k)}
              className={`shrink-0 rounded-2xl px-4 py-2.5 text-right transition ${role === r.k ? 'bg-brand-navy text-white shadow-soft' : 'bg-white text-slate-600 border border-slate-100 hover:border-slate-200'}`}>
              <div className="text-sm font-black">{r.emoji} {r.label}</div>
              <div className={`text-xs ${role === r.k ? 'text-white/80' : 'text-slate-400'}`}>{n} حساب</div>
            </button>
          );
        })}
      </div>

      {/* filters */}
      <div className="card mb-4 flex flex-wrap gap-2 items-center">
        <input className="input flex-1 min-w-[220px]" placeholder="🔎 ابحث بالاسم أو البريد أو المعرّف أو الهاتف…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">كل الولايات</option>
          {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select className="input w-auto" value={active} onChange={(e) => setActive(e.target.value)}>
          <option value="">نشطة وموقوفة</option>
          <option value="true">النشطة فقط</option>
          <option value="false">الموقوفة فقط</option>
        </select>
      </div>

      {/* list */}
      <div className="card p-0 overflow-hidden">
        {!data && <div className="p-8 text-center text-slate-400">تحميل…</div>}
        {data && data.items.length === 0 && <div className="p-10 text-center text-slate-400">لا حسابات مطابقة.</div>}
        {data?.items.map((u: any) => (
          <button key={u.id} onClick={() => setOpen(u.id)} className="w-full text-right px-4 py-3 border-b border-slate-50 hover:bg-slate-50 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-slate-100 grid place-items-center text-xl shrink-0">{ROLE_EMOJI[u.role]}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-brand-ink">{u.fullName}</span>
                <span className={`chip text-[11px] ${ROLE_CLS[u.role]}`}>{ROLE_ONE[u.role]}</span>
                {!u.active && <span className="chip text-[11px] bg-red-100 text-red-600">⛔ موقوف</span>}
              </div>
              <div className="text-xs text-slate-500 mt-0.5 truncate" dir="auto">
                {u.username || u.email}{u.phone ? ` • ${u.phone}` : ''}{u.region ? ` • ${u.region}` : ''}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">{summary(u)}</div>
            </div>
            <div className="text-[11px] text-slate-400 shrink-0 hidden sm:block">{date(u.createdAt)}</div>
            <span className="text-slate-300">‹</span>
          </button>
        ))}
      </div>
      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-ghost text-sm disabled:opacity-40">→ السابق</button>
          <span className="text-sm font-bold text-slate-500">صفحة {page} من {data.pages} ({data.total} حساب)</span>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="btn-ghost text-sm disabled:opacity-40">التالي ←</button>
        </div>
      )}

      {open && <UserDrawer id={open} onClose={() => setOpen(null)} onChanged={load} />}
      {creating && <CreateUser onClose={() => setCreating(false)} onCreated={load} />}
    </DashboardShell>
  );
}

function summary(u: any) {
  if (u.role === 'STUDENT') {
    const bits = [`${u.courses} دورة`, `⭐ ${u.points || 0}`];
    if (u.parents) bits.unshift(`الولي: ${u.parents}`);
    if (u.partners) bits.push(`🤝 ${u.partners}`);
    if (u.age) bits.push(`${u.age} سنوات`);
    return bits.join(' • ');
  }
  if (u.role === 'PARENT') return u.children ? `${u.children} طفل مرتبط` : 'لم يربط أطفالاً بعد';
  if (u.role === 'TEACHER' || u.role === 'PARTNER' || u.role === 'ADMIN') return u.taught ? `${u.taught} دورة` : '';
  return '';
}

function Credentials({ login, password }: { login: string; password: string }) {
  const [copied, setCopied] = useState(false);
  const text = `المعرّف: ${login}\nكلمة المرور: ${password}`;
  return (
    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm">
      <div className="font-black text-emerald-800 mb-2">🔑 بيانات الدخول — أرسلها لصاحب الحساب</div>
      <div dir="ltr" className="font-mono bg-white rounded-xl p-3 text-left text-slate-700 select-all">{login}<br />{password}</div>
      <button type="button" onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); }} className="btn-ghost text-xs mt-2">{copied ? '✔️ نُسخت' : '📋 نسخ'}</button>
      <div className="text-[11px] text-emerald-700 mt-1">لن تظهر كلمة المرور مرة أخرى.</div>
    </div>
  );
}

function UserDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const nav = useNavigate();
  const { user: me } = useAuth();
  const [d, setD] = useState<any>(null);
  const [edit, setEdit] = useState<any>(null);
  const [creds, setCreds] = useState<any>(null);
  const [err, setErr] = useState('');
  const load = () => api.get(`/admin/users/${id}`).then((r) => setD(r.data)).catch(() => setErr('تعذّر تحميل الحساب'));
  useEffect(() => { load(); }, [id]);

  const save = async (patch: any) => {
    setErr('');
    try { await api.put(`/admin/users/${id}`, patch); setEdit(null); await load(); onChanged(); }
    catch (e: any) { setErr(e?.response?.data?.message || 'تعذّر الحفظ'); }
  };
  const reset = async () => {
    if (!confirm('إنشاء كلمة مرور جديدة لهذا الحساب؟ القديمة لن تعمل بعد الآن.')) return;
    const { data } = await api.post(`/admin/users/${id}/password`, {});
    setCreds(data);
  };

  const u = d?.user;
  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      <div className="flex-1 bg-black/30" />
      <aside onClick={(e) => e.stopPropagation()} className="w-full max-w-xl bg-slate-50 h-full overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between z-10">
          <div className="font-black text-brand-navy">تفاصيل الحساب</div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 font-black">✕</button>
        </div>
        {!d && !err && <div className="p-8 text-center text-slate-400">تحميل…</div>}
        {err && <div className="m-5 rounded-xl bg-red-50 text-red-600 p-3 text-sm font-bold">{err}</div>}
        {u && (
          <div className="p-5 space-y-4">
            <div className="card">
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-full bg-slate-100 grid place-items-center text-3xl">{ROLE_EMOJI[u.role]}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-xl font-black text-brand-ink">{u.fullName}</div>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <span className={`chip text-xs ${ROLE_CLS[u.role]}`}>{ROLE_ONE[u.role]}</span>
                    <span className={`chip text-xs ${u.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>{u.active ? 'نشط' : '⛔ موقوف'}</span>
                  </div>
                </div>
              </div>
              {!edit ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm mt-4">
                  <Info k="المعرّف / البريد" v={u.username || u.email} ltr />
                  <Info k="الهاتف" v={u.phone} ltr />
                  <Info k="الولاية" v={u.region} />
                  <Info k="تاريخ التسجيل" v={date(u.createdAt)} />
                  {u.role === 'STUDENT' && <><Info k="العمر" v={u.age ? `${u.age} سنوات` : ''} /><Info k="النقاط" v={`⭐ ${u.points || 0}`} /><Info k="رمز ربط الولي" v={u.linkCode} ltr /></>}
                </dl>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3 mt-4">
                  <div className="sm:col-span-2"><label className="label">الاسم</label><input className="input" value={edit.fullName} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} /></div>
                  <div><label className="label">الهاتف</label><input className="input" dir="ltr" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></div>
                  <div><label className="label">الولاية</label>
                    <select className="input" value={edit.region} onChange={(e) => setEdit({ ...edit, region: e.target.value })}>
                      <option value="">—</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex gap-2">
                    <button onClick={() => save(edit)} className="btn-pink text-sm flex-1">حفظ</button>
                    <button onClick={() => setEdit(null)} className="btn-ghost text-sm">إلغاء</button>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100">
                {u.role === 'STUDENT' && <button onClick={() => nav(`/parent/children/${u.id}`)} className="btn-blue text-sm">📊 التقرير الكامل</button>}
                {!edit && <button onClick={() => setEdit({ fullName: u.fullName, phone: u.phone || '', region: u.region || '' })} className="btn-ghost text-sm">✏️ تعديل</button>}
                <button onClick={reset} className="btn-ghost text-sm">🔑 كلمة مرور جديدة</button>
                {u.id !== me?.id && (u.active
                  ? <button onClick={() => confirm(`إيقاف حساب ${u.fullName}؟ لن يستطيع الدخول حتى تعيد تفعيله.`) && save({ active: false })} className="btn-ghost text-sm text-red-500">⛔ إيقاف الحساب</button>
                  : <button onClick={() => save({ active: true })} className="btn-ghost text-sm text-green-600">✅ إعادة التفعيل</button>)}
              </div>
              {creds && <div className="mt-3"><Credentials login={creds.login} password={creds.password} /></div>}
            </div>

            {d.partner && (
              <Section title="🤝 حساب الشريك">
                <Row onClick={() => nav('/admin/partners')} main={d.partner.organization} sub={`${{ PENDING: '⏳ بانتظار الاعتماد', APPROVED: '✅ معتمد', SUSPENDED: '⛔ موقوف' }[d.partner.status as string] || d.partner.status} • تخفيض الكتب ${d.partner.discountPercent}%`} />
              </Section>
            )}
            {d.children.length > 0 && (
              <Section title={`🧒 الأطفال (${d.children.length})`}>
                {d.children.map((c: any) => <Row key={c.id} main={c.fullName} sub={`${c.age ? `${c.age} سنوات • ` : ''}⭐ ${c.points || 0} • ${c.username || ''}`} />)}
              </Section>
            )}
            {d.parents.length > 0 && (
              <Section title="👨‍👩‍👧 الأولياء">
                {d.parents.map((p: any) => <Row key={p.id} main={p.fullName} sub={`${p.email || ''}${p.phone ? ` • ${p.phone}` : ''}`} />)}
              </Section>
            )}
            {d.groups.length > 0 && (
              <Section title="👥 مجموعات الشركاء">
                {d.groups.map((g: any) => <Row key={g.id} main={`${g.emoji || '👥'} ${g.name}`} sub={g.organization} />)}
              </Section>
            )}
            {d.courses.length > 0 && (
              <Section title={`📚 الدورات (${d.courses.length})`}>
                {d.courses.map((c: any) => (
                  <div key={c.id} className="py-2">
                    <div className="flex justify-between text-sm"><span className="font-bold text-brand-ink">{c.title}</span><span className="text-slate-500">{c.percent}%</span></div>
                    <div className="h-2 rounded-full bg-slate-100 mt-1 overflow-hidden"><div className="h-full bg-gradient-to-l from-brand-pink to-brand-purple" style={{ width: `${c.percent}%` }} /></div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{PROGRAM_LABELS[c.program] || ''} • {c.done}/{c.lessons} دروس</div>
                  </div>
                ))}
              </Section>
            )}
            {d.packs.length > 0 && (
              <Section title="📦 الباقات">
                {d.packs.map((p: any) => <Row key={p.id} onClick={() => nav('/admin/packages?tab=requests')} main={p.title} sub={`${PACK_STATUS[p.status] || p.status} • ${date(p.createdAt)}`} />)}
              </Section>
            )}
            {d.tests.length > 0 && (
              <Section title="📝 الاختبارات">
                {d.tests.map((t: any) => (
                  <Row key={t.id} onClick={() => nav(`/admin/tests/${t.assessmentId}`)} main={t.title}
                    sub={`${t.grade20 != null ? `${Number(t.grade20).toFixed(1)}/20 • ` : ''}${t.level ? `${t.level} • ` : ''}${TEST_STATUS[t.status] || t.status}${t.released ? ' • 📤 أُرسلت النتيجة' : ''}`} />
                ))}
              </Section>
            )}
            {d.taught.length > 0 && (
              <Section title={`🎬 الدورات التي أنشأها (${d.taught.length})`}>
                {d.taught.map((c: any) => <Row key={c.id} onClick={() => nav(`/teacher/courses/${c.id}`)} main={c.title} sub={`${PROGRAM_LABELS[c.program] || ''} • ${c.published ? 'منشورة' : 'مسودة'}${c.visibility === 'GROUPS' ? ' • 🔒 مجموعات' : ''}`} />)}
              </Section>
            )}
            {d.orders.length > 0 && (
              <Section title="🧾 طلبات الكتب">
                {d.orders.map((o: any) => <Row key={o.id} onClick={() => nav('/admin/orders')} main={`${o.number} — ${money(o.total)}`} sub={`${ORDER_STATUS[o.status]?.emoji || ''} ${ORDER_STATUS[o.status]?.label || o.status} • ${date(o.createdAt)}`} />)}
              </Section>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

function Info({ k, v, ltr }: { k: string; v?: any; ltr?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] text-slate-400">{k}</dt>
      <dd className="font-bold text-slate-700 truncate" dir={ltr ? 'ltr' : undefined} style={ltr ? { textAlign: 'right' } : undefined}>{v || '—'}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: any }) {
  return (
    <div className="card">
      <div className="font-black text-brand-navy mb-1">{title}</div>
      <div className="divide-y divide-slate-50">{children}</div>
    </div>
  );
}

function Row({ main, sub, onClick }: { main: string; sub?: string; onClick?: () => void }) {
  const body = (
    <>
      <div className="text-sm font-bold text-brand-ink">{main}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </>
  );
  return onClick
    ? <button onClick={onClick} className="w-full text-right py-2 hover:bg-slate-50 rounded-lg px-1 flex items-center justify-between gap-2"><div>{body}</div><span className="text-slate-300">‹</span></button>
    : <div className="py-2 px-1">{body}</div>;
}

function CreateUser({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [f, setF] = useState({ fullName: '', email: '', role: 'TEACHER', phone: '', region: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<any>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const { data } = await api.post('/admin/users', f); setDone(data); onCreated(); }
    catch (e: any) { const m = e?.response?.data?.message; setErr(Array.isArray(m) ? m.join(' — ') : m || 'تعذّر إنشاء الحساب'); }
    finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="card w-full max-w-md max-h-[92vh] overflow-y-auto">
        {done ? (
          <div className="space-y-4">
            <h3 className="text-xl font-black text-brand-ink">✅ تم إنشاء الحساب</h3>
            <Credentials login={done.email} password={done.password} />
            <button onClick={onClose} className="btn-pink w-full">تم</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div>
              <h3 className="text-xl font-black text-brand-ink">+ حساب جديد</h3>
              <p className="text-xs text-slate-500 mt-1">للمعلمين وفريق الإدارة (والأولياء عند الحاجة). العائلات تسجّل بنفسها، والشركاء يقدّمون طلباً من صفحة «كن شريكاً».</p>
            </div>
            <div>
              <label className="label">نوع الحساب</label>
              <div className="grid grid-cols-3 gap-2">
                {[['TEACHER', '👩‍🏫 معلم'], ['ADMIN', '🛡️ مدير'], ['PARENT', '👨‍👩‍👧 ولي']].map(([k, l]) => (
                  <button type="button" key={k} onClick={() => setF({ ...f, role: k })}
                    className={`rounded-xl py-2 text-sm font-black border-2 ${f.role === k ? 'border-brand-blue bg-blue-50 text-brand-navy' : 'border-slate-100 text-slate-500'}`}>{l}</button>
                ))}
              </div>
            </div>
            <div><label className="label">الاسم الكامل *</label><input className="input" required minLength={3} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></div>
            <div><label className="label">البريد الإلكتروني (للدخول) *</label><input className="input" dir="ltr" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">الهاتف</label><input className="input" dir="ltr" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
              <div><label className="label">الولاية</label>
                <select className="input" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}>
                  <option value="">—</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div><label className="label">كلمة المرور (اتركها فارغة لتوليدها)</label><input className="input" dir="ltr" minLength={6} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
            {err && <div className="rounded-xl bg-red-50 text-red-600 p-2 text-sm font-bold">{err}</div>}
            <div className="flex gap-2">
              <button disabled={busy} className="btn-pink flex-1">{busy ? '…' : 'إنشاء الحساب'}</button>
              <button type="button" onClick={onClose} className="btn-ghost">إلغاء</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
