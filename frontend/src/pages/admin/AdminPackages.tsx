import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, TRACKS, trackOf, PROGRAM_ICONS } from '../../api';
import { AiPackStudio } from '../../components/AiStudio';
import { DashboardShell } from '../../components/DashboardShell';
import { SubjectIcon, StatusBadge, colorOf, SUBJECT_COLORS, SUBJECT_ICON_CHOICES, REQUESTER, STATUS, PackPrice } from '../../components/PackageUi';

type Tab = 'requests' | 'packages' | 'subjects';

export default function AdminPackages() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'requests';
  const [pending, setPending] = useState(0);
  const loadPending = () => api.get('/packages/admin/requests', { params: { status: 'PENDING' } }).then((r) => setPending(r.data.length));
  useEffect(() => { loadPending(); }, [tab]);

  return (
    <DashboardShell title="الباقات والمواد" accent="purple"
      right={<button onClick={() => nav('/admin')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← لوحة الإدارة</button>}>
      <div className="flex gap-2 mb-6 flex-wrap">
        <TabBtn active={tab === 'requests'} onClick={() => setParams({ tab: 'requests' })}>
          📥 طلبات الاشتراك {pending > 0 && <span className="mr-1 bg-brand-pink text-white rounded-full px-2 text-xs">{pending}</span>}
        </TabBtn>
        <TabBtn active={tab === 'packages'} onClick={() => setParams({ tab: 'packages' })}>📦 الباقات</TabBtn>
        <TabBtn active={tab === 'subjects'} onClick={() => setParams({ tab: 'subjects' })}>📚 المواد</TabBtn>
      </div>
      {tab === 'requests' && <Requests onChange={loadPending} />}
      {tab === 'packages' && <PackagesTab />}
      {tab === 'subjects' && <SubjectsTab />}
    </DashboardShell>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: any }) {
  return (
    <button onClick={onClick}
      className={`px-5 py-2.5 rounded-full text-sm font-black transition ${active ? 'bg-brand-purple text-white shadow-soft' : 'bg-white text-slate-600 hover:bg-slate-100'}`}>
      {children}
    </button>
  );
}

