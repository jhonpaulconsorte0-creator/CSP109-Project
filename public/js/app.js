// App shell: onboarding, header controls and tab switching.
// Each tab lives in js/tabs/ and exports { title, render(el, ctx), leave?() }.
import { api, getToken, setToken, clearToken } from './api.js';
import { state } from './state.js';
import { esc, errorCard, store } from './ui.js';
import * as lessons from './tabs/lessons.js';
import * as quiz from './tabs/quiz.js';
import * as rush from './tabs/rush.js';
import * as progress from './tabs/progress.js';
import * as challenge from './tabs/challenge.js';

const TABS = [lessons, quiz, rush, progress, challenge];
const $ = s => document.querySelector(s);
let current = null;

async function init() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  try { state.barangays = await api('/barangays'); store.set('ccmts_brgys', state.barangays); }
  catch { state.barangays = store.get('ccmts_brgys', []); }

  if (getToken()) {
    try { state.learner = await api('/learners/me'); store.set('ccmts_learner', state.learner); }
    catch (e) {
      if (e.status === 401) clearToken();            // token no longer valid
      else state.learner = store.get('ccmts_learner', null); // offline: use the saved profile
    }
  }
  state.learner ? startApp() : welcome();
}

function welcome() {
  $('#app').hidden = true;
  $('#m').innerHTML = `<form class="card welcome" id="reg">
    <h2>Welcome, learner!</h2>
    <p>Pick a nickname, your barangay and your grade. No password needed.</p>
    <label for="n">Nickname</label><input id="n" maxlength="20" required autocomplete="off">
    <label for="b">Barangay</label><select id="b">${state.barangays.map(b => `<option>${esc(b)}</option>`).join('')}</select>
    <label for="g">Grade</label><select id="g">${[1, 2, 3, 4, 5, 6].map(g => `<option value="${g}">Grade ${g}</option>`).join('')}</select>
    <p class="err" id="e"></p>
    <button class="btn" type="submit">Start learning</button></form>`;
  $('#reg').onsubmit = async ev => {
    ev.preventDefault();
    try {
      const r = await api('/learners', { method: 'POST', body: { nickname: $('#n').value, barangay: $('#b').value, grade: Number($('#g').value) } });
      setToken(r.token); state.learner = r.learner; store.set('ccmts_learner', r.learner); startApp();
    } catch (e) { $('#e').textContent = e.message; }
  };
}

function startApp() {
  $('#app').hidden = false;
  $('#grade').innerHTML = [1, 2, 3, 4, 5, 6].map(g => `<option value="${g}">Grade ${g}</option>`).join('');
  $('#brgy').innerHTML = state.barangays.map(b => `<option>${esc(b)}</option>`).join('');
  $('#grade').value = state.learner.grade;
  $('#brgy').value = state.learner.barangay;
  const low = store.get('ccmts_low', false);
  $('#low').checked = low; document.body.classList.toggle('low', low);

  $('#grade').onchange = e => updateProfile({ grade: Number(e.target.value) });
  $('#brgy').onchange = e => updateProfile({ barangay: e.target.value });
  $('#low').onchange = e => { store.set('ccmts_low', e.target.checked); document.body.classList.toggle('low', e.target.checked); };
  go(0);
}

async function updateProfile(change) {
  try {
    state.learner = await api('/learners/me', { method: 'PUT', body: change });
    store.set('ccmts_learner', state.learner);
    go(state.tab);
  } catch (e) { $('#m').innerHTML = errorCard(e); }
}

async function go(i) {
  if (current && current.leave) current.leave();
  state.tab = i; current = TABS[i];
  $('#tabs').innerHTML = TABS.map((t, k) => `<button role="tab" aria-selected="${k === i}" data-i="${k}">${t.title}</button>`).join('');
  $('#tabs').querySelectorAll('button').forEach(b => { b.onclick = () => go(Number(b.dataset.i)); });
  const el = $('#m'); el.innerHTML = '<div class="card"><p>Loading…</p></div>';
  try { await current.render(el, { state, go }); } catch (e) { el.innerHTML = errorCard(e); }
}

init();