import { useEffect, useRef, useState } from 'react';
import { Camera, BadgeCheck, Save, Loader2, Mail, AtSign } from 'lucide-react';
import { uploadImage } from '../lib/imageUpload';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/ui/Alert';
import { PageSpinner } from '../components/ui/Spinner';
import { PageHeader } from '../components/ui/Dashboard';

const ROLE_LABEL = { buyer: 'Buyer', seller: 'Seller', admin: 'Administrator' };

export default function Profile() {
  const { isAdmin, role } = useAuth();
  const fileRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm]       = useState({ displayName: '', bio: '', location: '' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving]   = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg]         = useState(null);

  useEffect(() => {
    api.get('/api/profile/me').then(res => {
      setProfile(res.data);
      setForm({ displayName: res.data.displayName || '', bio: res.data.bio || '', location: res.data.location || '' });
    }).catch(() => setLoadError('Your profile could not be loaded. Please refresh the page.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    if (!form.displayName.trim()) { setMsg({ type: 'error', text: 'Display name cannot be empty.' }); return; }
    setSaving(true); setMsg(null);
    try {
      const res = await api.patch('/api/profile/me', { ...form, displayName: form.displayName.trim() });
      setProfile(res.data);
      setMsg({ type: 'success', text: 'Your profile has been saved.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally { setSaving(false); }
  }

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMsg({ type: 'error', text: 'Please choose an image file.' }); return; }
    if (file.size > 15 * 1024 * 1024)   { setMsg({ type: 'error', text: 'Please choose a photo under 15 MB.' }); return; }

    setUploading(true); setMsg(null);
    try {
      const url = await uploadImage(file, 'avatar'); // compressed in the browser, checked by the server
      const res = await api.patch('/api/profile/me', { avatarUrl: url });
      setProfile(res.data);
      setMsg({ type: 'success', text: 'Profile photo updated.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Upload failed. Please try again.' });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  if (loading) return <PageSpinner />;
  if (loadError) return <div className="container-page py-16 max-w-xl"><Alert type="error">{loadError}</Alert></div>;

  const initials = (profile?.displayName || profile?.username || '?').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
  const roleKey  = isAdmin ? 'admin' : role;

  return (
    <div className="container-page py-8 md:py-10 max-w-3xl">
      <PageHeader eyebrow="Account" title="Profile settings" subtitle="Your public shop details and account information." />

      <div className="card mb-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="relative w-20 h-20 flex-shrink-0">
          <div className="w-20 h-20 overflow-hidden flex items-center justify-center text-2xl font-bold"
            style={{ borderRadius: 999, background: 'var(--butter-soft)', color: 'var(--butter-deep)' }}>
            {profile?.avatarUrl ? <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" /> : initials}
          </div>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
            className="absolute -bottom-1 -right-1 w-8 h-8 flex items-center justify-center border-2"
            style={{ borderRadius: 999, background: 'var(--brown)', color: 'var(--milk)', borderColor: 'var(--surface)' }}
            aria-label="Change profile photo">
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={handleAvatarChange} />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-semibold m-0 flex items-center gap-1.5">
            {profile?.displayName}
            {profile?.verified && <BadgeCheck size={18} style={{ color: 'var(--success)' }} aria-label="Verified" />}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm mt-1" style={{ color: 'var(--brown-mid)' }}>
            {profile?.username && <span className="inline-flex items-center gap-1"><AtSign size={13} />{profile.username}</span>}
            {profile?.email && <span className="inline-flex items-center gap-1"><Mail size={13} />{profile.email}</span>}
          </div>
          <div className="flex gap-2 mt-2">
            {roleKey && <span className="badge-neutral">{ROLE_LABEL[roleKey] || roleKey}</span>}
            {profile?.verified && <span className="badge-success">Verified by Re:Play</span>}
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="card space-y-4">
        <h2 className="text-base font-semibold mt-0">Public information</h2>
        {msg && <Alert type={msg.type}>{msg.text}</Alert>}
        <div>
          <label htmlFor="p-name" className="label">Display name</label>
          <input id="p-name" className="input" value={form.displayName} maxLength={60}
            onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))} />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="p-bio" className="label">Bio</label>
            <span className="text-xs" style={{ color: 'var(--brown-lt)' }}>{form.bio.length}/300</span>
          </div>
          <textarea id="p-bio" rows={3} className="input resize-y" placeholder="What do you collect or sell?"
            value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} maxLength={300} />
        </div>
        <div>
          <label htmlFor="p-loc" className="label">Location</label>
          <input id="p-loc" className="input" placeholder="e.g. Sibu, Sarawak" maxLength={100}
            value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary"><Save size={16} /> {saving ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </div>
  );
}
