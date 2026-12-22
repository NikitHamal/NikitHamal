/* code-art.js — gouache paintings of code and wildflowers, drawn in code. No images.
 *
 * Any element with data-code-art="garden|beds|beds-front|corner-l|corner-r|meadow|banner|cover|sprig" gets a canvas with that
 * scene. "banner" letters data-text into the meadow; "cover" paints a small landscape of its own for each data-seed
 * (data-mood = essay, reflection or poem). Canvases added later: CodeArt.mount(root). A scene is a list of layers: still ones, and plants that sway from their base, lean away from a nearby
 * pointer and bounce when clicked. Every layer is painted once, in full detail, into its own small canvas, so a
 * frame only has to place them. Follows the light/dark theme, animates only while on screen, and holds one still
 * frame under reduced motion. */
(() => {
  'use strict';
  const D = document, R = D.documentElement, TAU = Math.PI * 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ptr = { x: -9999, y: -9999, t: 0, on: false };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.on = true; }, { passive: true });
  D.addEventListener('pointerleave', () => { ptr.on = false; });
  const isDark = () => R.getAttribute('data-theme') === 'dark';

  // ---- small helpers ---------------------------------------------------------------------------------------
  const pt = (x, y) => ({ x, y }), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = seed => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };
  // a colour turned toward cool shadow (v < 0) or warm light (v > 0), the way gouache is mixed
  const tone = (c, v) => v < 0 ? mix(c, '#1d1a4d', -v) : mix(c, '#fff1d6', v);
  const curve = (cp, per = 10) => {
    const out = [];
    for (let i = 0; i < cp.length - 1; i++) {
      const p0 = cp[Math.max(0, i - 1)], p1 = cp[i], p2 = cp[i + 1], p3 = cp[Math.min(cp.length - 1, i + 2)];
      for (let j = 0; j < per; j++) {
        const t = j / per, t2 = t * t, t3 = t2 * t, f = k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
        out.push(pt(f('x'), f('y')));
      }
    }
    out.push(cp[cp.length - 1]); return out;
  };
  const normals = pts => pts.map((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], b = pts[Math.max(0, i - 1)], dx = q.x - b.x, dy = q.y - b.y, l = Math.hypot(dx, dy) || 1; return pt(-dy / l, dx / l); });

  // ---- palettes --------------------------------------------------------------------------------------------
  const PAL = () => isDark()
    ? { indigo: '#8088f5', red: '#f2694a', ochre: '#ebb552', stem: '#4d9272', leaf: ['#3f8a69', '#57a57d', '#7cba86'], grass: ['#2f6b55', '#418768', '#5da27a', '#86b97e'],
        petals: ['#f29ab4', '#b69df0', '#f3c766', '#f58d70', '#8dbdf5', '#f6e6d2'] }
    : { indigo: '#3339a8', red: '#dc4a2d', ochre: '#dc9d2b', stem: '#3d7656', leaf: ['#2d6a50', '#47875f', '#79a866'], grass: ['#3d7a59', '#5d9a67', '#86b574', '#b0c97f'],
        petals: ['#ec86a3', '#9f82dc', '#eeb53e', '#ec7558', '#6fa3e2', '#f6c9b4'] };

  // ---- the brush: a loaded flat brush. Colour runs from shadow on one side to light on the other, bristles
  // show, and both ends fray. ws(t) is the pressure along the stroke, 0..1 -----------------------------------
  function brush(g, pts, W, col, o = {}) {
    const r = rng(o.sd || 1), nm = normals(pts), m = pts.length - 1, ws = o.ws || (() => 1), lit = o.lit ?? .42, w = pts.map((_, i) => W * Math.max(.04, ws(i / m)) / 2);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); pts.forEach((p, i) => g.lineTo(p.x + nm[i].x * w[i], p.y + nm[i].y * w[i])); for (let i = m; i >= 0; i--) g.lineTo(pts[i].x - nm[i].x * w[i], pts[i].y - nm[i].y * w[i]);
    g.closePath(); g.globalAlpha = o.alpha ?? 1; g.fillStyle = col; g.fill();
    const n = clamp(Math.round(W * 1.5), 4, 46);
    for (let b = 0; b < n; b++) {
      const u = (b + .5) / n * 2 - 1, a = Math.floor(r() * r() * m * .22), z = m - Math.floor(r() * r() * m * .28);
      if (z - a < 2) continue;
      // the light comes from the upper left, whichever way the stroke runs
      g.beginPath(); let side = 0;
      for (let i = a; i <= z; i++) { const k = u * w[i] * .97; g.lineTo(pts[i].x + nm[i].x * k, pts[i].y + nm[i].y * k); side += -(nm[i].x * .8 + nm[i].y * .6); }
      side = side / (z - a + 1) * u;
      g.strokeStyle = tone(col, clamp(side * lit + (r() - .5) * .3, -.6, .62)); g.globalAlpha = (o.alpha ?? 1) * (.45 + r() * .45); g.lineWidth = Math.max(.5, W / n * (.7 + r() * 1.1)); g.stroke();
    }
    g.globalAlpha = 1;
  }
  const stemOf = (g, pts, w, col, sd = 1) => brush(g, pts, w, col, { sd, ws: t => 1 - t * .5, lit: .4 });
  // a leaf in two halves, one in light and one in shade, with a midrib and side veins
  function leaf(g, x, y, ang, L, col, fat = .3, bend = .18) {
    g.save(); g.translate(x, y); g.rotate(ang);
    const by = L * bend, tip = [L, by], half = s => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .22, -s * L * fat, L * .66, -s * L * fat * .95 + by * .5, tip[0], tip[1]); g.quadraticCurveTo(L * .5, by * .1, 0, 0); g.closePath(); };
    const up = Math.cos(ang) >= 0 ? 1 : -1;
    half(up); g.fillStyle = tone(col, .2); g.fill(); half(-up); g.fillStyle = tone(col, -.16); g.fill();
    if (L > 9) {
      g.strokeStyle = tone(col, .5); g.lineWidth = Math.max(.5, L * .022); g.globalAlpha = .75; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .5, by * .1, L * .94, by * .92); g.stroke();
      g.globalAlpha = .35; g.lineWidth *= .7;
      for (let k = 1; k < 5; k++) { const u = k / 5.4, vx = L * u, vy = by * u * u * .8, q = L * fat * .5 * Math.sin(Math.PI * u); g.beginPath(); g.moveTo(vx, vy); g.lineTo(vx + L * .11, vy - q); g.moveTo(vx, vy); g.lineTo(vx + L * .11, vy + q); g.stroke(); }
    }
    g.restore();
  }
  function blade(g, x, y, h, lean, w, col) {
    const tx = x + lean * h, ty = y - h * (1 - Math.abs(lean) * .25), cx = x + lean * h * .15, cy = y - h * .6;
    g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(cx - w * .4, cy, tx, ty); g.quadraticCurveTo(cx + w * .5, cy, x + w / 2, y); g.closePath(); g.fill();
  }

  // ---- blooms, drawn round (0,0) with radius r --------------------------------------------------------------
  function petal(g, r, w, col, notch, r0) {
    const gr = g.createLinearGradient(0, 0, r, 0); gr.addColorStop(0, tone(col, -.34)); gr.addColorStop(.4, col); gr.addColorStop(1, tone(col, .38));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .3, -w * .7, r * .72, -w * 1.15, r, -w * .42);
    if (notch) { g.lineTo(r * .93, -w * .12); g.lineTo(r * 1.02, w * .06); g.lineTo(r * .94, w * .2); }
    g.lineTo(r, w * .42); g.bezierCurveTo(r * .72, w * 1.15, r * .3, w * .7, 0, 0); g.fill();
    if (r > 6) { g.lineWidth = Math.max(.4, r * .025); for (let k = -1; k <= 1; k++) { g.strokeStyle = tone(col, k ? -.25 : .5); g.globalAlpha = .4; g.beginPath(); g.moveTo(r * .22, k * w * .1); g.quadraticCurveTo(r * .6, k * w * .42, r * (.8 + r0 * .1), k * w * .34); g.stroke(); } g.globalAlpha = 1; }
  }
  const disc = (g, x, y, rx, ry, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(.3, rx), Math.max(.3, ry), 0, 0, TAU); g.fill(); g.globalAlpha = 1; };
  function bloom(g, kind, r, col, sd, tilt = .8, turn = 0) {
    const q = rng(sd);
    if (kind === 'cosmos' || kind === 'daisy') {
      const n = kind === 'cosmos' ? 8 : 15, w = r * (kind === 'cosmos' ? .36 : .15), off = q() * TAU;
      g.save(); g.rotate(turn); g.scale(1, tilt);
      for (let pass = 0; pass < 2; pass++) for (let k = pass; k < n; k += 2) { g.save(); g.rotate(off + k / n * TAU + (q() - .5) * .16); petal(g, r * (.9 + q() * .16), w * (.9 + q() * .2), pass ? tone(col, .1) : tone(col, -.1), kind === 'cosmos', q()); g.restore(); }
      const c = kind === 'daisy' ? '#e0a02c' : '#d99a2f', cr = r * (kind === 'daisy' ? .3 : .24);
      disc(g, 0, cr * .16, cr * 1.05, cr, tone(c, -.4)); disc(g, 0, 0, cr, cr * .92, c);
      if (r > 4) for (let k = 0; k < 16; k++) { const a = k * 2.4, d = cr * .85 * Math.sqrt(k / 16); disc(g, Math.cos(a) * d, Math.sin(a) * d - cr * .08, cr * .13, cr * .13, k % 3 ? '#f7d67a' : '#a8641c', .9); }
      g.restore();
    } else if (kind === 'poppy') {
      // a cup of crinkled petals: two behind, two in front
      const lobe = (x, y, rx, ry, a, v) => { g.save(); g.translate(x, y); g.rotate(a); const gr = g.createRadialGradient(0, ry * .6, 0, 0, 0, rx * 1.15); gr.addColorStop(0, tone(col, v - .3)); gr.addColorStop(.6, tone(col, v)); gr.addColorStop(1, tone(col, v + .3)); g.fillStyle = gr; g.beginPath(); for (let k = 0; k <= 26; k++) { const t = k / 26 * TAU, j = 1 + Math.sin(k * 2.7 + sd) * .045; g.lineTo(Math.cos(t) * rx * j, Math.sin(t) * ry * j); } g.fill(); g.restore(); };
      g.save(); g.rotate(turn * .5);
      lobe(-r * .3, -r * .22, r * .66, r * .6, -.4, -.12); lobe(r * .32, -r * .24, r * .66, r * .6, .4, -.06);
      disc(g, 0, -r * .06, r * .26, r * .2, '#2a1f3d'); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; disc(g, Math.cos(a) * r * .34, -r * .08 + Math.sin(a) * r * .22, r * .045, r * .045, '#3a2a4a'); }
      lobe(-r * .24, r * .24, r * .62, r * .42, .22, .04); lobe(r * .28, r * .26, r * .6, r * .4, -.22, .1); g.restore();
    } else if (kind === 'allium') {
      const n = r > 5 ? 90 : 30;
      disc(g, 0, 0, r * .8, r * .8, tone(col, -.3), .55);
      for (let k = 0; k < n; k++) { const a = k * 2.39996, d = r * Math.sqrt((k + .5) / n), x = Math.cos(a) * d, y = Math.sin(a) * d, v = (-x * .5 - y * .8) / r; const s = r * (n > 40 ? .11 : .17); disc(g, x, y, s, s, tone(col, v * .5 + (q() - .5) * .25), .95); }
    } else if (kind === 'spike') {
      // a lupin: rings of small florets, budding green at the tip
      const L = r * 4.2, rows = clamp(Math.round(L / Math.max(2.2, r * .36)), 5, 14);
      for (let k = 0; k < rows; k++) { const u = k / (rows - 1), y = -u * L + r * .5, w = r * .72 * (1 - u * .78); for (let j = -2; j <= 2; j++) { const x = j / 2 * w, s = r * .25 * (1 - u * .55); disc(g, x, y + Math.abs(j) * r * .09, s, s * 1.12, u > .86 ? '#8fb070' : tone(col, -j * .13 + (u - .4) * .3 + (q() - .5) * .16)); if (r > 4) disc(g, x - s * .2, y - s * .35 + Math.abs(j) * r * .09, s * .4, s * .34, tone(col, .6), .7); } }
    } else if (kind === 'bell') {
      for (let k = 0; k < 4; k++) { const s = k % 2 ? 1 : -1, y = r * (.2 + k * .75), x = s * r * .75, z = r * .62; g.save(); g.translate(x, y); g.rotate(-s * .25); const gr = g.createLinearGradient(-z, 0, z, 0); gr.addColorStop(0, tone(col, .35)); gr.addColorStop(1, tone(col, -.2)); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -z * .5); g.bezierCurveTo(z * .8, -z * .4, z * .45, z * .5, z * .85, z); g.lineTo(z * .3, z * .82); g.lineTo(0, z * 1.05); g.lineTo(-z * .3, z * .82); g.lineTo(-z * .85, z); g.bezierCurveTo(-z * .45, z * .5, -z * .8, -z * .4, 0, -z * .5); g.fill(); g.restore(); }
    } else if (kind === 'bud') {
      g.save(); g.rotate(turn * .4); const gr = g.createLinearGradient(-r * .5, 0, r * .5, 0); gr.addColorStop(0, tone(col, .3)); gr.addColorStop(1, tone(col, -.2)); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -r); g.bezierCurveTo(r * .75, -r * .4, r * .5, r * .4, 0, r * .5); g.bezierCurveTo(-r * .5, r * .4, -r * .75, -r * .4, 0, -r); g.fill();
      g.fillStyle = PAL().leaf[1]; g.beginPath(); g.moveTo(-r * .46, -r * .12); g.quadraticCurveTo(-r * .4, r * .7, 0, r * .66); g.quadraticCurveTo(r * .4, r * .7, r * .46, -r * .12); g.quadraticCurveTo(r * .15, r * .3, 0, -r * .05); g.quadraticCurveTo(-r * .15, r * .3, -r * .46, -r * .12); g.fill(); g.restore();
    }
  }

  // ---- code, lettered with the brush, round (0,0); s is half its height --------------------------------------
  function glyph(g, k, s, col, sd = 1) {
    const flip = k === '}' || k === '>' ? -1 : 1, P = a => curve(a.map(([x, y]) => pt(x * s * flip, y * s)), 12), B = (a, w, ws, d = 0) => brush(g, P(a), s * w, col, { sd: sd + d, ws });
    if (k === '{' || k === '}') {
      // a drawn brace: hairline hooks, a swelling spine, and a sharp point in the middle
      const ws = t => .05 + .95 * Math.pow(Math.sin(Math.PI * clamp(t, .012, .988)), .95);
      B([[-.46, .02], [-.2, .08], [-.04, .28], [0, .54], [.04, .82], [.2, .97], [.48, .9]], .38, ws, 2);
      B([[.48, -.9], [.2, -.97], [.04, -.82], [0, -.54], [-.04, -.28], [-.2, -.08], [-.46, -.02]], .38, ws);
    } else if (k === '<' || k === '>') {
      B([[-.5, .02], [-.1, .28], [.5, .68]], .32, t => .1 + .9 * Math.sin(Math.PI * (t * .84 + .13)), 2);
      B([[.5, -.68], [-.1, -.26], [-.52, .03]], .32, t => .1 + .9 * Math.sin(Math.PI * (t * .84 + .03)));
    } else if (k === '/') B([[.34, -.96], [.02, 0], [-.34, .96]], .34, t => .1 + .9 * Math.sin(Math.PI * (t * .92 + .04)));
    else {
      const ball = (y, r) => { const gr = g.createRadialGradient(-r * .35, y - r * .4, r * .1, 0, y, r * 1.05); gr.addColorStop(0, tone(col, .5)); gr.addColorStop(.5, col); gr.addColorStop(1, tone(col, -.32)); g.fillStyle = gr; g.beginPath(); g.arc(0, y, r, 0, TAU); g.fill(); };
      B([[.1, .3], [.22, .52], [.08, .82], [-.24, 1.02]], .36, t => 1 - t * .9); ball(.3 * s, s * .27); ball(-.42 * s, s * .27);
    }
  }
  // where a stem meets each head, in units of s
  const FOOT = { '{': [0, .95], '}': [0, .95], '<': [.1, .42], '>': [-.1, .42], '/': [-.3, .9], ';': [.1, .75] };

  // ---- layers ----------------------------------------------------------------------------------------------
  // still: fills the canvas. sway: painted in scene coordinates inside box, sways from (ax, ay)
  const still = paint => ({ paint });
  const sway = (ax, ay, box, paint, amp = 1) => ({ ax, ay, box, paint, amp });

  // a stem with leaves and a head: a flower, or a piece of code
  function plant(o) {
    const { x, y, h, s, sd } = o, r = rng(sd), lean = o.lean ?? (r() - .5) * .22, bow = (r() - .5) * .16, tip = pt(x + lean * h, y - h), pad = s * (o.kind === 'spike' ? 4.8 : 2.2) + 8;
    const st = curve([pt(x, y), pt(x + lean * h * .22 + bow * h, y - h * .5), tip], 12), P = PAL(), sw = o.sw || Math.max(1.1, s * (o.k ? .15 : .16));
    return sway(x, y, [Math.min(x, tip.x) - pad - h * .2, tip.y - pad, Math.max(x, tip.x) + pad + h * .2, y + 3], g => {
      stemOf(g, st, sw, P.stem, sd);
      (o.lv || []).forEach(([u, side, k = 1], j) => { const q = st[Math.round(u * (st.length - 1))]; leaf(g, q.x, q.y, -Math.PI / 2 + side * (.95 - u * .25), (o.ll || s * 1.25) * k, P.leaf[j % 3], .27, side * .2); });
      g.save(); g.translate(tip.x, tip.y); g.rotate(lean * .8);
      if (o.k) { const f = FOOT[o.k]; g.translate(-f[0] * s, -f[1] * s); glyph(g, o.k, s, o.c, sd + 3); } else bloom(g, o.kind, s, o.c, sd + 3, o.tilt ?? .84, (r() - .5) * .5);
      g.restore();
    }, clamp(60 / (h + 20), .5, 1.2));
  }
  // a tuft of grass, some of it gone to seed
  function tuft(x, y, h, n, sd, cols, spread = .5, seed = 0) {
    return sway(x, y, [x - h * 1.1, y - h * 1.25, x + h * 1.1, y + 3], g => {
      const r = rng(sd);
      for (let k = 0; k < n; k++) {
        const u = r() - .5, bh = h * (.4 + r() * .6), ln = u * 1.1 + (r() - .5) * .3, bx = x + u * h * spread;
        blade(g, bx, y, bh, ln, Math.max(1, h * .055 * (.7 + r() * .6)), cols[Math.floor(r() * cols.length)]);
if (r() < seed) {
          const tx = bx + ln * h * .75, ty = y - h * 1.15; g.strokeStyle = tone(cols[2], .15); g.lineWidth = .7; g.beginPath(); g.moveTo(bx, y); g.quadraticCurveTo(bx + ln * h * .1, y - h * .75, tx, ty); g.stroke();
          const an = Math.atan2(h * .4, -ln * h * .65); for (let j = 0; j < 8; j++) { const v = j / 8 * h * .2, sx = tx + Math.cos(an) * v, sy = ty + Math.sin(an) * v; g.save(); g.translate(sx, sy); g.rotate(an + Math.PI / 2 + (j % 2 ? .5 : -.5)); disc(g, 0, 0, .55, 1.5, j % 3 ? '#cda662' : '#e6cb8c'); g.restore(); }
        }
      }
    }, .9);
  }
  // the ground a border grows from: a soft wash of green that fades out below and at its ends
  const ground = (x0, x1, y, h, sd) => still(g => {
    const P = PAL(), r = rng(sd), w = x1 - x0;
    for (let k = 0; k < w / 3.2; k++) { const u = r(), e = Math.min(1, u * 7, (1 - u) * 7); g.globalAlpha = .5 * e; const x = x0 + u * w, L = 10 + r() * 26; g.strokeStyle = P.grass[Math.floor(r() * 3)]; g.lineWidth = 1 + r() * 2.6; g.lineCap = 'round'; const yy = y - r() * h * e; g.beginPath(); g.moveTo(x - L / 2, yy); g.quadraticCurveTo(x, yy - 1.5, x + L / 2, yy + r()); g.stroke(); }
    g.globalAlpha = 1;
  });
  const KINDS = ['cosmos', 'daisy', 'poppy', 'allium', 'spike', 'bell', 'cosmos', 'bud'];
  const COLS = { poppy: [3, 3, 0], allium: [1, 4], spike: [1, 4, 0], bell: [4, 1], daisy: [2, 0, 4], cosmos: [0, 1, 5, 0], bud: [0, 3, 2] };
  // a mixed border from x0 to x1. dens(u) in 0..1 sets how thick and tall it grows; `code` places the big heads
  function border(x0, x1, gy, H, dens, code, sd, scale = 1) {
    const P = PAL(), r = rng(sd), w = x1 - x0, out = [ground(x0, x1, gy, 5, sd)], back = [], mid = [], front = [];
    for (let x = x0 + 12; x < x1 - 12; x += 7) { const u = (x - x0) / w, d = dens(u); if (r() > .25 + d) continue; (r() < .5 ? back : front).push(tuft(x + r() * 6, gy + r() * 2, H * (.12 + d * .24 * (.5 + r() * .7)), 6 + Math.round(d * 9), sd + x | 0, r() < .4 ? P.grass.slice(0, 3) : P.grass.slice(1), .5, d > .45 ? .035 : 0)); }
    for (let x = x0 + 16; x < x1 - 14; x += (11 + r() * 13) * scale) {
      const u = (x - x0) / w, d = dens(u); if (r() > .12 + d * 1.05) continue;
      const kind = KINDS[Math.floor(r() * KINDS.length)], cs = COLS[kind], s = H * (.035 + r() * .034) * (kind === 'spike' ? .72 : kind === 'bell' ? .7 : 1) * (.75 + d * .4), tall = H * (.13 + d * (.12 + r() * .34)), hid = code.some(q => Math.abs(x0 + q[1] * w - x) < H * .16), h = hid ? Math.min(tall, H * .15) : tall;   // nothing grows over the code
      (r() < .55 ? mid : front).push(plant({ x, y: gy + r() * 2, h, s: Math.max(2.6, s), kind, c: P.petals[cs[Math.floor(r() * cs.length)]], sd: sd + 900 + x | 0, lv: r() < .8 ? [[.25, -1, .9], [.42, 1, .8]] : [[.35, 1]], ll: H * .085, sw: Math.max(1, H * .011) }));
    }
    const heads = code.map(([k, u, h, c, s = .13], i) => plant({ x: x0 + u * w, y: gy, h: H * h, s: H * s, k, c: P[c], sd: sd + 300 + i * 17, lean: (i % 2 ? 1 : -1) * .05, lv: [[.22, -1, 1.05], [.4, 1, .95], [.62, -1, .7]], ll: H * .15, sw: Math.max(1.8, H * .02) }));
    return [...out, ...back, ...mid, ...heads, ...front];
  }

  // ---- scenes ----------------------------------------------------------------------------------------------
  const SCENES = {
    // the footer: one long border, tall at both ends and low through the middle
    garden(W, H) {
      const phone = W < 600, d = u => { const e = Math.abs(u * 2 - 1); return clamp(.2 + .85 * Math.pow(e, phone ? 1.3 : 1.7) + Math.sin(u * 19) * .07, .12, 1) * Math.min(1, u * 22, (1 - u) * 22); };
      const L = phone ? [['{', .1, .5, 'indigo'], [';', .25, .3, 'ochre', .1]] : [['<', .035, .46, 'indigo'], ['/', .088, .3, 'red', .11], ['{', .145, .55, 'indigo', .14], [';', .205, .27, 'ochre', .1]];
      const Rr = phone ? [[';', .76, .28, 'indigo', .1], ['}', .9, .5, 'red']] : [[';', .795, .27, 'indigo', .1], ['}', .855, .55, 'red', .14], ['/', .912, .32, 'ochre', .11], ['>', .965, .46, 'indigo']];
      return [...border(W * .005, W * .995, H - 7, H, d, [...L, ...Rr], 41), motes(W, H, phone ? 5 : 12)];
    },
    // the strip above About: one lawn from end to end, a flower bed rising at each side, short grass where the dog lies
    beds(W, H) {
      const d = u => { const e = Math.min(u, 1 - u) * W, bw = Math.min(210, W * .33); return clamp(1.02 - e / bw * .85, .17, 1) * Math.min(1, e / 16 + .25); }, f = x => x * Math.min(200, W * .32) / W;
      return border(0, W, H - 8, H * 1.05, d, [['{', f(.2), .5, 'indigo', .16], [';', f(.56), .3, 'ochre', .12], [';', 1 - f(.56), .3, 'ochre', .12], ['}', 1 - f(.2), .5, 'red', .16]], 11, .8);
    },
    // the same lawn, nearest blades only: this canvas sits over the dog so he lies in the grass, not beside it
    'beds-front'(W, H) {
      const P = PAL(), r = rng(19), out = [];
      for (let x = 10; x < W - 8; x += 8) { const e = Math.min(x, W - x), h = (8 + r() * 6) * Math.min(1, e / 30 + .3); out.push(tuft(x + r() * 5, H - 6, h, 5, 500 + x, P.grass.slice(0, 3), .9)); }
      for (let k = 0; k < Math.round(W / 85); k++) { const x = (k + .3 + r() * .4) / Math.round(W / 85) * W; if (Math.abs(x - W / 2) < 62) continue; out.push(plant({ x, y: H - 6, h: 10 + r() * 5, s: 3.4 + r(), kind: 'daisy', c: P.petals[[2, 0, 4][k % 3]], sd: 640 + k, lv: [[.4, k % 2 ? 1 : -1]], ll: 6, sw: 1.1 })); }
      return out;
    },
    'corner-l': (W, H) => branch(W, H, 1), 'corner-r': (W, H) => branch(W, H, -1),
    meadow, banner: meadow, cover,
    // a little tuft of flowers that closes an essay
    sprig(W, H) { return border(0, W, H - 6, H * 1.25, u => clamp(1.05 - Math.abs(u * 2 - 1) * 1.15, 0, 1) * Math.min(1, u * 9, (1 - u) * 9), [['{', .36, .42, 'indigo', .15], ['}', .64, .42, 'red', .15]], 57, .7); },
  };

  // ---- the dry brush used for the page corners: fine bristle lines along a path, ragged at the ends -----------
  function painter(g) {
    let seed = 1;
    const srnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const rr = (a, b) => a + srnd() * (b - a);
    // a dry brush stroke: many fine bristle lines along a path with a little cross-hatch, ragged at the ends.
    // `ws` shapes the width along the path; `sd` fixes the bristles so the stroke is the same every frame.
    function stroke(pts, width, color, o = {}) {
      seed = o.sd || 1;
      const n = Math.max(3, Math.round(width / (o.fine || .8))), dry = o.dry ?? .3, a0 = o.alpha ?? .92, ws = o.ws || (t => .75 + .25 * Math.sin(Math.PI * t));
      const nm = pts.map((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], b = pts[Math.max(0, i - 1)], dx = q.x - b.x, dy = q.y - b.y, l = Math.hypot(dx, dy) || 1; return { x: -dy / l, y: dx / l }; });
      g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color;
      // a dense body of colour first, slightly shorter than the stroke so only the ends fray
      if (o.body !== false && width > 3.5) {
        const L = [], Rt = [], m = pts.length - 1, i0 = Math.floor(m * (o.trim ?? .05)), i1 = Math.ceil(m * (1 - (o.trim ?? .05)));
        for (let i = i0; i <= i1; i++) { const t = i / m, w = width * ws(t) * .46; L.push(pt(pts[i].x + nm[i].x * w, pts[i].y + nm[i].y * w)); Rt.push(pt(pts[i].x - nm[i].x * w, pts[i].y - nm[i].y * w)); }
        g.fillStyle = color; g.globalAlpha = a0 * (o.bodyAlpha ?? .82);
        g.beginPath(); L.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); for (let i = Rt.length - 1; i >= 0; i--) g.lineTo(Rt[i].x, Rt[i].y); g.closePath(); g.fill();
      }
      for (let b = 0; b < n; b++) {
        const off = (b / (n - 1) - .5) * width, jit = rr(-.35, .35);
        const s0 = srnd() < dry ? Math.floor(rr(0, pts.length * .25)) : 0, s1 = pts.length - (srnd() < dry ? Math.floor(rr(0, pts.length * .3)) : 0);
        g.globalAlpha = a0 * rr(.45, 1); g.lineWidth = rr(.8, 2);
        if (s1 - s0 < 2) continue;
        g.beginPath();
        for (let i = s0; i < s1; i++) { const t = i / (pts.length - 1), k = off * ws(t) + jit; const x = pts[i].x + nm[i].x * k, y = pts[i].y + nm[i].y * k; i === s0 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.stroke();
      }
      // cross-hatch: short diagonal flicks across the stroke, the grain of a dry brush on paper
      if (o.hatch !== false) {
        g.lineWidth = .8;
        for (let i = 1; i < pts.length - 1; i += 2) {
          const t = i / (pts.length - 1), w = width * ws(t) * .5; if (w < 2) continue;
          g.globalAlpha = a0 * rr(.15, .4);
          const q = pts[i], m = nm[i], sk = rr(.3, .7);
          g.beginPath(); g.moveTo(q.x - m.x * w + m.y * w * sk, q.y - m.y * w - m.x * w * sk); g.lineTo(q.x + m.x * w - m.y * w * sk, q.y + m.y * w + m.x * w * sk); g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
    // the flower heads, drawn round (0,0) at size s (about half their height)
    const line = (x0, y0, x1, y1, n = 10) => { const r = []; for (let i = 0; i <= n; i++) r.push(pt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)); return r; };
    function glyph(kind, s, col, sd, wt = 1) {
      if (kind === '<' || kind === '>') {
        const m = kind === '<' ? 1 : -1, w = s * .36 * wt;
        // two straight, firm arms leaving one point; each frays a little at its open end
        stroke(line(-m * s * .5, 0, m * s * .5, -s * .74), w, col, { sd, dry: .35, ws: t => 1 - t * .25, trim: .03 });
        stroke(line(-m * s * .5, 0, m * s * .5, s * .62), w, col, { sd: sd + 1, dry: .35, ws: t => 1 - t * .25, trim: .03 });
      } else if (kind === '{' || kind === '}') {
        const m = kind === '{' ? 1 : -1, w = s * .34 * wt;
        // two halves meeting in a clear point at the middle, each ending in a squared hook
        const top = curve([pt(m * s * .38, -s * .96), pt(m * s * .04, -s * .96), pt(-m * s * .02, -s * .8), pt(-m * s * .02, -s * .3), pt(-m * s * .1, -s * .12), pt(-m * s * .42, -s * .02)], 6);
        const bot = curve([pt(-m * s * .42, -s * .02), pt(-m * s * .1, s * .08), pt(-m * s * .02, s * .26), pt(-m * s * .02, s * .76), pt(m * s * .04, s * .9), pt(m * s * .38, s * .9)], 6);
        stroke(top, w, col, { sd, dry: .25, ws: t => t > .86 ? 1 - (t - .86) * 4 : 1, trim: .02 });
        stroke(bot, w, col, { sd: sd + 1, dry: .25, ws: t => t < .14 ? .44 + t * 4 : 1, trim: .02 });
      } else if (kind === '/') {
        stroke(line(-s * .3, s * .95, s * .3, -s * .95), s * .4 * wt, col, { sd, dry: .35, ws: () => 1, trim: .03 });
      } else if (kind === ';') {
        const r = s * .24 * wt;
        const dot = (cx, cy, k) => {
          g.fillStyle = col; g.globalAlpha = .9; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.globalAlpha = 1;
          stroke(curve([pt(cx - r * .8, cy + r * .2), pt(cx, cy - r * .5), pt(cx + r * .8, cy + r * .15)], 5), r * .9, col, { sd: sd + k, dry: .2, alpha: .6, hatch: false, body: false });
        };
        dot(0, -s * .68, 0);
        dot(0, s * .02, 1);
        // the comma's tail curls down and back from the lower dot
        stroke(curve([pt(r * .55, s * .04), pt(r * .9, s * .3), pt(r * .2, s * .62), pt(-r * 1.2, s * .86)], 6), r * 1.5, col, { sd: sd + 2, dry: .2, ws: t => 1 - t * .78, trim: .01 });
      }
    }
    // a leaf: a pointed stroke with a fine midrib, growing out from a stem
    const leaf = (x, y, ang, L, sd, col, slim = .4) => {
      const ca = Math.cos(ang), sa = Math.sin(ang), bend = .22;
      stroke(curve([pt(x, y), pt(x + ca * L * .5 - sa * L * bend * .5, y + sa * L * .5 + ca * L * bend * .5), pt(x + ca * L, y + sa * L)], 8), L * slim, col, { sd, dry: .35, ws: t => Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), .65) });
      stroke([pt(x, y), pt(x + ca * L * .85, y + sa * L * .85)], 1.1, col, { sd: sd + 1, alpha: .5, dry: 0, hatch: false, fine: 2 });
    };
    return { stroke, glyph, leaf, rr, reseed: v => { seed = v; } };
  }
  // the page corners: one vine arching in from the edge and curling, with a brace and two semicolons growing from
  // it. The right corner is the left one in a mirror, so the two always match.
  function branch(W, H, dir) {
    const C = isDark() ? { blue: '#7d8cff', red: '#ff5b3a', ochre: '#e2ad45', green: '#3f9a77', leaf: '#3a8f6e' } : { blue: '#262b9c', red: '#e13b1e', ochre: '#c89430', green: '#245c48', leaf: '#235a46' };
    const s = H * .165, cx = W * .8, cy = H * .43, R0 = H * .16, sp = [];
    for (let i = 1; i <= 16; i++) { const u = i / 16, a = -Math.PI * .5 + u * Math.PI * 1.6, q = R0 * (1 - u * .55); sp.push(pt(cx + Math.cos(a) * q, cy + Math.sin(a) * q)); }
    const vine = curve([pt(-8, H * .97), pt(W * .2, H * .7), pt(W * .45, H * .42), pt(W * .65, H * .295), ...sp], 8), far = vine.map((q, i) => i ? Math.hypot(q.x - vine[i - 1].x, q.y - vine[i - 1].y) : 0), all = far.reduce((a, b) => a + b, 0), at = u => { let d = u * all, i = 0; while (i < vine.length - 2 && d > 0) d -= far[++i]; return i; };   // u runs evenly along its length
    const flip = g => { if (dir < 0) { g.translate(W, 0); g.scale(-1, 1); } };
    const part = (ax, ay, paint, amp) => sway(dir > 0 ? ax : W - ax, ay, [0, 0, W, H], g => { g.save(); flip(g); paint(g, painter(g)); g.restore(); }, amp);
    const shoot = (u, dx, dy, bow) => { const a = vine[at(u)]; return { a, path: curve([a, pt(a.x + dx * .5 + bow, a.y + dy * .55), pt(a.x + dx, a.y + dy)], 8), e: pt(a.x + dx, a.y + dy) }; };
    const out = [], up = shoot(.13, W * .012, -H * .15, -2), d1 = shoot(.3, W * .035, H * .15, 3), d2 = shoot(.47, W * .035, H * .15, 3);
    // the shoots go in first so the vine covers where they join it
    out.push(part(up.a.x, up.a.y, (g, P) => { P.stroke(up.path, 3, C.green, { sd: 21, dry: .1, hatch: false, bodyAlpha: .8, trim: 0 }); g.translate(up.e.x, up.e.y - s * .84); P.glyph('{', s, C.blue, 31); }, .7));
    [[d1, C.ochre, .74, 60], [d2, C.red, .62, 70]].forEach(([d, col, k, sd]) => out.push(part(d.a.x, d.a.y, (g, P) => { P.stroke(d.path, 2.2, C.green, { sd, dry: .1, hatch: false, body: false, trim: 0 }); g.translate(d.e.x, d.e.y + s * k * .78); if (dir < 0) g.scale(-1, 1); P.glyph(';', s * k, col, sd + 1); }, -.8)));
    out.push(part(0, H, (g, P) => {
      P.stroke(vine, Math.max(3.8, s * .2), C.green, { sd: 31, dry: .1, ws: t => 1 - t * .6, hatch: false, bodyAlpha: .8, trim: 0 });
      // leaves in pairs that shrink evenly toward the curl
[.2, .32, .43, .54, .64].forEach((u, j) => { const L = H * .2 * (1 - j * .12); [[u, -1], [u + .035, 1]].forEach(([v, side]) => { if (side > 0 && (j === 1 || j === 2)) return; const k = at(v), q = vine[k], n = vine[k + 1], a = Math.atan2(n.y - q.y, n.x - q.x); P.leaf(q.x, q.y, a + side * .8, side < 0 ? L : L * .85, 50 + j * 6 + side, C.leaf, .34); }); });
    }, .25));
    return out;
  }

  // ---- the banner: a summer field in soft pastels. Chalky strokes, simple shapes, paper showing through --------
  const SKY = () => isDark()
    ? { sky: ['#34365f', '#4a4478', '#6d5a8e', '#a0809f'], sun: '#fbe9c6', cloud: ['#8d80b4', '#a893c2', '#75699f'], hills: ['#5d6594', '#4c6b84', '#46766f'], field: ['#4b8072', '#3f7264', '#5b9079', '#386557'], grass: ['#3f7565', '#578f78', '#74a987', '#93bf95'], petals: ['#efa9bf', '#c2aeea', '#f1d08a', '#f3a994', '#a9cbf0', '#f7ecdf'], paper: [226, 212, 240], ink: '#fbf0df', shade: '#26264d' }
    : { sky: ['#b9d8ee', '#cfdcf3', '#e8d9ee', '#fbdfd0'], sun: '#fff3c9', cloud: ['#ffffff', '#fdeef0', '#e6d9f1'], hills: ['#c5cdea', '#b7d8d2', '#b4d9b0'], field: ['#c3dfa4', '#acd49c', '#d8e6a6', '#97c891'], grass: ['#83b985', '#9ccb8d', '#b9da98', '#d5e5a4'], petals: ['#f4a3b8', '#bda6ea', '#f8d374', '#f5a48c', '#9cc6ee', '#fffaf3'], paper: [255, 250, 240], ink: '#474aa6', shade: '#8b7cba' };
  // one pastel stroke: a bundle of broken parallel lines, so the paper shows through
  function chalk(g, pts, W, col, al, r) {
    const nm = normals(pts), n = Math.max(2, Math.round(W / 1.25)), m = pts.length - 1; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let b = 0; b < n; b++) {
      const u = (b / (n - 1 || 1) - .5) * W, a = Math.floor(r() * m * .25), z = m - Math.floor(r() * m * .25), gap = r() < .4 ? a + Math.floor(r() * (z - a)) : -9; g.globalAlpha = al * (.55 + r() * .45); g.lineWidth = 1 + r() * 1.1; g.beginPath(); let pen = false;
      for (let i = a; i <= z; i++) { if (Math.abs(i - gap) < 1) { pen = false; continue; } const x = pts[i].x + nm[i].x * u, y = pts[i].y + nm[i].y * u; pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  // the tooth of the paper: chalk skips the hollows. On a full painting the paper colour shows; on a layer, what is behind
  function tooth(g, k, paper) {
    const c = g.canvas, im = g.getImageData(0, 0, c.width, c.height), d = im.data, w = c.width, r = rng(3), N = 128, a = new Float32Array(N * N); for (let i = 0; i < N * N; i++) a[i] = r();
    const cell = (x, y) => a[(y & 127) * N + (x & 127)];
    for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < w; x++, i += 4) {
      if (!d[i + 3]) continue; const v = cell(x, y) * .45 + cell((x >> 1) + 31, (y >> 1) + 17) * .55, q = v > .58 ? Math.min(1, (v - .58) * 3.4) * k : 0; if (!q) continue;
      if (paper) for (let j = 0; j < 3; j++) d[i + j] += (paper[j] - d[i + j]) * q; else d[i + 3] *= 1 - q;
    }
    g.putImageData(im, 0, 0);
  }
  // flowers as a hand would dab them: a few flat touches of colour, no outlines, no shine
  function dabs(g, kind, r, col, sd) {
    const q = rng(sd), t = (x, y, rx, ry, a, c, al = .95) => { g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); g.globalAlpha = 1; }, lo = mix(col, SKY().shade, .2), hi = mix(col, '#ffffff', .38), mid = '#eebb62';
    if (kind === 'spike') for (let k = 0; k < 6; k++) t((k % 2 ? 1 : -1) * r * .26 * (1 - k * .1), -k * r * .62, r * .46 * (1 - k * .1), r * .42 * (1 - k * .08), .4, [col, lo, hi][k % 3]);
    else if (kind === 'puff') { t(0, 0, r * .85, r * .8, 0, col); for (let k = 0; k < 7; k++) { const a = q() * TAU, d = r * .55 * q(); t(Math.cos(a) * d, Math.sin(a) * d, r * .3, r * .26, a, k % 2 ? hi : lo, .7); } }
    else if (kind === 'cup') { t(-r * .38, 0, r * .5, r * .72, -.35, lo); t(r * .38, 0, r * .5, r * .72, .35, col); t(0, r * .08, r * .46, r * .7, 0, hi, .85); }
    else { const n = 5 + Math.floor(q() * 2), o = q() * TAU; for (let k = 0; k < n; k++) { const a = o + k / n * TAU + (q() - .5) * .25; t(Math.cos(a) * r * .58, Math.sin(a) * r * .5, r * .5, r * .33, a, [col, hi, col, lo][k % 4]); } t(0, 0, r * .27, r * .25, 0, mid); }
  }
  // one dabbed flower: x, y is its foot, z how near it stands (0 far, 1 close)
  function dabbed(f, i, H, C, r) { const s = H * (.026 + f.z * .04) * (f.kind === 'spike' ? .8 : 1), h = H * (.05 + f.z * .1), tx = f.x + (r() - .5) * h * .4, ty = f.y - h, gc = C.grass[i % 2];
      return Object.assign(sway(f.x, f.y, [f.x - 26, ty - s * 5, f.x + 26, f.y + 3], g => { const q = rng(i + 3); chalk(g, curve([pt(f.x, f.y), pt((f.x + tx) / 2 + 1, f.y - h * .5), pt(tx, ty)], 5), 2, gc, .95, q); if (f.z > .3) { g.fillStyle = gc; g.globalAlpha = .9; g.beginPath(); g.ellipse(f.x + (i % 2 ? 1 : -1) * s * .7, f.y - h * .35, s * .75, s * .24, i % 2 ? -.6 : .6, 0, TAU); g.fill(); g.globalAlpha = 1; } g.save(); g.translate(tx, ty); dabs(g, f.kind, s, f.c, 40 + i * 3); g.restore(); tooth(g, .2); }), { soft: true });
  }
  // loose flicks of grass, drawn in chalk
  const flicks = (x, y, h, n, sd, C) => Object.assign(sway(x, y, [x - h, y - h * 1.3, x + h, y + 3], g => { const q = rng(sd); for (let k = 0; k < n; k++) { const u = q() - .5, bh = h * (.5 + q() * .6), bx = x + u * h * 1.1; chalk(g, curve([pt(bx, y), pt(bx + u * bh * .3, y - bh * .6), pt(bx + u * bh * .9, y - bh)], 4), 2.4, C.grass[Math.floor(q() * 4)], .85, q); } }, .9), { soft: true });
  function meadow(W, H, host) {
    const text = host && host.dataset.text, C = SKY(), L = nameLayout(W, H, text || 'Nikit Hamal', text ? 0 : NAME_LEFT(W)), out = [still(g => { landscape(g, W, H, C); tooth(g, isDark() ? .13 : .3, C.paper); })], r = rng(83), kinds = ['open', 'open', 'cup', 'puff', 'spike'], fl = [];
    const drifts = Math.max(4, Math.round(W / 78));
    for (let d = 0; d < drifts; d++) {
      const cx = (d + .15 + r() * .7) / drifts * W, kind = kinds[Math.floor(r() * 5)], ci = Math.floor(r() * 6), n = 4 + Math.round(r() * 4), dz = r();
      for (let k = 0; k < n; k++) { const z = clamp(dz + (r() - .5) * .8, 0, 1), same = r() < .7; fl.push({ x: cx + (r() - .5) * W / drifts * 1.5, z, y: lerp(H * .7, H * 1.0, z), kind: same ? kind : kinds[Math.floor(r() * 5)], c: C.petals[same ? ci : Math.floor(r() * 6)] }); }
    }
    fl.sort((a, b) => a.z - b.z);
    const grow = (f, i) => dabbed(f, i, H, C, r);
    const tail = L.tail, clear = f => !tail || Math.abs(f.x - tail) > L.s * .45 || f.y > L.y + L.s * .62;   // a letter that hangs below the line keeps its tail in view
    const back = fl.filter(f => f.y <= L.y && clear(f)), front = fl.filter(f => f.y > L.y && clear(f));
    back.forEach((f, i) => out.push(grow(f, i)));
    out.push(Object.assign(still(g => { paintName(g, L, C); tooth(g, .2); }), { soft: true }));
    L.dots.forEach((d, i) => out.push(Object.assign(sway(d.x, d.y + d.r, [d.x - d.r * 2, d.y - d.r * 2, d.x + d.r * 2, d.y + d.r * 2], g => { g.save(); g.translate(d.x, d.y); dabs(g, 'open', d.r * 1.05, C.petals[i ? 3 : 2], 16 + i); g.restore(); tooth(g, .2); }, 1.4), { soft: true })));
    // loose flicks of grass over the feet of the letters, so the name stands in the field
    for (let x = 4; x < W; x += H * .12) out.push(flicks(x + r() * 8, L.y + H * (.03 + r() * .05), H * (.08 + r() * .07), 5, 600 + x | 0, C));
    front.forEach((f, i) => out.push(grow(f, i + 100)));
    for (let x = 0; x < W + 6; x += H * .16) out.push(flicks(x + r() * 12, H + 2, H * (.12 + r() * .09), 6, 800 + x | 0, C));
    out.push(motes(W, H, Math.round(W / 60)));
    for (let i = 0; i < Math.max(1, Math.round(W / 300)); i++) out.push(butterfly(W, H, i, C));
    return out;
  }
  function landscape(g, W, H, C, o = {}) {
    const r = rng(o.seed || 5), dark = isDark(), hz = H * .62, sx = W * (o.sx || .8), sy = H * (o.sy || .32), roll = o.roll || 0, skyAt = v => { const k = clamp(v, 0, .999) * 3, i = Math.floor(k); return mix(C.sky[i], C.sky[i + 1], k - i); };
    const gr = g.createLinearGradient(0, 0, 0, hz); C.sky.forEach((c, i) => gr.addColorStop(i / 3, c)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // the sky: broad slanting strokes laid side by side, neighbours of slightly different colour
    for (let k = 0; k < W / 3.4; k++) { const x = r() * (W + 60) - 30, y = r() * hz, L = 26 + r() * 50, sl = -.2 + (r() - .5) * .14, c = mix(skyAt(y / hz + (r() - .5) * .34), r() < .3 ? C.cloud[1] : C.sky[Math.floor(r() * 4)], .3); chalk(g, curve([pt(x - L / 2, y - sl * L / 2), pt(x, y - 1.5), pt(x + L / 2, y + sl * L / 2)], 6), 6 + r() * 9, c, .5, r); }
    // a round smudge of sun
    for (let k = 0; k < 16; k++) { const a = r() * TAU, d = H * .17 * Math.sqrt(r()), x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d; chalk(g, curve([pt(x - 9, y + 2), pt(x, y - 1), pt(x + 9, y - 2)], 5), 7, mix(C.sun, skyAt(.8), d / (H * .24)), .4, r); }
    disc(g, sx, sy, H * .09, H * .088, C.sun, .95);
    if (dark) for (let k = 0; k < W / 20; k++) disc(g, r() * W, r() * H * .34, .7 + r() * .8, .7 + r() * .8, C.sun, .7);
    // clouds: a few rolled strokes each
    (o.clouds || [[.27, .2, 1], [.53, .13, .8], [.94, .17, .75]]).forEach(([u, v, k]) => { const x = u * W, y = v * H, s = H * .16 * k; [[-.9, .28, .9, 2], [.5, .32, 1.1, 2], [-.45, -.02, .9, 1], [.3, -.12, .95, 0], [-.1, .2, 1.2, 0], [.95, .15, .7, 1]].forEach(([dx, dy, w, c]) => chalk(g, curve([pt(x + (dx - w * .5) * s, y + (dy + .16) * s), pt(x + dx * s, y + (dy - .16) * s), pt(x + (dx + w * .5) * s, y + (dy + .16) * s)], 8), s * .42, C.cloud[c], .78, r)); });
    // soft rolling hills, one behind another, stroked along their own slope
    const ridge = (y0, amp, f, ph0, ph = ph0 + roll) => x => H * (y0 + Math.sin(x / W * f + ph) * amp + Math.sin(x / W * f * 2.3 + ph) * amp * .3);
    const land = (top, col, others, depth, n, len) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, top(x)); g.lineTo(W, H); g.fill(); for (let k = 0; k < n; k++) { const x = r() * W, v = r(), y = v * depth, L = len * (.6 + r() * .8); chalk(g, curve([pt(x - L / 2, top(x - L / 2) + y + 3), pt(x, top(x) + y + 2), pt(x + L / 2, top(x + L / 2) + y + 3)], 5), 3 + v * 6 + r() * 3, mix(col, others[Math.floor(r() * others.length)], .55), .55, r); } };
    const [a, b, c] = C.hills; land(ridge(.5, .045, 5, .6), a, [b, C.sky[2]], H * .14, W / 9, 34); land(ridge(.57, .035, 6.2, 2.9), b, [a, c], H * .12, W / 8, 34); land(ridge(.635, .022, 4.4, 4.6), c, [b, C.field[0]], H * .1, W / 8, 32);
    land(ridge(.7, .014, 3.6, 1.2), C.field[1], C.field, H * .32, W / 2.2, 30);
    if (o.water) water(g, W, H, C, r, sx);
    // the first far flowers: loose dots of colour in drifts
    for (let k = 0; k < W / 5; k++) { const x = r() * W, v = r(); if (Math.sin(x / W * 17) + r() < .1) continue; disc(g, x, lerp(H * (o.water ? .88 : .7), H * (o.water ? .97 : .86), v), 1.2 + v * 1.3, 1 + v, C.petals[Math.floor(r() * 6)], .85); }
  }
  // a still lake across the middle of the field, holding the sky and a broken streak of the sun
  function water(g, W, H, C, r, sx) {
    const top = x => H * (.665 + Math.sin(x / W * 5 + 1) * .008), low = x => H * (.86 + Math.sin(x / W * 4.2 + 2) * .025);
    g.save(); g.beginPath(); for (let x = 0; x <= W; x += 4) g.lineTo(x, top(x)); for (let x = W; x >= 0; x -= 4) g.lineTo(x, low(x)); g.clip();
    const gr = g.createLinearGradient(0, H * .66, 0, H * .88); [C.sky[3], C.sky[2], C.sky[1], C.sky[0]].forEach((c, i) => gr.addColorStop(i / 3, c)); g.fillStyle = gr; g.fillRect(0, H * .6, W, H * .3);
    for (let k = 0; k < W / 3.2; k++) { const x = r() * W, y = H * (.665 + r() * .2), L = 18 + r() * 40; chalk(g, curve([pt(x - L / 2, y), pt(x, y - .8), pt(x + L / 2, y)], 5), 2 + r() * 4, mix(C.sky[Math.floor(r() * 4)], r() < .4 ? C.hills[1] : C.cloud[0], .35), .5, r); }
    for (let k = 0; k < 9; k++) { const y = H * (.68 + k * .02), L = H * (.13 + r() * .12) * (1 - k * .06); chalk(g, curve([pt(sx - L / 2 + (r() - .5) * 6, y), pt(sx, y - .6), pt(sx + L / 2, y)], 5), 2.6, C.sun, .85, r); }
    g.restore();
  }
  // ---- covers: every essay gets a painting of its own, chosen by its slug. Essays are fields with a blossoming
  // tree or drifts of flowers, reflections sit by still water, poems are a few flowers seen close
  const MOODS = {
    light: [{}, { sky: ['#a9d3e8', '#c3e3ea', '#dcefe0', '#fbf0cf'], hills: ['#b9d3e6', '#a9d6cd', '#b6dca6'] }, { sky: ['#c5b9e6', '#e3c4e0', '#f8cdc8', '#fde0ba'], hills: ['#cdb9de', '#c7bfdd', '#bcd4b4'], sun: '#ffe2a6' }, { sky: ['#cfe0dc', '#dfe9df', '#efeedd', '#fbefdb'], hills: ['#c6d8d3', '#bcd6c4', '#c3dcae'], sun: '#fff0c4' }, { sky: ['#f0bfc6', '#f7cfc4', '#fbdfc2', '#fff0d0'], hills: ['#dcbcd0', '#c5c6d8', '#c2d8ae'], sun: '#fff6da' }],
    dark: [{}, { sky: ['#263a5c', '#33527a', '#46708a', '#7fa3a0'] }, { sky: ['#40305e', '#6a4478', '#94587f', '#c98a84'], hills: ['#6a5488', '#5a5680', '#4a7068'] }, { sky: ['#2c4148', '#3c5a5c', '#587a70', '#9aa98a'] }, { sky: ['#4a2f4e', '#74455f', '#a3626a', '#d6a07f'], hills: ['#6d4f74', '#5a5a7c', '#4b7066'] }],
  };
  function cover(W, H, host) {
    const key = host.dataset.seed || 'cover', mood = host.dataset.mood || 'essay'; let n = 7; for (const ch of key) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
    const r = rng(n % 99991 + 1), pick = MOODS[isDark() ? 'dark' : 'light'], C = Object.assign({}, SKY(), pick[Math.floor(r() * pick.length)]), lake = mood === 'reflection', near = mood === 'poem', out = [];
    const sx = r() < .5 ? .16 + r() * .2 : .64 + r() * .22, o = { seed: n % 9973 + 2, sx, sy: .2 + r() * .16, roll: r() * 6, water: lake, clouds: [0, 1, 2].map(k => [(k + .2 + r() * .6) / 3, .12 + r() * .14, .7 + r() * .4]) };
    out.push(still(g => { landscape(g, W, H, C, o); tooth(g, isDark() ? .13 : .3, C.paper); }));
    // one blossoming tree, on the side away from the sun
    if (mood === 'essay' && r() < .6) { const x = W * (sx < .5 ? .7 + r() * .14 : .16 + r() * .14), y = H * (.76 + r() * .06), h = H * (.5 + r() * .08), c = C.petals[[0, 1, 3, 5][Math.floor(r() * 4)]], sd = n % 7919; out.push(Object.assign(sway(x, y, [x - h, y - h * 1.25, x + h, y + 6], g => tree(g, x, y, h, c, C, sd), .35), { soft: true })); }
    const S = near ? 1.9 : 1, kinds = ['open', 'open', 'cup', 'puff', 'spike'], fl = [], k1 = kinds[Math.floor(r() * 5)], c1 = Math.floor(r() * 6), count = near ? clamp(Math.round(W / H * 5), 7, 22) : Math.round(W / H * 7);
    for (let k = 0; k < count; k++) { const z = near ? .35 + r() * .65 : r(), same = r() < .55; fl.push({ x: near ? (k + .5 + (r() - .5) * .8) / count * W : r() * W, z, y: lerp(H * (lake ? .9 : .74), H * 1.02, z), kind: same ? k1 : kinds[Math.floor(r() * 5)], c: C.petals[same ? c1 : Math.floor(r() * 6)] }); }
    fl.sort((a, b) => a.z - b.z).forEach((f, i) => out.push(dabbed(f, i, H * S, C, r)));
    for (let x = 0; x < W + 6; x += H * .17) out.push(flicks(x + r() * 10, H + 2, H * (.11 + r() * .1) * (near ? 1.4 : 1), 6, 800 + x | 0, C));
    if (lake) for (let k = 0; k < 5; k++) out.push(flicks(W * (sx < .5 ? .72 : .08) + k * H * .06, H * .92, H * (.24 + r() * .1), 4, 300 + k, C));
    return out;
  }
  function tree(g, x, y, h, col, C, sd) {
    const r = rng(sd), bark = mix(C.shade, '#6b4a4a', .5), lo = mix(col, C.shade, .28), hi = mix(col, '#ffffff', .4), top = y - h * .68;
    chalk(g, curve([pt(x, y), pt(x + h * .03, y - h * .3), pt(x - h * .01, top)], 8), h * .075, bark, .95, r); [-1, 1].forEach(s => chalk(g, curve([pt(x + h * .01, y - h * .34), pt(x + s * h * .1, y - h * .5), pt(x + s * h * .24, top)], 6), h * .035, bark, .9, r));
    for (let k = 0; k < 120; k++) { const a = r() * TAU, d = Math.sqrt(r()), dx = Math.cos(a) * d * h * .42, dy = Math.sin(a) * d * h * .3, v = -dx * .4 / h - dy * 1.1 / h + (r() - .5) * .35, rr = h * (.035 + r() * .035); g.globalAlpha = .85; g.fillStyle = v > .16 ? hi : v < -.12 ? lo : col; g.beginPath(); g.ellipse(x + dx, top + dy, rr * 1.25, rr, r() * 3, 0, TAU); g.fill(); }
    for (let k = 0; k < 9; k++) disc(g, x + (r() - .5) * h * .8, y + r() * h * .05, h * .014, h * .01, col, .8);
    g.globalAlpha = 1; tooth(g, .2);
  }
  // pollen by day, fireflies by night
  const motes = (W, H, n) => ({ live: (g, t) => { const dk = isDark(); for (let k = 0; k < n; k++) { const a = t * .00016 * (1 + k % 3 * .3) + k * 2.4, x = ((k * .618 % 1) * W + Math.sin(a * 1.7) * 26 + W) % W, y = H * (.42 + .32 * Math.sin(a + k * 1.3)), p = .5 + .5 * Math.sin(t * .0017 + k * 2); if (dk) disc(g, x, y, 3.6, 3.6, '#ffe28a', .14 * p); disc(g, x, y, 1, 1, dk ? '#fff0b5' : '#f2c04e', (dk ? .9 : .6) * p); } } });

  // a small butterfly on a slow looping path over the field, its wings opening and closing
  const butterfly = (W, H, i, C) => ({ live: (g, t) => {
    const u = t * .00006 + i * 2.1, x = W * (.54 + .4 * Math.sin(u * 1.7 + i)), y = H * (.5 + .2 * Math.sin(u * 3.1 + i * 1.3)) + Math.sin(t * .006 + i) * 3, flap = Math.abs(Math.sin(t * .009 + i)) * .8 + .2, dir = Math.cos(u * 1.7 + i) > 0 ? 1 : -1, s = Math.max(4, H * .046), col = C.petals[[3, 1, 2][i % 3]];
    const wing = (wx, wy, rx, ry, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(wx, wy, rx, ry, a, 0, TAU); g.fill(); };
    g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(-.35);
    for (const q of [-1, 1]) { wing(-s * .3, q * s * .5 * flap, s * .62, s * .42 * flap + .3, q * -.5, tone(col, -.12)); wing(s * .25, q * s * .6 * flap, s * .7, s * .5 * flap + .3, q * .6, col); wing(s * .3, q * s * .62 * flap, s * .36, s * .24 * flap + .1, q * .6, tone(col, .5)); }
    wing(0, 0, s * .58, s * .11, 0, '#2f2742'); g.restore();
  } });

  // ---- the name. Each letter is a few strokes: x to the right, y up from the baseline, in units of the capital
  // height. `w` is the advance; `dot` is where an i gets its flower.
  const LETTERS = {
    N: { w: .84, s: [[[.05, 0], [.07, .5], [.06, 1]], [[.06, 1], [.34, .5], [.64, .01]], [[.64, .01], [.65, .5], [.68, 1.04]]] },
    H: { w: .88, s: [[[.06, 1], [.07, .5], [.05, 0]], [[.68, 1.03], [.66, .5], [.68, 0]], [[.05, .49], [.36, .53], [.69, .52]]] },
    i: { w: .3, s: [[[.08, .62], [.07, .3], [.09, .08], [.2, .01]]], dot: [.09, .87] },
    k: { w: .56, s: [[[.08, 1.02], [.07, .5], [.06, 0]], [[.42, .63], [.26, .42], [.09, .3]], [[.17, .36], [.3, .17], [.48, 0]]] },
    t: { w: .46, s: [[[.2, .88], [.18, .4], [.2, .1], [.29, .01], [.4, .06]], [[.02, .61], [.2, .63], [.39, .66]]] },
    a: { w: .62, s: [[[.45, .54], [.3, .63], [.12, .54], [.05, .3], [.14, .05], [.29, .03], [.42, .18], [.46, .36]], [[.47, .63], [.45, .3], [.47, .08], [.57, .01]]] },
    m: { w: .94, s: [[[.07, .63], [.08, .3], [.07, 0]], [[.08, .36], [.19, .57], [.32, .62], [.42, .5], [.43, .25], [.42, 0]], [[.43, .36], [.54, .57], [.67, .62], [.77, .5], [.77, .2], [.79, .05], [.87, .01]]] },
    l: { w: .28, s: [[[.09, 1.02], [.08, .5], [.09, .1], [.2, .01]]] },
    W: { w: .96, s: [[[.02, 1], [.12, .5], [.22, .02]], [[.22, .02], [.33, .4], [.43, .8]], [[.43, .8], [.54, .4], [.65, .02]], [[.65, .02], [.76, .5], [.87, 1.03]]] },
    r: { w: .43, s: [[[.08, .63], [.09, .3], [.08, 0]], [[.09, .34], [.17, .54], [.28, .62], [.39, .58]]] },
    n: { w: .6, s: [[[.07, .63], [.08, .3], [.07, 0]], [[.08, .36], [.19, .57], [.33, .62], [.44, .5], [.44, .2], [.46, .05], [.55, .01]]] },
    g: { w: .6, s: [[[.45, .54], [.3, .63], [.12, .54], [.05, .32], [.14, .1], [.29, .08], [.42, .2], [.46, .38]], [[.47, .63], [.47, .25], [.45, -.08], [.3, -.24], [.08, -.18]]] },
    ' ': { w: .34, s: [] },
  };
  // the photo covers the left end of the painting, so the name is centred in the part you can see
  const NAME_LEFT = W => W > 430 ? 74 : 62;
  function nameLayout(W, H, text, left) {
    const total = [...text].reduce((a, c) => a + LETTERS[c].w, 0) - .08, free = W - left, s = Math.min(H * .5, (free - 28) / total), y = H * .5 + s * (text.includes('g') ? .36 : .48), strokes = [], dots = [], r = rng(9);
    let tail = 0, x = left + (free - total * s) / 2;
    [...text].forEach((c, i) => {
      const L = LETTERS[c], hop = (r() - .5) * s * .05;
      L.s.forEach((cp, j) => strokes.push({ pts: curve(cp.map(q => pt(x + q[0] * s, y + hop - q[1] * s)), 12), sd: 900 + i * 13 + j * 3 }));
      if (L.dot) dots.push({ x: x + L.dot[0] * s, y: y + hop - L.dot[1] * s, r: s * .15 });
      if (c === 'g') tail = x + s * .28;
      x += L.w * s;
    });
    return { s, y, strokes, dots, tail };
  }
  function paintName(g, L, C) {
    const w = L.s * .165;
    // a broad nib held at an angle: downstrokes swell, cross strokes thin
    const nib = pts => { const m = pts.length - 1, v = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m, i + 1)]; return .58 + .42 * Math.abs(Math.sin(Math.atan2(b.y - a.y, b.x - a.x) - .25)); }); return t => { const i = Math.round(t * m), e = Math.min(1, .72 + t * 4, .6 + (1 - t) * 5); return (v[Math.max(0, i - 1)] + v[i] + v[Math.min(m, i + 1)]) / 3 * e; }; };
    // drawn like the rest, in chalk: a loose shade first, then the letter in matte strokes with a softer edge
    const r = rng(44), move = (q, dx, dy) => q.pts.map(p => pt(p.x + dx, p.y + dy)); g.lineCap = 'round';
    L.strokes.forEach(q => chalk(g, move(q, w * .16, w * .16), w * 1.02, C.shade, isDark() ? .5 : .4, r));
    L.strokes.forEach(q => { brush(g, q.pts, w * .94, C.ink, { sd: q.sd, ws: nib(q.pts), lit: .14 }); chalk(g, q.pts, w * .8, mix(C.ink, isDark() ? '#e9c9c6' : '#7f7fd6', .55), .34, r); });
  }

  // ---- one canvas ----------------------------------------------------------------------------------------------
  const mounts = [];
  function mount(host) {
    const kind = host.dataset.codeArt; if (!SCENES[kind] || host.firstElementChild) return;
    const cv = D.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    const m = { host, cv, W: 0, H: 0, dpr: 1, g: null, items: [], visible: false, last: 0, theme: null };
    const build = () => {
      const W = Math.round(host.clientWidth), H = Math.round(host.clientHeight || 120), dpr = Math.min(2, devicePixelRatio || 1), th = isDark(); if (!W || !H) return;
      if (W === m.W && H === m.H && dpr === m.dpr && th === m.theme) return;
      Object.assign(m, { W, H, dpr, theme: th });
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; m.g = cv.getContext('2d');
      m.items = SCENES[kind](W, H, host).map((it, i) => Object.assign(it, { b: 0, v: 0, ph: i * 1.7 + kind.length, sp: .0008 + (i % 5) * .0001 }));
      m.items.forEach(it => { if (it.paint) bake(it, m); });
      draw(m, performance.now(), true);
    };
    const obs = [new ResizeObserver(build), new MutationObserver(build), new IntersectionObserver(es => { m.visible = es[es.length - 1].isIntersecting; })];
    obs[0].observe(host); obs[1].observe(R, { attributes: true, attributeFilter: ['data-theme'] }); obs[2].observe(host); m.stop = () => obs.forEach(o => o.disconnect());
    host.addEventListener('pointerdown', e => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, reach = Math.max(50, m.H * .5);
      for (const it of m.items) { if (it.ax == null) continue; const d = Math.hypot(x - it.ax, (y - (it.box[1] + it.box[3]) / 2) * .6); if (d < reach) it.v += (x < it.ax ? 1 : -1) * .06 * (1 - d / reach); }
    });
    mounts.push(m);
  }
  // paint one layer into a canvas just big enough for it
  function bake(it, m) {
    const b = it.box ? [Math.floor(Math.max(-40, it.box[0])), Math.floor(Math.max(-40, it.box[1])), Math.ceil(Math.min(m.W + 40, it.box[2])), Math.ceil(Math.min(m.H + 6, it.box[3]))] : [0, 0, m.W, m.H];
    if (b[2] <= b[0] || b[3] <= b[1]) return;
    const c = D.createElement('canvas'); c.width = Math.round((b[2] - b[0]) * m.dpr); c.height = Math.round((b[3] - b[1]) * m.dpr);
    const g = c.getContext('2d', { willReadFrequently: !!it.soft }); g.scale(m.dpr, m.dpr); g.translate(-b[0], -b[1]); it.paint(g); it.sprite = c; it.at = b;
  }
  function draw(m, t, force) {
    if (!m.g || (!m.visible && !force)) return;
    const { g, W, H, dpr } = m, dt = clamp(m.last ? t - m.last : 16, 0, 64); m.last = t;
    const r = m.cv.getBoundingClientRect(), mx = ptr.x - r.left, my = ptr.y - r.top, hot = ptr.on && performance.now() - ptr.t < 1500 && my > -30 && my < H + 30 && mx > -30 && mx < W + 30, tt = reduce ? 0 : t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (const it of m.items) {
      if (it.live) { it.live(g, tt); continue; }
      if (!it.sprite) continue;
      const a = it.at, w = a[2] - a[0], h = a[3] - a[1];
      if (it.ax == null) { g.drawImage(it.sprite, a[0], a[1], w, h); continue; }
      // a spring per plant: leans away from the pointer, swings back when it leaves, wobbles after a click
      if (!reduce) {
        let want = 0; if (hot) { const d = mx - it.ax, reach = Math.max(46, H * .4); if (Math.abs(d) < reach) want = -Math.sign(d || 1) * .24 * (1 - Math.abs(d) / reach); }
        it.v += (want - it.b) * .0009 * dt; it.v *= Math.pow(.93, dt / 16); it.b += it.v * dt / 16;
      }
      // a shear from the foot, so the roots stay put and the top travels most; the breeze crosses left to right
      const k = (Math.sin(tt * it.sp - it.ax * .012) * .04 + Math.sin(tt * it.sp * 2.3 + it.ph) * .012 + it.b) * it.amp;
      g.save(); g.transform(1, 0, -k, 1, k * it.ay, 0); g.drawImage(it.sprite, a[0], a[1], w, h); g.restore();
    }
  }

  let running = false;
  function mountAll(root = D) {
    for (let i = mounts.length - 1; i >= 0; i--) if (!mounts[i].host.isConnected) { mounts[i].stop(); mounts.splice(i, 1); }
    root.querySelectorAll('[data-code-art]').forEach(mount);
    if (!mounts.length || reduce || running) return;
    running = true; let last = 0;
    const tick = t => { requestAnimationFrame(tick); if (D.hidden || t - last < 33) return; last = t; for (const m of mounts) draw(m, t); };
    requestAnimationFrame(tick);
  }
  window.CodeArt = { mount: mountAll };
  const boot = () => mountAll();
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
