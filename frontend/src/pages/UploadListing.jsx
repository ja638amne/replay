import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Package, Wrench, Sparkles, Archive, Send, ChevronLeft, Factory, Megaphone } from 'lucide-react';
import { api } from '../lib/api';
import { BRANDS, CONDITIONS } from '../lib/constants';
import ListingCard from '../components/listings/ListingCard';
import ImageUploader from '../components/listings/ImageUploader';
import Alert from '../components/ui/Alert';
import { PageHeader } from '../components/ui/Dashboard';

const DEFAULTS = {
  title: '', description: '', listing_type: 'whole_toy', toy_subtype: 'limited_edition',
  brand: 'Transformer', parent_toy: '', part_name: '', series: '', price: '', is_negotiable: true,
  condition: 'good', location: '', image_urls: [],
};

const TYPES = [
  { val: 'whole_toy',  label: 'Whole toy',  desc: 'A complete toy or set', icon: Package },
  { val: 'spare_part', label: 'Spare part', desc: 'A single piece or component', icon: Wrench },
];
const SUBTYPES = [
  { val: 'limited_edition', label: 'Limited edition', icon: Sparkles },
  { val: 'discontinued',    label: 'Discontinued',    icon: Archive },
  { val: 'in_production',   label: 'In production',   icon: Factory },
];

