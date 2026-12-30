// node --test tests/core.test.js
const test = require('node:test'), a = require('node:assert');
Object.assign(globalThis, require('../js/exercises.js'), require('../js/foods.js'), require('../js/label.js'));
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
  a.throws(() => C.fromCSV('a,b\n1,2', () => null), /isn’t a DeezoFit/);
});
test('bad backups are refused', () => { a.throws(() => C.readBackup('nope')); a.throws(() => C.readBackup('{"x":1}')); a.throws(() => C.readBackup('{"app":"tonnage","records":[{"k":"w:1","v":{"start":0}}]}')); });
test('calorie plan: Mifflin-St Jeor, 500 a day per lb, never below the floor', () => {
  const p = makePlan({ sex: 'm', age: 30, h: 180, w: 80, act: 'mod', goal: 'cut', rate: 1 });
  a.equal(p.rest, 1780); a.equal(p.maint, 2759); a.equal(p.k, 2259); a(Math.abs(p.p * 4 + p.c * 4 + p.f * 9 - p.k) < 10);
  a.equal(makePlan({ sex: 'f', age: 40, h: 160, w: 60, act: 'sit', goal: 'cut', rate: 2 }).k, 1200);
  a.equal(makePlan({ sex: 'm', age: 30, h: 180, w: 80, act: 'mod', goal: 'cut', rate: 1, kcal: 2646, p: 200 }).k, 2646);
});
test('food totals and built-in foods', () => {
  a.deepEqual(sumFood([{ k: 100, p: 10, c: 5, f: 2, qty: 1.5 }, { k: 50, p: 0, c: 1, f: 0, qty: 2 }]), { k: 250, p: 15, c: 9.5, f: 3 });
  a.equal(new Set(FOODS.map(f => f.id)).size, FOODS.length); a(FOODS.every(f => f.serv && [f.g, f.k, f.p, f.c, f.f].every(Number.isFinite)));
});
test('food import is cleaned', () => { const d = cleanDay({ entries: [{ name: '<b>', k: 'x', p: -4, qty: 1e9, meal: 9, food: 'a b"' }] }).entries[0]; a.equal(d.k, 0); a.equal(d.p, 0); a.equal(d.qty, 100); a.equal(d.meal, 3); a.match(d.food, /^[\w-]+$/); });
test('every fiber value belongs to a food and fits its carbs', () => { for (const n in FIBER) { const f = FOODS.find(x => x.name === n); a(f, n); a(f.fb <= f.c + .6, n); } });
const label = t => { const r = solveLabel([readLabelText(t)]); return [r.k, r.p, r.c, r.f, r.fb, r.sg, r.na, r.g]; };
test('label: table layout', () => a.deepEqual(label('Nutrition Facts\nServing size  2/3 cup (55g)\nCalories  230\n% Daily Value*\nTotal Fat 8g  10%\nSaturated Fat 1g  5%\nTrans Fat 0g\nSodium 160mg  7%\nTotal Carbohydrate 37g  13%\nDietary Fiber 4g  14%\nTotal Sugars 12g\nIncludes 10g Added Sugars  20%\nProtein 3g'), [230, 3, 37, 8, 4, 12, 160, 55]));
test('label: g misread as 9 is put right by the daily value and calories', () => a.deepEqual(label('Calories 230\nTotal Fat 89  10%\nSodium 160m9 7%\nTotal Carbohydrate 379  13%\nDietary Fiber 49  14%\nTotal Sugars 129\nProtein 39'), [230, 3, 37, 8, 4, 12, 160, 0]));
test('label: one-line layout, less than, ingredients ignored', () => a.deepEqual(label('Serv. size: 1 Container (18g), Calories 70, Total Fat 0.5g (1% DV), Sat. Fat Og (0% DV), Sodium 95mg (4% DV), Total Carb. 16g (6% DV), Fiber <1g (4% DV), Total Sugars 6g (Incl. 6g Added Sugars, 12% DV), Protein 1g\nINGREDIENTS: SUGAR, SODIUM PHOSPHATE, 2% OR LESS OF SALT'), [70, 1, 16, .5, .5, 6, 95, 18]));
test('label: numbers that do not add up are not called sure', () => { const r = solveLabel([readLabelText('Calories 500\nTotal Fat 2g\nTotal Carbohydrate 5g\nProtein 3g')]); a(!r.fits); a(!r.sure.k); });
test('label: no label, nothing found', () => a.equal(solveLabel([readLabelText('RUFFLES potato chips 28400 00291')]).found, 0));
test('label: two columns uses the first', () => a.equal(label('Calories 150  210\nTotal Fat  0.5g  1%  1g  1%\nSodium  270mg  12%\nTotal Carb.  29g  11%  38g  14%\nDietary Fiber  <1g  2%\nTotal Sugars  5g  14g\nProtein  7g  6%  13g')[0], 150));
