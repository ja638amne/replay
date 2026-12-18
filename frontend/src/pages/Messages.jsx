import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MessageSquare, Send, ChevronLeft, Package } from 'lucide-react';
import { api } from '../lib/api';
import { timeAgo } from '../lib/constants';
import { useAppData } from '../context/AppDataContext';
import { EmptyState, RowSkeleton, PageHeader } from '../components/ui/Dashboard';

const THREAD_POLL_MS = 5000;
const LIST_POLL_MS = 15000;

export default function Messages() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refresh } = useAppData();
  const [convos, setConvos] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = () => api.get('/api/conversations').then(r => alive && setConvos(r.data || [])).catch(() => alive && setConvos([]));
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), LIST_POLL_MS);
    return () => { alive = false; clearInterval(t); };
  }, []);

  return (
    <div className="container-page py-8">
      <PageHeader eyebrow="Inbox" title="Messages" subtitle="Chat with buyers and sellers about a listing." />

      <div className="card p-0 overflow-hidden grid md:grid-cols-[320px_1fr] min-h-[560px]">
        {/* Conversation list */}
        <aside className={`border-r ${id ? 'hidden md:block' : ''}`} style={{ borderColor: 'var(--line)' }}>
          {convos === null ? <div className="p-4"><RowSkeleton rows={4} /></div>
            : convos.length === 0 ? (
              <div className="p-6 text-center text-sm" style={{ color: 'var(--brown-mid)' }}>
                No conversations yet. Use <strong>Chat with seller</strong> on any listing to ask a question.
              </div>
            ) : (
              <ul className="list-none m-0 p-0 max-h-[640px] overflow-y-auto">
                {convos.map(c => (
                  <li key={c.id}>
                    <button onClick={() => navigate(`/messages/${c.id}`)}
                      className="w-full flex gap-3 items-center text-left px-4 py-3 border-b hover:bg-[rgba(61,46,36,0.03)]"
                      style={{ borderColor: 'var(--line)', background: c.id === id ? 'rgba(61,46,36,0.05)' : undefined }}>
                      <Thumb src={c.listingImage} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold truncate">{c.otherName}</span>
                          <span className="text-[11px] flex-shrink-0" style={{ color: 'var(--brown-lt)' }}>{timeAgo(c.lastMessageAt)}</span>
                        </span>
                        <span className="block text-xs truncate" style={{ color: 'var(--brown-mid)' }}>{c.listingTitle}</span>
                        <span className={`block text-xs truncate ${c.unread ? 'font-semibold' : ''}`} style={{ color: c.unread ? 'var(--brown)' : 'var(--brown-lt)' }}>{c.lastMessage}</span>
                      </span>
                      {c.unread > 0 && <span className="badge-danger">{c.unread}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </aside>

        {/* Thread */}
        <section className={`${id ? 'flex' : 'hidden md:flex'} flex-col min-w-0`}>
          {id ? <Thread key={id} id={id} onRead={() => { refresh(); setConvos(list => (list ? list.map(c => c.id === id ? { ...c, unread: 0 } : c) : list)); }} />
            : <div className="m-auto p-8"><EmptyState icon={MessageSquare} title="Select a conversation" text="Choose a conversation on the left to read and reply." /></div>}
        </section>
      </div>
    </div>
  );
}

function Thread({ id, onRead }) {
  const [convo, setConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const lastCount = useRef(0);

  async function load(first = false) {
    try {
      const r = await api.get(`/api/conversations/${id}/messages`);
      setConvo(r.conversation);
      setMessages(r.data || []);
      if (first) onRead();
    } catch (err) { if (first) setError(err.message); }
  }

  useEffect(() => {
    load(true);
    const t = setInterval(() => document.visibilityState === 'visible' && load(), THREAD_POLL_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (messages.length !== lastCount.current) { bottomRef.current?.scrollIntoView({ block: 'end' }); lastCount.current = messages.length; }
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      await api.post(`/api/conversations/${id}/messages`, { body });
      setText('');
      await load();
    } catch (err) { window.showToast?.(err.message); } finally { setSending(false); }
  }

  if (error) return <div className="m-auto p-8 text-sm" style={{ color: 'var(--danger)' }}>{error}</div>;
  if (!convo) return <div className="p-6"><RowSkeleton rows={3} /></div>;

  return (
    <>
      <header className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: 'var(--line)' }}>
        <Link to="/messages" className="btn-ghost btn-sm md:hidden no-underline" aria-label="Back to conversations"><ChevronLeft size={16} /></Link>
        <Thumb src={convo.listingImage} />
        <div className="min-w-0">
          <p className="text-sm font-semibold m-0 truncate">{convo.otherName} <span className="badge-neutral ml-1">{convo.role === 'buyer' ? 'Seller' : 'Buyer'}</span></p>
          <Link to={`/listings/${convo.listingId}`} className="text-xs truncate block hover:underline" style={{ color: 'var(--brown-mid)' }}>{convo.listingTitle}</Link>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2 max-h-[460px]" style={{ background: 'var(--milk)' }} aria-live="polite">
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
            <div className="max-w-[78%] px-3.5 py-2 text-sm whitespace-pre-wrap break-words"
              style={{
                background: m.mine ? 'var(--brown)' : 'var(--surface)', color: m.mine ? 'var(--milk)' : 'var(--brown)',
                border: m.mine ? 'none' : '1px solid var(--line)', borderRadius: 14,
                borderBottomRightRadius: m.mine ? 4 : 14, borderBottomLeftRadius: m.mine ? 14 : 4,
              }}>
              {m.body}
              <span className="block text-[10px] mt-1 text-right" style={{ opacity: 0.65 }}>{timeAgo(m.createdAt)}</span>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex gap-2 p-3 border-t" style={{ borderColor: 'var(--line)' }}>
        <label htmlFor="msg" className="sr-only">Message</label>
        <textarea id="msg" rows={1} maxLength={1000} className="input resize-none" placeholder="Write a message"
          value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e); } }} />
        <button type="submit" disabled={sending || !text.trim()} className="btn-primary" aria-label="Send"><Send size={16} /></button>
      </form>
    </>
  );
}

function Thumb({ src }) {
  return (
    <span className="w-11 h-11 flex-shrink-0 overflow-hidden flex items-center justify-center" style={{ background: 'var(--milk)', borderRadius: 'var(--radius-md)', color: 'var(--brown-lt)' }}>
      {src ? <img src={src} alt="" className="w-full h-full object-cover" /> : <Package size={18} />}
    </span>
  );
}
