/* Pure logic: units, formatting, set metrics, PRs, set order, calculators, CSV. No DOM.
   Weights are stored in kg at full precision and distances in km; the screen converts. */
'use strict';
const LB = 2.2046226218;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const DEFAULTS = {
  unit: 'lb', mode: 'dark', effort: 'rpe', sound: true, vibrate: true, awake: true, notify: false,
  dials: true, autoRest: true, restMain: 150, restIso: 90, restWarm: 60, stepLb: 5, stepKg: 2.5,
  bar: 45 / LB, platesLb: [45, 35, 25, 10, 5, 2.5], platesKg: [25, 20, 15, 10, 5, 2.5, 1.25], hint: 0, coachAt: 0
};
const PLATES = { lb: [55, 45, 35, 25, 10, 5, 2.5, 1.25], kg: [25, 20, 15, 10, 5, 2.5, 1.25, 0.5] };

/* tidy a converted number: quarters stay exact (2.5, 61.25), anything else gets one decimal */
const tidy = x => Math.abs(x * 4 - Math.round(x * 4)) < 0.03 ? Math.round(x * 4) / 4 : Math.round(x * 10) / 10;
const toU = (kg, u) => tidy(u === 'lb' ? kg * LB : kg);
const fromU = (x, u) => u === 'lb' ? x / LB : x;
const distU = (km, u) => Math.round((u === 'lb' ? km * 0.621371 : km) * 100) / 100;
const distFrom = (x, u) => u === 'lb' ? x / 0.621371 : x;
const dUnit = u => u === 'lb' ? 'mi' : 'km';
const mmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const e1rm = (w, r) => w * (1 + r / 30);

/* which numbers a set needs */
const fieldsFor = e => e.track === 't' ? (e.equip === 'db' || e.equip === 'kb' ? ['w', 't'] : ['t'])
  : e.track === 'dt' ? ['d', 't'] : ['w', 'r'];

function setText(e, s, u) {
  const w = toU(s.w || 0, u);
  if (e.track === 't') return (w ? w + ' × ' : '') + mmss(s.t || 0);
  if (e.track === 'dt') return (s.d ? distU(s.d, u) + ' ' + dUnit(u) + ' · ' : '') + mmss(s.t || 0);
  if (!s.r && s.t) return (w ? w + ' × ' : '') + mmss(s.t); /* timed in an interval workout */
  if (e.track === 'br') return (w ? '+' + w : 'BW') + ' × ' + (s.r || 0);
  if (e.track === 'as') return '−' + w + ' × ' + (s.r || 0);
  return w + ' × ' + (s.r || 0);
}

/* PR measures; bigger is always better, so assistance is negated */
const METRICS = {
  e1: { name: 'Est. 1RM', fmt: (v, u) => `${toU(v, u)} ${u}` },
  w: { name: 'Heaviest weight', fmt: (v, u) => `${toU(v, u)} ${u}` },
  aw: { name: 'Most added weight', fmt: (v, u) => `+${toU(v, u)} ${u}` },
  r: { name: 'Most reps', fmt: v => `${v} reps` },
  as: { name: 'Least assistance', fmt: (v, u) => `${toU(-v, u)} ${u}` },
  t: { name: 'Longest time', fmt: v => mmss(v) },
  d: { name: 'Longest distance', fmt: (v, u) => `${distU(v, u)} ${dUnit(u)}` }
};
const mainMetric = e => ({ wr: 'e1', br: 'r', as: 'as', t: 't', dt: 'd' })[e.track];
function metrics(e, s) {
  const m = {};
  if (!s.done || s.type === 'warm') return m;
  if (e.track === 'wr' && s.w > 0 && s.r > 0) { m.e1 = e1rm(s.w, s.r); m.w = s.w; }
  if (e.track === 'br' && s.r > 0) { m.r = s.r; if (s.w > 0) m.aw = s.w; }
  if (e.track === 'as' && s.r > 0) m.as = -(s.w || 0);
  if (e.track === 't' && s.t > 0) { m.t = s.t; if (s.w > 0) m.w = s.w; }
  if (e.track === 'dt') { if (s.d > 0) m.d = s.d; if (s.t > 0) m.t = s.t; }
  return m;
}
const EPS = 1e-6;
/* workouts oldest first → { best:{exId:{metric:{v,at,wid}}}, prs:[newest first], hist:{exId:[{w,ex}]} }
   The first session of an exercise sets the baseline and is not a PR. */
