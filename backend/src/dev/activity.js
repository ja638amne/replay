// Live feed for /dev/activity (kept as a separate file because helmet's CSP blocks inline scripts).
(() => {
  const $ = (id) => document.getElementById(id);
  const all = [];
  let last = 0, fresh = new Set(), online = false;

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const isChange = (e) => e.kind === 'request' && e.method !== 'GET';
  const isProblem = (e) => e.kind !== 'request' || e.status >= 400;

  function statusPill(e) {
    if (e.kind === 'warn') return '<span class="pill s-warn">Warning</span>';
    if (e.kind === 'error') return '<span class="pill s-bad">Error</span>';
    const cls = e.status >= 500 ? 's-bad' : e.status >= 400 ? 's-warn' : 's-ok';
    const word = e.status >= 500 ? 'Server error' : e.status === 401 ? 'Not logged in' : e.status === 403 ? 'Not allowed'
      : e.status === 404 ? 'Not found' : e.status === 429 ? 'Too many requests' : e.status >= 400 ? 'Rejected' : 'Success';
    return `<span class="pill ${cls}">${e.status} ${word}</span>`;
  }

  function render() {
    const q = $('q').value.trim().toLowerCase();
    const type = $('type').value;
    const list = all.filter((e) =>
      (type === 'all' || (type === 'changes' && isChange(e)) || (type === 'errors' && isProblem(e))) &&
      (!q || `${e.action} ${e.user || ''} ${e.path || ''}`.toLowerCase().includes(q)));
    $('rows').innerHTML = list.length ? list.slice().reverse().map((e) => `
      <tr class="k-${e.kind}${fresh.has(e.id) ? ' new' : ''}">
        <td class="time">${fmt(e.time)}</td>
        <td>${e.kind === 'request' ? `<span class="pill m-${e.method}">${e.method}</span> ` : ''}<span class="action">${esc(e.action)}</span>
          ${e.path ? `<div class="path">${esc(e.path)}</div>` : ''}</td>
        <td class="user hide-sm">${e.user ? esc(e.user) + (e.admin ? '<span class="admin">ADMIN</span>' : '') : '<span class="time">Guest</span>'}</td>
        <td>${statusPill(e)}</td>
        <td class="time hide-sm">${e.ms != null ? e.ms + ' ms' : ''}</td>
      </tr>`).join('')
      : '<tr><td colspan="5" class="empty">No activity matches. Use the RePlay website and each action will appear here.</td></tr>';
    fresh = new Set();
    $('sTotal').textContent = all.filter((e) => e.kind === 'request').length;
    $('sWrites').textContent = all.filter(isChange).length;
    $('sErr').textContent = all.filter((e) => e.kind === 'request' && e.status >= 400).length;
    $('sWarn').textContent = all.filter((e) => e.kind !== 'request').length;
  }

  function setOnline(v) {
    online = v;
    $('dot').className = v ? 'dot' : 'dot off';
    $('status').textContent = v ? 'Live, updates every 2 seconds' : 'Backend not reachable. Is it running?';
  }

  async function poll() {
    if (!$('pause').checked) {
      try {
        const r = await fetch(`/dev/activity/feed?after=${last}`);
        const { entries } = await r.json();
        if (entries.length) {
          entries.forEach((e) => { all.push(e); fresh.add(e.id); });
          last = entries[entries.length - 1].id;
          if (all.length > 500) all.splice(0, all.length - 500);
          render();
        }
        if (!online) setOnline(true);
      } catch { setOnline(false); }
    }
    setTimeout(poll, 2000);
  }

  $('q').addEventListener('input', render);
  $('type').addEventListener('change', render);
  $('clear').addEventListener('click', async () => {
    await fetch('/dev/activity/clear', { method: 'POST' }).catch(() => {});
    all.length = 0; render();
  });
  poll();
})();
