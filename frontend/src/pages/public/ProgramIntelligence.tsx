import { ProgramPage, ProgramData } from '../../components/ProgramPage';

const data: ProgramData = {
  accent: 'amber',
  heroImg: '/assets/heroes/intelligence.jpg',
  badge: 'برنامجنا الأول',
  title: 'تنمية الذكاء والتركيز',
  tagline: 'برنامج متكامل من الأنشطة والألعاب التفاعلية',
  desc: 'برنامج مصمم خصيصاً لتنمية قدرات الطفل العقلية والتركيز والانتباه بطريقة ممتعة وآمنة، يجمع بين التعلم واللعب.',
  heroBadges: [
    { emoji: '🛡️', text: 'بيئة آمنة' }, { emoji: '🧠', text: 'محتوى علمي معتمد' },
    { emoji: '👧', text: 'مناسب 4-12 سنة' }, { emoji: '💗', text: 'متعة وتعلم في آن واحد' },
  ],
  outcomesTitle: 'ماذا يحقق البرنامج لطفلك؟',
  outcomes: [
    { emoji: '🎯', title: 'تحسين التركيز والانتباه', sub: '' },
    { emoji: '🧠', title: 'تقوية الذاكرة العاملة', sub: '' },
    { emoji: '💡', title: 'تنمية مهارات حل المشكلات', sub: '' },
    { emoji: '⚙️', title: 'تعزيز التفكير المنطقي', sub: '' },
    { emoji: '🚀', title: 'زيادة الثقة والاستقلالية', sub: '' },
  ],
  steps: [
    { n: 1, title: 'تقييم المستوى', sub: 'نحدد مستوى الطفل' },
    { n: 2, title: 'مسار مخصص', sub: 'برنامج يناسب قدراته' },
    { n: 3, title: 'ألعاب وأنشطة', sub: 'تفاعلية وممتعة' },
    { n: 4, title: 'متابعة التقدم', sub: 'تقارير دورية' },
    { n: 5, title: 'نتائج ملموسة', sub: 'تحسن في التركيز والأداء' },
  ],
  contentTitle: 'محتوى البرنامج',
  contentSub: 'أكثر من 200 نشاط تفاعلي مصمم بعناية',
  content: [
    { emoji: '🧩', title: 'ألعاب التركيز', sub: 'لتنمية الانتباه' },
    { emoji: '🟦', title: 'الألغاز المنطقية', sub: 'لتنمية التفكير' },
    { emoji: '🔢', title: 'تمارين الذاكرة', sub: 'أنشطة تقوية' },
    { emoji: '🌀', title: 'حل المشكلات', sub: 'مواقف من الحياة' },
    { emoji: '🎨', title: 'التفكير الإبداعي', sub: 'أنشطة الخيال' },
  ],
  interactiveList: [
    { emoji: '🎮', text: 'ألعاب تفاعلية' }, { emoji: '🎬', text: 'فيديوهات قصيرة' },
    { emoji: '📖', text: 'قصص تعليمية' }, { emoji: '🏆', text: 'نقاط ومكافآت' },
    { emoji: '📊', text: 'متابعة التقدم' },
  ],
  levels: [
    { name: 'المستوى الأول — المبتدئ', age: '4 - 6 سنوات', sub: '', stars: 1, color: 'bg-green-50' },
    { name: 'المستوى الثاني — الأساسي', age: '6 - 8 سنوات', sub: '', stars: 2, color: 'bg-blue-50' },
    { name: 'المستوى الثالث — المتقدم', age: '8 - 10 سنوات', sub: '', stars: 3, color: 'bg-amber-50' },
    { name: 'المستوى الرابع — الخبير', age: '10 - 12 سنة', sub: '', stars: 4, color: 'bg-pink-50' },
  ],
  testimonials: [
    { name: 'أم سارة', text: 'لاحظت تحسناً كبيراً في تركيز ابني وأصبح أكثر هدوءاً في الدراسة.' },
    { name: 'أب أحمد', text: 'البرنامج ممتع جداً وأبنائي يرون نتائج حقيقية.' },
    { name: 'أم ليلى', text: 'محتوى غني وآمن، وأنصح به كل الآباء والأمهات.' },
  ],
};

export default function ProgramIntelligence() { return <ProgramPage data={data} />; }
