import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, PROGRAM_LABELS, PROGRAM_COLORS } from '../../api';
import { Mascot } from '../../components/Mascot';

export default function Programs() {
  const [courses, setCourses] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>('');

  useEffect(() => {
    api.get('/courses/public', { params: filter ? { program: filter } : {} }).then((r) => setCourses(r.data));
  }, [filter]);

  const tabs = [
    { key: '', label: 'الكل' },
    { key: 'INTELLIGENCE', label: 'الذكاء والتركيز' },
    { key: 'READING', label: 'تحدي القراءة' },
    { key: 'BRAIN', label: 'تحدي الدماغ' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="text-center mb-8">
        <div className="flex justify-center mb-3"><Mascot size={90} /></div>
        <h1 className="section-title">برامجنا التعليمية</h1>
        <p className="text-slate-500 mt-2">3 برامج متكاملة لبناء جيل أكثر ذكاءً وإبداعاً</p>
      </div>

      <div className="flex flex-wrap gap-2 justify-center mb-8">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`px-4 py-2 rounded-full font-bold text-sm transition ${
              filter === t.key ? 'bg-brand-pink text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {courses.length === 0 ? (
        <div className="text-center text-slate-400 py-16">لا توجد دورات منشورة بعد.</div>
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          {courses.map((c) => (
            <div key={c.id} className="card hover:-translate-y-1 transition flex flex-col">
              <span className={`chip w-fit ${PROGRAM_COLORS[c.program]}`}>{PROGRAM_LABELS[c.program]}</span>
              <h3 className="font-black text-lg text-brand-ink mt-3">{c.title}</h3>
              <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">{c.metaDescription || c.description}</p>
              <div className="flex items-center gap-2 mt-3 text-xs text-slate-500">
                <span className="chip bg-slate-100">👶 {c.ageMin}-{c.ageMax} سنوات</span>
                <span className="chip bg-slate-100">{c.level}</span>
              </div>
              <Link to="/register" className="btn-pink mt-4 text-sm">ابدأ الآن ←</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
