# Jo Hoga Dekha Jayega: rebuild spec

Agreed with the owner on 1 Dec 2026. This replaces `SPEC.md`, `MONEY_SPEC.md` and the earlier v2 plan (archived under the tag `archive/2026-12-pre-rebuild`). Vocabulary is in [`GLOSSARY.md`](../GLOSSARY.md).

`AGENTS.md` applies: Next.js 16.3.8 has breaking changes (for example `middleware` is now `proxy.ts`). Read `node_modules/next/dist/docs/` before writing routes, layouts, metadata or route handlers.

## 1. What the app is

One person's app, online-only, backed by **MongoDB Atlas** and nothing else. **Cloudflare is removed completely** (the Worker code, the sync code and every Cloud backup screen). Modules:

| Module | Purpose |
|---|---|
| Home | One page with stats and progress from every module |
| Money | Two accounts (HBL, Meezan), expenses, income, transfers, balance overrides, categories, recurring items, loans |
| Body | Daily log (water, steps, gym, meals, weight), goals, gym streak, accountability message, fasting |
| Routine | The daily routine from the whiteboard, with prayer ticks |
| Goals | Editable goal lists with sections, items and steps |
| Reading | Books and podcasts with start and end dates |
| Focus | A countdown timer for deep work |
| Fox | The avatar on its own auto-revolving screen |

**Dropped** from earlier plans: the calorie tracker and 1,200 kcal card, three-reading Tuesday weigh-ins, prayer and gym reminders, the 32-week study plan and Study/Log screens, XP and levels, minimum-viable-day stars, money's sheet-era extras (unaccounted keywords, pinned payee totals, quiet days, reconcile, budgets), and any import of old data. The app starts fresh; old files stay in `private/` as an archive.

## 2. Platform

### 2.1 Data
- **MongoDB Atlas** (free M0 is enough), ideally `ap-south-1`. Official `mongodb` driver, one module-level client, Node runtime for every route handler.
- Env: `MONGODB_URI`, `APP_TOKEN`, `SESSION_SECRET`. Databases: `tracker` (production) and `tracker_dev` (local and Preview testing), selected by env (`MONGODB_DB`).
- Every document has `createdAt` and `updatedAt`. Money entries are soft-deleted (`deletedAt`, with Undo) so history never silently changes; other records may be hard-deleted after a confirm.
- Ids are generated on the client (UUID) for anything created by a tap, so a retried request upserts instead of duplicating. Day-based records use the day key as id.

### 2.2 Auth
- A **lock screen** at `/lock`: one token field and an Unlock button. The server compares against `APP_TOKEN` in constant time; 5 wrong attempts per 15 minutes per IP, then a wait message.
- Success sets an `httpOnly`, `Secure`, `SameSite=Strict` signed cookie for 180 days, refreshed on use. Settings has **Lock this device**.
- `proxy.ts` only redirects pages to `/lock` when the cookie is missing. **Every API route verifies the cookie itself.** A 401 sends the user to `/lock?next=<path>`.

### 2.3 Reliability (everywhere)
- Saves are **optimistic**: the UI updates at once and rolls back with a clear toast if the save finally fails.
- Requests **retry 3 times** with growing gaps (about 0.5 s, 1 s, 2 s) on network errors and 5xx; never on 4xx.
- Client-generated ids make every retried write idempotent.
- Offline: a banner shows, saving pauses, and the last loaded screen stays readable.
- Every route has a loading skeleton and an error state with a **Try again** button.
- The service worker caches the app shell and static assets only, never API responses.

### 2.4 Time
Day keys are Asia/Karachi with a **4 AM rollover** (existing `lib/time.ts`). This applies to every module.

### 2.5 Backup
Settings → **Export everything**: one JSON file of every collection (`tracker-export-YYYY-MM-DD.json`). No automatic backups in this rebuild.

## 3. Look and feel
- Keep the dark **Phthalo green** base, the serif display headings, and **gold meaning "achieved"** only.
- Add the fox's **baby-blue glow** (`#89CFF0`) as the app-wide accent, so the app and the fox read as one world.
- Polished, calm, one-handed on a phone: big tap targets, bottom-reachable actions, smooth transitions, respectful of reduced motion.

## 4. Navigation
- A bottom bar on every screen: **Home · Routine · Money · Body · More**.
- **More** opens Goals, Reading, Focus, Fox and Settings. Focus and Fox are also one tap from Home.
- Routes: `/home`, `/routine`, `/money` (with `/money/ledger`, `/money/month`, `/money/loans`, `/money/recurring`), `/body`, `/body/fast`, `/goals`, `/reading`, `/focus`, `/fox`, `/settings`, `/lock`.

## 5. Home
One scrolling page, each card opening its module:
1. **Today**: routine % done, the next block and its time, today's focus time.
2. **Live** (only while one runs): the running fast or focus timer with a small fox.
3. **Money**: HBL, Meezan, total, owed to you, and recurring items coming up this month.
4. **Body**: today's water and steps against goals, gym days this week and the gym streak, latest weight with its trend.
5. **Goals**: % done of the active goal and its next unticked step.
6. **Reading**: what is currently being read or listened to.

