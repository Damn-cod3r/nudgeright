# How NudgeRight learns

## 1. Scoring an answer

| What happened | Score |
|---|---|
| Done within 1 hour | 1 |
| Done later | 0.5 |
| Not now | 0 |
| No answer for 90 minutes | 0 |

## 2. A belief for every hour

Each hour has two numbers, `good` and `bad`. They start at 1 and 3, so a new hour has an expected success of 25%. Each answer adds to them:

- The same hour gets the full weight, 1 hour away gets 0.6, and 2 hours away gets 0.25.
- Weekend answers count 0.35 for weekdays, and the reverse.
- Weight halves every 21 days, so the app follows changes in your life.

## 3. Choosing an hour: Thompson sampling

For each hour, draw a random number from the Beta(good, bad) distribution. Use the hours with the highest draws.

**Example:** 6 pm has good = 9 and bad = 4, and 2 pm has never been tried. 6 pm usually wins. But 2 pm sometimes draws high, so it still gets a chance. This balances using what works with trying something new.

Several reminders on the same day are kept apart. The week is planned again whenever you answer or open the app.

## 4. Simulation

300 simulated people get one reminder a day for 90 days. Each has two good moments in the day, different on weekends. The table shows how often a reminder worked.

| Rule | Days 1–30 | Days 31–60 | Days 61–90 |
|---|---|---|---|
| Always 9 am | 33% | 32% | 33% |
| Random hour | 31% | 31% | 31% |
| **NudgeRight** | 39% | 47% | 48% |
| Perfect | 79% | 79% | 79% |

"Perfect" already knows the best hour, so it is the upper limit.

**How to read this:** learning clearly beats a fixed time after the first weeks, but it is far from perfect with only one answer a day. The settings were tuned on different simulated people from the ones in this table. The people are invented, so real results can be different.
