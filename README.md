# SQL Detective

Learn SQL by solving mysteries. Plain HTML + ES modules, no build step.

## Run
ES modules need a web server (they don't load from `file://`):

    npm start        # or: python3 -m http.server
    npm test         # checks every mission is solvable

## Structure
    index.html            markup (Tailwind via CDN)
    css/styles.css        theme variables (light/dark) and buttons
    js/main.js            entry point, wires state to UI
    js/state.js           progress store + subscribe()
    js/config.js          ranks, XP, tier names
    js/engine/            SQL engine (SELECT, WHERE, JOIN, GROUP BY, HAVING, aggregates)
    js/missions/          one file per mission + index.js registry
    js/skills/            skill tree + codex entries
    js/ui/                one module per panel (console, board, skill tree, ...)
    js/utils/             dom, storage, answer checking, table helpers
    tests/                mission validation

Cases unlock in order: finish one to open the next (see `js/missions/index.js`).

## Add a mission
1. Copy `js/missions/vanished-violin.js`, change `id`, `caseNo`, tables, stages and board config.
2. Import and add it to the array in `js/missions/index.js`.
3. (Optional) add skills in `js/skills/skills.js` pointing at its stages via `unlock`.
4. Run `npm test`.

## Add SQL features
Extend `runQuery()` in `js/engine/sql-engine.js`, then add a stage that needs it.