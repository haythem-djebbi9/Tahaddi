import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, PROGRAM_COLORS, PROGRAM_ICONS, PROGRAM_LABELS, TRACKS } from '../../api';
import { InnerHero, SectionHeader, CtaBanner, Testimonials } from '../../components/marketing';
import { ActivityTool, TutorTool, WorksheetTool } from '../../components/TrackTools';
import { SubjectIcon } from '../../components/PackageUi';

// Brand programme behind each skill, with its own detailed page when there is one.
const PROGRAM_INFO: Record<string, { brand: string; to?: string; desc: string; ages: string }> = {
  BRAIN: { brand: 'تحدي الدماغ', to: '/programs/brain', ages: '6 - 12 سنة', desc: 'الذاكرة، المنطق، حل المشكلات والتفكير الإبداعي بألغاز وتحديات ممتعة.' },
  INTELLIGENCE: { brand: 'تنمية الذكاء والتركيز', to: '/programs/intelligence', ages: '4 - 12 سنة', desc: 'التركيز والانتباه والملاحظة وسرعة البديهة بأنشطة تفاعلية.' },
  READING: { brand: 'تحدي القراءة', to: '/programs/reading', ages: '4 - 9 سنوات', desc: 'الحروف والأصوات، تكوين الكلمات، ثم القراءة والفهم خطوة بخطوة.' },
  NUMBERS: { brand: 'تأسيس الحساب', ages: '4 - 7 سنوات', desc: 'العدّ والأعداد والمقارنة والجمع والطرح البسيط باللعب والصور.' },
  CURRICULUM: { brand: 'المنظومة الدراسية', to: '/packages', ages: 'السنة 1 - 6', desc: 'دروس المواد حسب البرنامج الرسمي للابتدائي، في باقات لكل سنة.' },
};

const TRUST: Record<string, { icon: any; text: string }[]> = {
  DEVELOPMENT: [{ icon: 'brain', text: 'المهارات العقلية' }, { icon: 'bulb', text: 'المهارات الذكية' }, { icon: 'target', text: 'تحديات يومية' }, { icon: 'chart', text: 'تقدّم واضح' }],
  FOUNDATION: [{ icon: 'book', text: 'الحروف والقراءة' }, { icon: 'numbers', text: 'الأعداد والحساب' }, { icon: 'puzzle', text: 'تعلّم باللعب' }, { icon: 'heart', text: 'ثقة بالنفس' }],
  EDUCATION: [{ icon: 'person', text: 'من السنة 1 إلى 6' }, { icon: 'book', text: 'كل المواد' }, { icon: 'shield', text: 'محتوى مراجَع' }, { icon: 'chart', text: 'متابعة الأولياء' }],
};

