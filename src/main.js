import '@fontsource/lexend/400.css';
import '@fontsource/lexend/500.css';
import '@fontsource/lexend/700.css';
import './style.css';
import { ANSWER_TIME } from './core/bandit.js';
import { insight, replan } from './core/schedule.js';
import * as notify from './notify.js';

const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clock = (h) => new Date(2026, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' });
const when = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const KEY = 'nudgeright-v1';
let state = { habits: [], events: [] }, form = null, problem = '';
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* first start */ }

function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { problem = 'Could not save. The phone storage may be full.'; } }
function plan() {
  state.events = replan(state.habits, state.events.filter((e) => state.habits.some((h) => h.id === e.habit)));
  save();
  notify.sync(state.events, state.habits).catch((e) => { console.error(e); problem = 'Reminders could not be set. Check the notification settings of your phone.'; draw(); });
}
function answer(id, value) {
  const e = state.events.find((x) => x.id === id);
  if (e && !e.answer) { e.answer = value; e.answeredAt = Date.now(); plan(); }
  draw();
}

function habitCard(h) {
  const now = Date.now(), next = state.events.find((e) => e.habit === h.id && e.at > now);
  let learn = '';
  if (h.kind === 'fixed') learn = `<p class="soft">Always at ${h.times.map((t) => when(new Date(`2026-01-01T${t}`))).join(', ')}. This never moves.</p>`;
  else {
    const r = insight(h, state.events);
    learn = r.ready ? `<p>Works best near <b>${r.best.map((b) => clock(b.hour)).join(' and ')}</b>.</p><div class="chart" role="img" aria-label="How well each hour works">${Object.entries(r.all).map(([x, c]) => `<i class="${r.best.some((b) => b.hour === Number(x)) ? 'best' : ''}" style="height:${c * 100}%"></i>`).join('')}</div><div class="ends"><span>${clock(h.from)}</span><span>${clock(h.to)}</span></div>`
      : `<p class="soft">Still learning. ${r.left} more ${r.left === 1 ? 'answer' : 'answers'} until the first result.</p>`;
  }
  return `<div class="card"><div class="row between"><h3 class="grow">${esc(h.name)}</h3><button class="link" data-edit="${esc(h.id)}">Edit</button></div>${learn}<p class="soft small">${next ? `Next: ${new Date(next.at).toLocaleDateString([], { weekday: 'long' })}, ${when(next.at)}` : 'No reminder planned.'}</p></div>`;
}

