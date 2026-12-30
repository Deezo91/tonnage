/* Nutrition label reader. The text is read on the phone (ocr/); no photo is uploaded.
   readLabelText() lists what each line could mean, solveLabel() picks the numbers that agree with
   the printed daily values and with calories = 4 protein + 4 carbs + 9 fat.                     */
'use strict';
const LBL = {
  k: { re: /ca[l1i|j][o0c]r[il1][eoc]s?(?!\s*(?:from|fr\w*m|per gram|a day|diet))/gi, gap: 46, max: 2000 },
  f: { re: /(?:t[o0e][tl][\w!|\/]{0,3}|ota[l!]?|^)\s*(?:fa[tl1]|f?at|ft)\b(?!\s*c)/gim, gap: 14, max: 200, dv: [78, 65] },
  c: { re: /(?:(?:t[o0e]t[a-z]{0,2}|ota[l!]?)[\/]?\s*[cg]a?r?[bh][a-z]*|carb[o0][a-z]*)\.?/gi, gap: 14, max: 400, dv: [275, 300] },
  fb: { re: /(?:d[il1]et\w*\s*|(?<!lub[l1]e\s))f[il1][bh][eoc]r|fibre/gi, gap: 14, max: 100, dv: [28, 25] },
  sg: { re: /(?:t[o0]t\w{0,2}\s*sug\w*|(?<!added\s)(?<!added)\bsugars?(?!\s*a[l1]c))/gi, gap: 14, max: 200 },
  p: { re: /\bpr[o0e]t[a-z1]{2,4}|r?[o0]te[il1]n/gi, gap: 14, max: 200, dv: [50] },
  na: { re: /\bs[o0e]d[il1][a-z]{0,3}/gi, gap: 14, max: 9000, dv: [2300, 2400], mg: true }
};
const LBL_ANY = /ca[l1]or|\bfa[tl1]\b|carb|f[il1][bh]er|sug|pr[o0]t|s[o0]d[il1]u|cho[l1]e|vit|calc|iron|potas/i;
const lblDigits = s => s.replace(/[OoQD]/g, '0').replace(/[lI|!i]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8').replace(/Z/g, '2').replace(',', '.');
function readLabelText(text) {
  const t = text.replace(/[‘’`´]/g, "'").replace(/[—–]/g, '-').replace(/\u00a0/g, ' ').replace(/(\d)\s*\.\s*(\d)/g, '$1.$2').replace(/(\d)\s*m\s*[gq9]\b/gi, '$1mg').replace(/\b[OoQ]\s*(m?[gq])\b/g, '0$1').replace(/\b[lI|]([gq])\b/g, '1$1').replace(/<\s*[lI|1]\s*[gq9]?\b/g, '<1g');
  const out = {}, add = (key, v, cost, dv) => { if (Number.isFinite(v) && v >= 0 && v <= LBL[key].max) (out[key] = out[key] || []).push({ v, cost, dv }); };
  for (const key in LBL) {
    const L = LBL[key]; let nth = 0;
    for (const m of t.matchAll(L.re)) {
      const rest = t.slice(m.index + m[0].length, m.index + m[0].length + L.gap + 34);
      if (key === 'k') {
        const n = rest.match(/^[^\d\n]{0,18}\n?[^\d\n]{0,18}?(\d{1,4}|[OoQ](?=\s*(?:\n|$)))(?!\d)(?![\d.]* ?(?:%|m?g\b|calor))/);
        const up = t.slice(Math.max(0, m.index - 40), m.index).match(/(?:^|[\n ])(\d{1,4}) *\n[^\d\n]*$/); if (up && +up[1] % 5 === 0) add('k', +up[1], .7 + nth * .2);
        if (!n) continue;
        const raw = n[1], s = lblDigits(raw), far = n[0].includes('\n') ? .5 : 0;
        add('k', +s, .2 + far + nth * .2 + (+s > 5 && +s % 10 && +s > 50 ? .8 : 0));
        nth++; continue;
      }
      const n = rest.match(/^([^\d\n<%]{0,14}?)(<|[Ll]ess than|[Ll]ess\b\D{0,6})?\s*([\dOISQ](?:[\dOoIlSB]*[\d])?(?:[.,]\d+)?)\s*([mM][gGqa]|[gGq]\b|9\b)?(\s*%)?/);
      if (!n || LBL_ANY.test(n[1]) || (n[5] && !n[4])) continue;
      const less = !!n[2], raw = lblDigits(n[3]), unit = (n[4] || '').toLowerCase(), v = +raw, after = rest.slice(n[0].length, n[0].length + 14).match(/^[^\d\n%]{0,6}(\d{1,3})\s*%/), dv = after ? +after[1] : null, base = nth++ * .25;
      if (!/^\d/.test(n[3]) && !unit) continue;
      if (less) { add(key, v <= 1 ? .5 : v / 2, base, dv); continue; }
      if (unit && unit !== '9') add(key, v, base, dv);
      else { /* a "g" is often read as 9, 0, 6 or 8 */
        if (!L.mg && /\d[9068]$/.test(raw) && !unit) add(key, +raw.slice(0, -1), base + .3, dv);
        if (!L.mg && /\d5$/.test(raw) && !unit) add(key, +raw.slice(0, -1), base + 1.1, dv);
        add(key, v, base + (L.mg ? .5 : .8), dv);
        if (L.mg && raw.length > 2) add(key, +raw.slice(0, -1), base + 1.2, dv);
      }
      if (!raw.includes('.') && raw.length === 2 && !L.mg) add(key, v / 10, base + 1.6, dv);
    }
  }
  const sa = t.match(/sugar\s*a[l1]\w*\.?\s*(\d+)\s*g/i); if (sa) out.sa = +sa[1];
  const sv = [...t.matchAll(/(?:s[eo]rv[il1.]*\w*\.?|\b\w{0,4}v[il1]ng)\s*s[il1][zs]e\s*[:.]?\s*([^\n]{2,60})/gi)].map(m => m[1]);
  out.serv = [];
  for (const s of sv) {
    const g = s.match(/[({\[]?\s*(\d{1,4}(?:\.\d+)?)\s*(g|q|m[l1]|mL)\b/i) || s.match(/[({\[]\s*(\d{2,4}(?:\.\d+)?)()/), name = s.split(/[({\[]/)[0].replace(/\s+/g, ' ').replace(/[,;:|_*]+.*$/, '').trim();
    const o = { g: g ? +g[1] : 0, name: '' };
    if (g && !g[2] && /9$/.test(g[1]) && g[1].length > 2) o.g = +g[1].slice(0, -1);
    const nm = name.match(/^((?:about )?(?:\d+\s*)?\d*(?:\/\d+)?[\d.]*)\s*([A-Za-z][A-Za-z. ]{1,24})$/); if (nm && /\d/.test(nm[1])) o.name = (nm[1].trim() + ' ' + nm[2].trim().replace(/\s+\S{1}$/, '')).replace(/^(\d) (\d\/)/, '$1 $2');
    out.serv.push(o);
  }
  return out;
}
/* join the readings of several passes and choose the set that adds up */
function solveLabel(reads) {
  const pool = {};
  for (const key in LBL) {
    const m = new Map();
    reads.forEach(r => { const seen = new Map(); (r[key] || []).forEach(o => { const p = seen.get(o.v); if (!p || o.cost < p.cost) seen.set(o.v, o); }); seen.forEach((o, v) => { const p = m.get(v) || { v, cost: 9, votes: 0, dv: [] }; p.cost = Math.min(p.cost, o.cost); p.votes += o.cost < 1 ? 1 : .3; if (o.dv != null) p.dv.push(o.dv); m.set(v, p); }); });
    const D = LBL[key].dv;
    pool[key] = [...m.values()].map(o => { let c = o.cost - Math.min(1, (o.votes - 1) * .35), ok = false; if (D && o.dv.length && key !== 'p') { ok = o.dv.some(x => D.some(d => Math.abs(o.v / d * 100 - x) <= Math.max(1.01, 60 / d * (LBL[key].mg ? 5 : 1)))); c += ok ? -.6 : 1; } return { ...o, c, ok }; }).sort((a, b) => a.c - b.c).slice(0, 6);
  }
  const sa = Math.max(0, ...reads.map(r => r.sa || 0)), N = [{ v: null, c: 2.2 }], opt = k => [...pool[k], ...N];
  let best = null;
  const fbs = opt('fb');
  for (const k of opt('k')) for (const f of opt('f')) for (const c of opt('c')) for (const p of opt('p')) {
    let cost = k.c + f.c + c.c + p.c, fits = false;
    if (k.v != null && f.v != null && c.v != null && p.v != null) {
      const fb0 = pool.fb[0] ? pool.fb[0].v : 0, hi = 4 * p.v + 4 * c.v + 9 * f.v, lo = hi - 4 * Math.min(c.v, fb0 + sa), tol = Math.max(12, k.v * .09), off = k.v > hi ? k.v - hi : k.v < lo ? lo - k.v : 0;
      fits = off <= tol; cost += fits ? -.8 : Math.min(3, .6 + (off - tol) / Math.max(30, k.v) * 4);
    }
    if (!best || cost < best.cost) best = { cost, k, f, c, p, fits };
  }
  const sub = key => { const l = opt(key).map(o => ({ ...o, c: o.c + (o.v != null && best.c.v != null && o.v > best.c.v + .5 ? 2.5 : 0) })); return l.sort((a, b) => a.c - b.c)[0]; };
  const r = { k: best.k, f: best.f, c: best.c, p: best.p, fb: sub('fb'), sg: sub('sg'), na: opt('na')[0] }, out = { sure: {}, fits: best.fits };
  for (const key in r) { const o = r[key]; out[key] = o.v; out.sure[key] = o.v != null && (o.ok || ('kfcp'.includes(key) ? best.fits : (o.votes || 0) >= 1.9)); }
  const S = reads.flatMap(x => x.serv || []), top = l => { const c = {}; l.forEach(x => { c[x] = (c[x] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; };
  out.g = +(top(S.map(s => s.g).filter(Boolean)) || 0); out.serv = top(S.map(s => s.name).filter(Boolean)) || '';
  out.found = ['k', 'f', 'c', 'p'].filter(x => out[x] != null).length;
  return out;
}

/* are the four main numbers there, adding up, with fiber, sugar and sodium? then stop reading */
function labelDone(lines) { const r = solveLabel([readLabelText(lines.join('\n'))]); return r.fits && r.fb != null && r.sg != null && r.na != null && r.p != null; }
globalThis.LabelText = { readLabelText, solveLabel, labelDone };
if (typeof module !== 'undefined') module.exports = globalThis.LabelText;
