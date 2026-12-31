/* Knowing an exercise. Pure logic, no DOM.
   classify / guess   what a movement is, from its name and the exercises already known
   guideFor           the sets, reps and rest that suit it, and why
   guideGoal          what to do next time after logging it once                                  */
'use strict';
const wordsOf = s => s.toLowerCase().replace(/[’']/g, '').replace(/\b(\w+?)s\b/g, '$1').replace(/pull ?-?up/g, 'pullup').replace(/push ?-?up/g, 'pushup').replace(/chin ?-?up/g, 'chinup').replace(/sit ?-?up/g, 'situp').replace(/step ?-?up/g, 'stepup').replace(/pull ?-?down/g, 'pulldown').replace(/push ?-?down/g, 'pushdown').replace(/dead ?-?lift/g, 'deadlift').replace(/\bdb\b/g, 'dumbbell').replace(/\bbb\b/g, 'barbell').replace(/\bkb\b/g, 'kettlebell').replace(/\brdl\b/g, 'romanian deadlift').replace(/\bohp\b/g, 'overhead press').split(/[^a-z0-9]+/).filter(w => w && !['the', 'with', 'a', 'on', 'and', 'of', 'to', 'grip', 'medium', 'version', 'exercise', 'using'].includes(w));
const EQ_WORD = [[/smith/, 'sm'], [/\b(ez|e-z)\b/, 'ez'], [/trap bar|hex bar/, 'tb'], [/barbell|\bbb\b|landmine/, 'bb'], [/dumbbell|\bdb\b/, 'db'], [/kettle|\bkb\b/, 'kb'], [/cable|rope (push|pull|curl|crunch|face)|pull ?-?down|push ?-?down/, 'cb'], [/machine|hack squat|leg press|pec deck|hammer strength|lever\b/, 'mc'], [/\bband/, 'bd'], [/treadmill|\bbike|cycling|elliptical|\brower\b|rowing|stair/, 'cd'], [/\bplate/, 'pl'], [/body ?weight|push ?-?up|pull ?-?up|chin ?-?up|sit ?-?up|\bdips?\b|plank|burpee|handstand|muscle ?-?up|l-?sit/, 'bw']];
/* movement from the name and main muscle; compound says it uses several joints */
function classify(name, primary, compound) {
  const n = name.toLowerCase(), t = r => r.test(n);
  if (primary === 'cardio' || t(/treadmill|\bbike|cycling|elliptical|jogging|\brunning|sprint|rowing machine|jump rope|rope jumping|jumping jack|burpee|battle|stairmaster|skating|\bprowler/)) return 'cond';
  if (!t(/curl/) && t(/\bclean\b|\bcleans\b|snatch|jerk\b|\bjumps?\b|\bhops?\b|bound|plyo|\bthrow|\bslam|muscle ?-?up|high pull|toss/)) return 'power';
  if (t(/\bcarry|farmer|yoke|\bsled\b|\bdrag\b|suitcase walk/) && !t(/curl/)) return 'carry';
  if (t(/lunge|step ?-?up|split squat|bulgarian|pistol/)) return 'lunge';
  if (t(/squat|leg press/) && !t(/calf/)) return 'squat';
  if (['abs', 'obliques'].includes(primary)) return 'core';
  if (t(/deadlift|good morning|hip thrust|\bswing|pull ?-?through|hyperextension|back extension|glute bridge|hip bridge|rack pull/)) return 'hinge';
  if (t(/\b(fly|flye|flyes|flies|raise|raises|curl|curls|extension|extensions|kickback|kickbacks|pullover|shrug|shrugs|crossover|calf|adduction|abduction|wrist|press ?-?down|push ?-?down)\b/) && !t(/curl.*press/)) return 'iso';
  if (compound === false) return 'iso';
  if (t(/\brows?\b|inverted|face pull/)) return 'hpull';
  if (t(/pull ?-?up|chin ?-?up|pull ?-?down|pull ?-?in|rope climb/)) return 'vpull';
  if (t(/overhead|military|shoulder press|push press|arnold|handstand|pike/) || ['fdelt', 'sdelt'].includes(primary) && t(/press/)) return 'vpush';
  if (t(/press|push ?-?up|\bdips?\b/) || primary === 'chest') return 'hpush';
  return primary === 'lats' ? 'vpull' : ['upback', 'rdelt'].includes(primary) ? 'hpull' : primary === 'quads' ? 'squat' : ['hams', 'glutes', 'lowback'].includes(primary) ? 'hinge' : 'iso';
}
const MUSCLE_WORD = [[/leg curl|hamstring|nordic|romanian|stiff/, 'hams', ['glutes']], [/calf|calves|tibialis/, 'calves', []], [/leg extension|sissy|quad/, 'quads', []], [/adduct|copenhagen|groin/, 'adductors', []], [/abduct|clam|glute|hip thrust|kickback.*(leg|glute)|donkey/, 'glutes', ['hams']], [/deadlift/, 'hams', ['glutes', 'lowback']], [/squat|lunge|leg press|step ?-?up/, 'quads', ['glutes']], [/back extension|good morning|superman|hyperext/, 'lowback', ['glutes', 'hams']], [/wrist|forearm|gripper|dead hang/, 'forearms', []], [/tricep|skull|push ?-?down|press ?-?down|\bdips?\b|jm press|kickback/, 'triceps', []], [/curl/, 'biceps', ['forearms']], [/rear delt|reverse fly|reverse flye|face pull|y raise/, 'rdelt', ['upback']], [/lateral|side raise|upright/, 'sdelt', []], [/shrug/, 'traps', []], [/overhead press|shoulder|military|arnold|front raise|push press|handstand/, 'fdelt', ['sdelt', 'triceps']], [/pull ?-?up|chin ?-?up|pull ?-?down|pullover|\blats?\b/, 'lats', ['biceps', 'upback']], [/\brows?\b|\browing|high pull/, 'upback', ['lats', 'biceps']], [/oblique|side bend|twist|woodchop|side plank|windmill/, 'obliques', ['abs']], [/crunch|sit ?-?up|\babs?\b|plank|leg raise|knee raise|toes|hollow|v-?up|rollout/, 'abs', ['obliques']], [/bench|chest|push ?-?up|\bfl(y|ye|yes|ies)\b|pec\b|press/, 'chest', ['triceps', 'fdelt']], [/run|bike|cycling|treadmill|rope|sprint|cardio|elliptical|burpee|jack/, 'cardio', []]];
/* an unknown name: borrow from the closest known exercise, else read the words. sure = how much to trust it */
function guess(name, known) {
  const w = [...new Set(wordsOf(name))], n = name.toLowerCase(), eq = (EQ_WORD.find(([r]) => r.test(n)) || [])[1], mw = MUSCLE_WORD.find(([r]) => r.test(n)); if (!w.length) return null;
  const plain = new Set(['barbell', 'dumbbell', 'cable', 'machine', 'kettlebell', 'band', 'smith', 'seated', 'standing', 'lying', 'one', 'arm', 'single', 'two', 'alternating', 'incline', 'decline', 'close', 'wide', 'bar', 'plate']); let top = null, best = 0;
  for (const e of known) { const k = [...new Set(wordsOf(e.name))], v = x => plain.has(x) ? .35 : 1, both = k.filter(x => w.includes(x)).reduce((a, x) => a + v(x), 0), all = [...new Set([...k, ...w])].reduce((a, x) => a + v(x), 0), s = both / all + (eq && e.equip === eq ? .04 : 0) + (mw && e.primary === mw[1] ? .15 : 0); if (both >= 1 && s > best) { best = s; top = e; } }
  if (top && best < .5) top = null; if (!top && !mw && !eq) return null;
  const primary = top ? top.primary : mw ? mw[1] : 'chest', equip = eq || (top ? top.equip : 'ot'), move = top ? top.move : classify(name, primary), hold = /plank|hold|hang\b|isometric|wall sit|l-?sit/.test(n) && !/hanging/.test(n);
  let track = hold || move === 'carry' ? 't' : move === 'cond' ? (equip === 'cd' ? 'dt' : 't') : /assisted/.test(n) ? 'as' : equip === 'bw' ? 'br' : 'wr'; if (top && top.equip === equip) track = top.track;
  return { primary, secondary: (top ? top.secondary : mw ? mw[2] : []).filter(m => m !== primary), equip, move, track, cues: top ? [...top.cues] : [], mistakes: top ? [...top.mistakes] : [], from: top ? top.name : null, sure: !!(top || mw) };
}

/* ---------- how to train it ---------- */
function guideFor(e, focus) {
  const small = ['sdelt', 'rdelt', 'calves', 'forearms', 'traps'].includes(e.primary);
  const g = (sets, lo, hi, rest, why) => ({ sets, lo, hi, rest, why }), n = e.name.toLowerCase(), big = !small && ['squat', 'hinge', 'lunge', 'hpush', 'vpush', 'hpull', 'vpull'].includes(e.move), leg = ['quads', 'hams', 'glutes'].includes(e.primary);
  if (e.track === 'dt') return g(1, 600, 1800, 0, 'Go at a pace where you can still talk. Add a few minutes a week.');
  if (e.track === 't') return e.move === 'cond' ? g(4, 20, 40, 45, 'Work hard for each interval and rest just enough to repeat it.') : e.move === 'carry' ? g(3, 30, 60, 90, 'Go heavy and stand tall. Stop when your grip or posture goes.') : g(3, 30, 60, 60, 'Hold a hard position. Once 60 seconds is easy, make it harder instead of longer.');
  if (e.move === 'power') return g(4, 3, 5, 150, 'It’s an explosive move. Keep reps low and stop before you slow down.');
  if (e.track === 'as') return g(3, 6, 10, 120, 'Use less help as you get stronger, until you need none.');
  if (e.track === 'br') return e.move === 'vpull' ? g(3, 5, 10, 120, 'You’re lifting your whole body, so lower reps are normal.') : /nordic|pistol|handstand|glute-ham|muscle/.test(n) ? g(3, 4, 8, 120, 'It’s hard at bodyweight. Clean reps matter more than many.') : e.move === 'core' ? g(3, 10, 20, 60, 'Slow, controlled reps make your abs do the work.') : leg ? g(3, 12, 20, 75, 'Your legs are strong for this, so they need more reps.') : g(3, 8, 15, 90, 'Once you can do 15, add weight or pick a harder version.');
  if (focus && big && focusSlot(focus, 'C', 'mid')) { const f = focusSlot(focus, 'C', 'mid'); return g(f.sets, f.lo, f.hi, f.rest, `This matches the ${FOCUS[focus].name.toLowerCase()} setup of your plan.`); }
  if (e.move === 'core') return g(3, 10, 15, 60, 'Slow, controlled reps make your abs do the work.');
  if (e.move === 'carry') return g(3, 8, 12, 90, 'Go heavy and stand tall.');
  if (e.move === 'lunge') return g(3, 8, 12, 105, 'Count reps for each leg. Balance gives out before strength if you go too heavy.');
  if (e.move === 'hinge' && !/deadlift|rack pull/.test(n) || /romanian|stiff|single-leg|good morning/.test(n)) return g(3, 8, 12, 120, 'It loads your hips through a long stretch, so moderate weight works best.');
  if (big && (['bb', 'tb'].includes(e.equip))) return g(3, 5, 8, 180, 'It’s a big lift you can load heavily, so lower reps build the most strength.');
  if (big) return g(3, 8, 12, 120, 'It works several muscles at once. Medium reps build size without wearing you out.');
  if (small) return g(3, 12, 20, 60, 'It’s a small muscle. Lighter weight with strict reps beats swinging a heavy one.');
  return g(3, 10, 15, 75, 'It works one muscle, so medium weight and higher reps are easier on your joints.');
}
const span = (e, g) => e.track === 't' || e.track === 'dt' ? (g.lo === g.hi ? mmss(g.lo) : `${mmss(g.lo)}–${mmss(g.hi)}`) : `${g.lo}–${g.hi}`;
/* q: one entry from histOf. Returns the next set to aim for */
function guideGoal(e, q, g, u) {
  const l = q.sets; if (!l.length) return null;
  if (e.track === 'dt') { const s = l[0]; return { s: { ...s, t: Math.min(Math.max(g.hi, s.t), s.t + 120) }, why: 'Add about 2 minutes' }; }
  if (e.track === 't') { const m = Math.min(...l.map(s => s.t)); return m >= g.hi ? { s: { ...l[0], t: g.hi }, why: 'You held the full time. Use a harder version or more weight' } : { s: { ...l[0], t: Math.max(g.lo, Math.min(g.hi, m + 5)) }, why: m < g.lo ? `Build up to ${mmss(g.lo)}` : 'Hold a little longer' }; }
  const top = bestSet(e, l), hi = Math.max(...l.map(s => s.r)), same = l.filter(s => Math.abs(s.w - top.w) < .05), low = Math.min(...same.map(s => s.r)), eff = l.filter(s => s.rpe).map(s => s.rpe), easy = eff.length && eff.reduce((a, b) => a + b, 0) / eff.length <= 6.5, mid = Math.round((g.lo + g.hi) / 2); if (!hi) return null;
  const inc = incOf(e, top.w, u);
  if (e.track === 'br' && !top.w) return low >= g.hi ? { s: { w: 0, r: low }, why: 'Too easy now. Add weight or try a harder version' } : { s: { w: 0, r: Math.min(g.hi, low + 1) }, why: hi < g.lo ? `Build up to ${g.lo} reps` : `Work up to ${g.hi} on every set` };
  if (e.track === 'as') return hi < g.lo ? { s: { w: top.w + inc, r: g.lo }, why: `Use a bit more help so you get ${g.lo} or more` } : low >= g.hi ? { s: { w: Math.max(0, top.w - inc), r: g.lo }, why: 'You’re ready for less help' } : { s: { w: top.w, r: Math.min(g.hi, low + 1) }, why: `Work up to ${g.hi} on every set` };
  if (!top.w) return null;
  const m = Math.max(...l.map(setE1)), k = Math.max(roundW(e, m / (1 + (mid + 2) / 30), u, true), 0);
  if (top.r < g.lo) return k < top.w - .05 ? { s: { w: k, r: mid }, why: `${top.r} reps was too heavy for this one. Go lighter` } : { s: { w: top.w, r: g.lo }, why: `Build up to ${g.lo} reps` };
  if (low >= g.hi || easy) { let w = roundW(e, top.w + inc, u); if (w <= top.w + .05) w = top.w + inc; if (top.r > g.hi) w = Math.max(w, roundW(e, m / (1 + (g.lo + 3) / 30), u, true)); return { s: { w, r: g.lo }, why: easy && low < g.hi ? 'That felt easy, so add weight' : top.r > g.hi ? `${top.r} reps was too light. Go heavier` : `You got ${g.hi} on every set, so add weight` }; }
  return { s: { w: top.w, r: Math.min(g.hi, low + 1) }, why: `Good starting weight. Get every set to ${g.hi}, then add more` };
}
if (typeof module !== 'undefined') module.exports = { classify, guess, guideFor, guideGoal, span, wordsOf, EQ_WORD };
