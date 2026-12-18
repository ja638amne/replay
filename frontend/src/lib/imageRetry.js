/**
 * If a photo served by the Re:Play API fails to load (for example a brief network or database hiccup
 * just after upload), try again automatically instead of leaving a broken image until the page is
 * refreshed. Up to 2 retries per image, 0.8 s then 2 s apart. The retry adds ?r=N so the browser
 * does not reuse the failed response.
 */
const RETRY_DELAYS = [800, 2000];

export function installImageRetry() {
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.src.includes('/api/images/')) return;
    const tries = Number(img.dataset.retries || 0);
    if (tries >= RETRY_DELAYS.length) return;
    img.dataset.retries = String(tries + 1);
    const base = img.src.split('?')[0];
    setTimeout(() => { if (img.isConnected) img.src = `${base}?r=${tries + 1}`; }, RETRY_DELAYS[tries]);
  }, true); // image errors do not bubble, so listen in the capture phase
}
