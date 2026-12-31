/* Training plans. Pure logic, no DOM.
   buildProgram(answers) → a plan with editable days. planAt(plan, week, day, ctx) → what to do in one
   session. Weights are worked out from the logged workouts each time, never stored, so editing or
   deleting a workout corrects the plan by itself. Weights are kg, like everywhere else.
   A day is { name, ex: [slot] } or { name, hiit }. A slot is { exId, sch, sets, lo, hi, rest, main }.
   sch: pct  % of training max, changes every week     lin  same weight until every rep is done, then add
        dbl  reps climb inside a range, then weight goes up                                          */
'use strict';
const STYLES = {
  pl: { name: 'Powerlifting', sub: 'Squat, bench and deadlift. Heavy sets of 1 to 5, long rests.', days: [3, 4], weeks: [4, 8, 12], about: 'Loads are a percentage of your training max, which is 90% of your best single. Every 4th week is lighter. Plans of 8 weeks or more peak and end with a test week.' },
  pb: { name: 'Powerbuilding', sub: 'One heavy lift first, then muscle-building work.', days: [3, 4, 5], weeks: [4, 8, 12], about: 'The heavy lift runs 5s, 4s, 3s, then a light week. Your training max goes up every 4 weeks.' },
  bb: { name: 'Bodybuilding', sub: 'Sets of 6 to 15, stopping 1 to 3 reps short.', days: [3, 4, 5, 6], weeks: [4, 8, 12], about: 'Sets get closer to failure for 3 weeks, then a light week. When you reach the top of the rep range on every set, the weight goes up.' },
  s5: { name: '5x5', sub: 'Five sets of five. Add weight every time you make it.', days: [2, 3], weeks: [8, 12], about: 'Two workouts that take turns. Get all your reps and the weight goes up next time. Miss 3 times in a row and it drops 10%.' },
  gvt: { name: 'German Volume', sub: 'Ten sets of ten at one weight, short rests.', days: [3, 4], weeks: [4, 6], about: 'About 60% of your 1RM for 10 sets of 10, resting 75 seconds. The weight stays put until you get all 100 reps.' },
  ppl: { name: 'Push Pull Legs', sub: 'Pressing, pulling and legs on separate days.', days: [3, 4, 5, 6], weeks: [4, 8, 12], about: 'A mix of strength and muscle work. Every 4th week is lighter.' },
  ul: { name: 'Upper Lower', sub: 'Upper body one day, lower the next.', days: [2, 3, 4, 5], weeks: [4, 8, 12], about: 'Hits every muscle about twice a week on 4 days. Every 4th week is lighter.' },
  fb: { name: 'Full Body', sub: 'Everything each session. Great for 2 to 3 days.', days: [2, 3, 4], weeks: [4, 8, 12], about: 'A squat or hinge, a push and a pull every time, then smaller lifts. Every 4th week is lighter.' },
  hiit: { name: 'HIIT', sub: 'EMOM, AMRAP, Tabata and circuits, timer built in.', days: [2, 3, 4, 5], weeks: [4, 6, 8], about: 'Short, hard intervals. The timer runs the whole session. Work gets longer for 3 weeks, then an easy week.' },
  custom: { name: 'Custom', sub: 'Empty days you fill in, or copy from your routines.', days: [1, 2, 3, 4, 5, 6, 7], weeks: [4, 6, 8, 12], about: 'Your own days. When every set reaches the top of its rep range, the weight goes up.' }
};
const LEVELS = [['new', 'New to lifting', 'Under a year of steady training'], ['mid', 'Intermediate', 'One to three years'], ['adv', 'Advanced', 'More than three years']];
const GEAR = { bb: 'Barbell and rack', db: 'Dumbbells', bn: 'Bench', mc: 'Machines', cb: 'Cables', sm: 'Smith machine', bar: 'Pull-up bar', kb: 'Kettlebells', tb: 'Trap bar', bd: 'Bands', cd: 'Cardio machines', ot: 'Box, rope, med ball' };
const GEAR_SETS = [['gym', 'Full gym', Object.keys(GEAR)], ['garage', 'Home gym', ['bb', 'db', 'bn', 'bar']], ['dbs', 'Dumbbells', ['db', 'bn']], ['none', 'Bodyweight only', []]];
const INJURIES = { shoulder: 'Shoulder', elbow: 'Elbow', wrist: 'Wrist', back: 'Lower back', hip: 'Hip', knee: 'Knee', ankle: 'Ankle', neck: 'Neck' };
const AVOID = Object.fromEntries(Object.entries({
  shoulder: 'barbell-bench-press incline-barbell-bench-press paused-bench-press decline-barbell-bench-press smith-machine-bench-press smith-machine-incline-press barbell-overhead-press push-press seated-barbell-press seated-dumbbell-shoulder-press standing-dumbbell-press arnold-press machine-shoulder-press smith-machine-shoulder-press pike-push-up handstand-push-up upright-row chest-dip assisted-dip triceps-dip bench-dip dumbbell-fly incline-dumbbell-fly low-bar-squat overhead-cable-extension overhead-dumbbell-extension dumbbell-thruster barbell-thruster dumbbell-snatch power-snatch clean-and-jerk power-clean hang-clean overhead-carry turkish-get-up wall-ball battle-ropes pull-up medicine-ball-slam deficit-push-up',
  elbow: 'close-grip-bench-press floor-press skull-crusher jm-press triceps-dip bench-dip chest-dip assisted-dip diamond-push-up overhead-dumbbell-extension barbell-curl reverse-curl preacher-curl machine-preacher-curl spider-curl pull-up chin-up handstand-push-up',
  wrist: 'push-up deficit-push-up diamond-push-up pike-push-up handstand-push-up front-squat barbell-curl reverse-curl wrist-curl reverse-wrist-curl ab-wheel-rollout power-clean hang-clean clean-and-jerk power-snatch barbell-thruster dumbbell-thruster burpee mountain-climber bench-dip turkish-get-up',
  back: 'barbell-back-squat low-bar-squat paused-squat front-squat box-squat zercher-squat conventional-deadlift sumo-deadlift trap-bar-deadlift romanian-deadlift dumbbell-romanian-deadlift stiff-leg-deadlift deficit-deadlift rack-pull single-leg-romanian-deadlift good-morning back-extension kettlebell-swing barbell-row pendlay-row underhand-barbell-row t-bar-row meadows-row barbell-lunge push-press power-clean hang-clean clean-and-jerk power-snatch dumbbell-snatch barbell-thruster dumbbell-thruster russian-twist decline-sit-up v-up dumbbell-side-bend cable-woodchop burpee box-jump medicine-ball-slam wall-ball rowing-machine',
  hip: 'barbell-back-squat low-bar-squat paused-squat front-squat zercher-squat sumo-deadlift deficit-deadlift bulgarian-split-squat walking-lunge barbell-lunge pistol-squat step-up copenhagen-plank hip-adduction-machine hanging-leg-raise hanging-knee-raise captain-s-chair-leg-raise box-jump burpee mountain-climber v-up',
  knee: 'barbell-back-squat low-bar-squat paused-squat front-squat zercher-squat goblet-squat smith-machine-squat hack-squat pendulum-squat belt-squat leg-extension sissy-squat pistol-squat bodyweight-squat walking-lunge reverse-lunge barbell-lunge bulgarian-split-squat split-squat step-up box-jump burpee jumping-jack jump-rope wall-ball barbell-thruster dumbbell-thruster clean-and-jerk mountain-climber',
  ankle: 'box-jump burpee jumping-jack jump-rope walking-lunge reverse-lunge barbell-lunge bulgarian-split-squat split-squat step-up pistol-squat single-leg-calf-raise standing-calf-raise mountain-climber single-leg-romanian-deadlift clean-and-jerk wall-ball',
  neck: 'barbell-shrug dumbbell-shrug trap-bar-shrug upright-row handstand-push-up decline-sit-up bicycle-crunch barbell-overhead-press push-press low-bar-squat'
}).map(([k, v]) => [k, new Set(v.split(' '))]));
/* gear beyond the exercise's own equipment type; [] means nothing is needed */
const NEEDS = {}; Object.entries({
  bn: 'dumbbell-bench-press incline-dumbbell-press decline-dumbbell-press dumbbell-fly incline-dumbbell-fly seated-dumbbell-shoulder-press chest-supported-row incline-dumbbell-curl barbell-bench-press incline-barbell-bench-press close-grip-bench-press paused-bench-press skull-crusher step-up bulgarian-split-squat barbell-hip-thrust preacher-curl spider-curl decline-sit-up single-leg-hip-thrust bench-dip concentration-curl',
  bar: 'pull-up chin-up neutral-grip-pull-up hanging-leg-raise hanging-knee-raise dead-hang chest-dip triceps-dip inverted-row',
  no: 'reverse-lunge split-squat'
}).forEach(([g, l]) => l.split(' ').forEach(id => { NEEDS[id] = g; }));
const EQ_GEAR = { ez: 'bb', pl: 'bb' };
/* ones a newcomer should reach later */
const HARD = new Set('front-squat paused-squat pistol-squat sissy-squat nordic-curl glute-ham-raise handstand-push-up pull-up chin-up hanging-leg-raise ab-wheel-rollout copenhagen-plank power-clean dumbbell-snatch turkish-get-up deficit-push-up dumbbell-thruster burpee v-up hollow-hold paused-bench-press pike-push-up skull-crusher'.split(' '));
/* best choice first for each job */
const POOL = Object.fromEntries(Object.entries({
  sq: 'barbell-back-squat box-squat front-squat smith-machine-squat hack-squat leg-press belt-squat goblet-squat bulgarian-split-squat split-squat bodyweight-squat machine-hip-thrust barbell-hip-thrust single-leg-hip-thrust glute-bridge',
  sq2: 'paused-squat front-squat leg-press hack-squat goblet-squat bulgarian-split-squat belt-squat box-squat split-squat reverse-lunge bodyweight-squat machine-hip-thrust single-leg-hip-thrust glute-bridge',
  lg: 'leg-press hack-squat pendulum-squat front-squat goblet-squat bulgarian-split-squat split-squat bodyweight-squat single-leg-hip-thrust glute-bridge',
  lu: 'bulgarian-split-squat reverse-lunge walking-lunge split-squat step-up leg-press pistol-squat hip-abduction-machine single-leg-hip-thrust glute-bridge',
  dl: 'conventional-deadlift trap-bar-deadlift sumo-deadlift romanian-deadlift dumbbell-romanian-deadlift barbell-hip-thrust machine-hip-thrust cable-pull-through kettlebell-swing single-leg-hip-thrust glute-bridge',
  dl2: 'romanian-deadlift dumbbell-romanian-deadlift stiff-leg-deadlift barbell-hip-thrust machine-hip-thrust cable-pull-through back-extension single-leg-romanian-deadlift kettlebell-swing single-leg-hip-thrust glute-bridge',
  gl: 'barbell-hip-thrust machine-hip-thrust cable-pull-through reverse-hyperextension single-leg-hip-thrust glute-bridge hip-abduction-machine',
  bp: 'barbell-bench-press dumbbell-bench-press machine-chest-press smith-machine-bench-press floor-press push-up seated-cable-fly',
  bp2: 'close-grip-bench-press paused-bench-press dumbbell-bench-press machine-chest-press push-up floor-press seated-cable-fly',
  inc: 'incline-dumbbell-press incline-barbell-bench-press incline-machine-press smith-machine-incline-press low-to-high-cable-fly machine-chest-press deficit-push-up push-up',
  fly: 'seated-cable-fly pec-deck cable-crossover dumbbell-fly incline-dumbbell-fly deficit-push-up push-up',
  ohp: 'barbell-overhead-press seated-dumbbell-shoulder-press standing-dumbbell-press machine-shoulder-press smith-machine-shoulder-press landmine-press pike-push-up cable-lateral-raise dumbbell-lateral-raise',
  shp: 'seated-dumbbell-shoulder-press machine-shoulder-press standing-dumbbell-press barbell-overhead-press smith-machine-shoulder-press landmine-press pike-push-up cable-lateral-raise dumbbell-lateral-raise',
  row: 'barbell-row chest-supported-row seated-cable-row one-arm-dumbbell-row machine-row inverted-row band-pull-apart',
  row2: 'chest-supported-row seated-cable-row machine-row one-arm-dumbbell-row t-bar-row wide-grip-cable-row inverted-row band-pull-apart',
  vp: 'lat-pulldown pull-up assisted-pull-up machine-pulldown chin-up single-arm-lat-pulldown one-arm-dumbbell-row straight-arm-pulldown underhand-barbell-row',
  vp2: 'neutral-grip-pull-up close-grip-pulldown single-arm-lat-pulldown reverse-grip-pulldown machine-pulldown chin-up high-row-machine one-arm-dumbbell-row underhand-barbell-row',
  sd: 'cable-lateral-raise dumbbell-lateral-raise machine-lateral-raise leaning-lateral-raise',
  rd: 'face-pull reverse-pec-deck cable-rear-delt-fly rear-delt-fly band-pull-apart',
  bi: 'ez-bar-curl dumbbell-curl cable-curl barbell-curl hammer-curl machine-preacher-curl chin-up',
  bi2: 'incline-dumbbell-curl hammer-curl bayesian-cable-curl preacher-curl concentration-curl cable-curl dumbbell-curl',
  tri: 'rope-pushdown triceps-pushdown skull-crusher overhead-dumbbell-extension machine-triceps-extension triceps-kickback diamond-push-up bench-dip',
  tri2: 'overhead-cable-extension overhead-dumbbell-extension skull-crusher machine-triceps-extension triceps-pushdown triceps-kickback bench-dip diamond-push-up',
  lc: 'seated-leg-curl lying-leg-curl nordic-curl single-leg-romanian-deadlift single-leg-hip-thrust glute-bridge',
  le: 'leg-extension sissy-squat split-squat bodyweight-squat',
  ca: 'standing-calf-raise seated-calf-raise leg-press-calf-raise single-leg-calf-raise tibialis-raise',
  ab: 'cable-crunch hanging-leg-raise machine-crunch hanging-knee-raise decline-sit-up bicycle-crunch dead-bug plank',
  ab2: 'plank side-plank ab-wheel-rollout pallof-press dead-bug hollow-hold'
}).map(([k, v]) => [k, v.split(' ')]));
/* job:role, most important first. Roles: M heavy % · V lighter % · L linear 5x5 · D one set of 5 · G 10x10 · P main in a range · C compound · I small lift */
const DAYS = {
  pl: { 3: ['Squat|sq:M bp2:S row:C lu:C ab:I', 'Bench|bp:M dl2:S vp:C inc:C tri:I', 'Deadlift|dl:M sq2:S shp:C row2:C ab2:I bi:I'], 4: ['Squat|sq:M sq2:S lc:I ab:I ca:I', 'Bench|bp:M row:C inc:C tri:I rd:I', 'Deadlift|dl:M vp:C lu:C ab2:I bi:I', 'Bench volume|bp:V shp:C row2:C sd:I tri2:I'] },
  pb: { 3: ['Squat and legs|sq:M dl2:C le:I lc:I ca:I ab:I', 'Bench and upper|bp:M row:C shp:C sd:I tri:I bi:I', 'Deadlift and back|dl:M vp:C lg:C row2:C rd:I bi2:I'], 4: ['Squat and legs|sq:M dl2:C le:I lc:I ca:I ab:I', 'Bench and upper|bp:M row:C inc:C sd:I tri:I bi:I', 'Deadlift and back|dl:M lg:C vp:C row2:C bi2:I ab2:I', 'Press and arms|ohp:M vp2:C fly:I sd:I tri2:I bi2:I rd:I'], 5: ['Squat and legs|sq:M dl2:C le:I lc:I ca:I ab:I', 'Bench and chest|bp:M inc:C fly:I sd:I tri:I', 'Deadlift and back|dl:M vp:C row:C rd:I bi:I', 'Press and shoulders|ohp:M sd:I rd:I tri2:I ab2:I', 'Arms and back|row2:C vp2:C bi2:I tri:I bi:I tri2:I'] },
  bb: { 3: ['Push|bp:P inc:C shp:C sd:I tri:I fly:I tri2:I', 'Pull|vp:P row:C row2:C rd:I bi:I bi2:I', 'Legs|sq:P dl2:C lg:C lc:I ca:I le:I ab:I'], 4: ['Upper A|bp:P row:C shp:C vp:C sd:I tri:I bi:I', 'Lower A|sq:P dl2:C le:I lc:I ca:I ab:I', 'Upper B|vp2:P inc:C row2:C fly:I sd:I bi2:I tri2:I rd:I', 'Lower B|lg:P gl:C lu:C lc:I ca:I ab2:I'], 5: ['Upper|bp:P row:C shp:C vp:C bi:I tri:I', 'Lower|sq:P dl2:C le:I lc:I ca:I ab:I', 'Push|inc:P bp2:C fly:I sd:I tri2:I tri:I', 'Pull|vp2:P row2:C rd:I bi2:I bi:I', 'Legs|lg:P gl:C lu:C lc:I ca:I ab2:I'], 6: ['Push A|bp:P shp:C inc:C sd:I tri:I', 'Pull A|row:P vp:C rd:I bi:I bi2:I', 'Legs A|sq:P dl2:C le:I lc:I ca:I ab:I', 'Push B|inc:P bp2:C fly:I sd:I tri2:I', 'Pull B|vp2:P row2:C rd:I bi2:I bi:I', 'Legs B|lg:P gl:C lu:C lc:I ca:I ab2:I'] },
  s5: { 0: ['Workout A|sq:L bp:L row:L ab:I tri:I', 'Workout B|sq:L ohp:L dl:D vp:I bi:I'] },
  gvt: { 3: ['Chest and back|bp:G row:G fly:I vp:I', 'Legs|sq:G lc:G ca:I ab:I', 'Shoulders and arms|shp:G bi:G tri:I sd:I'], 4: ['Chest|bp:G fly:I tri:I ab:I', 'Legs|sq:G lc:I ca:I le:I', 'Back|row:G vp:I bi:I rd:I', 'Shoulders|shp:G sd:I tri2:I bi2:I'] },
  ppl: { 0: ['Push A|bp:P shp:C inc:C sd:I tri:I', 'Pull A|row:P vp:C row2:C rd:I bi:I', 'Legs A|sq:P dl2:C lg:C lc:I ca:I ab:I', 'Push B|ohp:P inc:C bp2:C sd:I tri2:I', 'Pull B|vp2:P row2:C rd:I bi2:I bi:I', 'Legs B|dl:P lg:C lu:C le:I ca:I ab2:I'] },
  ul: { 0: ['Upper A|bp:P row:P shp:C vp:C sd:I tri:I bi:I', 'Lower A|sq:P dl2:C lg:C lc:I ca:I ab:I', 'Upper B|ohp:P vp2:P inc:C row2:C rd:I bi2:I tri2:I', 'Lower B|dl:P lg:C lu:C le:I ca:I ab2:I'] },
  fb: { 0: ['Full Body A|sq:P bp:P row:C sd:I ab:I bi:I tri:I', 'Full Body B|dl:P ohp:P vp:C lg:C tri:I ca:I', 'Full Body C|lg:P inc:P row2:C dl2:C bi:I ab2:I'] }
};
const REST = { pl: { M: 240, V: 180, S: 180, C: 120, I: 90 }, pb: { M: 210, C: 120, I: 75 }, bb: { P: 120, C: 120, I: 75 }, s5: { L: 180, D: 180, I: 90 }, gvt: { G: 75, I: 60 } }, REST0 = { P: 150, C: 120, I: 75 };
const RANGE = { pl: { S: [3, 5], C: [6, 10], I: [10, 15] }, pb: { C: [8, 12], I: [10, 15] }, bb: { P: [6, 10], C: [8, 12], I: [10, 15] }, s5: { I: [8, 12] }, gvt: { I: [10, 12] } }, RANGE0 = { P: [5, 8], C: [8, 12], I: [10, 15] };
const SETS = { new: { P: 3, C: 3, I: 2, S: 3 }, mid: { P: 4, C: 3, I: 3, S: 4 }, adv: { P: 4, C: 4, I: 3, S: 4 } };

