# SQL Detective

Learn SQL by solving mysteries. Plain HTML + ES modules, no build step.

## Run
ES modules need a web server (they don't load from `file://`):

    npm start        # or: python3 -m http.server
    npm test         # engine, hint/XP and mission checks (every stage must be solvable)

## Structure
    index.html            markup (Tailwind via CDN)
    css/styles.css        theme variables (light/dark) and buttons
    js/main.js            entry point, wires state to UI
    js/state.js           progress store + subscribe()
    js/config.js          ranks, XP, tier names
    js/engine/            SQLite (vendor/sql.js) plus the lesson rules and answer checks
    js/missions/          one file per mission + index.js registry
    js/skills/            skill tree + codex entries
    js/ui/                one module per panel (console, board, skill tree, ...)
    js/utils/             dom, storage, answer checking, table helpers
    tests/                engine, hint/XP and mission tests
    vendor/sql.js/        SQLite compiled to WebAssembly (checked in, no build step)

Cases unlock in order: finish one to open the next (see `js/missions/index.js`).

Editor shortcuts: Ctrl/⌘+Enter runs, ↑/↓ recall earlier queries, Tab indents (Esc then Tab leaves the box).

## SQL engine
Queries run on SQLite compiled to WebAssembly (`vendor/sql.js`, loaded by `index.html`). Each case gets its own in-memory database, built from the mission's `tables`, so there is nothing to install and nothing is written to disk.

SQLite does the language work: subqueries, expressions, joins, aggregates and the `NULL` rules. `js/engine/validate.js` adds the limits the lessons rely on (only `INNER`/`LEFT` joins, no `= NULL`, no ungrouped columns), and `js/engine/tokenize.js` records the keywords and quoted values a query used for the answer checks.

Text columns are created with `COLLATE NOCASE`, so `WHERE room = 'concert vault'` matches `Concert Vault`.

SQLite's file is fetched over HTTP, so open the app through `npm start` (or any web server) rather than double-clicking `index.html`.

## Dev / local testing
Cases unlock sequentially. To unlock all cases locally for testing, add `data-dev-unlock-all="1"` to the `<html>` tag in `index.html`:

    <html lang="en" data-dev-unlock-all="1">

**Before deploying, remove this attribute** (or set it to anything other than `"1"`) so players progress in order.

## Hints and XP
Every clue is worth 100 XP (`XP_PER_STAGE`). The **Hint** button reveals one hint at a time, and each level you unlock before solving the clue costs 20 XP (`HINT_COST`):

| Level | Hint | Cost | Clue worth |
|---|---|---|---|
| 1 | Nudge: which idea to use, no SQL | −20 XP | 80 XP |
| 2 | Structure: the query skeleton with blanks (`SELECT … FROM …`) | −20 XP | 60 XP |
| 3 | Full query: the answer | −20 XP | 40 XP |

- Hints you already unlocked can be shown again for free, including after a reload.
- Once a clue is solved, hints are free and don't change the XP you earned.
- Replaying a case clears its hint penalties.
- The Case Closed card shows the XP earned and how many hints were used.

## Add a mission
1. Copy `js/missions/vanished-violin.js`, change `id`, `caseNo`, tables, stages, `closing` (culprit and verdict for the Case Closed card) and board config.
   Each stage needs `hints: [nudge, structure]` plus `hint` (the full query); `npm test` checks all three.
2. Import and add it to the array in `js/missions/index.js`.
3. (Optional) add skills in `js/skills/skills.js` pointing at its stages via `unlock`.
4. Run `npm test`.

## Add SQL features
SQLite already speaks most of SQL, so a new feature usually means adding a stage that uses it. If the lesson needs a rule (like the join or `GROUP BY` limits) or a friendlier message for an error SQLite raises, extend `js/engine/validate.js` and `js/engine/sqlite.js`. Then run `npm test`.