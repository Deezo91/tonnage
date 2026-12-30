/* Finds and reads the text in a photo, entirely on this device. Runs in a worker so the app stays smooth.
   In: {id, w, h, px: RGBA bytes}. Out: {id, step} while working, then {id, lines, score, ...}.
   Models: PaddleOCR PP-OCRv6 small (Apache 2.0), cut down to English letters and stored at half precision. */
import * as ort from './ort.mjs';
import '../js/label.js';
const CH = [...Array(94)].map((_, i) => String.fromCharCode(33 + i)), KEY = /nutri|facts|calor|carb|protein|sodium|cholest|fiber|sugar|satur|serving|total|trans/gi;
let find, read;
export async function init(get) {
  if (read) return;
  ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
  const [wasm, a, b] = await Promise.all(['ort.wasm', 'find.onnx', 'read.onnx'].map(get));
  ort.env.wasm.wasmBinary = wasm; const o = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  find = await ort.InferenceSession.create(new Uint8Array(a), o); read = await ort.InferenceSession.create(new Uint8Array(b), o);
}
/* quarter turns of the whole photo */
export function turn(im, q) {
  if (!q) return im; const s = new Uint32Array(im.px.buffer, im.px.byteOffset, im.w * im.h), W = q % 2 ? im.h : im.w, H = q % 2 ? im.w : im.h, d = new Uint32Array(W * H);
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const X = q === 1 ? im.h - 1 - y : q === 2 ? im.w - 1 - x : y, Y = q === 1 ? x : q === 2 ? im.h - 1 - y : im.w - 1 - x; d[Y * W + X] = s[y * im.w + x]; }
  return { w: W, h: H, px: new Uint8ClampedArray(d.buffer) };
}
/* sample a (possibly tilted) rectangle: origin o, unit vectors along (ux,uy) and down (-uy,ux); averages when shrinking */
function sample(im, ox, oy, ux, uy, sw, sh, W, H, mean, std, cv) {
  const out = new Float32Array(3 * W * H), n = W * H, kx = sw / W, ky = sh / H, sx = Math.min(4, Math.max(1, Math.round(kx))), sy = Math.min(4, Math.max(1, Math.round(ky))), { w, h, px } = im;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
      const a = (x + (i + .5) / sx) * kx, c = (y + (j + .5) / sy) * ky + (cv ? curve(cv, a / sw) : 0); let X = ox + a * ux - c * uy - .5, Y = oy + a * uy + c * ux - .5;
      X = X < 0 ? 0 : X > w - 1.001 ? w - 1.001 : X; Y = Y < 0 ? 0 : Y > h - 1.001 ? h - 1.001 : Y;
      const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, p = (y0 * w + x0) * 4, q = p + w * 4, A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, D = fx * fy;
      r += px[p] * A + px[p + 4] * B + px[q] * C + px[q + 4] * D; g += px[p + 1] * A + px[p + 5] * B + px[q + 1] * C + px[q + 5] * D; b += px[p + 2] * A + px[p + 6] * B + px[q + 2] * C + px[q + 6] * D;
    }
    const m = sx * sy * 255, i = y * W + x; out[i] = (b / m - mean[0]) / std[0]; out[i + n] = (g / m - mean[1]) / std[1]; out[i + 2 * n] = (r / m - mean[2]) / std[2];
  }
  return out;
}
const curve = (cv, t) => { const u = t * 2 - 1; return cv[0] + cv[1] * u + cv[2] * u * u; };
/* smallest rectangle around a blob */
function rect(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const h = []; for (const p of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const hull = [...half(pts), ...half([...pts].reverse())]; let best = null;
  for (let i = 0; i < hull.length; i++) { const a = hull[i], b = hull[(i + 1) % hull.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; let ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; const e = extent(hull, ux, uy); if (!best || e.w * e.h < best.w * best.h) best = e; }
  if (!best) return null; best.hull = hull; return best;
}
function extent(hull, ux, uy) { /* turn the axis so it runs left to right */
  if (Math.abs(uy) > Math.abs(ux)) [ux, uy] = [uy, -ux]; if (ux < 0) { ux = -ux; uy = -uy; }
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of hull) { const p = x * ux + y * uy, q = -x * uy + y * ux; a = Math.min(a, p); b = Math.max(b, p); c = Math.min(c, q); d = Math.max(d, q); }
  return { ux, uy, a, c, w: b - a + 1, h: d - c + 1, hull };
}
/* text on cans and bags curves: fit a parabola through the blob and straighten along it */
function bend(e, st, n, W, R, fx, fy) {
  const B = 16, sum = new Float64Array(B), cnt = new Float64Array(B), at = i => { const x = R.x + (st[i] % W + .5) * fx, y = R.y + ((st[i] / W | 0) + .5) * fy; return [x * e.ux + y * e.uy - e.a, -x * e.uy + y * e.ux]; };
  for (let i = 0; i < n; i++) { const [p, q] = at(i), b = Math.max(0, Math.min(B - 1, p / e.w * B | 0)); sum[b] += q; cnt[b]++; }
  const S = [0, 0, 0, 0, 0], T = [0, 0, 0]; for (let b = 0; b < B; b++) if (cnt[b]) { const u = (b + .5) / B * 2 - 1, q = sum[b] / cnt[b]; let k = 1; for (let j = 0; j < 5; j++) { S[j] += k; if (j < 3) T[j] += q * k; k *= u; } }
  const m = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]], det = a => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]), D = det(m); if (Math.abs(D) < 1e-6) return;
  const f = [0, 1, 2].map(c => det(m.map((r, i) => r.map((v, j) => j === c ? T[i] : v))) / D); if (Math.abs(f[2]) < .12 * e.h) return;
  const r = []; for (let i = 0; i < n; i += 1 + (n >> 11)) { const [p, q] = at(i), u = p / e.w * 2 - 1; r.push(q - f[0] - f[1] * u - f[2] * u * u); } r.sort((a, b) => a - b);
  const lo = r[r.length * .02 | 0], hi = r[r.length * .98 | 0]; if (hi - lo > e.h * .95) return; e.cv = [lo + f[0], f[1], f[2]]; e.h0 = e.h; e.h = hi - lo + 1;
}
async function boxes(im, R, size) {
  const k = Math.min(size / Math.max(R.w, R.h), 2), W = Math.max(32, Math.round(R.w * k / 32) * 32), H = Math.max(32, Math.round(R.h * k / 32) * 32), t = sample(im, R.x, R.y, 1, 0, R.w, R.h, W, H, [.485, .456, .406], [.229, .224, .225]);
  const res = await find.run({ [find.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, H, W]) }), p = res[find.outputNames[0]].data, seen = new Uint8Array(W * H), out = [], st = new Int32Array(W * H), fx = R.w / W, fy = R.h / H;
  for (let s = 0; s < p.length; s++) {
    if (seen[s] || p[s] < .3) continue; let n = 0, i = 0, sum = 0; st[n++] = s; seen[s] = 1; const row = new Map();
    while (i < n) { const q = st[i++], x = q % W, y = (q - x) / W; sum += p[q]; const r = row.get(y); if (!r) row.set(y, [x, x]); else { if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; }
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const o = Y * W + X; if (!seen[o] && p[o] >= .3) { seen[o] = 1; st[n++] = o; } } }
    if (n < 12 || sum / n < .5) continue; const pts = []; row.forEach(([a, b], y) => { pts.push([R.x + a * fx, R.y + y * fy], [R.x + (b + 1) * fx, R.y + y * fy], [R.x + a * fx, R.y + (y + 1) * fy], [R.x + (b + 1) * fx, R.y + (y + 1) * fy]); });
    const e = rect(pts); if (e) { if (e.w > 3 * e.h) bend(e, st, n, W, R, fx, fy); out.push(e); }
  }
  /* short boxes borrow their tilt from the nearest long one */
  const long = out.filter(b => b.w > 2.5 * b.h), mid = b => [b.a + b.w / 2, b.c + b.h / 2], xy = b => { const [p, q] = mid(b); return [p * b.ux - q * b.uy, p * b.uy + q * b.ux]; };
  return out.map(b => { if (b.w <= 2.5 * b.h && b.h < 6 * b.w && long.length) { const [x, y] = xy(b); let n = long[0], m = 1e9; for (const l of long) { const [X, Y] = xy(l), d = Math.hypot((x - X) / 3, y - Y); if (d < m) { m = d; n = l; } } b = extent(b.hull, n.ux, n.uy); }
    const g = b.w * b.h * 1.5 / (2 * (b.w + b.h)); return { cv: b.cv && [b.cv[0] - g, ...b.cv.slice(1)], ux: b.ux, uy: b.uy, a: b.a - g, c: b.c - g, w: b.w + 2 * g, h: b.h + 2 * g }; });
}
async function words(im, b, flip) {
  const W = Math.max(16, Math.min(960, Math.round(48 * b.w / b.h))), c = b.cv ? 0 : b.c, a = flip ? b.a + b.w : b.a, d0 = flip ? c + b.h : c, s0 = flip ? -1 : 1,
    t = sample(im, a * b.ux - d0 * b.uy, a * b.uy + d0 * b.ux, s0 * b.ux, s0 * b.uy, b.w, b.h, W, 48, [.5, .5, .5], [.5, .5, .5], flip ? null : b.cv);
  const r = (await read.run({ [read.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, 48, W]) }))[read.outputNames[0]], [, T, C] = r.dims, d = r.data; let s = '', last = 0, sum = 0, n = 0;
  for (let i = 0; i < T; i++) { let m = 0; for (let c = 1; c < C; c++) if (d[i * C + c] > d[i * C + m]) m = c; if (m && m !== last) { s += m === C - 1 ? ' ' : CH[m - 1]; sum += d[i * C + m]; n++; } last = m; }
  return { t: s.trim(), q: n ? sum / n : 0 };
}
/* rebuild printed rows: follow each box's own tilt to whatever sits to its right */
function rows(bs, geo = []) {
  bs = bs.map(b => ({ ...b })); bs.forEach(b => { const v0 = (b.cv ? curve(b.cv, 0) : b.c) + b.h / 2, v1 = (b.cv ? curve(b.cv, 1) : b.c) + b.h / 2, e = b.a + b.w; b.x = b.a * b.ux - v0 * b.uy; b.y = b.a * b.uy + v0 * b.ux; b.X = e * b.ux - v1 * b.uy; b.Y = e * b.uy + v1 * b.ux; });
  /* the big calorie number sits beside its word, often a little higher */
  const cal = bs.find(b => /^\W*ca[l1i]or/i.test(b.t) && !/\d/.test(b.t)); if (cal) { const v = bs.filter(o => /^[\dOo]{1,4}$/.test(o.t) && o.h > .8 * cal.h && o.x > cal.x + cal.w * .5 && o.x - cal.X < 12 * cal.h).map(o => [Math.abs(cal.Y + (o.x - cal.X) * cal.uy / cal.ux - o.y) / o.h, o]).filter(x => x[0] < 1.3).map(x => x[1]).sort((a, b) => a.x - b.x)[0]; if (v) { cal.t += ' ' + v.t; bs = bs.filter(o => o !== v); } } /* first column */
  const left = [...bs].sort((a, b) => a.x - b.x), taken = new Set(), out = [];
  const next = b => { let best = null, m = 1e9; for (const o of left) { if (o === b || taken.has(o) || o.x < b.X - .6 * b.h || o.x <= b.x) continue; const dx = o.x - b.X, dy = Math.abs((b.Y + dx * b.uy / b.ux) - o.y), lim = (/^\W*calor/i.test(b.t) ? .85 : .55) * Math.max(b.h, o.h); if (dy > lim) continue; const s = Math.max(0, dx) + dy * 4; if (s < m) { m = s; best = o; } } return best; };
  for (const b of left) { if (taken.has(b)) continue; taken.add(b); const l = [b]; let o = b; while ((o = next(o))) { taken.add(o); l.push(o); } out.push({ y: b.y, x: b.x, l }); }
  return out.sort((a, b) => a.y - b.y).map(r => { const s = r.l.map(b => b.t).join('  '); r.l.forEach(b => geo.push(b)); return s; });
}
const score = ls => new Set((ls.join('\n').match(KEY) || []).map(s => s.toLowerCase())).size;
async function scan(im, R, size, step, known) {
  let done = false; const bs = (known || await boxes(im, R, size)).sort((a, b) => a.c - b.c).slice(0, 140), got = [];
  for (let i = 0; i < bs.length; i++) {
    const r = await words(im, bs[i]); if (r.t && r.q > .5) got.push({ ...bs[i], ...r }); if (i % 4 === 0) step(i / bs.length);
    if (i > 11 && i % 6 === 0 && /prot|r[o0]tein/i.test(got.slice(-14).map(b => b.t).join(' ')) && LabelText.labelDone(rows(got))) { done = true; break; }
  }
  const geo = [], lines = rows(got, geo); return { lines, score: score(lines), got: geo, done: done || LabelText.labelDone(lines) };
}
/* read once; if few label words show up, try the photo turned; if the label is small in the frame, zoom in */
export async function run(im, step) {
  const all = i => ({ x: 0, y: 0, w: i.w, h: i.h }), t0 = Date.now(); let best = null, area = null, tries = 0;
  const look = async q => {
    const t = turn(im, q), bs = await boxes(t, all(t), 960), txt = bs.filter(b => b.w > 3 * b.h && b.w < 14 * b.h).sort((a, b) => b.w - a.w).filter((_, i, l) => i % Math.max(1, l.length >> 3) === 0).slice(0, 7); let up = 0, down = 0;
    let n = 0; for (const b of txt) { up += (await words(t, b)).q; if (++n === 3 && up > 2.75) return { t, q, bs, flip: false, side: false }; }
    for (const b of txt) down += (await words(t, b, true)).q;
    return { t, q, bs, flip: down > up * 1.08, side: bs.length > 5 && bs.filter(b => b.h > 1.6 * b.w).length > bs.length * .5 };
  };
  const peek = async l => { const f = l.flip ? { t: turn(im, (l.q + 2) % 4), bs: null } : l, r = await scan(f.t, all(f.t), 960, p => step(Math.min(.55, tries * .15 + p * .45)), f.bs); tries++; r.im = f.t; r.q = l.flip ? (l.q + 2) % 4 : l.q; if (!best || r.score > best.score) best = r; };
  let l = await look(0); if (l.side) l = await look(1); await peek(l);
  if (best.score < 4 && Date.now() - t0 < 2e4) await peek(await look((l.q + 1) % 2));
  const passes = [best.lines], hit = best.got.filter(b => b.t.match(KEY) && b.w > 1.5 * b.h);
  if (hit.length > 2) {
    const xs = hit.map(b => b.x).sort((a, b) => a - b), left = xs[xs.length >> 1], ref = hit.filter(b => Math.abs(b.x - left) < 9 * b.h), hs = Math.max(...ref.map(b => b.h));
    const x0 = Math.min(...ref.map(b => b.x)), x1 = Math.max(...ref.map(b => b.X)), y0 = Math.min(...ref.map(b => Math.min(b.y, b.Y))), y1 = Math.max(...ref.map(b => Math.max(b.y, b.Y))), wide = Math.max(x1 - x0, (y1 - y0) * .55);
    const x = Math.max(0, x0 - hs), y = Math.max(0, y0 - 2 * hs), R = { x, y, w: Math.min(best.im.w, x0 + wide * 1.35 + hs) - x, h: Math.min(best.im.h, y1 + 2 * hs) - y };
    area = R; if (!best.done && R.w > 40 && R.h > 40) { step(.6); const z = await scan(best.im, R, 1120, p => step(.6 + p * .4)); if (z.score >= Math.min(3, best.score)) passes.unshift(z.lines); }
  }
  return { passes, score: best.score, turn: best.q, area };
}
if (typeof self !== 'undefined' && self.importScripts === undefined ? typeof WorkerGlobalScope !== 'undefined' : true) {
  if (typeof self !== 'undefined') self.onmessage = async e => {
    const { id, w, h, px } = e.data;
    try { await init(async f => { const r = await fetch(new URL(f, import.meta.url)); if (!r.ok) throw new Error('load'); return r.arrayBuffer(); }); if (!px) return postMessage({ id, ready: true });
      let last = 0; const r = await run({ w, h, px }, p => { if (p - last > .02) { last = p; postMessage({ id, step: p }); } }); postMessage({ id, ...r });
    } catch (x) { postMessage({ id, error: String(x && x.message || x) }); }
  };
}
