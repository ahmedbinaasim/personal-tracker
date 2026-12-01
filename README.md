# Jo Hoga Dekha Jayega

*"Whatever happens, we'll see."*

A personal life tracker for one person: money, weight loss, the daily routine, long-term goals, reading and deep work, all in one installable app with a low-poly fox as its mascot. It is built for a phone, opened many times a day, and designed so that logging anything takes a tap or two.

<p align="center"><img src="public/icons/fox-512.png" width="160" alt="The fox app icon" /></p>

## What it does

### Home
One screen that answers "how is today going?": routine progress and what's next, any running fast or focus timer, account balances and money owed, water and steps against goals, the gym streak, the current goal's next step, and what's being read.

### Money
- A **spending** and a **savings** account, started from opening balances. More accounts can be added.
- Log **expenses, income and transfers** with categories. Ships with a sensible set; add, rename or hide your own.
- **Set balance** at any time: type what the bank says and the difference is recorded as an adjustment, so history still adds up.
- **Recurring expenses** post themselves on their day each month (a subscription on the 6th, rent on the 1st), exactly once, even with the app closed for weeks.
- **Loans** in both directions, with partial repayments and what is still owed.
- A **ledger** with filters and a **month view** of spending by category with a six-month trend.

### Body
- A daily log for **water, steps, gym, meals and weight**, editable for any date.
- Goals for water and steps, a 7-day chart of each, and a weight trend.
- A **weekly gym streak**: a week counts when you hit your gym-days target (4 by default).
- **Send to Accountability Partner** copies the day in a fixed format, ready to paste:
  ```
  2.5 L Water
  8,500 Steps
  Y Gym
  2 Meals
  1 Dec 2026
  ```
- **Intermittent fasting**: start now or backdated, pick a 16, 18 or 24 hour goal, and watch the ring fill around the fox. A notification fires when the goal is reached.

### Routine
The daily schedule from the whiteboard, from Fajr to sleep, with each prayer as its own tick. Shows the current block, a full-day streak and a week grid. Ticking Gym here ticks it in Body too.

### Goals
Editable plans made of sections, items and steps. Tick a step or a whole item, reorder, rename, add or delete anything. Ships with a sample plan, *Zero to Hero: AI Agent Security*.

### Reading
Books and podcasts with start and finish dates, grouped by year.

### Focus
A deep-work countdown around the fox: presets from 25 minutes to 3 hours or a custom length, pause and resume, and a chime and notification when it ends, even on another screen.

### The Fox
The mascot gets its own screen: a 3D fox that slowly revolves, spins when dragged and hops when tapped. It also opens the app, spinning on the launch screen while data loads, and its still portrait is the app icon.

### Everywhere
- **Dark and light themes**, or follow the phone.
- **Every save shows instantly**, retries on a bad connection, and rolls back with a "Try again" if it really fails. Deletes offer Undo.
- **Installable** on iPhone and Android, with a home-screen icon and full-screen launch.
- **Private**: one access token unlocks a device for six months.
- **Export everything** as one JSON file from Settings.

## How it's built

- **Next.js 16** (App Router) on **Vercel**, running in Mumbai next to the database.
- **MongoDB Atlas** for storage; every record is validated with **zod** schemas shared by the server and the browser.
- **three.js** for the fox, loaded only on screens that show it.
- A small client data layer: optimistic updates, three retries with backoff, rollback on failure, offline detection.
- A service worker that caches the app shell and static files, never API responses.
- Pure logic (balances, recurring posting, loans, streaks, routine progress, timers, goal progress) lives in plain modules with **vitest** unit tests beside them.

| Path | What's there |
|---|---|
| `app/(app)/*` | The screens |
| `app/lock` | The lock screen |
| `app/api/*` | Route handlers; each checks the session cookie itself |
| `lib/schemas.ts` | Every stored record |
| `lib/server/*` | MongoDB client, session cookie, API wrapper |
| `lib/client/*` | Data cache, retries, toasts, theme, notifications |
| `lib/*.ts` | Pure domain logic and its tests |
| `components/fox/*` | The 3D fox |

Product spec: [`docs/spec.md`](docs/spec.md). Vocabulary: [`GLOSSARY.md`](GLOSSARY.md).

## Running it

Copy [`.env.example`](.env.example) to `.env.local` and fill it in. Set the same variables in Vercel for Production and Preview.

| Variable | Value |
|---|---|
| `MONGODB_URI` | Atlas connection string |
| `MONGODB_DB` | `tracker` in production; another name keeps test data separate |
| `APP_TOKEN` | Long random secret, typed once per device on the lock screen |
| `SESSION_SECRET` | Long random secret that signs the login cookie (changing it signs every device out) |
| `NEXT_PUBLIC_OWNER_NAME` | Optional first name for a few lines of copy ("Sam is The Fox"); empty means "You" |

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

On machines where Windows Application Control blocks native binaries, run the dev server with `npm run dev -- --webpack`.