function formView() {
  const h = form, hour = (id, v, a, b) => `<select id="${id}" name="${id}">${Array.from({ length: b - a + 1 }, (_, i) => a + i).map((x) => `<option value="${x}" ${x === v ? 'selected' : ''}>${x === 24 ? 'Midnight' : clock(x)}</option>`).join('')}</select>`;
  return `<h2>${h.id ? 'Edit reminder' : 'New reminder'}</h2><form id="f"><label for="name">What should I remind you about?</label><input id="name" name="name" required maxlength="50" value="${esc(h.name)}" placeholder="Drink water">
    <label for="kind">Time</label><select id="kind" name="kind"><option value="learn" ${h.kind === 'learn' ? 'selected' : ''}>Learn the best time for me</option><option value="fixed" ${h.kind === 'fixed' ? 'selected' : ''}>Always the same time (medicine)</option></select>
    ${h.kind === 'learn' ? `<label for="perDay">Times a day</label><select id="perDay" name="perDay">${[1, 2, 3, 4, 5, 6, 8].map((n) => `<option ${n === h.perDay ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <div class="grid"><div><label for="from">Not before</label>${hour('from', h.from, 5, 22)}</div><div><label for="to">Not after</label>${hour('to', h.to, 6, 24)}</div></div>`
    : `<label for="times">Times, separated by commas</label><input id="times" name="times" required value="${esc(h.times.join(', '))}" placeholder="08:00, 20:00"><p class="soft small">Phones can delay or block reminders. For important medicine, also use a pill box, an alarm clock or a person.</p>`}
    <p id="err" class="error" role="alert"></p><div class="row"><button class="main">Save</button><button type="button" id="cancel">Cancel</button>${h.id ? '<button type="button" id="remove" class="link">Delete reminder</button>' : ''}</div></form>`;
}

function draw() {
  if (form) { app.innerHTML = formView(); return; }
  const now = Date.now(), due = state.events.filter((e) => e.at <= now && !e.answer && now - e.at < ANSWER_TIME);
  const today = state.events.filter((e) => e.at > now && new Date(e.at).toDateString() === new Date().toDateString());
  const name = (e) => esc(state.habits.find((h) => h.id === e.habit)?.name);
  app.innerHTML = `${problem ? `<p class="error" role="alert">${esc(problem)}</p>` : ''}
    ${due.map((e) => `<div class="card due"><h3>${name(e)}</h3><p class="soft">Reminder from ${when(e.at)}</p><div class="row"><button class="main" data-answer="done" data-id="${e.id}">Done</button><button data-answer="later" data-id="${e.id}">Not now</button></div></div>`).join('')}
    ${state.habits.length ? `${today.length ? `<h2>Later today</h2><div class="card">${today.slice(0, 8).map((e) => `<div class="row between"><span class="grow">${name(e)}</span><span class="num soft">${when(e.at)}</span></div>`).join('')}</div>` : ''}<h2>Your reminders</h2>${state.habits.map(habitCard).join('')}`
    : '<div class="card"><h3>Start with one small thing</h3><p class="soft">For example, drinking water three times a day. Answer each reminder honestly. "Not now" is just as useful as "Done".</p></div>'}
    <p><button class="main" id="add">Add reminder</button></p>${notify.onPhone ? '' : '<p class="soft small">You are using the browser version. It shows the plan, but only the Android app can send notifications.</p>'}`;
}

function read() {
  const f = new FormData(document.getElementById('f'));
  for (const [k, v] of f) form[k] = k === 'times' ? v.split(',').map((t) => t.trim()).filter(Boolean) : ['perDay', 'from', 'to'].includes(k) ? Number(v) : v.trim();
}
app.addEventListener('change', (e) => { if (e.target.id === 'kind') { read(); draw(); document.getElementById('kind').focus(); } });
app.addEventListener('submit', async (e) => {
  e.preventDefault(); read();
  const err = (m) => { document.getElementById('err').textContent = m; };
  if (!form.name) return err('Give the reminder a name.');
  if (form.kind === 'fixed') {
    form.times = form.times.map((t) => t.padStart(5, '0'));
    if (!form.times.length || form.times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return err('Write times like 08:00, 20:30.');
  } else if (form.to - form.from < form.perDay) return err('Allow more hours, or choose fewer reminders a day.');
  if (form.id) state.habits[state.habits.findIndex((h) => h.id === form.id)] = form; else state.habits.push({ ...form, id: `h${Date.now()}` });
  form = null; problem = (await notify.allowed(true)) ? '' : 'Notifications are turned off, so no reminders can arrive. Turn them on in your phone settings.';
  plan(); draw();
});
app.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.answer) answer(Number(b.dataset.id), b.dataset.answer);
  if (b.id === 'add') { form = { name: '', kind: 'learn', perDay: 3, from: 8, to: 21, times: [] }; draw(); }
  if (b.dataset.edit) { form = structuredClone(state.habits.find((h) => h.id === b.dataset.edit)); draw(); }
  if (b.id === 'cancel') { form = null; draw(); }
  if (b.id === 'remove') {
    if (b.dataset.sure) { state.habits = state.habits.filter((h) => h.id !== form.id); form = null; plan(); draw(); }
    else { b.dataset.sure = 1; b.textContent = 'Tap again to delete it and what it learned'; b.classList.add('error'); }
  }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !form) { plan(); draw(); } });
setInterval(() => { if (!form && !document.hidden) draw(); }, 60000);

draw();
notify.start(answer).then(() => { plan(); draw(); }).catch((e) => { console.error(e); problem = 'Reminders could not be started.'; draw(); });
