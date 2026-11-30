// TAB 5: Barangay Challenge  (backend: routes/challenge.js)
import { api } from '../api.js';
import { esc } from '../ui.js';

export const title = 'Barangay Challenge';

export async function render(el, { state }, period = 'all') {
  const { board } = await api(`/challenge?period=${period}`);
  const top = Math.max(1, board[0].points);
  const mine = state.learner.barangay;
  el.innerHTML = `<div class="card"><h2>Barangay Challenge</h2>
    <p>Every point you earn goes to Brgy. <b>${esc(mine)}</b>.</p>
    <p><button class="btn ${period === 'all' ? '' : 'ghost'}" data-p="all">All time</button>
       <button class="btn ${period === 'week' ? '' : 'ghost'}" data-p="week">This week</button></p>
    ${board.map((r, i) => `<div class="row ${r.barangay === mine ? 'me' : ''}">
      <span style="width:26px">${i + 1}.</span><span style="width:130px">${esc(r.barangay)}</span>
      <div class="track"><div class="fill" style="width:${(r.points / top) * 100}%"></div></div>
      <b>${r.points}</b></div>`).join('')}
    <p class="mut">Points come from every learner’s finished quizzes and Math Rush games.</p></div>`;
  el.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => render(el, { state }, b.dataset.p); });
}