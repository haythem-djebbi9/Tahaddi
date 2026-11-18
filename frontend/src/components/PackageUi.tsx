import { ICONS, IconName, Icon3D } from './marketing';

// Literal class names per subject colour (Tailwind needs them spelled out).
export const SUBJECT_COLORS: Record<string, { bg: string; text: string; border: string; btn: string; label: string }> = {
  pink: { bg: 'bg-pink-50', text: 'text-brand-pink', border: 'border-pink-200', btn: 'bg-brand-pink hover:bg-pink-600', label: 'وردي' },
  blue: { bg: 'bg-sky-50', text: 'text-brand-blue', border: 'border-sky-200', btn: 'bg-brand-blue hover:bg-blue-600', label: 'أزرق' },
  green: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200', btn: 'bg-emerald-500 hover:bg-emerald-600', label: 'أخضر' },
  purple: { bg: 'bg-violet-50', text: 'text-brand-purple', border: 'border-violet-200', btn: 'bg-brand-purple hover:bg-violet-600', label: 'بنفسجي' },
  sky: { bg: 'bg-cyan-50', text: 'text-cyan-600', border: 'border-cyan-200', btn: 'bg-cyan-500 hover:bg-cyan-600', label: 'سماوي' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200', btn: 'bg-amber-400 hover:bg-amber-500', label: 'ذهبي' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200', btn: 'bg-orange-500 hover:bg-orange-600', label: 'برتقالي' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-200', btn: 'bg-rose-500 hover:bg-rose-600', label: 'أحمر' },
};
export const colorOf = (c?: string) => SUBJECT_COLORS[c || 'blue'] || SUBJECT_COLORS.blue;

// Icons offered when creating a subject.
export const SUBJECT_ICON_CHOICES: IconName[] = [
  'book', 'numbers', 'bulb', 'play', 'rocket', 'heart', 'brain', 'puzzle', 'palette', 'gears',
  'trophy', 'star', 'cubes', 'plant', 'headBrain', 'maze', 'gamepad', 'chart',
];

export const BILLING: Record<string, string> = { ONE_TIME: 'دفعة واحدة', MONTHLY: '/ شهرياً', YEARLY: '/ سنوياً' };

/** «49.900 د.ت / شهرياً» with the old price struck through, or «مجانية» when the price is 0. */
export function PackPrice({ p, big }: { p: any; big?: boolean }) {
  if (!Number(p.price)) return <span className={`font-black text-emerald-600 ${big ? 'text-2xl' : ''}`}>مجانية</span>;
  return (
    <span className="inline-flex items-baseline gap-2 flex-wrap">
      <span className={`font-black text-brand-pink tabular-nums ${big ? 'text-2xl' : ''}`}>{Number(p.price).toFixed(3)} د.ت</span>
      <span className="text-xs text-slate-500">{BILLING[p.billing] || ''}</span>
      {p.oldPrice ? <span className="text-sm text-slate-400 line-through tabular-nums">{Number(p.oldPrice).toFixed(3)}</span> : null}
      {p.oldPrice ? <span className="chip bg-rose-50 text-rose-600 text-[11px]">-{Math.round((1 - Number(p.price) / Number(p.oldPrice)) * 100)}%</span> : null}
    </span>
  );
}

export function SubjectIcon({ icon, size = 44 }: { icon?: string; size?: number }) {
  if (icon && icon in ICONS) return <Icon3D name={icon as IconName} size={size} />;
  return <span style={{ fontSize: size * 0.7 }}>📘</span>;
}

export const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: '⏳ قيد المراجعة', cls: 'bg-amber-100 text-amber-700' },
  APPROVED: { label: '✓ مفعّلة', cls: 'bg-green-100 text-green-700' },
  REJECTED: { label: '✕ مرفوضة', cls: 'bg-red-100 text-red-600' },
  REVOKED: { label: '⊘ ملغاة', cls: 'bg-slate-100 text-slate-500' },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] || STATUS.PENDING;
  return <span className={`chip text-xs ${s.cls}`}>{s.label}</span>;
}

export const REQUESTER: Record<string, string> = { STUDENT: 'الطالب', PARENT: 'ولي الأمر', ADMIN: 'الإدارة' };
