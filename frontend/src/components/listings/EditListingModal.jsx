import { useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../../lib/api';
import Modal from '../ui/Modal';
import Alert from '../ui/Alert';

export default function EditListingModal({ listing, onClose, onSaved }) {
  const [form, setForm] = useState({
    title:         listing.title       || '',
    description:   listing.description || '',
    price:         listing.price       || '',
    location:      listing.location    || '',
    is_negotiable: listing.isNegotiable ?? true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  function update(e) {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.title.trim().length < 5) return setError('Title must be at least 5 characters.');
    if (form.description.trim().length < 20) return setError('Description must be at least 20 characters.');
    if (!(Number(form.price) > 0)) return setError('Please enter a valid price.');
    setError(''); setLoading(true);
    try {
      const res = await api.patch(`/api/listings/${listing.id}`, {
        title:         form.title.trim(),
        description:   form.description.trim(),
        price:         Number(form.price),
        location:      form.location.trim(),
        is_negotiable: form.is_negotiable,
      });
      onSaved(res.data);
      window.showToast?.('Listing updated.');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update listing');
    } finally { setLoading(false); }
  }

  return (
    <Modal title="Edit listing" description={listing.title} onClose={onClose} size="lg"
      footer={<>
        <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
        <button type="submit" form="edit-listing-form" disabled={loading} className="btn-primary"><Save size={16} /> {loading ? 'Saving…' : 'Save changes'}</button>
      </>}>
      <form id="edit-listing-form" onSubmit={handleSubmit} className="space-y-4">
        <Alert type="error">{error}</Alert>
        <div>
          <label htmlFor="edit-title" className="label">Title</label>
          <input id="edit-title" name="title" className="input" value={form.title} onChange={update} maxLength={150} />
        </div>
        <div>
          <label htmlFor="edit-desc" className="label">Description</label>
          <textarea id="edit-desc" name="description" rows={5} className="input resize-y" value={form.description} onChange={update} maxLength={2000} />
          <p className="text-xs text-right mt-1 mb-0" style={{ color: 'var(--brown-lt)' }}>{form.description.length}/2000</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-price" className="label">Price (RM)</label>
            <input id="edit-price" type="number" name="price" min="0.01" step="0.01" inputMode="decimal" className="input" value={form.price} onChange={update} />
          </div>
          <div>
            <label htmlFor="edit-location" className="label">Location</label>
            <input id="edit-location" name="location" className="input" value={form.location} onChange={update} maxLength={100} />
          </div>
        </div>
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input type="checkbox" name="is_negotiable" checked={form.is_negotiable} onChange={update} className="w-4 h-4 accent-[#3D2E24]" />
          <span className="text-sm font-medium">Accept offers (price is negotiable)</span>
        </label>
      </form>
    </Modal>
  );
}
