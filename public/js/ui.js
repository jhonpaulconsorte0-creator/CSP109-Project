// Small helpers shared by the tabs
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (v, money) => (money ? '₱' + Number(v).toFixed(2) : String(v));
export const errorCard = e => `<div class="card"><h2>Something went wrong</h2><p class="err">${esc(e.message)}</p><p class="mut">Check your internet connection and try again.</p></div>`;
export const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ } }
};