## 6. Money
- **Accounts**: HBL (spending) and Meezan (savings) ship by default; more can be added. On first open, the app asks for both opening balances and the date they are from.
- **Balance** = opening balance + every live entry since.
- **Entry types**: expense (out, with a category), income (in), transfer (from one account to another; saving is HBL → Meezan), adjustment (created by a balance override), and loan movements.
- **Balance override**: on an account, "Set balance" takes the real balance and a date, and records an adjustment for the difference.
- **Categories**: ship Housing, Transportation, Food, Utilities, Insurance, Healthcare, Savings, Debt, Personal, Entertainment, Misc. Add, rename and hide; never delete. **Savings is hidden by default** (saving is a transfer).
- **Recurring items**: name, amount, category, account, day of month. Each posts one expense **on its day** (a 31st falls on the last day of short months), when the app is next opened on or after that day. Each month's copy is a normal editable entry; deleting it does not make it come back. Home shows the ones still coming this month.
- **Loans**: one screen for money **owed to you** and money **you owe**: person, amount, date, account, note, partial repayments, open or settled. Lending and borrowing move money out of or into the account; repayments move it back.
- **Screens**: Add (expense, income, transfer) · Ledger (every entry, filters by account, category and month, tap to edit or delete with Undo) · Accounts (balances, set balance, add account) · Month (spend by category, income, net, 6-month trend) · Loans · Recurring. Currency is PKR.

## 7. Body
- **Daily log**, one per day key, editable for any date: water (litres, quick-add 250 ml and 500 ml), steps, gym yes/no, number of meals, optional single weight (kg).
- **Goals** in Settings: water (litres per day), steps per day, gym days per week (default 4).
- **Gym streak**: consecutive weeks (Monday–Sunday) with at least the target number of gym days. The running week never breaks it; it is judged once Sunday ends.
- **Accountability message**: "Send to Accountability Partner" for a chosen date (default today) copies this text and opens the share sheet where available:
  ```
  3.25 L Water
  10,432 Steps
  Y Gym
  2 Meals
  1 Dec 2026
  ```
- **Screen**: a Today card (water quick-adds, steps, gym toggle, meals stepper, weight), a date switcher, the Send button, gym streak and this week's count, a weight trend chart, and 7-day water and steps bars against goals.
- **Fasting** (`/body/fast`): Start / End Fast in a thumb-reach button, a live timer (days, hours, minutes, seconds), goals of none, 16, 18 or 24 hours (default 16), a "started 1/2/4 hours ago or custom" picker, a two-tap end (the first tap arms it for 4 seconds), the progress ring **around the revolving fox** turning gold at the goal, and a history list. One active fast at a time, stored on the server so it shows on every device. A notification when the goal is reached.

## 8. Routine
The everyday checklist, from the whiteboard:

| Time | Block | Prayer ticks |
|---|---|---|
| 5:00 | Fajr | Fajr |
| 9:00 | Wake | |
| 9:00–10:00 | Shower, breakfast | |
| 10:00–2:00 PM | Study | Zuhr |
| 2:00–4:30 PM | Work | Asr |
| 4:30–6:00 PM | Gym | |
| 6:00–10:30 PM | Work | Maghrib |
| 10:30–11:00 PM | Walk | |
| 11:05 PM–12:05 AM | Reading | Isha |
| 12:05–1:00 AM | Religion, finance | |
| 2:00 AM | Sleep | |

- Each block and each prayer is its own tick. The current block is highlighted by the clock.
- **Gym** shows every day. Ticking it sets gym = yes in that day's Body log (one source of truth), it is **left out of the day's %**, and it shows a "Gym 2/4 this week" chip.
- Each day shows % done. A **streak** counts consecutive full days. A **week grid** shows each day's ticks.

## 9. Goals
- Several goals; each has a title, an optional note, sections (with optional notes), items, and steps. Every level can be ticked, edited, reordered and deleted, and steps can be added anywhere.
- Progress = share of ticked steps (an item with no steps counts as one).
- Ships with **"Zero to Hero: AI Agent Security, Consume and Build in order"** exactly as the owner wrote it: header "Nov 21, 2026"; the five stages as sections with their intro sentence as the section note; items 1–18 as items with their bullets as steps; "Running through all of it" and "Rules that apply to every build" as two more sections; the resource note as the goal note. Nothing shortened or reworded. The seed text is `docs/seed/zero-to-hero.md`, verbatim.

## 10. Reading
Entries with title, type (book or podcast), author or host, start date, end date (empty while in progress) and optional notes. The list shows "Currently" first, then finished entries grouped by year with counts ("2027: 14 books, 9 podcasts").

## 11. Focus
- Pick a duration (presets 25 min, 50 min, 90 min, 2 h, 3 h, or custom) and an optional label; Start begins a live countdown in a ring **around the revolving fox**.
- Pause, resume and stop. At zero: a sound and a notification (while the app is open or in the background).
- Every finished or stopped session is saved with its focused time; Home shows today's total.
- The running timer is stored on the server, so it survives a reload and shows on other devices.

## 12. The Fox
- Port the owner's artifact (procedural low-poly fox, Three.js) to a React component on the `three` npm package, updating r128-era APIs.
- **`/fox`**: full screen, **revolves automatically** (slow continuous spin), keeps the card ("<owner> is The Fox", traits "Quiet mapper · Edge watcher · Slow to trust", the line beneath), and still supports drag-to-spin and tap-for-a-trait.
- Inside the fasting and focus rings: the same fox, smaller, auto-revolving, no card.
- Pauses rendering when hidden; honours reduced motion.

## 13. Settings
Lock this device · Export everything (JSON) · Body goals (water, steps, gym days per week) · default fast goal · money accounts and categories · install app · about and updates.

## 14. Delivery
- All work on the **`rebuild`** branch (from `main`); Vercel gives it a Preview URL. It merges to `main` **once**, when every module passes its checks. Production stays on the old app until then.
- Each build ticket is done when its acceptance checks pass, lint, type-check and vitest are green, and it has been **tested in the browser** at phone size.
- Unit tests (vitest) cover the pure logic: balances and overrides, recurring posting, loans, gym weeks and streak, routine %, the accountability text, goal progress, focus and fasting time maths.
- At the end, the owner deletes the Cloudflare Worker and its KV namespace from the Cloudflare dashboard.
