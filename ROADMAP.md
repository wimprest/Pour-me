# Pour Me — Roadmap & Status

_Last updated: 2026-07-18. This file exists so the project state survives long gaps —
update it whenever direction changes._

## What the app is

A self-hosted web app (React + Express + SQLite, single Node process) for cataloging
your bar and getting drink suggestions. The owner hosts it; friends get private
accounts created by the admin. The ~600-recipe catalog comes from TheCocktailDB via a
**one-time** import (recipes + images stored locally, auto-tagged into moods and
flavor profiles, never contacted again). Distribution direction: **website hosting** —
app stores were ruled out (fees), Electron/Capacitor are secondary/abandoned paths.

## Working today (verified)

- Admin/friend accounts: first-run admin setup, cookie sessions, bcrypt passwords,
  server-enforced per-user data isolation, admin panel in Settings
- Inventory with brands/quantities/notes; search + type filter
- Recipe browsing with search, base-ingredient, category, mood, and flavor filters
- Auto-tagging of recipes into 10 moods / 12 flavor profiles at import time
- "What can I make?" (inventory-matched recipes) + per-ingredient checklist on detail
- Random drink ("roll the dice") and random-mood shortcut on Home
- Favorites with personal notes; custom recipes with full create/edit/delete
- Single-process deployment: `npm run setup && npm run build:all && npm start`

## Open decisions

1. **Stack migration** — Prest Group standards point hosted-with-accounts apps at
   Next.js + Supabase Auth + Vercel (free tier, managed auth). Current stack is
   Express + SQLite because it was verifiable without external accounts. Migrating
   requires creating a Supabase project first. Undecided.
2. **Where to host** — needs a persistent-disk Node host (small VPS, Fly.io or
   Railway volume). Not serverless-compatible as-is.

## Before first real deployment

- [ ] Run the full TheCocktailDB import end-to-end on a real machine (never done —
      the dev sandbox couldn't reach thecocktaildb.com; the pipeline is tested only
      against synthetic data)
- [ ] Exercise `npm run export-bundle` / `import-bundle` with real imported data
      (scripts written, never run for real)
- [ ] Pick a host; set `JWT_SECRET`, HTTPS, and backups for `prisma/dev.db` +
      `public/images/`

## Wishlist

- [ ] **Party Mode** — pick which friends are over, see what's makeable from the
      combined inventories ("Bob's Chartreuse unlocks 14 more drinks")
- [ ] **Bartender's log + year-in-review** — "Made it!" button records what you
      actually mixed; enables a Wrapped-style yearly recap
- [ ] **Drink of the Day** — deterministic daily pick, same for the whole house
- [ ] **House ratings** — friends rate drinks; leaderboard of house favorites
- [ ] **Similar drinks** — "if you liked this…" via ingredient overlap with favorites
- [ ] **AI Bartender** — describe a vibe in words, Claude picks from the catalog
      constrained to inventory (single API call per request)
- [ ] **Batch calculator** — scale a recipe ×N for pitchers, oz↔ml toggle
- [ ] **Shopping list + running-low flags** — missing ingredients aggregate into a
      store list
- [ ] **Printable/QR party menu** — pick tonight's drinks, share a menu page
- [ ] **PWA support** (manifest + service worker) — installable home-screen app on
      phones with no app-store fees; the natural mobile story for this project
- [ ] **Backup/export from the UI** — download inventory/favorites/custom recipes;
      currently backups mean copying files off the server
- [ ] **Auto-tagger curation** — the mood/flavor classifier is keyword-based; a
      manual review pass or smarter classification would improve suggestion quality
- [ ] **"Next bottle" suggestions** — show which single ingredient purchase would
      unlock the most new recipes (idea, never scoped)
- [ ] **Electron desktop packaging** — known rough edges (DB inside read-only asar,
      assumes system Node); only worth fixing if a desktop app is wanted again

## Done log

- 2026-07-18 — Photo uploads for custom recipes (owner-only, validated, served
  locally); "Mocktails only" toggle on the Recipes page
- 2026-07-18 — Small UI gaps: base-ingredient filter, custom recipe editing,
  favorite notes UI, Home mood tile now jumps to a random mood
- 2026-07-18 — Auth + per-user isolation + single-process web deployment (19-step
  E2E verified)
- 2026-07-18 — Review pass: fixed build/runtime bugs (app had never been compiled or
  run), added mood/flavor auto-tagging
- 2025-11 — Initial build: inventory, recipes, favorites, custom recipes, moods/
  flavors, CocktailDB import with local images, bundle scripts, Electron/Capacitor
  scaffolding (later deprioritized)