// ======================= Requests =======================
function Requests({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState('PENDING');
  const [list, setList] = useState<any[]>([]);
  const [busy, setBusy] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [packs, setPacks] = useState<any[]>([]);
  const [grant, setGrant] = useState({ studentId: '', packageId: '' });
  const [msg, setMsg] = useState('');

  const load = () => api.get('/packages/admin/requests', { params: { status: status || undefined } }).then((r) => setList(r.data));
  useEffect(() => { load(); }, [status]);
  useEffect(() => {
    api.get('/packages/admin/students').then((r) => setStudents(r.data));
    api.get('/packages/admin/all').then((r) => setPacks(r.data));
  }, []);

  const act = async (id: string, action: 'approve' | 'reject' | 'revoke') => {
    let note: string | null = '';
    if (action !== 'approve') {
      note = prompt(action === 'reject' ? 'سبب الرفض (يظهر للولي والطالب):' : 'سبب الإلغاء:', '');
      if (note === null) return;
    }
    setBusy(id + action);
    try {
      await api.post(`/packages/admin/requests/${id}/${action}`, { note });
      load(); onChange();
    } finally { setBusy(''); }
  };

  const doGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grant.studentId || !grant.packageId) return;
    await api.post('/packages/admin/grant', grant);
    setMsg('✓ تم منح الباقة وفتح دوراتها للطالب');
    setTimeout(() => setMsg(''), 3000);
    setGrant({ studentId: '', packageId: '' });
    load(); onChange();
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
      <div>
        <div className="flex gap-2 mb-4 flex-wrap">
          {[['PENDING', 'قيد المراجعة'], ['APPROVED', 'مقبولة'], ['REJECTED', 'مرفوضة'], ['REVOKED', 'ملغاة'], ['', 'الكل']].map(([k, l]) => (
            <button key={k} onClick={() => setStatus(k)}
              className={`px-3 py-1.5 rounded-full text-sm font-bold ${status === k ? 'bg-brand-navy text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</button>
          ))}
        </div>
        {list.length === 0 ? (
          <div className="card text-center text-slate-400 py-12">لا توجد طلبات {STATUS[status]?.label ? `(${STATUS[status].label})` : ''}.</div>
        ) : (
          <div className="space-y-3">
            {list.map((r) => {
              const c = colorOf(r.package?.subject?.color);
              return (
                <div key={r.id} className="card p-4 flex flex-col md:flex-row md:items-center gap-4">
                  <div className={`${c.bg} rounded-2xl p-2 shrink-0 self-start`}><SubjectIcon icon={r.package?.subject?.icon} size={44} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-brand-navy">🧒 {r.student.fullName}</span>
                      <span className="text-xs text-slate-400">{r.student.age ? `${r.student.age} سنوات • ` : ''}{r.student.linkCode || r.student.username || ''}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <div className="text-sm mt-1">
                      <span className={`font-black ${c.text}`}>{r.package?.title}</span>
                      {r.package && <span className="text-xs"><PackPrice p={r.package} /></span>}
                      <span className="text-slate-400"> • {r.package?.grade} • {r.package?.courseCount} دورة</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      طلبها: <b>{REQUESTER[r.requestedByRole] || '—'}</b> • {new Date(r.createdAt).toLocaleString('ar-TN')}
                      {r.message && <> • «{r.message}»</>}
                    </div>
                    {r.note && <div className="text-xs text-slate-500 mt-1">ملاحظة الإدارة: {r.note}</div>}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {r.status !== 'APPROVED' && (
                      <button onClick={() => act(r.id, 'approve')} disabled={!!busy} className="btn bg-brand-green hover:bg-green-600 text-white text-sm py-2">✓ قبول</button>
                    )}
                    {r.status === 'PENDING' && (
                      <button onClick={() => act(r.id, 'reject')} disabled={!!busy} className="btn-ghost text-red-500 text-sm py-2">✕ رفض</button>
                    )}
                    {r.status === 'APPROVED' && (
                      <button onClick={() => act(r.id, 'revoke')} disabled={!!busy} className="btn-ghost text-slate-600 text-sm py-2">⊘ إلغاء الوصول</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <form onSubmit={doGrant} className="card space-y-3 lg:sticky lg:top-4">
        <h3 className="font-black text-brand-navy">🎁 منح باقة مباشرة</h3>
        <p className="text-xs text-slate-500">فعّل باقة لطالب دون انتظار طلب منه.</p>
        {msg && <div className="bg-green-50 text-green-700 rounded-xl p-2 text-sm font-bold">{msg}</div>}
        <select className="input" value={grant.studentId} onChange={(e) => setGrant({ ...grant, studentId: e.target.value })} required>
          <option value="">اختر الطالب</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.fullName}{s.age ? ` (${s.age} س)` : ''}</option>)}
        </select>
        <select className="input" value={grant.packageId} onChange={(e) => setGrant({ ...grant, packageId: e.target.value })} required>
          <option value="">اختر الباقة</option>
          {packs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <button className="btn-pink w-full">منح الباقة</button>
      </form>
    </div>
  );
}

// ======================= Packages =======================
const emptyPack = { id: '', title: '', description: '', subjectId: '', grade: '', published: true, courseIds: [] as string[], price: 0, oldPrice: '' as any, billing: 'ONE_TIME', track: '' };

function PackagesTab() {
  const [list, setList] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [grades, setGrades] = useState<string[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [edit, setEdit] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [courseTrack, setCourseTrack] = useState('');

  const load = () => api.get('/packages/admin/all').then((r) => setList(r.data));
  useEffect(() => {
    load();
    api.get('/packages/subjects').then((r) => setSubjects(r.data));
    api.get('/packages/grades').then((r) => setGrades(r.data));
    api.get('/courses/mine').then((r) => setCourses(r.data));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const { id, ...body } = edit;
      if (id) await api.put(`/packages/${id}`, body); else await api.post('/packages', body);
      setEdit(null); load();
    } finally { setBusy(false); }
  };
  const del = async (p: any) => {
    if (!confirm(`حذف «${p.title}»؟ سيفقد الطلاب المشتركون الوصول.`)) return;
    await api.delete(`/packages/${p.id}`); load();
  };
  const toggleCourse = (cid: string) => setEdit((x: any) => ({
    ...x, courseIds: x.courseIds.includes(cid) ? x.courseIds.filter((i: string) => i !== cid) : [...x.courseIds, cid],
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-black text-brand-navy">الباقات ({list.length})</h2>
        <div className="flex gap-2">
          <button onClick={() => setAiOpen(true)} className="btn-blue text-sm">✨ باقة بالذكاء الاصطناعي</button>
          <button onClick={() => setEdit({ ...emptyPack, subjectId: subjects[0]?.id || '', grade: grades[0] || '' })} className="btn-pink text-sm">+ باقة جديدة</button>
        </div>
      </div>
      {aiOpen && <AiPackStudio onClose={() => setAiOpen(false)} onCreated={() => { setAiOpen(false); load(); api.get('/courses/mine').then((r) => setCourses(r.data)); }} />}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((p) => {
          const c = colorOf(p.subject?.color);
          return (
            <div key={p.id} className={`rounded-3xl border ${c.border} ${c.bg} p-5 flex flex-col`}>
              <div className="flex items-start justify-between">
                <div className="bg-white rounded-2xl p-2"><SubjectIcon icon={p.subject?.icon} size={42} /></div>
                <span className={`chip text-xs ${p.published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{p.published ? 'منشورة' : 'مخفية'}</span>
              </div>
              <div className={`text-xs font-black mt-2 ${c.text}`}>{p.subject?.name || ({ DEVELOPMENT: '🚀 التطوير', FOUNDATION: '🌱 التأسيسية', EDUCATION: '🎒 التعليمية' } as any)[p.track] || 'باقة متعددة'}{p.grade ? ` • ${p.grade}` : ''}</div>
              <h3 className="font-black text-brand-navy">{p.title}</h3>
              <div className="text-xs text-slate-500 mt-1 flex-1">{p.courses.map((x: any) => x.title).join('، ') || 'لا دورات بعد'}</div>
              <div className="mt-2"><PackPrice p={p} /></div>
              <div className="flex gap-2 mt-3 text-xs">
                <span className="chip bg-white">📚 {p.courseCount} دورة</span>
                <span className="chip bg-amber-100 text-amber-700">⏳ {p.pending}</span>
                <span className="chip bg-green-100 text-green-700">✓ {p.approved} طالب</span>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => setEdit({ id: p.id, title: p.title, description: p.description, subjectId: p.subjectId || '', grade: p.grade, published: p.published, courseIds: p.courses.map((x: any) => x.id), price: p.price, oldPrice: p.oldPrice ?? '', billing: p.billing || 'ONE_TIME', track: p.track || '' })}
                  className="btn-blue text-sm flex-1 py-2">تعديل</button>
                <button onClick={() => del(p)} className="btn-ghost text-red-500 text-sm py-2">حذف</button>
              </div>
            </div>
          );
        })}
      </div>

      {edit && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4" onClick={() => setEdit(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={save} className="card w-full max-w-2xl max-h-[90vh] overflow-auto scrollbar-thin space-y-3">
            <h3 className="text-xl font-black text-brand-navy">{edit.id ? 'تعديل الباقة' : 'باقة جديدة'}</h3>
            <div><label className="label">عنوان الباقة</label>
              <input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} required placeholder="مثال: باقة الرياضيات - السنة الثالثة" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">المادة (اختياري)</label>
                <select className="input" value={edit.subjectId} onChange={(e) => setEdit({ ...edit, subjectId: e.target.value })}>
                  <option value="">— بدون مادة —</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select></div>
              <div><label className="label">المستوى الدراسي</label>
                <select className="input" value={edit.grade} onChange={(e) => setEdit({ ...edit, grade: e.target.value })}>
                  <option value="">— كل الأعمار / بدون سنة —</option>
                  {grades.map((g) => <option key={g} value={g}>{g}</option>)}
                </select></div>
            </div>
            <div><label className="label">الوصف</label>
              <textarea className="input" rows={2} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
            <div className="rounded-2xl bg-pink-50 p-3 space-y-2">
              <div className="font-black text-brand-navy text-sm">💰 سعر الباقة</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <div><label className="label">السعر (د.ت)</label><input type="number" min={0} step="0.001" className="input" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} /></div>
                <div><label className="label">السعر قبل التخفيض</label><input type="number" min={0} step="0.001" className="input" placeholder="اختياري" value={edit.oldPrice} onChange={(e) => setEdit({ ...edit, oldPrice: e.target.value })} /></div>
                <div><label className="label">طريقة الدفع</label><select className="input" value={edit.billing} onChange={(e) => setEdit({ ...edit, billing: e.target.value })}>
                  <option value="ONE_TIME">دفعة واحدة</option><option value="MONTHLY">شهرياً</option><option value="YEARLY">سنوياً</option></select></div>
                <div><label className="label">المسار</label><select className="input" value={edit.track} onChange={(e) => setEdit({ ...edit, track: e.target.value })}>
                  <option value="">متعدد</option>{TRACKS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select></div>
              </div>
              <div className="text-xs text-slate-600">المعاينة: <PackPrice p={{ price: Number(edit.price) || 0, oldPrice: Number(edit.oldPrice) > Number(edit.price) ? Number(edit.oldPrice) : null, billing: edit.billing }} /> — السعر 0 = باقة مجانية. التفعيل يبقى بموافقة الإدارة (بعد الدفع).</div>
            </div>
            <div>
              <label className="label">الدورات المضمّنة ({edit.courseIds.length})</label>
              <div className="flex gap-1 flex-wrap mb-2">{[['', 'كل الدورات'], ...TRACKS.map((t) => [t.key, t.label])].map(([k, l]) => (
                <button type="button" key={k} onClick={() => setCourseTrack(k)} className={`px-3 py-1 rounded-full text-xs font-bold ${courseTrack === k ? 'bg-brand-navy text-white' : 'bg-slate-100'}`}>{l}</button>
              ))}</div>
              <div className="max-h-56 overflow-auto scrollbar-thin border border-slate-100 rounded-2xl divide-y divide-slate-100">
                {courses.filter((co) => !courseTrack || trackOf(co.program)?.key === courseTrack).filter((co) => co.visibility !== 'GROUPS').map((co) => (
                  <label key={co.id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-slate-50">
                    <input type="checkbox" checked={edit.courseIds.includes(co.id)} onChange={() => toggleCourse(co.id)} />
                    <span className="text-lg">{PROGRAM_ICONS[co.program]}</span>
                    <span className="flex-1 text-sm font-bold text-slate-700">{co.title}</span>
                    <span className="text-xs text-slate-400">{co.lessons?.length || 0} دروس{co.published ? '' : ' • مسودة'}</span>
                  </label>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">الدورة الموجودة في باقة منشورة تصبح مقفلة حتى توافق الإدارة على طلب الطالب.</p>
            </div>
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <input type="checkbox" checked={edit.published} onChange={(e) => setEdit({ ...edit, published: e.target.checked })} /> نشر الباقة في صفحة «الباقات»
            </label>
            <div className="flex gap-2">
              <button disabled={busy} className="btn-pink flex-1">{busy ? '…' : 'حفظ الباقة'}</button>
              <button type="button" onClick={() => setEdit(null)} className="btn-ghost">إلغاء</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ======================= Subjects =======================
const emptySubject = { id: '', name: '', description: '', icon: 'book', color: 'blue' };

function SubjectsTab() {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState<any>(emptySubject);
  const [err, setErr] = useState('');
  const load = () => api.get('/packages/subjects').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      const { id, ...body } = form;
      if (id) await api.put(`/packages/subjects/${id}`, body); else await api.post('/packages/subjects', body);
      setForm(emptySubject); load();
    } catch (e: any) { setErr(e?.response?.data?.message || 'خطأ'); }
  };
  const del = async (s: any) => {
    if (!confirm(`حذف مادة «${s.name}»؟ ستبقى باقاتها لكن بدون مادة.`)) return;
    await api.delete(`/packages/subjects/${s.id}`); load();
  };

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((s) => {
          const c = colorOf(s.color);
          return (
            <div key={s.id} className={`rounded-3xl border ${c.border} ${c.bg} p-5 text-center`}>
              <div className="h-14 grid place-items-center"><SubjectIcon icon={s.icon} size={52} /></div>
              <div className="font-black text-brand-navy mt-2">{s.name}</div>
              <div className="text-xs text-slate-500 mt-1 min-h-[2rem]">{s.description}</div>
              <div className="flex gap-2 justify-center mt-3">
                <button onClick={() => setForm({ id: s.id, name: s.name, description: s.description, icon: s.icon, color: s.color })} className="btn-ghost text-xs py-1.5 px-3">تعديل</button>
                <button onClick={() => del(s)} className="btn-ghost text-red-500 text-xs py-1.5 px-3">حذف</button>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={save} className="card space-y-3 lg:sticky lg:top-4">
        <h3 className="font-black text-brand-navy">{form.id ? 'تعديل المادة' : '+ مادة جديدة'}</h3>
        {err && <div className="bg-red-50 text-red-600 rounded-xl p-2 text-sm">{err}</div>}
        <input className="input" placeholder="اسم المادة (مثال: التربية التكنولوجية)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="input" placeholder="وصف قصير" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div>
          <label className="label">الأيقونة</label>
          <div className="grid grid-cols-6 gap-2">
            {SUBJECT_ICON_CHOICES.map((ic) => (
              <button type="button" key={ic} onClick={() => setForm({ ...form, icon: ic })}
                className={`rounded-xl p-1.5 border-2 ${form.icon === ic ? 'border-brand-pink bg-pink-50' : 'border-transparent hover:bg-slate-50'}`}>
                <SubjectIcon icon={ic} size={30} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">اللون</label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(SUBJECT_COLORS).map(([k, v]) => (
              <button type="button" key={k} onClick={() => setForm({ ...form, color: k })}
                className={`chip text-xs border-2 ${v.bg} ${v.text} ${form.color === k ? 'border-brand-navy' : 'border-transparent'}`}>{v.label}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn-pink flex-1">{form.id ? 'حفظ' : 'إضافة المادة'}</button>
          {form.id && <button type="button" onClick={() => setForm(emptySubject)} className="btn-ghost">إلغاء</button>}
        </div>
      </form>
    </div>
  );
}
