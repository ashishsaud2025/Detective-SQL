# sql.js

SQLite compiled to WebAssembly, vendored so the app keeps working with no build
step and no network access to a package registry.

- Source: https://github.com/sql-js/sql.js (`sql.js@1.17.0`, `dist/`)
- Files: `sql-wasm.js`, `sql-wasm.wasm`
- License: MIT (same as sql.js)

`package.json` marks this folder as CommonJS so Node can import the build
directly; the browser loads `sql-wasm.js` with a plain `<script>` tag.
Do not edit these files. To upgrade, replace them with a newer `dist/` copy.
