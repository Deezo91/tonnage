/* The coach. Pure logic, no DOM, nothing stored: every review is worked out from the logged workouts,
   so fixing or deleting a workout corrects the advice too. Weights are kg.
   liftState(...)     one exercise: moving up, holding, stalled, slipping
   workoutReview(...) after a workout, once there is enough history
   weekReview(...)    one Monday-to-Sunday week
   A tip is { k: 'good' | 'fix' | 'info', t: title, b: text, ex?: exercise id, todo?: next step, low?: muscle } */
'use strict';
const NEED = 4; /* strength workouts before the coach comments after each one */
const topKg = (e, s) => e.track === 'as' ? -(s.w || 0) : s.w || 0;
const amount = (e, s) => e.track === 't' || e.track === 'dt' ? (e.track === 'dt' && s.d ? s.d : s.t || 0) : s.r || 0;
/* every time an exercise was done, oldest first; interval work and planned light weeks aren't fair to compare */
const histOf = (id, ws) => ws.filter(w => !w.iv).flatMap(w => { const x = w.ex.filter(x => x.exId === id && !(x.sch && x.sch.dl) && work(x).length); return x.length ? [{ w, x: x[0], sets: x.flatMap(work) }] : []; });
const bestSet = (e, l) => l.reduce((a, s) => { const v = q => e.track === 'wr' || e.track === 'br' || e.track === 'as' ? ((e.track === 'wr' ? 0 : 80) + topKg(e, q)) * (1 + amount(e, q) / 30) : amount(e, q) * (1 + topKg(e, q) / 50); return v(s) > v(a) ? s : a; });
const totalAtTop = (e, l) => { const m = Math.max(...l.map(s => topKg(e, s))); return { w: m, n: l.filter(s => topKg(e, s) >= m - .05).reduce((a, s) => a + amount(e, s), 0) }; };
/* a session is progress if any set was never matched before (as heavy, for as many), or more total work at the top weight */
function moved(e, h, i) {
  const old = h.slice(0, i); if (!old.length) return true;
  const os = old.flatMap(q => q.sets), fresh = h[i].sets.some(s => amount(e, s) > 0 && !os.some(o => topKg(e, o) >= topKg(e, s) - .05 && amount(e, o) >= amount(e, s)));
  const t = totalAtTop(e, h[i].sets); return fresh || t.n > 0 && old.every(q => { const o = totalAtTop(e, q.sets); return o.w < t.w - .05 || o.w < t.w + .05 && o.n < t.n; });
}
function liftState(e, h) {
  const n = h.length; if (n < 2) return { s: 'new' };
  const top = i => totalAtTop(e, h[i].sets).w, up = moved(e, h, n - 1);
  if (up) return { s: 'up' };
  const flat = n >= 4 && [1, 2, 3].every(k => !moved(e, h, n - k)), back = n >= 4 && top(n - 1) > top(n - 3) + .05;
  if (flat && !back && !(h[n - 1].x.sch && h[n - 1].x.sch.k === 'pct')) { let k = 3; while (n - k - 1 > 0 && !moved(e, h, n - k - 1)) k++; return { s: 'stall', n: k }; }
  const v = i => { const s = bestSet(e, h[i].sets); return e.track === 'wr' ? s.w * (1 + s.r / 30) : amount(e, s); };
  if (Math.abs(top(n - 1) - top(n - 2)) < .05 || top(n - 1) < top(n - 2)) if (v(n - 1) < v(n - 2) * .94) return { s: 'down' };
  return { s: 'hold' };
}
const med = l => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
/* seconds from one logged set to the next; sets logged all at once say nothing */
function restSeen(l) { const g = []; for (let i = 1; i < l.length; i++) if (l[i].at && l[i - 1].at) g.push((l[i].at - l[i - 1].at) / 1000); return g.length >= 2 && med(g) >= 25 && med(g) < 1200 ? Math.max(0, med(g) - 35) : null; }
const rated = l => l.filter(s => s.rpe > 0), avg = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const inRow = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* what to aim for next time, for lifts a plan isn't already setting */
function nextGoal(e, q, u) {
  if (!q || !['wr', 'br', 'as'].includes(e.track)) return null; const l = q.sets, x = q.x; if (x.sch && x.sch.k === 'pct') return null;
  const m = Math.max(...l.map(s => topKg(e, s))), at = l.filter(s => topKg(e, s) >= m - .05), first = Math.max(...at.map(s => s.r)), low = Math.min(...at.map(s => s.r)); if (!first) return null;
  const hi = x.sch ? x.sch.hi || x.sch.r : x.target ? Math.max(x.target, 1) : first <= 5 ? 5 : first <= 8 ? 8 : first <= 12 ? 12 : first <= 15 ? 15 : first, hard = rated(at).length && avg(rated(at).map(s => s.rpe)) >= 9.7, w = at[0].w;
  const full = at.length === l.length && low >= hi && (!x.sch || at.length >= x.sch.n);
  if (full && hard) return { s: { ...at[0], r: hi }, why: 'Same again. Every rep was there, but it was a grind' };
  if (full) { if (e.track === 'as') return { s: { w: Math.max(0, w - incOf(e, w, u)), r: Math.max(1, hi - 2) }, why: 'You got every rep, so use less help' }; if (e.track === 'br' && !w) return { s: { w: 0, r: hi + 1 }, why: 'You got every rep, so add one' };
    let k = roundW(e, w + incOf(e, w, u), u); if (k <= w) k = w + incOf(e, w, u); return { s: { w: k, r: x.sch && x.sch.k === 'lin' ? hi : hi <= 5 ? hi : Math.max(1, x.sch ? x.sch.r : hi - 2) }, why: `You got ${hi} on every set, so add weight` }; }
  return { s: { ...at[0], r: Math.min(hi, low + 1) }, why: low < hi ? `Get every set to ${hi} before adding weight` : 'Finish every set at this weight before adding more' };
}

