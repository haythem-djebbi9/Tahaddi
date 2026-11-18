import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { money } from '../../cart';
import { CONSULT_CATS } from '../public/Consultations';
import { GOVERNORATES } from '../../cart';
import { Kpi, LineChart } from '../../components/BiCharts';
import { LEVEL_STYLE } from './AdminTests';

const PERIODS = [[7, '7 أيام'], [30, '30 يوماً'], [90, '3 أشهر'], [365, 'سنة']] as const;
const SERIES = [
  { key: 'signups', emoji: '👥', label: 'حسابات جديدة' }, { key: 'orders', emoji: '🧾', label: 'طلبات الكتب' },
  { key: 'revenue', emoji: '💰', label: 'قيمة الطلبات (د.ت)', money: true }, { key: 'lessons', emoji: '✅', label: 'دروس مكتملة' },
  { key: 'games', emoji: '🎮', label: 'ألعاب لُعبت' }, { key: 'tests', emoji: '📝', label: 'اختبارات أُنجزت' },
  { key: 'consultations', emoji: '💬', label: 'طلبات استشارة' }, { key: 'salonVisitors', emoji: '🎪', label: 'زوار الصالونات' },
];

/** BI: period + region filters, KPIs vs previous period, one chart per measure, funnel and test levels. */
function BiSection() {
  const [days, setDays] = useState(30);
  const [region, setRegion] = useState('');
  const [d, setD] = useState<any>(null);
  useEffect(() => { setD(null); api.get('/admin/bi', { params: { days, region: region || undefined } }).then((r) => setD(r.data)); }, [days, region]);
  const k = d?.kpis;
  const testTotal = d ? Object.values(d.tests.levels).reduce((a: number, b: any) => a + b, 0) as number : 0;
  return (
    <div className="mb-8">
      {/* filters: one row above the charts */}
      <div className="card mb-4 flex flex-wrap items-center gap-3 py-3">
        <span className="font-black text-brand-navy">📊 لوحة القيادة</span>
        <div className="flex gap-1 bg-slate-100 rounded-full p-1">
          {PERIODS.map(([n, l]) => <button key={n} onClick={() => setDays(n)} className={`px-3 py-1 rounded-full text-sm font-bold ${days === n ? 'bg-white shadow text-brand-purple' : 'text-slate-600'}`}>{l}</button>)}
        </div>
        <select className="input w-auto py-1.5" value={region} onChange={(e) => setRegion(e.target.value)}><option value="">🗺️ كل الولايات</option>{GOVERNORATES.map((g) => <option key={g}>{g}</option>)}</select>
        {d && <span className="text-xs text-slate-400 mr-auto">التجميع: {({ day: 'يومي', week: 'أسبوعي', month: 'شهري' } as any)[d.range.bucket]}</span>}
      </div>
      {!d ? <div className="card text-slate-400">تحميل…</div> : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <Kpi emoji="👥" label="حسابات جديدة" value={k.signups.value} prev={k.signups.prev} />
            <Kpi emoji="✅" label="دروس مكتملة" value={k.lessons.value} prev={k.lessons.prev} />
            <Kpi emoji="📝" label="معدّل الاختبارات /20" value={k.avgTest.value} prev={k.avgTest.prev} />
            <Kpi emoji="💰" label="قيمة الطلبات" value={k.revenue.value} prev={k.revenue.prev} fmt={(v) => money(v)} />
          </div>
          <div className="grid md:grid-cols-2 gap-4 mb-4">
            {SERIES.map((s) => (
              <div key={s.key} className="card">
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className="font-black text-brand-navy text-sm">{s.emoji} {s.label}</h3>
                  <span className="text-lg font-black tabular-nums text-brand-ink">{s.money ? money(k[s.key].value) : k[s.key].value}</span>
                </div>
                <LineChart data={d.series[s.key]} bucket={d.range.bucket} fmt={(v) => (s.money ? `${Math.round(v)}` : `${Math.round(v * 10) / 10}`)} />
              </div>
            ))}
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            <Panel title="🪜 مسار التلاميذ">
              <Bars items={[
                { label: 'تلاميذ مسجّلون', value: d.funnel.students }, { label: 'في دورة', value: d.funnel.enrolled },
                { label: 'أكملوا درساً', value: d.funnel.learning }, { label: 'اجتازوا اختباراً', value: d.funnel.tested },
              ]} />
            </Panel>
            <Panel title="🎯 مستويات التلاميذ في الاختبارات">
              {testTotal === 0 ? <p className="text-sm text-slate-400">لا نتائج اختبارات بعد.</p> : ['ممتاز', 'جيد', 'متوسط', 'يحتاج دعماً'].map((l) => {
                const n = d.tests.levels[l] || 0;
                return (
                  <div key={l} className="grid grid-cols-[95px_1fr_auto] items-center gap-2 text-sm mb-2" title={`${l}: ${n}`}>
                    <span className={`chip text-xs justify-center ${LEVEL_STYLE[l]}`}>{l}</span>
                    <div className="h-3 bg-slate-100 rounded-full"><div className="h-full rounded-full bg-sky-500" style={{ width: `${(n / testTotal) * 100}%`, minWidth: n ? 6 : 0 }} /></div>
                    <span className="font-black w-6 text-left tabular-nums">{n}</span>
                  </div>
                );
              })}
            </Panel>
            <Panel title="📚 المعدّل حسب المادة (/20)">
              {d.tests.bySubject.length === 0 ? <p className="text-sm text-slate-400">لا نتائج بعد.</p> : <Bars items={d.tests.bySubject.map((x: any) => ({ label: x.subject, value: x.avg }))} />}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

// One measure per chart, one hue (magnitude), thin bars with a rounded data end, hover tooltip on every bar.
function Bars({ items, unit = '', fmt }: { items: { label: string; value: number }[]; unit?: string; fmt?: (v: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const show = fmt || ((v: number) => `${v}${unit}`);
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="group grid grid-cols-[110px_1fr_auto] items-center gap-3 text-sm" title={`${i.label}: ${show(i.value)}`}>
          <span className="text-slate-600 truncate">{i.label}</span>
          <div className="h-3.5 bg-slate-100 rounded-full">
            <div className="h-full rounded-full bg-sky-500 group-hover:bg-sky-600 transition-all" style={{ width: `${(i.value / max) * 100}%`, minWidth: i.value ? 6 : 0 }} />
          </div>
          <span className="font-black text-brand-ink tabular-nums w-16 text-left">{show(i.value)}</span>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, children, className = '' }: { title: string; children: any; className?: string }) {
  return <div className={`card ${className}`}><h2 className="font-black text-brand-navy mb-4">{title}</h2>{children}</div>;
}

function Tile({ emoji, label, value, note }: { emoji: string; label: string; value: any; note?: string }) {
  return (
    <div className="card text-center">
      <div className="text-2xl">{emoji}</div>
      <div className="text-2xl font-black text-brand-ink tabular-nums">{value}</div>
      <div className="text-xs font-bold text-slate-500">{label}</div>
      {note && <div className="text-[11px] text-slate-400 mt-0.5">{note}</div>}
    </div>
  );
}

const ROLE_LABELS: Record<string, string> = { PARENT: 'أولياء', STUDENT: 'تلاميذ', TEACHER: 'معلمون', PARTNER: 'شركاء', ADMIN: 'إدارة' };
const STATUS_LABELS: Record<string, string> = { NEW: 'جديد', CONFIRMED: 'مؤكد', SHIPPED: 'قيد التوصيل', DELIVERED: 'مُسلَّم', CANCELLED: 'ملغى', SCHEDULED: 'موعد محدد', DONE: 'تمت', CLOSED: 'مغلقة', PENDING: 'قيد المراجعة', APPROVED: 'معتمد', SUSPENDED: 'موقوف' };
const REGION_METRICS = [
  { key: 'parents', label: 'أولياء' }, { key: 'students', label: 'تلاميذ' }, { key: 'partners', label: 'شركاء' },
  { key: 'orders', label: 'طلبات' }, { key: 'revenue', label: 'مبيعات' }, { key: 'consultations', label: 'استشارات' }, { key: 'salonVisitors', label: 'زوار الصالونات' },
];

export default function AdminStats() {
  const nav = useNavigate();
  const [s, setS] = useState<any>(null);
  const [metric, setMetric] = useState('students');
  useEffect(() => { api.get('/admin/stats').then((r) => setS(r.data)); }, []);
  const regions = useMemo(() => (s ? [...s.regions].sort((a: any, b: any) => b[metric] - a[metric]) : []), [s, metric]);
  if (!s) return <DashboardShell title="الإحصائيات" accent="purple"><div className="card">تحميل…</div></DashboardShell>;

  const totalUsers = Object.values(s.users.byRole).reduce((a: number, b: any) => a + b, 0) as number;
  const consultTotal = Object.values(s.consultations.byCategory).reduce((a: number, b: any) => a + b, 0) as number;
  const activeRegions = s.regions.filter((r: any) => r.parents + r.students + r.partners + r.orders + r.consultations > 0).length;

  return (
    <DashboardShell title="لوحة القيادة والإحصائيات (BI)" accent="purple"
      right={<button onClick={() => nav('/admin')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← لوحة الإدارة</button>}>
      <BiSection />
      <h2 className="text-lg font-black text-brand-ink mb-3">📋 التفاصيل (كل الفترات)</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
        <Tile emoji="👥" label="المستخدمون" value={totalUsers} />
        <Tile emoji="🗺️" label="ولايات نشطة" value={`${activeRegions}/24`} />
        <Tile emoji="🤝" label="شركاء معتمدون" value={s.partners.byStatus.APPROVED || 0} note={s.partners.byStatus.PENDING ? `${s.partners.byStatus.PENDING} قيد المراجعة` : undefined} />
        <Tile emoji="⭐" label="رضا الأولياء" value={s.reviews.average || '–'} note={`${s.reviews.approved} رأياً`} />
        <Tile emoji="💬" label="استشارات" value={consultTotal} note={s.consultations.urgentOpen ? `⚠️ ${s.consultations.urgentOpen} أولوية عالية` : undefined} />
        <Tile emoji="💰" label="مبيعات مُسلَّمة" value={money(s.orders.revenueDelivered)} />
        <Tile emoji="✅" label="دروس مكتملة" value={s.learning.lessonsCompleted} />
        <Tile emoji="🎮" label="ألعاب لُعبت" value={s.learning.gamesPlayed} note={`متوسط ${s.learning.avgGameScore}%`} />
      </div>

      {/* regions */}
      <div className="card mb-6">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <h2 className="font-black text-brand-navy">🗺️ الولايات</h2>
          <div className="flex flex-wrap gap-1">
            {REGION_METRICS.map((m) => (
              <button key={m.key} onClick={() => setMetric(m.key)} className={`px-3 py-1 rounded-full text-xs font-bold ${metric === m.key ? 'bg-brand-purple text-white' : 'bg-slate-100 text-slate-600'}`}>{m.label}</button>
            ))}
          </div>
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <Bars items={regions.slice(0, 12).map((r: any) => ({ label: r.region, value: r[metric] }))} fmt={metric === 'revenue' ? (v) => money(v) : undefined} />
          <div className="overflow-x-auto max-h-[420px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white"><tr className="text-slate-400 border-b">{['الولاية', ...REGION_METRICS.map((m) => m.label)].map((h) => <th key={h} className="py-2 text-right font-bold">{h}</th>)}</tr></thead>
              <tbody>{regions.map((r: any) => (
                <tr key={r.region} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="py-1.5 font-bold text-brand-ink">{r.region}</td>
                  {REGION_METRICS.map((m) => <td key={m.key} className={`tabular-nums ${m.key === metric ? 'font-black text-brand-purple' : 'text-slate-600'}`}>{m.key === 'revenue' ? Number(r.revenue).toFixed(0) : r[m.key]}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        <Panel title="🚀 الدورات حسب المسار">
          <Bars items={s.learning.tracks.map((t: any) => ({ label: t.label, value: t.courses }))} unit=" دورة" />
        </Panel>
        <Panel title="🧒 التسجيلات حسب المسار">
          <Bars items={s.learning.tracks.map((t: any) => ({ label: t.label, value: t.enrollments }))} unit=" تسجيل" />
        </Panel>
        <Panel title="📚 التسجيلات حسب البرنامج">
          <Bars items={s.learning.programs.map((p: any) => ({ label: p.label, value: p.enrollments }))} />
        </Panel>
        <Panel title="📈 التسجيلات الجديدة (آخر 6 أشهر)">
          <Bars items={s.users.byMonth.map((m: any) => ({ label: m.month, value: m.n }))} unit=" حساب" />
        </Panel>
        <Panel title="👥 المستخدمون حسب الصفة">
          <Bars items={Object.entries(s.users.byRole).map(([k, v]: any) => ({ label: ROLE_LABELS[k] || k, value: v }))} />
        </Panel>
        <Panel title="⭐ توزيع تقييمات الأولياء">
          <Bars items={s.reviews.distribution.map((d: any) => ({ label: '★'.repeat(d.rating), value: d.n }))} unit=" رأي" />
          {s.reviews.pending > 0 && <button onClick={() => nav('/admin/community?tab=reviews')} className="text-sm font-bold text-brand-pink mt-3">{s.reviews.pending} رأي بانتظار المراجعة ←</button>}
        </Panel>
        <Panel title="💬 الاستشارات حسب المجال">
          <Bars items={Object.entries(s.consultations.byCategory).map(([k, v]: any) => ({ label: CONSULT_CATS[k]?.label || k, value: v }))} />
        </Panel>
        <Panel title="👶 الاستشارات حسب عمر الطفل">
          <Bars items={['3-5', '6-8', '9-12', '13+'].map((b) => ({ label: `${b} سنوات`, value: s.consultations.byAge[b] || 0 }))} />
        </Panel>
        <Panel title="🧾 الطلبات حسب الحالة">
          <Bars items={Object.entries(s.orders.byStatus).map(([k, v]: any) => ({ label: STATUS_LABELS[k] || k, value: v }))} />
          {s.orders.discountsGiven > 0 && <div className="text-xs text-slate-500 mt-3">تخفيضات الشركاء على الطلبات المسلَّمة: {money(s.orders.discountsGiven)}</div>}
        </Panel>
        <Panel title="🏆 الأكثر مبيعاً (قطع)">
          {s.orders.topProducts.length ? <Bars items={s.orders.topProducts.map((p: any) => ({ label: p.title, value: p.qty }))} unit=" قطعة" /> : <p className="text-sm text-slate-400">لا مبيعات بعد.</p>}
        </Panel>
      </div>

      <Panel title="🤝 أنشط الشركاء">
        {s.partners.top.length === 0 ? <p className="text-sm text-slate-400">لا شركاء معتمدين بعد.</p> : (
          <table className="w-full text-sm">
            <thead><tr className="text-slate-400 text-xs border-b"><th className="text-right py-2">الشريك</th><th className="text-right">الولاية</th><th>مجموعات</th><th>تلاميذ</th></tr></thead>
            <tbody>{s.partners.top.map((p: any) => (
              <tr key={p.organization} className="border-b border-slate-50"><td className="py-2 font-bold">{p.organization}</td><td>{p.region}</td><td className="text-center">{p.groups}</td><td className="text-center font-black text-brand-blue">{p.students}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Panel>
    </DashboardShell>
  );
}
