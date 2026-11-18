import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, PROGRAM_ICONS } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';

export default function PartnerGroup() {
  const { id } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [myCourses, setMyCourses] = useState<any[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [kid, setKid] = useState({ fullName: '', age: 6, username: '', password: '' });
  const [created, setCreated] = useState<any>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const load = () => api.get(`/partners/groups/${id}`).then((r) => { setData(r.data); setPicked(r.data.group.courses.map((c: any) => c.id)); });
  useEffect(() => { load(); api.get('/courses/mine').then((r) => setMyCourses(r.data)); }, [id]);

  if (!data) return <DashboardShell title="المجموعة" accent="blue"><div className="card">تحميل…</div></DashboardShell>;
  const g = data.group;

  const addKid = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setCreated(null);
    try {
      const { data: r } = await api.post(`/partners/groups/${id}/students`, { ...kid, username: kid.username || undefined, password: kid.password || undefined });
      setCreated(r); setKid({ fullName: '', age: kid.age, username: '', password: '' }); load();
    } catch (e: any) { setErr([].concat(e?.response?.data?.message || 'خطأ').join(' • ')); }
  };
  const removeKid = async (studentId: string, name: string) => {
    if (!confirm(`إخراج ${name} من المجموعة؟ (يبقى حسابه)`)) return;
    await api.delete(`/partners/groups/${id}/students/${studentId}`); load();
  };
  const saveCourses = async () => {
    setMsg('');
    try { await api.put(`/partners/groups/${id}/courses`, { courseIds: picked }); setMsg('✓ تم ربط الدورات وتسجيل التلاميذ'); load(); }
    catch (e: any) { setMsg('✗ ' + [].concat(e?.response?.data?.message || 'خطأ').join(' • ')); }
  };
  const removeGroup = async () => {
    if (!confirm('حذف المجموعة؟ تبقى حسابات التلاميذ ودوراتك.')) return;
    await api.delete(`/partners/groups/${id}`); nav('/partner?tab=groups');
  };
  const copy = async () => { try { await navigator.clipboard.writeText(g.joinCode); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } };

  return (
    <DashboardShell title="المجموعة" accent="blue"
      right={<button onClick={() => nav('/partner?tab=groups')} className="bg-white/20 rounded-full px-3 py-1.5 text-sm font-bold">← مجموعاتي</button>}>
      <div className="card mb-5 flex items-center gap-4 flex-wrap">
        <div className="text-5xl">{g.emoji}</div>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-black text-brand-navy">{g.name}</h1>
          <div className="text-sm text-slate-500">{g.grade} {g.description && `• ${g.description}`}</div>
        </div>
        <div className="text-center bg-amber-50 rounded-2xl px-5 py-2">
          <div className="text-xs font-bold text-amber-700">رمز الانضمام</div>
          <button onClick={copy} className="text-2xl font-black text-amber-800 tracking-wider" dir="ltr" title="نسخ">{g.joinCode}</button>
          <div className="text-[11px] text-amber-700">{copied ? '✓ نُسخ' : 'يُدخله التلميذ في فضائه'}</div>
        </div>
        <Link to="/store" className="btn-pink text-sm">📚 اطلب كتباً للمجموعة</Link>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* members + progress */}
        <div className="lg:col-span-2 card">
          <h2 className="font-black text-brand-navy text-lg mb-3">🧒 التلاميذ ({data.members.length})</h2>
          {data.members.length === 0 ? <p className="text-slate-400 text-center py-6">لا تلاميذ بعد — أضفهم من النموذج أو شارك رمز الانضمام.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-slate-400 text-xs border-b">
                  <th className="text-right py-2">التلميذ</th><th>العمر</th><th>النقاط</th>
                  {g.courses.map((c: any) => <th key={c.id} className="max-w-[120px] truncate" title={c.title}>{c.title.slice(0, 14)}…</th>)}
                  <th>المعدّل</th><th></th>
                </tr></thead>
                <tbody>
                  {data.members.map((m: any) => (
                    <tr key={m.id} className="border-b border-slate-50">
                      <td className="py-2"><div className="font-bold text-brand-ink">{m.student.fullName}</div><div className="text-[11px] text-slate-400" dir="ltr">{m.student.username}</div></td>
                      <td className="text-center">{m.student.age}</td>
                      <td className="text-center">⭐ {m.student.points}</td>
                      {m.perCourse.map((pc: any) => (
                        <td key={pc.courseId} className="text-center px-1">
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden w-16 mx-auto"><div className="h-full bg-gradient-to-l from-brand-blue to-emerald-400" style={{ width: `${pc.percent}%` }} /></div>
                          <div className="text-[11px] text-slate-500">{pc.done}/{pc.total}</div>
                        </td>
                      ))}
                      <td className="text-center font-black text-brand-blue">{m.average}%</td>
                      <td><button onClick={() => removeKid(m.student.id, m.student.fullName)} className="text-red-400 text-xs">إخراج</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-5">
          {/* add a student */}
          <form onSubmit={addKid} className="card space-y-2">
            <h3 className="font-black text-brand-navy">+ إضافة تلميذ بحساب جديد</h3>
            {err && <div className="bg-red-50 text-red-600 rounded-xl p-2 text-sm font-bold">{err}</div>}
            {created && (
              <div className="bg-emerald-50 text-emerald-800 rounded-xl p-3 text-sm game-pop">
                ✓ أُنشئ حساب <b>{created.student.fullName}</b><br />
                اسم المستخدم: <b dir="ltr">{created.student.username}</b> — كلمة المرور: <b dir="ltr">{created.password}</b><br />
                <span className="text-xs">احتفظ بها وسلّمها للتلميذ أو وليّه.</span>
              </div>
            )}
            <input className="input" required minLength={2} placeholder="اسم التلميذ" value={kid.fullName} onChange={(e) => setKid({ ...kid, fullName: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={3} max={18} className="input" value={kid.age} onChange={(e) => setKid({ ...kid, age: +e.target.value })} />
              <input className="input" dir="ltr" placeholder="username (اختياري)" value={kid.username} onChange={(e) => setKid({ ...kid, username: e.target.value })} />
            </div>
            <input className="input" dir="ltr" placeholder="كلمة المرور (اختياري — تُولَّد تلقائياً)" value={kid.password} onChange={(e) => setKid({ ...kid, password: e.target.value })} />
            <button className="btn-blue w-full text-sm">إضافة إلى المجموعة</button>
          </form>

          {/* courses of the group */}
          <div className="card">
            <h3 className="font-black text-brand-navy mb-2">🎬 دورات المجموعة</h3>
            {myCourses.length === 0 ? <p className="text-sm text-slate-400">أنشئ دورة أولاً من «دوراتي».</p> : myCourses.map((c) => (
              <label key={c.id} className="flex items-center gap-2 py-1.5 text-sm font-bold text-slate-700">
                <input type="checkbox" checked={picked.includes(c.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, c.id] : picked.filter((x) => x !== c.id))} />
                {PROGRAM_ICONS[c.program]} {c.title}
              </label>
            ))}
            {msg && <div className={`text-sm font-bold mt-2 ${msg.startsWith('✓') ? 'text-emerald-600' : 'text-red-500'}`}>{msg}</div>}
            {myCourses.length > 0 && <button onClick={saveCourses} className="btn-pink w-full text-sm mt-2">حفظ وتسجيل التلاميذ</button>}
          </div>

          <button onClick={removeGroup} className="text-red-400 text-sm font-bold">🗑 حذف المجموعة</button>
        </div>
      </div>
    </DashboardShell>
  );
}