/* fixes for a lift that has stopped moving */
function stallFix(e, h, n) {
  const last = h.slice(-3), effs = rated(last.flatMap(q => q.sets)).map(s => s.rpe), sets = avg(last.map(q => q.sets.length)), reps = avg(last.flatMap(q => q.sets).map(s => s.r || 0)), rest = med(last.map(q => restSeen(q.sets)).filter(v => v != null)), iso = ['iso', 'core'].includes(e.move);
  const plan = last[2].x.sch;
  if (plan && plan.k === 'lin') return 'Your plan is on it: it holds the weight, then takes 10% off after 3 misses. Follow the numbers it gives you.';
  if (rest && !iso && rest < 75) return `You’re resting about ${mmss(Math.round(rest / 5) * 5)} between sets. Take 2 to 3 minutes and the reps should come back.`;
  if (effs.length >= 3 && avg(effs) >= 9.3) return 'You’ve been taking sets to the limit. Take 10% off next session, stop 2 reps short, and build back over 2 to 3 weeks.';
  if (effs.length >= 3 && avg(effs) <= 7) return 'You’re stopping with 3 or more reps left. Push your last set to about 1 rep short.';
  if (sets < 2.6) return 'You’re doing about ' + Math.round(sets) + ' sets. Add one more each session for the next 3 weeks.';
  if (e.track === 'wr' && !iso && reps <= 6) return 'Drop about 15% and do sets of 8 to 10 for 3 weeks, then go heavy again.';
  if (e.track === 'wr' && !iso) return 'Add 5 to 10% and do sets of 4 to 6 for 3 weeks, then come back to this range.';
  return n >= 5 ? 'Swap it for a close variation for 4 weeks, then come back to it.' : 'Slow the lowering to 3 seconds and aim for one more rep on your first set.';
}

