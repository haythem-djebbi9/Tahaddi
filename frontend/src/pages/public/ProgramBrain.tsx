import { ProgramPage, ProgramData } from '../../components/ProgramPage';

const data: ProgramData = {
  accent: 'blue',
  heroImg: '/assets/heroes/brain.jpg',
  badge: 'برنامجنا الثالث',
  title: 'تحدي الدماغ',
  tagline: 'قوة التركيز.. ذاكرة أقوى.. تفكير أكثر إبداعاً',
  desc: 'برنامج تفاعلي ممتع يساعد طفلك على تطوير مهاراته العقلية والذهنية من خلال أنشطة وألعاب مصممة بعناية بناءً على أسس تربوية وعلمية.',
  heroBadges: [
    { emoji: '📊', text: 'نتائج قابلة للقياس' }, { emoji: '🧠', text: 'محتوى علمي معتمد' },
    { emoji: '🛡️', text: 'بيئة آمنة' }, { emoji: '👧', text: 'مناسب 6-12 سنة' },
  ],
  outcomesTitle: 'ماذا ينمّي برنامج تحدي الدماغ؟',
  outcomes: [
    { emoji: '🎯', title: 'التركيز والانتباه', sub: 'قدرة أعلى على التركيز' },
    { emoji: '🧠', title: 'تقوية الذاكرة', sub: 'تحسين التذكر والاسترجاع' },
    { emoji: '💡', title: 'التفكير الإبداعي', sub: 'ابتكار أفكار جديدة' },
    { emoji: '⚙️', title: 'التفكير المنطقي', sub: 'تحليل واتخاذ القرارات' },
    { emoji: '🚀', title: 'الثقة بالنفس', sub: 'مواجهة التحديات' },
  ],
  steps: [
    { n: 1, title: 'تقييم البداية', sub: 'تحديد مستوى الطفل ونقاط القوة' },
    { n: 2, title: 'أنشطة تفاعلية', sub: 'ألعاب وتمارين متنوعة' },
    { n: 3, title: 'تحديات ومكافآت', sub: 'نقاط وشارات تحفيز' },
    { n: 4, title: 'متابعة التقدم', sub: 'تقارير واضحة للولي والطفل' },
    { n: 5, title: 'إتقان ونمو', sub: 'مهارات عقلية أقوى' },
  ],
  contentTitle: 'ماذا يوجد داخل البرنامج؟',
  contentSub: 'أنشطة وألعاب متنوعة وممتعة مصممة لتنمية القدرات العقلية',
  content: [
    { emoji: '🏋️', title: 'تمارين الرياضة الدماغية', sub: '' },
    { emoji: '🎯', title: 'تمارين التركيز والانتباه', sub: '' },
    { emoji: '🧩', title: 'ألعاب الذاكرة', sub: '' },
    { emoji: '🟦', title: 'التفكير المنطقي', sub: '' },
    { emoji: '🎨', title: 'التفكير الإبداعي', sub: '' },
  ],
  interactiveList: [
    { emoji: '🎮', text: 'ألعاب تفاعلية' }, { emoji: '🎬', text: 'فيديوهات تعليمية' },
    { emoji: '📖', text: 'قصص محفزة' }, { emoji: '🏆', text: 'نقاط وشارات' },
    { emoji: '📊', text: 'متابعة التقدم' },
  ],
  levels: [
    { name: 'المستوى الأول — الأساسي', age: '6 - 8 سنوات', sub: 'بناء أساس قوي للمهارات العقلية', stars: 1, color: 'bg-green-50' },
    { name: 'المستوى الثاني — المتوسط', age: '8 - 10 سنوات', sub: 'تعزيز القدرات وتوسيعها', stars: 2, color: 'bg-blue-50' },
    { name: 'المستوى الثالث — المتقدم', age: '10 - 12 سنة', sub: 'تحديات أكبر ومهارات متقدمة', stars: 3, color: 'bg-pink-50' },
    { name: 'المستوى الرابع — الخبير', age: '12+ سنة', sub: 'إتقان ونمو مستمر', stars: 4, color: 'bg-amber-50' },
  ],
};

export default function ProgramBrain() { return <ProgramPage data={data} />; }
