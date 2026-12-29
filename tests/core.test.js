// node --test tests/core.test.js
const test = require('node:test'), a = require('node:assert');
Object.assign(globalThis, require('../js/exercises.js'));
const C = require('../js/core.js');
const exOf = id => LIBRARY.find(e => e.id === id);
const S = (w, r, o = {}) => ({ id: 's' + Math.random().toString(36).slice(2), type: 'work', w: C.fromU(w, 'lb'), r, t: 0, d: 0, rpe: null, note: '', done: true, at: 1, ...o });
const W = (id, start, sets, ex = 'barbell-bench-press') => ({ id, name: 'A, "quoted"', start, end: start + 1e6, note: 'line\nbreak', ex: [{ id: 'x' + id, exId: ex, ss: false, skip: false, note: '', rest: null, target: null, sets }] });
test('units survive a round trip', () => { for (const w of [2.5, 45, 132.5, 225, 1000]) a.equal(C.toU(C.fromU(w, 'lb'), 'lb'), w); a.equal(C.toU(100, 'lb'), 220.5); });
test('e1RM formula', () => a.equal(C.e1rm(300, 3), 330));
test('first session is a baseline, beating it is a PR, warm-ups never count', () => {
  const r = C.analyse([W('1', 1e12, [S(100, 5)]), W('2', 2e12, [S(300, 5, { type: 'warm' }), S(105, 5)])], exOf);
  a.deepEqual(r.prs.map(p => p.k).sort(), ['e1', 'w']); a.equal(C.toU(r.best['barbell-bench-press'].w.v, 'lb'), 105);
});
test('live PR must beat other sets today', () => {
  const s1 = S(110, 5), s2 = S(110, 5), act = W('3', 3e12, [s1, s2]), best = C.analyse([W('1', 1e12, [S(100, 5)])], exOf).best['barbell-bench-press'];
  s2.done = false; a.equal(C.livePRs(exOf('barbell-bench-press'), s1, best, act).length, 2);
  s2.done = true; a.equal(C.livePRs(exOf('barbell-bench-press'), s2, best, act).length, 0);
});
test('superset alternates and rests only after the round', () => {
  const o = () => ({ done: false, type: 'work' }), E = [{ ss: true, sets: [o(), o()] }, { ss: false, sets: [o(), o()] }, { sets: [o()] }], seq = [];
  let c = { i: 0, j: 0 }; while (c) { E[c.i].sets[c.j].done = true; seq.push(c.i + '' + c.j); c = C.nextSet(E, c.i, c.j); if (c) seq.push(c.rest ? 'r' : '-'); }
  a.equal(seq.join(' '), '00 - 10 r 01 - 11 r 20');
});
test('no rest before a drop set', () => a.equal(C.nextSet([{ sets: [{ done: true }, { type: 'drop' }] }], 0, 0).rest, false));
test('plates', () => { a.deepEqual(C.plateLoad(225, 45, [45, 25, 10, 5, 2.5]).plates, [45, 45]); a.equal(C.plateLoad(227, 45, [45, 2.5]).off, 2); a.deepEqual(C.plateLoad(100, 20, [25, 15]).plates, [25, 15]); });
test('warm-ups are loadable and below the work weight', () => { const w = C.warmups(225, 45, 5); a.deepEqual(w.map(x => x.w), [45, 115, 160, 190]); a.deepEqual(C.warmups(45, 45, 5), []); });
test('CSV round trip', () => {
  const src = [W('w1', 1.7e12, [S(225, 5, { rpe: 8.5, note: 'a,"b"' }), S(95, 10, { type: 'warm' })]), W('w2', 1.71e12, [S(0, 0, { t: 1500, d: 5 })], 'outdoor-run')];
  for (const u of ['lb', 'kg']) { const out = C.fromCSV(C.toCSV(src, exOf, u), id => exOf(id)).workouts;
    out.forEach((w, i) => { a.equal(w.name, src[i].name); a.equal(w.note, src[i].note); a.equal(w.start, src[i].start); w.ex[0].sets.forEach((s, j) => { const q = src[i].ex[0].sets[j]; a.ok(Math.abs(s.w - q.w) < .001 && Math.abs(s.d - q.d) < .01); a.deepEqual([s.r, s.t, s.type, s.rpe, s.note], [q.r, q.t, q.type, q.rpe, q.note]); }); }); }
  a.throws(() => C.fromCSV('a,b\n1,2', () => null), /isn’t a Tonnage/);
});
test('bad backups are refused', () => { a.throws(() => C.readBackup('nope')); a.throws(() => C.readBackup('{"x":1}')); a.throws(() => C.readBackup('{"app":"tonnage","records":[{"k":"w:1","v":{"start":0}}]}')); });
