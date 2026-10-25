import { useEffect, useRef, useState } from 'react';
import { api } from '../api';

interface Props {
  input: any; // { title, slug, description, metaTitle, metaDescription, keywords, content }
  onApplyAI?: (ai: { metaTitle?: string; metaDescription?: string; keywords?: string[] }) => void;
}

function Gauge({ label, score }: { label: string; score: number }) {
  const color = score >= 75 ? '#22C55E' : score >= 45 ? '#FBBF24' : '#EF4444';
  const r = 26, c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center">
      <svg width="72" height="72" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#E2E8F0" strokeWidth="8" />
        <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={c} strokeDashoffset={c - (c * score) / 100}
          strokeLinecap="round" transform="rotate(-90 36 36)" />
        <text x="36" y="42" textAnchor="middle" fontSize="18" fontWeight="800" fill={color}>{score}</text>
      </svg>
      <div className="text-xs font-black text-slate-600 mt-1">{label}</div>
    </div>
  );
}

export function SeoPanel({ input, onApplyAI }: Props) {
  const [report, setReport] = useState<any>(null);
  const [ai, setAi] = useState<any>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const timer = useRef<any>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      api.post('/seo/analyze', input).then((r) => setReport(r.data)).catch(() => {});
    }, 500);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(input)]);

  const suggest = async () => {
    setLoadingAI(true);
    try {
      const { data } = await api.post('/seo/suggest', input);
      setReport(data);
      setAi(data.ai);
    } finally { setLoadingAI(false); }
  };

  if (!report) return <div className="card text-slate-400 text-sm">احسب تحليل SEO…</div>;

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-black text-brand-ink">تحليل SEO / GEO</h3>
        <span className="text-xs text-slate-400">تحديث تلقائي أثناء الكتابة</span>
      </div>
      <div className="flex justify-around">
        <Gauge label="SEO" score={report.seo.score} />
        <Gauge label="GEO" score={report.geo.score} />
        <Gauge label="الإجمالي" score={report.overall} />
      </div>

      <div className="space-y-1.5 max-h-56 overflow-auto scrollbar-thin pr-1">
        {[...report.seo.checks, ...report.geo.checks].map((c: any) => (
          <div key={c.id} className="flex items-start gap-2 text-sm">
            <span className={c.ok ? 'text-brand-green' : 'text-slate-300'}>{c.ok ? '✓' : '○'}</span>
            <span className={c.ok ? 'text-slate-600' : 'text-slate-500 font-medium'}>{c.label}</span>
          </div>
        ))}
      </div>

      {report.suggestions?.length > 0 && (
        <details className="bg-amber-50 rounded-2xl p-3">
          <summary className="font-bold text-amber-700 text-sm cursor-pointer">
            {report.suggestions.length} اقتراح للتحسين
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-amber-800">
            {report.suggestions.slice(0, 10).map((s: string, i: number) => <li key={i}>• {s}</li>)}
          </ul>
        </details>
      )}

      <button onClick={suggest} disabled={loadingAI} className="btn-blue w-full text-sm">
        {loadingAI ? 'يفكر دمدوم…' : '✨ اقتراحات ذكية (Gemini)'}
      </button>

      {ai && (
        <div className="bg-blue-50 rounded-2xl p-4 space-y-2 text-sm">
          {ai.metaTitle && <div><b>عنوان مقترح:</b> {ai.metaTitle}</div>}
          {ai.metaDescription && <div><b>وصف مقترح:</b> {ai.metaDescription}</div>}
          {ai.keywords && <div><b>كلمات مفتاحية:</b> {ai.keywords.join('، ')}</div>}
          {ai.geoTip && <div className="text-blue-700"><b>GEO:</b> {ai.geoTip}</div>}
          {onApplyAI && (
            <button onClick={() => onApplyAI(ai)} className="btn-pink text-xs mt-1">تطبيق الاقتراحات</button>
          )}
        </div>
      )}
      {report.aiEnabled === false && (
        <div className="text-xs text-slate-400 text-center">💡 أضف مفتاح Gemini في backend/.env لتفعيل الاقتراحات الذكية.</div>
      )}
    </div>
  );
}
