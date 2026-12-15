# YearMaxx

A year, month, week and day planner with ticking tasks, habits with streaks, a goal engine
(monthly goals roll up into yearly goals), Finance HQ, and 32 themes. It is an installable
web app (PWA) and works offline.

**Status: Phases 1, 2 and 3 are built** (everything that works without a server). Everything is stored in the browser (`localStorage`, key
`yearmaxx:v1`). There is no account system, no server and no real payment yet.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer (check with `node -v`) and git. The app itself runs on Node 20.19 or newer, but the tests need 22.12.

```bash
# 1. Get the code
git clone https://github.com/aditya-ahlawat-2508/YearMaxx.git
cd YearMaxx

# 2. Install dependencies (one time)
npm install

# 3. Start the app
npm run dev
```

Then open **http://localhost:5173** in your browser. Stop the server with `Ctrl+C`.

Other commands:

```bash
npm test           # 40 unit tests: goal maths, habits, finance, voice, themes, business, invoices, reviews, XP, calendar, reminders
npm run build      # type-check and make the production build in dist/
npm run preview    # serve the production build at http://localhost:4173 (this one can be installed as an app and works offline)
```

If something goes wrong:

- **Port already in use:** Vite picks the next free port and prints it. Open the address it shows.
- **`npm install` fails:** update Node.js, delete the `node_modules` folder, and run `npm install` again.
- **You already cloned it earlier:** run `git pull` inside the folder, then `npm install` again to pick up new packages.
- **Your data:** it lives in your browser only, so a different browser or a cleared site shows an empty app. Use Themes and settings, then Export backup, to keep a copy.

## What is in Phase 1

- Year, month, week and day views; tasks with priorities, tick-off and roll-over
- Habits with daily and weekly streaks
- Goals: number, checklist, habit and finance goals; monthly goals feed yearly goals; rings and pace line
- Finance HQ: transactions, budgets (50/30/20 and zero-based), investments, debts, net worth, CSV import with remembered categories
- Quick add by typing or voice ("spent 450 on lunch", "remind me to send the invoice on friday")
- **Phase 2:** Business HQ (deal pipeline, revenue by source, content deadlines, monthly KPIs), journal with daily prompt, weekly and monthly review with a summary written from your numbers, daily reminders, PDF year report, shareable year-in-review image
- **Phase 3:** XP, levels and badges (worked out from your data), invoices with print-to-PDF, calendar file export (.ics)
- 32 themes (4 free), 3 font pairs, 2 densities, sample data for three setups, JSON backup and restore

## Decisions you may want to change

| Topic | What I did | Where |
| --- | --- | --- |
| Free plan | 3 monthly goals per month, 3 yearly goals, 4 themes, 100 transactions, 5 voice captures per month | `src/lib/plan.ts` |
| Lifetime plan | Unlimited, 100 voice captures per month, price ₹99 one time | `src/lib/plan.ts` |
| Payment | **Not connected.** The unlock button works in dev builds only. Production shows "checkout is not connected". | `src/components/Paywall.tsx` |
| Voice | Browser speech recognition, which may send audio to the browser vendor. Parsing is rule-based and offline, no AI model. | `src/lib/voice.ts` |
| Day view | No time blocks yet | |

## Before you sell it

1. Connect a payment provider and replace the dev-only unlock in `Paywall.tsx`.
2. Add accounts and sync: `db/schema.sql` is a Postgres schema with row-level security. The app does not use it yet; `src/lib/actions.ts` holds pure functions so a backend can replace `src/lib/store.ts`.
3. Confirm the ₹99 lifetime price against payment fees and ad cost per sale. Test a higher price too.
4. Reminders only appear while the app is open in a tab or window. Email and push when it is closed need accounts and a server.
5. Not built, because they need accounts and a server: partner or shared mode, and live two-way Google Calendar sync (the .ics file is a one-time export).
6. Business HQ revenue is tracked separately from Finance HQ on purpose; a won deal does not create an income entry.

## Layout

```
src/lib/      pure logic (goals, habits, finance, voice, themes) and the store
src/views/    one file per screen
src/components/  shared UI
db/schema.sql    future backend schema
```