const lifting = ws => ws.filter(w => !w.iv && w.ex.some(x => work(x).length));
function workoutReview(w, { workouts, exOf, u, effort }) {
  const past = lifting(workouts.filter(q => q.id !== w.id && q.start <= w.start)), upto = [...past, w], ids = [...new Set(w.ex.filter(x => work(x).length).map(x => x.exId))];
  if (w.iv || !ids.length) return { off: true, tips: [], next: [] };
  const need = NEED - upto.length; if (need > 0) return { need, tips: [], next: [] };
  const wins = [], fixes = [], info = [], next = [], st = (e, s) => setText(e, s, u); let known = 0, light = 0;
  for (const id of ids) {
    const e = exOf(id), x = w.ex.find(q => q.exId === id), l = w.ex.filter(q => q.exId === id).flatMap(work), first = fixes.length;
    if (x.sch && x.sch.dl) { light++; continue; }
    const h = histOf(id, upto), q = h[h.length - 1], p = h[h.length - 2], S = liftState(e, h), b = bestSet(e, l), iso = ['iso', 'core'].includes(e.move), r = restSeen(l), eff = rated(l).map(s => s.rpe);
    if (p) known++;
    if (S.s === 'up') { const pb = bestSet(e, p.sets), T = totalAtTop(e, l), O = totalAtTop(e, p.sets); wins.push({ k: 'good', ex: id, z: iso ? 0 : 1, t: `${e.name} moved up`, b: st(e, b) !== st(e, pb) ? `Best set ${st(e, b)}. Last time it was ${st(e, pb)}.` : e.track === 'wr' || e.track === 'br' ? `${T.n} total reps at your top weight, up from ${O.n}.` : 'More total work than last time.' }); }
    if (S.s === 'stall') fixes.push({ k: 'fix', z: iso ? 2 : 4, ex: id, t: `${e.name} is stuck`, b: `No progress in ${S.n} sessions. ${stallFix(e, h, S.n)}` });
    /* fell short of what the plan asked for */
    if (x.sch && fixes.length === first) {
      const miss = e.track === 'wr' && x.sch.k !== 'dbl' ? l.filter(s => s.r < x.sch.r).length : 0, short = x.sch.n - l.length;
      if (miss >= 2 && x.sch.k === 'pct') fixes.push({ k: 'fix', z: 5, ex: id, t: `${e.name} was too heavy`, b: `You missed reps on ${miss} sets. Your best lift is probably set too high. Lower it by about 5% in your plan’s options.` });
      else if (short > 0 && short >= x.sch.n / 3) fixes.push({ k: 'fix', z: 1, ex: id, t: `${e.name} was cut short`, b: `${l.length} of ${x.sch.n} sets logged. If time was the problem, cut small lifts before this one.` });
    }
    if (fixes.length === first && ['wr', 'br'].includes(e.track)) {
      const at = l.filter(s => Math.abs(s.w - l[0].w) < .05), fall = at.length >= 3 && at[0].r >= 6 ? 1 - at[at.length - 1].r / at[0].r : 0;
      if (fall >= .4) fixes.push({ k: 'fix', z: 3, ex: id, t: `${e.name} faded fast`, b: `${at[0].r} reps on the first set, ${at[at.length - 1].r} on the last. ${r != null && r < (iso ? 60 : 105) ? `You rested about ${mmss(Math.round(r / 5) * 5)}. Try ${iso ? '1:30' : '2:30'}.` : 'Stop the first set 1 or 2 reps earlier so the later ones hold up.'}` });
      else if (e.track === 'wr' && !iso && b.r <= 6 && l.length >= 3 && r != null && r < 80) fixes.push({ k: 'fix', z: 2, ex: id, t: `Rest longer on ${e.name}`, b: `About ${mmss(Math.round(r / 5) * 5)} between heavy sets is short. Take 2 to 4 minutes to keep your strength up.` });
      else if (S.s === 'down') fixes.push({ k: 'fix', z: 2, ex: id, t: `${e.name} was down today`, b: `Best set ${st(e, b)}, after ${st(e, bestSet(e, p.sets))} last time. One off day is normal. Repeat the weight next time, and check your sleep and food if it happens again.` });
      else if (eff.length >= 2 && avg(eff) <= 6 && !(x.sch && x.sch.k === 'pct')) fixes.push({ k: 'fix', z: 2, ex: id, t: `${e.name} was too easy`, b: 'You had 4 or more reps left. Go up in weight next time.' });
      else if (eff.length >= 2 && eff.length === l.length && eff.every(v => v >= 10) && !iso) fixes.push({ k: 'fix', z: 1, ex: id, t: `Every set of ${e.name} went to the limit`, b: 'Leave 1 rep in the tank on all but the last set. You’ll recover better and get more reps overall.' });
    }
    if (!w.pg || !x.sch) { const g = h.length >= 2 ? nextGoal(e, q, u) : null; if (g && S.s !== 'stall') next.push({ ex: id, txt: st(e, g.s), why: g.why }); }
  }
  if (light) info.push({ k: 'info', t: 'Light week', b: 'These sets were meant to be easy, so they aren’t judged. Heavier work comes back next week.' });
  if (!known && !light) return { fresh: true, tips: [{ k: 'info', t: 'New exercises today', b: 'This sets your starting numbers. Do them again and I can compare.' }], next: [] };
  fixes.sort((a, b) => b.z - a.z); wins.sort((a, b) => b.z - a.z);
  const more = wins.length - 2; if (more > 0) wins[1].b += ` ${more === 1 ? 'One more lift' : `${more} more lifts`} also went up.`;
  const head = !known ? 'An easy one, as planned.' : wins.length >= known / 2 && wins.length ? `Good session. ${wins.length} of ${many(known, 'lift')} went up.` : wins.length ? `${wins.length} of ${many(known, 'lift')} went up.` : fixes.length ? 'No lifts went up today. Here’s what to change.' : 'You matched last time. Holding steady is fine for a session or two.';
  return { head, tips: [...fixes.slice(0, 2), ...wins.slice(0, 2), ...info], next: next.slice(0, 8) };
}

