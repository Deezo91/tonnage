// node --test tests/program.test.js
const test = require('node:test'), a = require('node:assert');
Object.assign(globalThis, require('../js/exercises.js'), require('../js/foods.js'));
const C = Object.assign(globalThis, require('../js/core.js')), P = Object.assign(globalThis, require('../js/program.js'));
const exOf = id => LIBRARY.find(e => e.id === id), lb = x => x / LB, L = kg => kg == null ? null : C.toU(kg, 'lb');
const make = (o, rm = {}) => cleanProgram({ ...buildProgram(o), id: 'p1', at: 1, on: true, rm: Object.fromEntries(Object.entries(rm).map(([k, v]) => [k, lb(v)])) });
const ctx = (ws = [], o = {}) => ({ u: 'lb', effort: 'rir', exOf, workouts: ws, ...o });
let n = 0;
/* do a planned session; reps(exId, set, planned) changes what was achieved */
const doIt = (p, ws, w, d, f = (x, i, s) => s) => { const q = planAt(p, w, d, ctx(ws)), t = 1.7e12 + ++n * 1e8; return [...ws, cleanWorkout({ id: 'w' + n, name: q.name, start: t, end: t + 1e6, pg: { id: p.id, w, d }, ex: q.ex.map(x => ({ exId: x.exId, sch: x.sch, target: x.target, sets: x.sets.map((s, i) => ({ type: 'work', done: true, t: 0, ...s, w: s.w ?? lb(50), ...f(x.exId, i, s) })) })) })]; };
test('every id in the pools exists', () => { const all = [...Object.values(POOL).flat(), ...Object.values(HPOOL).flat(), ...Object.values(AVOID).flatMap(s => [...s]), ...Object.keys(NEEDS)]; a.deepEqual([...new Set(all)].filter(i => !exOf(i)), []); });
test('every mix of answers makes a sound plan', () => {
  const gears = [...GEAR_SETS.map(g => g[2]), ['kb'], ['bd'], ['mc', 'cb'], ['bar']], injs = [[], ...Object.keys(INJURIES).map(i => [i]), ['knee', 'back'], ['shoulder', 'wrist', 'elbow'], Object.keys(INJURIES)]; let made = 0;
  for (const style in STYLES) for (const days of STYLES[style].days) for (const level of ['new', 'mid', 'adv']) for (const len of [15, 30, 45, 60, 90]) for (const gear of gears) for (const inj of injs) {
    const p = buildProgram({ style, days, level, len, gear, inj, weeks: 8 }), tag = JSON.stringify({ style, days, level, len, gear, inj }); made++;
    a.ok(p.days.length, tag); if (style === 'custom') continue;
    p.days.forEach(d => { const ids = (d.hiit ? d.hiit.ex : d.ex).map(x => x.exId); a.ok(ids.length, 'empty day ' + tag); a.equal(new Set(ids).size, ids.length, 'repeat in a day ' + tag); ids.forEach(id => { a.ok(has(id, gear), id + ' gear ' + tag); a.ok(safe(id, inj), id + ' injury ' + tag); }); if (d.hiit) a.ok(hiitMins(d.hiit) <= p.ans.len + 1, 'hiit long ' + hiitMins(d.hiit) + tag); });
    a.deepEqual(cleanProgram({ ...p, id: 'x', at: 1 }).days.length, p.days.length);
    if (made % 7 === 0) for (let w = 0; w < p.weeks; w++) for (let d = 0; d < p.per; d++) { const q = planAt(cleanProgram({ ...p, id: 'x' }), w, d, ctx()); q.ex.forEach(x => { a.ok(x.goal && x.sets.length, tag); x.sets.forEach(s => a.ok((s.r > 0 || s.t > 0) && !Number.isNaN(s.w), tag)); }); }
  }
  a.ok(made > 5000);
});
test('session length is respected apart from the main lifts', () => { for (const style of ['bb', 'ppl', 'ul', 'fb']) for (const days of STYLES[style].days) for (const len of [30, 45, 60, 75]) buildProgram({ style, days, len }).days.forEach(d => a.ok(dayMins(d.ex) <= len || d.ex.length === 1, style + days + ' ' + len + ' ' + dayMins(d.ex))); });
test('powerlifting: big three, 1 to 5 reps, 90% training max, light week, test week', () => {
  const p = make({ style: 'pl', days: 3, weeks: 8 }, { 'barbell-back-squat': 400, 'barbell-bench-press': 300, 'conventional-deadlift': 500 });
  a.deepEqual(p.days.map(d => d.ex[0].exId), ['barbell-back-squat', 'barbell-bench-press', 'conventional-deadlift']);
  const top = w => planAt(p, w, 0, ctx()).ex[0]; a.deepEqual(top(0).sets.map(s => [L(s.w), s.r]), Array(5).fill([295, 5])); a.equal(L(top(3).sets[0].w), 235); a.equal(weekKind(p, 3), 'Light week');
  for (let w = 0; w < 8; w++) { const x = top(w); x.sets.forEach(s => a.ok(s.r >= 1 && s.r <= 5)); a.ok(x.rest >= 180 && x.rest <= 300); }
  a.deepEqual(top(7).sets.map(s => L(s.w)), [335, 370, 405]); a.equal(weekKind(p, 7), 'Test week'); a.equal(weekKind(p, 5), 'Peaking');
});
test('powerlifting without a max sets it from the first session', () => { const p = make({ style: 'pl', days: 3, weeks: 8 }); a.equal(planAt(p, 0, 0, ctx()).ex[0].sets[0].w, null); const ws = doIt(p, [], 0, 0, (id) => id === 'barbell-back-squat' ? { w: lb(240), rpe: 7 } : {}); a.equal(Math.round(L(maxOf(p, 'barbell-back-squat', ws))), 304); a.equal(L(planAt(p, 1, 0, ctx(ws)).ex[0].sets[0].w), 235); });
test('5x5: add on success, hold on a miss, 10% off after 3 misses', () => {
  const p = make({ style: 's5', days: 3, weeks: 8 }, { 'barbell-back-squat': 300 }), sq = ws => { const x = planAt(p, 5, 0, ctx(ws)).ex[0]; a.equal(x.exId, 'barbell-back-squat'); return L(x.sets[0].w); };
  a.deepEqual([0, 1, 2, 3].map(d => p.days[tplIx(p, Math.floor(d / 3), d % 3)].name.slice(-1)).join(''), 'ABAB');
  let ws = []; a.equal(sq(ws), 210); ws = doIt(p, ws, 0, 0); a.equal(sq(ws), 215); const bad = (id, i) => i === 4 ? { r: 3 } : {};
  ws = doIt(p, ws, 0, 1, bad); a.equal(sq(ws), 215); ws = doIt(p, ws, 0, 2, bad); a.equal(sq(ws), 215); ws = doIt(p, ws, 1, 0, bad); a.equal(sq(ws), 190); a.match(planAt(p, 1, 1, ctx(ws)).ex[0].why, /3 times/);
  a.equal(sq(ws.slice(0, 3)), 215, 'deleting a workout corrects it');
  const b = planAt(p, 0, 1, ctx()).ex.find(x => x.exId === 'conventional-deadlift'); a.equal(b.sets.length, 1);
});
test('German Volume: 60%, 10x10, only 100 reps adds weight', () => {
  const p = make({ style: 'gvt', days: 4, weeks: 4 }, { 'barbell-bench-press': 250 }), x = ws => planAt(p, 1, 0, ctx(ws)).ex[0]; a.equal(L(x([]).sets[0].w), 150); a.equal(x([]).sets.length, 10); a.ok(x([]).rest >= 60 && x([]).rest <= 90);
  let ws = doIt(p, [], 0, 0, (id, i) => i === 9 ? { r: 7 } : {}); a.equal(L(x(ws).sets[0].w), 150); a.match(x(ws).why, /97 of 100/); ws = doIt(p, ws, 0, 0); a.equal(L(x(ws).sets[0].w), 155);
});
test('bodybuilding: 6 to 15 reps, 1 to 3 in reserve, range then weight', () => {
  const p = make({ style: 'bb', days: 4, weeks: 8, len: 75 }); p.days.forEach(d => d.ex.forEach(s => a.ok(exOf(s.exId).track === 't' || s.lo >= 6 && s.hi <= 15)));
  a.deepEqual([0, 1, 2].map(w => planAt(p, w, 0, ctx()).ex[0].goal.match(/(\d) RIR/)[1]), ['3', '2', '1']);
  let ws = doIt(p, [], 0, 0, id => ({ r: 8, w: lb(100) })), x = w => planAt(p, w, 0, ctx(ws)).ex[0]; a.equal(L(x(1).sets[0].w), 100); a.equal(x(1).sets[0].r, 9);
  ws = doIt(p, ws, 1, 0, () => ({ r: 10 })); a.equal(L(x(2).sets[0].w), 105); a.equal(x(2).sets[0].r, 6);
  a.ok(x(3).sets.length < x(2).sets.length); const big = ws; ws = doIt(p, ws, 3, 0); a.equal(L(x(4).sets[0].w), 105, 'a light week is not used to set weights'); a.ok(big);
  const m = Object.fromEntries(weeklySets(p)); ['chest', 'lats', 'quads', 'hams'].forEach(k => a.ok(m[k] >= 8 && m[k] <= 26, k + m[k]));
});
test('powerbuilding: training max rises each block', () => { const p = make({ style: 'pb', days: 4, weeks: 8 }, { 'barbell-bench-press': 200, 'barbell-back-squat': 300 }), w = (k, d) => L(planAt(p, k, d, ctx()).ex[0].sets[0].w); a.equal(w(0, 1), 150); a.equal(w(4, 1), 150); a.equal(w(2, 1), 165); a.equal(w(6, 1), 170); a.equal(w(0, 0), 220); a.equal(w(4, 0), 230); });
test('starting weight comes from earlier logs at other reps', () => { const p = make({ style: 'fb', days: 3, weeks: 4 }), old = [cleanWorkout({ id: 'o', start: 1, end: 2, ex: [{ exId: 'barbell-bench-press', sets: [{ w: lb(200), r: 5, done: true }] }] })]; const x = planAt(p, 0, 0, ctx(old)).ex.find(q => q.exId === 'barbell-bench-press'); a.equal(L(x.sets[0].w), 175); a.match(x.why, /200 × 5/); });
test('small dumbbells go up by 2.5', () => { const p = make({ style: 'bb', days: 4, weeks: 4, len: 90, gear: ['db', 'bn'] }); let ws = doIt(p, [], 0, 0, id => ({ r: 15, w: lb(20) })); const x = planAt(p, 1, 0, ctx(ws)).ex.find(q => q.exId === 'dumbbell-lateral-raise'); a.equal(L(x.sets[0].w), 22.5); });
test('progress through the plan, with skips and deleted workouts', () => { const p = make({ style: 'ppl', days: 3, weeks: 4 }); let ws = doIt(p, [], 0, 0); a.deepEqual(place(p, ws).next, { w: 0, d: 1 }); p.skip.push([0, 1]); a.deepEqual(place(p, ws).next, { w: 0, d: 2 }); a.deepEqual(place(p, []).next, { w: 0, d: 0 }); a.equal(place(p, ws).n, 2); });
test('injuries and missing gear are explained', () => { const p = buildProgram({ style: 's5', days: 3, inj: ['knee'] }); a.ok(!p.days.some(d => d.ex.some(s => s.exId === 'barbell-back-squat'))); a.ok(p.notes.some(t => /replaces Barbell Back Squat/.test(t))); a.ok(buildProgram({ style: 'pl', gear: ['db'] }).notes.some(t => /barbell/.test(t))); a.ok(buildProgram({ style: 'fb', gear: [] }).notes.some(t => /back/.test(t))); });
test('interval timers', () => {
  const t = hiitPhases({ kind: 'tabata', ex: [{}, {}], warm: false }); a.equal(t.filter(p => p.k === 'work').length, 16); a.equal(t.reduce((s, p) => s + p.t, 0), 10 + 230 + 60 + 230);
  const e = hiitPhases({ kind: 'emom', mins: 12, ex: [{}, {}, {}] }); a.equal(e.length, 13); a.equal(e[4].ex, 0); a.equal(e[4].round, 2);
  const h = { kind: 'circuit', rounds: 2, work: 40, rest: 20, ex: [{ w: 5 }, { w: 0 }] }; a.equal(hiitPhases(h).reduce((s, p) => s + p.t, 0), 10 + 100 + 60 + 100); a.deepEqual(hiitAt(hiitPhases(h), 55), { i: 2, left: 15, start: 50 }); a.deepEqual(hiitSets(h, 115, 0).map(x => x.length), [1, 1]); a.equal(hiitSets({ kind: 'amrap', ex: [{ r: 10, w: 0, t: 0 }] }, 0, 5)[0].length, 5);
  a.equal(setText(exOf('push-up'), { w: 0, r: 0, t: 40 }, 'lb'), '0:40');
});
test('plans and their workouts survive a backup', () => { const p = make({ style: 'pl', days: 4, weeks: 12 }, { 'barbell-bench-press': 300 }), ws = doIt(p, [], 0, 1), r = readBackup(JSON.stringify({ app: 'tonnage', records: [{ k: 'p:p1', at: 5, v: p }, { k: 'w:' + ws[0].id, at: 5, v: ws[0] }] })); a.deepEqual(r[0].v, p); a.equal(r[0].k, 'p:p1'); a.deepEqual(r[1].v, ws[0]); a.throws(() => cleanProgram({ id: 'a', days: [] })); });
test('interval sets never steer strength work', () => { const p = make({ style: 'fb', days: 3, weeks: 4, gear: ['db', 'bn'] }), id = p.days.flatMap(d => d.ex).find(s => exOf(s.exId).track === 'wr').exId, d = p.days.findIndex(q => q.ex.some(s => s.exId === id)), h = { kind: 'circuit', work: 40, rest: 20, rounds: 3, ex: [{ exId: id, w: lb(20) }] };
  const w = cleanWorkout({ id: 'i', start: 1, end: 2, iv: h, ex: [{ exId: id, sets: [{ w: lb(20), r: 0, t: 40, done: true }] }] }); a.equal(w.iv.rounds, 3); a.equal(planAt(p, 0, d, ctx([w])).ex.find(x => x.exId === id).sets[0].w, null); a.deepEqual(analyse([w], exOf).best[id] || {}, {}); });
