/* covers.js: the pictures of the writings. Each essay has one object of its own (js/print/things.js), built in code, lit
 * from one side and printed as dots in five inks by js/print/press.js, for light and dark. An element with
 * data-code-art="cover" and data-seed="slug" gets the essay's object; data-code-art="figure" gets one from inside an essay.
 * Small ones hold still and move under the pointer, big ones move while on screen, and reduced motion keeps them all still.
 * The rest of the site's art is js/code-art.js. Pictures added later: Covers.mount(root). */
(() => {
  'use strict';
  const D = document, R = D.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TONES = { blue: ['#E8EDFA', '#141A2E'], red: ['#FCE6E6', '#2A1519'], green: ['#E4F0E3', '#142218'], amber: ['#FCF0D5', '#2A2111'], pink: ['#FBE5EA', '#2B181F'] };
  let darkNow = false;
  const mounts = [];

  // ---- the press ---------------------------------------------------------------------------------------------------
  // Lighting a picture is slow, so two or three workers do it. Without workers the page does it itself, a slice at a time.
  const Press = window.InkPress, HERE = (D.currentScript || {}).src || '';
  const house = (() => {
    const crew = [], idle = [], waiting = new Map(), jobs = []; let id = 1, up = false, broken = typeof Worker === 'undefined' || !/^https?:/.test(HERE);
    const next = () => { while (idle.length && jobs.length) { let b = 0; for (let i = 1; i < jobs.length; i++) if (jobs[i].rank < jobs[b].rank) b = i; const j = jobs.splice(b, 1)[0]; if (!j.wanted()) { j.done(null); continue; } const w = idle.shift(); waiting.set(j.id, j); w.postMessage(Object.assign({ id: j.id }, j.work)); } };
    const fail = () => { broken = true; crew.forEach(w => w.terminate()); const all = [...waiting.values(), ...jobs.splice(0)]; waiting.clear(); all.forEach(j => alone(j)); };
    function open() {
      up = true;
      try { for (let i = 0, n = Math.min(3, Math.max(2, (navigator.hardwareConcurrency || 4) - 1)); i < n; i++) { const w = new Worker(HERE.replace(/covers\.js/, 'print/worker.js')); w.onerror = fail; w.onmessage = ({ data }) => { const j = waiting.get(data.id); waiting.delete(data.id); idle.push(w); if (j) data.error ? j.done(null) : j.done(data); next(); }; crew.push(w); idle.push(w); } } catch (e) { fail(); }
    }
    const slow = []; let busy = false;
    function alone(j) { slow.push(j); if (!busy) { busy = true; later(step); } }
    function step() {
      const t = performance.now();
      do { const j = slow[0]; if (!j) { busy = false; return; } if (!j.wanted()) { slow.shift(); j.done(null); continue; }
        if (!j.gen) { const w = j.work; j.scene = Press.thing(w.scene); j.gen = Press.prepare(w.expose ? { dataset: {}, ownerDocument: D } : null, Object.assign({}, w, { scene: j.scene })); }
        const q = j.gen.next(); if (q.done) { slow.shift(); j.done(j.work.expose ? { whole: q.value } : Object.assign({}, Press.renderStillPixels(Object.assign({}, j.work, { scene: j.scene, plate: q.value })))); }
      } while (performance.now() - t < 10);
      later(step);
    }
    return { run: (work, rank = 5, wanted = () => true) => new Promise(done => { const j = { id: id++, work, rank, wanted, done }; if (!up && !broken) open(); if (broken) return alone(j); jobs.push(j); next(); }) };
  })();
  const later = (() => { if (typeof MessageChannel === 'undefined') return f => setTimeout(f, 0); const ch = new MessageChannel(), q = []; ch.port1.onmessage = () => { const f = q.shift(); if (f) f(); }; return f => { q.push(f); ch.port2.postMessage(0); }; })();
  // dots are one screen pixel, two on the densest phones, so the print stays a print
  const cellFor = k => k > 2.4 ? 2 : 1, ratio = () => Math.min(3, devicePixelRatio || 1);
  const canvasOf = r => { const c = D.createElement('canvas'); c.width = r.W; c.height = r.H; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.pixels.buffer, r.pixels.byteOffset, r.pixels.byteLength), r.W, r.H), 0, 0); c.moves = r.moves; return c; };

  // ---- things: one object to an essay (js/print/things.js) ---------------------------------------
  const nameOf = h => h.dataset.codeArt + ':' + (h.dataset.seed || '') + ':' + (h.dataset.mood || '');
  const made = new Map(), keep = (key, make) => { let v = made.get(key); if (!v) { if (made.size > 60) made.delete(made.keys().next().value); made.set(key, v = make()); } return v; };
  const picture = (name, W, H, k, dark, rank, wanted) => keep([name, W, H, k, dark].join(), () => house.run({ scene: name, dark, width: Math.round(W * k), height: Math.round(H * k), dot: cellFor(k) }, rank, wanted).then(r => r && canvasOf(r)));
  const tint = (name, dark) => { const t = Press.thing(name).tint; return t ? TONES[t][dark ? 1 : 0] : ''; };
  // A picture on the page. Small ones hold still and move under the pointer; big ones move while they are on screen.
  function mountThing(host) {
    const cv = D.createElement('canvas'), name = nameOf(host), small = !/read-cover|read-figure/.test(host.className || ''); cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    const m = { host, cv, thing: true, W: 0, H: 0, k: 0, gen: 0, theme: null, visible: false, live: null, over: !small }; let near = false;
    const wake = () => {
      if (reduce || !m.moves || !m.over || m.live || m.asked === m.gen) return; const gen = m.asked = m.gen, opt = { dark: m.theme, width: Math.round(m.W * m.k), height: Math.round(m.H * m.k), dot: cellFor(m.k) }, scene = Press.thing(name), ok = () => gen === m.gen && host.isConnected;
      const ask = w => house.run(Object.assign({}, opt, { scene: name, expose: true }), small ? 1 : 4, ok);
      const go = plate => { if (!plate || !ok()) return; const off = D.createElement('canvas'); Object.defineProperty(off, 'ownerDocument', { value: D }); m.live = Press.createPainter(off, Object.assign({ scene, plate }, opt)); m.off = off; };
      ask().then(r => { if (!r || !ok()) { if (!r) m.asked = 0; return; } if (r.whole) return go(r.whole); Press.developed(scene, opt, () => Promise.resolve(r)).then(go); });
    };
    const show = im => { const g = cv.getContext('2d'); if (cv.width !== m.pw || cv.height !== m.ph) { cv.width = m.pw; cv.height = m.ph; } g.imageSmoothingEnabled = false; g.clearRect(0, 0, m.pw, m.ph); g.drawImage(im, 0, 0, m.pw, m.ph); };
    // ten to twenty prints a second, fewer where a print takes long
    m.play = t => { if (!m.live || !m.visible || !m.over || t < (m.due || 0)) return; const a = performance.now(); m.live(t / 1000); show(m.off); m.due = t + Math.max(48, (performance.now() - a) * 4); };
    const build = () => {
      if (!near) return; darkNow = R.getAttribute('data-theme') === 'dark'; const W = Math.round(host.clientWidth), H = Math.round(host.clientHeight), k = ratio(); if (!W || !H || (W === m.W && H === m.H && k === m.k && m.theme === darkNow)) return;
      const gen = ++m.gen; Object.assign(m, { W, H, k, theme: darkNow, live: null, pw: Math.round(W * k), ph: Math.round(H * k) });
      cv.style.width = W + 'px'; cv.style.height = H + 'px'; host.style.background = tint(name, darkNow);
      picture(name, W, H, k, darkNow, 3).then(im => { if (gen !== m.gen || !im) return; m.moves = im.moves; show(im); cv.dataset.ready = ''; wake(); });
    };
    const obs = [new ResizeObserver(build), new MutationObserver(build), new IntersectionObserver(es => { m.visible = es[es.length - 1].isIntersecting; if (m.visible) { near = true; build(); wake(); } }, { rootMargin: '240px' })];
    obs[0].observe(host); obs[1].observe(R, { attributes: true, attributeFilter: ['data-theme'] }); obs[2].observe(host); m.stop = () => { m.gen++; obs.forEach(o => o.disconnect()); };
    const card = small && host.closest && host.closest('a, article');
    if (card && matchMedia('(hover: hover)').matches) { card.addEventListener('pointerenter', () => { m.over = true; wake(); }); card.addEventListener('pointerleave', () => { m.over = false; }); }
    mounts.push(m);
  }

  let running = false;
  function mount(root = D) {
    for (let i = mounts.length - 1; i >= 0; i--) if (!mounts[i].host.isConnected) { mounts[i].stop(); mounts.splice(i, 1); }
    root.querySelectorAll('[data-code-art="cover"], [data-code-art="figure"]').forEach(h => { if (!h.firstElementChild) mountThing(h); });
    if (!mounts.length || reduce || running) return;
    running = true; let last = 0;
    const tick = t => { requestAnimationFrame(tick); if (D.hidden || t - last < 33) return; last = t; for (const m of mounts) m.play(t); };
    requestAnimationFrame(tick);
  }
  window.Covers = { mount };
  const boot = () => mount();
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
