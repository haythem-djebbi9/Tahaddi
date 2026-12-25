import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { picSet } from '../pic';

export type HowTo = { videoUrl: string; youtubeId: string };

type Slide = { img: string; title: string; text: string; tag: string; pos?: string };

/** «كيف تستعمل الموقع؟» in 9 scenes: the path of a family, from the first visit to the child's results. */
export const SITE_SLIDES: Slide[] = [
  { tag: 'مرحباً', img: '/assets/home/hero-scene.jpg', title: 'أهلاً بك في أكاديمية تحدي', text: 'منصة تعليمية للأطفال: دروس بالفيديو، ألعاب ذكية، اختبارات تقييم المستوى، وكتب تحدي. إليك كيف تستعملها في دقيقتين.', pos: 'left top' },
  { tag: 'الخطوة 1', img: '/assets/heroes/parents.jpg', title: 'أنشئ حساب العائلة', text: 'اضغط «ابدأ رحلة طفلك الآن» أعلى الصفحة، واكتب اسمك وبريدك الإلكتروني وكلمة مرور. حساب واحد لكل العائلة.' },
  { tag: 'الخطوة 2', img: '/assets/heroes/journey-l.jpg', title: 'أضف طفلك', text: 'في «أطفالي» اضغط «إضافة طفل»، واختر له اسم مستخدم وكلمة مرور. يدخل بهما إلى عالمه من أي هاتف أو حاسوب.' },
  { tag: 'الخطوة 3', img: '/assets/heroes/intelligence.jpg', title: 'اطلب اختبار تقييم المستوى', text: 'في تقرير طفلك اضغط «طلب اختبار مستوى». يصل الاختبار إلى فضائه، يجيب عنه في الموقع أو على ورقة يرسل صورها، ثم تصلك العلامة من 20.' },
  { tag: 'الخطوة 4', img: '/assets/heroes/programs.jpg', title: 'اختر باقة لطفلك', text: 'من «الباقات» اختر المادة المناسبة واطلبها. بعد الدفع تفعّلها الإدارة وتُفتح الدورات في فضاء طفلك، وتصلك رسالة في الجرس 🔔.' },
  { tag: 'الخطوة 5', img: '/assets/home/tablet-scene.jpg', title: 'طفلك يتعلم ويلعب', text: 'في «عالمي» يجد طفلك دروسه بالفيديو وأنشطته وألعابه الذكية. كل نشاط يعطيه نقاطاً وشارات تشجّعه على الاستمرار.' },
  { tag: 'الخطوة 6', img: '/assets/heroes/platform.jpg', title: 'تابع تقدّمه', text: 'اضغط على بطاقة طفلك: الدورات، وقت التعلم، النتائج وملاحظات المختصين. وكل جديد يصلك في الجرس 🔔 أعلى الصفحة.' },
  { tag: 'المتجر', img: '/assets/heroes/store-l.jpg', title: 'كتب تحدي إلى باب بيتك', text: 'من «المتجر» أضف الكتب والبطاقات إلى السلة. الدفع عند الاستلام، وتتابع طلبك من «تتبّع طلبي».' },
  { tag: 'مساعدة', img: '/assets/heroes/contact-l.jpg', title: 'نحن معك', text: 'تجد خطوات كل مستخدم في «دليل الاستخدام»، ويمكنك طلب استشارة تربوية أو مراسلتنا من «اتصل بنا».' },
];

/** time to read a scene (≈ 140 words a minute) */
const sceneMs = (s: Slide) => Math.min(14000, Math.max(5500, (`${s.title} ${s.text}`.split(/\s+/).length / 2.3) * 1000 + 1500));

export function useHowTo() {
  const [h, setH] = useState<HowTo | null>(null);
  const load = () => api.get('/site/howto').then((r) => setH(r.data)).catch(() => setH({ videoUrl: '', youtubeId: '' }));
  useEffect(() => { load(); }, []);
  return { howTo: h, reload: load };
}

/** The admin's video when there is one, otherwise the animated guide. */
export function HowToVideo({ howTo: given, slides = SITE_SLIDES }: { howTo?: HowTo | null; slides?: Slide[] }) {
  const { howTo: loaded } = useHowTo();
  const h = given !== undefined ? given : loaded;
  if (h?.youtubeId) {
    return (
      <div className="aspect-video rounded-3xl overflow-hidden shadow-card bg-black">
        <iframe className="w-full h-full" src={`https://www.youtube-nocookie.com/embed/${h.youtubeId}?rel=0`} title="كيف تستعمل الموقع؟"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
      </div>
    );
  }
  if (h?.videoUrl) {
    return <video src={h.videoUrl} controls preload="metadata" playsInline className="w-full aspect-video rounded-3xl shadow-card bg-black" />;
  }
  return <AnimatedGuide slides={slides} />;
}

