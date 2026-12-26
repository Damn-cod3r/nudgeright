import { describe, expect, it } from 'vitest';
import { DAY, HOUR, beliefs, chance, drawBeta, pickHours, reward } from '../src/core/bandit.js';
import { hoursOf, insight, replan } from '../src/core/schedule.js';

const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const monday = new Date(2026, 0, 5, 0).getTime();
const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
const ev = (d, h, answer, wait = 0) => ({ id: d * 100 + h, habit: 'w', at: monday + d * DAY + h * HOUR, answer, answeredAt: monday + d * DAY + h * HOUR + wait });
const water = { id: 'w', name: 'Water', kind: 'learn', from: 8, to: 20, perDay: 3 };

describe('bandit', () => {
  it('scores answers', () => {
    expect(reward(ev(0, 9, 'done'), 0)).toBe(1); expect(reward(ev(0, 9, 'done', 3 * HOUR), 0)).toBe(0.5); expect(reward(ev(0, 9, 'later'), 0)).toBe(0);
    const e = ev(0, 9); expect(reward(e, e.at + HOUR)).toBe(null); expect(reward(e, e.at + 2 * HOUR)).toBe(0);
  });
  it('draws from the right distribution', () => {
    const r = rng(3), x = Array.from({ length: 20000 }, () => drawBeta({ good: 6, bad: 2 }, r)), m = x.reduce((a, b) => a + b) / x.length;
    expect(m).toBeCloseTo(0.75, 2); expect(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length).toBeCloseTo((6 * 2) / (64 * 9), 3);
  });
  it('learns, forgets slowly, and treats weekends separately', () => {
    const e = [0, 1, 2, 3, 4].flatMap((d) => [ev(d, 9, 'later'), ev(d, 18, 'done')]), now = monday + 5 * DAY;
    const b = beliefs(e, hours, monday + 7 * DAY, now);
    expect(chance(b[18])).toBeGreaterThan(0.55); expect(chance(b[9])).toBeLessThan(0.15); expect(chance(b[13])).toBe(0.25);
    expect(chance(beliefs(e, hours, monday + 5 * DAY, now)[18])).toBeLessThan(chance(b[18]));
    expect(chance(beliefs(e, hours, monday + 7 * DAY, now + 60 * DAY)[18])).toBeLessThan(chance(b[18]));
    const r = rng(9), picks = Array.from({ length: 300 }, () => pickHours(b, 1, r)[0]);
    expect(picks.filter((h) => h >= 17 && h <= 19).length).toBeGreaterThan(190); expect(picks.filter((h) => h === 9).length).toBeLessThan(10);
  });
  it('spreads several reminders and never repeats an hour', () => {
    const r = rng(4);
    for (let i = 0; i < 200; i++) { const p = pickHours(beliefs([], hours, 0, 0), 4, r); expect(p).toHaveLength(4); expect(new Set(p).size).toBe(4); }
    expect(pickHours(beliefs([], [8, 9], 0, 0), 5, r)).toEqual([8, 9]);
  });
});

describe('schedule', () => {
  it('plans a week inside the allowed hours', () => {
    const e = replan([water], [], monday + 7 * HOUR, rng(5)); expect(e).toHaveLength(21);
    e.forEach((x) => expect(hoursOf(water)).toContain(new Date(x.at).getHours()));
  });
  it('keeps the past, replaces the future, and counts what already came today', () => {
    const now = monday + 9.5 * HOUR, e = replan([water], [ev(0, 9, 'done'), ev(0, 15), ev(1, 9)], now, rng(6));
    expect(e.filter((x) => x.at <= now)).toHaveLength(1);
    expect(e.filter((x) => new Date(x.at).getDate() === 5).length).toBeLessThanOrEqual(3); expect(e.some((x) => x.id === 15)).toBe(false);
  });
  it('asks for less late in the day', () => expect(replan([water], [], monday + 18.5 * HOUR, rng(7)).filter((x) => new Date(x.at).getDate() === 5)).toHaveLength(1));
  it('never moves fixed times', () => {
    const e = replan([{ id: 'm', kind: 'fixed', times: ['08:00', '20:30'] }], [], monday + 10 * HOUR, rng(8));
    expect(e).toHaveLength(13); expect(new Set(e.map((x) => new Date(x.at).toTimeString().slice(0, 5)))).toEqual(new Set(['08:00', '20:30']));
  });
  it('waits for enough answers before showing a result', () => {
    expect(insight(water, [], monday)).toEqual({ ready: false, left: 8 });
    const e = [0, 1, 2, 3].flatMap((d) => [ev(d, 9, 'later'), ev(d, 18, 'done')]); expect(insight(water, e, monday + 4 * DAY).best[0].hour).toBe(18);
  });
});
