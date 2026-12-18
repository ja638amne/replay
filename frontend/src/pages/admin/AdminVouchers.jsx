import { useEffect, useState } from 'react';
import { Plus, Power, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatRM } from '../../lib/constants';
import { PageHeader, RowSkeleton } from '../../components/ui/Dashboard';
import { Table, Tr, Td, formatDate } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Alert from '../../components/ui/Alert';

const BLANK = { code: '', discount_type: 'percent', discount_value: '', min_purchase: '', max_uses: '', expires_at: '' };

export default function AdminVouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm]         = useState(BLANK);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError]       = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    api.get('/api/admin/vouchers').then(r => setVouchers(r.data || []))
      .catch(err => setLoadError(err.message || 'Vouchers could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  function update(e) { setForm(f => ({ ...f, [e.target.name]: e.target.value })); }

  async function handleCreate(e) {
    e.preventDefault();
    if (!/^[A-Z0-9]{4,20}$/.test(form.code)) return setError('Code must be 4 to 20 letters or numbers.');
    if (!(Number(form.discount_value) > 0)) return setError('Please enter a discount value.');
    if (form.discount_type === 'percent' && Number(form.discount_value) > 100) return setError('A percentage discount cannot exceed 100%.');
    setError(''); setCreating(true);
    try {
      const payload = { ...form };
      ['min_purchase', 'max_uses', 'expires_at'].forEach(k => { if (!payload[k]) delete payload[k]; });
      const res = await api.post('/api/admin/vouchers', payload);
      setVouchers(v => [res.data, ...v]);
      setForm(BLANK); setShowForm(false);
      window.showToast?.(`Voucher ${res.data?.code || ''} created.`);
    } catch (err) {
      setError(err.message || 'Failed to create voucher');
    } finally { setCreating(false); }
  }

  async function toggleVoucher(id) {
    try {
      const res = await api.patch(`/api/admin/vouchers/${id}/toggle`, {});
      setVouchers(v => v.map(x => x.id === id ? { ...x, isActive: res.isActive } : x));
    } catch (err) { window.showToast?.(err.message || 'Could not update voucher.'); }
  }

  async function deleteVoucher(id) {
    try {
      await api.delete(`/api/admin/vouchers/${id}`);
      setVouchers(v => v.filter(x => x.id !== id));
      window.showToast?.('Voucher deleted.');
    } catch (err) { window.showToast?.(err.message || 'Could not delete voucher.'); }
    finally { setConfirmDelete(null); }
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Vouchers" subtitle={`${vouchers.length} discount code${vouchers.length !== 1 ? 's' : ''}`}
        action={<button onClick={() => { setShowForm(true); setError(''); }} className="btn-primary"><Plus size={16} /> New voucher</button>} />
      {loadError && <Alert type="error" className="mb-4">{loadError}</Alert>}

      {loading ? <RowSkeleton /> : (
        <Table head={['Code', 'Discount', 'Min. purchase', 'Uses', 'Expires', 'Status', '']} empty={vouchers.length === 0 && 'No vouchers yet. Create one to offer discounts at checkout.'}>
          {vouchers.map(v => (
            <Tr key={v.id}>
              <Td mono><span className="text-sm font-semibold tracking-wider">{v.code}</span></Td>
              <Td>{v.discountType === 'percent' ? `${v.discountValue}%` : formatRM(v.discountValue)}</Td>
              <Td muted>{v.minPurchase > 0 ? formatRM(v.minPurchase) : '—'}</Td>
              <Td muted>{v.currentUses || 0}{v.maxUses ? ` / ${v.maxUses}` : ''}</Td>
              <Td muted>{v.expiresAt ? formatDate(v.expiresAt) : 'Never'}</Td>
              <Td>{v.isActive ? <span className="badge-success">Active</span> : <span className="badge-neutral">Inactive</span>}</Td>
              <Td>
                <div className="flex gap-2 justify-end">
                  <button onClick={() => toggleVoucher(v.id)} className="btn-outline btn-sm"><Power size={14} /> {v.isActive ? 'Disable' : 'Enable'}</button>
                  <button onClick={() => setConfirmDelete(v)} className="btn-danger btn-sm" aria-label={`Delete ${v.code}`}><Trash2 size={14} /></button>
                </div>
              </Td>
            </Tr>
          ))}
        </Table>
      )}

      {showForm && (
        <Modal title="Create voucher" description="Buyers enter this code on the listing page before checkout." size="lg" onClose={() => setShowForm(false)}
          footer={<>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
            <button type="submit" form="voucher-form" disabled={creating} className="btn-primary">{creating ? 'Creating…' : 'Create voucher'}</button>
          </>}>
          <form id="voucher-form" onSubmit={handleCreate} className="grid sm:grid-cols-2 gap-4">
            {error && <div className="sm:col-span-2"><Alert type="error">{error}</Alert></div>}
            <div>
              <label htmlFor="v-code" className="label">Code</label>
              <input id="v-code" name="code" required className="input uppercase tracking-wider font-mono" placeholder="SAVE10" value={form.code}
                onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))} maxLength={20} />
            </div>
            <div>
              <label htmlFor="v-type" className="label">Discount type</label>
              <select id="v-type" name="discount_type" className="input" value={form.discount_type} onChange={update}>
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Fixed amount (RM)</option>
              </select>
            </div>
            <div>
              <label htmlFor="v-value" className="label">Value {form.discount_type === 'percent' ? '(%)' : '(RM)'}</label>
              <input id="v-value" type="number" name="discount_value" required min="0.01" step="0.01" className="input" placeholder="10" value={form.discount_value} onChange={update} />
            </div>
            <div>
              <label htmlFor="v-min" className="label">Minimum purchase (RM) <span className="font-normal" style={{ color: 'var(--brown-lt)' }}>(optional)</span></label>
              <input id="v-min" type="number" name="min_purchase" min="0" step="0.01" className="input" placeholder="0.00" value={form.min_purchase} onChange={update} />
            </div>
            <div>
              <label htmlFor="v-max" className="label">Maximum uses <span className="font-normal" style={{ color: 'var(--brown-lt)' }}>(optional)</span></label>
              <input id="v-max" type="number" name="max_uses" min="1" className="input" placeholder="Unlimited" value={form.max_uses} onChange={update} />
            </div>
            <div>
              <label htmlFor="v-exp" className="label">Expiry date <span className="font-normal" style={{ color: 'var(--brown-lt)' }}>(optional)</span></label>
              <input id="v-exp" type="date" name="expires_at" className="input" value={form.expires_at} onChange={update} />
            </div>
          </form>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title={`Delete ${confirmDelete.code}?`} size="sm" onClose={() => setConfirmDelete(null)}
          footer={<>
            <button onClick={() => setConfirmDelete(null)} className="btn-outline">Cancel</button>
            <button onClick={() => deleteVoucher(confirmDelete.id)} className="btn-danger"><Trash2 size={15} /> Delete</button>
          </>}>
          <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>Buyers will no longer be able to use this code. This cannot be undone. To pause it instead, use Disable.</p>
        </Modal>
      )}
    </div>
  );
}
