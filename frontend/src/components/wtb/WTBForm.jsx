import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Wrench, Package } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { BRANDS } from '../../lib/constants';
import Modal from '../ui/Modal';
import Alert from '../ui/Alert';

const TYPE_OPTIONS = [
  { val: 'spare_part', label: 'Spare part', icon: Wrench },
  { val: 'whole_toy',  label: 'Whole toy',  icon: Package },
];

export default function WTBForm({ onClose, onCreated }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    listing_type: 'spare_part', brand: '', part_name: '', parent_toy: '', max_budget: '', description: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  function update(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) { navigate('/login'); return; }
    setError('');
    setLoading(true);
    try {
      const payload = Object.fromEntries(
        Object.entries({ ...form, max_budget: form.max_budget ? Number(form.max_budget) : undefined })
          .filter(([, v]) => v !== '' && v !== undefined)
      );
      const res = await api.post('/api/wtb', payload);
      onCreated?.(res.data);
      window.showToast?.('WTB alert created. We will email you when a match is listed.');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create alert');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      title="Create a Want-to-Buy alert"
      description="Get an email as soon as a matching item is listed."
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
        <button type="submit" form="wtb-form" disabled={loading} className="btn-primary">
          <Bell size={16} /> {loading ? 'Saving…' : 'Create alert'}
        </button>
      </>}
    >
      {!user && <Alert type="info" className="mb-4">You need to log in to create an alert.</Alert>}
      <form id="wtb-form" onSubmit={handleSubmit} className="space-y-4">
        <Alert type="error">{error}</Alert>

        <fieldset>
          <legend className="label">I am looking for</legend>
          <div className="grid grid-cols-2 gap-2">
            {TYPE_OPTIONS.map(({ val, label, icon: Icon }) => {
              const active = form.listing_type === val;
              return (
                <label key={val} className="flex items-center justify-center gap-2 p-2.5 text-sm cursor-pointer transition-colors"
                  style={{
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${active ? 'var(--brown)' : 'var(--line)'}`,
                    background: active ? 'rgba(61,46,36,0.05)' : 'var(--surface)',
                    fontWeight: active ? 600 : 500,
                  }}>
                  <input type="radio" name="listing_type" value={val} checked={active} onChange={update} className="sr-only" />
                  <Icon size={16} /> {label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="wtb-brand" className="label">Brand <Optional /></label>
          <select id="wtb-brand" name="brand" className="input" value={form.brand} onChange={update}>
            <option value="">Any brand</option>
            {BRANDS.map(b => <option key={b}>{b}</option>)}
          </select>
        </div>

        {form.listing_type === 'spare_part' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wtb-parent" className="label">Parent toy <Optional /></label>
              <input id="wtb-parent" name="parent_toy" className="input" placeholder="e.g. Optimus Prime" value={form.parent_toy} onChange={update} maxLength={100} />
            </div>
            <div>
              <label htmlFor="wtb-part" className="label">Part name <Optional /></label>
              <input id="wtb-part" name="part_name" className="input" placeholder="e.g. Left arm" value={form.part_name} onChange={update} maxLength={100} />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="wtb-budget" className="label">Maximum budget (RM) <Optional /></label>
          <input id="wtb-budget" type="number" name="max_budget" min="1" step="0.01" inputMode="decimal" className="input" placeholder="e.g. 150.00" value={form.max_budget} onChange={update} aria-describedby="wtb-budget-hint" />
          <p id="wtb-budget-hint" className="text-xs mt-1.5 mb-0" style={{ color: 'var(--brown-mid)' }}>
            The highest price you would pay. You are only alerted about listings at or below this price. Leave it empty to be alerted at any price.
          </p>
        </div>

        <div>
          <label htmlFor="wtb-notes" className="label">Notes <Optional /></label>
          <textarea id="wtb-notes" name="description" rows={2} className="input resize-none" placeholder="Colour, version, condition or other details" value={form.description} onChange={update} maxLength={500} />
        </div>
      </form>
    </Modal>
  );
}

function Optional() {
  return <span className="font-normal" style={{ color: 'var(--brown-lt)' }}>(optional)</span>;
}
