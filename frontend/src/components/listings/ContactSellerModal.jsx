import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send } from 'lucide-react';
import { api } from '../../lib/api';
import Modal from '../ui/Modal';
import Alert from '../ui/Alert';

const QUICK = ['Is this still available?', 'Can you share more photos?', 'Is the condition as described?', 'Can you ship to East Malaysia?'];

export default function ContactSellerModal({ listing, onClose }) {
  const navigate = useNavigate();
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function send(e) {
    e.preventDefault();
    if (!body.trim()) return setError('Please write a message.');
    setSending(true); setError('');
    try {
      const r = await api.post('/api/conversations', { listingId: listing.id, body: body.trim() });
      onClose();
      navigate(`/messages/${r.data.id}`);
    } catch (err) { setError(err.message); } finally { setSending(false); }
  }

  return (
    <Modal title={`Message ${listing.sellerName || 'the seller'}`} description={listing.title} onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
        <button type="submit" form="contact-form" disabled={sending} className="btn-primary"><Send size={15} /> {sending ? 'Sending…' : 'Send message'}</button>
      </>}>
      <form id="contact-form" onSubmit={send} className="space-y-3">
        <Alert type="error">{error}</Alert>
        <div className="flex flex-wrap gap-2">
          {QUICK.map(q => <button key={q} type="button" onClick={() => setBody(q)} className="badge-neutral hover:opacity-80">{q}</button>)}
        </div>
        <label htmlFor="contact-body" className="sr-only">Message</label>
        <textarea id="contact-body" rows={4} maxLength={1000} className="input resize-y" placeholder="Write your question for the seller"
          value={body} onChange={e => setBody(e.target.value)} />
        <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>For your safety, keep payment on Re:Play. Never send money outside the platform.</p>
      </form>
    </Modal>
  );
}
