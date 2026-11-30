// TAB 4: Progress  (backend: routes/progress.js)
import { api } from '../api.js';
import { esc } from '../ui.js';

export const title = 'Progress';

export async function render(el) {
  const p = await api('/progress');
  const rows = p.recent.map(h => {
    const isQuiz = h.type === 'quiz';
    const pct = isQuiz ? (h.score / h.max) * 100 : Math.min(100, h.score * 10);
    return `<div class="row"><span style="width:110px">${isQuiz ? 'Quiz' : 'Rush'} · G${h.grade}</span>
      <div class="track"><div class="fill" style="width:${pct}%"></div></div>
      <span>${isQuiz ? h.score + '/' + h.max : h.score + ' right'}</span></div>`;
  }).join('');
  el.innerHTML = `<div class="card"><h2>My progress</h2>
    <div class="stats">
      <div class="stat"><b>${p.points}</b>points</div>
      <div class="stat"><b>${p.quizzes}</b>quizzes taken</div>
      <div class="stat"><b>${p.average}%</b>quiz average</div>
      <div class="stat"><b>${p.bestQuiz}/5</b>best quiz</div>
    </div>
    <p>Level: <b>${esc(p.level)}</b></p>
    <h3>Recent activity</h3>
    ${rows || '<p class="mut">No activity yet. Take a quiz to start tracking.</p>'}</div>`;
}