function analyse(workouts, exOf) {
  const best = {}, prs = [], hist = {};
  for (const w of workouts) {
    const here = {};
    for (const x of w.ex) {
      if (!x.sets.some(s => s.done)) continue;
      (hist[x.exId] = hist[x.exId] || []).push({ w, ex: x });
      const e = exOf(x.exId), h = here[x.exId] = here[x.exId] || {};
      x.sets.forEach(s => { const m = metrics(e, s); for (const k in m) if (!h[k] || m[k] > h[k].v + EPS) h[k] = { v: m[k], s }; });
    }
    for (const id in here) {
      const b = best[id] = best[id] || {};
      for (const k in here[id]) {
        const n = here[id][k], old = b[k];
        if (old && n.v > old.v + EPS) prs.push({ exId: id, k, v: n.v, prev: old.v, at: w.start, wid: w.id, sid: n.s.id });
        if (!old || n.v > old.v + EPS) b[k] = { v: n.v, at: w.start, wid: w.id };
      }
    }
  }
  prs.reverse();
  return { best, prs, hist };
}
/* PRs this one set earns: must beat history and every other finished set of this workout */
function livePRs(e, set, best, active) {
  const m = metrics(e, set), out = [];
  for (const k in m) {
    if (!best || !best[k]) continue;
    let top = best[k].v;
    active.ex.forEach(x => { if (x.exId === e.id) x.sets.forEach(s => { if (s !== set) { const o = metrics(e, s)[k]; if (o > top) top = o; } }); });
    if (m[k] > top + EPS) out.push({ k, v: m[k], prev: top });
  }
  return out;
}

const isWarm = s => s.type === 'warm';
/* the matching set from last time: nth warm-up to nth warm-up, nth working set to nth working set */
function prevSet(last, sets, i) {
  if (!last) return null;
  const warm = isWarm(sets[i]), n = sets.slice(0, i).filter(s => isWarm(s) === warm).length;
  return last.sets.filter(s => s.done && isWarm(s) === warm)[n] || null;
}
/* lifting volume: weight × reps of working sets; assistance, holds and cardio don't count */
const volume = (w, exOf) => w.ex.reduce((a, x) => a + x.sets.reduce((b, s) => b + (s.done && s.type !== 'warm' && ['wr', 'br'].includes(exOf(x.exId).track) ? (s.w || 0) * (s.r || 0) : 0), 0), 0);
const doneSets = w => w.ex.reduce((a, x) => a + x.sets.filter(s => s.done).length, 0);

/* ---- order of sets, including supersets (ex.ss links an exercise to the next one) ---- */
function group(exs, i) {
  let a = i, b = i;
  while (a > 0 && exs[a - 1].ss) a--;
  while (b < exs.length - 1 && exs[b].ss) b++;
  return Array.from({ length: b - a + 1 }, (_, k) => a + k);
}
const firstOpen = (x, from = 0) => { if (x.skip) return -1; for (let j = from; j < x.sets.length; j++) if (!x.sets[j].done) return j; return -1; };
/* after finishing set [i,j]: where next, and is it time to rest? */
function nextSet(exs, i, j) {
  const g = group(exs, i), at = g.indexOf(i);
  if (g.length > 1) {
    for (let n = 1; n <= g.length; n++) {
      const pos = (at + n) % g.length, k = g[pos], o = firstOpen(exs[k]);
      if (o >= 0) return { i: k, j: o, rest: pos <= at };
    }
  } else {
    let o = firstOpen(exs[i], j + 1); if (o < 0) o = firstOpen(exs[i]);
    if (o >= 0) return { i, j: o, rest: exs[i].sets[o].type !== 'drop' };
  }
  const end = g[g.length - 1];
  for (let n = 1; n <= exs.length; n++) {
    const k = (end + n) % exs.length, o = firstOpen(exs[k]);
    if (o >= 0) return { i: k, j: o, rest: true };
  }
  return null;
}

/* ---- calculators (numbers in the display unit) ---- */
function plateLoad(total, bar, plates) {
  let side = (total - bar) / 2; const out = [];
  if (side < 0) return { plates: out, got: bar, off: total - bar };
  [...plates].sort((a, b) => b - a).forEach(p => { while (side >= p - 1e-6) { out.push(p); side -= p; } });
  const got = bar + 2 * out.reduce((a, b) => a + b, 0);
  return { plates: out, got, off: tidy(total - got) };
}
function warmups(work, bar, step) {
  const r = x => Math.round(x / step) * step, out = [];
  if (bar && work > bar * 1.2) out.push({ w: bar, r: 10 });
  (bar ? [[.5, 5], [.7, 3], [.85, 2]] : [[.5, 8], [.75, 4]]).forEach(([p, reps]) => {
    const w = bar ? bar + r(work * p - bar) : r(work * p);
    if (w > (out.length ? out[out.length - 1].w : 0) && w > bar && w < work) out.push({ w: tidy(w), r: reps });
  });
  return out;
}

