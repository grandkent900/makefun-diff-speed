// v1: per-row Int32Array, -1 sentinel, no greedy (original version)
const KEEP = 0;
const DELETE = 1;
const INSERT = 2;
const FORMAT = 'makefun-diff/1';
const CONTEXT = 3;
function written(op, line) {
  return line.endsWith('\n') ? `${op}${line}` : `${op}${line}\n%\n`;
}
function tokenize(text, mapNl, mapBare, byId) {
  const parts = text.split('\n');
  const last = parts.length - 1;
  const count = last + (parts[last] !== '' ? 1 : 0);
  const ids = new Int32Array(count);
  for (let i = 0; i < last; i++) {
    const key = parts[i];
    let id = mapNl.get(key);
    if (id === undefined) { id = byId.length; mapNl.set(key, id); byId.push(`${key}\n`); }
    ids[i] = id;
  }
  if (parts[last] !== '') {
    const key = parts[last];
    let id = mapBare.get(key);
    if (id === undefined) { id = byId.length; mapBare.set(key, id); byId.push(key); }
    ids[last] = id;
  }
  return ids;
}
function diffOps(a, b, n, m) {
  if (n === 0 && m === 0) return [];
  const rows = [];
  let D = -1, kFinal = 0;
  let x = 0, y = 0;
  while (x < n && y < m && a[x] === b[y]) { x++; y++; }
  const row0 = new Int32Array(1); row0[0] = x + 1; rows.push(row0);
  if (x === n && y === m) { D = 0; kFinal = 0; }
  else {
    outer: for (let d = 1; d <= n + m; d++) {
      const rowPrev = rows[d - 1];
      const row = new Int32Array(d + 1);
      for (let j = 0; j <= d; j++) {
        const k = (j << 1) - d;
        const sDel = j > 0 ? rowPrev[j - 1] : 0;
        const sIns = j < d ? rowPrev[j] : 0;
        const canDel = sDel > 0 && sDel - 1 < n;
        const canIns = sIns > 0 && sIns - k - 2 < m;
        const candDel = canDel ? sDel : -2;
        const candIns = canIns ? sIns - 1 : -2;
        if (candDel === -2 && candIns === -2) continue;
        let xx = candDel >= candIns ? sDel : sIns - 1;
        let yy = xx - k;
        while (xx < n && yy < m && a[xx] === b[yy]) { xx++; yy++; }
        row[j] = xx + 1;
        if (xx === n && yy === m) { D = d; kFinal = k; rows.push(row); break outer; }
      }
      rows.push(row);
    }
  }
  if (D < 0) throw new Error('makefun-diff: the search ended without reaching both ends');
  const ops = [];
  x = n; y = m;
  for (let d = D; d >= 1; d--) {
    const k = x - y;
    const j = (k + d) >> 1;
    const rowPrev = rows[d - 1];
    const sDel = j > 0 ? rowPrev[j - 1] : 0;
    const sIns = j < d ? rowPrev[j] : 0;
    const delVal = sDel - 1;
    const insVal = sIns - 1;
    const canDel = sDel > 0 && delVal < n;
    const canIns = sIns > 0 && insVal - k - 1 < m;
    const candDel = canDel ? delVal + 1 : -2;
    const candIns = canIns ? insVal : -2;
    let postX, postY, prevX, prevY, isDel;
    if (candDel >= candIns) { isDel = true; postX = delVal + 1; postY = postX - k; prevX = delVal; prevY = delVal - (k - 1); }
    else { isDel = false; postX = insVal; postY = postX - k; prevX = insVal; prevY = insVal - (k + 1); }
    while (x > postX) { x--; y--; ops.push(KEEP); }
    if (isDel) { x--; ops.push(DELETE); } else { y--; ops.push(INSERT); }
    x = prevX; y = prevY;
  }
  while (x > 0) { x--; y--; ops.push(KEEP); }
  ops.reverse();
  return ops;
}
export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('makefun-diff: the input is { old, new }, two strings');
  }
  const mapNl = new Map();
  const mapBare = new Map();
  const byId = [];
  const a = tokenize(input.old, mapNl, mapBare, byId);
  const b = tokenize(input.new, mapNl, mapBare, byId);
  const n = a.length, m = b.length;
  let prefix = 0;
  while (prefix < n && prefix < m && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && a[n - 1 - suffix] === b[m - 1 - suffix]) suffix++;
  const midA = a.subarray(prefix, n - suffix);
  const midB = b.subarray(prefix, m - suffix);
  const ops = diffOps(midA, midB, midA.length, midB.length);
  const runs = [];
  if (prefix > 0) runs.push({ kind: KEEP, count: prefix });
  for (let i = 0; i < ops.length; i++) {
    const kind = ops[i];
    const last = runs[runs.length - 1];
    if (last !== undefined && last.kind === kind) last.count++;
    else runs.push({ kind, count: 1 });
  }
  if (suffix > 0) runs.push({ kind: KEEP, count: suffix });
  const changes = [];
  let o = 0, p = 0, deleted = 0, inserted = 0;
  for (const r of runs) {
    if (r.kind === KEEP) { o += r.count; p += r.count; continue; }
    let c = changes[changes.length - 1];
    if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) { c = { o, p, dels: 0, ins: 0 }; changes.push(c); }
    if (r.kind === DELETE) { c.dels += r.count; o += r.count; deleted += r.count; }
    else { c.ins += r.count; p += r.count; inserted += r.count; }
  }
  const hunks = [];
  for (const c of changes) {
    const h = hunks[hunks.length - 1];
    const prev = h !== undefined ? h[h.length - 1] : undefined;
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 2 * CONTEXT) h.push(c);
    else hunks.push([c]);
  }
  const out = [`${FORMAT} old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`];
  for (const h of hunks) {
    const first = h[0]; const last = h[h.length - 1];
    const oldStart = Math.max(0, first.o - CONTEXT);
    const newStart = first.p - (first.o - oldStart);
    const after = Math.min(CONTEXT, n - (last.o + last.dels));
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (const c of h) {
      for (; at < c.o; at++) out.push(written('=', byId[a[at]]));
      for (let i = 0; i < c.dels; i++) out.push(written('-', byId[a[c.o + i]]));
      for (let i = 0; i < c.ins; i++) out.push(written('+', byId[b[c.p + i]]));
      at = c.o + c.dels;
    }
    for (; at < oldEnd; at++) out.push(written('=', byId[a[at]]));
  }
  return out.join('');
}