/* ---------- the week ---------- */
const BIG = { chest: ['chest'], back: ['lats', 'upback'], quads: ['quads'], hams: ['hams'], shoulders: ['sdelt'], biceps: ['biceps'], triceps: ['triceps'] };
const BIGN = { chest: 'chest', back: 'back', quads: 'quads', hams: 'hamstrings', shoulders: 'side delts', biceps: 'biceps', triceps: 'triceps' };
const adj = k => ({ quads: 'quad', hams: 'hamstring', shoulders: 'side delt' })[k] || BIGN[k];
const JOB = { chest: 'fly', back: 'row2', quads: 'le', hams: 'lc', shoulders: 'sd', biceps: 'bi', triceps: 'tri' };
/* working sets per muscle; helper muscles count as half */
function setsBy(ws, exOf) { const c = {}; lifting(ws).forEach(w => w.ex.forEach(x => { const e = exOf(x.exId), n = work(x).length; if (e.track === 'dt' || !n) return; c[e.primary] = (c[e.primary] || 0) + n; e.secondary.forEach(m => { c[m] = (c[m] || 0) + n / 2; }); })); return c; }
const bigSets = c => Object.fromEntries(Object.entries(BIG).map(([k, l]) => [k, Math.max(...l.map(m => c[m] || 0))]));
/* c: { workouts, exOf, u, effort, from, to, weeks: starts of the 4 weeks before (newest first), done: the week is over,
       plan: { per, light, sets: planned sets per muscle } | null, food: { days, p, goalP } | null } */
