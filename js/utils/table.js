/** Turn {cols, rows:[[...]]} into [{col: value}, ...] */
export const toObjects = t => t.rows.map(r => Object.fromEntries(t.cols.map((c, i) => [c, r[i]])));

/** Render a {cols, rows} table as a DOM <table> (used by the prologue and Field Guide). */
export function tableElement(t, { caption, className = '' } = {}) {
  const table = document.createElement('table');
  table.className = 'w-full text-left text-sm font-mono ' + className;
  const head = document.createElement('tr');
  head.className = 'bg-s3';
  t.cols.forEach(c => {
    const th = document.createElement('th');
    th.textContent = c;
    head.append(th);
  });
  const thead = document.createElement('thead');
  thead.append(head);
  const tbody = document.createElement('tbody');
  t.rows.forEach(row => {
    const tr = document.createElement('tr');
    tr.className = 'border-t border-line';
    row.forEach(v => {
      const td = document.createElement('td');
      td.textContent = v === null || v === undefined ? 'NULL' : String(v);
      tr.append(td);
    });
    tbody.append(tr);
  });
  table.append(thead, tbody);
  if (caption) {
    const cap = document.createElement('caption');
    cap.textContent = caption;
    cap.className = 'text-left text-xs text-mute font-body pb-1';
    table.prepend(cap);
  }
  return table;
}