export default function TrackPage({ track }: { track: 'DEVELOPMENT' | 'FOUNDATION' | 'EDUCATION' }) {
  const t = TRACKS.find((x) => x.key === track)!;
  const [courses, setCourses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [packs, setPacks] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    api.get('/courses/public', { params: { track } }).then((r) => setCourses(r.data)).catch(() => {});
    api.get('/reviews/public').then((r) => setReviews(r.data.items.filter((x: any) => x.track === track))).catch(() => {});
    if (track === 'EDUCATION') {
      api.get('/packages/subjects').then((r) => setSubjects(r.data)).catch(() => {});
      api.get('/packages/public').then((r) => setPacks(r.data)).catch(() => {});
    }
  }, [track]);

  return (
    <div className="overflow-hidden">
      <InnerHero img={t.hero}
        title={<>{t.title.replace(t.label, '')}<span className={t.accent}>{t.label}</span></>}
        subtitle={t.tagline} desc={t.desc} trust={TRUST[track]} />

      {/* the programs of this track */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHeader title={`ماذا تضمّ ${t.title}؟`} subtitle={t.tagline} />
        <div className={`grid gap-6 ${t.programs.length > 1 ? 'md:grid-cols-2' : 'max-w-2xl mx-auto'}`}>
          {t.programs.map((p) => {
            const info = PROGRAM_INFO[p];
            const n = courses.filter((c) => c.program === p).length;
            return (
              <div key={p} className={`rounded-3xl p-7 bg-gradient-to-b ${t.color} shadow-soft flex flex-col`}>
                <div className="flex items-center gap-3">
                  <div className="text-5xl">{PROGRAM_ICONS[p]}</div>
                  <div>
                    <div className="text-sm font-bold text-slate-500">{info.brand}</div>
                    <h3 className="text-2xl font-black text-brand-navy">{PROGRAM_LABELS[p]}</h3>
                  </div>
                </div>
                <p className="text-slate-600 mt-3 leading-relaxed flex-1">{info.desc}</p>
                <div className="flex flex-wrap gap-2 mt-4 text-xs font-bold">
                  <span className="chip bg-white/80">👧 {info.ages}</span>
                  <span className="chip bg-white/80">📚 {n === 0 ? 'دورات قريباً' : n === 1 ? 'دورة واحدة' : n === 2 ? 'دورتان' : n <= 10 ? `${n} دورات` : `${n} دورة`}</span>
                </div>
                {info.to && <Link to={info.to} className={`${t.btn} mt-5 self-start text-sm`}>اكتشف البرنامج ←</Link>}
              </div>
            );
          })}
        </div>
      </section>

      {/* education track: subjects and grade packages */}
      {track === 'EDUCATION' && (
        <section className="bg-violet-50/60 py-14">
          <div className="mx-auto max-w-7xl px-4">
            <SectionHeader title="المواد الدراسية" subtitle="اختر مادة وسنة، واطلب الباقة — تُفعَّل بعد موافقة الإدارة" />
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-8">
              {subjects.map((s) => (
                <div key={s.id} className="tile bg-white">
                  <div className="h-14 grid place-items-center"><SubjectIcon icon={s.icon} size={44} /></div>
                  <div className="font-black text-brand-navy text-sm">{s.name}</div>
                </div>
              ))}
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {packs.slice(0, 8).map((p) => (
                <Link key={p.id} to="/packages" className="card hover:-translate-y-1 transition">
                  <div className="text-xs font-bold text-brand-purple">{p.grade}</div>
                  <div className="font-black text-brand-navy mt-1">{p.title}</div>
                  <div className="text-xs text-slate-500 mt-1">{p.courseCount} دورة</div>
                </Link>
              ))}
            </div>
            <div className="text-center mt-6"><Link to="/packages" className="btn-pink">كل الباقات حسب السنة ←</Link></div>
          </div>
        </section>
      )}

      {/* AI tool of the track */}
      <section className="mx-auto max-w-5xl px-4 py-14">
        {track === 'DEVELOPMENT' && <ActivityTool />}
        {track === 'FOUNDATION' && <WorksheetTool />}
        {track === 'EDUCATION' && <TutorTool />}
      </section>

      {/* courses of the track */}
      {courses.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-14">
          <SectionHeader title={`دورات ${t.title}`} subtitle="سجّل طفلك وابدأ اليوم" />
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((c) => (
              <div key={c.id} className="card flex flex-col hover:-translate-y-1 transition">
                <span className={`chip self-start ${PROGRAM_COLORS[c.program]}`}>{PROGRAM_ICONS[c.program]} {PROGRAM_LABELS[c.program]}</span>
                <h3 className="font-black text-brand-navy mt-3">{c.title}</h3>
                <p className="text-sm text-slate-500 mt-1 line-clamp-2 flex-1">{c.metaDescription || c.description}</p>
                <div className="flex items-center justify-between mt-4 text-xs text-slate-500">
                  <span>👧 {c.ageMin}-{c.ageMax} سنة • {c.lessons?.length || 0} دروس</span>
                  <Link to="/register" className="font-black text-brand-pink">ابدأ ←</Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-14">
          <SectionHeader title={`ماذا يقول الأولياء عن ${t.title}؟`} />
          <Testimonials items={reviews.slice(0, 3).map((r) => ({ name: r.parentName, sub: r.region, text: r.text }))} />
        </section>
      )}

      <CtaBanner title={`ابدأ ${t.title} مع طفلك`} subtitle="حساب مجاني للولي، وتقارير واضحة عن تقدّم طفلك" />
    </div>
  );
}
