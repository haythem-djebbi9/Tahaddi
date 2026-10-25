import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, PROGRAM_LABELS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';

export default function CourseView() {
  const { id } = useParams();
  const nav = useNavigate();
  const [course, setCourse] = useState<any>(null);
  const [prog, setProg] = useState<Record<string, any>>({});

  useEffect(() => {
    api.get(`/courses/${id}`).then((r) => setCourse(r.data));
    api.get(`/progress/course/${id}`).then((r) => setProg(r.data)).catch(() => {});
  }, [id]);

  if (!course) return <DashboardShell title="الدورة" accent="purple"><div className="card">تحميل…</div></DashboardShell>;

  const done = course.lessons.filter((l: any) => prog[l.id]?.completed).length;
  const percent = course.lessons.length ? Math.round((done / course.lessons.length) * 100) : 0;

  return (
    <DashboardShell title="الدورة" accent="purple"
      right={<button onClick={() => nav('/learn')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← عالمي</button>}>
      <div className="card bg-gradient-to-l from-purple-100 to-pink-100 mb-6">
        <span className="chip bg-white text-purple-700">{PROGRAM_LABELS[course.program]}</span>
        <h1 className="text-2xl font-black text-brand-ink mt-2">{course.title}</h1>
        <p className="text-slate-600 text-sm mt-1">{course.description}</p>
        <div className="h-3 bg-white/60 rounded-full overflow-hidden mt-3 max-w-md">
          <div className="h-full bg-gradient-to-l from-brand-purple to-brand-pink" style={{ width: `${percent}%` }} />
        </div>
        <div className="text-sm text-slate-600 mt-1">{done}/{course.lessons.length} دروس • {percent}%</div>
      </div>

      <h2 className="text-xl font-black text-brand-ink mb-3">الدروس</h2>
      <div className="space-y-3">
        {course.lessons.map((l: any, i: number) => {
          const d = prog[l.id]?.completed;
          return (
            <button key={l.id} onClick={() => nav(`/learn/lessons/${l.id}`)} className="card w-full text-right flex items-center gap-4 hover:-translate-y-0.5 transition">
              <div className={`w-11 h-11 rounded-full grid place-items-center font-black text-white ${d ? 'bg-brand-green' : 'bg-brand-purple'}`}>
                {d ? '✓' : i + 1}
              </div>
              <div className="flex-1">
                <div className="font-black text-brand-ink">{l.title}</div>
                <div className="text-xs text-slate-500">⏱️ {l.durationMin} دقيقة • ⭐ {l.points} نقطة {l.materials?.length ? `• 📄 ${l.materials.length} ملف` : ''}</div>
              </div>
              <span className="text-brand-pink font-bold text-sm">{d ? 'مراجعة' : 'ابدأ'} ←</span>
            </button>
          );
        })}
      </div>
    </DashboardShell>
  );
}
