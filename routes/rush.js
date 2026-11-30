// TAB 3: Math Rush  (backend: routes/rush.js). The server keeps the official clock.
import { api } from '../api.js';
import { errorCard } from '../ui.js';

export const title = 'Math Rush';
let timer = null;
export const leave = () => clearInterval(timer);

export async function render(el) {
  el.innerHTML = `<div class="card"><h2>Math Rush</h2>
    <p>Answer as many questions as you can in 30 seconds. Type the number and press Enter. Each right answer is 5 points.</p>
    <button class="btn" id="go">Start</button></div>`;
  el.querySelector('#go').onclick = () => start(el);
}

async function start(el) {
  clearInterval(timer);
  let s;
  try { s = await api('/rush/start', { method: 'POST' }); }
  catch (e) { el.innerHTML = errorCard(e); return; }

  let left = s.seconds, over = false, busy = false;
  el.innerHTML = `<div class="card"><p class="mut">Time left: <b id="tl">${left}</b>s · Correct: <b id="sc">0</b></p>
    <h3 id="rq"></h3>
    <input type="text" inputmode="decimal" id="ra" autocomplete="off" aria-label="Your answer"> <button class="btn" id="ck">Check</button>
    <div class="hint" id="hint"></div></div>`;
  const q = sel => el.querySelector(sel);
  q('#rq').textContent = s.question.text;
  q('#ra').focus();

  function result(r) {
    over = true; clearInterval(timer);
    el.innerHTML = `<div class="card"><h2>Time’s up!</h2><div class="big">${r.score}</div>
      <p style="text-align:center">right answers · ${r.points} points for your barangay</p>
      <div style="text-align:center"><button class="btn" id="again">Play again</button></div></div>`;
    el.querySelector('#again').onclick = () => start(el);
  }
  async function end() {
    if (over) return; over = true; clearInterval(timer);
    try { result(await api(`/rush/${s.id}/finish`, { method: 'POST' })); }
    catch (e) { el.innerHTML = errorCard(e); }
  }
  async function submit() {
    if (busy || over) return;
    const v = parseFloat(q('#ra').value.replace(',', '.'));
    if (!Number.isFinite(v)) return;
    busy = true;
    try {
      const r = await api(`/rush/${s.id}/answer`, { method: 'POST', body: { value: v } });
      if (r.over) return result(r.result);
      q('#sc').textContent = r.score;
      q('#rq').textContent = r.question.text;
      q('#hint').textContent = r.correct ? 'Correct!' : 'Try the next one.';
      q('#ra').value = ''; q('#ra').focus();
    } catch (e) { el.innerHTML = errorCard(e); }
    busy = false;
  }
  q('#ck').onclick = submit;
  q('#ra').onkeydown = ev => { if (ev.key === 'Enter') submit(); };
  timer = setInterval(() => {
    left--; const t = q('#tl'); if (t) t.textContent = left;
    if (left <= 0) end();
  }, 1000);
}