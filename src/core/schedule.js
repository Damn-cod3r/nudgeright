import { DAY, beliefs, chance, pickHours } from './bandit.js';

export const DAYS_AHEAD = 7;
const MAX = 200; // Android allows 500 alarms per app; stay well below

export const hoursOf = (h) => { const out = []; for (let x = h.from; x < h.to; x++) out.push(x); return out; };
const at = (day, hour, minute = 0) => { const d = new Date(day); d.setHours(hour, minute, 0, 0); return d.getTime(); };
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

/**
 * Plan the coming week. Past events are kept (they are what we learn from),
 * future ones are thrown away and chosen again with the newest beliefs.
 * habit = {id, name, kind: 'learn' | 'fixed', from, to, perDay, times: ['08:00']}
 */
export function replan(habits, events, now = Date.now(), rnd = Math.random, id = () => Math.floor(Math.random() * 2e9)) {
  const past = events.filter((e) => e.at <= now && now - e.at < 120 * DAY);
  const future = [];
  for (let d = 0; d < DAYS_AHEAD; d++) {
    const day = new Date(now); day.setDate(day.getDate() + d);
    for (const h of habits) {
      if (h.kind === 'fixed') {
        for (const t of h.times) { const [hh, mm] = t.split(':').map(Number), time = at(day, hh, mm); if (time > now) future.push({ id: id(), habit: h.id, at: time }); }
        continue;
      }
      const mine = past.filter((e) => e.habit === h.id), today = mine.filter((e) => sameDay(e.at, day));
      const hours = hoursOf(h).filter((x) => at(day, x) > now);
      // Late in the day, ask for fewer instead of squeezing everything in.
      const share = Math.ceil((h.perDay * hours.length) / Math.max(1, hoursOf(h).length));
      const need = Math.min(h.perDay - today.length, share, hours.length);
      if (need <= 0) continue;
      const taken = today.map((e) => new Date(e.at).getHours());
      for (const x of pickHours(beliefs(mine, hours, at(day, 12), now), need, rnd, taken)) future.push({ id: id(), habit: h.id, at: at(day, x) });
    }
  }
  return [...past, ...future.sort((a, b) => a.at - b.at).slice(0, MAX)];
}

/** Best hours so far, only once there is enough evidence to say something. */
export function insight(habit, events, now = Date.now()) {
  const mine = events.filter((e) => e.habit === habit.id && e.at <= now);
  const answered = mine.filter((e) => e.answer).length;
  if (answered < 8) return { ready: false, left: 8 - answered };
  const b = beliefs(mine, hoursOf(habit), now, now);
  return { ready: true, best: Object.entries(b).map(([h, x]) => ({ hour: Number(h), chance: chance(x) })).sort((a, c) => c.chance - a.chance).slice(0, 2), all: Object.fromEntries(Object.entries(b).map(([h, x]) => [h, chance(x)])) };
}
