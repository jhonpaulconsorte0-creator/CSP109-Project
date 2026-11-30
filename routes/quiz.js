// TAB 2: Quiz  (backend: routes/quiz.js)
import { api } from '../api.js';
import { esc, fmt, errorCard } from '../ui.js';

export const title = 'Quiz';

export async function render(el) {
  el.innerHTML = `<div class="card"><h2>Practice quiz</h2>
    <p>Five questions at your grade level. Each right answer is 10 points for your barangay.</p>
    <button class="btn" id="go">Start quiz</button></div>`;
  el.querySelector('#go').onclick = () => start(el);
}

async function start(el) {
  try { const s = await api('/quiz/start', { method: 'POST' }); ask(el, s, 0, 0); }
  catch (e) { el.innerHTML = errorCard(e); }
}

function ask(el, s, i, score) {
  const q = s.questions[i];
  const last = i === s.questions.length - 1;
  el.innerHTML = `<div class="card"><p class="mut">Question ${i + 1} of ${s.questions.length} · Score ${score}</p>
    <h3>${esc(q.text)}</h3>
    <div class="opts">${q.options.map(v => `<button class="opt" data-v="${v}">${fmt(v, q.money)}</button>`).join('')}</div>
    <div class="hint" id="hint"></div></div>`;
  const btns = [...el.querySelectorAll('.opt')];
  btns.forEach(b => b.onclick = async () => {
    btns.forEach(x => (x.disabled = true));
    try {
      const r = await api(`/quiz/${s.id}/answer`, { method: 'POST', body: { index: i, value: Number(b.dataset.v) } });
      btns.forEach(x => { if (Math.abs(Number(x.dataset.v) - r.answer) < 0.005) x.classList.add('ok'); });
      if (!r.correct) b.classList.add('bad');
      const next = score + (r.correct ? 1 : 0);
      el.querySelector('#hint').innerHTML = `${r.correct ? 'Correct!' : 'Not quite. The answer is ' + fmt(r.answer, q.money) + '.'}
        <button class="btn alt" id="next">${last ? 'See score' : 'Next question'}</button>`;
      el.querySelector('#next').onclick = () => (last ? finish(el, s.id) : ask(el, s, i + 1, next));
    } catch (e) { el.innerHTML = errorCard(e); }
  });
}

async function finish(el, id) {
  try {
    const r = await api(`/quiz/${id}/finish`, { method: 'POST' });
    el.innerHTML = `<div class="card"><h2>Quiz finished</h2><div class="big">${r.score} / ${r.max}</div>
      <p style="text-align:center">You earned ${r.points} points for your barangay.</p>
      <p style="text-align:center">${r.score === r.max ? 'Perfect score! Salamat sa sipag mo.' : r.score >= 3 ? 'Great work. Try again to beat your score.' : 'Good try. Read the lesson again, then retry.'}</p>
      <div style="text-align:center"><button class="btn" id="again">Play again</button></div></div>`;
    el.querySelector('#again').onclick = () => start(el);
  } catch (e) { el.innerHTML = errorCard(e); }
}