const FILL = 'glute-bridge bodyweight-squat push-up single-leg-hip-thrust dead-bug plank side-plank bicycle-crunch tibialis-raise'.split(' ');
/* how the sets are set up. Per role: sets, lowest reps, highest reps, rest */
const FOCUS = {
  auto: { name: 'Recommended', sub: 'The usual mix for this kind of plan' },
  power: { name: 'Power', sub: 'Heavy weight, 3 to 5 reps on the main lifts, about 3 minutes rest', P: [5, 3, 5, 180], C: [4, 5, 8, 150], I: [3, 8, 12, 90] },
  size: { name: 'Bodybuilding', sub: 'Medium weight, 6 to 12 reps, up to 2 minutes rest', P: [4, 6, 10, 120], C: [3, 8, 12, 105], I: [3, 10, 15, 75] },
  volume: { name: 'Volume', sub: 'Lighter weight, more sets, 8 to 20 reps, short rests', P: [5, 8, 12, 90], C: [4, 10, 15, 75], I: [4, 12, 20, 45] }
};
/* 5x5, German Volume and intervals are defined by their sets, so there's nothing to choose */
const canFocus = style => !['s5', 'gvt', 'hiit'].includes(style);
function focusSlot(f, role, level) { const r = (FOCUS[f] || {})[role === 'S' ? 'C' : role]; if (!r) return null; const b = level === 'new'; return { sets: Math.max(2, r[0] - (b ? 1 : 0)), lo: b && r[1] < 5 ? 5 : r[1], hi: b && r[1] < 5 ? 6 : r[2], rest: r[3] }; }
const roleOf = (s, e) => s.main ? 'P' : ['iso', 'core'].includes(e.move) ? 'I' : 'C';
/* change a plan that already exists. Lifts run by percentage or fixed reps, holds and cardio stay as they are */
function refocus(p, f, exOf = libEx) {
  const c = JSON.parse(JSON.stringify(p)), level = p.ans.level; c.ans.focus = f;
  const base = f === 'auto' && p.style !== 'custom' ? { P: [...[SETS[level].P], ...({ ...RANGE0, ...RANGE[p.style] }).P, ({ ...REST0, ...REST[p.style] }).P], C: [SETS[level].C, ...({ ...RANGE0, ...RANGE[p.style] }).C, ({ ...REST0, ...REST[p.style] }).C], I: [SETS[level].I, ...({ ...RANGE0, ...RANGE[p.style] }).I, ({ ...REST0, ...REST[p.style] }).I] } : null;
  c.days.forEach(d => (d.ex || []).forEach(s => {
    const e = exOf(s.exId); if (s.sch !== 'dbl' || e.track === 't' || e.track === 'dt') return;
    const role = roleOf(s, e), r = base ? { sets: base[role][0], lo: base[role][1], hi: base[role][2], rest: base[role][3] } : focusSlot(f, role, level); if (!r) return;
    Object.assign(s, r); if (e.track === 'br' && !['vpull', 'vpush'].includes(e.move) && s.hi < 15) { s.lo = 10; s.hi = 15; }
  }));
  return c;
}
const libEx = id => LIBRARY.find(e => e.id === id) || null;
const has = (id, gear) => { const e = libEx(id); if (!e) return false; const n = NEEDS[id]; if (n === 'no') return true; if (n && !gear.includes(n)) return false; const q = EQ_GEAR[e.equip] || e.equip; return q === 'bw' || gear.includes(q); };
const safe = (id, inj) => !inj.some(k => AVOID[k] && AVOID[k].has(id));
/* the first exercise in the pool that suits this person; keep = fine to repeat on other days */
function choose(job, a, day, all, keep) {
  let l = POOL[job].filter(id => has(id, a.gear) && !day.has(id));
  if (a.level === 'new') l = [...l.filter(id => !HARD.has(id)), ...l.filter(id => HARD.has(id))];
  const ok = l.filter(id => safe(id, a.inj)), first = l[0], got = keep ? ok[0] : ok.find(id => !all.has(id)) || ok[0];
  return { id: got || null, was: first && got && first !== got && !safe(first, a.inj) ? first : null, hurt: !!first && !got };
}
const slotSecs = s => { const e = libEx(s.exId), n = s.sets; return 60 + (e && e.track === 'dt' ? n * s.hi : n * ((e && e.track === 't' ? s.hi : 40) + s.rest)); };
const dayMins = ex => 5 + ex.reduce((a, s) => a + slotSecs(s), 0) / 60;

