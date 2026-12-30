/* UI. Rendering is plain template strings; on(fn) ties a click handler to the element it is written in. */
'use strict';
{
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const H = new Map(); let hid = 0;
const reg = (a, fn) => { H.set(String(++hid), fn); return `data-${a}="${hid}"`; };
const on = fn => reg('f', fn), onIn = fn => reg('n', fn), onCh = fn => reg('c', fn);
function put(el, html) { el.querySelectorAll('[data-f],[data-n],[data-c]').forEach(x => { for (const a of ['f', 'n', 'c']) if (x.dataset[a]) H.delete(x.dataset[a]); }); el.innerHTML = html(); }
for (const [ev, a] of [['click', 'f'], ['input', 'n'], ['change', 'c']])
  document.addEventListener(ev, e => { const t = e.target.closest(`[data-${a}]`); if (t && !t.disabled) { const fn = H.get(t.dataset[a]); if (fn) fn(t, e); } });

const I = {
  scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M8 9h8M8 12h8M8 15h5"/>', food: '<path d="M7 3v7M4 3v4a3 3 0 0 0 6 0V3M7 10v11M17 21v-7M17 14c-2 0-3-2-3-5s1-6 3-6 3 3 3 6-1 5-3 5z"/>', book: '<path d="M6 4h12v16H6zM10 4v16"/>', stack: '<path d="m12 4 8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4"/>', build: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13.500v7M13 17h7"/>', menu: '<path d="M4 7h16M10 12h10M4 17h16"/>', fall: '<path d="m4 7 6 6 4-4 6 7M20 11v5h-5"/>',
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', dumb: '<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>', list: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  hide: '<path d="M4 5h16M6 11l6 6 6-6"/>', show: '<path d="M4 19h16M6 13l6-6 6 6"/>',
  chart: '<path d="M4 19 10 12l4 4 6-9"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', check: '<path d="m5 12.5 5 5L19 7.500"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>', back: '<path d="m15 5-7 7 7 7"/>', down: '<path d="m5 9 7 7 7-7"/>', up: '<path d="m5 15 7-7 7 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', right: '<path d="m9 5 7 7-7 7"/>', link: '<path d="M9 7H7a5 5 0 0 0 0 10h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8"/>', del: '<path d="M21 6H9l-6 6 6 6h12zM12 9.500l5 5M17 9.500l-5 5"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* ---------- state ---------- */
let set = { ...DEFAULTS }, tab = 'home', active = null, workouts = [], routines = [], custom = [], myFoods = [], plan = null, A = { best: {}, prs: [], hist: {} };
let exMap = new Map(LIBRARY.map(e => [e.id, e]));
const ui = { prog: 'routines', hist: 'history', q: '', eq: { q: '', m: '', e: '', v: '' }, month: null, day: null, wk: 0, food: 0 };
const GONE = { id: '', name: 'Deleted exercise', primary: 'chest', secondary: [], equip: 'ot', move: 'iso', track: 'wr', cues: [], mistakes: [] };
const exOf = id => exMap.get(id) || { ...GONE, id };
const u = () => set.unit, wt = kg => toU(kg || 0, u());
const prefs = id => Store.get('m:' + id) || {};
const setPref = (id, o) => Store.put('m:' + id, { ...prefs(id), ...o });
const lastEx = id => { const h = A.hist[id]; return h ? h[h.length - 1].ex : null; };
const big = n => Math.round(n).toLocaleString('en-US');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function load() {
  set = cleanSettings(Store.get('s:settings') || {});
  custom = Store.list('x:'); exMap = new Map([...LIBRARY, ...custom].map(e => [e.id, e]));
  myFoods = Store.list('u:'); plan = Store.get('n:plan') || null;
  workouts = Store.list('w:').sort((a, b) => a.start - b.start);
  routines = Store.list('r:').sort((a, b) => a.at - b.at);
  active = Store.get('a:active') || null;
  if (active) active = JSON.parse(JSON.stringify(active));
  if (active && Store.get('w:' + active.id)) { active = null; Store.del('a:active'); }
  A = analyse(workouts, exOf);
  document.documentElement.dataset.mode = set.mode;
  const m = $('meta[name=theme-color]'); if (m) m.content = set.mode === 'light' ? '#f4f4f5' : '#0b0b0c';
}
const saveSet = o => { Object.assign(set, o); Store.put('s:settings', set); load(); refresh(); };
const saveActive = () => active && Store.put('a:active', active);

/* ---------- dates ---------- */
const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
const dkey = t => { const d = new Date(t); return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); };
const monday = t => { const d = day0(t); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
const addDays = (d, n) => { d = new Date(d); d.setDate(d.getDate() + n); return d; };
const ago = t => { const n = Math.round((day0(Date.now()) - day0(t)) / 864e5); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? n + ' days ago' : fmtD(t); };
const fmtD = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(new Date(t).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
const dur = w => { const m = Math.max(1, Math.round((w.end - w.start) / 6e4)); return m < 60 ? m + ' min' : `${Math.floor(m / 60)} h ${m % 60} min`; };

/* ---------- layers: full pages and bottom sheets ---------- */
const layers = []; let trap = false;
const armBack = () => { if (!trap) { trap = true; try { history.pushState({ t: 1 }, ''); } catch {} } };
addEventListener('popstate', () => { trap = false; if (layers.length) { close(); if (layers.length) armBack(); } else if (tab !== 'home') go('home'); });
function open(html, o = {}) {
  const el = document.createElement('div'), L = { el, html, ...o };
  el.className = o.sheet ? 'shade' : 'page';
  const head = `<header>${o.sheet ? '' : `<button class="icb" aria-label="Back">${ic('back')}</button>`}<h2></h2>${o.sheet ? `<button class="icb" aria-label="Close">${ic('x')}</button>` : '<span class="act"></span>'}</header><div class="body"></div>${o.sheet ? '' : '<footer></footer>'}`;
  el.innerHTML = o.sheet ? `<div class="sheet" role="dialog" aria-modal="true">${head}</div>` : head;
  el.querySelector('header .icb').onclick = () => close(L);
  if (o.sheet) el.onclick = e => { if (e.target === el) close(L); };
  $('#app').append(el); layers.push(L); shield(); armBack(); draw(L);
  if (!o.sheet) stopKeyFocus();
  return L;
}
/* only the top layer can be reached by screen readers and the keyboard */
const shield = () => { const n = layers.length; ['#view', '#mini', '#tabs'].forEach(q => { $(q).inert = n > 0; }); layers.forEach((l, i) => { l.el.inert = i < n - 1; }); };
const stopKeyFocus = () => document.activeElement && document.activeElement.blur && document.activeElement.blur();
function draw(L) {
  const t = L.title; L.el.querySelector('header h2').textContent = typeof t === 'function' ? t() : t || '';
  const b = L.el.querySelector('.body'), y = b.scrollTop;
  put(b, L.html); b.scrollTop = y;
  if (L.act) put(L.el.querySelector('.act'), L.act);
  if (L.foot) put(L.el.querySelector('footer'), L.foot);
  if (L.after) L.after(L.el);
}
function close(L = layers[layers.length - 1]) {
  const i = layers.indexOf(L); if (i < 0) return;
  layers.splice(i, 1); put(L.el, () => ''); L.el.remove(); shield(); if (L.onClose) L.onClose();
  if (!layers.length) render();
}
const closeAll = () => { while (layers.length) close(); };
const sheet = (title, html, o = {}) => open(html, { title, sheet: true, ...o });
const refresh = () => { render(); layers.forEach(draw); };
addEventListener('keydown', e => { if (e.key === 'Escape' && layers.length) close(); });
const menu = (title, items) => { const L = sheet(title, () => `<div class="menu">${items.filter(Boolean).map(([t, fn, sub]) => `<button class="li" ${on(() => { close(L); fn(); })}><span class="grow">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`).join('')}</div>`); };
const confirmSheet = (title, text, yes, fn) => { const L = sheet(title, () => `<p>${esc(text)}</p><div class="row2"><button class="btn" ${on(() => close(L))}>Cancel</button><button class="btn pri" ${on(() => { close(L); fn(); })}>${esc(yes)}</button></div>`); };
const promptSheet = (title, label, val, fn, area) => { const L = sheet(title, () => `<label class="f">${esc(label)}${area ? `<textarea id="pv">${esc(val)}</textarea>` : `<input type="text" id="pv" maxlength="80" autocomplete="off" value="${esc(val)}">`}</label><button class="btn pri wide" ${on(() => { const v = $('#pv').value.trim(); close(L); fn(v); })}>Save</button>`); setTimeout(() => { const p = $('#pv'); if (p) p.focus(); }, 60); };
let toastT;
function toast(msg, undo) {
  const el = $('#toast'); el.className = tab === 'workout' && active && !layers.length ? 'up' : '';
  put(el, () => `<div role="status"><span>${esc(msg)}</span>${undo ? `<button ${on(() => { put(el, () => ''); undo(); })}>Undo</button>` : ''}</div>`);
  clearTimeout(toastT); toastT = setTimeout(() => put(el, () => ''), undo ? 6000 : 3000);
}

/* ---------- dial: slide it, or tap a neighbour; tap the middle to type ---------- */
/* A dial acts when the finger lifts; the browser may then send a click to whatever is now under it
   (the keypad that just opened). Drop that one click. */
let ghost = 0;
addEventListener('pointerdown', () => { ghost = 0; }, true);
addEventListener('click', e => { if (ghost && performance.now() - ghost < 500) { e.stopPropagation(); e.preventDefault(); } ghost = 0; }, true);
/* fine: {to, step} uses smaller steps up to that number, e.g. 2.5 lb jumps up to 30 lb */
function dial(el, { get, step, max, fine, fmt = v => v, label, change, type }) {
  const narrow = max <= 200 && step === 1 && fmt(70) === 70, W = narrow ? 64 : fmt === mmss ? 96 : 82; el.classList.toggle('nar', narrow); let p, raf = 0;
  const nf = fine ? fine.to / fine.step : 0;
  const idx = () => { const v = get(); return fine ? (v <= fine.to ? v / fine.step : nf + (v - fine.to) / step) : v / step; }, off = v => Math.abs(v - Math.round(v)) > 1e-3;
  const lim = Math.floor(fine ? nf + (max - fine.to) / step : max / step), val = i => Math.round((fine ? (i <= nf ? i * fine.step : fine.to + (i - nf) * step) : i * step) * 1e4) / 1e4;
  function paint(q, drag) {
    let h = '';
    const put1 = (x, t, c) => { h += `<i class="${c ? 'c' : ''}" style="transform:translateX(${x}px)">${fmt(t)}</i>`; };
    if (!drag && off(q)) {
      put1(0, get(), 1);
      for (let k = 0; k < 4; k++) { const a = Math.floor(q) - k, b = Math.ceil(q) + k; if (a >= 0) put1(-(k + 1) * W, val(a)); if (b <= lim) put1((k + 1) * W, val(b)); }
    } else { const c = Math.round(q); for (let k = c - 4; k <= c + 4; k++) if (k >= 0 && k <= lim) put1((k - q) * W, val(k), k === c); }
    el.innerHTML = h;
  }
  const attrs = () => { el.setAttribute('aria-valuenow', get()); el.setAttribute('aria-valuetext', fmt(get())); };
  function to(i, from) {
    i = clamp(Math.round(i), 0, lim); change(val(i)); attrs();
    cancelAnimationFrame(raf); const a = from ?? i, t0 = performance.now();
    const f = t => { const k = Math.min(1, (t - t0) / 220), z = 1 - (1 - k) ** 3; paint(a + (i - a) * z, true); if (k < 1) raf = requestAnimationFrame(f); };
    paint(a, true); raf = requestAnimationFrame(f);
  }
  let d = null;
  el.onpointerdown = e => { cancelAnimationFrame(raf); p = idx(); d = { x: e.clientX, p, moved: 0, lx: e.clientX, lt: e.timeStamp, v: 0 }; try { el.setPointerCapture(e.pointerId); } catch {} };
  el.onpointermove = e => {
    if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 7) d.moved = 1; if (!d.moved) return;
    const dt = e.timeStamp - d.lt; if (dt > 0) { d.v = .6 * d.v + .4 * (e.clientX - d.lx) / dt; d.lx = e.clientX; d.lt = e.timeStamp; }
    p = clamp(d.p - dx / W, 0, lim); paint(p, true);
  };
  el.onpointerup = e => {
    if (!d) return; const g = d; d = null;
    if (g.moved) { const v = e.timeStamp - g.lt > 80 ? 0 : g.v; return to(p - v * 170 / W, p); }
    ghost = performance.now();
    const b = el.getBoundingClientRect(), n = Math.round((e.clientX - b.left - b.width / 2) / W);
    if (!n) return type();
    const q = idx(); to(off(q) ? (n < 0 ? Math.floor(q) + n + 1 : Math.ceil(q) + n - 1) : q + n, off(q) ? undefined : q);
  };
  el.onpointercancel = () => { if (d) { const m = d.moved; d = null; if (m) to(p, p); } };
  el.onkeydown = e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); const q = idx(); to(off(q) ? (k > 0 ? Math.ceil(q) : Math.floor(q)) : q + k); } else if (e.key === 'Enter') type(); };
  el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', label); el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', max); attrs(); paint(idx());
}
function keypad(title, { time, dec, val, fn, extra }) {
  let s = '';
  const show = () => time ? mmss(s ? +s.slice(0, -2) * 60 + +s.slice(-2) : val) : s || String(val);
  const press = k => { if (k === 'del') s = s.slice(0, -1); else if (k === '.') { if (!s.includes('.')) s = (s || '0') + '.'; } else if (s.replace('.', '').length < 5) s += k; $('.kd').textContent = show(); };
  const L = sheet(title, () => `<div class="kd">${show()}</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button ${on(() => press(String(k)))}>${k}</button>`).join('')}${dec ? `<button aria-label="Decimal point" ${on(() => press('.'))}>.</button>` : '<span></span>'}<button ${on(() => press('0'))}>0</button><button aria-label="Delete digit" ${on(() => press('del'))}>${ic('del')}</button></div>${extra ? extra() : ''}<button class="btn pri wide big" ${on(() => { const v = s === '' ? val : time ? +s.slice(0, -2) * 60 + +s.slice(-2) : parseFloat(s) || 0; close(L); fn(v); })}>Set</button>`);
}
/* the dials a set needs, bound to a set object */
const LABEL = { w: e => e.track === 'as' ? 'Help' : e.track === 'br' ? 'Added' : 'Weight', r: () => 'Reps', t: () => 'Time', d: () => 'Dist' };
const dialsHTML = e => fieldsFor(e).map(f => `<div class="dialw"><span>${LABEL[f](e)}${f === 'w' ? '<br>' + u() : f === 'd' ? '<br>' + dUnit(u()) : ''}</span><div class="dial" data-d="${f}"></div></div>`).join('');
function bindDials(root, e, s, change, redraw) {
  root.querySelectorAll('.dial').forEach(el => {
    const f = el.dataset.d, label = `${LABEL[f](e)}${f === 'w' ? ' in ' + u() : ''}`;
    const setv = (v, r) => { change(f, f === 'w' ? fromU(v, u()) : f === 'd' ? distFrom(v, u()) : v); if (r) redraw(); };
    const step = f === 'w' ? prefs(e.id).step || (u() === 'lb' ? set.stepLb : set.stepKg) : f === 'd' ? .1 : f === 't' ? (e.track === 'dt' ? 60 : 5) : 1;
    const max = { w: 1500, r: 200, t: 21600, d: 200 }[f], get = () => f === 'w' ? wt(s[f]) : f === 'd' ? distU(s.d || 0, u()) : s[f] || 0;
    const L = { label, get, step, max, fine: f === 'w' && u() === 'lb' && step === 5 ? { to: 30, step: 2.5 } : null, change: v => setv(v), fmt: f === 't' ? mmss : v => v };
    L.type = () => keypad(label, { time: f === 't', dec: f === 'w' || f === 'd', val: get(), fn: v => setv(clamp(v, 0, max), true),
      extra: f !== 'w' ? null : () => `<div><p class="sm mut" style="margin-bottom:8px">Dial step for this exercise${u() === 'lb' ? '. 5 goes by 2.5 up to 30 lb.' : ''}</p><div class="chips">${(u() === 'lb' ? [1, 2.5, 5, 10] : [.5, 1, 1.25, 2.5, 5]).map(k => `<button class="chip" aria-pressed="${k === step}" ${on(() => { setPref(e.id, { step: k }); close(); redraw(); })}>${k}</button>`).join('')}</div></div>` });
    dial(el, L);
  });
}

/* ---------- building workouts ---------- */
const barFor = e => { const p = prefs(e.id).bar; if (p != null) return p; const k = u() === 'kg'; return { bb: set.bar, ez: k ? 10 : 25 / LB, tb: k ? 25 : 60 / LB, sm: k ? 10 : 20 / LB }[e.equip] || 0; };
const defW = e => e.track === 'br' || e.track === 't' ? 0 : barFor(e) || (u() === 'lb' ? (e.equip === 'db' ? 20 : 50) / LB : e.equip === 'db' ? 10 : 20);
const mkSet = (type, o = {}) => ({ id: uid(), type, w: 0, r: 0, t: 0, d: 0, rpe: null, note: '', done: false, at: 0, ...o });
const nums = s => ({ w: s.w || 0, r: s.r || 0, t: s.t || 0, d: s.d || 0 });
function mkEx(exId, o = {}) {
  const e = exOf(exId), last = lastEx(exId), T = e.track, tgt = o.reps || null;
  let sets;
  if (o.shape) sets = o.shape.map(type => mkSet(type)); // same set types, latest numbers
  else if (!o.sets && last) sets = last.sets.filter(s => s.done).map(s => mkSet(s.type));
  else sets = Array.from({ length: o.sets || (T === 'dt' ? 1 : 3) }, () => mkSet('work'));
  const work = last ? last.sets.filter(s => s.done && !isWarm(s)) : [];
  sets.forEach((s, i) => {
    const p = prevSet(last, sets, i) || (isWarm(s) ? null : work[work.length - 1]);
    Object.assign(s, p ? nums(p) : { w: defW(e), r: T === 't' || T === 'dt' ? 0 : tgt || 10, t: T === 't' ? tgt || 45 : T === 'dt' ? 1200 : 0, d: 0 });
  });
  return { id: uid(), exId, ss: !!o.ss, skip: false, note: '', rest: o.rest ?? null, target: tgt, sets };
}
function begin(name, exs, routineId) {
  const start = () => {
    active = { id: uid(), name, start: Date.now(), note: '', routineId: routineId || null, ex: exs(), cur: [0, 0], rest: null };
    fixCur(); saveActive(); closeAll(); go('workout'); awake(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  };
  if (!active) return start();
  const L = sheet('Workout in progress', () => `<p>“${esc(active.name)}” has ${plural(doneSets(active), 'logged set')}. Finish or keep going with it before starting another.</p><div class="stackv"><button class="btn pri" ${on(() => { close(L); closeAll(); go('workout'); })}>Resume it</button><button class="btn" ${on(() => { close(L); confirmSheet('Discard workout?', `The ${plural(doneSets(active), 'logged set')} in “${active.name}” will be deleted.`, 'Discard and start', () => { active = null; start(); }); })}>Discard it and start new</button></div>`);
}
const startRoutine = r => begin(r.name, () => r.ex.map(x => mkEx(x.exId, x)), r.id);
const repeatWorkout = w => begin(w.name, () => w.ex.filter(x => x.sets.some(s => s.done)).map(x => mkEx(x.exId, { shape: x.sets.filter(s => s.done).map(s => s.type), ss: x.ss, rest: x.rest, reps: x.target })), w.routineId);
function fixCur() {
  if (!active) return; const c = active.cur;
  if (c && active.ex[c[0]] && active.ex[c[0]].sets[c[1]] && !active.ex[c[0]].skip) return;
  for (let i = 0; i < active.ex.length; i++) { const j = firstOpen(active.ex[i]); if (j >= 0) { active.cur = [i, j]; return; } }
  active.cur = null;
}
const commit = () => { fixCur(); saveActive(); render(); };

/* ---------- rest timer ---------- */
let audio = null;
const unlock = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch {} };
addEventListener('pointerup', unlock); addEventListener('touchend', unlock);
function beep() {
  if (!audio) return; try { const t = audio.currentTime;
  [0, .22, .44].forEach((o, i) => { const s = audio.createOscillator(), g = audio.createGain(); s.type = 'square'; s.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(.0001, t + o); g.gain.exponentialRampToValueAtTime(.25, t + o + .01); g.gain.exponentialRampToValueAtTime(.0001, t + o + (i === 2 ? .4 : .16)); s.connect(g).connect(audio.destination); s.start(t + o); s.stop(t + o + .45); }); } catch {}
}
function alertUser() {
  if (set.sound) beep();
  if (set.vibrate && navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
  if (set.notify && document.hidden && window.Notification && Notification.permission === 'granted') {
    const c = active && active.cur, x = c && active.ex[c[0]], o = { body: x ? `Next: ${exOf(x.exId).name}, ${setText(exOf(x.exId), x.sets[c[1]], u())}` : 'Time for your next set', tag: 'rest', icon: 'icons/icon-192.png' };
    if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification('Rest is over', o)).catch(() => {});
  }
}
const restFor = (x, warm) => { if (warm) return set.restWarm; const e = exOf(x.exId); return prefs(e.id).rest ?? x.rest ?? (e.move === 'iso' || e.move === 'core' ? set.restIso : set.restMain); };
const startRest = s => { active.rest = s > 0 ? { end: Date.now() + s * 1000, total: s } : null; };
const bump = s => { const r = active && active.rest; if (!r) return; r.end += s * 1000; r.total = Math.max(r.total + s, 1); if (r.end <= Date.now()) active.rest = null; saveActive(); render(); };
function tick() {
  if (!active) return;
  document.querySelectorAll('.el').forEach(e => { e.textContent = mmss((Date.now() - active.start) / 1000); });
  const r = active.rest; if (!r) return;
  const left = (r.end - Date.now()) / 1000;
  if (left <= 0) {
    active.rest = null; saveActive();
    if (left > -20) { alertUser(); const m = tab === 'workout' ? $('.deck') : $('#mini'); render(); const n = tab === 'workout' ? $('.deck') : $('#mini'); if (n) { n.classList.add('flash'); setTimeout(() => n.classList.remove('flash'), 2100); } } else render();
    return;
  }
  document.querySelectorAll('.rt').forEach(e => { e.textContent = mmss(Math.ceil(left)); });
  const f = $('.rest .fill'); if (f) f.style.transform = `scaleX(${clamp(left / r.total, 0, 1)})`;
}
setInterval(tick, 250);
let lock = null;
async function awake() { try { if (active && set.awake && !document.hidden && navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch {} }
const sleep = () => { if (lock) lock.release().catch(() => {}); };
document.addEventListener('visibilitychange', () => { if (document.hidden) saveActive(); else { awake(); tick(); } });

/* ---------- logging ---------- */
function logSet(i, j) {
  unlock();
  const x = active.ex[i], s = x.sets[j], e = exOf(x.exId);
  s.done = true; s.at = Date.now(); if (x.skip) x.skip = false;
  const prs = livePRs(e, s, A.best[e.id], active), n = nextSet(active.ex, i, j);
  active.cur = n ? [n.i, n.j] : null; peek = false;
  if (set.autoRest && n && n.rest) startRest(restFor(x, isWarm(s))); else active.rest = null;
  saveActive(); if (set.hint < 3) { set.hint++; Store.put('s:settings', set); }
  render(); seeCur();
  if (prs.length) celebrate(e, prs);
}
function undoSet(i, j) { const s = active.ex[i].sets[j]; s.done = false; s.at = 0; active.cur = [i, j]; active.rest = null; commit(); }
/* changing a planned set carries to the later sets that had the same number */
function edit(x, j, f, v) {
  const s = x.sets[j], old = s[f]; s[f] = v;
  if (!s.done) x.sets.slice(j + 1).forEach(o => { if (!o.done && isWarm(o) === isWarm(s) && Math.abs((o[f] || 0) - (old || 0)) < 1e-6) o[f] = v; });
  saveActive();
}
function celebrate(e, prs) {
  const p = prs.find(q => q.k === mainMetric(e)) || prs[0], M = METRICS[p.k], el = $('#pr');
  if (set.vibrate && navigator.vibrate) navigator.vibrate([60, 40, 120]);
  put(el, () => `<div role="status">${Array.from({ length: 14 }, (_, k) => `<i style="left:${4 + k * 7}%;width:${14 + k * 7 % 20}px;height:${14 + k * 7 % 20}px;--x:${(k * 53 % 160) - 80}px;--y:${90 + k * 37 % 130}px"></i>`).join('')}<span>New PR, ${esc(e.name)}</span><b>${M.fmt(p.v, u())}</b><span>${M.name}, up from ${M.fmt(p.prev, u())}${prs.length > 1 ? `, plus ${plural(prs.length - 1, 'more record')}` : ''}</span></div>`);
  clearTimeout(celebrate.t); celebrate.t = setTimeout(() => put(el, () => ''), 3000);
}
const seeCur = () => { const c = $('.set.cur'), b = $('.sets'); if (c && b) { const r = c.getBoundingClientRect(), q = b.getBoundingClientRect(); if (r.top < q.top + 60 || r.bottom > q.bottom - 10) b.scrollTo({ top: b.scrollTop + r.top - q.top - q.height / 2 + 30, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } };

const effort = rpe => rpe == null ? '' : set.effort === 'rir' ? tidy(10 - rpe) + ' RIR' : 'RPE ' + rpe;
const TYPE = { warm: 'Warm-up', work: 'Working', drop: 'Drop', fail: 'Failure' };
const badge = (sets, j) => ({ warm: 'W', drop: 'D', fail: 'F' })[sets[j].type] || sets.slice(0, j + 1).filter(s => !isWarm(s)).length;

function exCard(x, i) {
  const e = exOf(x.exId), last = lastEx(x.exId), g = group(active.ex, i), linked = x.ss && i < active.ex.length - 1;
  const sub = x.skip ? 'Skipped' : [x.target ? `Goal ${x.sets.filter(s => !isWarm(s)).length} × ${e.track === 't' || e.track === 'dt' ? mmss(x.target) : x.target}` : ''].filter(Boolean).join(', ');
  return `<div class="ex ${x.skip ? 'skip' : ''} ${linked ? 'linked' : ''}">${g.length > 1 && g[0] === i ? `<p class="ssl">${ic('link')} Superset</p>` : ''}
  <header><button class="grow" ${on(() => exPage(x.exId))}><h3>${esc(e.name)}</h3>${sub ? `<span class="sm mut">${esc(sub)}</span>` : ''}</button>
  ${x.skip ? `<button class="txt" ${on(() => { x.skip = false; active.cur = null; commit(); })}>Unskip</button>` : ''}<button class="icb" aria-label="Options for ${esc(e.name)}" ${on(() => exMenu(i))}>${ic('more')}</button></header>
  ${x.note ? `<button class="note" ${on(() => noteEx(i))}>${esc(x.note)}</button>` : ''}
  ${x.skip ? '' : x.sets.map((s, j) => {
    const p = prevSet(last, x.sets, j), cur = active.cur && active.cur[0] === i && active.cur[1] === j;
    return `<div class="set ${s.done ? 'done' : ''} ${cur ? 'cur' : ''}"><button class="ty" aria-label="${TYPE[s.type]} set, change type" ${on(() => typeSheet(i, j))}>${badge(x.sets, j)}</button>
    <button class="prev" ${on(() => pick(i, j))}>${p ? `<span><small>Last </small>${setText(e, p, u())}</span>` : '<span>No previous</span>'}${s.note ? `<span>${esc(s.note)}</span>` : ''}</button>
    <button class="val" aria-label="Edit set ${j + 1}" ${on(() => pick(i, j))}>${s.rpe != null && set.effort !== 'off' ? `<small>${effort(s.rpe)}</small>` : ''}<span>${setText(e, s, u())}</span></button>
    <button class="ck" aria-label="${s.done ? 'Undo' : 'Log'} set ${j + 1} of ${esc(e.name)}" aria-pressed="${s.done}" ${on(() => s.done ? undoSet(i, j) : logSet(i, j))}><span>${ic('check')}</span></button></div>`;
  }).join('') + `<div class="exf"><button class="txt" ${on(() => addSet(i))}>Add set</button>${['wr'].includes(e.track) && !x.sets.some(isWarm) ? `<button class="txt" ${on(() => warmSheet(e, topW(x), i))}>Add warm-ups</button>` : ''}</div>`}</div>`;
}
const topW = x => Math.max(0, ...x.sets.filter(s => !isWarm(s)).map(s => s.w || 0));
function addSet(i) { const x = active.ex[i], l = x.sets[x.sets.length - 1]; x.sets.push(mkSet(l && !isWarm(l) ? l.type : 'work', l ? nums(l) : { w: defW(exOf(x.exId)), r: 10 })); active.cur = [i, x.sets.length - 1]; commit(); seeCur(); }

/* the dials can be hidden to see more sets; the Log button always stays. Tapping a set's numbers
   brings them back for that one set (peek). */
let peek = false;
const showDials = v => { peek = false; saveSet({ dials: v }); seeCur(); };
function bindToggle() {
  const el = $('#dt'); if (!el) return; let y = null;
  el.onpointerdown = e => { y = e.clientY; try { el.setPointerCapture(e.pointerId); } catch {} };
  el.onpointercancel = () => { y = null; };
  el.onpointerup = e => { const d = y === null ? 0 : e.clientY - y; y = null; if (Math.abs(d) > 20) { ghost = performance.now(); const v = d < 0; if (v !== (set.dials || peek)) showDials(v); } };
}
const pick = (i, j) => { active.cur = [i, j]; peek = true; commit(); seeCur(); };
function deck() {
  const c = active.cur;
  const r = active.rest ? `<div class="rest" role="timer"><div class="fill"></div><button ${on(() => bump(-15))} aria-label="15 seconds less">−15</button><span class="n rt">${mmss((active.rest.end - Date.now()) / 1000)}</span><button ${on(() => bump(15))} aria-label="15 seconds more">+15</button><button ${on(() => { active.rest = null; commit(); })}>Skip</button></div>` : '';
  if (!c) return active.ex.length ? `<div class="deck">${r}<div class="dh"><b>Every set is done</b><span>${plural(doneSets(active), 'set')} logged</span></div><div class="row2"><button class="btn" ${on(addEx)}>Add exercise</button><button class="btn pri" ${on(finishSheet)}>Finish</button></div></div>` : '';
  const [i, j] = c, x = active.ex[i], s = x.sets[j], e = exOf(x.exId), nm = badge(x.sets, j);
  const shown = set.dials || peek;
  return `<div class="deck">${r}<button class="dh tog" id="dt" aria-expanded="${shown}" aria-label="${shown ? 'Hide' : 'Show'} weight and reps dials" ${on(() => showDials(!shown))}><b>${esc(e.name)}</b><span>${typeof nm === 'number' && s.type === 'work' ? `Set ${nm} of ${x.sets.filter(q => !isWarm(q)).length}` : TYPE[s.type] + ' set'}</span>${ic(shown ? 'hide' : 'show')}</button>
  ${shown ? `${dialsHTML(e)}${set.hint < 3 ? '<p class="sm mut">Slide a dial or tap a nearby number. Tap the middle to type.</p>' : ''}
  <div class="dc"><button ${on(() => typeSheet(i, j))}>${TYPE[s.type]}</button>${set.effort === 'off' ? '' : `<button ${on(() => rpeSheet(s, commit))}>${s.rpe != null ? effort(s.rpe) : set.effort.toUpperCase()}</button>`}<button ${on(() => promptSheet('Set note', 'Note', s.note, v => { s.note = v; commit(); }, true))}>${s.note ? 'Edit note' : 'Note'}</button>${barFor(e) ? `<button ${on(() => plateSheet(s.w, e, v => { edit(x, j, 'w', v); render(); }))}>Plates</button>` : ''}</div>` : ''}
  ${s.done ? `<div class="go two"><button class="btn big" ${on(() => undoSet(i, j))}>Undo set</button><button class="btn pri big" ${on(() => { active.cur = null; peek = false; commit(); seeCur(); })}>Done editing</button></div>` : `<div class="go"><button class="btn pri big" id="log" ${on(() => logSet(i, j))}>Log ${setText(e, s, u())}</button></div>`}</div>`;
}
function logger() {
  return `<div class="log"><header><button class="icb" aria-label="Minimize workout" ${on(() => go('home'))}>${ic('down')}</button><button class="t" ${on(() => promptSheet('Workout name', 'Name', active.name, v => { active.name = v || active.name; commit(); }))}><b>${esc(active.name)}</b><span class="mut el">${mmss((Date.now() - active.start) / 1000)}</span></button><button class="btn" ${on(finishSheet)}>Finish</button></header>
  <div class="sets">${active.ex.map(exCard).join('')}${active.ex.length ? `<button class="btn wide line" style="margin-top:14px" ${on(addEx)}>${ic('plus')} Add exercise</button>` : `<div class="empty" style="margin-top:16px"><h2>Add your first exercise</h2><p class="mut">Your last numbers fill in automatically once you’ve done it before.</p><button class="btn pri wide" ${on(addEx)}>${ic('plus')} Add exercise</button></div>`}</div>${deck()}</div>`;
}
function bindLogger() {
  bindToggle();
  const c = active.cur; if (!c || !active.ex[c[0]]) return;
  const [i, j] = c, x = active.ex[i], s = x.sets[j], e = exOf(x.exId);
  bindDials($('.deck'), e, s, (f, v) => {
    edit(x, j, f, v); const b = $('#log'); if (b) b.textContent = 'Log ' + setText(e, s, u());
    document.querySelectorAll('.ex')[i].querySelectorAll('.val>span').forEach((n, k) => { n.textContent = setText(e, x.sets[k], u()); });
  }, render);
}

/* ---------- mid-workout changes ---------- */
const snap = msg => { const old = JSON.stringify(active); return () => toast(msg, () => { if (active && active.id === JSON.parse(old).id) { active = JSON.parse(old); commit(); } }); };
const addEx = () => picker('Add exercises', ids => { const at = active.ex.length; ids.forEach(id => active.ex.push(mkEx(id))); if (!active.cur || !active.ex.slice(0, at).some(x => firstOpen(x) >= 0)) active.cur = [at, 0]; commit(); setTimeout(() => { const b = $('.sets'); if (b && active.cur && active.cur[0] >= at) seeCur(); }, 30); });
function moveEx(i, d) { const E = active.ex, k = i + d; if (k < 0 || k >= E.length) return; const c = active.cur && E[active.cur[0]]; [E[i], E[k]] = [E[k], E[i]]; [E[i].ss, E[k].ss] = [E[k].ss, E[i].ss]; if (c) active.cur[0] = E.indexOf(c); saveActive(); }
function reorder() { sheet('Reorder', () => `<div>${active.ex.map((x, i) => `<div class="li"><b class="grow">${esc(exOf(x.exId).name)}</b><button class="icb" aria-label="Move up" ${i ? '' : 'disabled style="opacity:.25"'} ${on(() => { moveEx(i, -1); refresh(); })}>${ic('up')}</button><button class="icb" aria-label="Move down" ${i < active.ex.length - 1 ? '' : 'disabled style="opacity:.25"'} ${on(() => { moveEx(i, 1); refresh(); })}>${ic('down')}</button></div>`).join('')}</div>`); }
function swap(i) {
  const x = active.ex[i];
  picker('Swap ' + exOf(x.exId).name, ([id]) => {
    const say = snap(`Swapped for ${exOf(id).name}`), done = x.sets.filter(s => s.done), n = mkEx(id, { shape: x.sets.filter(s => !s.done).map(s => s.type), ss: x.ss, reps: exOf(id).track === exOf(x.exId).track ? x.target : null });
    if (!n.sets.length) n.sets = mkEx(id).sets;
    if (done.length) { x.sets = done; x.ss = false; active.ex.splice(i + 1, 0, n); active.cur = [i + 1, 0]; } else { active.ex[i] = n; active.cur = [i, 0]; }
    commit(); say();
  }, { one: true, like: x.exId });
}
const noteEx = i => promptSheet('Exercise note', 'Note', active.ex[i].note, v => { active.ex[i].note = v; commit(); }, true);
function exMenu(i) {
  const x = active.ex[i], e = exOf(x.exId), last = i === active.ex.length - 1;
  menu(e.name, [
    ['Swap exercise', () => swap(i), 'Closest matches first'],
    [x.skip ? 'Unskip' : 'Skip today', () => { x.skip = !x.skip; active.cur = null; commit(); }],
    active.ex.length > 1 && ['Reorder exercises', reorder],
    !last && [x.ss ? 'Remove superset link' : 'Superset with next', () => { x.ss = !x.ss; commit(); }, x.ss ? '' : 'Alternates with ' + exOf(active.ex[i + 1].exId).name + ', rest after each round'],
    e.track === 'wr' && ['Warm-up sets', () => warmSheet(e, topW(x), i)],
    ['Rest time', () => restSheet(x), mmss(restFor(x))],
    [x.note ? 'Edit note' : 'Add note', () => noteEx(i)],
    ['History and form', () => exPage(x.exId)],
    ['Remove from workout', () => { const say = snap(`Removed ${e.name}`); active.ex.splice(i, 1); active.cur = null; commit(); say(); }]
  ]);
}
function restSheet(x) { const cur = restFor(x), L = sheet('Rest time', () => `<p class="mut">Saved for ${esc(exOf(x.exId).name)} from now on.</p><div class="chips">${[0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300].map(s => `<button class="chip" aria-pressed="${s === cur}" ${on(() => { x.rest = s; setPref(x.exId, { rest: s }); close(L); commit(); })}>${s ? mmss(s) : 'None'}</button>`).join('')}</div>`); }
function typeSheet(i, j) {
  const x = active.ex[i], s = x.sets[j], e = exOf(x.exId);
  menu('Set type', [...Object.entries(TYPE).map(([k, n]) => [n + (s.type === k ? ' (current)' : ''), () => { s.type = k; commit(); }, { warm: 'Not counted in volume or PRs', work: 'A normal set', drop: 'Less weight, no rest before it', fail: 'Taken until you can’t do another' }[k]]),
    i < active.ex.length - 1 && [x.ss ? 'Remove superset link' : 'Superset with next exercise', () => { x.ss = !x.ss; commit(); }],
    ['Delete this set', () => { const say = snap('Set deleted'); x.sets.splice(j, 1); if (!x.sets.length) active.ex.splice(i, 1); active.cur = null; commit(); say(); }]]);
}
function rpeSheet(s, done) {
  const rir = set.effort === 'rir', L = sheet(rir ? 'Reps in reserve' : 'RPE', () => `<p class="mut">${rir ? 'How many more reps could you have done?' : '10 means nothing left. 8 means two more reps were there.'}</p><div class="chips">${[10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6].map(v => `<button class="chip" aria-pressed="${s.rpe === v}" ${on(() => { s.rpe = v; close(L); done(); })}>${rir ? 10 - v : v}</button>`).join('')}</div>${s.rpe != null ? `<button class="btn" ${on(() => { s.rpe = null; close(L); done(); })}>Clear</button>` : ''}`);
}

/* ---------- calculators ---------- */
const PC = { 55: '#c8321f', 45: '#1f5fb8', 35: '#b58a00', 25: '#c8321f', 20: '#1f5fb8', 15: '#b58a00', 10: '#2b7f4a', 5: '#73777a', 2.5: '#8a4b2f', 1.25: '#5a5e61', 0.5: '#5a5e61' };
function plateSheet(w0, e, use) {
  const k = u(), s = { w: w0 || (k === 'lb' ? 135 / LB : 60) }, fake = e || { id: '_plates', track: 'wr', equip: 'bb' }; let bar = e ? barFor(e) : set.bar;
  const bars = k === 'lb' ? [0, 15, 20, 25, 35, 45, 55, 60] : [0, 7, 10, 15, 20, 25];
  const res = () => { const inv = set[k === 'lb' ? 'platesLb' : 'platesKg'], b = wt(bar), p = plateLoad(wt(s.w), b, inv), count = {}; p.plates.forEach(q => { count[q] = (count[q] || 0) + 1; }); const mx = Math.max(...inv, 1);
    return `<div class="bar" aria-hidden="true"><span class="col"></span>${p.plates.map(q => `<span class="pl" style="background:${PC[q] || '#5a5e61'};height:${44 + 92 * Math.sqrt(q / mx)}px;width:${q < 5 ? 20 : 30}px">${q}</span>`).join('')}</div><p><b>${p.plates.length ? 'Each side: ' + Object.entries(count).sort((a, b) => b[0] - a[0]).map(([q, n]) => (n > 1 ? n + ' × ' : '') + q).join(' + ') : wt(s.w) < b ? 'Lighter than the bar' : 'Just the bar'}</b>${p.off > 0 ? `<br><span class="mut">Closest with your plates is ${tidy(p.got)} ${k}.</span>` : ''}</p>`; };
  const L = sheet('Plate calculator', () => `<div id="pres">${res()}</div>${`<div class="dialw"><span>Total<br>${k}</span><div class="dial" data-d="w"></div></div>`}<div><p class="sm mut" style="margin-bottom:8px">Bar weight</p><div class="chips">${bars.map(b => `<button class="chip" aria-pressed="${Math.abs(b - wt(bar)) < .3}" ${on(() => { bar = fromU(b, k); if (e) setPref(e.id, { bar }); draw(L); })}>${b || 'None'}</button>`).join('')}</div></div>${use ? `<button class="btn pri wide" ${on(() => { close(L); use(s.w); })}>Use this weight</button>` : ''}`, { after: el => bindDials(el, fake, s, (f, v) => { s.w = v; $('#pres').innerHTML = res(); }, () => draw(L)) });
}
function warmSheet(e, w0, i) {
  const k = u(), s = { w: w0 || (k === 'lb' ? 185 / LB : 80) }, fake = e || { id: '_warm', track: 'wr', equip: 'bb' };
  const calc = () => { const bar = e ? wt(barFor(e)) : wt(set.bar), inv = set[k === 'lb' ? 'platesLb' : 'platesKg']; return warmups(wt(s.w), bar, bar ? 2 * Math.min(...inv) : prefs(fake.id).step || (k === 'lb' ? 5 : 2.5)); };
  const res = () => { const r = calc(); return r.length ? r.map((q, n) => `<div class="li"><span class="grow">Warm-up ${n + 1}</span><span class="n">${q.w} × ${q.r}</span></div>`).join('') : '<p class="mut">That weight is light enough to start without warm-up sets.</p>'; };
  const L = sheet('Warm-up calculator', () => `<div class="dialw"><span>Work<br>${k}</span><div class="dial" data-d="w"></div></div><div id="wres">${res()}</div>${i != null ? `<button class="btn pri wide" ${on(() => { const r = calc(), x = active.ex[i]; close(L); if (!r.length) return; x.sets = [...r.map(q => mkSet('warm', { w: fromU(q.w, k), r: q.r })), ...x.sets.filter(q => !isWarm(q) || q.done)]; if (!x.sets.some(q => q.done)) active.cur = [i, 0]; else active.cur = null; commit(); seeCur(); })}>Add to workout</button>` : ''}`, { after: el => bindDials(el, fake, s, (f, v) => { s.w = v; $('#wres').innerHTML = res(); }, () => draw(L)) });
}

/* ---------- finishing ---------- */
/* different exercises with at least one logged set; the same one done twice counts once */
const exStat = w => { const n = new Set(w.ex.filter(x => x.sets.some(s => s.done)).map(x => x.exId)).size; return `<div><b>${n}</b><span>exercise${n === 1 ? '' : 's'}</span></div>`; };
function finishSheet() {
  const n = doneSets(active), open_ = active.ex.reduce((a, x) => a + (x.skip ? 0 : x.sets.filter(s => !s.done).length), 0);
  const drop = () => confirmSheet('Discard workout?', n ? `${plural(n, 'logged set')} will be deleted.` : 'Nothing has been logged yet.', 'Discard', () => { const old = active; active = null; Store.del('a:active'); sleep(); go('home'); toast('Workout discarded', () => { if (!active) { active = old; saveActive(); go('workout'); awake(); } }); });
  const L = sheet('Finish workout', () => n ? `<div class="stats four">${exStat(active)}<div><b>${n}</b><span>sets</span></div><div><b>${big(wt(volume(active, exOf)))}</b><span>${u()} volume</span></div><div><b class="el">${mmss((Date.now() - active.start) / 1000)}</b><span>time</span></div></div>${open_ ? `<p class="mut">${plural(open_, 'unlogged set')} won’t be saved.</p>` : ''}<label class="f">Workout note<textarea ${onIn(t => { active.note = t.value; saveActive(); })}>${esc(active.note)}</textarea></label><button class="btn pri wide big" ${on(() => { close(L); finish(); })}>Save workout</button><button class="btn wide" ${on(() => { close(L); drop(); })}>Discard workout</button>`
    : `<p>No sets logged yet, so there’s nothing to save.</p><div class="row2"><button class="btn" ${on(() => { close(L); drop(); })}>Discard</button><button class="btn pri" ${on(() => close(L))}>Keep going</button></div>`);
}
function finish() {
  const lastAt = Math.max(...active.ex.flatMap(x => x.sets.map(s => s.at || 0))), now = Date.now();
  const w = cleanWorkout({ ...active, end: now - lastAt > 12e5 ? lastAt : now, ex: active.ex.map(x => ({ ...x, skip: false, sets: x.sets.filter(s => s.done) })).filter(x => x.sets.length) });
  active = null; Store.batch([['w:' + w.id, w], ['a:active', null]]); sleep(); load(); go('home'); workoutPage(w.id, true);
}

/* ---------- workout detail ---------- */
function workoutPage(id, fresh) {
  let ed = false;
  const W = () => workouts.find(w => w.id === id), save = w => { Store.put('w:' + id, w); load(); refresh(); };
  const copy = () => JSON.parse(JSON.stringify(W()));
  open(() => { const w = W(); if (!w) return ''; const prs = A.prs.filter(p => p.wid === id);
    return `<div class="gap">${fresh ? '<h1>Workout saved</h1>' : ''}<div><p class="mut">${new Date(w.start).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}, ${new Date(w.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</p>${w.note ? `<p style="overflow-wrap:anywhere">${esc(w.note)}</p>` : ''}</div>
    <div class="stats four">${exStat(w)}<div><b>${doneSets(w)}</b><span>sets</span></div><div><b>${big(wt(volume(w, exOf)))}</b><span>${u()} volume</span></div><div><b>${dur(w).replace(' min', 'm').replace(' h ', 'h ')}</b><span>time</span></div></div>
    ${prs.length ? `<section><h2>${plural(prs.length, 'PR')}</h2><div class="list">${prs.map(prRow).join('')}</div></section>` : ''}
    ${w.ex.map((x, i) => { const e = exOf(x.exId); return `<section><div class="hrow"><button class="grow" style="flex:1;min-height:44px" ${on(() => exPage(e.id))}><h2>${esc(e.name)}</h2></button>${ed ? `<button class="txt" ${on(() => { const c = copy(), old = W(); c.ex.splice(i, 1); save(c); toast('Exercise removed', () => save(old)); })}>Remove</button>` : ''}</div>${x.note ? `<p class="note">${esc(x.note)}</p>` : ''}<div class="list">${x.sets.map((s, j) => `<button class="li" style="min-height:50px" ${on(() => setEditor(e, s, n => { const c = copy(), old = W(); if (n) c.ex[i].sets[j] = n; else { c.ex[i].sets.splice(j, 1); if (!c.ex[i].sets.length) c.ex.splice(i, 1); } save(c); if (!n) toast('Set deleted', () => save(old)); }))}><span class="n mut" style="width:26px">${badge(x.sets, j)}</span><span class="n">${setText(e, s, u())}</span><span class="grow sm mut">${esc([effort(s.rpe), s.note].filter(Boolean).join(', '))}</span></button>`).join('')}</div>${ed ? `<button class="txt" ${on(() => { const c = copy(), l = x.sets[x.sets.length - 1]; c.ex[i].sets.push({ ...l, id: uid(), note: '', rpe: null }); save(c); })}>Add set</button>` : ''}</section>`; }).join('')}
    ${ed ? `<div class="stackv"><button class="btn" ${on(() => picker('Add exercises', ids => { const c = copy(); ids.forEach(q => { const n = mkEx(q); n.sets.forEach(s => { s.done = true; s.at = c.start; }); c.ex.push(n); }); save(c); }))}>${ic('plus')} Add exercise</button><button class="btn pri" ${on(() => { ed = false; refresh(); })}>Done editing</button></div>`
    : `<div class="stackv"><button class="btn pri" ${on(() => fresh ? closeAll() : repeatWorkout(w))}>${fresh ? 'Done' : 'Do this workout again'}</button><button class="btn" ${on(() => { const r = toRoutine(w); Store.put('r:' + r.id, r); load(); refresh(); toast('Saved to your routines'); })}>Save as routine</button></div>`}</div>`; },
    { title: () => W() ? W().name : '', act: () => `<button class="icb" aria-label="Workout options" ${on(() => { const w = W(); menu(w.name, [[ed ? 'Stop editing' : 'Edit sets', () => { ed = !ed; refresh(); }], ['Edit name, date and note', () => detailsSheet(w, save)], ['Repeat workout', () => repeatWorkout(w)], ['Delete workout', () => { closeAll(); Store.del('w:' + id); load(); refresh(); toast('Workout deleted', () => { Store.put('w:' + id, w); load(); refresh(); }); }]]); })}>${ic('more')}</button>` });
}
const toRoutine = w => cleanRoutine({ id: uid(), name: w.name, at: Date.now(), ex: w.ex.map(x => { const ws = x.sets.filter(s => !isWarm(s)), l = ws[0] || x.sets[0], T = exOf(x.exId).track; return { exId: x.exId, sets: ws.length || 1, reps: x.target || (T === 't' || T === 'dt' ? l.t : l.r), rest: x.rest, ss: x.ss }; }) });
function detailsSheet(w, save) {
  const p = n => String(n).padStart(2, '0'), d = new Date(w.start), L = sheet('Workout details', () => `<label class="f">Name<input type="text" id="wn" maxlength="80" value="${esc(w.name)}"></label><label class="f">Started<input type="datetime-local" id="wd" value="${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}"></label><label class="f">Length in minutes<input type="text" inputmode="numeric" id="wl" value="${Math.max(1, Math.round((w.end - w.start) / 6e4))}"></label><label class="f">Note<textarea id="wo">${esc(w.note)}</textarea></label><button class="btn pri wide" ${on(() => { const s = new Date($('#wd').value).getTime() || w.start, m = clamp(parseInt($('#wl').value) || 1, 1, 1440), v = { ...w, name: $('#wn').value.trim() || w.name, note: $('#wo').value.trim(), start: s, end: s + m * 6e4 }; close(L); save(v); })}>Save</button>`);
}
function setEditor(e, s0, fn) {
  const s = { ...s0 }, L = sheet('Edit set', () => `${dialsHTML(e)}<div class="chips">${Object.entries(TYPE).map(([k, n]) => `<button class="chip" aria-pressed="${s.type === k}" ${on(() => { s.type = k; draw(L); })}>${n}</button>`).join('')}</div>${set.effort === 'off' ? '' : `<button class="btn" ${on(() => rpeSheet(s, () => draw(L)))}>${s.rpe != null ? effort(s.rpe) : 'Add ' + set.effort.toUpperCase()}</button>`}<label class="f">Note<input type="text" value="${esc(s.note)}" ${onIn(t => { s.note = t.value; })}></label><button class="btn pri wide" ${on(() => { close(L); fn(s); })}>Save set</button><button class="btn wide" ${on(() => { close(L); fn(null); })}>Delete set</button>`, { after: el => bindDials(el, e, s, (f, v) => { s[f] = v; }, () => draw(L)) });
}

/* ---------- exercise library ---------- */
const ALIAS = { ohp: 'overhead press', rdl: 'romanian deadlift', db: 'dumbbell', bb: 'barbell', kb: 'kettlebell', bw: 'bodyweight', dl: 'deadlift', cgbp: 'close grip bench', bp: 'bench press', tri: 'triceps', bi: 'biceps', abs: 'abs', legs: 'quads' };
const flat = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const hayC = new WeakMap(), hay = e => hayC.get(e) || (hayC.set(e, flat(e.name) + ' ' + flat([EQUIP[e.equip], MUSCLES[e.primary], MOVES[e.move]].join(''))), hayC.get(e));
function findEx(f, like) {
  const words = f.q.toLowerCase().replace(/[’']/g, '').split(/[\s-]+/).filter(Boolean).flatMap(w => (ALIAS[w] || w).split(' ')).map(flat).filter(Boolean);
  const all = [...custom.filter(e => !e.archived), ...LIBRARY].filter(e => (!f.m || e.primary === f.m || e.secondary.includes(f.m)) && (!f.e || e.equip === f.e) && (!f.v || e.move === f.v) && words.every(w => hay(e).includes(w)));
  const sim = like && new Map(subs(exOf(like), 400).map((e, i) => [e.id, 400 - i]));
  const cnt = e => (A.hist[e.id] || []).length;
  return all.filter(e => e.id !== like).sort((a, b) => sim ? (sim.get(b.id) || 0) - (sim.get(a.id) || 0) || a.name.localeCompare(b.name) : (f.m ? (b.primary === f.m) - (a.primary === f.m) : 0) || cnt(b) - cnt(a) || a.name.localeCompare(b.name));
}
/* substitutes: same main muscle first, then same movement, shared helpers and tracking */
function subs(e, n = 6) {
  return [...custom.filter(x => !x.archived), ...LIBRARY].filter(x => x.id !== e.id).map(x => ({ x, s: (x.primary === e.primary ? 6 : 0) + (x.move === e.move ? 4 : 0) + (x.track === e.track ? 1 : 0) + x.secondary.filter(m => e.secondary.includes(m)).length * .8 + (x.secondary.includes(e.primary) ? 1.5 : 0) + (x.equip !== e.equip ? .5 : 0) }))
    .filter(o => o.s >= 5).sort((a, b) => b.s - a.s || a.x.name.localeCompare(b.x.name)).slice(0, n).map(o => o.x);
}
const exSub = e => [MUSCLES[e.primary], EQUIP[e.equip]].join(', ') + (e.custom ? ', yours' : '');
const filtersHTML = (f, redraw) => `<div class="stackv"><input type="search" aria-label="Search exercises" placeholder="Search exercises" autocomplete="off" value="${esc(f.q)}" ${onIn(t => { f.q = t.value; redraw(); })}><div class="pills">${[['m', 'Muscle', MUSCLES], ['e', 'Equipment', EQUIP], ['v', 'Movement', MOVES]].map(([k, n, o]) => `<select aria-label="${n}" class="${f[k] ? 'on' : ''}" ${onCh(t => { f[k] = t.value; t.classList.toggle('on', !!t.value); redraw(); })}><option value="">${n}</option>${Object.entries(o).map(([v, l]) => `<option value="${v}" ${f[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`).join('')}</div></div>`;
const noEx = (f, made) => `<div class="empty"><h3>No exercise matches</h3><p class="mut">Clear a filter, or add your own.</p><button class="btn" ${on(() => exEditor(null, made, f.q))}>Create exercise</button></div>`;
const exList = (f, row, like, made) => { const l = findEx(f, like); return l.length ? `<p class="sm mut">${like ? 'Closest matches first' : plural(l.length, 'exercise')}</p>` + l.map(row).join('') : noEx(f, made); };
function libraryHTML() {
  const rows = () => exList(ui.eq, e => `<button class="li" ${on(() => exPage(e.id))}><span class="grow"><b>${esc(e.name)}</b><small>${exSub(e)}</small></span>${ic('right')}</button>`, null, id => { render(); exPage(id); });
  return `<div class="stackv">${filtersHTML(ui.eq, () => put($('#lib'), rows))}<button class="btn" ${on(() => exEditor(null, id => { render(); exPage(id); }))}>${ic('plus')} Create exercise</button><div class="list" id="lib">${rows()}</div></div>`;
}
function picker(title, fn, { one, like } = {}) {
  const f = { q: '', m: '', e: '', v: '' }, sel = [];
  const made = id => { if (one) { close(L); fn([id]); } else { sel.push(id); f.q = ''; draw(L); } };
  const rows = () => exList(f, e => { const n = sel.indexOf(e.id); return `<button class="li" aria-pressed="${n >= 0}" ${on(() => { if (one) { close(L); return fn([e.id]); } n >= 0 ? sel.splice(sel.indexOf(e.id), 1) : sel.push(e.id); put($('#pk'), rows); put(L.el.querySelector('footer'), foot); })}><span class="grow"><b>${esc(e.name)}</b><small>${exSub(e)}</small></span>${n >= 0 ? `<span class="chip" aria-pressed="true">${n + 1}</span>` : ic('plus')}</button>`; }, like, made);
  const foot = () => sel.length ? `<button class="btn pri wide big" ${on(() => { close(L); fn(sel); })}>Add ${plural(sel.length, 'exercise')}</button>` : '';
  const L = open(() => `<div class="stackv" style="gap:14px">${filtersHTML(f, () => put($('#pk'), rows))}<div class="list" id="pk">${rows()}</div></div>`, { title, foot, act: () => `<button class="txt" style="padding-right:12px" ${on(() => exEditor(null, made, f.q))}>Create</button>` });
}
function exPage(id) {
  let all = false; const metric = { wr: ['e1', 'Est. 1RM per session'], br: ['r', 'Best reps per session'], as: ['as', 'Least assistance per session'], t: ['t', 'Longest time per session'], dt: ['d', 'Distance per session'] };
  open(() => { const e = exOf(id), h = A.hist[id] || [], b = A.best[id] || {}, k = metric[e.track], keys = Object.keys(METRICS).filter(m => b[m]), S = subs(e), prs = A.prs.filter(p => p.exId === id);
    return `<div class="gap"><div class="chips"><span class="chip">${MUSCLES[e.primary]}</span><span class="chip">${EQUIP[e.equip]}</span><span class="chip">${MOVES[e.move]}</span></div>
    ${active ? `<button class="btn pri" ${on(() => { active.ex.push(mkEx(id)); active.cur = [active.ex.length - 1, 0]; closeAll(); go('workout'); commit(); seeCur(); })}>Add to this workout</button>` : `<button class="btn pri" ${on(() => begin(e.name, () => [mkEx(id)]))}>Start with this exercise</button>`}
    ${h.length ? `<section><h2>Records</h2><div class="list">${keys.map(m => `<div class="li"><span class="grow"><b>${METRICS[m].name}</b><small>${fmtD(b[m].at)}</small></span><span class="n">${METRICS[m].fmt(b[m].v, u())}</span></div>`).join('')}</div></section><section class="chart"><div class="hrow"><h2>${k[1]}</h2><span class="n" id="cv"></span></div><div id="ch"></div></section>` : ''}
    ${e.cues.length ? `<section><h2>Form cues</h2><ul class="tips">${e.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}
    ${e.mistakes.length ? `<section><h2>Common mistakes</h2><ul class="tips">${e.mistakes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}
    ${e.secondary.length ? `<section><h2>Also works</h2><p>${e.secondary.map(m => MUSCLES[m]).join(', ')}</p></section>` : ''}
    ${S.length ? `<section><h2>Substitutes</h2><div class="list">${S.map(s => `<button class="li" ${on(() => exPage(s.id))}><span class="grow"><b>${esc(s.name)}</b><small>${exSub(s)}</small></span>${ic('right')}</button>`).join('')}</div></section>` : ''}
    <section><h2>History</h2>${h.length ? `<div class="list">${[...h].reverse().slice(0, all ? undefined : 8).map(({ w, ex }) => `<button class="li" ${on(() => workoutPage(w.id))}><span class="grow"><b>${fmtD(w.start)}</b><small>${ex.sets.filter(s => s.done).map(s => (isWarm(s) ? 'W ' : '') + setText(e, s, u())).join(', ')}${ex.note ? '<br>' + esc(ex.note) : ''}</small></span>${prs.some(p => p.wid === w.id) ? '<span class="chip" aria-pressed="true">PR</span>' : ''}</button>`).join('')}</div>${h.length > 8 && !all ? `<button class="txt" ${on(() => { all = true; refresh(); })}>Show all ${h.length} sessions</button>` : ''}` : '<p class="mut">Nothing logged yet. Your sets, records and progress chart will show here.</p>'}</section></div>`; },
    { title: () => exOf(id).name, act: () => exOf(id).custom ? `<button class="icb" aria-label="Exercise options" ${on(() => menu(exOf(id).name, [['Edit exercise', () => exEditor(exOf(id), refresh)], ['Delete exercise', () => { const e = exOf(id); close(); Store.put('x:' + id, { ...e, archived: true }); load(); refresh(); toast('Exercise deleted. Its history is kept.', () => { Store.put('x:' + id, { ...e, archived: false }); load(); refresh(); }); }]]))}>${ic('more')}</button>` : '',
      after: el => { const h = A.hist[id], c = $('#ch', el); if (!h || !c) return; const e = exOf(id), key = metric[e.track][0]; const pts = h.map(({ w, ex }) => ({ t: w.start, v: Math.max(...ex.sets.map(s => metrics(e, s)[key] ?? -Infinity)) })).filter(p => p.v > -Infinity); lineChart(c, $('#cv', el), pts, v => METRICS[key].fmt(v, u())); } });
}
function lineChart(el, out, pts, fmt) {
  if (pts.length < 2) { el.innerHTML = '<p class="mut">Log this in one more workout to see a trend.</p>'; return; }
  const W = el.clientWidth || 340, Hh = 190, t = 26, b = 28, r = 14, l = 14, lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)), sp = hi - lo || Math.abs(hi) * .1 || 1, t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const X = p => l + (p.t - t0) / (t1 - t0 || 1) * (W - l - r), Y = p => t + (1 - (p.v - lo) / sp) * (Hh - t - b), P = pts.map(p => [X(p), Y(p)]);
  const top = pts.findIndex(p => p.v === hi), an = P[top][0] < 60 ? 'start' : P[top][0] > W - 60 ? 'end' : 'middle';
  el.innerHTML = `<svg role="img" aria-label="Trend from ${fmt(pts[0].v)} to ${fmt(pts[pts.length - 1].v)}"><line x1="0" x2="${W}" y1="${Hh - b + 6}" y2="${Hh - b + 6}" stroke="var(--line)"/><polyline points="${P.map(p => p.join()).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.500" stroke-linejoin="round"/>${pts.length < 25 ? P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/>`).join('') : ''}<line id="cx" y1="${t - 8}" y2="${Hh - b + 6}" stroke="var(--mut)" visibility="hidden"/><circle id="cc" r="6" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/><text x="${P[top][0]}" y="${P[top][1] - 10}" text-anchor="${an}">${fmt(hi)}</text><text x="0" y="${Hh - 4}">${fmtD(t0)}</text><text x="${W}" y="${Hh - 4}" text-anchor="end">${fmtD(t1)}</text></svg>`;
  const svg = el.firstChild, show = (i, line) => { out.textContent = (line ? fmtD(pts[i].t) + '  ' : '') + fmt(pts[i].v); const c = svg.querySelector('#cc'), x = svg.querySelector('#cx'); c.setAttribute('cx', P[i][0]); c.setAttribute('cy', P[i][1]); x.setAttribute('x1', P[i][0]); x.setAttribute('x2', P[i][0]); x.setAttribute('visibility', line ? 'visible' : 'hidden'); };
  show(pts.length - 1);
  const at = e => { const x = e.clientX - svg.getBoundingClientRect().left; let k = 0; P.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(P[k][0] - x)) k = i; }); show(k, true); };
  svg.onpointermove = at; svg.onpointerdown = at; svg.onpointerleave = () => show(pts.length - 1);
}
function exEditor(e, fn, name) {
  const d = e ? { ...e, secondary: [...e.secondary] } : { id: 'c-' + uid(), name: name || '', primary: 'chest', secondary: [], equip: 'bb', move: 'iso', track: 'wr', cues: [], mistakes: [], custom: true }, used = e && A.hist[e.id];
  const sel = (n, k, o, dis) => `<label class="f">${n}<select ${dis ? 'disabled' : ''} ${onCh(t => { d[k] = t.value; })}>${Object.entries(o).map(([v, l]) => `<option value="${v}" ${d[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  const L = open(() => `<div class="stackv" style="gap:18px"><label class="f">Name<input type="text" id="en" maxlength="80" autocomplete="off" value="${esc(d.name)}" ${onIn(t => { d.name = t.value; })}></label>${sel('Main muscle', 'primary', MUSCLES)}${sel('Equipment', 'equip', EQUIP)}${sel('Movement', 'move', MOVES)}${sel('What you log', 'track', { wr: 'Weight and reps', br: 'Reps, with optional added weight', as: 'Assisted reps', t: 'Time', dt: 'Distance and time' }, used)}${used ? '<p class="sm mut">This can’t change because you’ve already logged sets with it.</p>' : ''}<div><b>Other muscles</b><div class="chips" style="margin-top:8px">${Object.entries(MUSCLES).map(([k, n]) => `<button class="chip" aria-pressed="${d.secondary.includes(k)}" ${on(t => { const i = d.secondary.indexOf(k); i < 0 ? d.secondary.push(k) : d.secondary.splice(i, 1); t.setAttribute('aria-pressed', i < 0); })}>${n}</button>`).join('')}</div></div><label class="f">Form cues, one per line<textarea ${onIn(t => { d.cues = t.value.split('\n'); })}>${esc(d.cues.join('\n'))}</textarea></label><label class="f">Common mistakes, one per line<textarea ${onIn(t => { d.mistakes = t.value.split('\n'); })}>${esc(d.mistakes.join('\n'))}</textarea></label></div>`, { title: e ? 'Edit exercise' : 'New exercise',
    foot: () => `<button class="btn pri wide big" ${on(() => { d.name = d.name.trim(); if (!d.name) { toast('Give it a name first'); return $('#en').focus(); } if ([...custom, ...LIBRARY].some(x => x.id !== d.id && !x.archived && flat(x.name) === flat(d.name))) return toast('You already have an exercise with that name'); const c = cleanExercise({ ...d, cues: d.cues.map(s => s.trim()), mistakes: d.mistakes.map(s => s.trim()), secondary: d.secondary.filter(m => m !== d.primary) }); Store.put('x:' + c.id, c); load(); close(L); fn(c.id); })}>Save exercise</button>` });
}

/* ---------- routines ---------- */
function routinePage(r0) {
  const r = JSON.parse(JSON.stringify(r0)), save = () => { Store.put('r:' + r.id, r); load(); };
  const upd = () => { save(); draw(L); };
  const stp = (v, a, b, label, f = x => x) => `<div class="step"><button aria-label="${label} down" ${on(a)}>${ic('minus')}</button><span class="n">${f(v)}</span><button aria-label="${label} up" ${on(b)}>${ic('plus')}</button></div>`;
  const L = open(() => `<div class="stackv" style="gap:14px"><label class="f">Name<input type="text" maxlength="80" autocomplete="off" value="${esc(r.name)}" ${onIn(t => { r.name = t.value; save(); })}></label>
    ${r.ex.map((x, i) => { const e = exOf(x.exId), T = e.track, inc = T === 't' ? 5 : T === 'dt' ? 60 : 1; return `<div class="re">${i && r.ex[i - 1].ss ? `<p class="ssl">${ic('link')} Superset with the one above</p>` : ''}<div class="hrow" style="margin:0"><h3 class="grow">${esc(e.name)}</h3><button class="icb" aria-label="Options for ${esc(e.name)}" ${on(() => menu(e.name, [i && ['Move up', () => { [r.ex[i - 1], r.ex[i]] = [r.ex[i], r.ex[i - 1]]; upd(); }], i < r.ex.length - 1 && ['Move down', () => { [r.ex[i + 1], r.ex[i]] = [r.ex[i], r.ex[i + 1]]; upd(); }], i < r.ex.length - 1 && [x.ss ? 'Remove superset link' : 'Superset with next', () => { x.ss = !x.ss; upd(); }], ['Swap exercise', () => picker('Swap ' + e.name, ([id]) => { x.exId = id; if (exOf(id).track !== T) x.reps = { t: 45, dt: 1200 }[exOf(id).track] || 10; upd(); }, { one: true, like: x.exId })], ['History and form', () => exPage(x.exId)], ['Remove', () => { const old = r.ex.splice(i, 1)[0]; upd(); toast(`Removed ${e.name}`, () => { r.ex.splice(i, 0, old); upd(); }); }]]))}>${ic('more')}</button></div><div class="rs"><div><span>Sets</span>${stp(x.sets, () => { x.sets = Math.max(1, x.sets - 1); upd(); }, () => { x.sets = Math.min(20, x.sets + 1); upd(); }, 'Sets')}</div><div><span>${T === 't' || T === 'dt' ? 'Time' : 'Reps'}</span>${stp(x.reps, () => { x.reps = Math.max(inc, x.reps - inc); upd(); }, () => { x.reps += inc; upd(); }, 'Reps', T === 't' || T === 'dt' ? mmss : undefined)}</div></div></div>`; }).join('')}
    ${r.ex.length ? '' : '<p class="mut">Add the exercises you want in this routine. Changes save as you go.</p>'}<button class="btn ${r.ex.length ? '' : 'pri'}" ${on(() => picker('Add exercises', ids => { ids.forEach(id => r.ex.push({ exId: id, sets: exOf(id).track === 'dt' ? 1 : 3, reps: { t: 45, dt: 1200 }[exOf(id).track] || 10, rest: null, ss: false })); upd(); }))}>${ic('plus')} Add exercise</button></div>`,
    { title: 'Edit routine', foot: () => `<button class="btn pri wide big" ${r.ex.length ? '' : 'disabled'} ${on(() => startRoutine(r))}>Start workout</button>`, onClose: () => { if (!r.ex.length && Store.get('r:' + r.id)) Store.del('r:' + r.id); else if (!r.name.trim()) { r.name = 'Routine'; save(); } load(); render(); } });
}
const newRoutine = () => routinePage({ id: uid(), name: 'New routine', at: Date.now(), ex: [] });
const starterSheet = () => sheet('Starter routines', () => `<p class="mut">Add one, then change anything you like.</p><div>${STARTERS.map(s => `<button class="li" ${on(() => { const r = cleanRoutine({ ...s, id: uid(), at: Date.now() }); Store.put('r:' + r.id, r); load(); refresh(); toast(`${s.name} added to your routines`); })}><span class="grow"><b>${s.name}</b><small>${s.ex.map(x => exOf(x.exId).name).join(', ')}</small></span>${ic('plus')}</button>`).join('')}</div>`);
const thumb = exs => `<span class="th" style="background-image:url(img/${imgFor(exs)}.jpg)"></span>`;
const lastDone = r => { for (let i = workouts.length - 1; i >= 0; i--) if (workouts[i].routineId === r.id) return workouts[i].start; return 0; };
const routineRow = (r, more) => `<div class="li">${thumb(r.ex)}<button class="grow" style="min-height:48px" ${on(() => more ? routinePage(r) : startRoutine(r))}><b>${esc(r.name)}</b><small>${plural(r.ex.length, 'exercise')}${lastDone(r) ? ', last done ' + ago(lastDone(r)).toLowerCase().replace(/^([a-z]{3} \d)/, m => m[0].toUpperCase() + m.slice(1)) : ''}</small></button>${more ? `<button class="icb" aria-label="Options for ${esc(r.name)}" ${on(() => menu(r.name, [['Edit', () => routinePage(r)], ['Duplicate', () => { const c = { ...r, id: uid(), name: r.name + ' copy', at: Date.now() }; Store.put('r:' + c.id, c); load(); refresh(); }], ['Delete', () => { Store.del('r:' + r.id); load(); refresh(); toast('Routine deleted', () => { Store.put('r:' + r.id, r); load(); refresh(); }); }]]))}>${ic('more')}</button>` : ''}<button class="btn" aria-label="Start ${esc(r.name)}" style="min-height:46px" ${on(() => startRoutine(r))}>Start</button></div>`;

/* ---------- tabs ---------- */
const prRow = p => `<button class="li" ${on(() => exPage(p.exId))}><span class="grow"><b>${esc(exOf(p.exId).name)}</b><small>${METRICS[p.k].name}, ${ago(p.at).replace('Today', 'today').replace('Yesterday', 'yesterday')}</small></span><span class="n">${METRICS[p.k].fmt(p.v, u())}</span></button>`;
const wRow = w => `<button class="li" ${on(() => workoutPage(w.id))}><span class="grow"><b>${esc(w.name)}</b><small>${ago(w.start)}, ${dur(w)}, ${plural(doneSets(w), 'set')}</small></span>${A.prs.some(p => p.wid === w.id) ? '<span class="chip" aria-pressed="true">PR</span>' : ''}${ic('right')}</button>`;
function streak() { const wk = new Set(workouts.map(w => dkey(monday(w.start)))); let d = monday(Date.now()), n = 0; if (!wk.has(dkey(d))) d = addDays(d, -7); while (wk.has(dkey(d))) { n++; d = addDays(d, -7); } return n; }
/* ---------- shared look ---------- */
const topBar = (t, sub) => `<header class="top"><span class="mark" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M4 46h92v8H4zM16 32h11v36H16zM30 18h14v64H30zM56 18h14v64H56zM73 32h11v36H73z"/></svg></span><div class="grow"><h1>${t}</h1>${sub ? `<span class="mut sm">${sub}</span>` : ''}</div><button class="icb" aria-label="Profile" ${on(() => go('profile'))}>${ic('menu')}</button></header>`;
function musclesOf(exs) { const c = {}; exs.forEach(x => { const e = exOf(x.exId), n = Array.isArray(x.sets) ? x.sets.length : x.sets; c[e.primary] = (c[e.primary] || 0) + n; }); return Object.keys(c).sort((a, b) => c[b] - c[a]); }
const chipsFor = exs => musclesOf(exs).slice(0, 4).map(m => MUSCLES[m]);
/* the picture follows the workout: rack for legs, dumbbells, kettlebells for conditioning, else a barbell */
function imgFor(exs) {
  const E = exs.map(x => exOf(x.exId)), n = E.length, share = f => E.filter(f).length / (n || 1);
  if (n && share(e => ['quads', 'hams', 'glutes', 'calves', 'adductors'].includes(e.primary)) >= .5) return 'rack';
  if (n && share(e => ['bw', 'kb', 'cd', 'ot'].includes(e.equip)) > .5) return 'kettle';
  return n && !['bb', 'sm', 'tb'].includes(E[0].equip) ? 'dumbbells' : 'barbell';
}
const estMin = r => Math.max(5, Math.round(r.ex.reduce((a, x) => { const e = exOf(x.exId); return a + (e.track === 'dt' ? x.sets * x.reps : x.sets * (40 + restFor(x))); }, 0) / 300) * 5);
const heroCard = (img, title, chips, stats, btns, tag) => `<section class="hero"><div class="pic" style="background-image:url(img/${img}.jpg)">${tag ? `<span class="tag">${tag}</span>` : ''}<h2>${esc(title)}</h2>${chips.length ? `<div class="mch">${chips.map(c => `<span>${c}</span>`).join('')}</div>` : ''}</div>${stats.length ? `<div class="tri">${stats.map(([b, l, c]) => `<div><b class="${c || ''}">${b}</b><span>${l}</span></div>`).join('')}</div>` : ''}<div class="hb">${btns}</div></section>`;
function homeHTML() {
  const mon = addDays(monday(Date.now()), ui.wk * 7), wk = workouts.filter(w => w.start >= mon && w.start < addDays(mon, 7)), pre = workouts.filter(w => w.start >= addDays(mon, -7) && w.start < mon), vol = l => l.reduce((a, w) => a + volume(w, exOf), 0);
  const next = [...routines].filter(r => r.ex.length).sort((a, b) => lastDone(a) - lastDone(b))[0], st = streak(), v = vol(wk), pv = vol(pre);
  const sun = addDays(mon, 6), md = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const days = Array.from({ length: 7 }, (_, i) => { const d = addDays(mon, i); return { d, l: wk.filter(w => dkey(w.start) === dkey(d)) }; });
  const card = active ? heroCard(imgFor(active.ex), active.name, chipsFor(active.ex), [[new Set(active.ex.map(x => x.exId)).size, 'Exercises'], [doneSets(active), 'Sets logged'], [mmss((Date.now() - active.start) / 1000), 'Time', 'el']], `<button class="btn pri" ${on(() => go('workout'))}>Resume</button>`, 'In progress')
    : next ? heroCard(imgFor(next.ex), next.name, chipsFor(next.ex), [[next.ex.length, 'Exercises'], [next.ex.reduce((a, x) => a + x.sets, 0), 'Sets'], [estMin(next), 'Minutes']], `<button class="btn" ${on(() => routinePage(next))}>View workout</button><button class="btn pri" ${on(() => startRoutine(next))}>Start workout</button>`, 'Up next')
    : heroCard('barbell', 'Log your first workout', [], [], `<button class="btn" ${on(() => begin('Workout', () => []))}>Start empty</button><button class="btn pri" ${on(starterSheet)}>Choose a routine</button>`);
  const link = (i, t, sub, fn) => `<button class="li lk" ${on(fn)}>${ic(i)}<span class="grow"><b>${t}</b><small>${sub}</small></span>${ic('right')}</button>`, eaten = sumFood(dayOf(new Date()).entries).k;
  return `<div class="pad">${topBar('DeezoFit', new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))}
  <section class="wkb"><div class="hrow"><button class="icb" aria-label="Previous week" ${on(() => { ui.wk--; render(); })}>${ic('back')}</button><button class="pill" ${on(() => { ui.wk = 0; render(); })}>${md(mon)} – ${md(sun)}</button><button class="icb" aria-label="Next week" ${ui.wk < 0 ? '' : 'disabled'} ${on(() => { ui.wk++; render(); })}>${ic('right')}</button></div>
  <div class="week">${days.map(({ d, l }) => { const nm = d.toLocaleDateString('en-US', { weekday: 'short' }), c = `${dkey(d) === dkey(Date.now()) ? 'today' : ''} ${l.length ? 'did' : ''}`, h = `<i></i><span>${nm}</span><b>${d.getDate()}</b>`; return l.length ? `<button class="${c}" aria-label="${nm}, ${plural(l.length, 'workout')}" ${on(() => workoutPage(l[l.length - 1].id))}>${h}</button>` : `<div class="${c}">${h}</div>`; }).join('')}</div></section>
  ${card}
  <section><div class="hrow"><h2>${ui.wk ? 'That week' : 'This week'}</h2>${pv ? `<span class="sm mut">Week before ${big(wt(pv))} ${u()}</span>` : ''}</div><div class="stats"><div><b>${wk.length}</b><span>workout${wk.length === 1 ? '' : 's'}</span></div><div><b>${big(wt(v))}</b><span>${u()} lifted</span></div><div><b>${st}</b><span>week streak</span></div></div></section>
  <section class="list">${link('food', 'Food today', plan ? `${big(eaten)} of ${big(makePlan(plan).k)} cals` : eaten ? big(eaten) + ' cals logged' : 'Set a daily target', () => { ui.food = 0; go('food'); if (!plan && !eaten) planPage(); })}${link('book', 'Workout logs', 'Your past workouts', () => { ui.hist = 'history'; go('progress'); })}${link('stack', 'Exercise library', `Explore ${LIBRARY.length} exercises`, () => { ui.prog = 'ex'; go('programs'); })}${link('build', 'Workout builder', 'Build your own routine', newRoutine)}</section>
  ${A.prs.length ? `<section><h2>Recent PRs</h2><div class="list">${A.prs.slice(0, 4).map(prRow).join('')}</div></section>` : ''}
  ${workouts.length ? `<section><h2>Recent workouts</h2><div class="list" id="rw">${workouts.slice(-3).reverse().map(wRow).join('')}</div></section>` : ''}</div>`;
}
const workoutHTML = () => `<div class="pad">${topBar('Workout')}<button class="btn pri big wide" ${on(() => begin('Workout', () => []))}>Start empty workout</button>
  <section><h2>Your routines</h2>${routines.length ? `<div class="list">${routines.map(r => routineRow(r)).join('')}</div>` : `<div class="empty"><p>No routines yet. Add a ready-made one or build your own.</p><div class="chips"><button class="btn" ${on(starterSheet)}>Starter routines</button><button class="btn" ${on(newRoutine)}>Build my own</button></div></div>`}</section>
  ${workouts.length ? `<section><h2>Repeat a workout</h2><div class="list">${workouts.slice(-4).reverse().map(w => `<button class="li" ${on(() => repeatWorkout(w))}>${thumb(w.ex)}<span class="grow"><b>${esc(w.name)}</b><small>${ago(w.start)}: ${esc(w.ex.map(x => exOf(x.exId).name).join(', '))}</small></span></button>`).join('')}</div></section>` : ''}
  <section><h2>Calculators</h2><div class="row2"><button class="btn" ${on(() => plateSheet())}>Plates</button><button class="btn" ${on(() => warmSheet())}>Warm-up</button></div></section></div>`;
const seg = (k, o) => `<div class="seg">${o.map(([v, n]) => `<button aria-pressed="${ui[k] === v}" ${on(() => { ui[k] = v; $('#view').scrollTop = 0; render(); })}>${n}</button>`).join('')}</div>`;
const programsHTML = () => `<div class="pad">${topBar('Programs')}${seg('prog', [['routines', 'Routines'], ['ex', 'Exercises']])}${ui.prog === 'ex' ? libraryHTML() : `<div class="stackv"><div class="row2"><button class="btn pri" ${on(newRoutine)}>${ic('plus')} New routine</button><button class="btn" ${on(starterSheet)}>Starters</button></div>${routines.length ? `<div class="list">${routines.map(r => routineRow(r, true)).join('')}</div>` : '<div class="empty"><h3>No routines yet</h3><p class="mut">A routine is a saved list of exercises with sets and reps. Start one and last time’s numbers are already filled in.</p></div>'}</div>`}</div>`;
function histList() {
  const q = flat(ui.q), l = [...workouts].reverse().filter(w => (!ui.day || dkey(w.start) === ui.day) && (!q || flat(w.name + ' ' + w.note + ' ' + w.ex.map(x => exOf(x.exId).name + x.note + x.sets.map(s => s.note).join('')).join(' ') + new Date(w.start).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })).includes(q)));
  const n = histList.n || 30;
  return l.length ? l.slice(0, n).map(wRow).join('') + (l.length > n ? `<button class="txt" ${on(() => { histList.n = n + 50; put($('#hl'), histList); })}>Show more</button>` : '') : '<p class="mut">No workouts match.</p>';
}
function progressHTML() {
  if (!workouts.length) return `<div class="pad">${topBar('Progress')}<div class="empty"><h3>Nothing here yet</h3><p class="mut">Finish a workout and it shows up here with its calendar day, sets and any PRs.</p><button class="btn pri" ${on(() => go('workout'))}>Start a workout</button></div></div>`;
  let body;
  if (ui.hist === 'prs') body = A.prs.length ? `<div class="list">${A.prs.slice(0, 100).map(prRow).join('')}</div>` : '<div class="empty"><h3>No PRs yet</h3><p class="mut">The first time you do an exercise sets your baseline. Beat it and the PR lands here.</p></div>';
  else {
    const m = ui.month || new Date(new Date().getFullYear(), new Date().getMonth(), 1), y = m.getFullYear(), mo = m.getMonth(), has = new Set(workouts.map(w => dkey(w.start))), n = new Date(y, mo + 1, 0).getDate(), mv = d => { ui.month = new Date(y, mo + d, 1); ui.day = null; render(); };
    body = `<section><div class="hrow"><button class="icb" aria-label="Previous month" ${on(() => mv(-1))}>${ic('back')}</button><h2>${m.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2><button class="icb" aria-label="Next month" ${on(() => mv(1))}>${ic('right')}</button></div><div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}${'<div></div>'.repeat((m.getDay() + 6) % 7)}${Array.from({ length: n }, (_, i) => { const k = dkey(new Date(y, mo, i + 1)), t = k === dkey(Date.now()) ? 'today' : ''; return has.has(k) ? `<button class="${t}" aria-pressed="${ui.day === k}" aria-label="Workouts on ${m.toLocaleDateString('en-US', { month: 'long' })} ${i + 1}" ${on(() => { ui.day = ui.day === k ? null : k; render(); })}>${i + 1}</button>` : `<div class="${t}">${i + 1}</div>`; }).join('')}</div></section>
    <section><div class="hrow"><h2>${ui.day ? 'That day' : 'All workouts'}</h2>${ui.day ? `<button class="txt" ${on(() => { ui.day = null; render(); })}>Show all</button>` : `<span class="mut">${workouts.length}</span>`}</div><input type="search" aria-label="Search workouts" placeholder="Search by exercise, name, note or date" value="${esc(ui.q)}" ${onIn(t => { ui.q = t.value; put($('#hl'), histList); })}><div class="list" id="hl">${histList()}</div></section>`;
  }
  return `<div class="pad">${topBar('Progress')}${seg('hist', [['history', 'History'], ['prs', 'PRs']])}${body}</div>`;
}

/* ---------- food ---------- */
const dk = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayOf = d => Store.get('d:' + dk(d)) || { entries: [] };
const foodDate = () => addDays(day0(Date.now()), ui.food);
const saveDay = (d, entries) => { Store.put('d:' + dk(d), { entries }); refresh(); };
const n1 = x => Math.round(x * 10) / 10, qtyTxt = q => Math.round(q * 100) / 100;
const mealNow = () => { const h = new Date().getHours(); return h < 11 ? 0 : h < 15 ? 1 : h < 17 ? 3 : h < 22 ? 2 : 3; };
const portion = e => e.qty === 1 ? e.serv : `${qtyTxt(e.qty)} × ${e.serv}`;
const entryOf = (f, qty, meal) => ({ id: uid(), food: f.id || null, name: f.name, serv: f.serv, g: f.g || 0, k: f.k, p: f.p, c: f.c, f: f.f, ...extras(f), qty, meal, at: Date.now() });
const macroLine = m => `${n1(m.p)}g protein, ${n1(m.c)}g carbs, ${n1(m.f)}g fat`;
const extraLine = (f, q = 1) => [f.fb != null && `${n1(f.fb * q)}g fiber`, f.sg != null && `${n1(f.sg * q)}g sugar`, f.na != null && `${big(f.na * q)}mg sodium`].filter(Boolean).join(', ');
/* fiber goal: 14 g per 1,000 calories. Sugar and sodium are only known for scanned or typed-in foods. */
function extraRow(l, P) {
  if (!l.length) return ''; const x = sumExtra(l), g = P ? Math.round(P.k * .014) : 0, more = ['sg', 'na'].filter(k => x[k].has);
  return `<div class="xt"><span class="mut">Fiber</span><b>${n1(x.fb.v)}<small>${g ? ' / ' + g : ''}g</small></b></div>${more.length ? `<p class="sm mut" style="margin-top:8px">${more.map(k => k === 'sg' ? `${n1(x.sg.v)}g sugar` : `${big(x.na.v)}mg sodium`).join(', ')}${more.some(k => x[k].miss) ? ` from ${plural(Math.max(x.sg.has, x.na.has), 'food')} with a label` : ''}</p>` : ''}`;
}
function foodHTML() {
  const d = foodDate(), day = dayOf(d), t = sumFood(day.entries), P = plan && makePlan(plan), left = P ? P.k - t.k : 0, prev = dayOf(addDays(d, -1));
  const label = ui.food === 0 ? 'Today' : ui.food === -1 ? 'Yesterday' : ui.food === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const bar = (n, v, g) => `<div><div class="hrow" style="margin:0"><span class="mut sm">${n}</span></div><b>${Math.round(v)}<small>${g ? ' / ' + g : ''}g</small></b><div class="mb"><i style="width:${g ? clamp(v / g * 100, 0, 100) : 0}%"></i></div></div>`;
  return `<div class="pad">${topBar('Food')}
  <div class="hrow" style="margin:0"><button class="icb" aria-label="Previous day" ${on(() => { ui.food--; render(); })}>${ic('back')}</button><button class="pill" ${on(() => { ui.food = 0; render(); })}>${label}</button><button class="icb" aria-label="Next day" ${on(() => { ui.food++; render(); })}>${ic('right')}</button></div>
  <section><p class="mut">${P ? left >= 0 ? 'Calories left' : 'Over target by' : 'Calories eaten'}</p><div class="huge"><b id="kleft">${big(P ? Math.abs(left) : t.k)}</b><span>${P ? 'of ' + big(P.k) : 'cals'}</span></div>
  ${P ? `<div class="mb big"><i style="width:${clamp(t.k / P.k * 100, 0, 100)}%"></i></div>` : ''}<div class="mac">${bar('Protein', t.p, P && P.p)}${bar('Carbs', t.c, P && P.c)}${bar('Fat', t.f, P && P.f)}</div>${extraRow(day.entries, P)}</section>
  <div class="stackv"><div class="row2"><button class="btn pri" ${on(() => addFood(mealNow()))}>${ic('plus')} Log food</button><button class="btn" ${on(() => scanLabel(mealNow()))}>${ic('scan')} Scan label</button></div>${P ? '' : `<button class="btn wide" ${on(planPage)}>Set my daily target</button>`}</div>
  ${MEALS.map((m, i) => { const l = day.entries.filter(e => e.meal === i), y = prev.entries.filter(e => e.meal === i); return `<section><div class="hrow"><h2>${m}</h2>${l.length ? `<span class="mut" style="margin-left:auto">${big(sumFood(l).k)} cals</span>` : ''}<button class="icb" style="margin:-6px -10px -6px 0" aria-label="Add to ${m}" ${on(() => addFood(i))}>${ic('plus')}</button></div>${l.length ? `<div class="list">${l.map(e => `<button class="li" ${on(() => portionSheet(e, e))}><span class="grow"><b>${esc(e.name)}</b><small>${esc(portion(e))}</small></span><span class="n">${big(e.k * e.qty)}</span></button>`).join('')}</div>` : y.length ? `<button class="li" ${on(() => { const old = day.entries; saveDay(d, [...old, ...y.map(e => ({ ...e, id: uid(), at: Date.now() }))]); toast(`${m} copied`, () => saveDay(d, old)); })}><span class="grow"><b>Same as the day before</b><small>${esc(y.map(e => e.name).join(', '))}</small></span><span class="n mut">${big(sumFood(y).k)}</span></button>` : '<p class="mut">Nothing logged</p>'}</section>`; }).join('')}
  ${P ? `<section class="list"><button class="li lk" ${on(planPage)}>${ic('fall')}<span class="grow"><b>Your plan</b><small>${GOALS[plan.goal]}, ${big(P.k)} cals a day</small></span>${ic('right')}</button></section>` : ''}
  <p class="sm mut">Built-in foods use typical values. For a packaged food, scan its label.</p></div>`;
}
/* most recent foods first, each with the portion used last time */
function recents() {
  const seen = new Set(), out = [];
  for (let i = 1; i > -45 && out.length < 25; i--) [...dayOf(addDays(day0(Date.now()), i)).entries].reverse().forEach(e => { const k = e.food || flat(e.name) + e.k; if (!seen.has(k)) { seen.add(k); out.push(e); } });
  return out;
}
function addFood(meal) {
  const d = foodDate(); let q = '', group = '', count = 0;
  const log = (f, qty) => { const e = entryOf(f, qty, meal); count++; saveDay(d, [...dayOf(d).entries, e]); toast(`${f.name} added to ${MEALS[meal].toLowerCase()}`, () => { count = Math.max(0, count - 1); saveDay(d, dayOf(d).entries.filter(x => x.id !== e.id)); }); };
  const row = (f, qty = 1) => `<div class="li"><button class="grow" style="min-height:48px" ${on(() => portionSheet({ ...f, qty, meal }, null, (x, m) => { meal = m; log(f, x); }))}><b>${esc(f.name)}</b><small>${big(f.k * qty)} cals, ${esc(portion({ ...f, qty }))}</small></button><button class="icb addb" aria-label="Add ${esc(f.name)}" ${on(() => log(f, qty))}>${ic('plus')}</button></div>`;
  const rows = () => {
    const words = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), mine = myFoods.filter(f => !f.archived), hit = f => { const h = flat(f.name); return words.every(w => h.includes(w) || (w.length > 3 && w.endsWith('s') && h.includes(w.slice(0, -1)))); };
    if (!words.length && !group) { const rc = recents(); return `${rc.length ? `<h3>Recent</h3>${rc.map(e => row({ ...e, id: e.food }, e.qty)).join('')}` : ''}${mine.length ? `<h3>Your foods</h3>${mine.map(f => row(f)).join('')}` : ''}<h3>All foods</h3>${FOODS.map(f => row(f)).join('')}`; }
    const l = [...mine.filter(f => !group && hit(f)), ...FOODS.filter(f => (!group || f.group === group) && hit(f))].sort((a, b) => (words.length ? flat(b.name).startsWith(words[0]) - flat(a.name).startsWith(words[0]) : 0));
    return l.length ? l.map(f => row(f)).join('') : `<div class="empty"><h3>No match for “${esc(q)}”</h3><p class="mut">Create it once from the label and it’s saved for next time.</p><button class="btn" ${on(() => foodEditor(null, q, f => { draw(L); }))}>Create food</button></div>`;
  };
  const again = () => put($('#fl'), rows);
  const L = open(() => `<div class="stackv" style="gap:14px"><input type="search" aria-label="Search foods" placeholder="Search foods" autocomplete="off" value="${esc(q)}" ${onIn(t => { q = t.value; again(); })}><div class="hs">${MEALS.map((m, i) => `<button class="chip" aria-pressed="${i === meal}" ${on(() => { meal = i; draw(L); })}>${m}</button>`).join('')}</div>
    <button class="btn wide" ${on(() => scanLabel(meal, () => { count++; draw(L); }))}>${ic('scan')} Scan a nutrition label</button>
    <div class="row2"><button class="btn" ${on(() => quickAdd(f => log(f, 1)))}>Quick add</button><button class="btn" ${on(() => foodEditor(null, '', () => draw(L)))}>Create food</button></div>
    <div class="hs">${['', 'Protein', 'Carbs', 'Fruit', 'Vegetables', 'Dairy', 'Fats', 'Meals', 'Snacks', 'Sweets', 'Sauces', 'Drinks'].map(g => `<button class="chip" aria-pressed="${g === group}" ${on(() => { group = g; draw(L); })}>${g || 'All'}</button>`).join('')}</div><div class="list" id="fl">${rows()}</div></div>`,
    { title: 'Log food', foot: () => count ? `<button class="btn pri wide" ${on(() => close(L))}>Done, ${count} added</button>` : '' });
}
/* change how much; entry = the logged item being edited, or null when adding */
function portionSheet(f, entry, add) {
  const d = foodDate(); let qty = f.qty || 1, meal = f.meal, grams = false; const mine = f.food || f.id, own = myFoods.find(x => x.id === mine && !x.archived);
  const out = () => { const m = sumFood([{ ...f, qty }]); return `<div class="huge"><b>${big(m.k)}</b><span>cals</span></div><p class="mut">${macroLine(m)}${extraLine(f, qty) ? '<br>' + extraLine(f, qty) : ''}</p>`; };
  put($('#toast'), () => '');
  const L = sheet(f.name, () => `<div id="po">${out()}</div><div class="dialw"><span>${grams ? 'Grams' : 'Serv.'}</span><div class="dial"></div></div><p class="sm mut">1 serving is ${esc(f.serv)}${f.g ? ` (${big(f.g)} g)` : ''}</p>
    ${f.g ? `<div class="seg"><button aria-pressed="${!grams}" ${on(() => { grams = false; draw(L); })}>Servings</button><button aria-pressed="${grams}" ${on(() => { grams = true; draw(L); })}>Grams</button></div>` : ''}
    <div class="hs">${MEALS.map((m, i) => `<button class="chip" aria-pressed="${i === meal}" ${on(() => { meal = i; draw(L); })}>${m}</button>`).join('')}</div>
    <button class="btn pri wide big" ${on(() => { if (!(qty > 0)) return toast('Set an amount above zero'); close(L); if (entry) saveDay(d, dayOf(d).entries.map(e => e.id === entry.id ? { ...e, qty, meal } : e)); else add(qty, meal); })}>${entry ? 'Save' : 'Add to ' + MEALS[meal].toLowerCase()}</button>
    ${entry ? `<button class="btn wide" ${on(() => { close(L); const old = dayOf(d).entries; saveDay(d, old.filter(e => e.id !== entry.id)); toast('Removed', () => saveDay(d, old)); })}>Remove</button>` : ''}${own && !entry ? `<button class="btn wide" ${on(() => { close(L); foodEditor(own, '', refresh); })}>Edit this food</button>` : ''}`,
    { after: el => { const get = () => grams ? Math.round(qty * f.g) : qtyTxt(qty), ch = v => { qty = grams ? v / f.g : v; $('#po', el).innerHTML = out(); }; dial(el.querySelector('.dial'), { get, step: grams ? 5 : .25, max: grams ? 2000 : 30, label: grams ? 'Grams' : 'Servings', change: ch, type: () => keypad(grams ? 'Grams' : 'Servings', { dec: !grams, val: get(), fn: v => { ch(clamp(v, 0, grams ? 2000 : 30)); draw(L); } }) }); } });
}
const numF = (id, label, v) => `<label class="f">${label}<input type="text" inputmode="decimal" autocomplete="off" id="${id}" value="${v ?? ''}"></label>`;
const readN = id => { const v = parseFloat($('#' + id).value.replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : 0; };
const macroInputs = f => `${numF('fk', 'Calories', f.k)}<div class="row3">${numF('fp', 'Protein g', f.p)}${numF('fc', 'Carbs g', f.c)}${numF('ff', 'Fat g', f.f)}</div>`;
const extraInputs = f => `<div class="row3">${numF('fb', 'Fiber g', f.fb)}${numF('sg', 'Sugar g', f.sg)}${numF('na', 'Sodium mg', f.na)}</div>`;
const readExtras = () => Object.fromEntries(['fb', 'sg', 'na'].map(k => [k, $('#' + k).value.trim() ? readN(k) : null]));
const readMacros = () => { const p = readN('fp'), c = readN('fc'), f = readN('ff'); return { k: $('#fk').value.trim() ? readN('fk') : Math.round(p * 4 + c * 4 + f * 9), p, c, f }; };
const quickAdd = fn => { const L = sheet('Quick add', () => `<label class="f">Name (optional)<input type="text" id="fn" maxlength="80" autocomplete="off"></label>${macroInputs({})}<p class="sm mut">Leave calories blank to work them out from the macros.</p><button class="btn pri wide" ${on(() => { const m = readMacros(); if (!m.k) return toast('Enter calories or macros'); const name = $('#fn').value.trim() || 'Quick add'; close(L); fn(cleanFood({ id: uid(), name, serv: '1 serving', ...m })); })}>Add</button>`); };
function foodEditor(f0, name, fn) {
  const f = f0 || { id: 'u-' + uid(), name, serv: '1 serving' };
  const L = sheet(f0 ? 'Edit food' : 'Create food', () => `<label class="f">Name<input type="text" id="fn" maxlength="120" autocomplete="off" value="${esc(f.name)}"></label><div class="row2"><label class="f">Serving<input type="text" id="fs" maxlength="60" autocomplete="off" value="${esc(f.serv)}"></label>${numF('fg', 'Grams (optional)', f.g || '')}</div>${macroInputs(f)}${extraInputs(f)}<button class="btn pri wide" ${on(() => { const n = $('#fn').value.trim(), m = readMacros(); if (!n) return toast('Give it a name first'); if (!m.k && !$('#fk').value.trim()) return toast('Enter calories or macros'); const v = cleanFood({ ...f, name: n, serv: $('#fs').value.trim() || '1 serving', g: readN('fg'), ...m, ...readExtras() }); Store.put('u:' + v.id, v); load(); close(L); toast('Food saved'); fn(v); })}>Save food</button>${f0 ? `<button class="btn wide" ${on(() => { close(L); Store.put('u:' + f.id, { ...f, archived: true }); load(); refresh(); toast('Food deleted', () => { Store.put('u:' + f.id, { ...f, archived: false }); load(); refresh(); }); })}>Delete food</button>` : ''}`);
}

/* ---------- scan a nutrition label ---------- */
let reader = null, readerT, scanTo = null;
function readerOn() { clearTimeout(readerT); if (!reader) { reader = new Worker('ocr/worker.js', { type: 'module' }); reader.postMessage({ id: 0 }); } return reader; }
function readerOff() { clearTimeout(readerT); if (reader) reader.terminate(); reader = null; }
function scanLabel(meal, done) {
  scanTo = { meal, done, d: foodDate() };
  try { readerOn(); readerT = setTimeout(readerOff, 18e4); } catch {} /* warm up while the photo is taken */
  $('#cam').click();
}
for (const q of ['#cam', '#pic']) $(q).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f && scanTo) readPhoto(f, scanTo); };
async function photoPixels(file) {
  const url = URL.createObjectURL(file), i = new Image(); await new Promise((res, rej) => { i.onload = res; i.onerror = () => rej(new Error('photo')); i.src = url; }).catch(e => { URL.revokeObjectURL(url); throw e; });
  const k = Math.min(1, 2400 / Math.max(i.naturalWidth, i.naturalHeight)), w = Math.max(1, Math.round(i.naturalWidth * k)), h = Math.max(1, Math.round(i.naturalHeight * k)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(i, 0, 0, w, h); const px = x.getImageData(0, 0, w, h).data; c.width = c.height = 0; return { url, w, h, px };
}
/* just the label, right way up, so it's easy to compare */
async function labelShot(P, m) {
  if (!m.area) return P.url; const i = new Image(); i.src = P.url; await i.decode(); const a = m.area, side = m.turn % 2, W = side ? P.h : P.w, H = side ? P.w : P.h, k = Math.min(1, 1100 / a.w), c = document.createElement('canvas'); c.width = a.w * k; c.height = a.h * k;
  const x = c.getContext('2d'); x.scale(k, k); x.translate(W / 2 - a.x, H / 2 - a.y); x.rotate(m.turn * Math.PI / 2); x.drawImage(i, -P.w / 2, -P.h / 2, P.w, P.h);
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); return b ? URL.createObjectURL(b) : P.url;
}
async function readPhoto(file, to) {
  let P = null, over = false, slow = 0; const id = uid(); put($('#toast'), () => '');
  const L = sheet('Reading the label', () => `<div class="scan">${P ? `<img src="${P.url}" alt="Your photo">` : ''}<i></i></div><div class="mb big"><i id="sp" style="width:4%"></i></div><p class="mut" id="sm" role="status">This takes a few seconds.</p><button class="btn wide" ${on(() => close(L))}>Cancel</button>`,
    { onClose: () => { clearTimeout(slow); if (!over) { over = true; readerOff(); if (P) URL.revokeObjectURL(P.url); } } });
  const end = fn => { if (over) return; over = true; close(L); fn(); };
  const fail = (t, m) => end(() => { if (P) URL.revokeObjectURL(P.url); scanFailed(t, m, to); });
  try { P = await photoPixels(file); } catch { return fail('Couldn’t open that photo', 'Try taking it again.'); }
  if (over) return URL.revokeObjectURL(P.url); draw(L);
  slow = setTimeout(() => { const m = $('#sm'); if (m) m.textContent = 'Still going. The first scan also downloads the label reader (about 13 MB), then it works offline.'; }, 6000);
  let w; try { w = readerOn(); } catch { return fail('The label reader can’t run here', 'Use the app from your home screen, or type the label in.'); }
  const gone = () => { readerOff(); fail('Couldn’t load the label reader', navigator.onLine === false ? 'The first scan needs internet. After that it works offline.' : 'Check your connection and try again.'); };
  w.onerror = gone;
  w.onmessage = async e => {
    const m = e.data; if (m.id === 0 && m.error) return gone(); if (m.id !== id) return;
    if (m.step) { const b = $('#sp'); if (b) b.style.width = 4 + m.step * 94 + '%'; return; }
    if (m.error) return gone();
    clearTimeout(readerT); readerT = setTimeout(readerOff, 6e4);
    const r = solveLabel(m.passes.map(l => readLabelText(l.join('\n'))));
    if (r.found < 2) return fail('Couldn’t read that label', 'Fill the screen with the Nutrition Facts box, hold steady, and avoid glare.');
    if (over) return; const shot = await labelShot(P, m).catch(() => P.url); if (shot !== P.url) URL.revokeObjectURL(P.url); P.url = shot; end(() => checkLabel(r, shot, to));
  };
  w.postMessage({ id, w: P.w, h: P.h, px: P.px }, [P.px.buffer]);
}
const scanFailed = (t, m, to) => { const L = sheet(t, () => `<p>${m}</p><div class="stackv"><button class="btn pri wide" ${on(() => { close(L); scanLabel(to.meal, to.done); })}>Take another photo</button><button class="btn wide" ${on(() => { close(L); scanTo = to; $('#pic').click(); })}>Choose from my photos</button><button class="btn wide" ${on(() => { close(L); foodEditor(null, '', refresh); })}>Type it in</button></div>`); };
/* what was read, next to the photo; anything unsure is marked */
function checkLabel(r, url, to) {
  let qty = 1, bigPic = false; const names = { k: 'calories', p: 'protein', c: 'carbs', f: 'fat', fb: 'fiber', sg: 'sugar', na: 'sodium' }, main = ['k', 'p', 'c', 'f'], blank = main.filter(k => r[k] == null), unsure = main.filter(k => r[k] != null && !r.sure[k]);
  const save = add => {
    const m = readMacros(); if (!m.k && !$('#fk').value.trim()) return toast('Enter the calories');
    const v = cleanFood({ id: 'u-' + uid(), name: $('#fn').value.trim() || 'Scanned food', serv: $('#fs').value.trim() || '1 serving', g: readN('fg'), ...m, ...readExtras() }); if (add && !(qty > 0)) return toast('Set an amount above zero');
    Store.put('u:' + v.id, v); load(); close(L); if (!add) { refresh(); return toast('Food saved'); }
    const e = entryOf(v, qty, to.meal); saveDay(to.d, [...dayOf(to.d).entries, e]); if (to.done) to.done(); toast(`${v.name} added to ${MEALS[to.meal].toLowerCase()}`, () => saveDay(to.d, dayOf(to.d).entries.filter(x => x.id !== e.id)));
  };
  const L = sheet('Check the label', () => `<button class="pic2" aria-label="Make the photo bigger or smaller" ${on(t => { bigPic = !bigPic; L.el.querySelector('.pic2').classList.toggle('on', bigPic); })}><img src="${url}" alt="Photo of the label"><span>Tap to see it all</span></button>
    <p class="${blank.length || unsure.length ? 'warnt' : 'ok'}" style="margin:0">${blank.length ? `Couldn’t read the ${blank.map(k => names[k]).join(', ')}. Fill in what’s marked.` : unsure.length ? 'These don’t quite add up. Check what’s marked.' : 'The numbers add up. Give them a quick look.'}</p>
    <label class="f">Name<input type="text" id="fn" maxlength="120" autocomplete="off" placeholder="What is it?"></label>
    ${macroInputs(r)}${extraInputs(r)}
    <div class="row2"><label class="f">Serving<input type="text" id="fs" maxlength="60" autocomplete="off" value="${esc(r.serv || '1 serving')}"></label>${numF('fg', 'Grams (optional)', r.g || '')}</div>
    <div class="dialw"><span>Serv.<br>eaten</span><div class="dial"></div></div>
    <button class="btn pri wide big" ${on(() => save(true))}>Add to ${MEALS[to.meal].toLowerCase()}</button>
    <div class="row2"><button class="btn" ${on(() => save(false))}>Save only</button><button class="btn" ${on(() => { close(L); scanLabel(to.meal, to.done); })}>Retake</button></div>`,
    { onClose: () => URL.revokeObjectURL(url), after: el => {
      [['fk', 'k'], ['fp', 'p'], ['fc', 'c'], ['ff', 'f'], ['fb', 'fb'], ['sg', 'sg'], ['na', 'na']].forEach(([i, k]) => { const x = $('#' + i), bad = main.includes(k) ? !r.sure[k] : r[k] != null && !r.sure[k] && !r.fits; x.classList.toggle('warn', bad); x.addEventListener('input', () => x.classList.remove('warn')); });
      const d = el.querySelector('.dial'), show = () => dial(d, { get: () => qtyTxt(qty), step: .25, max: 30, label: 'Servings eaten', change: v => { qty = v; }, type: () => keypad('Servings', { dec: true, val: qtyTxt(qty), fn: v => { qty = clamp(v, 0, 30); show(); } }) }); show();
    } });
}

/* ---------- calorie plan ---------- */
function planPage() {
  const k = u(), d = plan ? { ...plan } : { sex: null, age: 30, h: 177.8, w: k === 'lb' ? 180 / LB : 80, act: 'mod', goal: null, rate: 1 }; let view = plan ? 'result' : 'form', math = false;
  const save = () => { const v = cleanPlan(d); Store.put('n:plan', v); load(); Object.assign(d, v); };
  const chips = (key, o, after) => `<div class="chips">${o.map(([v, n]) => `<button class="chip" aria-pressed="${d[key] === v}" ${on(() => { d[key] = v; if (after) after(v); draw(L); })}>${n}</button>`).join('')}</div>`;
  const rt = r => k === 'lb' ? `${r} lb` : `${n1(r / LB)} kg`;
  const form = () => `<div class="gap"><p class="mut">Used only to estimate your daily calories. It’s stored with the rest of your data.</p>
    <section><h2>Goal</h2>${chips('goal', Object.entries(GOALS), v => { d.rate = v === 'bulk' ? .5 : 1; })}${d.goal === 'cut' || d.goal === 'bulk' ? `<p class="mut sm" style="margin:16px 0 8px">Pace per week</p>${chips('rate', (d.goal === 'cut' ? [.5, 1, 1.5, 2] : [.25, .5, 1]).map(r => [r, rt(r)]))}` : ''}</section>
    <section><h2>About you</h2><div class="stackv">${chips('sex', [['m', 'Male'], ['f', 'Female']])}<div class="dialw"><span>Age</span><div class="dial" data-p="age"></div></div><div class="dialw"><span>Height</span><div class="dial" data-p="h"></div></div><div class="dialw"><span>Weight<br>${k}</span><div class="dial" data-p="w"></div></div></div></section>
    <section><h2>Activity</h2><div class="list">${ACTIVITY.map(([v, n, , s]) => `<button class="li" role="radio" aria-checked="${d.act === v}" ${on(() => { d.act = v; draw(L); })}><span class="grow"><b>${n}</b><small>${s}</small></span><span class="rad">${d.act === v ? ic('check') : ''}</span></button>`).join('')}</div></section></div>`;
  const line = (n, v, b) => `<div class="li"><span class="grow ${b ? '' : 'mut'}">${b ? `<b>${n}</b>` : n}</span><b>${v}</b></div>`;
  const result = () => { const P = makePlan(plan), g = plan.goal, pace = P.custom ? 'Your own target' : g === 'keep' || !P.adj ? 'Hold your weight' : `About ${n1(k === 'lb' ? Math.abs(P.adj) * 7 / KCAL_LB : Math.abs(P.adj) * 7 / KCAL_LB / LB)} ${k} per week`;
    return `<div class="gap"><section><p class="ok">Your plan is ready</p><p class="mut">Your daily target</p><div class="huge"><b>${big(P.k)}</b><span>cals / day</span></div><span class="pace">${ic('fall')}${pace}</span><p class="mut" style="margin-top:16px">${P.floored ? 'Your target is held at a safe minimum, so the pace is slower than you picked.' : P.custom ? 'You set this number yourself.' : { cut: 'Based on your activity and a fat loss goal.', keep: 'Based on your activity, to hold your weight steady.', bulk: 'Based on your activity and a muscle gain goal.' }[g]}</p></section>
    <section><div class="mac">${[['Protein', P.p], ['Carbs', P.c], ['Fat', P.f]].map(([n, v]) => `<div><span class="mut sm" style="display:block">${n}</span><b>${v}<small>g</small></b></div>`).join('')}</div></section>
    <section class="list"><button class="li" aria-expanded="${math}" ${on(() => { math = !math; draw(L); })}><span class="grow"><b>How it adds up</b></span><span class="mut">${math ? 'Hide math' : 'Show math'}</span>${ic(math ? 'up' : 'down')}</button>${math ? line('Energy at rest', big(P.rest) + ' cals') + line('Activity', '× ' + ACTIVITY.find(a => a[0] === plan.act)[2]) : ''}${line('Maintenance', big(P.maint) + ' cals')}${line(P.custom ? 'Your adjustment' : { cut: 'Fat loss adjustment', keep: 'Adjustment', bulk: 'Muscle gain adjustment' }[g], (P.custom ? P.k - P.maint : P.adj).toLocaleString('en-US').replace('-', '−') + ' cals')}${line('Daily target', big(P.k) + ' cals', 1)}</section>
    <div class="row2"><button class="btn" ${on(() => { view = 'form'; draw(L); L.el.querySelector('.body').scrollTop = 0; })}>Edit answers</button><button class="btn" ${on(targetSheet)}>Adjust target</button></div>
    <p class="sm mut">An estimate for adults. Workouts are already counted in your activity level. Check with your doctor first if you’re pregnant or have a medical condition.</p></div>`; };
  const targetSheet = () => { const P = makePlan(plan), T = sheet('Adjust target', () => `${macroInputs(P)}<button class="btn pri wide" ${on(() => { const m = readMacros(); if (m.k < 800) return toast('That’s too low to be a safe daily target'); Object.assign(d, { kcal: Math.round(m.k), p: Math.round(m.p), c: Math.round(m.c), f: Math.round(m.f) }); save(); close(T); draw(L); })}>Save target</button>${P.custom ? `<button class="btn wide" ${on(() => { for (const x of ['kcal', 'p', 'c', 'f']) delete d[x]; save(); close(T); draw(L); })}>Go back to the estimate</button>` : ''}`); };
  const L = open(() => view === 'form' ? form() : result(), { title: 'Daily target',
    foot: () => view === 'form' ? `<button class="btn pri wide" ${on(() => { if (!d.goal) return toast('Pick a goal first'); if (!d.sex) return toast('Pick male or female, the formula needs it'); for (const x of ['kcal', 'p', 'c', 'f']) delete d[x]; save(); view = 'result'; draw(L); L.el.querySelector('.body').scrollTop = 0; })}>See my target</button>` : `<button class="btn pri wide" ${on(() => { close(L); if (tab !== 'food') go('food'); addFood(mealNow()); })}>${dayOf(new Date()).entries.length ? 'Log food' : 'Log my first meal'}</button>`,
    after: el => el.querySelectorAll('[data-p]').forEach(x => { const key = x.dataset.p, inch = k === 'lb', o = key === 'age' ? { step: 1, max: 100, get: () => d.age, set: v => { d.age = Math.max(18, v); } } : key === 'h' ? { step: 1, max: inch ? 96 : 240, get: () => Math.round(inch ? d.h / 2.54 : d.h), set: v => { d.h = Math.max(90, inch ? v * 2.54 : v); }, fmt: inch ? v => `${Math.floor(v / 12)}′${v % 12}″` : undefined } : { step: 1, max: 700, get: () => wt(d.w), set: v => { d.w = Math.max(30, fromU(v, k)); } };
      dial(x, { ...o, label: { age: 'Age', h: 'Height', w: 'Weight' }[key], change: o.set, type: () => keypad({ age: 'Age', h: inch ? 'Height in inches' : 'Height in cm', w: 'Weight in ' + k }[key], { dec: key === 'w', val: o.get(), fn: v => { o.set(clamp(v, 0, o.max)); draw(L); } }) }); }) });
}

/* ---------- profile ---------- */
const framed = () => { try { return self !== top; } catch { return true; } };
const standalone = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone;
let installEv = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (tab === 'profile') render(); });
function profileHTML() {
  const sw = (t, k, sub, fn) => `<button class="li" role="switch" aria-checked="${!!set[k]}" ${on(() => fn ? fn() : saveSet({ [k]: !set[k] }))}><span class="grow"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="sw"></span></button>`;
  const opt = (t, k, o, fn) => `<div class="stackv" style="gap:8px;padding:10px 0"><b style="font-weight:600">${t}</b><div class="chips">${o.map(([v, n]) => `<button class="chip" aria-pressed="${set[k] === v}" ${on(() => fn ? fn(v) : saveSet({ [k]: v }))}>${n}</button>`).join('')}</div></div>`;
  const k = u(), pk = k === 'lb' ? 'platesLb' : 'platesKg', sk = k === 'lb' ? 'stepLb' : 'stepKg', secs = l => l.map(s => [s, mmss(s)]);
  const unit = v => { if (v === set.unit) return; const std = Math.abs(set.bar - (v === 'kg' ? 45 / LB : 20)) < .01; saveSet({ unit: v, ...(std ? { bar: v === 'kg' ? 20 : 45 / LB } : {}) }); };
  const cl = Store.cloud.status, where = framed() ? 'You’re using the version inside Claude. ' + ({ synced: 'Your data is backed up to this page’s private storage.', syncing: 'Backing up now.', waiting: 'Waiting for a connection to back up.' }[cl] || 'Your data is saved on this device.') : 'Your data is saved on this device only. Export a backup now and then.';
  return `<div class="pad">${topBar('Profile')}
  <section><h2>Units and look</h2>${opt('Weight', 'unit', [['lb', 'lb'], ['kg', 'kg']], unit)}${opt('Theme', 'mode', [['dark', 'Dark'], ['light', 'Light']])}</section>
  <section><h2>Logging</h2>${opt('Effort', 'effort', [['rpe', 'RPE'], ['rir', 'RIR'], ['off', 'Off']])}${opt('Weight dial step', sk, (k === 'lb' ? [1, 2.5, 5, 10] : [.5, 1, 1.25, 2.5, 5]).map(v => [v, v + ' ' + k]))}${k === 'lb' ? '<p class="sm mut">With 5 lb, the dial goes by 2.5 up to 30 lb.</p>' : ''}</section>
  <section><h2>Rest timer</h2>${sw('Start after every set', 'autoRest')}${opt('Compound lifts', 'restMain', secs([90, 120, 150, 180, 240, 300]))}${opt('Isolation and core', 'restIso', secs([30, 45, 60, 75, 90, 120]))}${opt('Warm-up sets', 'restWarm', secs([0, 30, 45, 60, 90]))}
  ${sw('Sound', 'sound', 'On iPhone, the silent switch mutes it')}${navigator.vibrate ? sw('Vibration', 'vibrate') : ''}${navigator.wakeLock ? sw('Keep screen on during workouts', 'awake', 'The alert needs the app open, so leave this on') : ''}${window.Notification && navigator.serviceWorker && !framed() ? sw('Notify me when the app is in the background', 'notify', 'Your phone may delay or block this', async () => { if (set.notify) return saveSet({ notify: false }); const p = await Notification.requestPermission(); if (p === 'granted') saveSet({ notify: true }); else toast('Notifications are blocked in your phone settings'); }) : ''}
  <button class="btn wide" style="margin-top:10px" ${on(() => { unlock(); setTimeout(() => { beep(); if (set.vibrate && navigator.vibrate) navigator.vibrate([200, 100, 200]); }, 60); })}>Test the alert</button></section>
  <section><h2>Plates and bar</h2><div class="stackv" style="gap:8px;padding:10px 0"><b style="font-weight:600">Plates your gym has</b><div class="chips">${PLATES[k].map(p => `<button class="chip" aria-pressed="${set[pk].includes(p)}" ${on(() => { const n = set[pk].includes(p) ? set[pk].filter(q => q !== p) : [...set[pk], p]; if (!n.length) return toast('Keep at least one plate'); saveSet({ [pk]: n }); })}>${p}</button>`).join('')}</div></div><div class="stackv" style="gap:8px;padding:10px 0"><b style="font-weight:600">Usual barbell</b><div class="chips">${(k === 'lb' ? [35, 45, 55] : [15, 20, 25]).map(b => `<button class="chip" aria-pressed="${Math.abs(wt(set.bar) - b) < .3}" ${on(() => saveSet({ bar: fromU(b, k) }))}>${b} ${k}</button>`).join('')}</div></div></section>
  <section><h2>Your data</h2><p>${where}</p><p class="mut" style="margin:6px 0 14px">${plural(workouts.length, 'workout')}, ${plural(routines.length, 'routine')}, ${plural(custom.filter(c => !c.archived).length, 'custom exercise')}, ${plural(Store.list('d:').filter(d => d.entries.length).length, 'day')} of food</p><div class="stackv"><div class="row2"><button class="btn" ${on(exportJSON)}>Export backup (JSON)</button><button class="btn" ${on(exportCSV)}>Export sets (CSV)</button></div><button class="btn" ${on(() => $('#file').click())}>Import JSON or CSV</button><button class="btn line" ${on(eraseSheet)}>Erase everything</button></div></section>
  ${framed() || standalone() ? '' : `<section><h2>Install</h2>${installEv ? `<button class="btn pri wide" ${on(async () => { const e = installEv; installEv = null; await e.prompt(); render(); })}>Install DeezoFit</button>` : '<p>iPhone: tap Share, then Add to Home Screen. Android: open the browser menu, then Install app. It then opens full screen and works offline.</p>'}</section>`}</div>`;
}
let dl = null;
async function saveFile(name, data, type) {
  if (dl) { try { await dl.save({ filename: name, data }); toast('File saved'); } catch (e) { if (e && e.code !== 'declined') copyOut(name, data); } return; }
  if (framed()) return copyOut(name, data);
  const file = new File([data], name, { type });
  if (navigator.standalone && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('Sharing failed. Try again.'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); toast('Export ready');
}
const copyOut = (name, data) => sheet('Copy your export', () => `<p>Saving files isn’t available here. Copy the text and paste it into a file named ${esc(name)}.</p><textarea readonly rows="6">${esc(data)}</textarea><button class="btn pri wide" ${on(async t => { try { await navigator.clipboard.writeText(data); t.textContent = 'Copied'; } catch { t.previousElementSibling.select(); toast('Select all and copy'); } })}>Copy</button>`);
const stampName = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const exportJSON = () => saveFile(`deezofit-backup-${stampName()}.json`, JSON.stringify({ app: 'tonnage', version: 1, exportedAt: new Date().toISOString(), records: Store.records() }), 'application/json');
const exportCSV = () => workouts.length ? saveFile(`deezofit-sets-${stampName()}.csv`, toCSV(workouts, exOf, u()), 'text/csv') : toast('No workouts to export yet');
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const text = await f.text(); let recs, note = '';
    if (/^\s*\{/.test(text)) { recs = readBackup(text); if (active) recs = recs.filter(r => r.k !== 'a:active'); }
    else {
      const byName = new Map([...LIBRARY, ...custom].map(x => [x.name, x])), c = fromCSV(text, (id, n) => exMap.get(id) || byName.get(n)), at = Date.now();
      recs = [...c.custom.map(v => ({ k: 'x:' + v.id, v, at })), ...c.workouts.filter(w => !Store.get('w:' + w.id)).map(v => ({ k: 'w:' + v.id, v, at }))]; note = 'Workouts you already have are left alone.';
      if (!recs.length) return toast('Everything in that file is already here');
    }
    const n = recs.filter(r => r.k[0] === 'w').length;
    const L = sheet('Import', () => `<p>This file has ${plural(n, 'workout')}, ${plural(recs.filter(r => r.k[0] === 'r').length, 'routine')} and ${plural(recs.filter(r => r.k[0] === 'x').length, 'custom exercise')}${recs.some(r => r.k[0] === 'd') ? ', plus ' + plural(recs.filter(r => r.k[0] === 'd').length, 'day') + ' of food' : ''}. It’s added to what’s here. ${note || 'If both have the same item, the newer one wins.'}</p><button class="btn pri wide" ${on(async () => { close(L); await Store.batch(recs.filter(r => { const c = Store.records().find(q => q.k === r.k); return !c || r.at > c.at; }).map(r => [r.k, r.v])); load(); refresh(); toast('Import complete'); })}>Import</button>`);
  } catch (err) { const L = sheet('Couldn’t import that file', () => `<p>${esc(err.message)}</p><p class="mut">Nothing was changed.</p><button class="btn wide" ${on(() => close(L))}>OK</button>`); }
};
const eraseSheet = () => { const L = sheet('Erase everything?', () => `<p>This deletes all ${plural(workouts.length, 'workout')}, routines, custom exercises, food logs and settings. It can’t be undone.</p><div class="stackv"><button class="btn" ${on(exportJSON)}>Export a backup first</button><button class="btn" ${on(() => close(L))}>Cancel</button><button class="btn pri" ${on(async () => { close(L); active = null; sleep(); await Store.batch(Store.records().map(r => [r.k, null])); load(); refresh(); toast('Everything was erased'); })}>Erase everything</button></div>`); };