/* ---- CSV ---- */
const CSV_COLS = ['workout_id', 'workout', 'start', 'end', 'workout_note', 'exercise_no', 'exercise_id', 'exercise', 'muscle', 'equipment', 'tracking', 'superset_with_next', 'exercise_note', 'set', 'type', 'weight', 'weight_unit', 'reps', 'seconds', 'distance', 'distance_unit', 'rpe', 'set_note', 'est_1rm'];
function toCSV(workouts, exOf, u) {
  const q = v => { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const raw = kg => Math.round((u === 'lb' ? kg * LB : kg) * 1000) / 1000;
  const rows = [CSV_COLS.join(',')];
  workouts.forEach(w => w.ex.forEach((x, n) => { const e = exOf(x.exId); x.sets.forEach((s, i) => { if (!s.done) return;
    const m = metrics(e, s);
    rows.push([w.id, w.name, new Date(w.start).toISOString(), new Date(w.end).toISOString(), w.note, n + 1, x.exId, e.name, e.primary, e.equip, e.track, x.ss ? 1 : 0, x.note, i + 1, s.type, raw(s.w || 0), u, s.r || 0, s.t || 0, s.d ? distU(s.d, u) : 0, dUnit(u), s.rpe, s.note, m.e1 ? raw(m.e1) : ''].map(q).join(','));
  }); }));
  return rows.join('\r\n');
}
function parseCSV(text) {
  const rows = []; let row = [], c = '', q = false; text = text.replace(/^\ufeff/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(c); c = ''; if (row.some(Boolean)) rows.push(row); row = []; }
    else c += ch;
  }
  row.push(c); if (row.some(Boolean)) rows.push(row);
  const head = rows.shift() || [];
  return { head, rows: rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] || '']))) };
}
/* → { workouts, custom } ; throws a readable message when the file is not ours */
function fromCSV(text, known) {
  const { head, rows } = parseCSV(text);
  const need = ['workout_id', 'start', 'exercise', 'weight', 'reps'];
  if (need.some(n => !head.includes(n))) throw new Error('This CSV isn’t a DeezoFit export. It needs the columns ' + need.join(', ') + '.');
  const ws = new Map(), custom = new Map();
  rows.forEach(r => {
    const start = Date.parse(r.start); if (!start) return;
    let e = known(r.exercise_id, r.exercise) || custom.get(r.exercise);
    if (!e) { e = cleanExercise({ id: r.exercise_id || 'c-' + uid(), name: r.exercise, primary: r.muscle, equip: r.equipment, track: r.tracking }); custom.set(r.exercise, e); }
    const id = r.workout_id || 'csv' + start;
    if (!ws.has(id)) ws.set(id, { id, name: r.workout, start, end: Date.parse(r.end) || start, note: r.workout_note, ex: [], _x: {} });
    const w = ws.get(id), key = (r.exercise_no || '') + '|' + e.id;
    if (!w._x[key]) w.ex.push(w._x[key] = { exId: e.id, ss: r.superset_with_next === '1', note: r.exercise_note, sets: [] });
    w._x[key].sets.push({ type: r.type, w: fromU(+r.weight || 0, r.weight_unit === 'kg' ? 'kg' : 'lb'), r: +r.reps || 0, t: +r.seconds || 0, d: distFrom(+r.distance || 0, r.distance_unit === 'km' ? 'kg' : 'lb'), rpe: +r.rpe || null, note: r.set_note, done: true, at: start });
  });
  return { workouts: [...ws.values()].map(w => cleanWorkout(w)), custom: [...custom.values()] };
}

