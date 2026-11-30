// TAB 1: Lessons  (backend: routes/lessons.js)
import { api } from '../api.js';
import { esc, store } from '../ui.js';

export const title = 'Lessons';
const KEY = 'ccmts_lessons'; // lessons saved for offline use, grouped by grade

export async function render(el, { state, go }) {
  const grade = state.learner.grade;
  let list, offline = false;
  try { list = await api(`/lessons?grade=${grade}`); }
  catch { list = (store.get(KEY, {})[grade]) || []; offline = true; }

  const saved = !!store.get(KEY, {})[grade];
  const cards = list.length
    ? list.map(l => `<div class="card"><h2>Grade ${l.grade}: ${esc(l.title)}</h2>
        <p class="lesson">${esc(l.body)}</p>
        <div class="ex"><b>Try this example</b><br>${esc(l.example)}</div></div>`).join('')
    : `<div class="card"><p>No lessons for this grade yet. Connect to the internet and tap “Save lessons for offline”.</p></div>`;

  el.innerHTML = `${offline ? '<div class="card"><b>You are offline.</b> Showing the lessons saved on this device.</div>' : ''}
    ${cards}
    <div class="card">
      <button class="btn" id="practice">Practice with a quiz</button>
      <button class="btn ${saved ? 'ghost' : 'alt'}" id="save" ${offline ? 'disabled' : ''}>${saved ? 'Lessons saved. Update them' : 'Save lessons for offline'}</button>
      <p class="mut" id="msg">Saving downloads every lesson (a few kilobytes) so you can study without internet.</p>
    </div>`;

  el.querySelector('#practice').onclick = () => go(1);
  el.querySelector('#save').onclick = async () => {
    const msg = el.querySelector('#msg');
    try {
      const all = await api('/lessons/all');
      const byGrade = {};
      all.forEach(l => (byGrade[l.grade] = byGrade[l.grade] || []).push(l));
      store.set(KEY, byGrade);
      msg.textContent = `Saved ${all.length} lessons for offline use.`;
    } catch (e) { msg.textContent = 'Could not save: ' + e.message; }
  };
}