import { useState } from 'react';
import { Flag } from 'lucide-react';
import { api } from '../../lib/api';
import { REPORT_REASONS } from '../../lib/constants';
import Modal from '../ui/Modal';
import Alert from '../ui/Alert';

export default function ReportModal({ listing, onClose }) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (!reason) return setError('Please choose a reason.');
    setSending(true); setError('');
    try {
      await api.post('/api/stats/reports', { listingId: listing.id, reason, details: details.trim() });
      window.showToast?.('Thank you. Our team will review this listing.');
      onClose();
    } catch (err) { setError(err.message); } finally { setSending(false); }
  }

  return (
    <Modal title="Report this listing" description="Reports are confidential. The seller will not see who reported them." onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
        <button type="submit" form="report-form" disabled={sending} className="btn-danger"><Flag size={15} /> {sending ? 'Sending…' : 'Submit report'}</button>
      </>}>
      <form id="report-form" onSubmit={submit} className="space-y-4">
        <Alert type="error">{error}</Alert>
        <fieldset className="space-y-2">
          <legend className="label">Reason</legend>
          {REPORT_REASONS.map(r => (
            <label key={r} className="flex items-center gap-3 p-2.5 border cursor-pointer text-sm"
              style={{ borderRadius: 'var(--radius-md)', borderColor: reason === r ? 'var(--brown)' : 'var(--line)' }}>
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-[#3D2E24]" />
              {r}
            </label>
          ))}
        </fieldset>
        <div>
          <label htmlFor="report-details" className="label">Details <span className="font-normal" style={{ color: 'var(--brown-lt)' }}>(optional)</span></label>
          <textarea id="report-details" rows={3} maxLength={1000} className="input resize-y" value={details} onChange={e => setDetails(e.target.value)} placeholder="What is wrong with this listing?" />
        </div>
      </form>
    </Modal>
  );
}
