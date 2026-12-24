/* code-art.js: code, flowers, a name and small solid things, printed as a fine dither in five inks. No images: every
 * stroke, leaf and object is a solid built in code and lit once by the press (js/print/press.js), the renderer behind the
 * Consica Labs pages. js/print/plants.js holds the garden's parts, js/print/things.js one object per essay and project.
 *
 * Any element with data-code-art gets a canvas: garden, beds, beds-front, corner-l, corner-r, meadow, banner and sprig are
 * plantings; cover, project, model, pop and empty are things, picked with data-seed. Plants sway from the foot, lean away
 * from a nearby pointer and bounce when clicked. The garden above About is a small physics scene: every plant there is a
 * damped spring that the dog, his ball and the pointer push around. Pictures are lit in workers, follow the light/dark
 * theme, move only while on screen, and hold one still frame under reduced motion. Canvases added later:
 * CodeArt.mount(root). An essay with no object of its own gets a pot of flowers grown from its slug. */
(() => {
  'use strict';
  const D = document, R = D.documentElement, TAU = Math.PI * 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ptr = { x: -9999, y: -9999, t: 0, on: false };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.on = true; }, { passive: true });
  D.addEventListener('pointerleave', () => { ptr.on = false; });
  let darkNow = R.getAttribute('data-theme') === 'dark';
  const isDark = () => darkNow;
  new MutationObserver(() => { darkNow = R.getAttribute('data-theme') === 'dark'; }).observe(R, { attributes: true, attributeFilter: ['data-theme'] });

  const pt = (x, y) => ({ x, y }), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rng = seed => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const curve = (cp, per = 12) => {
    const out = [];
    for (let i = 0; i < cp.length - 1; i++) {
      const p0 = cp[Math.max(0, i - 1)], p1 = cp[i], p2 = cp[i + 1], p3 = cp[Math.min(cp.length - 1, i + 2)];
      for (let j = 0; j < per; j++) { const t = j / per, t2 = t * t, t3 = t2 * t, f = k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3); out.push(pt(f('x'), f('y'))); }
    }
    out.push(cp[cp.length - 1]); return out;
  };
  const P = a => curve(a.map(([x, y]) => pt(x, y)));

  // ---- the inks ----------------------------------------------------------------------------------------------------
  // Everything here is a solid, lit once and printed as a fine dither in a few inks (js/print/press.js). The scenes below
  // only say where each stroke, leaf and petal goes; js/print/plants.js turns that list into the solids.
  const TONES = { blue: ['#E8EDFA', '#141A2E'], red: ['#FCE6E6', '#2A1519'], green: ['#E4F0E3', '#142218'], amber: ['#FCF0D5', '#2A2111'], pink: ['#FBE5EA', '#2B181F'] };
  const THREAD = { navy: ['#374898', '#8ba6fa'], red: ['#d01f42', '#ff6d88'], ochre: ['#c06a1a', '#f4b04b'], green: ['#25805d', '#7ccaa1'] };

  // A pen that keeps a list instead of drawing: it knows only how to move, turn and scale.
  function pen() {
    let m = [1, 0, 0, 1, 0, 0]; const back = [], list = [];
    const by = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; };
    return { list, layer: 0, save() { back.push(m); }, restore() { m = back.pop(); }, translate(x, y) { by(1, 0, 0, 1, x, y); }, scale(x, y) { by(x, 0, 0, y, 0, 0); }, rotate(a) { const c = Math.cos(a), s = Math.sin(a); by(c, s, -s, c, 0, 0); }, put(k, o) { list.push(Object.assign({ k, m, layer: this.layer, n: list.length }, o)); } };
  }
  const thin = (pts, n) => pts.length <= n ? pts : Array.from({ length: n }, (_, i) => pts[Math.round(i * (pts.length - 1) / (n - 1))]);
  // a stroke: a round bar along a line, thicker and thinner as ws(t) says
  function brush(g, pts, w, c, o = {}) { const p = thin(pts, 34), ws = o.ws || (() => 1); g.put('brush', { p: p.map(q => [q.x, q.y]), r: p.map((_, i) => w * .5 * Math.max(.06, ws(i / (p.length - 1)))), w, c, bar: o.bar, q: o.q, z: o.z }); }
  const dot = (g, x, y, r, c) => g.put('dot', { x, y, r: r * .92, c });
  const leaf = (g, x, y, a, L, c, sd = 1, fat = .42, bend = .1) => g.put('leaf', { x, y, a, L, c, fat, bend, wing: g.wing });
  const stem = (g, pts, w, sd = 1, col = 'green', to = .8) => brush(g, pts, w * .92, col, { ws: t => 1 - t * (1 - to) });

  // ---- code, lettered with the same brush round (0,0); s is half its height --------------------------------------
  function glyph(g, k, s, col, sd = 1, wt = 1) {
    const f = k === '}' || k === '>' || k === ')' ? -1 : 1, B = (a, w, o) => brush(g, P(a.map(([x, y]) => [x * s * f, y * s])), s * w * wt, col, Object.assign({ bar: .9 }, o));
    if (k === '{' || k === '}') { const up = [[.46, -.9], [.16, -.9], [-.02, -.74], [-.05, -.46], [-.09, -.2], [-.24, -.04], [-.5, 0]]; B(up, .34); B(up.map(([x, y]) => [x, -y]), .34); }
    else if (k === '<' || k === '>') { const p = [[.46, -.62], [.2, -.45], [-.3, -.13], [-.42, 0], [-.3, .13], [.2, .45], [.46, .62]]; B(p, .34); }
    else if (k === '/') B([[.34, -.94], [0, 0], [-.34, .94]], .34);
    else if (k === '(' || k === ')') B([[.3, -.95], [-.12, -.5], [-.2, 0], [-.12, .5], [.3, .95]], .34);
    else { dot(g, 0, -s * .42, s * .25, col, sd); brush(g, P([[-.08, .3], [.02, .13], [.15, .24], [.14, .47], [-.02, .7], [-.24, .88]].map(([x, y]) => [x * s, y * s])), s * .34 * wt, col, { ws: t => 1.12 - t * .62 }); }
  }

  // ---- flowers and a bird, each in as few strokes as will do ----------------------------------------------------------
  // an open flower: petals pressed outward, a dab in the middle. Bigger ones get a second, shorter ring and stamens
  const daisy = (g, x, y, r, col, mid, sd = 1, n = 7) => g.put('daisy', { x, y, r, c: col, mid, s: sd, n, layer: g.layer + 2 });
  // a tulip: petals held upright round a cup. (x, y) is where the stem meets it
  const tulip = (g, x, y, r, col, sd = 1, lean = 0) => g.put('tulip', { x, y, r, c: col, t: -lean, layer: g.layer + 2 });
  // a small bird, standing or in the air. s is about half its length; dir 1 looks right
  function bird(g, x, y, s, col, wing, dir = 1, sd = 1, fly = false) {
    g.save(); g.translate(x, y); g.scale(dir, 1);
    if (fly) {
      g.rotate(-.18); brush(g, P([[-s * .95, s * .16], [-s * .3, s * .1], [s * .3, -s * .02], [s * .66, -s * .1]]), s * .44, col, { sd, wet: .72, a: .5, b: .05, ws: t => .42 + .62 * Math.sin(Math.PI * Math.min(1, t * .72 + .1)) });
      leaf(g, s * .16, 0, -2.05, s * 1.16, wing, sd + 2, .42, -.12); leaf(g, s * .22, -s * .02, -1.15, s * 1.02, wing, sd + 5, .42, .1); dot(g, s * .72, -s * .14, s * .22, col, sd + 7);
    } else {
      [[-.02, .1], [.2, .3]].forEach(([a, b], i) => brush(g, P([[a * s, s * .34], [b * s - s * .06, s * .82]]), s * .08, 'navy', { sd: sd + i, wet: .8, a: 0, b: .3 }));
      brush(g, P([[-s * 1.12, s * .22], [-s * .5, s * .16], [s * .08, s * .1], [s * .46, -s * .22]]), s * .6, col, { sd, wet: .74, a: .3, b: .02, ws: t => .3 + .74 * Math.sin(Math.PI * Math.min(1, t * .7 + .06)) });
      leaf(g, s * .24, -s * .02, 2.86, s * 1.02, wing, sd + 4, .38, -.08); dot(g, s * .52, -s * .4, s * .29, col, sd + 7);
    }
    const hx = fly ? s * .72 : s * .52, hy = fly ? -s * .14 : -s * .4; brush(g, P([[hx + s * .2, hy + s * .02], [hx + s * .5, hy + s * .07]]), s * .17, 'ochre', { sd: sd + 9, wet: .9, a: 0, b: .1, ws: t => 1 - t * .75 }); dot(g, hx + s * .07, hy - s * .05, s * .065, 'navy', 3); g.restore();
  }

  // ---- layers ----------------------------------------------------------------------------------------------------
  const still = paint => ({ paint });
  const sway = (ax, ay, box, paint, amp = 1) => ({ ax, ay, box, paint, amp });
  // a shoot: a stem with leaves and, if k is given, a piece of code for a flower
  const FOOT = { '{': [0, .98], '}': [0, .98], '<': [.02, .38], '>': [-.02, .38], '/': [-.28, .85], ';': [.02, .72], '(': [.1, .9], ')': [-.1, .9] };
  function shoot(o) {
    const { x, y, h, s = o.r || 0, sd } = o, r = rng(sd), lean = o.lean ?? (r() - .5) * .2, sw = o.sw || Math.max(2, h * .055), tip = [x + lean * h, y - h], st = P([[x, y + (o.root ?? 4)], [x + lean * h * .1, y - h * .5], tip]), LL = o.ll || h * .34, pad = Math.max(LL, s * 1.3) + 6;
    return Object.assign(sway(x, y, [Math.min(x, tip[0]) - pad, tip[1] - s * 2.1 - 6, Math.max(x, tip[0]) + pad, y + 6], g => {
      stem(g, st, sw, sd, 'green', o.head || o.k ? .8 : .2);
      (o.lv || []).forEach(([u, side, m = 1], j) => { const q = st[Math.round(u * (st.length - 1))]; leaf(g, q.x, q.y, -Math.PI / 2 + side * (.86 + r() * .25), LL * m, 'green', sd + j * 3 + 1, .42, side * .1); });
      if (o.head) o.head(g, tip[0], tip[1], lean);
      if (o.k) { const f = FOOT[o.k]; g.save(); g.translate(tip[0] - f[0] * s, tip[1] - f[1] * s); g.rotate(lean * .3); glyph(g, o.k, s, o.c, sd + 9, o.wt || 1); g.restore(); }
    }, clamp(56 / (h + 26), .35, 1)), s ? { stem: h, tipX: tip[0] } : {});
  }
  const D1 = (r, c, m, sd, n) => ({ r, head: (g, x, y) => daisy(g, x, y, r, c, m, sd, n) }), T1 = (r, c, sd) => ({ r, head: (g, x, y, l) => tulip(g, x, y + r * .12, r, c, sd, l) }), O1 = (r, c, sd) => ({ r, head: (g, x, y) => dot(g, x, y, r, c, sd) });
  const big = (k, x, y, s, c, sd, base, amp = .3) => sway(x, base, [x - s * .85, y - s * 1.25, x + s * .85, y + s * 1.25], g => { g.save(); g.translate(x, y); glyph(g, k, s, c, sd); g.restore(); }, amp);
  // a tuft of grass: a few quick upward strokes from one root
  const tuft = (x, y, h, n, sd, sp = .55) => sway(x, y, [x - h * .9 - 3, y - h * 1.12 - 3, x + h * .9 + 3, y + 4], g => { const r = rng(sd); for (let k = 0; k < n; k++) { const u = (k + .5) / n - .5 + (r() - .5) * .2, bh = h * (.55 + r() * .5), bx = x + u * h * sp, l = u * .9 + (r() - .5) * .25, p = thin(P([[bx, y + 3], [bx + l * bh * .25, y - bh * .5], [bx + l * bh, y - bh]]), 8); g.put('blade', { p: p.map(q => [q.x, q.y]), r: p.map((_, i) => (1.35 + h * .028) * (1 - i / 7 * .86)), d: r() * 3, t: r() }); } });
  const S1 = (r, c, sd) => ({ r: r * 2.2, head: (g, x, y, l) => { for (let k = 0; k < 6; k++) dot(g, x + l * k * r * .8 + (k % 2 ? 1 : -1) * r * .22, y + r * 1.5 - k * r * .82, r * (1 - k * .11), c, sd + k); } });
  const blade = (x, y, h, lean, w, sd) => sway(x, y, [x - h, y - h - 4, x + h, y + 4], g => brush(g, P([[x, y + 2], [x + lean * h * .3, y - h * .55], [x + lean * h, y - h]]), w, 'green', { sd, wet: .55, a: .05, b: .2, dry: .4, ws: t => 1 - t * .6 }), .9);
  // the big bracket group that stands at the foot of the page, cut off by its edge. m mirrors it
  function cluster(X, base, u, m, c1, c2, sd) {
    const x = v => X + m * v * u, y = v => base - v * u, kA = m > 0 ? '<' : '>', kB = m > 0 ? '}' : '{';
    return [big(kA, x(.62), y(1.42), u * .84, c1, sd, base), big(kB, x(1.76), y(1.2), u * 1.02, c2, sd + 5, base), sway(x(2.62), base, [x(2.62) - u * .5, y(1.4), x(2.62) + u * .5, base + 4], g => { g.save(); g.translate(x(2.62), y(.58)); glyph(g, ';', u * .6, 'ochre', sd + 9); g.restore(); }, .3),
      ...[0, 1, 2, 3, 4, 5].map(i => tuft(x(.12 + i * .52), base + 2, u * (.34 - (i % 3) * .07), 5, sd + 40 + i * 3)),
      shoot(Object.assign({ x: x(.3), y: base, h: u * .62, lean: -m * .1, lv: [[.42, -m, 1], [.6, m, .8]], ll: u * .36, sw: u * .085, sd: sd + 11 }, D1(u * .34, 'ochre', 'red', sd, 8))),
      shoot(Object.assign({ x: x(1.16), y: base, h: u * .42, lean: m * .06, lv: [[.4, -m, .8], [.5, m, .8]], ll: u * .32, sw: u * .075, sd: sd + 15 }, T1(u * .2, c1 === 'red' ? 'pink' : 'red', sd))),
      shoot(Object.assign({ x: x(2.16), y: base, h: u * .56, lean: m * .08, lv: [[.36, m, 1], [.52, -m, .9]], ll: u * .4, sw: u * .09, sd: sd + 19 }, D1(u * .3, c1, 'ochre', sd + 2, 9))),
      shoot({ x: x(3.0), y: base, h: u * .34, lean: m * .2, lv: [[.4, m, 1], [.55, -m, .9]], ll: u * .28, sw: u * .06, sd: sd + 23 })];
  }

  // ---- scenes ------------------------------------------------------------------------------------------------------
  const SCENES = {
    // the footer: a bracket group in each corner, the paper between them left alone
    garden(W, H) { const u = Math.min(H * .4, W * .135); return [...cluster(W * .004, H, u, 1, 'red', 'navy', 11), ...cluster(W * .996, H, u, -1, 'navy', 'red', 41)]; },
    // the strip above About: a garden from end to end, tall at both sides and low where the dog lies
    beds(W, H) {
      const gy = H - 8, f = W < 480 ? .8 : 1, e = Math.min(215, W * .36), r = rng(12), out = [], heads = [];
      const d = x => { const q = Math.min(x, W - x); return clamp(1.05 - q / e * .82, .2, 1); };
      out.push(still(g => brush(g, P([[3, gy + 2], [W * .3, gy], [W * .62, gy + 2], [W - 4, gy]]), 9, 'green', { sd: 5, wet: .4, a: 1.2, b: 2.2, dry: .8 })));
      const code = [['{', .15, 41, 25, 'navy'], ['<', .47, 26, 15, 'red'], [';', .72, 19, 13, 'ochre']], taken = [];
      [1, -1].forEach(m => code.forEach(([k, u, h, s, c], i) => { const x = m > 0 ? u * e : W - u * e, K = m > 0 ? k : { '{': '}', '<': '>', ';': ';' }[k], C = m > 0 ? c : { navy: 'red', red: 'navy', ochre: 'ochre' }[c]; taken.push(x); heads.push(shoot({ x, y: gy, root: 1, h: h * f, s: s * f, k: K, c: C, lean: m * (i % 2 ? .05 : -.04), lv: [[.34, -1, .9], [.48, 1, .85]], ll: 20 * f, sw: 3.8 * f, sd: 21 + i * 7 + (m > 0 ? 0 : 50) })); }));
      for (let x = 9; x < W - 6; x += 9 + r() * 4) out.push(tuft(x, gy + 1, (9 + d(x) * 25 * (.7 + r() * .5)) * f, 3 + Math.round(d(x) * 3), 200 + x | 0));
      const cols = ['red', 'navy', 'ochre', 'red', 'ochre', 'navy'], fl = []; let n = 0;
      for (let x = 14; x < W - 12; x += (15 + r() * 10) * f) {
        const q = d(x); if (r() > .28 + q * .8 || Math.abs(x - W / 2) < 46) continue; const by = taken.some(t => Math.abs(t - x) < 15 * f), h = (8 + q * (by ? 16 : 20 + r() * 34)) * f, c = cols[n % 6], z = (5 + q * 6.5) * f * (by ? .8 : 1), kind = (n * 5 + (r() * 3 | 0)) % 7, sd = 400 + n * 11; n++;
        fl.push(shoot(Object.assign({ x, y: gy, root: 1, h, lean: (r() - .5) * .18, lv: h > 17 ? [[.35, n % 2 ? 1 : -1, .9], [.52, n % 2 ? -1 : 1, .75]] : [[.45, n % 2 ? 1 : -1, .8]], ll: (8 + q * 8) * f, sw: (2.3 + q * .8) * f, sd }, kind < 3 ? D1(z * 1.25, c, c === 'ochre' ? 'red' : 'ochre', sd, 6) : kind < 5 ? T1(z * .95, c, sd) : kind < 6 ? S1(z * .42, c, sd) : O1(z * .55, c, sd))));
      }
      return [...out, ...fl, ...heads];
    },
    // the nearest grass and a few small flowers, on a canvas that sits over the dog, so he walks through it
    'beds-front'(W, H) {
      const r = rng(5), out = [], f = W < 480 ? .85 : 1; for (let x = 7; x < W - 5; x += 10 + r() * 5) out.push(tuft(x, H - 6, (8 + r() * 8) * f, 3, 700 + x | 0, .8));
      for (let k = 0, n = Math.round(W / 62); k < n; k++) { const x = (k + .25 + r() * .5) / n * W; if (Math.abs(x - W / 2) < 52) continue; out.push(shoot(Object.assign({ x, y: H - 6, root: 0, h: 9 + r() * 5, lean: (r() - .5) * .2, lv: [[.5, k % 2 ? 1 : -1]], ll: 7, sw: 2.1, sd: 830 + k * 5 }, k % 3 ? D1(5.2, ['red', 'ochre', 'navy'][k % 3], 'ochre', k + 2, 6) : O1(3.4, 'ochre', k)))); }
      return out;
    },
    'corner-l': (W, H) => branch(W, H, 1), 'corner-r': (W, H) => branch(W, H, -1),
    meadow: sign, banner: sign,
    sprig: (W, H) => sprig(W, H),
  };
  // the page corners: one vine coming in from the edge and curling, the right corner a mirror of the left
  function branch(W, H, dir) {
    const cx = W * .79, cy = H * .45, R0 = H * .17, sp = []; for (let i = 1; i <= 14; i++) { const u = i / 14, a = -Math.PI * .5 + u * Math.PI * 1.55, q = R0 * (1 - u * .5); sp.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
    const vine = P([[-10, H * .97], [W * .2, H * .72], [W * .45, H * .44], [W * .64, H * .305], ...sp]), acc = [0]; for (let i = 1; i < vine.length; i++) acc.push(acc[i - 1] + Math.hypot(vine[i].x - vine[i - 1].x, vine[i].y - vine[i - 1].y)); const at = u => acc.findIndex(v => v >= u * acc[acc.length - 1]);
    const X = x => dir > 0 ? x : W - x, M = p => p.map(q => pt(X(q.x), q.y)), s = H * .2, w = Math.max(4, H * .052), out = [];
    const part = (u, paint, amp) => { const q = vine[at(u)]; out.push(sway(X(q.x), q.y, [0, 0, W, H], g => paint(g, q), amp)); };
    part(.13, (g, q) => { stem(g, M(P([[q.x, q.y], [q.x - 2, q.y - H * .08], [q.x + W * .012, q.y - H * .17]])), w * .8, 3); g.save(); g.translate(X(q.x + W * .014), q.y - H * .17 - s * .9); glyph(g, dir > 0 ? '{' : '}', s, 'navy', 5); g.restore(); }, .7);
    [[.31, 'ochre', .72, 7], [.48, 'red', .64, 9]].forEach(([u, c, k, sd]) => part(u, (g, q) => { stem(g, M(P([[q.x, q.y], [q.x + W * .025, q.y + H * .07], [q.x + W * .03, q.y + H * .16]])), w * .62, sd); g.save(); g.translate(X(q.x + W * .03), q.y + H * .16 + s * k * .62); glyph(g, ';', s * k, c, sd + 1); g.restore(); }, -.8));
    out.push(sway(X(0), H, [0, 0, W, H], g => { brush(g, M(vine), w, 'green', { sd: 2, wet: .6, a: 0, b: .5, dry: .2, ws: t => 1 - t * .4 }); [[.2, -1, 1.1], [.24, 1, .95], [.36, -1, 1], [.42, 1, .8], [.52, -1, .9], [.6, 1, .7], [.66, -1, .75]].forEach(([u, side, k], j) => { const i = at(u), q = vine[i], n = vine[i + 1], a = Math.atan2(n.y - q.y, (n.x - q.x) * dir) + side * dir * .85; leaf(g, X(q.x), q.y, a, H * .2 * k, 'green', 20 + j * 3, .38, side * dir * .08); }); }, .25));
    return out;
  }

  // ---- the banner: pale blue paper, the name painted across it, flowers at the ends and butterflies over it --------------------
  const ground = ink => ({ fill: ink, flat: true });
  function sign(W, H, host) {
    const text = (host && host.dataset.text) || 'Nikit Hamal', left = host && host.dataset.text ? 0 : NAME_LEFT(W), roomy = W > 430, side = roomy ? 74 : 16, L = nameLayout(W - side, H, text, left + (left ? side * .3 : side * .5)), out = [ground('blue')];
    const F = (x, h, lean, lv, head, sd, ll = 24, sw = 5) => out.push(shoot(Object.assign({ x, y: H, h, lean, lv, ll, sw, sd }, head)));
    if (roomy) {
      F(W - 38, H * .52, .04, [[.36, -1, 1], [.5, 1, .8]], D1(31, 'red', 'ochre', 5, 8), 83, 27, 6); F(W - 13, H * .2, .05, [[.5, -1, .8]], D1(10, 'ochre', 'red', 3, 6), 95, 13, 3.2); if (left) F(W - 84, H * .13, -.08, [[.45, -1, .8]], T1(10, 'red', 7), 99, 12, 3);
      for (let x = left + 26, k = 0; x < W - 96; x += 41 + (k * 17) % 23, k++) out.push(tuft(x, H + 1, 9 + (k * 5) % 7, 4, 300 + k * 9, .8)); F(W - 74, H * .13, -.1, [[.6, 1], [.5, -1]], {}, 91, 17, 4);
      if (left) F(left + 8, H * .25, -.05, [[.45, 1, .9]], D1(12, 'ochre', 'red', 4, 6), 71, 18, 4);
      else { F(38, H * .46, -.05, [[.45, 1, 1], [.6, -1, .8]], T1(26, 'red', 7), 71, 27, 6); F(84, H * .26, .06, [[.5, 1, .8]], O1(9, 'ochre', 4), 77, 20); out.push(sway(W * .8, H * .3, [W * .8 - 40, 0, W * .8 + 40, H * .6], g => bird(g, W * .8, H * .32, 17, 'navy', 'red', 1, 9, true), .9)); out[out.length - 1].turn = .8; }
    } else { F(W - 15, H * .22, .02, [[.5, -1]], D1(12, 'red', 'ochre', 5), 87, 13, 3.4); F(left + 30, H * .13, .1, [[.6, 1], [.5, -1]], {}, 71, 13, 3.2); }
    out.push(still(g => paintName(g, L)));
    // the dot of every i is a small flower that turns on its middle like a pinwheel
    const pins = L.dots.map((d, i) => { const q = d.r * 1.5, y = d.y - d.r * .2; return Object.assign(sway(d.x, y, [d.x - q * 1.4, y - q * 1.4, d.x + q * 1.4, y + q * 1.4], g => daisy(g, d.x, y, q, i % 2 ? 'ochre' : 'red', i % 2 ? 'red' : 'ochre', 3 + i * 2, 6)), { turn: 2.6 }); });
    out.push(...pins);
    // where a butterfly may sit: the tops of the letters, the flowers, and the flowers on the i's
    const tops = L.strokes.map(q => q.pts.reduce((a, b) => b.y < a.y ? b : a)).filter(p => p.y < L.y - L.s * .55 && !L.dots.some(d => Math.abs(d.x - p.x) < L.s * .12)).map(p => ({ x: p.x, y: p.y - L.s * .11 }));
    out.perch = [...tops, ...pins.map(it => ({ it, x: it.ax, y: it.ay })), ...out.filter(it => it.stem).map(it => ({ it, x: it.tipX, y: it.ay - it.stem }))]; out.air = [left + 12, W - 14];
    return out;
  }
  // each letter is a few strokes: x to the right, y up from the baseline, in units of the capital height
  const LETTERS = {
    N: { w: .86, s: [[[.08, 0], [.09, .5], [.08, 1]], [[.08, 1], [.36, .5], [.66, .01]], [[.66, .01], [.67, .5], [.69, 1.03]]] },
    H: { w: .9, s: [[[.09, 1], [.09, .5], [.08, 0]], [[.69, 1.02], [.67, .5], [.69, 0]], [[.08, .49], [.38, .52], [.7, .51]]] },
    W: { w: 1, s: [[[.04, 1], [.14, .5], [.25, .02]], [[.25, .02], [.36, .4], [.46, .8]], [[.46, .8], [.57, .4], [.68, .02]], [[.68, .02], [.79, .5], [.9, 1.02]]] },
    i: { w: .36, s: [[[.1, .62], [.09, .3], [.11, .09], [.23, .02]]], dot: [.1, .92] },
    k: { w: .59, s: [[[.1, 1.02], [.09, .5], [.08, 0]], [[.46, .63], [.28, .42], [.11, .3]], [[.2, .36], [.33, .17], [.52, 0]]] },
    t: { w: .49, s: [[[.22, .9], [.2, .4], [.22, .1], [.31, .02], [.43, .06]], [[.02, .61], [.22, .63], [.42, .66]]] },
    a: { w: .66, s: [[[.48, .52], [.32, .62], [.14, .53], [.08, .3], [.16, .08], [.3, .05], [.43, .18], [.48, .36]], [[.5, .63], [.48, .3], [.5, .09], [.61, .02]]] },
    m: { w: 1, s: [[[.09, .63], [.1, .3], [.09, 0]], [[.1, .36], [.21, .55], [.34, .61], [.45, .5], [.46, .25], [.45, 0]], [[.46, .36], [.57, .55], [.7, .61], [.81, .5], [.81, .2], [.83, .05], [.92, .02]]] },
    l: { w: .31, s: [[[.11, 1.02], [.1, .5], [.11, .1], [.23, .02]]] },
    r: { w: .46, s: [[[.1, .63], [.11, .3], [.1, 0]], [[.11, .34], [.19, .53], [.3, .61], [.42, .57]]] },
    n: { w: .64, s: [[[.09, .63], [.1, .3], [.09, 0]], [[.1, .36], [.21, .55], [.35, .61], [.46, .5], [.46, .2], [.48, .05], [.58, .02]]] },
    g: { w: .64, s: [[[.48, .52], [.32, .62], [.14, .53], [.08, .32], [.16, .12], [.3, .1], [.43, .2], [.48, .38]], [[.5, .63], [.5, .25], [.48, -.08], [.33, -.23], [.1, -.18]]] },
    ' ': { w: .36, s: [] },
  };
  const NAME_LEFT = W => W > 430 ? 74 : 62;
  function nameLayout(W, H, text, left) {
    const total = [...text].reduce((a, c) => a + LETTERS[c].w, 0) - .08, free = W - left, s = Math.min(H * .47, (free - 20) / total), y = H * .5 + s * (text.includes('g') ? .4 : .5), strokes = [], dots = [], r = rng(9); let x = left + (free - total * s) / 2;
    [...text].forEach((c, i) => { const L = LETTERS[c], hop = (r() - .5) * s * .05; L.s.forEach((cp, j) => strokes.push({ pts: P(cp.map(q => [x + q[0] * s, y + hop - q[1] * s])), sd: 90 + i * 13 + j * 3 })); if (L.dot) dots.push({ x: x + L.dot[0] * s, y: y + hop - L.dot[1] * s, r: s * .125 }); x += L.w * s; });
    return { s, y, strokes, dots };
  }
  const paintName = (g, L, col = 'navy') => L.strokes.forEach(q => brush(g, q.pts, L.s * .172, col, { bar: 1.3, q: 3.2 }));

  // ---- the garden as springs ----------------------------------------------------------------------------------------
  // Each plant is a damped oscillator: tall ones slow and loose, short grass quick and stiff. b is how far it leans, v
  // how fast. Nothing sets b directly. The dog, his ball, the pointer and the breeze each move the point a plant wants
  // to lean to, always smoothly in space and time, and the spring does the rest: it follows while he is against it, and
  // rings a few times once he has gone by.
  const bell = u => Math.exp(-u * u), ease = (from, to, ms, tau) => from + (to - from) * (1 - Math.exp(-ms / tau));
  let _dogWGen = 0; addEventListener('resize', () => { _dogWGen++; }, { passive: true });
  function dogNow(m, ms) {
    if (!m.dog) m.dog = m.host.parentElement && m.host.parentElement.querySelector('pixel-dog'); const e = m.dog; if (!e || !e.d || !e.W) return null;
    if (e._wGen !== _dogWGen || !e._wPx) { e._wPx = e.offsetWidth; e._wGen = _dogWGen; }
    const k = e._wPx / e.W, x = e.d.x * k, z = (e.d.z || 0) * k, q = m.dogWas || (m.dogWas = { x, z, vx: 0, near: 1, roll: 0, ball: 0, bx: 0 }), s = Math.max(4, ms) / 1000, b = e.ball && e.ball.on && !e.ball.held && (76 - e.ball.y) * k < 26 ? e.ball : null;
    const land = q.z > 3 && z <= 1; q.vx = ease(q.vx, clamp((x - q.x) / s, -260, 260), ms, 110); q.near = ease(q.near, clamp(1 - z / 26, 0, 1), ms, 60); q.roll = ease(q.roll, /roll|spin|shake|dig|scratch/.test(e.d.st || '') ? 1 : 0, ms, 160); q.ball = ease(q.ball, b ? clamp((b.vx || 0) * k, -200, 200) : 0, ms, 70); if (b) q.bx = b.x * k; q.x = x; q.z = z;
    return { x, vx: q.vx, near: q.near, roll: q.roll, land, ball: q.ball, bx: q.bx, half: 30 * k };
  }
  function physics(m, t, ms, mx, my, ptrFresh) {
    ms = Math.min(ms, 34);
    const its = m.springs || (m.springs = m.items.filter(i => i.ax != null).map(i => { const h = Math.max(8, i.ay - i.box[1]); return Object.assign(i, { h, w: TAU * (1 + 30 / (h + 10)), z: .13 + .9 / (h + 8), give: clamp(.62 + h / 130, .68, 1.1) }); })), dog = dogNow(m, ms), px = mx, py = my, was = m.pWas || (m.pWas = { x: px, v: 0 }), on = ptrFresh && py > -20 && py < m.H + 12;
    was.v = ease(was.v, on ? clamp((px - was.x) / Math.max(4, ms) * 1000, -900, 900) : 0, ms, 70); was.x = px;
    const n = Math.max(1, Math.ceil(ms / 6)), dt = ms / 1000 / n;
    for (const i of its) {
      let to = (Math.sin(t * .0009 - i.ax * .011) + .55 * Math.sin(t * .0021 - i.ax * .023)) * (m.flies ? .066 : .042), grip = 0;
      if (dog) {
        const dx = i.ax - dog.x, c = bell(dx / (dog.half * 1.25)) * dog.near; to += Math.tanh(dog.vx / 95) * .62 * i.give * c; grip = c * Math.min(1, Math.abs(dog.vx) / 40);
        if (dog.roll > .02) to += dog.roll * .16 * i.give * bell(dx / (dog.half * 1.4)) * Math.sin(t * .013 + i.ax * .09);
        if (dog.land) i.v += Math.tanh(dx / 14) * .3 * i.w * i.give * Math.exp(-Math.abs(dx) / 70);
        if (Math.abs(dog.ball) > 2) to += Math.tanh(dog.ball / 90) * .3 * i.give * bell((i.ax - dog.bx) / 13);
      }
      if (Math.abs(was.v) > 4) to += Math.tanh(was.v / 520) * .42 * i.give * bell((i.ax - px) / 30);
      const w2 = i.w * i.w, damp = 2 * (i.z + .55 * grip) * i.w; for (let s = 0; s < n; s++) { const d = i.b - to; i.v += (-w2 * d * (1 + 1.4 * d * d) - damp * i.v) * dt; i.b += i.v * dt; if (i.stem) { i.qv += (-3.2 * w2 * (i.q - i.b) - .5 * i.w * i.qv) * dt; i.q += i.qv * dt; } }
    }
  }
  // the head hangs on a looser spring of its own (q), so it trails behind the stem and nods after it stops
  const nod = it => it.stem ? clamp((it.q - it.b) * 1.1, -.45, .45) : 0;
  const turned = (g, it) => { const a = it.at; g.save(); g.translate(it.ax, it.ay); g.rotate(it.b * it.turn); g.drawImage(it.sprite, a[0] - it.ax, a[1] - it.ay, a[2] - a[0], a[3] - a[1]); g.restore(); };
  // draw a plant bent along its stem: rooted at the foot, its length unchanged, the flower or bracket kept whole on top
  function bent(g, it) {
    const a = it.at, w = a[2] - a[0], top = a[1], foot = it.ay, len = foot - top, k = it.sprite.width / w, flex = it.stem ? Math.min(it.stem, len) : len, n = flex > 26 ? 6 : 4; let ox = 0, y = foot;
    if (Math.abs(it.b) < .004 && Math.abs(nod(it)) < .004) { g.drawImage(it.sprite, a[0], a[1], w, a[3] - a[1]); return; }
    if (a[3] > foot) g.drawImage(it.sprite, 0, len * k, it.sprite.width, it.sprite.height - len * k, a[0], foot, w, a[3] - foot);
    const part = (y0, y1, th) => { const L = y0 - y1, S = Math.sin(th), C = Math.cos(th), o = y0 < foot ? .8 : 0; g.save(); g.transform(it.stem && y1 === top ? C : 1, it.stem && y1 === top ? S : 0, -S, C, it.stem && y1 === top ? ox + it.tipX * (1 - C) + S * y0 : ox + S * y0, it.stem && y1 === top ? y - C * y0 - S * it.tipX : y - C * y0); g.drawImage(it.sprite, 0, (y1 - top) * k, it.sprite.width, (L + o) * k, a[0], y1, w, L + o); g.restore(); ox += S * L; y -= C * L; };
    for (let s = 0; s < n; s++) part(foot - flex * s / n, foot - flex * (s + 1) / n, it.b * 1.25 * Math.pow((s + .6) / n, .8));
    if (flex < len) part(foot - flex, top, it.b * 1.25 + nod(it));
  }

  // ---- butterflies ---------------------------------------------------------------------------------------------------
  // They wander from point to point, then settle on a letter or a flower and open and close their wings. A quick pointer
  // or a click sends them off; a pointer that keeps still draws the nearest ones in to circle it.
  const spot = p => p.it && p.it.stem ? { x: p.x + Math.sin(p.it.b) * p.it.stem * .75, y: p.y + (1 - Math.cos(p.it.b)) * p.it.stem * .5 } : p;
  function swarm(m, perch, air) {
    const u = m.W > 430 ? 13 : 9.5, k = m.dpr, make = (w, h, ox, oy, paint) => { const c = D.createElement('canvas'), q = pen(); q.wing = 1; paint(q); c.width = Math.round(w * k); c.height = Math.round(h * k); stamp(q.list, [-ox, -oy, w - ox, h - oy], k, m.theme, () => m.gen === gen).then(im => { if (im) { c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); } }); return c; }, gen = m.gen;
    const body = make(u, u * 2, u / 2, u, g => {
      brush(g, P([[0, -u * .38], [0, 0], [0, u * .5]]), u * .22, 'navy', { sd: 4, wet: 1, a: .1, b: .1, dry: 0, over: true });
      [-1, 1].forEach(s => brush(g, P([[0, -u * .36], [s * u * .1, -u * .66], [s * u * .34, -u * .82]]), Math.max(1, u * .09), 'navy'));
    });
    m.perch = perch; m.air = air;
    return [['red', 'ochre'], ['ochre', 'red'], ['green', 'ochre']].slice(0, m.W > 430 ? 3 : 2).map(([a, b], i) => {
      const on = perch[Math.floor((i + .5) / 3 * perch.length)], p = spot(on);
      const wing = make(u * 1.4, u * 2.4, 1, u * 1.2, g => { leaf(g, 0, u * .08, .72, u * .86, b, 31 + i, .74, .04, .95); leaf(g, 0, -u * .04, -.68, u * 1.2, a, 41 + i, .74, -.05, .95);  });
      return { u, wing, body, x: p.x, y: p.y, vx: 0, vy: 0, on, last: on, goal: null, hops: 0, tilt: 0, rest: (i - 1) * .3, ph: i * 2.1, flap: i, until: performance.now() + 1600 + i * 2300, hurry: 0 };
    });
  }
  const roam = m => ({ x: lerp(m.air[0], m.air[1], Math.random()), y: lerp(14, m.H - 26, Math.random()) });
  function takeOff(m, f, t, fromX, fromY) {
    const scared = fromX != null; if (f.on && f.on.it) f.on.it.v += (Math.random() < .5 ? -1 : 1) * .1 * (f.on.it.w || 8);
    f.on = f.seat = null; f.hops = 1 + Math.floor(Math.random() * 3); f.goal = roam(m);
    if (scared) { f.hurry = t + 800; const a = Math.atan2(f.y - fromY, f.x - fromX); f.vx = Math.cos(a) * 130; f.vy = Math.sin(a) * 130; f.goal = { x: clamp(f.x + Math.cos(a) * 120, m.air[0], m.air[1]), y: clamp(f.y + Math.sin(a) * 60 - 14, 14, m.H - 26) }; }
  }
  function flutter(m, t, dt, px, py, since) {
    const { g } = m, s = dt / 1000, inside = ptr.on && px > 0 && px < m.W && py > 0 && py < m.H;
    m.flies.forEach((f, i) => {
      let open = 1;
      if (!reduce) {
        const gap = Math.hypot(f.x - px, f.y - py); if (inside && since < 120 && gap < 30 && t > f.hurry) takeOff(m, f, t, px, py);
        if (f.on) {
          const p = spot(f.on); f.x = ease(f.x, p.x, dt, 70); f.y = ease(f.y, p.y, dt, 70); f.tilt = ease(f.tilt, f.rest, dt, 220); open = .3 + .7 * (.5 + .5 * Math.sin(t * .0024 + f.ph)); if (t > f.until) takeOff(m, f, t);
        } else {
          const curious = inside && since > 500 && since < 9000 && gap < 170, a = t * .0016 + i * 2.1, to = curious ? { x: px + Math.cos(a) * 30, y: clamp(py + Math.sin(a) * 22, 10, m.H - 12) } : f.seat ? spot(f.seat) : f.goal;
          const dx = to.x - f.x, dy = to.y - f.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(t < f.hurry ? 165 : 64, d * 2.4 + 9), far = Math.min(1, d / 34), w = Math.sin(t * .0052 + f.ph) * 30 * far;
          f.vx = ease(f.vx, dx / d * sp - dy / d * w, dt, 150); f.vy = ease(f.vy, dy / d * sp + dx / d * w + Math.cos(t * .0105 + f.ph) * 20 * far, dt, 150);
          f.x = clamp(f.x + f.vx * s, m.air[0] - 8, m.air[1] + 6); f.y = clamp(f.y + f.vy * s, 8, m.H - 8); f.tilt = ease(f.tilt, clamp(f.vx / 70, -.85, .85), dt, 170); f.flap += dt * .021; open = .22 + .78 * Math.abs(Math.cos(f.flap));
          if (!curious && f.seat && d < 2.5) { f.on = f.last = f.seat; f.seat = null; f.rest = (Math.random() - .5) * .8; f.until = t + 3500 + Math.random() * 5000; f.ph = Math.PI / 2 - t * .0024; if (f.on.it) f.on.it.v += (f.vx < 0 ? -1 : 1) * .12 * (f.on.it.w || 8); }
          else if (!curious && !f.seat && d < 15) {
            if (f.hops-- > 0) f.goal = roam(m);
            else { const free = m.perch.filter(p => p !== f.last && !m.flies.some(o => o !== f && (o.on || o.seat) && Math.hypot((o.on || o.seat).x - p.x, (o.on || o.seat).y - p.y) < 30)); f.seat = free[Math.floor(Math.random() * free.length)] || null; if (!f.seat) f.goal = roam(m); }
          }
        }
      }
      const u = f.u; g.save(); g.translate(f.x, f.y); g.rotate(f.tilt);
      [-1, 1].forEach(q => { g.save(); g.scale(q * open, 1); g.drawImage(f.wing, -1, -u * 1.2, u * 1.4, u * 2.4); g.restore(); });
      g.drawImage(f.body, -u / 2, -u, u, u * 2); g.restore();
    });
  }

  // a flower on its stem: kind 0 open, 1 tulip, 2 a berry, 3 a bracket in bloom
  function flower(x, y, h, z, kind, col, sd, lean = 0) {
    const mid = col === 'ochre' ? 'red' : 'ochre', code = ['{', '<', ';', '}', '>'][sd % 5];
    const head = kind === 0 ? D1(z, col, mid, sd, 7) : kind === 1 ? T1(z * .8, col, sd) : kind === 2 ? O1(z * .42, col, sd) : { k: code, c: col, r: z * .95 };
    return shoot(Object.assign({ x, y, h, lean, lv: h > z * 1.6 ? [[.34, sd % 2 ? 1 : -1, .9], [.55, sd % 2 ? -1 : 1, .7]] : [], ll: z * 1.05, sw: Math.max(1.6, z * .17), sd }, head));
  }
  // the little planting that closes an essay
  function sprig(W, H) {
    const gy = H - 6, out = [still(g => brush(g, P([[W * .06, gy], [W * .5, gy + 1], [W * .94, gy - 1]]), H * .075, 'green', { ws: t => Math.pow(Math.sin(Math.PI * t), .5) }))];
    for (let k = 0; k < 13; k++) { const x = W * (.14 + k * .06); out.push(tuft(x, gy + 1, H * (.13 + .12 * Math.sin(k / 12 * Math.PI)), 3, 500 + k * 9)); }
    [[.27, .36, .15, 1, 'ochre', 5, -.14], [.38, .52, .2, 3, 'navy', 10, -.08], [.5, .64, .24, 0, 'red', 13, 0], [.62, .5, .2, 3, 'navy', 18, .08], [.73, .34, .15, 1, 'ochre', 21, .14]]
      .forEach(([u, h, z, k, col, sd, l]) => out.push(flower(W * u, gy, H * h, H * z, k, col, sd, l)));
    return out;
  }
  // ---- the press ---------------------------------------------------------------------------------------------------
  // Lighting a picture is slow, so two or three workers do it. Without workers the page does it itself, a slice at a time.
  const Press = window.InkPress, HERE = (D.currentScript || {}).src || '';
  const house = (() => {
    const crew = [], idle = [], waiting = new Map(), jobs = []; let id = 1, up = false, broken = typeof Worker === 'undefined' || !/^https?:/.test(HERE);
    const next = () => { while (idle.length && jobs.length) { let b = 0; for (let i = 1; i < jobs.length; i++) if (jobs[i].rank < jobs[b].rank) b = i; const j = jobs.splice(b, 1)[0]; if (!j.wanted()) { j.done(null); continue; } const w = idle.shift(); waiting.set(j.id, j); w.postMessage(Object.assign({ id: j.id }, j.work)); } };
    const fail = () => { broken = true; crew.forEach(w => w.terminate()); const all = [...waiting.values(), ...jobs.splice(0)]; waiting.clear(); all.forEach(j => alone(j)); };
    function open() {
      up = true;
      try { for (let i = 0, n = Math.min(3, Math.max(2, (navigator.hardwareConcurrency || 4) - 1)); i < n; i++) { const w = new Worker(HERE.replace(/code-art\.js/, 'print/worker.js')); w.onerror = fail; w.onmessage = ({ data }) => { const j = waiting.get(data.id); waiting.delete(data.id); idle.push(w); if (j) data.error ? j.done(null) : j.done(data); next(); }; crew.push(w); idle.push(w); } } catch (e) { fail(); }
    }
    const slow = []; let busy = false;
    function alone(j) { slow.push(j); if (!busy) { busy = true; later(step); } }
    function step() {
      const t = performance.now();
      do { const j = slow[0]; if (!j) { busy = false; return; } if (!j.wanted()) { slow.shift(); j.done(null); continue; }
        if (!j.gen) { const w = j.work; j.scene = w.sprite ? Press.sprite(w.sprite) : Press.thing(w.scene); j.gen = Press.prepare(w.expose ? { dataset: {}, ownerDocument: D } : null, Object.assign({}, w, { scene: j.scene })); }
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
  // print one list of strokes; b is its box in page pixels
  function stamp(list, b, k, dark, wanted, rank) {
    const w = b[2] - b[0], h = b[3] - b[1]; if (!list.length || w < 1 || h < 1) return Promise.resolve(null);
    return house.run({ sprite: { list, x0: b[0], y0: b[1], w, h, u: Math.max(9, Math.min(w, h) / 5) }, dark, width: Math.round(w * k), height: Math.round(h * k), dot: cellFor(k) }, rank, wanted).then(r => r && canvasOf(r));
  }

  // ---- things: one object to an essay, a project or a link (js/print/things.js) ---------------------------------------
  const nameOf = h => h.dataset.codeArt + ':' + (h.dataset.seed || '') + ':' + (h.dataset.mood || '');
  const made = new Map(), keep = (key, make) => { let v = made.get(key); if (!v) { if (made.size > 60) made.delete(made.keys().next().value); made.set(key, v = make()); } return v; };
  const picture = (name, W, H, k, dark, rank, wanted) => keep([name, W, H, k, dark].join(), () => house.run({ scene: name, dark, width: Math.round(W * k), height: Math.round(H * k), dot: cellFor(k) }, rank, wanted).then(r => r && canvasOf(r)));
  const tint = (name, dark) => { const t = Press.thing(name).tint; return t ? TONES[t][dark ? 1 : 0] : ''; };
  // a picture for the link cards: the canvas comes back at once and is filled when the print is ready
  function paint(kind, seed, W, H) {
    darkNow = R.getAttribute('data-theme') === 'dark'; const k = ratio(), name = kind + ':' + seed + ':', dark = darkNow, c = D.createElement('canvas');
    c.width = Math.round(W * k); c.height = Math.round(H * k); c.style.width = W + 'px'; c.style.height = H + 'px'; c.style.background = tint(name, dark);
    picture(name, W, H, k, dark, 0).then(im => { if (im) { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, c.width, c.height); } });
    return c;
  }
  // A picture on the page. Small ones hold still and move under the pointer; big ones move while they are on screen.
  function mountThing(host) {
    const cv = D.createElement('canvas'), name = nameOf(host), small = /^(cover|model|empty)$/.test(host.dataset.codeArt) && !/read-cover/.test(host.className || ''); cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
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

  // ---- one canvas ----------------------------------------------------------------------------------------------------
  const mounts = [], RANK = { meadow: 0, banner: 0, beds: 1, 'beds-front': 1, 'corner-l': 2, 'corner-r': 2, garden: 6, sprig: 6 };
  function mount(host) {
    const kind = host.dataset.codeArt; if (host.firstElementChild) return; if (/^(cover|project|model|pop|empty)$/.test(kind)) return mountThing(host); if (!SCENES[kind]) return;
    const cv = D.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    const m = { host, cv, phys: /^(beds|meadow|banner)/.test(kind), W: 0, H: 0, dpr: 1, g: null, items: [], visible: false, ready: false, gen: 0, last: 0, theme: null };
    let near = kind !== 'garden' && kind !== 'sprig';
    const build = () => {
      if (!near) return;
      darkNow = R.getAttribute('data-theme') === 'dark';
      const W = Math.round(host.clientWidth), H = Math.round(host.clientHeight || 120), dpr = Math.min(2, devicePixelRatio || 1), th = darkNow; if (!W || !H) return;
      if (W === m.W && H === m.H && dpr === m.dpr && th === m.theme) return;
      // the old picture stays until the new one is ready
      const gen = ++m.gen; Object.assign(m, { W, H, dpr, theme: th, ready: false });
      const sc = SCENES[kind](W, H, host), items = sc.map((it, i) => Object.assign(it, { b: 0, v: 0, q: 0, qv: 0, ph: i * 1.7 + kind.length, sp: .0008 + (i % 5) * .0001 }));
      Promise.all(items.map(it => bake(it, m, gen, RANK[kind]))).then(() => {
        if (gen !== m.gen) return;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; m.g = cv.getContext('2d');
        m.items = items; m.springs = null; m.flies = sc.perch ? swarm(m, sc.perch, sc.air) : null; m.ready = true; draw(m, performance.now(), true);
      });
    };
    const obs = [new ResizeObserver(build), new MutationObserver(build), new IntersectionObserver(es => { m.visible = es[es.length - 1].isIntersecting; if (m.visible && !near) { near = true; build(); } }, { rootMargin: '240px' })];
    obs[0].observe(host); obs[1].observe(R, { attributes: true, attributeFilter: ['data-theme'] }); obs[2].observe(host); m.stop = () => { m.gen++; obs.forEach(o => o.disconnect()); };
    host.addEventListener('pointerdown', e => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, reach = Math.max(50, m.H * .5);
      for (const it of m.items) { if (it.ax == null) continue; const d = Math.hypot(x - it.ax, (y - (it.box[1] + it.box[3]) / 2) * .6); if (d < reach) it.v += (x < it.ax ? 1 : -1) * (m.phys ? .3 * (it.w || 10) : .06) * (1 - d / reach); }
      if (m.flies && !reduce) m.flies.forEach(f => { if (Math.hypot(f.x - x, f.y - y) < 110) takeOff(m, f, performance.now(), x, y); });
    });
    mounts.push(m);
  }
  // print one layer into a canvas just big enough for it
  function bake(it, m, gen, rank) {
    if (it.fill) return null;
    const b = it.box ? [Math.floor(Math.max(-40, it.box[0])), Math.floor(Math.max(-40, it.box[1])), Math.ceil(Math.min(m.W + 40, it.box[2])), Math.ceil(Math.min(m.H + 6, it.box[3]))] : [0, 0, m.W, m.H], g = pen();
    if (b[2] <= b[0] || b[3] <= b[1]) return null;
    it.paint(g); return stamp(g.list, b, m.dpr, m.theme, () => gen === m.gen, rank).then(c => { it.sprite = c; it.at = b; });
  }
  function draw(m, t, force) {
    if (!m.g || !m.ready || (!m.visible && !force)) return;
    const { g, W, H, dpr } = m, dt = clamp(m.last ? t - m.last : 16, 0, 64); m.last = t;
    const now = performance.now(), since = now - ptr.t;
    let mx = -9999, my = -9999;
    if (ptr.on && since < (m.flies ? 9100 : 1500)) { const r = m.cv.getBoundingClientRect(); mx = ptr.x - r.left; my = ptr.y - r.top; }
    const hot = ptr.on && since < 1500 && my > -30 && my < H + 30 && mx > -30 && mx < W + 30, tt = reduce ? 0 : t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    if (m.phys) {
      if (!reduce) physics(m, t, dt, mx, my, ptr.on && since < 90);
      for (const it of m.items) { if (it.fill) { g.fillStyle = TONES[it.fill][m.theme ? 1 : 0]; g.fillRect(0, 0, W, H); continue; } if (!it.sprite) continue; if (it.ax == null || reduce) g.drawImage(it.sprite, it.at[0], it.at[1], it.at[2] - it.at[0], it.at[3] - it.at[1]); else if (it.turn) turned(g, it); else bent(g, it); }
      if (m.flies) flutter(m, t, dt, mx, my, since);
      return;
    }
    for (const it of m.items) {
      if (!it.sprite) continue;
      const a = it.at, w = a[2] - a[0], h = a[3] - a[1];
      if (it.ax == null) { g.drawImage(it.sprite, a[0], a[1], w, h); continue; }
      // a spring per plant: leans away from the pointer, swings back when it leaves, wobbles after a click
      if (!reduce) {
        let want = 0; if (hot) { const d = mx - it.ax, reach = Math.max(46, H * .4); if (Math.abs(d) < reach) want = -Math.sign(d || 1) * .24 * (1 - Math.abs(d) / reach); }
        it.v += (want - it.b) * .0009 * dt; it.v *= Math.pow(.93, dt / 16); it.b += it.v * dt / 16;
      }
      // a shear from the foot, so the roots stay put and the top travels most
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
    const tick = t => { requestAnimationFrame(tick); if (D.hidden) return; const slow = t - last >= 33; if (slow) last = t; for (const m of mounts) if (m.thing) { if (slow) m.play(t); } else if (slow || m.phys) draw(m, t); };
    requestAnimationFrame(tick);
  }
  window.CodeArt = { mount: mountAll, paint };
  const boot = () => mountAll();
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
