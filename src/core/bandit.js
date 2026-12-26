/**
 * Learns the hours when you act on a reminder, using Thompson sampling.
 *
 * For every hour we keep a Beta(good, bad) belief about "will this reminder
 * work?". To pick an hour we draw one random number from each belief and take
 * the highest. Uncertain hours sometimes draw high, so they still get tried.
 */
export const HOUR = 36e5, DAY = 864e5;
const HALF_LIFE = 21;      // days until an old answer counts half
const OTHER_DAYS = 0.35;   // weekend answers count this much on weekdays, and the reverse
const NEAR = { 0: 1, 1: 0.6, 2: 0.25 }; // an answer also says a little about nearby hours
export const ANSWER_TIME = 90 * 6e4; // no answer after 90 minutes = missed

const weekend = (t) => [0, 6].includes(new Date(t).getDay());

/** 1 = done soon, 0.5 = done late, 0 = not now or missed, null = still waiting */
export function reward(e, now) {
  if (e.answer === 'done') return (e.answeredAt ?? e.at) - e.at <= HOUR ? 1 : 0.5;
  if (e.answer === 'later') return 0;
  return now - e.at > ANSWER_TIME ? 0 : null;
}

/** We start slightly doubtful (1 good, 3 bad), so good hours stand out sooner. */
/** -> {hour: {good, bad}} for one habit on the day of `when` */
export function beliefs(events, hours, when, now) {
  const b = Object.fromEntries(hours.map((h) => [h, { good: 1, bad: 3 }]));
  for (const e of events) {
    const r = reward(e, now);
    if (r === null) continue;
    const age = 0.5 ** (Math.max(0, now - e.at) / DAY / HALF_LIFE), kind = weekend(e.at) === weekend(when) ? 1 : OTHER_DAYS;
    const hour = new Date(e.at).getHours();
    for (const h of hours) {
      const w = (NEAR[Math.abs(h - hour)] ?? 0) * age * kind;
      b[h].good += w * r; b[h].bad += w * (1 - r);
    }
  }
  return b;
}
export const chance = ({ good, bad }) => good / (good + bad);

function normal(rnd) { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); }
/** Marsaglia and Tsang's method, for shape >= 1 (our beliefs start at 1). */
function gamma(shape, rnd) {
  const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    const x = normal(rnd), v = (1 + c * x) ** 3;
    if (v > 0 && Math.log(1 - rnd()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}
export const drawBeta = ({ good, bad }, rnd) => { const g = gamma(good, rnd); return g / (g + gamma(bad, rnd)); };

/** Pick `count` hours, spread out so reminders do not arrive together. */
export function pickHours(belief, count, rnd = Math.random, taken = []) {
  const draws = Object.entries(belief).map(([h, b]) => [Number(h), drawBeta(b, rnd)]).sort((a, b) => b[1] - a[1]);
  const total = draws.length + taken.length, gap = Math.max(1, Math.floor(total / (count + taken.length) / 2));
  const picked = [];
  for (const g of [gap, 1]) for (const [h] of draws) {
    if (picked.length >= count) break;
    if ([...picked, ...taken].every((p) => Math.abs(p - h) >= g)) picked.push(h);
  }
  return picked.sort((a, b) => a - b);
}
