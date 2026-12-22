/* koi-dive.js — the koi pond, opened full screen from the footer's "Koi pond" button.
 * The pond grows out of the button as a circle, and the page behind it stops scrolling. The pond's own script
 * (js/pond.js, heavy) only downloads the first time someone dives in. "Back up" or Esc closes it the same way. */
(() => {
  'use strict';
  const D = document, btn = D.querySelector('.foot-koi'), ov = D.getElementById('pondOverlay');
  if (!btn || !ov) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let loaded = false, from = { x: innerWidth / 2, y: innerHeight }, busy = false;
  const load = () => { if (loaded) return; loaded = true; const s = D.createElement('script'); s.src = 'js/pond.js?v=9'; D.body.appendChild(s); };
  const radius = () => Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y)) + 20;
  function open() {
    if (busy || !ov.hidden) return; busy = true;
    const r = btn.getBoundingClientRect(); from = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    ov.hidden = false; D.documentElement.classList.add('pond-lock'); load();
    const done = () => { busy = false; ov.classList.add('is-open'); const up = ov.querySelector('.pond-up'); if (up) up.focus({ preventScroll: true }); };
    if (reduce || !ov.animate) { done(); return; }
    ov.animate([{ clipPath: `circle(0px at ${from.x}px ${from.y}px)` }, { clipPath: `circle(${radius()}px at ${from.x}px ${from.y}px)` }],
      { duration: 850, easing: 'cubic-bezier(.65, 0, .35, 1)' }).finished.then(done, done);
  }
  function close() {
    if (busy || ov.hidden) return; busy = true; ov.classList.remove('is-open');
    const done = () => { ov.hidden = true; D.documentElement.classList.remove('pond-lock'); busy = false; btn.focus({ preventScroll: true }); };
    if (reduce || !ov.animate) { done(); return; }
    ov.animate([{ clipPath: `circle(${radius()}px at ${from.x}px ${from.y}px)` }, { clipPath: `circle(0px at ${from.x}px ${from.y}px)` }],
      { duration: 650, easing: 'cubic-bezier(.65, 0, .35, 1)' }).finished.then(done, done);
  }
  btn.addEventListener('click', open);
  ov.querySelector('.pond-up').addEventListener('click', close);
  D.addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) close(); });
  // warm up the download when someone heads for the button
  btn.addEventListener('pointerenter', () => setTimeout(load, 400), { once: true });
})();

