import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X, Loader2 } from 'lucide-react';
import { uploadImageWithBlob } from '../../lib/imageUpload';

const MAX_FILES = 3;
const MAX_BYTES = 15 * 1024 * 1024; // originals can be large phone photos: they are compressed before upload
const ACCEPT    = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Compresses and uploads up to 3 listing photos through the Re:Play API and reports their URLs.
 * value: string[] of URLs; onChange(urls)
 */
export default function ImageUploader({ value = [], onChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy]   = useState(false);
  const [error, setError] = useState('');
  // url -> local preview of the photo just uploaded, so it shows at once without waiting for a download
  const [previews, setPreviews] = useState({});
  const previewsRef = useRef(previews);
  previewsRef.current = previews;
  useEffect(() => () => Object.values(previewsRef.current).forEach(URL.revokeObjectURL), []);

  async function handleFiles(fileList) {
    setError('');
    const files = Array.from(fileList || []);
    const room  = MAX_FILES - value.length;
    if (!files.length) return;
    if (files.length > room) { setError(`You can add up to ${MAX_FILES} photos.`); return; }
    const bad = files.find(f => !ACCEPT.includes(f.type) || f.size > MAX_BYTES);
    if (bad) { setError('Photos must be JPG, PNG or WebP and under 15 MB each.'); return; }

    setBusy(true);
    try {
      const urls = [], local = {};
      for (const file of files) { // one at a time: kinder to slow connections
        const { url, blob } = await uploadImageWithBlob(file, 'listing');
        urls.push(url); local[url] = URL.createObjectURL(blob);
      }
      setPreviews(p => ({ ...p, ...local }));
      onChange([...value, ...urls]);
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        {value.map((url, i) => (
          <div key={url} className="relative aspect-square overflow-hidden border" style={{ borderRadius: 'var(--radius-md)', borderColor: 'var(--line)' }}>
            <img src={previews[url] || url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
            {i === 0 && <span className="badge-new absolute bottom-2 left-2">Cover</span>}
            <button type="button" onClick={() => onChange(value.filter(u => u !== url))}
              className="absolute top-1.5 right-1.5 w-7 h-7 flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.92)', borderRadius: '999px', color: 'var(--brown)' }}
              aria-label={`Remove photo ${i + 1}`}>
              <X size={14} />
            </button>
          </div>
        ))}

        {value.length < MAX_FILES && (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
            className="aspect-square flex flex-col items-center justify-center gap-1.5 text-sm transition-colors border"
            style={{ borderRadius: 'var(--radius-md)', borderStyle: 'dashed', borderColor: '#D3C6B1', background: 'var(--milk)', color: 'var(--brown-mid)' }}>
            {busy ? <Loader2 size={22} className="animate-spin" /> : <ImagePlus size={22} />}
            <span>{busy ? 'Uploading…' : 'Add photo'}</span>
            <span className="text-xs" style={{ color: 'var(--brown-lt)' }}>{value.length}/{MAX_FILES}</span>
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept={ACCEPT.join(',')} multiple className="sr-only" onChange={e => handleFiles(e.target.files)} />
      <p className="text-xs mt-2 mb-0" style={{ color: 'var(--brown-mid)' }}>Up to 3 photos, JPG, PNG or WebP. Large photos are resized automatically. The first photo is the cover.</p>
      {error && <p className="text-sm mt-2 mb-0" role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
    </div>
  );
}
