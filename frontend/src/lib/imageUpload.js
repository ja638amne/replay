import { auth } from './firebase';
import { API_BASE as BASE } from './apiBase';

const TARGET_BYTES = 850 * 1024; // the server accepts up to 900 KB

/** Loads a File into an <img>, then redraws it smaller as a JPEG (keeps uploads fast and small). */
export async function compressImage(file, maxSide = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('That file could not be read as an image.'));
      i.src = url;
    });
    let side = maxSide;
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); // transparent PNGs get a white background
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const quality = attempt < 3 ? 0.85 - attempt * 0.1 : 0.6;
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', quality));
      if (blob && blob.size <= TARGET_BYTES) return blob;
      if (attempt >= 2) side = Math.round(side * 0.75);
    }
    throw new Error('That photo is too large. Please choose a smaller one.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Compresses then uploads one photo; resolves to its public URL. */
export async function uploadImage(file, purpose = 'listing') {
  return (await uploadImageWithBlob(file, purpose)).url;
}

/** Same as uploadImage, but also returns the compressed blob so the page can show it without downloading it again. */
export async function uploadImageWithBlob(file, purpose = 'listing') {
  const blob = await compressImage(file, purpose === 'avatar' ? 600 : 1600);
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Please log in to upload photos.');
  // a weak Wi-Fi connection can drop one request: try up to 3 times before asking the user to upload again
  let res;
  for (let attempt = 1; ; attempt++) {
    try {
      res = await fetch(`${BASE}/api/uploads?purpose=${purpose}`, {
        method: 'POST', headers: { 'Content-Type': 'image/jpeg', Authorization: `Bearer ${token}` }, body: blob,
      });
      if (res.status >= 500 && attempt < 3) throw new Error('server');
      break;
    } catch {
      if (attempt >= 3) throw new Error('Upload failed. Please check your internet connection and try again.');
      await new Promise(r => setTimeout(r, 1000 * attempt));
    }
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Upload failed. Please try again.');
  return { url: json.data.url, blob };
}
