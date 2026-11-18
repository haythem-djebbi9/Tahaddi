import { useMemo, useRef, useState } from 'react';

const fmtDate = (t: string, bucket: string) => {
  const d = new Date(t + 'T00:00:00Z');
  return bucket === 'month' ? d.toLocaleDateString('ar-TN', { month: 'short', year: '2-digit', timeZone: 'UTC' }) : d.toLocaleDateString('ar-TN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
};

/** One measure over time: thin 2px line, light area, recessive grid, crosshair + tooltip on hover. */
export function LineChart({ data, bucket, fmt = (v) => String(v), height = 170 }: { data: { t: string; v: number }[]; bucket: string; fmt?: (v: number) => string; height?: number }) {
  const W = 600, H = height, P = { l: 34, r: 10, t: 10, b: 22 };
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const max = Math.max(1, ...data.map((d) => d.v));
  const nice = useMemo(() => { const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / p) * p; }, [max]);
  const x = (i: number) => P.l + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - v / nice) * (H - P.t - P.b);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.v).toFixed(1)}`).join(' ');
  const area = data.length ? `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z` : '';
  const move = (e: React.MouseEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - P.l) / (W - P.l - P.r)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  const ticks = [0, nice / 2, nice];
  const labels = data.length > 1 ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : [0];
  return (
    <div className="relative" dir="ltr">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" onMouseMove={move} onMouseLeave={() => setHover(null)} role="img">
        {ticks.map((v) => (
          <g key={v}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#eef2f7" />
            <text x={P.l - 6} y={y(v) + 4} fontSize="10" textAnchor="end" fill="#94a3b8">{fmt(v)}</text></g>
        ))}
        {labels.map((i) => <text key={i} x={x(i)} y={H - 6} fontSize="10" textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} fill="#94a3b8">{data[i] && fmtDate(data[i].t, bucket)}</text>)}
        <path d={area} fill="#0ea5e9" opacity="0.08" />
        <path d={line} fill="none" stroke="#0ea5e9" strokeWidth="2" strokeLinejoin="round" />
        {hover !== null && data[hover] && (
          <g><line x1={x(hover)} x2={x(hover)} y1={P.t} y2={y(0)} stroke="#94a3b8" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(data[hover].v)} r="4.5" fill="#0ea5e9" stroke="#fff" strokeWidth="2" /></g>
        )}
      </svg>
      {hover !== null && data[hover] && (
        <div className="pointer-events-none absolute -top-2 bg-brand-navy text-white text-xs rounded-lg px-2 py-1 shadow" style={{ left: `${(x(hover) / W) * 100}%`, transform: 'translate(-50%,-100%)' }}>
          <b>{fmt(data[hover].v)}</b> · {fmtDate(data[hover].t, bucket)}
        </div>
      )}
    </div>
  );
}

/** KPI tile with the change against the previous period (arrow + text, never colour alone). */
export function Kpi({ emoji, label, value, prev, fmt = (v) => String(v), invert }: { emoji: string; label: string; value: number; prev: number; fmt?: (v: number) => string; invert?: boolean }) {
  const diff = prev ? Math.round(((value - prev) / prev) * 100) : value ? 100 : 0;
  const up = diff > 0, flat = diff === 0;
  const good = invert ? !up : up;
  return (
    <div className="card py-4">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-500"><span className="text-xl">{emoji}</span>{label}</div>
      <div className="text-2xl font-black text-brand-ink tabular-nums mt-1">{fmt(value)}</div>
      <div className={`text-xs font-bold mt-0.5 ${flat ? 'text-slate-400' : good ? 'text-emerald-600' : 'text-rose-600'}`}>
        {!prev && value ? '▲ جديد في هذه الفترة' : flat ? '— بلا تغيير' : `${up ? '▲' : '▼'} ${Math.abs(diff)}%`} <span className="text-slate-400 font-normal">مقابل الفترة السابقة ({fmt(prev)})</span>
      </div>
    </div>
  );
}