/* ---------- frame ---------- */
const TABS = [['home', 'Home', 'home'], ['workout', 'Workout', 'dumb'], ['food', 'Food', 'food'], ['programs', 'Programs', 'stack'], ['progress', 'Progress', 'chart']];
const VIEWS = { home: homeHTML, workout: () => active ? logger() : workoutHTML(), food: foodHTML, programs: programsHTML, progress: progressHTML, profile: profileHTML };
function go(t) { ui.wk = 0; if (t !== 'home') armBack(); tab = t; ui.day = null; put($('#toast'), () => ''); put($('#pr'), () => ''); render(); $('#view').scrollTop = 0; if (t === 'workout' && active) seeCur(); }
function render() {
  const v = $('#view'), live = tab === 'workout' && active, y = v.scrollTop, l = $('.sets', v), ly = l && l.scrollTop;
  put(v, VIEWS[tab]); v.style.overflow = live ? 'hidden' : ''; v.scrollTop = live ? 0 : y;
  if (live) { $('.sets', v).scrollTop = ly || 0; bindLogger(); }
  put($('#mini'), () => active && !live && tab !== 'home' ? `<button ${on(() => go('workout'))}><span>${esc(active.name)}, ${plural(doneSets(active), 'set')}</span>${active.rest ? `<span class="n rt">${mmss((active.rest.end - Date.now()) / 1000)}</span>` : '<span class="n el"></span>'}</button>` : '');
  const tb = $('#tabs'); tb.hidden = !!live; tb.style.display = live ? 'none' : '';
  put(tb, () => TABS.map(([k, n, i]) => `<button ${tab === k ? 'aria-current="page"' : ''} aria-label="${n}" ${on(() => go(k))}>${ic(i)}</button>`).join(''));
  tick();
}

(async () => {
  Store.on({ error: () => toast('Couldn’t save. Free up storage on this phone, then export a backup.'), remote: () => { load(); fixCur(); refresh(); }, status: () => { if (tab === 'profile' && !layers.length) render(); } });
  await Store.boot(); load(); fixCur();
  if (active) { tab = 'workout'; armBack(); awake(); }
  render(); if (active) seeCur();
  document.documentElement.dataset.ready = 1;
  Store.cloud.start();
  if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { dl = d; }).catch(() => {});
  if ('serviceWorker' in navigator && !framed() && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
}
