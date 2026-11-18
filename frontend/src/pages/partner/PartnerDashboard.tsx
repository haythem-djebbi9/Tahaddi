import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, PARTNER_KINDS, PROGRAM_COLORS, PROGRAM_ICONS, PROGRAM_LABELS, TRACKS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { GOVERNORATES, money } from '../../cart';
import { StatusBadge } from '../../components/OrderUi';
import { AiCourseStudio } from '../../components/AiStudio';

const TABS = [
  { key: 'overview', label: '🏠 نظرة عامة' },
  { key: 'groups', label: '👥 مجموعاتي' },
  { key: 'courses', label: '🎬 دوراتي' },
  { key: 'books', label: '📚 الكتب والطلبات' },
  { key: 'profile', label: '⚙️ ملفي' },
];
const EMOJIS = ['📚', '🌟', '🚀', '🎨', '🧠', '🌱', '🦁', '🎈'];

export default function PartnerDashboard() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'overview';
  const setTab = (t: string) => setParams({ tab: t }, { replace: true });
  const [me, setMe] = useState<any>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const load = () => {
    api.get('/partners/me').then((r) => setMe(r.data));
    api.get('/partners/groups').then((r) => setGroups(r.data));
    api.get('/courses/mine').then((r) => setCourses(r.data));
    api.get('/orders/mine').then((r) => setOrders(r.data));
  };
  useEffect(() => { load(); }, []);

  if (!me) return <DashboardShell title="فضاء الشريك" accent="blue"><div className="card">تحميل…</div></DashboardShell>;
  const p = me.profile;
  const approved = p.status === 'APPROVED';

  return (
    <DashboardShell title="فضاء الشريك" accent="blue">
      {/* status */}
      {p.status === 'PENDING' && (
        <div className="card mb-5 bg-amber-50 border-2 border-amber-200 flex items-center gap-4">
          <div className="text-4xl">⏳</div>
          <div><div className="font-black text-amber-800">طلب الشراكة قيد المراجعة</div>
            <div className="text-sm text-amber-700">يمكنك تحضير دوراتك الآن. إنشاء المجموعات وتخفيض الكتب يُفعَّلان بعد موافقة الإدارة.</div></div>
        </div>
      )}
      {p.status === 'SUSPENDED' && (
        <div className="card mb-5 bg-red-50 border-2 border-red-200 text-red-700 font-bold">⛔ حساب الشريك موقوف حالياً. تواصل مع الإدارة. {p.adminNote && `— ${p.adminNote}`}</div>
      )}

      <div className="card mb-5 bg-gradient-to-l from-blue-100 to-sky-50 flex items-center gap-4 flex-wrap">
        <div className="w-16 h-16 rounded-2xl bg-white grid place-items-center text-4xl shadow-soft">🏫</div>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-black text-brand-navy">{p.organization}</h1>
          <div className="text-sm text-slate-600">{PARTNER_KINDS[p.kind]} • 📍 {p.region}{p.city && ` — ${p.city}`}</div>
        </div>
        {approved && <div className="text-center bg-white rounded-2xl px-5 py-3 shadow-soft"><div className="text-3xl font-black text-brand-pink">{p.discountPercent}%</div><div className="text-xs font-bold text-slate-500">تخفيضك على الكتب</div></div>}
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-full font-black text-sm whitespace-nowrap transition ${tab === t.key ? 'bg-brand-blue text-white shadow-soft' : 'bg-white text-slate-600 hover:bg-blue-50'}`}>{t.label}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {[['👥', 'مجموعات', me.stats.groups], ['🧒', 'تلاميذ', me.stats.students], ['🎬', 'دورات', me.stats.courses], ['🧾', 'طلبات كتب', me.stats.orders], ['💰', 'وفّرت', money(me.stats.saved)]].map(([e, l, v]) => (
              <div key={l as string} className="card text-center"><div className="text-2xl">{e}</div><div className="text-2xl font-black text-brand-ink">{v}</div><div className="text-xs text-slate-500">{l}</div></div>
            ))}
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <QuickCard emoji="👥" title="أنشئ مجموعة" sub="قسم أو فوج، ثم أضف تلاميذك" onClick={() => setTab('groups')} disabled={!approved} />
            <QuickCard emoji="🎬" title="أنشئ دورة" sub="دروس فيديو + PDF + ألعاب ذكية لمجموعاتك" onClick={() => setTab('courses')} />
            <QuickCard emoji="📚" title="اطلب كتباً لمجموعتك" sub={approved ? `بتخفيض ${p.discountPercent}%` : 'بعد موافقة الإدارة'} onClick={() => setTab('books')} />
          </div>
          <h2 className="text-lg font-black text-brand-ink mt-8 mb-3">كيف تعمل؟</h2>
          <ol className="card space-y-2 text-slate-700">
            <li>1️⃣ أنشئ <b>دورة</b> من تبويب «دوراتي» (تبقى خاصة بمجموعاتك فقط).</li>
            <li>2️⃣ أنشئ <b>مجموعة</b> وأضف تلاميذك بحسابات جاهزة، أو شارك <b>رمز الانضمام</b> ليدخلوه من فضائهم.</li>
            <li>3️⃣ اربط دوراتك بالمجموعة: يُسجَّل كل التلاميذ تلقائياً وتتابع تقدّم كل واحد.</li>
            <li>4️⃣ اطلب كتب تحدي لمجموعتك من المتجر بسعر الشريك.</li>
          </ol>
        </>
      )}

      {tab === 'groups' && <GroupsTab groups={groups} approved={approved} onChanged={load} />}

      {tab === 'courses' && <CoursesTab courses={courses} onOpen={(id) => nav(`/teacher/courses/${id}`)} />}

      {tab === 'books' && (
        <div className="space-y-5">
          <div className="card bg-gradient-to-l from-pink-50 to-amber-50 flex items-center gap-4 flex-wrap">
            <div className="text-5xl">📚</div>
            <div className="flex-1">
              <div className="font-black text-brand-navy text-lg">كتب ومعلقات وبطاقات تحدي لمجموعاتك</div>
              <div className="text-sm text-slate-600">{approved ? `أسعار المتجر يُطبَّق عليها تلقائياً تخفيض ${p.discountPercent}% عند إتمام الطلب، ويمكنك ربط الطلب بمجموعة.` : 'يُفعَّل تخفيض الشريك بعد موافقة الإدارة.'}</div>
            </div>
            <Link to="/store" className="btn-pink">تسوّق للمجموعة ←</Link>
          </div>
          <h2 className="text-lg font-black text-brand-ink">طلباتي</h2>
          {orders.length === 0 ? <div className="card text-center text-slate-400">لا طلبات بعد.</div> : (
            <div className="space-y-2">
              {orders.map((o) => (
                <div key={o.id} className="card flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-black" dir="ltr">{o.number}</span>
                  <span className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleDateString('ar-TN')}</span>
                  {o.groupName && <span className="chip bg-blue-50 text-brand-blue text-xs">👥 {o.groupName}</span>}
                  {Number(o.discount) > 0 && <span className="chip bg-emerald-50 text-emerald-700 text-xs">وفّرت {money(o.discount)}</span>}
                  <span className="mr-auto font-black text-brand-pink">{money(o.total)}</span>
                  <StatusBadge status={o.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && <ProfileTab me={me} onSaved={load} />}
    </DashboardShell>
  );
}

function QuickCard({ emoji, title, sub, onClick, disabled }: { emoji: string; title: string; sub: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="card text-right hover:-translate-y-1 transition disabled:opacity-50 disabled:hover:translate-y-0">
      <div className="text-3xl">{emoji}</div>
      <div className="font-black text-brand-navy mt-2">{title}</div>
      <div className="text-sm text-slate-500">{sub}</div>
    </button>
  );
}

function GroupsTab({ groups, approved, onChanged }: { groups: any[]; approved: boolean; onChanged: () => void }) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', grade: '', description: '', emoji: '📚' });
  const [err, setErr] = useState('');
  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      const { data } = await api.post('/partners/groups', f);
      setOpen(false); setF({ name: '', grade: '', description: '', emoji: '📚' }); onChanged();
      nav(`/partner/groups/${data.id}`);
    } catch (e: any) { setErr([].concat(e?.response?.data?.message || 'خطأ').join(' • ')); }
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">كل مجموعة لها رمز انضمام. شاركه مع التلاميذ أو أضفهم بنفسك.</p>
        <button onClick={() => setOpen(true)} disabled={!approved} className="btn-blue disabled:opacity-40" title={approved ? '' : 'بعد موافقة الإدارة'}>+ مجموعة جديدة</button>
      </div>
      {open && (
        <form onSubmit={create} className="card mb-5 border-2 border-blue-100 space-y-3 game-pop">
          {err &&<div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm font-bold">{err}</div>}
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="label">اسم المجموعة *</label><input className="input" required minLength={2} placeholder="مثال: السنة الأولى (أ)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></div>
            <div><label className="label">المستوى</label><input className="input" placeholder="مثال: التحضيري" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })} /></div>
          </div>
          <div><label className="label">وصف (اختياري)</label><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <div className="flex gap-2 flex-wrap">{EMOJIS.map((e) => <button type="button" key={e} onClick={() => setF({ ...f, emoji: e })} className={`w-11 h-11 rounded-xl text-2xl ${f.emoji === e ? 'bg-blue-100 ring-2 ring-brand-blue' : 'bg-slate-50'}`}>{e}</button>)}</div>
          <div className="flex gap-2"><button className="btn-blue flex-1">إنشاء المجموعة</button><button type="button" onClick={() => setOpen(false)} className="btn-ghost">إلغاء</button></div>
        </form>
      )}
      {groups.length === 0 ? (
        <div className="card text-center text-slate-400 py-10">{approved ? 'لا مجموعات بعد — أنشئ مجموعتك الأولى.' : 'إنشاء المجموعات متاح بعد موافقة الإدارة على طلبك.'}</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((g) => (
            <button key={g.id} onClick={() => nav(`/partner/groups/${g.id}`)} className="card text-right hover:-translate-y-1 transition">
              <div className="flex items-center gap-3">
                <div className="text-4xl">{g.emoji}</div>
                <div className="flex-1 min-w-0"><div className="font-black text-brand-navy truncate">{g.name}</div><div className="text-xs text-slate-500">{g.grade}</div></div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3 text-xs font-bold">
                <span className="chip bg-blue-50 text-brand-blue">🧒 {g.members} تلميذ</span>
                <span className="chip bg-pink-50 text-brand-pink">🎬 {g.courses.length} دورة</span>
                <span className="chip bg-amber-50 text-amber-700" dir="ltr">🔑 {g.joinCode}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CoursesTab({ courses, onOpen }: { courses: any[]; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [ai, setAi] = useState(false);
  const [f, setF] = useState({ title: '', description: '', program: 'READING', ageMin: 4, ageMax: 8 });
  const [busy, setBusy] = useState(false);
  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.post('/courses', { ...f, published: true }); onOpen(data.id); }
    finally { setBusy(false); }
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">🔒 دوراتك خاصة: لا يراها إلا تلاميذ المجموعات التي تربطها بها.</p>
        <div className="flex gap-2">
          <button onClick={() => setAi(true)} className="btn-pink">✨ دورة بالذكاء الاصطناعي</button>
          <button onClick={() => setOpen(true)} className="btn-blue">+ دورة جديدة</button>
        </div>
      </div>
      {ai && <AiCourseStudio partner onClose={() => setAi(false)} onCreated={onOpen} />}
      {open && (
        <form onSubmit={create} className="card mb-5 border-2 border-blue-100 space-y-3 game-pop">
          <div><label className="label">عنوان الدورة *</label><input className="input" required minLength={3} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} autoFocus /></div>
          <div><label className="label">ماذا سيتعلم التلاميذ؟</label><textarea className="input" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <div><label className="label">المسار والبرنامج</label>
            <div className="grid sm:grid-cols-3 gap-2">
              {TRACKS.map((t) => (
                <div key={t.key} className="rounded-2xl border border-slate-100 p-2">
                  <div className="text-xs font-black text-slate-500 mb-1">{t.emoji} {t.label}</div>
                  {t.programs.map((p) => (
                    <button type="button" key={p} onClick={() => setF({ ...f, program: p })}
                      className={`w-full text-right rounded-xl px-2 py-1.5 text-sm font-bold mb-1 ${f.program === p ? 'bg-blue-50 text-brand-blue ring-2 ring-brand-blue' : 'hover:bg-slate-50'}`}>{PROGRAM_ICONS[p]} {PROGRAM_LABELS[p]}</button>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-600">عمر التلاميذ من <input type="number" min={3} max={18} className="input w-20 text-center" value={f.ageMin} onChange={(e) => setF({ ...f, ageMin: +e.target.value })} /> إلى <input type="number" min={3} max={18} className="input w-20 text-center" value={f.ageMax} onChange={(e) => setF({ ...f, ageMax: +e.target.value })} /> سنة</div>
          <div className="flex gap-2"><button disabled={busy} className="btn-blue flex-1">{busy ? '…' : 'إنشاء ثم إضافة الدروس ←'}</button><button type="button" onClick={() => setOpen(false)} className="btn-ghost">إلغاء</button></div>
        </form>
      )}
      {courses.length === 0 ? <div className="card text-center text-slate-400 py-10">لا دورات بعد.</div> : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((c) => (
            <button key={c.id} onClick={() => onOpen(c.id)} className="card text-right hover:-translate-y-1 transition">
              <span className={`chip ${PROGRAM_COLORS[c.program]}`}>{PROGRAM_ICONS[c.program]} {PROGRAM_LABELS[c.program]}</span>
              <h3 className="font-black text-brand-navy mt-2">{c.title}</h3>
              <div className="text-xs text-slate-500 mt-2">{c.lessons?.length || 0} دروس • {c.published ? '🌍 مفعّلة للمجموعات' : '📝 مسودة'}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileTab({ me, onSaved }: { me: any; onSaved: () => void }) {
  const p = me.profile;
  const [f, setF] = useState({ organization: p.organization, kind: p.kind, region: p.region, city: p.city, bio: p.bio, phone: p.user?.phone || '' });
  const [msg, setMsg] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    try { await api.put('/partners/me', { ...f, phone: f.phone || undefined }); setMsg('✓ تم الحفظ'); onSaved(); }
    catch (e: any) { setMsg('✗ ' + [].concat(e?.response?.data?.message || 'خطأ').join(' • ')); }
  };
  return (
    <form onSubmit={save} className="card max-w-2xl space-y-3">
      {msg && <div className={`rounded-xl p-3 text-sm font-bold ${msg.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg}</div>}
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="label">المؤسسة</label><input className="input" value={f.organization} onChange={(e) => setF({ ...f, organization: e.target.value })} /></div>
        <div><label className="label">الصفة</label><select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{Object.entries(PARTNER_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div><label className="label">الولاية</label><select className="input" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select></div>
        <div><label className="label">المدينة</label><input className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
        <div><label className="label">الهاتف</label><input className="input" dir="ltr" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      </div>
      <div><label className="label">نبذة (تظهر في دليل الشركاء)</label><textarea className="input" rows={3} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></div>
      <button className="btn-blue">حفظ</button>
    </form>
  );
}