/** A presentation that plays like a video: scenes change by themselves after the time needed to read them. */
export function AnimatedGuide({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState(false);
  const [started, setStarted] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const s = slides[i];
  const ms = sceneMs(s);
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // next scene after the reading time (or when the voice has finished)
  useEffect(() => {
    if (!playing) return;
    if (voice && canSpeak) {
      const u = new SpeechSynthesisUtterance(`${s.title}. ${s.text}`);
      u.lang = 'ar';
      const ar = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('ar'));
      if (ar) u.voice = ar;
      u.rate = 0.95;
      u.onend = () => setTimeout(() => next(), 700);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      return () => { u.onend = null; window.speechSynthesis.cancel(); };
    }
    const k = setTimeout(() => next(), ms);
    return () => clearTimeout(k);
  }, [i, playing, voice]);
  useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel(); }, []);

  const next = () => setI((x) => {
    if (x >= slides.length - 1) { setPlaying(false); return x; }
    return x + 1;
  });
  const go = (k: number) => setI(Math.max(0, Math.min(slides.length - 1, k)));
  const play = () => { if (i >= slides.length - 1) setI(0); setStarted(true); setPlaying(true); };
  const full = () => { const el = box.current as any; (el?.requestFullscreen || el?.webkitRequestFullscreen)?.call(el); };

  return (
    <div ref={box} className="relative aspect-[4/5] sm:aspect-video rounded-3xl overflow-hidden shadow-card bg-[#0d0d14] select-none text-right">
      {/* scene picture, slowly zooming like a film */}
      {slides.map((x, k) => (k > i + 1 ? null :
        <img loading="lazy" decoding="async" key={x.img + k} {...picSet(x.img, '(min-width: 1024px) 1000px, max(100vw, 640px)')} alt="" aria-hidden
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${k === i ? 'opacity-100' : 'opacity-0'}`}
          style={{ objectPosition: x.pos || 'center', animation: k === i && playing ? `guide-zoom ${sceneMs(x)}ms linear forwards` : undefined }} />
      ))}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />

      {/* story-style progress bars */}
      <div className="absolute top-3 inset-x-3 flex gap-1.5" dir="rtl">
        {slides.map((x, k) => (
          <button key={k} type="button" onClick={() => { go(k); setStarted(true); }} aria-label={`المشهد ${k + 1}: ${x.title}`} className="flex-1 h-1.5 rounded-full bg-white/30 overflow-hidden">
            <span key={`${k}-${i}-${playing}`} className="block h-full bg-white rounded-full"
              style={k < i ? { width: '100%' } : k === i && playing && !voice ? { animation: `carousel-fill ${ms}ms linear forwards` } : { width: k === i ? '100%' : '0%', opacity: k === i ? 0.6 : 1 }} />
          </button>
        ))}
      </div>

      {/* the words of the scene */}
      <div key={i} className="absolute bottom-16 sm:bottom-20 inset-x-0 px-5 sm:px-10 text-on-dark animate-[fade-up_.6s_ease-out_both]">
        <span className="inline-block rounded-full bg-brand-pink !text-white px-3 py-1 text-xs sm:text-sm font-black" style={{ textShadow: 'none' }}>{s.tag}</span>
        <h3 className="mt-2 text-2xl sm:text-4xl font-black leading-tight">{s.title}</h3>
        <p className="mt-2 text-sm sm:text-lg font-bold leading-relaxed max-w-3xl">{s.text}</p>
      </div>

      {/* controls */}
      <div className="absolute bottom-3 inset-x-3 flex items-center gap-2" dir="rtl">
        <button type="button" onClick={() => (playing ? setPlaying(false) : play())} className="w-11 h-11 rounded-full bg-white text-brand-navy text-lg font-black grid place-items-center hover:scale-110 transition" aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>
          {playing ? '⏸' : '▶'}
        </button>
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} className="w-9 h-9 rounded-full bg-white/20 text-white font-black disabled:opacity-30" aria-label="المشهد السابق">→</button>
        <button type="button" onClick={() => go(i + 1)} disabled={i === slides.length - 1} className="w-9 h-9 rounded-full bg-white/20 text-white font-black disabled:opacity-30" aria-label="المشهد التالي">←</button>
        <span className="text-white/80 text-xs sm:text-sm font-bold tabular-nums">{i + 1} / {slides.length}</span>
        <span className="flex-1" />
        {canSpeak && (
          <button type="button" onClick={() => { setVoice((v) => !v); if (!voice) play(); }} className={`rounded-full px-3 h-9 text-xs sm:text-sm font-black ${voice ? 'bg-brand-pink text-white' : 'bg-white/20 text-white'}`}
            title="قراءة النص بصوت عالٍ">{voice ? '🔊 الصوت' : '🔈 الصوت'}</button>
        )}
        <button type="button" onClick={full} className="w-9 h-9 rounded-full bg-white/20 text-white grid place-items-center" aria-label="ملء الشاشة">⛶</button>
      </div>

      {/* big play button before the first start */}
      {!started && (
        <button type="button" onClick={play} className="absolute inset-0 flex justify-center items-start pt-[18%] sm:pt-[12%] group" aria-label="تشغيل الفيديو">
          <span className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/95 text-brand-pink text-4xl grid place-items-center shadow-2xl group-hover:scale-110 transition">▶</span>
        </button>
      )}
    </div>
  );
}