function cleanAnswers(a) {
  const S = STYLES[a.style] ? a.style : 'fb', D = STYLES[S], near = (l, v) => l.reduce((b, x) => Math.abs(x - v) < Math.abs(b - v) ? x : b);
  const lens = S === 'hiit' ? [15, 20, 30, 45] : [30, 45, 60, 75, 90];
  return { style: S, focus: canFocus(S) && FOCUS[a.focus] ? a.focus : 'auto', level: LEVELS.some(l => l[0] === a.level) ? a.level : 'mid', days: near(D.days, Number(a.days) || 3), weeks: near(D.weeks, Number(a.weeks) || 8), len: near(lens, Number(a.len) || (S === 'hiit' ? 20 : 60)),
    gear: (Array.isArray(a.gear) ? a.gear : Object.keys(GEAR)).filter(g => GEAR[g]), inj: (Array.isArray(a.inj) ? a.inj : []).filter(g => INJURIES[g]) };
}
function buildProgram(a0) {
  const a = cleanAnswers(a0), S = a.style, notes = [], out = { name: STYLES[S].name, style: S, weeks: a.weeks, per: a.days, ans: a, days: [], notes, skip: [], rm: {} };
  if (S === 'custom') { out.days = Array.from({ length: a.days }, (_, i) => ({ name: 'Day ' + (i + 1), ex: [] })); return out; }
  if (S === 'hiit') { out.days = hiitDays(a, notes); return out; }
  const tpl = DAYS[S][a.days] || DAYS[S][0], all = new Set(), swaps = new Map(), gone = new Set(), hurt = new Set(); let thin = false; const R = { ...REST0, ...REST[S] }, G = { ...RANGE0, ...RANGE[S] };
  if (['pl', 's5', 'pb'].includes(S) && !a.gear.includes('bb')) notes.push(`${STYLES[S].name} is built around a barbell. Without one, this uses the closest lifts you can do.`);
  tpl.forEach(t => {
    const [name, jobs] = t.split('|'), day = new Set(), ex = [];
    jobs.split(' ').forEach((j, n) => {
      const [job, role] = j.split(':'), main = 'MVLDGP'.includes(role), c = choose(job, a, day, all, 'MVLD'.includes(role));
      if (!c.id) { (c.hurt ? hurt : gone).add(job); return; }
      const e = libEx(c.id), hold = e.track === 't', small = SETS[a.level][role] || 3;
      let s = { exId: c.id, sch: 'dbl', sets: small, lo: (G[role] || [8, 12])[0], hi: (G[role] || [8, 12])[1], rest: R[role] || 120, main };
      Object.assign(s, focusSlot(a.focus, role, a.level));
      if (role === 'M' || role === 'V') s = { ...s, sch: 'pct', off: role === 'V' ? 8 : 0, sets: 5, lo: 5, hi: 5 };
      if (role === 'L') s = { ...s, sch: 'lin', sets: 5, lo: 5, hi: 5 };
      if (role === 'D') s = { ...s, sch: 'lin', sets: e.move === 'hinge' && e.equip !== 'bw' ? 1 : 3, lo: 5, hi: 5 };
      if (role === 'G') s = { ...s, sch: 'lin', sets: 10, lo: 10, hi: 10 };
      /* percentages and fixed reps need a weight to change; bodyweight moves climb in reps instead */
      if (e.track !== 'wr' && s.sch !== 'dbl') s = { ...s, sch: 'dbl', sets: role === 'G' ? 10 : 4, lo: role === 'G' ? 6 : 5, hi: role === 'G' ? 10 : 12, off: 0 };
      /* floor and push-up style moves need more reps to be worth it */
      if (e.track === 'br' && !['vpull', 'vpush'].includes(e.move) && s.hi < 15) { s.lo = 10; s.hi = 15; }
      if (hold) Object.assign(s, { sch: 'dbl', lo: 30, hi: 60, rest: 60 });
      if (n && dayMins([...ex, s]) > a.len) { if (role === 'G' || !['C', 'I', 'S', 'P'].includes(role)) { if (role === 'G') return; } else { s.sets = Math.max(2, s.sets - 1); if (dayMins([...ex, s]) > a.len) return; } }
      day.add(c.id); all.add(c.id); if (c.was) swaps.set(c.was, c.id); ex.push(s);
    });
    /* a bare day still gets something useful */
    if (ex.length < 2) for (const id of FILL) { if (ex.length > 2) break; if (day.has(id) || !has(id, a.gear) || !safe(id, a.inj)) continue; const hold = libEx(id).track === 't', s = { exId: id, sch: 'dbl', sets: 3, lo: hold ? 30 : 10, hi: hold ? 60 : 15, rest: 60, main: false }; if (ex.length && dayMins([...ex, s]) > a.len) continue; day.add(id); all.add(id); ex.push(s); thin = true; }
    out.days.push({ name, ex });
  });
  swaps.forEach((to, from) => notes.push(`${libEx(to).name} replaces ${libEx(from).name} because of what you’re working around.`));
  const pull = ['row', 'row2', 'vp', 'vp2']; if (pull.some(j => gone.has(j)) && !out.days.some(d => d.ex.some(s => ['lats', 'upback'].includes(libEx(s.exId).primary)))) notes.push('There’s nothing here for your back, because rows and pulldowns need equipment. A doorway pull-up bar or a pair of dumbbells fixes that.');
  if (hurt.size) notes.push('A few exercises were left out because nothing safe fit what you’re working around.');
  if (thin) notes.push('With this equipment some days are thin, so they were filled with floor work.');
  const long = out.days.filter(d => dayMins(d.ex) > a.len + 5); if (long.length) notes.push(`${long.map(d => d.name).join(' and ')} may run about ${Math.round(Math.max(...long.map(d => dayMins(d.ex))) / 5) * 5} minutes. The main lifts need the rest time.`);
  return out;
}
/* weekly sets per muscle; helper muscles count as half a set */
function weeklySets(p, exOf = libEx) {
  const c = {}; if (!p.days.length) return [];
  p.days.forEach(d => (d.ex || []).forEach(s => { const e = exOf(s.exId); if (!e || e.track === 'dt') return; const k = s.sets * p.per / p.days.length; c[e.primary] = (c[e.primary] || 0) + k; e.secondary.forEach(m => { c[m] = (c[m] || 0) + k / 2; }); }));
  return Object.entries(c).map(([m, n]) => [m, Math.round(n)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
}

/* ---------- weeks ---------- */
const PCT = {
  pl4: [[5, 5, 82], [5, 3, 90], [4, 2, 96], [3, 5, 65]],
  pl8: [[5, 5, 82], [5, 4, 86], [5, 3, 90], [3, 5, 65], [4, 3, 93], [4, 2, 97], [3, 1, 103], 'test'],
  pl12: [[5, 5, 80], [5, 5, 83], [5, 5, 86], [3, 5, 65], [5, 3, 88], [5, 3, 91], [4, 3, 94], [3, 5, 65], [4, 2, 97], [3, 2, 100], [3, 1, 104], 'test'],
  pb: [[4, 5, 82], [4, 4, 87], [4, 3, 92], [3, 5, 65]]
};
const cyc = p => ['pl', 'pb', 'bb', 'ppl', 'ul', 'fb', 'hiit'].includes(p.style);
const isTest = (p, w) => p.style === 'pl' && p.weeks >= 8 && w === p.weeks - 1;
const isLight = (p, w) => cyc(p) && w % 4 === 3 && !isTest(p, w);
const weekKind = (p, w) => isTest(p, w) ? 'Test week' : isLight(p, w) ? 'Light week' : p.style === 'pl' ? (w >= p.weeks - 4 && p.weeks >= 8 ? 'Peaking' : 'Building') : '';
const pctRow = (p, w) => p.style === 'pl' ? PCT[p.weeks >= 12 ? 'pl12' : p.weeks >= 8 ? 'pl8' : 'pl4'][Math.min(w, p.weeks >= 12 ? 11 : p.weeks >= 8 ? 7 : 3)] : PCT.pb[w % 4];
const rirFor = (p, w) => p.style === 'custom' ? null : isLight(p, w) || isTest(p, w) ? 4 : !cyc(p) ? 2 : p.ans.level === 'new' ? [3, 2, 2][w % 4] : [3, 2, 1][w % 4];

/* ---------- where am I ---------- */
const sessions = (p, ws) => ws.filter(w => w.pg && w.pg.id === p.id);
function place(p, ws) {
  const did = new Map(sessions(p, ws).map(w => [w.pg.w + '-' + w.pg.d, w])), sk = new Set(p.skip.map(s => s.join('-')));
  const state = (w, d) => did.has(w + '-' + d) ? 'done' : sk.has(w + '-' + d) ? 'skip' : '';
  let next = null, n = 0; for (let w = 0; w < p.weeks; w++) for (let d = 0; d < p.per; d++) { if (state(w, d)) n++; else if (!next) next = { w, d }; }
  return { did, state, next, n, total: p.weeks * p.per };
}
const tplIx = (p, w, d) => (w * p.per + d) % p.days.length;

/* ---------- weights ---------- */
const lower = e => ['quads', 'hams', 'glutes', 'lowback'].includes(e.primary);
function incOf(e, w, u) { const L = 2.2046226218; if (u === 'kg') return e.move === 'hinge' && e.equip === 'bb' ? 5 : 2.5; return (e.equip === 'db' && w * L < 29.9 ? 2.5 : e.move === 'hinge' && (e.equip === 'bb' || e.equip === 'tb') ? 10 : 5) / L; }
function roundW(e, w, u, floor) { const L = 2.2046226218, x = u === 'lb' ? w * L : w, st = u === 'kg' ? 2.5 : e.equip === 'db' && x <= 30 ? 2.5 : 5, n = Math.max(st, (floor ? Math.floor(x / st + 1e-6) : Math.round(x / st)) * st); return u === 'lb' ? n / L : n; }
const work = x => x.sets.filter(s => s.done && s.type !== 'warm' && s.type !== 'drop');
const setE1 = s => s.w > 0 && s.r > 0 ? s.w * (1 + (s.r + (s.rpe ? 10 - s.rpe : 0)) / 30) : 0;
/* best single: what they told us, else the first time they did it in this plan */
function maxOf(p, exId, ws) {
  if (p.rm[exId]) return p.rm[exId];
  for (const w of sessions(p, ws)) for (const x of w.ex) if (x.exId === exId && x.sch) { const m = Math.max(0, ...work(x).map(setE1)); if (m) return m; }
  return 0;
}
/* replay every session of a "same weight until done" lift */
function linear(p, s, e, ws, u) {
  const m = p.rm[s.exId]; let w = m ? roundW(e, m * (p.style === 'gvt' ? .6 : .7), u) : 0, miss = 0, why = w ? `Starts at about ${p.style === 'gvt' ? 60 : 70}% of your best single` : '';
  for (const q of sessions(p, ws)) for (const x of q.ex) {
    if (x.exId !== s.exId || !x.sch || x.sch.k !== 'lin') continue;
    const l = work(x), { n, r } = x.sch, good = l.filter(o => o.r >= r).sort((a, b) => b.w - a.w); if (!l.length) continue;
    const top = Math.max(...l.map(o => o.w)); if (!top) continue;
    if (good.length >= n) { const g = good[n - 1].w; w = roundW(e, g + incOf(e, g, u), u); miss = 0; why = n >= 10 ? 'All 100 reps last time, so the weight goes up' : 'You got every rep last time, so the weight goes up'; }
    else if (n >= 10 || l.every(o => o.r >= r)) { w = top; why = n >= 10 ? `${l.reduce((a, o) => a + Math.min(o.r, r), 0)} of 100 reps last time. Same weight until you get them all` : 'Not every set was logged last time, so the weight stays'; }
    else if (++miss >= 3) { w = roundW(e, top * .9, u, true); miss = 0; why = 'Missed reps 3 times in a row, so take 10% off and build back up'; }
    else { w = top; why = `Missed some reps last time. Try it again (${miss} of 3)`; }
  }
  return { w, why };
}
const fmtR = (lo, hi) => lo === hi ? String(lo) : `${lo}–${hi}`;
/* ctx: { u, effort, exOf, workouts (oldest first), best(exId) } → { name, kind, ex:[…], hiit } */
function planAt(p, w, d, ctx) {
  const day = p.days[tplIx(p, w, d)], kind = weekKind(p, w), light = isLight(p, w), test = isTest(p, w), rir = rirFor(p, w), u = ctx.u, ws = ctx.workouts;
  if (day.hiit) return { name: day.name, kind, hiit: hiitWeek(day.hiit, w), ex: [] };
  const eff = r => r == null || ctx.effort === 'off' ? '' : ctx.effort === 'rir' ? `, ${r} RIR` : `, RPE ${10 - r}`, wtxt = (e, k) => setText(e, k, u);
  const ex = day.ex.map(s => {
    const e = ctx.exOf(s.exId), T = e.track, o = { exId: s.exId, rest: s.rest, ss: !!s.ss, target: s.lo, why: '', goal: '', sets: [], sch: { k: s.sch, n: s.sets, r: s.lo, hi: s.hi, dl: light || test } };
    const fill = (n, r, kg, type) => Array.from({ length: n }, () => ({ type: type || 'work', w: kg, r }));
    if (s.sch === 'pct' && T === 'wr') {
      const row = pctRow(p, w), m = maxOf(p, s.exId, ws), up = p.style === 'pb' ? Math.floor(w / 4) * (lower(e) ? 10 : 5) / (u === 'lb' ? 2.2046226218 : 2) : 0, tm = m ? m * .9 + up : 0;
      if (row === 'test' && !s.off) {
        o.sets = [93, 103, 112].map(q => ({ type: 'work', w: tm ? roundW(e, tm * q / 100, u) : null, r: 1 })); o.target = 1; o.rest = 300; Object.assign(o.sch, { n: 3, r: 1, hi: 1 }); o.goal = '3 singles, building up'; o.why = 'Take the last single only if the one before moved well. Use a spotter or safety pins';
      } else {
        const [n, r, q0] = row === 'test' ? [2, 3, 70] : row, q = light || row === 'test' ? q0 : q0 - (s.off || 0); o.sets = fill(n, r, tm ? roundW(e, tm * q / 100, u) : null); o.target = r; Object.assign(o.sch, { n, r, hi: r });
        if (r <= 1) o.rest = 300; o.goal = `${n} × ${r}` + (tm ? ` at ${q}% of training max` : eff(rir ?? 2)); o.why = !tm ? `Pick a weight you could lift for ${r + 3}. Your numbers are set from today` : light ? 'Light week. Leave the gym fresh' : up && w % 4 === 0 ? `New block, training max up ${lower(e) ? (u === 'lb' ? '10 lb' : '5 kg') : u === 'lb' ? '5 lb' : '2.5 kg'}` : '';
      }
      return o;
    }
    if (s.sch === 'lin' && T === 'wr') { const l = linear(p, s, e, ws, u); o.sets = fill(s.sets, s.lo, l.w || null); o.goal = `${s.sets} × ${s.lo}`; o.why = l.why || (s.sets >= 10 ? 'Pick a weight you could lift 20 times. It gets hard by set 6' : 'Start light. A weight you could lift 10 times is right'); return o; }
    /* reps climb in a range, then weight goes up */
    const n = light || test ? Math.max(1, Math.ceil(s.sets / 2)) : s.sets, dur = T === 't' || T === 'dt', hist = []; ws.forEach(q => q.iv || q.ex.forEach(x => { if (x.exId === s.exId && !(x.sch && x.sch.dl) && work(x).length) hist.push(x); }));
    const last = hist[hist.length - 1], L = last ? work(last) : [], same = last && last.sch && last.sch.k === 'dbl' && last.sch.r === s.lo && last.sch.hi === s.hi, inc = q => incOf(e, q, u), mid = Math.round((s.lo + s.hi) / 2);
    o.goal = `${n} × ${dur ? (s.lo === s.hi ? mmss(s.lo) : mmss(s.lo) + '–' + mmss(s.hi)) : fmtR(s.lo, s.hi)}${dur ? '' : eff(rir)}`; o.sch.n = n;
    if (dur) { const b = L.length ? Math.min(...L.map(q => q.t)) : 0, t = b ? clamp(b >= s.hi ? s.hi : b + 5, s.lo, s.hi) : s.lo; o.target = t; o.sets = Array.from({ length: n }, () => ({ type: 'work', w: L.length ? L[0].w : 0, r: 0, t: T === 'dt' ? s.hi : t, d: L.length && T === 'dt' ? L[0].d : 0 })); if (b >= s.hi && T === 't') o.why = 'You’ve reached the top. Add weight or a harder version'; return o; }
    let kg = null, reps = i => s.lo;
    if (same) {
      const all = L.length >= last.sch.n && L.every(q => q.r >= s.hi), top = Math.max(...L.map(q => q.w)), poor = L[0].r < s.lo;
      if (T === 'as') { kg = all ? Math.max(0, L[0].w - inc(L[0].w)) : L[0].w; if (all) o.why = 'Every set hit the top, so use less help'; }
      else if (T === 'br') { kg = L[0].w; if (all) { kg = L[0].w ? L[0].w + inc(L[0].w) : lower(e) || s.hi >= 15 ? 0 : 5 / (u === 'lb' ? 2.2046226218 : 2); o.why = kg ? 'Every set hit the top, so add a little weight' : 'You’ve outgrown this range. Try a harder version'; } }
      else if (all) { kg = roundW(e, top + inc(top), u); if (kg <= top) kg = top + inc(top); o.why = `Every set hit ${s.hi} last time, so the weight goes up`; }
      else if (poor) { kg = roundW(e, L[0].w * .95, u, true); o.why = `Under ${s.lo} reps last time, so go a bit lighter`; }
      else { kg = L[0].w; o.why = `Same weight, try for one more rep than ${L.map(q => q.r).join(', ')}`; }
      if (!all && !poor) reps = i => clamp((L[i] || L[L.length - 1]).r + 1, s.lo, s.hi);
      else if (all && T === 'br' && !kg) reps = () => s.hi;
    } else if (T === 'wr') {
      const m = L.length ? Math.max(...L.map(setE1)) : p.rm[s.exId] || 0;
      if (m) { kg = roundW(e, m / (1 + (mid + (rir ?? 2)) / 30), u, true); reps = () => mid; o.why = L.length ? `Estimated from your last ${wtxt(e, L.reduce((a, q) => setE1(q) > setE1(a) ? q : a))}` : 'Estimated from your best single'; }
      else o.why = `Pick a weight you could lift for about ${s.hi + 2}`;
    } else if (L.length) { kg = L[0].w; reps = i => clamp((L[i] || L[L.length - 1]).r, 1, s.hi); }
    if (light && kg && T === 'wr') kg = roundW(e, kg * .9, u, true);
    if (light || test) { reps = () => s.lo; o.why = test ? 'Easy work this week. Save it for the big lifts' : 'Light week. Fewer sets, a little less weight'; }
    o.sets = Array.from({ length: n }, (_, i) => ({ type: 'work', w: kg == null && NEEDS[s.exId] === 'no' && !p.ans.gear.includes('db') ? 0 : kg, r: reps(i) }));
    return o;
  });
  return { name: day.name, kind, ex, hiit: null };
}

/* ---------- HIIT ---------- */
const HIIT = { circuit: ['Circuit', 'Work and rest at each station, for rounds'], emom: ['EMOM', 'Start a set every minute, rest what’s left'], tabata: ['Tabata', '20 seconds on, 10 off, 8 times per move'], amrap: ['AMRAP', 'As many rounds as you can before time runs out'] };
const HPOOL = Object.fromEntries(Object.entries({ legs: 'kettlebell-swing goblet-squat bodyweight-squat reverse-lunge glute-bridge single-leg-hip-thrust', push: 'push-up dumbbell-thruster pike-push-up battle-ropes medicine-ball-slam dead-bug', engine: 'burpee jumping-jack mountain-climber jump-rope battle-ropes rowing-machine stationary-bike glute-bridge', core: 'mountain-climber plank bicycle-crunch russian-twist dead-bug hollow-hold side-plank', more: 'reverse-lunge jumping-jack plank dead-bug battle-ropes bodyweight-squat glute-bridge bicycle-crunch' }).map(([k, v]) => [k, v.split(' ')]));
const HREPS = { 'burpee': 8, 'kettlebell-swing': 15, 'push-up': 10, 'pike-push-up': 6, 'dumbbell-thruster': 8, 'medicine-ball-slam': 12, 'bicycle-crunch': 20, 'russian-twist': 20, 'glute-bridge': 15, 'bodyweight-squat': 15, 'dead-bug': 12 };
const hMove = (id, lv) => { const e = libEx(id), k = { new: .7, mid: 1, adv: 1.25 }[lv] || 1; return e && (e.track === 't' || e.track === 'dt') ? { exId: id, t: 30, r: 0, w: 0 } : { exId: id, r: Math.max(4, Math.round((HREPS[id] || 10) * k)), t: 0, w: 0 }; };
function hiitDays(a, notes) {
  const kinds = ['circuit', 'emom', 'amrap', 'tabata'], used = new Map(), av = a.len - 3, dayN = Math.min(a.days, 5);
  const take = (job, day) => { let l = HPOOL[job].filter(id => has(id, a.gear) && safe(id, a.inj) && !day.has(id)); if (a.level === 'new') l = [...l.filter(i => !HARD.has(i)), ...l.filter(i => HARD.has(i))]; const id = l.sort((x, y) => (used.get(x) || 0) - (used.get(y) || 0))[0]; if (id) { day.add(id); used.set(id, (used.get(id) || 0) + 1); } return id; };
  if (a.inj.length) notes.push('Moves that usually bother what you’re working around were left out.');
  return Array.from({ length: dayN }, (_, i) => {
    const kind = kinds[i % 4], day = new Set(), n = kind === 'circuit' ? 5 : kind === 'tabata' ? clamp(Math.floor((av + 1) / 5), 1, 5) : 4, ids = ['legs', 'push', 'engine', 'core', 'more'].slice(0, n).map(j => take(j, day)).filter(Boolean); FILL.forEach(id => { if (ids.length < 3 && ids.length < n && !day.has(id) && has(id, a.gear) && safe(id, a.inj)) { ids.push(id); day.add(id); } }); const ex = ids.map(id => hMove(id, a.level)), b = a.level === 'new';
    const h = { kind, ex, work: b ? 30 : 40, rest: b ? 30 : 20, rounds: clamp(Math.floor((av * 60 + 60) / (Math.max(1, ids.length) * 60 + 60)), 1, 8), mins: kind === 'emom' ? Math.max(ids.length, Math.floor(Math.min(av, 24) / ids.length) * ids.length) : clamp(av, 5, 20), warm: true };
    return { name: HIIT[kind][0] + (i > 3 ? ' 2' : ''), hiit: h };
  });
}
/* harder for 3 weeks, easier on the 4th */
function hiitWeek(h, w) {
  const k = [0, 1, 2, -1][w % 4], o = JSON.parse(JSON.stringify(h));
  if (h.kind === 'circuit') { const m = k * 5; o.work = clamp(h.work + m, 10, 600); o.rest = Math.max(10, h.rest - m); }
  if (h.kind === 'emom') o.ex.forEach(x => { if (x.r) x.r = Math.max(3, x.r + k); });
  if (h.kind === 'amrap' && k < 0) o.mins = Math.max(4, Math.round(h.mins * .7));
  if (h.kind === 'tabata' && k < 0 && o.ex.length > 1) o.ex.pop();
  return o;
}
/* the whole session as a list of timed blocks */
function hiitPhases(h) {
  const out = [], n = h.ex.length || 1, add = (k, t, x) => { if (t > 0) out.push({ k, t, ...x }); };
  if (h.warm) add('warm', 180, {}); add('ready', 10, { ex: 0 });
  if (h.kind === 'amrap') add('work', h.mins * 60, { ex: null });
  else if (h.kind === 'emom') for (let i = 0; i < h.mins; i++) add('work', 60, { ex: i % n, round: Math.floor(i / n) + 1, of: Math.ceil(h.mins / n) });
  else if (h.kind === 'tabata') for (let e = 0; e < n; e++) for (let i = 0; i < 8; i++) { add('work', 20, { ex: e, round: i + 1, of: 8 }); if (i < 7) add('rest', 10, { ex: e }); else if (e < n - 1) add('rest', 60, { ex: e + 1 }); }
  else for (let i = 0; i < h.rounds; i++) for (let e = 0; e < n; e++) { add('work', h.work, { ex: e, round: i + 1, of: h.rounds }); if (e < n - 1) add('rest', h.rest, { ex: e + 1 }); else if (i < h.rounds - 1) add('rest', Math.max(60, h.rest), { ex: 0 }); }
  return out;
}
const hiitMins = h => Math.round(hiitPhases(h).reduce((a, p) => a + p.t, 0) / 60);
function hiitAt(ph, sec) { let a = 0; for (let i = 0; i < ph.length; i++) { if (sec < a + ph[i].t) return { i, left: a + ph[i].t - sec, start: a }; a += ph[i].t; } return { i: ph.length, left: 0, start: a }; }
/* finished work → normal sets, so it lands in history like any workout */
function hiitSets(h, sec, rounds, skipped = []) {
  const got = h.ex.map(() => []);
  if (h.kind === 'amrap') h.ex.forEach((x, i) => { for (let k = 0; k < rounds; k++) got[i].push({ w: x.w, r: x.r, t: x.t }); });
  else { let a = 0; hiitPhases(h).forEach((p, i) => { a += p.t; if (p.k === 'work' && a <= sec + .5 && !skipped.includes(i) && got[p.ex]) { const x = h.ex[p.ex]; got[p.ex].push(h.kind === 'emom' ? { w: x.w, r: x.r, t: x.t } : { w: x.w, r: 0, t: p.t }); } }); }
  return got;
}

/* ---------- imported plans ---------- */
const cleanHiit = h => ({ kind: HIIT[h.kind] ? h.kind : 'circuit', work: clamp(num(h.work) || 40, 5, 600), rest: clamp(num(h.rest), 0, 600), rounds: clamp(Math.round(num(h.rounds)) || 3, 1, 30), mins: clamp(Math.round(num(h.mins)) || 12, 1, 90), warm: !!h.warm, ex: (Array.isArray(h.ex) ? h.ex : []).slice(0, 20).map(x => ({ exId: cid(x.exId), r: num(x.r, 500), t: num(x.t, 3600), w: num(x.w, 1000) })) });
const cleanSlot = s => { const lo = clamp(num(s.lo) || 8, 1, 3600); return { exId: cid(s.exId), sch: ['pct', 'lin', 'dbl'].includes(s.sch) ? s.sch : 'dbl', sets: clamp(Math.round(num(s.sets)) || 3, 1, 20), lo, hi: clamp(num(s.hi) || lo, lo, 3600), rest: num(s.rest, 3600), main: !!s.main, off: num(s.off, 50), ss: !!s.ss }; };
function cleanProgram(p) {
  const ans = cleanAnswers(p.ans || {}), days = (Array.isArray(p.days) ? p.days : []).slice(0, 14).map((d, i) => d.hiit ? { name: str(d.name, 80) || 'Day ' + (i + 1), hiit: cleanHiit(d.hiit) } : { name: str(d.name, 80) || 'Day ' + (i + 1), ex: (Array.isArray(d.ex) ? d.ex : []).slice(0, 40).map(cleanSlot) });
  if (!days.length) throw new Error('A plan in this file is damaged.');
  return { id: cid(p.id), name: str(p.name, 80) || STYLES[ans.style].name, style: ans.style, at: num(p.at, 1e14), on: !!p.on, weeks: clamp(Math.round(num(p.weeks)) || 4, 1, 52), per: clamp(Math.round(num(p.per)) || days.length, 1, 7), ans, days, notes: (Array.isArray(p.notes) ? p.notes : []).map(n => str(n, 300)).filter(Boolean), skip: (Array.isArray(p.skip) ? p.skip : []).filter(Array.isArray).map(s => [num(s[0], 99), num(s[1], 9)]), rm: Object.fromEntries(Object.entries(p.rm && typeof p.rm === 'object' ? p.rm : {}).filter(([k, v]) => /^[\w-]{1,80}$/.test(k) && num(v, 1000)).map(([k, v]) => [k, num(v, 1000)])) };
}
if (typeof module !== 'undefined') module.exports = { setE1, work, incOf, roundW, STYLES, FOCUS, canFocus, focusSlot, refocus, LEVELS, GEAR, GEAR_SETS, INJURIES, AVOID, POOL, HPOOL, DAYS, NEEDS, HIIT, buildProgram, weeklySets, planAt, place, tplIx, weekKind, hiitPhases, hiitAt, hiitSets, hiitMins, hiitWeek, cleanHiit, cleanProgram, cleanAnswers, dayMins, has, safe, maxOf };