/* ---- make imported data safe to render ---- */
const str = (v, n = 200) => typeof v === 'string' ? v.slice(0, n) : '';
const num = (v, max = 1e6) => { v = Number(v); return Number.isFinite(v) ? clamp(v, 0, max) : 0; };
const cid = v => /^[\w-]{1,80}$/.test(v) ? v : uid();
const cleanSet = s => ({ id: cid(s.id), type: ['warm', 'work', 'drop', 'fail'].includes(s.type) ? s.type : 'work', w: num(s.w, 2000), r: num(s.r, 1000), t: num(s.t, 86400), d: num(s.d, 1000), rpe: s.rpe ? clamp(Number(s.rpe) || 0, 1, 10) : null, note: str(s.note, 1000), done: !!s.done, at: num(s.at, 1e14) });
const cleanEx = x => ({ id: cid(x.id), exId: cid(x.exId), ss: !!x.ss, skip: !!x.skip, note: str(x.note, 1000), rest: x.rest == null ? null : num(x.rest, 3600), target: num(x.target, 86400) || null, ...(x.sch && ['pct', 'lin', 'dbl'].includes(x.sch.k) ? { sch: { k: x.sch.k, n: num(x.sch.n, 50), r: num(x.sch.r, 3600), hi: num(x.sch.hi, 3600), dl: !!x.sch.dl } } : {}), sets: (Array.isArray(x.sets) ? x.sets : []).map(cleanSet) });
function cleanWorkout(w) {
  const start = num(w.start, 1e14); if (!start || !Array.isArray(w.ex)) throw new Error('A workout in this file is damaged.');
  return { id: cid(w.id), name: str(w.name) || 'Workout', start, end: Math.max(start, num(w.end, 1e14)), note: str(w.note, 4000), routineId: w.routineId ? cid(w.routineId) : null, ...(w.pg && w.pg.id ? { pg: { id: cid(w.pg.id), w: num(w.pg.w, 99), d: num(w.pg.d, 9) } } : {}), ...(w.iv && typeof w.iv === 'object' ? { iv: cleanHiit(w.iv) } : {}), ex: w.ex.map(cleanEx) };
}
const cleanRoutine = r => ({ id: cid(r.id), name: str(r.name) || 'Routine', at: num(r.at, 1e14), ex: (Array.isArray(r.ex) ? r.ex : []).map(x => ({ exId: cid(x.exId), sets: clamp(num(x.sets) || 3, 1, 30), reps: num(x.reps, 86400) || 10, rest: x.rest == null ? null : num(x.rest, 3600), ss: !!x.ss })) });
const cleanExercise = e => ({ id: cid(e.id), name: str(e.name) || 'Exercise', primary: MUSCLES[e.primary] ? e.primary : 'chest', secondary: (Array.isArray(e.secondary) ? e.secondary : []).filter(m => MUSCLES[m]), equip: EQUIP[e.equip] ? e.equip : 'ot', move: MOVES[e.move] ? e.move : 'iso', track: ['wr', 'br', 'as', 't', 'dt'].includes(e.track) ? e.track : 'wr', cues: (Array.isArray(e.cues) ? e.cues : []).map(c => str(c)).filter(Boolean), mistakes: (Array.isArray(e.mistakes) ? e.mistakes : []).map(c => str(c)).filter(Boolean), custom: true, archived: !!e.archived });
function cleanSettings(s) {
  const o = { ...DEFAULTS };
  for (const k in DEFAULTS) if (typeof s[k] === typeof DEFAULTS[k]) o[k] = s[k];
  o.unit = o.unit === 'kg' ? 'kg' : 'lb'; o.mode = o.mode === 'light' ? 'light' : 'dark'; o.effort = ['rpe', 'rir', 'off'].includes(o.effort) ? o.effort : 'rpe';
  for (const u of ['Lb', 'Kg']) { o['plates' + u] = (Array.isArray(s['plates' + u]) ? s['plates' + u] : DEFAULTS['plates' + u]).map(Number).filter(n => n > 0); o['step' + u] = o['step' + u] > 0 ? o['step' + u] : DEFAULTS['step' + u]; }
  o.bar = num(o.bar, 100); if (s.hiit) o.hiit = cleanHiit(s.hiit);
  return o;
}
/* backup file → list of clean records */
function readBackup(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('That file isn’t valid JSON.'); }
  if (!j || j.app !== 'tonnage' || !Array.isArray(j.records)) throw new Error('This isn’t a DeezoFit backup file.');
  const by = { w: cleanWorkout, r: cleanRoutine, x: cleanExercise, a: w => ({ ...cleanWorkout(w), cur: [0, 0], rest: null, ...(w.hiit && w.hiit.h ? { hiit: { h: cleanHiit(w.hiit.h), acc: num(w.hiit.acc, 1e5), t0: 0, rounds: num(w.hiit.rounds, 500), skip: [] } } : {}) }), p: cleanProgram, s: cleanSettings, d: cleanDay, u: cleanFood, n: cleanPlan,
    m: m => ({ rest: m.rest == null ? null : num(m.rest, 3600), step: num(m.step, 100) || null, bar: m.bar == null ? null : num(m.bar, 200) }) };
  return j.records.filter(r => r && typeof r.k === 'string' && by[r.k[0]] && r.k[1] === ':' && r.v && typeof r.v === 'object').map(r => {
    const v = by[r.k[0]](r.v), id = r.k.slice(2);
    return { k: r.k[0] + ':' + ('wrxup'.includes(r.k[0]) ? v.id : { a: 'active', s: 'settings', n: 'plan' }[r.k[0]] || cid(id)), v, at: num(r.at, 1e14) || 1 };
  });
}
if (typeof module !== 'undefined') module.exports = { analyse, livePRs, nextSet, prevSet, plateLoad, warmups, toCSV, fromCSV, parseCSV, e1rm, toU, fromU, tidy, LB, group, readBackup, volume, setText, cleanExercise, cleanWorkout, mmss, clamp, num, cid, str };
