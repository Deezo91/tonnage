/* Storage.
   Every record is {k, v, at, del?}. A save goes to localStorage synchronously (a journal that
   survives the app being killed mid-write), then to IndexedDB, then the journal entry is cleared.
   On start, anything left in the journal is replayed. When the page runs inside Claude, records
   are also mirrored to the page's private database.
   Keys: w:<id> workout · r:<id> routine · x:<id> custom exercise · m:<exId> per-exercise prefs
         d:<yyyy-mm-dd> food log · u:<id> your foods · n:plan calorie plan · p:<id> training plan
         s:settings · a:active (the workout in progress)                                        */
'use strict';
const Store = (() => {
  const J = 'tonnage:j:', F = 'tonnage:f:';
  const mem = new Map();
  let idb = null, lsOnly = false, lastAt = 0, onError = () => {}, onRemote = () => {}, onStatus = () => {};
  const ls = {
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    rm(k) { try { localStorage.removeItem(k); } catch {} },
    keys(p) { try { return Object.keys(localStorage).filter(k => k.startsWith(p)); } catch { return []; } }
  };
  const stamp = () => (lastAt = Math.max(Date.now(), lastAt + 1));

  function open() {
    return new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('timeout')), 5000);
      const q = indexedDB.open('tonnage', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('rec', { keyPath: 'k' });
      q.onsuccess = () => { clearTimeout(t); res(q.result); };
      q.onerror = () => { clearTimeout(t); rej(q.error); };
    });
  }
  const all = () => new Promise((res, rej) => {
    const q = idb.transaction('rec').objectStore('rec').getAll();
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  });
  const write = recs => new Promise((res, rej) => {
    const tx = idb.transaction('rec', 'readwrite', { durability: 'strict' }), s = tx.objectStore('rec');
    recs.forEach(r => s.put(r));
    tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error);
  });

  async function boot() {
    let recs = [];
    try {
      idb = await open();
      idb.onversionchange = () => idb.close();
      recs = await all();
    } catch (e) { idb = null; lsOnly = true; }
    recs.forEach(r => mem.set(r.k, r));
    const replay = [];
    for (const p of [F, J]) for (const key of ls.keys(p)) {
      try {
        const r = JSON.parse(ls.get(key)), cur = mem.get(r.k);
        if (!cur || r.at > cur.at) { mem.set(r.k, r); replay.push(r); }
        else if (idb) ls.rm(key);
      } catch { ls.rm(key); }
    }
    mem.forEach(r => { lastAt = Math.max(lastAt, r.at || 0); });
    if (replay.length) await persist(replay);
  }

  async function persist(recs) {
    if (lsOnly) {
      const ok = recs.every(r => ls.set(F + r.k, JSON.stringify(r)));
      if (!ok) onError();
      return ok;
    }
    let ok = false;
    for (let i = 0; i < 2 && !ok; i++) {
      try { await write(recs); ok = true; }
      catch { try { idb = await open(); } catch {} }
    }
    if (ok) recs.forEach(r => {
      for (const p of [J, F]) {
        const cur = ls.get(p + r.k);
        if (cur) try { if (JSON.parse(cur).at <= r.at) ls.rm(p + r.k); } catch { ls.rm(p + r.k); }
      }
    });
    else if (!recs.every(r => ls.get(J + r.k))) onError();   // neither store has it
    return ok;
  }

  /* batch([[key, value|null], ...]) saves atomically; null deletes */
  function batch(list) {
    const recs = list.map(([k, v]) => {
      const r = { k, v: v === null ? null : JSON.parse(JSON.stringify(v)), at: stamp() };
      if (v === null) r.del = 1;
      mem.set(k, r);
      ls.set(J + k, JSON.stringify(r));
      cloud.queue(k);
      return r;
    });
    return persist(recs);
  }

  /* take records that carry their own timestamps (cloud copy, backup file) if they are newer */
  function absorb(recs, force) {
    const fresh = recs.filter(r => { const c = mem.get(r.k); return force || !c || r.at > c.at; });
    fresh.forEach(r => { mem.set(r.k, r); lastAt = Math.max(lastAt, r.at); ls.set(J + r.k, JSON.stringify(r)); });
    return fresh.length ? persist(fresh).then(() => fresh) : Promise.resolve(fresh);
  }

  const cloud = (() => {
    let db = null, ready = false, busy = false, status = 'none', timer = 0;
    const dirty = new Set();
    const set = s => { if (s !== status) { status = s; onStatus(s); } };
    const retry = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
    async function start() {
      if (!window.claude || !window.claude.use) return;
      try { db = db || await window.claude.use('db'); } catch { db = null; }
      if (db) pull();
    }
    async function pull() {
      set('syncing');
      try {
        const snap = await db.collection('rec').get();
        if (snap.metadata && snap.metadata.fromCache) return retry(pull, 5000);
        const remote = new Map(), got = [];
        snap.docs.forEach(d => { const b = d.data(); try { const r = { k: b.k, v: JSON.parse(b.j), at: b.at }; if (b.del) r.del = 1; remote.set(r.k, r); got.push(r); } catch {} });
        const fresh = await absorb(got);
        mem.forEach((r, k) => { const c = remote.get(k); if (!c || r.at > c.at) dirty.add(k); });
        ready = true;
        if (fresh.length) onRemote();
        flush();
      } catch { set('waiting'); retry(pull, 20000); }
    }
    async function flush() {
      if (!ready || busy) return;
      busy = true;
      try {
        while (dirty.size) {
          set('syncing');
          const k = dirty.values().next().value, r = mem.get(k);
          dirty.delete(k);
          if (!r) continue;
          try { await db.doc('rec/' + k).set({ k, j: JSON.stringify(r.v), at: r.at, del: r.del ? 1 : 0 }); }
          catch (e) { dirty.add(k); throw e; }
        }
        set('synced');
      } catch { set('waiting'); retry(flush, 20000); }
      busy = false;
    }
    addEventListener('online', () => { if (db) ready ? flush() : pull(); });
    return { start, queue(k) { dirty.add(k); if (db) { if (ready) flush(); } }, get status() { return status; } };
  })();

  return {
    boot, batch, absorb, cloud,
    put: (k, v) => batch([[k, v]]),
    del: k => batch([[k, null]]),
    get: k => { const r = mem.get(k); return r && !r.del ? r.v : undefined; },
    list: p => [...mem.values()].filter(r => r.k.startsWith(p) && !r.del).map(r => r.v),
    records: () => [...mem.values()].filter(r => !r.del),
    on(o) { onError = o.error || onError; onRemote = o.remote || onRemote; onStatus = o.status || onStatus; },
    get fallback() { return lsOnly; }
  };
})();