test('sets can be set up for power, bodybuilding or volume', () => {
  const get = (style, focus, o = {}) => buildProgram({ style, focus, days: STYLES[style].days[1] || 3, len: 60, ...o }), sum = p => p.days.flatMap(d => d.ex).reduce((n, s) => n + s.sets, 0);
  for (const style of ['bb', 'ppl', 'ul', 'fb']) { const m = f => get(style, f).days[0].ex[0]; a.deepEqual([m('power'), m('size'), m('volume')].map(s => [s.sets, s.lo, s.hi, s.rest]), [[5, 3, 5, 180], [4, 6, 10, 120], [5, 8, 12, 90]]); a.ok(sum(get(style, 'volume')) > sum(get(style, 'power')), style); a.deepEqual(get(style, 'auto').days, get(style, undefined).days); }
  for (const f of Object.keys(FOCUS)) { for (const style of ['bb', 'ppl', 'ul', 'fb']) for (const days of STYLES[style].days) for (const len of [30, 45, 60, 90]) for (const level of ['new', 'mid', 'adv']) buildProgram({ style, days, len, level, focus: f }).days.forEach(d => a.ok(d.ex.length && (dayMins(d.ex) <= len || d.ex.length === 1), [style, days, len, f])); a.equal(get('pl', f).days[0].ex[0].sch, 'pct'); a.deepEqual(get('s5', f).days, get('s5', 'auto').days); a.deepEqual(get('gvt', f).days, get('gvt', 'auto').days); }
  a.equal(get('fb', 'power', { level: 'new' }).days[0].ex[0].lo, 5);
  const p = make({ style: 'ul', days: 4 }), v = refocus(p, 'volume'), b = refocus(v, 'auto'); a.deepEqual([v.days[0].ex[0].lo, v.days[0].ex[0].hi, v.ans.focus], [8, 12, 'volume']); a.deepEqual([b.days[0].ex[0].sets, b.days[0].ex[0].lo, b.days[0].ex[0].hi, b.days[0].ex[0].rest], [4, 5, 8, 150]); a.equal(p.days[0].ex[0].lo, 5); a.equal(cleanProgram(v).ans.focus, 'volume');
  const old = [cleanWorkout({ id: 'o', start: 1, end: 2, ex: [{ exId: 'barbell-bench-press', sets: [{ w: lb(200), r: 5, done: true }] }] })], w = f => planAt(refocus(p, f), 0, 0, ctx(old)).ex[0].sets[0].w; a.ok(w('power') > w('size') && w('size') > w('volume'));
});
