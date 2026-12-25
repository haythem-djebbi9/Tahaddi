import { useEffect, useRef, useState } from 'react';
import { api } from '../../api';
import { DashboardShell } from '../../components/DashboardShell';
import { SeoPanel } from '../../components/SeoPanel';
import { picSet } from '../../pic';

const CATS: Record<string, string> = { BOOK: 'كتاب', POSTER: 'معلقة', CARD: 'بطاقة', OTHER: 'أخرى' };

const empty = {
  title: '', category: 'BOOK', price: 8, ageRange: '5 - 6 سنوات', image: '', description: '',
  published: true, metaTitle: '', metaDescription: '', keywords: [] as string[], stock: 100,
};

export default function AdminStore() {
  const [products, setProducts] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [cat, setCat] = useState('');
  const [search, setSearch] = useState('');
  const load = () => api.get('/products/all').then((r) => setProducts(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  return (
    <DashboardShell title="إدارة المتجر" accent="purple"
      right={<div className="flex gap-2">
        <button onClick={() => setEditing({ ...empty })} className="bg-white text-brand-purple rounded-full px-4 py-1.5 text-sm font-black">+ منتج جديد</button>
      </div>}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Stat emoji="📦" label="كل المنتجات" value={products.length} />
        <Stat emoji="📚" label="كتب" value={products.filter((p) => p.category === 'BOOK').length} />
        <Stat emoji="🖼️" label="معلقات" value={products.filter((p) => p.category === 'POSTER').length} />
        <Stat emoji="🃏" label="بطاقات" value={products.filter((p) => p.category === 'CARD').length} />
      </div>
      {products.some((p) => p.stock <= 5) && (
        <div className="card mb-5 bg-amber-50 text-amber-800 text-sm font-bold">⚠️ مخزون منخفض: {products.filter((p) => p.stock <= 5).map((p) => `${p.title} (${p.stock})`).join('، ')}</div>
      )}

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <h2 className="text-xl font-black text-brand-ink ml-2">المنتجات</h2>
        {[['', 'الكل'], ...Object.entries(CATS)].map(([k, v]) => (
          <button key={k} onClick={() => setCat(k)} className={`px-3 py-1.5 rounded-full text-sm font-bold ${cat === k ? 'bg-brand-purple text-white' : 'bg-white text-slate-600'}`}>{v}</button>
        ))}
        <input className="input py-2 w-48 mr-auto" placeholder="بحث بالاسم" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-4">
        {products.filter((p) => (!cat || p.category === cat) && (!search || p.title.includes(search))).map((p) => (
          <div key={p.id} className="card p-3 text-center flex flex-col">
            <img loading="lazy" decoding="async" {...picSet(p.image, '200px')} alt={p.title} className="w-full h-28 object-contain mb-2 rounded-xl bg-slate-50" />
            <div className="font-black text-xs text-brand-ink leading-snug flex-1">{p.title}</div>
            <div className="text-brand-pink font-black mt-1">{Number(p.price).toFixed(3)}</div>
            <div className={`text-[11px] font-bold ${p.stock <= 0 ? 'text-red-500' : p.stock <= 5 ? 'text-amber-600' : 'text-slate-400'}`}>{p.stock <= 0 ? 'نفدت الكمية' : `المخزون: ${p.stock}`}</div>
            <div className="flex gap-1 justify-center mt-1 text-[10px]">
              <span className="chip bg-blue-50 text-blue-600">SEO {p.seoScore}</span>
              <span className="chip bg-purple-50 text-purple-600">GEO {p.geoScore}</span>
            </div>
            {!p.published && <span className="chip bg-slate-100 text-slate-500 text-[10px] mt-1">مسودة</span>}
            <button onClick={() => setEditing(p)} className="btn-ghost text-xs py-1.5 mt-2">تعديل</button>
          </div>
        ))}
      </div>

      {editing && <ProductModal product={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </DashboardShell>
  );
}

function Stat({ emoji, label, value }: { emoji: string; label: string; value: number }) {
  return <div className="card text-center"><div className="text-2xl">{emoji}</div><div className="text-2xl font-black text-brand-ink">{value}</div><div className="text-xs text-slate-500">{label}</div></div>;
}

function ProductModal({ product, onClose, onSaved }: { product: any; onClose: () => void; onSaved: () => void }) {
  const [p, setP] = useState<any>({ ...product, keywords: product.keywords || [] });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const set = (k: string, v: any) => setP((s: any) => ({ ...s, [k]: v }));

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const { data } = await api.post('/products/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      set('image', data.url);
    } finally { setUploading(false); }
  };

  const save = async () => {
    setBusy(true);
    try {
      const payload = {
        title: p.title, category: p.category, price: Number(p.price), ageRange: p.ageRange,
        image: p.image, description: p.description, published: p.published, stock: Math.max(0, parseInt(p.stock, 10) || 0),
        metaTitle: p.metaTitle, metaDescription: p.metaDescription, keywords: p.keywords,
      };
      if (p.id) await api.put(`/products/${p.id}`, payload);
      else await api.post('/products', payload);
      onSaved();
    } finally { setBusy(false); }
  };

  const del = async () => { if (p.id && confirm('حذف المنتج؟')) { await api.delete(`/products/${p.id}`); onSaved(); } };

  const seoInput = {
    title: p.title, slug: p.title, description: p.description,
    metaTitle: p.metaTitle, metaDescription: p.metaDescription, keywords: p.keywords,
    content: `${p.title}. ${p.description}. ${p.ageRange}`,
  };

  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center z-50 p-4 overflow-auto" onClick={onClose}>
      <div className="bg-slate-50 rounded-3xl w-full max-w-4xl my-8 p-5 max-h-[90vh] overflow-auto scrollbar-thin" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-black text-brand-ink">{p.id ? 'تعديل منتج' : 'منتج جديد'}</h3>
          <button onClick={onClose} className="text-slate-400 text-xl">✕</button>
        </div>
        <div className="grid xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 card space-y-3">
            <div><label className="label">اسم المنتج</label><input className="input" value={p.title} onChange={(e) => set('title', e.target.value)} /></div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="label">الفئة</label>
                <select className="input" value={p.category} onChange={(e) => set('category', e.target.value)}>
                  {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div><label className="label">السعر</label><input type="number" step="0.001" className="input" value={p.price} onChange={(e) => set('price', e.target.value)} /></div>
              <div><label className="label">الفئة العمرية</label><input className="input" value={p.ageRange} onChange={(e) => set('ageRange', e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-3 gap-2 items-end">
              <div><label className="label">📦 الكمية في المخزون</label><input type="number" min={0} className="input" value={p.stock} onChange={(e) => set('stock', e.target.value)} /></div>
              <p className="col-span-2 text-xs text-slate-500 pb-2">تنقص تلقائياً مع كل طلب وتعود عند إلغائه. عند 0 يظهر المنتج «نفدت الكمية».</p>
            </div>
            <div>
              <label className="label">صورة المنتج</label>
              <div className="flex items-center gap-3">
                {p.image && <img loading="lazy" decoding="async" {...picSet(p.image, '200px')} alt="" className="w-16 h-16 object-contain rounded-xl bg-slate-50" />}
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost text-sm">{uploading ? 'يرفع…' : '📷 رفع صورة'}</button>
                <input ref={fileRef} type="file" hidden accept="image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                <input className="input flex-1 text-xs" placeholder="أو الصق رابط الصورة" value={p.image} onChange={(e) => set('image', e.target.value)} />
              </div>
            </div>
            <div><label className="label">الوصف</label><textarea rows={3} className="input" value={p.description} onChange={(e) => set('description', e.target.value)} /></div>
            <div className="border-t pt-3">
              <div className="font-black text-brand-ink mb-2 text-sm">حقول SEO / GEO</div>
              <div><label className="label">عنوان SEO</label><input className="input" value={p.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} /></div>
              <div className="mt-2"><label className="label">وصف الميتا</label><textarea rows={2} className="input" value={p.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} /></div>
              <div className="mt-2"><label className="label">كلمات مفتاحية (بفاصلة)</label>
                <input className="input" value={(p.keywords || []).join('، ')} onChange={(e) => set('keywords', e.target.value.split(/[،,]/).map((s: string) => s.trim()).filter(Boolean))} />
              </div>
            </div>
            <label className="flex items-center gap-2 font-bold text-slate-700"><input type="checkbox" checked={p.published} onChange={(e) => set('published', e.target.checked)} /> نشر المنتج</label>
            <div className="flex gap-2">
              <button onClick={save} disabled={busy} className="btn-pink flex-1">{busy ? 'يحفظ…' : 'حفظ المنتج'}</button>
              {p.id && <button onClick={del} className="btn-ghost text-red-500">حذف</button>}
            </div>
          </div>
          <div className="xl:col-span-1">
            <SeoPanel input={seoInput} onApplyAI={(ai) => {
              if (ai.metaTitle) set('metaTitle', ai.metaTitle);
              if (ai.metaDescription) set('metaDescription', ai.metaDescription);
              if (ai.keywords) set('keywords', ai.keywords);
            }} />
          </div>
        </div>
      </div>
    </div>
  );
}