function weekReview(c) {
  const { workouts, exOf, u, from, to } = c, inn = (a, b) => workouts.filter(w => w.start >= a && w.start < b), ws = inn(from, to), lw = lifting(ws), before = c.weeks.map((a, i) => inn(a, i ? c.weeks[i - 1] : from));
  const upto = workouts.filter(w => w.start < to), tips = [], trained = before.filter(l => l.length), usual = trained.length ? Math.round(avg(trained.map(l => l.length))) : 0, goal = c.plan ? c.plan.per : usual, wins = [], stuck = [], lows = [];
  if (!ws.length) return { n: 0, goal, head: c.done ? 'No workouts logged this week.' : 'Nothing logged yet this week.', tips: c.done && usual ? [{ k: 'fix', t: 'Get one session in', b: 'One short workout this week keeps most of your strength. Start with your main lift.', todo: 'Do one short workout early in the week' }] : [], sets: {} };
  const short = goal && ws.length < goal;
  if (c.done) {
    if (goal && !short) tips.push({ k: 'good', t: `${ws.length} of ${goal} workouts done`, b: c.plan ? 'You did everything your plan asked for.' : 'You kept your usual pace.' });
    if (short) { const often = c.plan && before.length > 1 && !(c.plan.since > c.weeks[1]) && before.slice(0, 2).every(l => l.length && l.length < goal); tips.push({ k: 'fix', t: `${ws.length} of ${goal} workouts done`, b: often ? `That’s 3 weeks in a row under ${goal}. A ${Math.max(2, ws.length)}-day plan you finish beats a ${goal}-day plan you don’t.` : 'Missed sessions are the biggest thing holding back a week. Pick the days ahead of time.', todo: often ? `Rebuild your plan for ${Math.max(2, ws.length)} days` : `Get ${goal} workouts in` }); }
  }
  const ids = [...new Set(lw.flatMap(w => w.ex.filter(x => work(x).length).map(x => x.exId)))]; let seen = 0;
  ids.forEach(id => { const e = exOf(id), h = histOf(id, upto), old = h.filter(q => q.w.start < from), S = liftState(e, h); if (!old.length || h.length === old.length) return; seen++; const iso = ['iso', 'core'].includes(e.move) ? 0 : 1;
    if (h.some((q, i) => q.w.start >= from && moved(e, h, i))) { const b = bestSet(e, h.slice(old.length).flatMap(q => q.sets)), o = bestSet(e, old[old.length - 1].sets); wins.push({ id, z: iso, e, b, o }); }
    if (S.s === 'stall') stuck.push({ id, z: iso, e, h, n: S.n }); });
  wins.sort((a, b) => b.z - a.z); stuck.sort((a, b) => b.z - a.z || b.n - a.n);
  if (wins.length) tips.push({ k: 'good', ex: wins[0].id, t: `${wins.length} of ${many(seen, 'lift')} went up`, b: wins.slice(0, 3).map(({ e, b, o }) => setText(e, b, u) === setText(e, o, u) ? `${e.name}: more total reps at ${setText(e, b, u)}` : `${e.name}: ${setText(e, b, u)}, was ${setText(e, o, u)}`).join('. ') + '.' });
  stuck.slice(0, 2).forEach(s => tips.push({ k: 'fix', ex: s.id, t: `${s.e.name} is stuck`, b: `No progress in ${s.n} sessions. ${stallFix(s.e, s.h, s.n)}`, todo: `Change your approach on ${s.e.name}` }));
  /* muscle balance needs two real weeks, and a light or half-missed week would mislead */
  const now = setsBy(ws, exOf), rec = [ws, ...before.slice(0, 2)].filter(l => lifting(l).length >= 2), light = c.plan && c.plan.light;
  if (c.done && rec.length >= 2 && !light) {
    const m = rec.map(l => bigSets(setsBy(l, exOf))), a = Object.fromEntries(Object.keys(BIG).map(k => [k, avg(m.map(q => q[k]))])), byNeed = Object.keys(BIG).sort((x, y) => a[x] - a[y]);
    byNeed.filter(k => a[k] < 6).forEach(k => lows.push(k)); const top = byNeed[byNeed.length - 1], planned = k => c.plan ? Math.max(...BIG[k].map(q => c.plan.sets[q] || 0)) : 0;
    if (lows.length) { const gap = c.plan ? lows.find(q => planned(q) < 6) : null; if (gap) lows.unshift(...lows.splice(lows.indexOf(gap), 1)); const k = lows[0], ok = planned(k) >= 6; tips.push({ k: 'fix', t: `Not much ${adj(k)} work`, b: `${Math.round(a[k]) ? `About ${many(Math.round(a[k]), 'set')} a week lately` : 'Almost none lately'}. Most people grow best on 10 or more. ${ok ? 'Your plan covers it, so finish its full workouts.' : 'Add 3 sets to two of your workouts.'}${lows.length > 1 ? ` ${inRow(lows.slice(1, 3).map(q => BIGN[q])).replace(/^./, q => q.toUpperCase())} ${lows.length > 2 || BIGN[lows[1]].endsWith('s') ? 'are' : 'is'} low too.` : ''}`, todo: ok ? '' : `Add ${adj(k)} work`, low: ok ? null : k }); }
    if (a[top] > 24) tips.push({ k: 'fix', t: `A lot of ${adj(top)} work`, b: `About ${Math.round(a[top])} sets a week. Past 20 or so, extra sets mostly add tiredness. Cut 3 to 5 of them.`, todo: `Cut 3 to 5 ${adj(top)} sets` });
  }
  const cnt = l => lifting(l).reduce((q, w) => q + w.ex.reduce((b, x) => b + work(x).length, 0), 0), pre = trained.slice(0, 3).map(cnt).filter(Boolean), n = cnt(ws);
  if (pre.length >= 2 && n >= 20 && n > avg(pre) * 1.5) tips.push({ k: 'fix', t: 'Big jump in sets', b: `${n} sets, when you usually do about ${Math.round(avg(pre))}. Build up by 10 to 20% a week so your joints keep pace.`, todo: 'Keep your total sets where they are' });
  const all = lw.flatMap(w => w.ex.filter(x => !(x.sch && x.sch.dl)).flatMap(work)), eff = rated(all).map(s => s.rpe);
  if (c.effort !== 'off' && !light) {
    if (eff.length >= 10 && avg(eff) >= 9.4) tips.push({ k: 'fix', t: 'Nearly every set was all-out', b: 'Stop 1 to 3 reps short on most sets. You’ll keep the results and recover faster.', todo: 'Leave 1 to 3 reps in the tank' });
    else if (eff.length >= 10 && avg(eff) <= 6.3) tips.push({ k: 'fix', t: 'Your sets are too easy', b: 'You’re stopping 4 or so reps early on average. Add weight or reps until you have 1 to 3 left.', todo: 'Push sets to 1 to 3 reps short' });
    else if (c.done && all.length >= 20 && !eff.length && trained.length) tips.push({ k: 'info', t: 'Rate a few sets', b: `Tap ${c.effort === 'rir' ? 'RIR' : 'RPE'} on your hardest sets. Then I can tell whether to push or back off.` });
  }
  if (c.food && c.food.days >= 3 && c.food.goalP) { const f = c.food, ok = f.p >= f.goalP * .9; tips.push(ok ? { k: 'good', t: 'Protein is on target', b: `About ${Math.round(f.p)} g a day over the ${f.days} days you logged.` } : f.p < f.goalP * .8 ? { k: 'fix', t: 'Protein is low', b: `About ${Math.round(f.p)} g a day over the ${f.days} days you logged. Your target is ${Math.round(f.goalP)} g.`, todo: `Eat about ${Math.round((f.goalP - f.p) / 5) * 5} g more protein a day` } : { k: 'info', t: 'Protein is close', b: `About ${Math.round(f.p)} g a day. Your target is ${Math.round(f.goalP)} g.` }); }
  if (light) tips.push({ k: 'info', t: 'This was a light week', b: 'Lower numbers are the point. Expect to feel stronger next week.' });
  const first = !trained.length, head = !c.done ? `${goal ? `${ws.length} of ${goal}` : ws.length} ${(goal || ws.length) === 1 ? 'workout' : 'workouts'} so far.` : first ? 'Your first week is logged. This is the starting point I’ll compare against.' : wins.length && !short ? 'Strong week.' : wins.length ? 'You got stronger, even with a missed session.' : short ? 'A lighter week than planned.' : stuck.length ? 'You showed up. Now a few things need to change.' : 'Steady week.';
  return { n: ws.length, goal, head, tips, sets: now, todo: tips.map(t => t.todo).filter(Boolean).slice(0, 3) };
}
/* where each lift stands: change in estimated best over the last weeks */
function trends(ws, exOf, now) {
  const ids = {}; lifting(ws).forEach(w => w.ex.forEach(x => { if (work(x).length) ids[x.exId] = 1; }));
  return Object.keys(ids).flatMap(id => { const e = exOf(id), h = histOf(id, ws); if (h.length < 3 || h[h.length - 1].w.start < now - 28 * 864e5) return []; const r = h.filter(q => q.w.start > now - 56 * 864e5), v = q => { const s = bestSet(e, q.sets); return e.track === 'wr' ? s.w * (1 + s.r / 30) : e.track === 'as' ? null : e.track === 'br' ? (80 + s.w) * (1 + s.r / 30) : amount(e, s); }, a = r.length > 1 ? v(r[0]) : 0, b = v(h[h.length - 1]); return [{ id, n: h.length, s: liftState(e, h).s, pct: a && b != null ? Math.round((b / a - 1) * 100) : null, z: ['iso', 'core'].includes(e.move) ? 0 : 1 }]; }).sort((a, b) => b.z - a.z || b.n - a.n);
}
if (typeof module !== 'undefined') module.exports = { bestSet, NEED, JOB, BIGN, histOf, liftState, nextGoal, workoutReview, weekReview, trends, setsBy, restSeen };
