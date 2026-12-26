/** 300 simulated people, 1 reminder a day for 90 days. Run: node scripts/simulate.js */
import { DAY, HOUR, beliefs, pickHours } from '../src/core/bandit.js';
const rng = (n) => { let s = (Math.imul(n + 1, 0x9e3779b1) >>> 0) % 2147483646 + 1; const next = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 5; i++) next(); return next; };
const PEOPLE = 300, DAYS = 90, hours = Array.from({ length: 14 }, (_, i) => i + 8);

function person(rnd) { // two good moments in the day, different at weekends; low chance otherwise
  const make = () => { const a = hours[Math.floor(rnd() * 14)], b = hours[Math.floor(rnd() * 14)]; return (h) => 0.15 + 0.6 * Math.exp(-((h - a) ** 2) / 3) + 0.2 * Math.exp(-((h - b) ** 2) / 3); };
  const week = make(), end = make(); return (t) => { const d = new Date(t); return Math.min(0.95, ([0, 6].includes(d.getDay()) ? end : week)(d.getHours())); };
}
function run(rule, seed) {
  const p = person(rng(seed)), rnd = rng(seed + 7777), start = new Date(2026, 0, 5).getTime(), events = [], done = [];
  for (let d = 0; d < DAYS; d++) {
    const noon = start + d * DAY + 12 * HOUR;
    const h = rule === 'fixed' ? 9 : rule === 'random' ? hours[Math.floor(rnd() * 14)] : rule === 'best' ? hours.reduce((a, b) => (p(start + d * DAY + b * HOUR) > p(start + d * DAY + a * HOUR) ? b : a)) : pickHours(beliefs(events, hours, noon, start + d * DAY), 1, rnd)[0];
    const at = start + d * DAY + h * HOUR, ok = rnd() < p(at);
    events.push({ at, answer: ok ? 'done' : 'later', answeredAt: at }); done.push(ok);
  }
  const rate = (a, b) => done.slice(a, b).filter(Boolean).length / (b - a); return [rate(0, 30), rate(30, 60), rate(60, 90)];
}
console.log('rule'.padEnd(12), 'days 1-30', 'days 31-60', 'days 61-90');
for (const rule of ['fixed', 'random', 'learn', 'best']) {
  const offset = Number(process.argv[2] ?? 100000); // settings were tuned with offset 0, results are reported with 100000
  const all = Array.from({ length: PEOPLE }, (_, i) => run(rule, offset + i));
  console.log(rule.padEnd(12), [0, 1, 2].map((k) => `${(100 * all.reduce((a, r) => a + r[k], 0) / PEOPLE).toFixed(0)}%`.padEnd(10)).join(''));
}