export default function UploadListing() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Pre-fill from the Wanted board ("List it").
  const fromWanted = params.get('type') === 'spare_part' || params.get('type') === 'whole_toy';
  const [form, setForm]   = useState(() => ({
    ...DEFAULTS,
    ...(fromWanted && { listing_type: params.get('type') }),
    ...(BRANDS.includes(params.get('brand')) && { brand: params.get('brand') }),
    ...(params.get('parent_toy') && { parent_toy: params.get('parent_toy').slice(0, 100) }),
    ...(params.get('part_name') && { part_name: params.get('part_name').slice(0, 100) }),
  }));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(e) {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  }
  const set = (name, value) => setForm(f => ({ ...f, [name]: value }));

  function validate() {
    if (form.listing_type === 'spare_part' && form.parent_toy.trim().length < 2) return 'Please enter the toy this part belongs to.';
    if (form.listing_type === 'spare_part' && form.part_name.trim().length < 2)  return 'Please enter the part name.';
    if (form.title.trim().length < 5)        return 'Title must be at least 5 characters.';
    if (form.description.trim().length < 20) return 'Description must be at least 20 characters.';
    if (!(Number(form.price) > 0))           return 'Please enter a valid price.';
    if (form.location.trim().length < 2)     return 'Please enter your location.';
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const err = validate();
    if (err) { setError(err); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setError(''); setLoading(true);
    try {
      const payload = {
        title:         form.title.trim(),
        description:   form.description.trim(),
        listing_type:  form.listing_type,
        brand:         form.brand,
        price:         Number(form.price),
        is_negotiable: form.is_negotiable,
        condition:     form.condition,
        location:      form.location.trim(),
        image_urls:    form.image_urls,
        ...(form.series.trim() && { series: form.series.trim() }),
        ...(form.listing_type === 'whole_toy'  && { toy_subtype: form.toy_subtype }),
        ...(form.listing_type === 'spare_part' && { parent_toy: form.parent_toy.trim(), part_name: form.part_name.trim() }),
      };
      const res = await api.post('/api/listings', payload);
      window.showToast?.('Your listing is now live.');
      navigate(`/listings/${res.data.id}`);
    } catch (err) {
      setError(err.message || 'Failed to create listing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally { setLoading(false); }
  }

  const preview = {
    id: 'preview',
    title: form.title || 'Your listing title',
    brand: form.brand,
    price: Number(form.price) || 0,
    condition: form.condition,
    location: form.location,
    listingType: form.listing_type,
    series: form.series,
    toySubtype: form.listing_type === 'whole_toy' ? form.toy_subtype : undefined,
    parentToy: form.parent_toy,
    isNegotiable: form.is_negotiable,
    imageUrls: form.image_urls,
    sellerName: 'You',
  };

  return (
    <div className="container-page py-8 md:py-10">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm no-underline hover:underline mb-4" style={{ color: 'var(--brown-mid)' }}>
        <ChevronLeft size={16} /> Back to dashboard
      </Link>
      <PageHeader eyebrow="Sell" title={<>Create a <em>listing</em></>} subtitle="Clear photos and an accurate description help your item sell faster." />
      {fromWanted && (
        <div className="mb-6 max-w-3xl">
          <Alert type="info"><span className="inline-flex items-center gap-1.5"><Megaphone size={14} /> Pre-filled from the Wanted board. Buyers with a matching alert are emailed as soon as you publish.</span></Alert>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px] items-start">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <Alert type="error">{error}</Alert>

          <FormSection step="1" title="What are you selling?">
            <div className="grid sm:grid-cols-2 gap-3">
              {TYPES.map(({ val, label, desc, icon: Icon }) => (
                <Choice key={val} active={form.listing_type === val} onClick={() => set('listing_type', val)} icon={Icon} label={label} desc={desc} />
              ))}
            </div>
            {form.listing_type === 'whole_toy' ? (
              <div className="mt-4">
                <span className="label">Category</span>
                <div className="segmented" role="group" aria-label="Toy category">
                  {SUBTYPES.map(({ val, label, icon: Icon }) => (
                    <button key={val} type="button" aria-pressed={form.toy_subtype === val} onClick={() => set('toy_subtype', val)} className="inline-flex items-center gap-1.5">
                      <Icon size={14} /> {label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <Field id="parent_toy" label="Belongs to (toy name)">
                  <input id="parent_toy" name="parent_toy" className="input" placeholder="e.g. Optimus Prime" value={form.parent_toy} onChange={update} maxLength={100} />
                </Field>
                <Field id="part_name" label="Part name">
                  <input id="part_name" name="part_name" className="input" placeholder="e.g. Left arm" value={form.part_name} onChange={update} maxLength={100} />
                </Field>
              </div>
            )}
          </FormSection>

          <FormSection step="2" title="Item details">
            <div className="space-y-4">
              <Field id="title" label="Title" counter={`${form.title.length}/150`}>
                <input id="title" name="title" className="input" placeholder="e.g. Gundam RX-78-2 MG left arm, complete" value={form.title} onChange={update} maxLength={150} />
              </Field>
              <Field id="description" label="Description" counter={`${form.description.length}/2000`}>
                <textarea id="description" name="description" rows={5} className="input resize-y" placeholder="Condition, what is included, any marks or missing pieces" value={form.description} onChange={update} maxLength={2000} />
              </Field>
              <div className="grid sm:grid-cols-3 gap-4">
                <Field id="brand" label="Brand">
                  <select id="brand" name="brand" className="input" value={form.brand} onChange={update}>
                    {BRANDS.map(b => <option key={b}>{b}</option>)}
                  </select>
                </Field>
                <Field id="series" label="Series (optional)">
                  <input id="series" name="series" className="input" placeholder="e.g. Star Wars, RX-78, G1" value={form.series} onChange={update} maxLength={80} />
                </Field>
                <Field id="condition" label="Condition">
                  <select id="condition" name="condition" className="input" value={form.condition} onChange={update}>
                    {CONDITIONS.map(c => <option key={c.val} value={c.val}>{c.label}</option>)}
                  </select>
                </Field>
              </div>
            </div>
          </FormSection>

          <FormSection step="3" title="Photos">
            <ImageUploader value={form.image_urls} onChange={urls => set('image_urls', urls)} />
          </FormSection>

          <FormSection step="4" title="Price and location">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field id="price" label="Price (RM)">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: 'var(--brown-mid)' }}>RM</span>
                  <input id="price" type="number" name="price" min="0.01" step="0.01" inputMode="decimal" className="input pl-11" placeholder="0.00" value={form.price} onChange={update} />
                </div>
              </Field>
              <Field id="location" label="Location">
                <input id="location" name="location" className="input" placeholder="e.g. Sibu, Sarawak" value={form.location} onChange={update} maxLength={100} />
              </Field>
            </div>
            <label className="flex items-center justify-between gap-4 mt-4 p-3 cursor-pointer border" style={{ borderColor: 'var(--line)', borderRadius: 'var(--radius-md)' }}>
              <span>
                <span className="block text-sm font-medium">Accept offers</span>
                <span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>Buyers can send you a price offer or negotiate.</span>
              </span>
              <span className="relative inline-flex flex-shrink-0">
                <input type="checkbox" name="is_negotiable" checked={form.is_negotiable} onChange={update} className="sr-only peer" />
                <span className="w-10 h-6 transition-colors" style={{ borderRadius: 999, background: form.is_negotiable ? 'var(--brown)' : '#D8CDBB' }} />
                <span className="absolute top-1 left-1 w-4 h-4 bg-white transition-transform" style={{ borderRadius: 999, transform: form.is_negotiable ? 'translateX(16px)' : 'none' }} />
              </span>
            </label>
          </FormSection>

          <div className="flex justify-end gap-3">
            <Link to="/dashboard" className="btn-outline no-underline">Cancel</Link>
            <button type="submit" disabled={loading} className="btn-primary btn-lg"><Send size={16} /> {loading ? 'Publishing…' : 'Publish listing'}</button>
          </div>
        </form>

        <aside className="hidden lg:block lg:sticky lg:top-[calc(var(--header-h,64px)+16px)]">
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--brown-mid)' }}>Preview</p>
          <div className="pointer-events-none"><ListingCard listing={preview} preview /></div>
          <p className="text-xs mt-3" style={{ color: 'var(--brown-lt)' }}>This is how your listing will appear in the catalogue.</p>
        </aside>
      </div>
    </div>
  );
}

function FormSection({ step, title, children }) {
  return (
    <section className="card">
      <h2 className="text-base font-semibold flex items-center gap-2.5 mt-0 mb-4">
        <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold" style={{ background: 'var(--brown)', color: 'var(--milk)', borderRadius: 999 }}>{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ id, label, counter, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="label">{label}</label>
        {counter && <span className="text-xs" style={{ color: 'var(--brown-lt)' }}>{counter}</span>}
      </div>
      {children}
    </div>
  );
}

function Choice({ active, onClick, icon: Icon, label, desc }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className="flex items-center gap-3 p-3.5 text-left transition-colors"
      style={{
        borderRadius: 'var(--radius-md)',
        border: `1px solid ${active ? 'var(--brown)' : 'var(--line)'}`,
        boxShadow: active ? 'inset 0 0 0 1px var(--brown)' : 'none',
        background: active ? 'rgba(61,46,36,0.04)' : 'var(--surface)',
      }}>
      <span className="cat-icon"><Icon size={18} /></span>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>{desc}</span>
      </span>
    </button>
  );
}
