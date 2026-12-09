import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { SectionHeader, CtaBanner } from '../../components/marketing';
import { SubjectIcon, StatusBadge, colorOf, PackPrice } from '../../components/PackageUi';

// Catalogue of subject packages. Students (or parents for their child) request a
// package; an admin approves it to unlock the courses. No payment.
export default function Packages() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [subjects, setSubjects] = useState<any[]>([]);
  const [grades, setGrades] = useState<string[]>([]);
  const [packs, setPacks] = useState<any[]>([]);
  const [children, setChildren] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState('');

  const subjectId = params.get('subject') || '';
  const grade = params.get('grade') || '';
  const childId = params.get('child') || children[0]?.id || '';
  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    v ? p.set(k, v) : p.delete(k);
    setParams(p, { replace: true });
  };

  useEffect(() => {
    api.get('/packages/subjects').then((r) => setSubjects(r.data));
    api.get('/packages/grades').then((r) => setGrades(r.data));
    if (user?.role === 'PARENT') api.get('/parent/children').then((r) => setChildren(r.data));
  }, [user?.role]);

  useEffect(() => {
    api.get('/packages/public', { params: { subjectId: subjectId || undefined, grade: grade || undefined } })
      .then((r) => setPacks(r.data));
  }, [subjectId, grade]);

  const loadRequests = () => {
    if (user?.role === 'STUDENT') api.get('/packages/mine').then((r) => setRequests(r.data));
    else if (user?.role === 'PARENT' && childId) api.get(`/packages/child/${childId}`).then((r) => setRequests(r.data));
    else setRequests([]);
  };
  useEffect(loadRequests, [user?.role, childId]);

  const statusOf = useMemo(() => {
    const m: Record<string, any> = {};
    requests.forEach((r) => { if (r.package) m[r.package.id] = r; });
    return m;
  }, [requests]);

  const ask = async (packId: string) => {
    setBusy(packId);
    try {
      if (user?.role === 'PARENT') await api.post(`/packages/${packId}/request-for/${childId}`, {});
      else await api.post(`/packages/${packId}/request`, {});
      setToast('✓ تم إرسال الطلب — سيتم تفعيل الباقة بعد موافقة الإدارة');
      setTimeout(() => setToast(''), 3500);
      loadRequests();
    } finally { setBusy(''); }
  };

  const child = children.find((c) => c.id === childId);

  return (
    <div className="overflow-hidden">
      {toast && <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-brand-green text-white font-black rounded-full px-6 py-2.5 shadow-card z-50">{toast}</div>}

      <section className="relative bg-gradient-to-b from-sky-50 to-white">
        <div className="mx-auto max-w-7xl px-4 pt-12 pb-6 text-center">
          <h1 className="text-3xl md:text-5xl font-black text-brand-navy text-glow">باقات <span className="text-brand-pink">المواد الدراسية</span></h1>
          <p className="mt-3 text-lg text-slate-600">اختر باقة المادة المناسبة لمستوى طفلك في المرحلة الابتدائية — يتم تفعيلها بعد موافقة الإدارة.</p>
          <div className="mt-4 flex flex-wrap gap-2 justify-center text-sm font-bold">
            <span className="chip bg-white shadow-soft text-brand-navy">① اختر المادة والمستوى</span>
            <span className="chip bg-white shadow-soft text-brand-navy">② اطلب الباقة</span>
            <span className="chip bg-white shadow-soft text-brand-navy">③ توافق الإدارة فتُفتح الدروس</span>
          </div>
        </div>

        {/* subject filter */}
        <div className="mx-auto max-w-7xl px-4 pb-4">
          <div className="grid grid-cols-3 md:grid-cols-7 gap-3">
            <button onClick={() => setParam('subject', '')}
              className={`tile ${!subjectId ? 'ring-2 ring-brand-pink bg-white' : 'bg-white'}`}>
              <div className="h-12 grid place-items-center text-3xl">📚</div>
              <div className="font-black text-brand-navy text-sm">كل المواد</div>
            </button>
            {subjects.map((s) => (
              <button key={s.id} onClick={() => setParam('subject', s.id)}
                className={`tile ${colorOf(s.color).bg} ${subjectId === s.id ? 'ring-2 ring-brand-pink' : ''}`}>
                <div className="h-12 grid place-items-center"><SubjectIcon icon={s.icon} size={42} /></div>
                <div className="font-black text-brand-navy text-sm">{s.name}</div>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 justify-center">
            <select className="input max-w-xs py-2" value={grade} onChange={(e) => setParam('grade', e.target.value)}>
              <option value="">كل المستويات</option>
              {grades.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            {user?.role === 'PARENT' && (
              children.length ? (
                <select className="input max-w-xs py-2" value={childId} onChange={(e) => setParam('child', e.target.value)}>
                  {children.map((c) => <option key={c.id} value={c.id}>الطلب لـ: {c.fullName}</option>)}
                </select>
              ) : <Link to="/parent" className="text-sm font-bold text-brand-pink">أضف طفلاً أولاً من مساحة الولي ←</Link>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8">
        <SectionHeader title="الباقات المتاحة" subtitle={`${packs.length} باقة${child ? ` • الحالة لطفلك ${child.fullName}` : ''}`} />
        {packs.length === 0 ? (
          <div className="card text-center text-slate-400 py-12">لا توجد باقات بهذه المعايير.</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {packs.map((p) => {
              const c = colorOf(p.subject?.color);
              const req = statusOf[p.id];
              return (
                <div key={p.id} className={`rounded-3xl border ${c.border} ${c.bg} p-6 flex flex-col shadow-sm`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="bg-white rounded-2xl p-2 shadow-sm"><SubjectIcon icon={p.subject?.icon} size={48} /></div>
                    <div className="text-left">
                      {p.grade && <span className="chip bg-white text-brand-navy text-xs">{p.grade}</span>}
                      {req && <div className="mt-1"><StatusBadge status={req.status} /></div>}
                    </div>
                  </div>
                  <div className={`mt-3 text-sm font-black ${c.text}`}>{p.subject?.name || ({ DEVELOPMENT: '🚀 التطوير', FOUNDATION: '🌱 التأسيسية', EDUCATION: '🎒 التعليمية' } as any)[p.track] || 'باقة متعددة'}</div>
                  <h3 className="text-xl font-black text-brand-navy">{p.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed flex-1">{p.description}</p>
                  <ul className="mt-3 space-y-1 text-sm">
                    {p.courses.map((co: any) => (
                      <li key={co.id} className="flex items-center gap-2 text-slate-700">
                        <span className="text-brand-green">●</span><span className="flex-1">{co.title}</span>
                        <span className="text-xs text-slate-400">{co.lessons} دروس</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
                    <PackPrice p={p} big />
                    <span className="text-xs text-slate-500">📚 {p.courseCount} دورة • 🎬 {p.lessonCount} درس</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{Number(p.price) ? 'تُفعَّل الباقة بعد تأكيد الدفع من الإدارة' : 'تُفعَّل بموافقة الإدارة'}</div>
                  <PackAction user={user} req={req} pack={p} busy={busy === p.id} onAsk={() => ask(p.id)} btn={c.btn} hasChild={!!childId} />
                  {req?.status === 'REJECTED' && req.note && <p className="text-xs text-red-500 mt-2">ملاحظة الإدارة: {req.note}</p>}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <CtaBanner title="لم تجد الباقة المناسبة ؟" subtitle="تواصل معنا وسنساعدك على اختيار الباقة الأنسب لمستوى طفلك." to="/contact" label="تواصل معنا ←" />
    </div>
  );
}

function PackAction({ user, req, pack, busy, onAsk, btn, hasChild }: any) {
  const cls = `btn ${btn} text-white mt-4 text-sm`;
  if (!user) return <Link to="/login" className={cls}>سجّل الدخول لطلب الباقة ←</Link>;
  if (user.role === 'ADMIN') return <Link to="/admin/packages" className="btn-ghost mt-4 text-sm">إدارة الباقات ←</Link>;
  if (user.role === 'TEACHER') return null;
  if (user.role === 'PARENT' && !hasChild) return null;
  if (req?.status === 'APPROVED') {
    return user.role === 'STUDENT' && pack.courses[0]
      ? <Link to={`/learn/courses/${pack.courses[0].id}`} className="btn bg-brand-green hover:bg-green-600 text-white mt-4 text-sm">ابدأ التعلم ←</Link>
      : <div className="mt-4 text-sm font-bold text-green-700">✓ الباقة مفعّلة لطفلك</div>;
  }
  if (req?.status === 'PENDING') return <button disabled className="btn bg-amber-100 text-amber-700 mt-4 text-sm">بانتظار موافقة الإدارة…</button>;
  return (
    <button onClick={onAsk} disabled={busy} className={cls}>
      {busy ? '…' : req ? 'إعادة طلب الباقة' : user.role === 'PARENT' ? 'اطلب الباقة لطفلي' : 'اطلب هذه الباقة'}
    </button>
  );
}
