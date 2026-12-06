import { useEffect, useState } from 'react';
import { LEVEL_STYLE } from '../admin/AdminTests';
import { useParams, useNavigate } from 'react-router-dom';
import { api, PROGRAM_LABELS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { SubjectIcon, StatusBadge, colorOf, REQUESTER } from '../../components/PackageUi';
import { useAuth } from '../../auth';

export default function ChildOverview() {
  const { id } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [packs, setPacks] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [err, setErr] = useState('');
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const back = isAdmin ? { to: '/admin/users?role=STUDENT', label: '← المستخدمون' } : { to: '/parent', label: '← أطفالي' };

  useEffect(() => {
    api.get(`/parent/children/${id}`).then((r) => setData(r.data)).catch((e) => setErr(e?.response?.data?.message || 'تعذّر تحميل التقرير'));
    api.get(`/packages/child/${id}`).then((r) => setPacks(r.data)).catch(() => {});
    api.get(`/assessments/child/${id}`).then((r) => setTests(r.data)).catch(() => {});
  }, [id]);

  if (!data) return <DashboardShell title="تقرير الطفل" accent="pink"><div className="card">{err ? <div className="text-center py-6"><div className="text-red-600 font-bold">{err}</div><button onClick={() => nav(back.to)} className="btn-ghost mt-3">{back.label}</button></div> : 'تحميل…'}</div></DashboardShell>;
  const { student, stats, perCourse, recentActivity } = data;

  return (
    <DashboardShell title="تقرير الطفل" accent="pink"
      right={<button onClick={() => nav(back.to)} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">{back.label}</button>}>
      <div className="card flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-300 to-blue-300 grid place-items-center text-3xl">🧒</div>
        <div>
          <h1 className="text-2xl font-black text-brand-ink">{student.fullName}</h1>
          <div className="text-sm text-slate-500">{student.age} سنة • المستوى {stats.level} • رمز {student.linkCode}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Stat emoji="⭐" value={stats.points} label="النقاط" />
        <Stat emoji="📚" value={stats.enrollments} label="الدورات" />
        <Stat emoji="✅" value={stats.lessonsCompleted} label="دروس مكتملة" />
        <Stat emoji="⏱️" value={stats.totalTimeMin + ' د'} label="وقت التعلم" />
        <Stat emoji="🎯" value={stats.avgScore + '%'} label="متوسط النتائج" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-black text-brand-ink mb-3">تقدم الدورات</h3>
          {perCourse.length === 0 ? <div className="text-slate-400 text-sm">لا دورات مسجّلة.</div> :
            perCourse.map((c: any) => (
              <div key={c.courseId} className="mb-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-bold text-slate-700">{c.title}</span>
                  <span className="text-slate-500">{c.done}/{c.lessons} • {c.percent}%</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-l from-brand-pink to-brand-purple" style={{ width: `${c.percent}%` }} />
                </div>
                <span className="text-xs text-slate-400">{PROGRAM_LABELS[c.program]}</span>
              </div>
            ))}
        </div>

        <div className="card">
          <h3 className="font-black text-brand-ink mb-1">آخر الأنشطة</h3>
          <p className="text-xs text-slate-400 mb-3">💡 ملاحظات ومؤشرات مخصّصة لولي الأمر (لا تظهر للطفل)</p>
          <div className="space-y-3 max-h-80 overflow-auto scrollbar-thin pr-1">
            {recentActivity.length === 0 ? <div className="text-slate-400 text-sm">لا نشاط بعد.</div> :
              recentActivity.map((a: any, i: number) => (
                <div key={i} className="border-r-4 border-brand-pink bg-pink-50/50 rounded-l-xl p-3">
                  <div className="flex justify-between">
                    <span className="font-bold text-sm text-slate-700">{a.lesson}</span>
                    <span className={`text-xs font-black ${a.completed ? 'text-brand-green' : 'text-slate-400'}`}>
                      {a.completed ? `✓ ${a.score}%` : 'قيد التعلم'}
                    </span>
                  </div>
                  {a.parentNote && <p className="text-xs text-slate-600 mt-1">🧠 {a.parentNote}</p>}
                </div>
              ))}
          </div>
        </div>
      </div>
      <div className="card mt-6">
        <h3 className="font-black text-brand-ink mb-3">📝 نتائج اختبارات تقييم المستوى</h3>
        {tests.length === 0 ? <div className="text-slate-400 text-sm">لا نتائج منشورة بعد.</div> : (
          <div className="space-y-2">{tests.map((t) => (
            <div key={t.id} className="rounded-2xl bg-slate-50 p-3 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[180px]"><div className="font-black text-brand-navy">{t.title}</div><div className="text-xs text-slate-500">{t.subject} {t.grade && `• ${t.grade}`} • {new Date(t.submittedAt).toLocaleDateString('ar-TN')}</div></div>
              <div className="text-2xl font-black text-brand-purple tabular-nums">{t.grade20}<span className="text-sm text-slate-400">/20</span></div>
              <span className={`chip text-xs ${LEVEL_STYLE[t.level] || 'bg-slate-100'}`}>{t.level}</span>
              {(t.reviewerNote || t.aiSummary) && <div className="w-full text-sm text-slate-600">💬 {t.reviewerNote || t.aiSummary}</div>}
            </div>
          ))}</div>
        )}
      </div>

      <div className="card mt-6">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h3 className="font-black text-brand-ink">📦 باقات المواد</h3>
          {!isAdmin && <button onClick={() => nav(`/packages?child=${id}`)} className="btn-pink text-sm py-2">+ طلب باقة لطفلي</button>}
        </div>
        {packs.length === 0 ? (
          <p className="text-sm text-slate-400">لا توجد باقات بعد. اطلب باقة مادة لطفلك، وتُفعَّل بعد موافقة الإدارة.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {packs.map((r) => {
              const c = colorOf(r.package?.subject?.color);
              return (
                <div key={r.id} className={`rounded-2xl border ${c.border} ${c.bg} p-3 flex items-center gap-3`}>
                  <div className="bg-white rounded-xl p-1"><SubjectIcon icon={r.package?.subject?.icon} size={36} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-sm text-brand-navy truncate">{r.package?.title}</div>
                    <div className="text-xs text-slate-500">طلبها: {REQUESTER[r.requestedByRole] || '—'} • {new Date(r.createdAt).toLocaleDateString('ar-TN')}</div>
                    {r.note && <div className="text-xs text-slate-500 mt-0.5">ملاحظة الإدارة: {r.note}</div>}
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

function Stat({ emoji, value, label }: { emoji: string; value: any; label: string }) {
  return (
    <div className="card text-center">
      <div className="text-2xl">{emoji}</div>
      <div className="text-xl font-black text-brand-ink">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}
