# NudgeRight

NudgeRight is an Android reminder app that learns **when** you actually act on a reminder. If you always ignore "drink water" at 9 am but do it at 6 pm, it moves the reminder to 6 pm by itself.

<img src="docs/screenshots/main.png" alt="NudgeRight showing which hours work best" width="320">

## How to use it

1. Add a reminder, such as "Drink water, 3 times a day, between 8 am and 9 pm".
2. When it arrives, tap **Done** or **Not now**. Be honest, because "Not now" teaches the app just as much.
3. After about 8 answers, you see which hours work best.

**Medicine:** choose "Always the same time". Those reminders never move, because medicine must follow your doctor's plan. Phones can delay or block reminders, so also use a pill box, an alarm clock or a person for important medicine.

## Private

Everything stays on the phone. There is no account and no server.

## Run it

You need Node.js 22 or newer.

```bash
npm install
npm run dev                # browser version, shows the plan without notifications
npm test
node scripts/simulate.js   # compare learning with fixed reminders
```

## Install on Android

Every push builds an APK with GitHub Actions. Open **Actions**, choose the latest successful run, download **NudgeRight-debug-apk**, unzip it, and open `app-debug.apk` on your phone.

If reminders come late, open the app's settings on your phone. Allow **Alarms & reminders** and turn off battery saving for NudgeRight. Open the app at least once a week, because it plans seven days ahead.

## How it learns

It uses **Thompson sampling**, a simple kind of reinforcement learning called a multi-armed bandit. See [docs/ALGORITHM.md](docs/ALGORITHM.md).

## Known limits

- Learning takes a few weeks if a reminder comes only once a day.
- It knows only the hour and whether it is a weekend. It does not know about meetings, travel or sleep.
- "Done" means you tapped Done. The app cannot check that you did it.

## Similar apps

[SMART Habits](https://apps.apple.com/app/id1564019771) for iPhone also adapts reminder times to your routine, and [Duolingo](https://blog.duolingo.com/hi-its-duo-the-ai-behind-the-meme/) has described using a bandit to choose its notifications. NudgeRight is a small, private, open version for Android that shows what it learned.
