// Generic evidence board: everything it shows comes from mission.board (see missions/*.js).
import { $, el } from '../utils/dom.js';
import { state, mission, isSolved } from '../state.js';
import { toObjects } from '../utils/table.js';
import { previewQuery } from './console.js';

let selId = null, selMission = null, verifyQuery = '';
const SVG = 'http://www.w3.org/2000/svg';

function data() {
  const m = mission(), B = m.board;
  const sus = toObjects(m.tables[B.suspects.table]), logs = toObjects(m.tables[B.logs.table]);
  const hot = c => isSolved(m.id, c.after);
  const contra = id => B.contradictions.find(c => c.logId === id && hot(c));
  return { B, sus, logs, contra };
}

function node(id, title, sub, hot) {
  const b = el('button', '', 'text-left p-2 rounded border bg-s2 ' + (hot ? 'border-acc' : 'border-line'));
  b.dataset.nid = id;
  b.append(el('div', title, 'font-semibold text-sm'), el('div', sub, 'text-xs text-mute'));
  b.onclick = () => { selId = id; renderBoard(); };
  return b;
}

export function renderBoard() {
  const { B, sus, logs, contra } = data();
  if (selMission !== state.missionId) { selMission = state.missionId; selId = B.defaultNode; }
  const S = $('bSus'), G = $('bLogs'), H = $('bHub');
  [S, G, H].forEach(n => (n.textContent = ''));

  const guilty = new Set(logs.filter(l => contra(l.id)).map(l => l[B.logs.who]));
  sus.forEach(r => S.append(node('s' + r.id, B.suspects.label ? B.suspects.label(r) : r[B.suspects.key], B.suspects.sub(r), guilty.has(r[B.suspects.key]))));
  logs.forEach(r => G.append(node('l' + r.id, B.logs.title(r), B.logs.sub(r), !!contra(r.id))));

  const hub = el('button', '', 'w-full max-w-xs p-4 rounded-xl bg-s3 border border-acc text-center flex flex-col items-center gap-1');
  hub.dataset.nid = 'v';
  hub.append(el('span', 'hub', 'material-symbols-outlined text-3xl text-pri'), el('span', 'Crime Scene', 'text-xs font-semibold uppercase tracking-wider text-pri'),
    el('span', B.hub.label, 'font-headline text-lg'), el('span', B.hub.sub, 'font-mono text-xs text-mute'));
  hub.onclick = () => { selId = 'v'; renderBoard(); };
  H.append(hub);

  document.querySelectorAll('[data-nid]').forEach(n => { n.style.boxShadow = n.dataset.nid === selId ? '0 0 0 2px var(--acc)' : ''; });
  inspect();
  drawBoard();
}

function edges() {
  const { B, sus, logs, contra } = data(), out = [];
  logs.forEach(l => {
    const s = sus.find(x => x[B.suspects.key] === l[B.logs.who]), c = !!contra(l.id);
    if (s) out.push({ a: 's' + s.id, b: 'l' + l.id, kind: c ? 'c' : 'n' });
    if (B.hub.linked(l)) out.push({ a: 'l' + l.id, b: 'v', kind: c ? 'c' : 't' });
  });
  return out;
}

export function drawBoard() {
  const svg = $('bSvg');
  svg.textContent = '';
  if (!svg.clientWidth) return; // hidden on small screens
  const box = $('bd').getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  edges().forEach(e => {
    const A = document.querySelector(`[data-nid="${e.a}"]`), B = document.querySelector(`[data-nid="${e.b}"]`);
    if (!A || !B) return;
    const a = A.getBoundingClientRect(), b = B.getBoundingClientRect();
    const x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top, x2 = b.left - box.left, y2 = b.top + b.height / 2 - box.top, d = (x2 - x1) / 2;
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', `M${x1} ${y1} C${x1 + d} ${y1},${x2 - d} ${y2},${x2} ${y2}`);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke-width', e.a === selId || e.b === selId ? 3.5 : 1.8);
    if (e.kind === 'c') p.setAttribute('stroke-dasharray', '6 4');
    p.style.stroke = e.kind === 'c' ? 'var(--acc)' : e.kind === 't' ? 'var(--tert)' : 'var(--line)';
    svg.append(p);
  });
}

function inspect() {
  const { B, sus, logs, contra } = data();
  let title, detail;
  const q = v => (typeof v === 'number' ? v : `'${v}'`);
  const who = r => `SELECT * FROM ${B.logs.table} WHERE ${B.logs.who} = ${q(r)}`;
  if (selId === 'v') { title = 'Crime scene: ' + B.hub.label; detail = B.hub.detail; verifyQuery = B.hub.query; }
  else if (selId[0] === 's') { const r = sus.find(x => 's' + x.id === selId); title = B.suspects.title(r); detail = B.suspects.detail(r); verifyQuery = who(r[B.suspects.key]); }
  else { const r = logs.find(x => 'l' + x.id === selId), c = contra(r.id); title = 'Keycard ' + B.logs.title(r); detail = B.logs.detail(r) + (c ? ' ' + c.note : ''); verifyQuery = who(r[B.logs.who]); }
  $('bTitle').textContent = title;
  $('bDetail').textContent = detail;
}

export function initBoard() {
  $('bVerify').onclick = () => previewQuery(verifyQuery, { scroll: true });
  window.addEventListener('resize', drawBoard);
  window.addEventListener('load', drawBoard);
}