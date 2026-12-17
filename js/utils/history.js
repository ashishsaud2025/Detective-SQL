// Query history for the console: newest last, consecutive duplicates collapsed, capped.
// Pure logic (no DOM) so it can be tested in Node.
export function createHistory(items = [], limit = 50) {
  const list = items.filter(x => typeof x === 'string' && x.trim()).slice(-limit);
  let pos = list.length, draft = '';
  return {
    list: () => list.slice(),
    push(q) {
      q = (q || '').trim();
      if (q && list[list.length - 1] !== q) { list.push(q); if (list.length > limit) list.shift(); }
      pos = list.length; draft = '';
    },
    /** Older query, or null when there is none. `current` is kept as a draft when you leave the bottom. */
    prev(current) {
      if (!list.length || pos === 0) return null;
      if (pos === list.length) draft = current;
      return list[--pos];
    },
    /** Newer query (finally the draft you were typing), or null when already at the bottom. */
    next() {
      if (pos >= list.length) return null;
      pos++;
      return pos === list.length ? draft : list[pos];
    },
    reset() { pos = list.length; draft = ''; },
  };
}