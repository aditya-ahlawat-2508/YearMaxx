# YearMaxx

A year, month, week and day planner with ticking tasks, habits with streaks, a goal engine
(monthly goals roll up into yearly goals), Finance HQ, and 32 themes. It is an installable
web app (PWA) and works offline.

**Status: Phase 1 is built.** Everything is stored in the browser (`localStorage`, key
`yearmaxx:v1`). There is no account system, no server and no real payment yet.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 31 unit tests: goal maths, habits, finance, voice parsing, themes
npm run build      # production build with service worker and manifest
```

## What is in Phase 1

- Year, month, week and day views; tasks with priorities, tick-off and roll-over
- Habits with daily and weekly streaks
- Goals: number, checklist, habit and finance goals; monthly goals feed yearly goals; rings and pace line
- Finance HQ: transactions, budgets (50/30/20 and zero-based), investments, debts, net worth, CSV import with remembered categories
- Quick add by typing or voice ("spent 450 on lunch", "remind me to send the invoice on friday")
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
4. Phase 2 (Business HQ, journal, reviews, reminders, PDF export) is not built.

## Layout

```
src/lib/      pure logic (goals, habits, finance, voice, themes) and the store
src/views/    one file per screen
src/components/  shared UI
db/schema.sql    future backend schema
```
