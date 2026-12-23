/* code-art.js — code, flowers and a name painted with one wide, dry brush. No images: every stroke is worked out pixel by pixel.
 *
 * Any element with data-code-art="garden|beds|beds-front|corner-l|corner-r|meadow|banner|cover|sprig" gets a canvas with that
 * scene. Four paints (ultramarine, vermilion, ochre, green) on cream paper, and a lot of paper left empty. Strokes
 * multiply where they cross, as thin paint does. Plants sway from the foot, lean away from a nearby pointer and
 * bounce when clicked. The garden above About is a small physics
 * scene: every plant there is a damped spring that the dog, his ball and the pointer push around. Follows the light/dark theme, animates only while on screen, and holds one still frame under
 * reduced motion. Canvases added later: CodeArt.mount(root). */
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

  // ---- the paints: thin, normal and thick, as [r, g, b] ------------------------------------------------------
  const PAINT_DARK = { navy: [[150, 156, 255], [104, 110, 246], [58, 60, 186]], red: [[255, 132, 104], [246, 74, 44], [176, 34, 14]], ochre: [[248, 208, 128], [226, 168, 54], [164, 108, 18]], green: [[112, 204, 172], [44, 156, 124], [16, 100, 80]] };
  const PAINT_LIGHT = { navy: [[76, 72, 168], [26, 22, 138], [6, 3, 58]], red: [[240, 88, 56], [226, 32, 6], [158, 14, 0]], ochre: [[218, 164, 78], [186, 128, 16], [132, 84, 4]], green: [[52, 140, 118], [6, 98, 80], [2, 54, 46]] };
  const PAINT = () => darkNow ? PAINT_DARK : PAINT_LIGHT;

  // ---- noise ---------------------------------------------------------------------------------------------------
  const N = 256, NT = (() => { const r = rng(77), a = new Float32Array(N * N); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
  const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = (yi & 255) * N, b = (yi + 1 & 255) * N, c = xi & 255, d = xi + 1 & 255; return (NT[a + c] * (1 - fx) + NT[a + d] * fx) * (1 - fy) + (NT[b + c] * (1 - fx) + NT[b + d] * fx) * fy; };

  // ---- the brush -----------------------------------------------------------------------------------------------
  // A wide flat brush, short of paint. For every pixel near the path we find how far along the stroke it is (u) and
  // how far across (v), then: a few heavy ridges run along it, thin lines of bare paper run beside them, the weave of
  // the paper shows as fine lines across it, and the bristles let go one by one at the ends.
  //   ws(t) pressure along the stroke; wet 0..1 (more paint, fewer gaps); a, b: how ragged the start and end are
  // Reusable scratch buffers & canvas for brush() — eliminates hundreds of DOM/TypedArray allocations per scene
  let _sCap = 0, _sBest = null, _sU = null, _sV = null, _sCv = null, _sG = null;
  const _turn = (a, b, c) => a && c ? Math.abs(Math.sin(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x))) : 0;
  function brush(g, pts, w, col, o = {}) {
    const T = g.getTransform(), k = Math.sqrt(T.a * T.a + T.b * T.b), n = pts.length;
    const q = new Array(n);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
      const p = pts[i], qx = T.a * p.x + T.c * p.y + T.e, qy = T.b * p.x + T.d * p.y + T.f;
      q[i] = { x: qx, y: qy };
      if (qx < x0) x0 = qx; if (qy < y0) y0 = qy; if (qx > x1) x1 = qx; if (qy > y1) y1 = qy;
    }
    const W = w * k, sd = (o.sd || 1) * 7.31, C = PAINT()[col], wet = o.wet ?? .5, ws = o.ws;
    const len = new Float64Array(n);
    for (let i = 1; i < n; i++) { const dx = q[i].x - q[i - 1].x, dy = q[i].y - q[i - 1].y; len[i] = len[i - 1] + Math.sqrt(dx * dx + dy * dy); }
    const L = len[n - 1] || 1, invL = 1 / L;
    const ra = (o.a ?? .1) * W, rb = (o.b ?? .22) * W, pad = Math.ceil(W * .56 + Math.max(ra, rb) + 2);
    x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad)); x1 = Math.min(g.canvas.width, Math.ceil(x1 + pad)); y1 = Math.min(g.canvas.height, Math.ceil(y1 + pad));
    const cw = x1 - x0, ch = y1 - y0; if (cw < 1 || ch < 1) return;
    const area = cw * ch;
    if (area > _sCap) { _sCap = Math.max(area, _sCap * 2, 16384); _sBest = new Float32Array(_sCap); _sU = new Float32Array(_sCap); _sV = new Float32Array(_sCap); }
    const best = _sBest, U = _sU, V = _sV, rad = W * .56, rad2 = rad * rad, round = !!o.round;
    best.fill(1e9, 0, area);
    for (let i = 0; i < n - 1; i++) {
      const a = q[i], b = q[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1e-6, invL2 = 1 / l2, l = Math.sqrt(l2), invSl = 1 / l, first = !round && i === 0, last = !round && i === n - 2;
      const ja = round ? 9e9 : rad * _turn(q[i - 1], a, b) + .8, jb = round ? 9e9 : rad * _turn(a, b, q[i + 2]) + .8, ex = first ? ra : 0, ey = last ? rb : 0;
      const m = rad + (ex > ey ? ex : ey) + 1;
      const ax = Math.max(0, Math.floor((a.x < b.x ? a.x : b.x) - m - x0)), bx = Math.min(cw, Math.ceil((a.x > b.x ? a.x : b.x) + m - x0));
      const ay = Math.max(0, Math.floor((a.y < b.y ? a.y : b.y) - m - y0)), by = Math.min(ch, Math.ceil((a.y > b.y ? a.y : b.y) + m - y0));
      const tMin = first ? -9 : 0, tMax = last ? 10 : 1, lenI = len[i];
      for (let y = ay; y < by; y++) {
        const py = y + y0 + .5 - a.y, row = y * cw;
        for (let x = ax; x < bx; x++) {
          const px = x + x0 + .5 - a.x;
          let t = (px * dx + py * dy) * invL2;
          const tl = t * l, tm1l = (t - 1) * l;
          if ((first && tl < -ra) || (last && tm1l > rb) || (!first && -tl > ja) || (!last && tm1l > jb)) continue;
          if (t < tMin) t = tMin; else if (t > tMax) t = tMax;
          const ox = px - t * dx, oy = py - t * dy, d = ox * ox + oy * oy;
          if (d > rad2) continue;
          const j = row + x;
          if (d < best[j]) {
            best[j] = d; U[j] = lenI + t * l;
            let vv = (dx * py - dy * px) * invSl;
            if ((t <= 0 && !first) || (t >= 1 && !last)) vv = (vv < 0 ? -1 : 1) * Math.sqrt(d);
            V[j] = vv;
          }
        }
      }
    }
    if (!_sCv) { _sCv = D.createElement('canvas'); _sG = _sCv.getContext('2d'); }
    if (_sCv.width < cw) _sCv.width = cw;
    if (_sCv.height < ch) _sCv.height = ch;
    const im = _sG.createImageData(cw, ch), px = im.data;
    const pitch = Math.max(1.15, W / 30), invPitch = 1 / pitch, invPitch23 = 1 / (pitch * 2.3), band = W * .34, invBand = 1 / band;
    const fine = clamp(W / 3.2, 5, 26), few = clamp(W / 46, .5, 1), full = smooth(60, 16, W) * .16;
    const halfW = W * .5, invHalfW = 1 / halfW, invW22 = 1 / (W * .22), invW17 = 1 / (W * 1.7), invW6 = 1 / (W * 6), invW35 = 1 / (W * 3.5), invW45 = 1 / (W * 4.5);
    const wetA = 1.1 - wet * .55, wetB = 1.32 - wet, wetC = .34 * (1.2 - wet * .7), dryF = round ? 0 : (o.dry ?? .5), alphaScale = 255 * (o.alpha ?? 1), edgeK = round ? 2.2 : 1.6, baseP = .7 + full + wet * .26;
    const c0r = C[0][0], c0g = C[0][1], c0b = C[0][2], c1r = C[1][0], c1g = C[1][1], c1b = C[1][2], c2r = C[2][0], c2g = C[2][1], c2b = C[2][2];
    const sd3 = sd * 3, sd17 = sd * 1.7, sd2 = sd * 2, sd50 = sd + 50, fine03 = fine * .3, few7 = 7 * few, few31 = 3.1 * few, w15 = W * 1.5;
    for (let y = 0, j = 0; y < ch; y++) {
      const y93 = y * .93, y41 = y * .41 + sd;
      for (let x = 0; x < cw; x++, j++) {
        if (best[j] > rad2) continue;
        const u = U[j];
        const hw = ws ? halfW * Math.max(.05, ws(clamp(u * invL, 0, 1))) : halfW;
        const v = V[j] / hw, av = v < 0 ? -v : v; if (av > 1.12) continue;
        const across = v * hw * invHalfW, posV = v > 0;
        const edge = .975 - .06 * n2(u * invPitch * .8 + sd, posV ? 3.1 : 9.7) - .05 * n2(u * invW22 + sd, posV ? 13.1 : 19.7);
        let al = smooth(0, edgeK / hw, edge - av); if (al <= 0) continue;
        const hair = clamp((n2(across * fine + sd3, 5.5) * .55 + n2(across * fine03 + sd, 1.5) * .45 - .2) * 1.6, 0, 1);
        if (!round) { al *= smooth(-.8, 1.2, u + ra * hair * 1.15 - ra * .1) * smooth(-.8, 1.8, L + rb * (1.12 * hair - .06) - u); if (al <= 0) continue; }
        const lane = across + (n2(u * invW17 + sd, 2.2) - .5) * .22;
        const r1 = n2(lane * 2.3 + sd17, u * invW6 + sd), r2 = n2(lane * few7 + sd, u * invW35 + 30);
        const h1 = smooth(.05, .008, Math.abs(n2(lane * few31 + sd50, u * invW45) - .5));
        const cross = n2(u * invPitch + sd, across * 3.2 + 7), cross2 = n2(u * invPitch23 + sd, across * 1.7 + 60), beat = n2(u * invBand + sd2, across * .9 + 3);
        const grain = n2(x * .93 + sd, y93) * .6 + n2(x * .41, y41) * .4;
        let p = baseP + Math.max(-.13, (r1 - .44) * 1.15) + (r2 - .47) * .5;
        p -= h1 * (.12 + .75 * smooth(.35, .7, cross)) * wetA;
        p -= (smooth(.45, .85, cross) * .62 + smooth(.5, .85, cross2) * .34) * (.2 + .95 * smooth(.25, .8, beat)) * (.42 + .8 * av * av) * wetB;
        p -= smooth(.5, .82, grain) * wetC;
        if (dryF) p -= smooth(w15, 0, L - u) * dryF * smooth(.4, .72, hair) * (.6 + .55 * cross);
        al *= .1 * smooth(-.1, .1, p) + .9 * smooth(.08, .56, p); if (al < .015) continue;
        const lo = smooth(.86, .34, p), hi = smooth(.9, 1.34, p), i4 = j << 2;
        const mr = c1r + (c0r - c1r) * lo, mg = c1g + (c0g - c1g) * lo, mb = c1b + (c0b - c1b) * lo;
        px[i4] = mr + (c2r - mr) * hi; px[i4 + 1] = mg + (c2g - mg) * hi; px[i4 + 2] = mb + (c2b - mb) * hi; px[i4 + 3] = al * alphaScale;
      }
    }
    _sG.putImageData(im, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = o.over || darkNow ? 'source-over' : 'multiply';
    g.drawImage(_sCv, 0, 0, cw, ch, x0, y0, cw, ch); g.restore();
  }
  // a dot, swirled down with the brush; a leaf, pressed and lifted; a stem
  const dot = (g, x, y, r, col, sd = 1, over = false) => { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = sd * 1.3 + t * TAU * 1.12; p.push(pt(x + Math.cos(a) * r * (.38 - t * .09), y + Math.sin(a) * r * (.36 - t * .08))); } brush(g, p, r * 1.34, col, { sd, wet: over ? .9 : .66, round: true, over }); };
  const leaf = (g, x, y, ang, L, col, sd = 1, fat = .42, bend = .1, wet = .5) => { const c = Math.cos(ang), s = Math.sin(ang), f = (u, v) => [x + (c * u - s * v) * L, y + (s * u + c * v) * L]; brush(g, P([f(0, 0), f(.3, bend * .7), f(.65, bend), f(1, bend * .4)]), L * fat, col, { sd, wet, a: 0, b: .26, dry: .45, ws: t => t < .6 ? Math.pow(Math.sin(Math.PI * clamp(t * .8 + .03, 0, 1)), .7) : 1 - Math.pow((t - .6) / .4, 1.8) * .62 }); };
  const stem = (g, pts, w, sd = 1, col = 'green') => brush(g, pts, w, col, { sd, wet: .6, a: .1, b: .2, dry: .15, ws: t => 1 - t * .12 });

  // ---- code, lettered with the same brush round (0,0); s is half its height --------------------------------------
  function glyph(g, k, s, col, sd = 1, wt = 1) {
    const f = k === '}' || k === '>' ? -1 : 1, B = (a, w, o) => brush(g, P(a.map(([x, y]) => [x * s * f, y * s])), s * w * wt, col, Object.assign({ sd, wet: .74 }, o));
    if (k === '{' || k === '}') { B([[.44, -.9], [.16, -.9], [-.02, -.74], [-.04, -.46], [-.08, -.2], [-.24, -.05], [-.5, -.03]], .32, { a: .16, b: .08, dry: .2 }); B([[-.5, .06], [-.24, .09], [-.08, .24], [-.04, .48], [-.02, .76], [.16, .92], [.44, .92]], .32, { sd: sd + 4, a: .08, b: .2, dry: .45 }); }
    else if (k === '<' || k === '>') { B([[-.52, .05], [-.1, -.24], [.46, -.6]], .32, { a: .14, b: .62, dry: .75 }); B([[-.54, -.06], [-.1, .24], [.46, .62]], .32, { sd: sd + 3, a: .14, b: .62, dry: .75 }); }
    else if (k === '/') B([[.34, -.94], [0, 0], [-.34, .94]], .34, { a: .3, b: .45, dry: .8 });
    else if (k === '(' || k === ')') B([[.3, -.95], [-.12, -.5], [-.2, 0], [-.12, .5], [.3, .95]].map(([x, y]) => [k === ')' ? -x : x, y]), .32, { a: .2, b: .4, dry: .6 });
    else { dot(g, 0, -s * .42, s * .25, col, sd); brush(g, P([[-.08, .3], [.02, .13], [.15, .24], [.14, .47], [-.02, .7], [-.24, .88]].map(([x, y]) => [x * s, y * s])), s * .34 * wt, col, { sd: sd + 2, wet: .66, round: true, ws: t => 1.12 - t * .62 }); }
  }

  // ---- flowers and a bird, each in as few strokes as will do ----------------------------------------------------------
  // an open flower: petals pressed outward, a dab in the middle. Bigger ones get a second, shorter ring and stamens
  const daisy = (g, x, y, r, col, mid, sd = 1, n = 7) => { for (let k = 0; k < n; k++) { const a = sd * 1.7 + k / n * TAU; leaf(g, x + Math.cos(a) * r * .2, y + Math.sin(a) * r * .2, a, r * .86, col, sd * 5 + k, .46, .05, .6); } if (r >= 9) for (let k = 0; k < n; k++) { const a = sd * 1.7 + (k + .5) / n * TAU; leaf(g, x + Math.cos(a) * r * .16, y + Math.sin(a) * r * .16, a, r * .56, col, sd * 7 + k, .5, -.05, .75); } if (r >= 16) for (let k = 0; k < 9; k++) { const a = sd + k / 9 * TAU; dot(g, x + Math.cos(a) * r * .43, y + Math.sin(a) * r * .43, r * .07, mid, sd + k, true); } dot(g, x, y, r * .29, mid, sd + 3, true); };
  // a tulip: three petals held upright. (x, y) is where the stem meets it
  const tulip = (g, x, y, r, col, sd = 1, lean = 0) => { const u = -Math.PI / 2 + lean; [[-.36, .92, -.1], [.36, .92, .1], [0, 1.06, 0]].forEach(([a, m, b], i) => leaf(g, x + Math.sin(a) * r * .34, y + r * .02, u + a * .74, r * 1.3 * m, col, sd + i * 3, .56, b)); };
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
      stem(g, st, sw, sd);
      (o.lv || []).forEach(([u, side, m = 1], j) => { const q = st[Math.round(u * (st.length - 1))]; leaf(g, q.x, q.y, -Math.PI / 2 + side * (.86 + r() * .25), LL * m, 'green', sd + j * 3 + 1, .42, side * .1); });
      if (o.head) o.head(g, tip[0], tip[1], lean);
      if (o.k) { const f = FOOT[o.k]; g.save(); g.translate(tip[0] - f[0] * s, tip[1] - f[1] * s); g.rotate(lean * .3); glyph(g, o.k, s, o.c, sd + 9, o.wt || 1); g.restore(); }
    }, clamp(56 / (h + 26), .35, 1)), s ? { stem: h, tipX: tip[0] } : {});
  }
  const D1 = (r, c, m, sd, n) => ({ r, head: (g, x, y) => daisy(g, x, y, r, c, m, sd, n) }), T1 = (r, c, sd) => ({ r, head: (g, x, y, l) => tulip(g, x, y + r * .12, r, c, sd, l) }), O1 = (r, c, sd) => ({ r, head: (g, x, y) => dot(g, x, y, r, c, sd) });
  const big = (k, x, y, s, c, sd, base, amp = .3) => sway(x, base, [x - s * .85, y - s * 1.25, x + s * .85, y + s * 1.25], g => { g.save(); g.translate(x, y); glyph(g, k, s, c, sd); g.restore(); }, amp);
  // a tuft of grass: a few quick upward strokes from one root
  const tuft = (x, y, h, n, sd, sp = .55) => sway(x, y, [x - h * .9 - 3, y - h * 1.12 - 3, x + h * .9 + 3, y + 4], g => { const r = rng(sd); for (let k = 0; k < n; k++) { const u = (k + .5) / n - .5 + (r() - .5) * .2, bh = h * (.55 + r() * .5), bx = x + u * h * sp, l = u * .9 + (r() - .5) * .25; brush(g, P([[bx, y + 2], [bx + l * bh * .25, y - bh * .5], [bx + l * bh, y - bh]]), 2.5 + h * .035, 'green', { sd: sd + k * 5, wet: .5 + r() * .5, a: .1, b: .3, dry: .35, ws: t => 1 - t * .72 }); } });
  const S1 = (r, c, sd) => ({ r: r * 2.2, head: (g, x, y, l) => { for (let k = 0; k < 6; k++) dot(g, x + l * k * r * .8 + (k % 2 ? 1 : -1) * r * .22, y + r * 1.5 - k * r * .82, r * (1 - k * .11), c, sd + k); } });
  const blade = (x, y, h, lean, w, sd) => sway(x, y, [x - h, y - h - 4, x + h, y + 4], g => brush(g, P([[x, y + 2], [x + lean * h * .3, y - h * .55], [x + lean * h, y - h]]), w, 'green', { sd, wet: .55, a: .05, b: .2, dry: .4, ws: t => 1 - t * .6 }), .9);
  // the big bracket group that stands at the foot of the page, cut off by its edge. m mirrors it
  function cluster(X, base, u, m, c1, c2, sd) {
    const x = v => X + m * v * u, y = v => base - v * u, kA = m > 0 ? '<' : '>', kB = m > 0 ? '}' : '{';
    return [big(kA, x(.62), y(1.32), u * 1.02, c1, sd, base), big(kB, x(1.62), y(1.02), u * 1.22, c2, sd + 5, base), sway(x(2.42), base, [x(2.42) - u * .5, y(1.4), x(2.42) + u * .5, base + 4], g => { g.save(); g.translate(x(2.46), y(.6)); glyph(g, ';', u * .6, 'ochre', sd + 9); g.restore(); }, .3),
      shoot({ x: x(.62), y: base, h: u * 1.12, lean: -m * .2, lv: [[.46, -m, 1.1], [.16, m, .95]], ll: u * .56, sw: u * .1, sd: sd + 11 }), shoot({ x: x(1.16), y: base, h: u * .7, lean: -m * .16, lv: [[.36, -m, .7], [.42, m, .6]], ll: u * .4, sw: u * .08, sd: sd + 15 }), shoot({ x: x(1.86), y: base, h: u * 1.02, lean: m * .2, lv: [[.46, m, 1.1], [.3, -m, .9]], ll: u * .5, sw: u * .1, sd: sd + 19 })];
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
    cover: (W, H, host) => cover(W, H, host), sprig: (W, H) => sprig(W, H), pop: (W, H, host) => pop(W, H, host),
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
  const PAPER_DARK = [24, 26, 40], PAPER_LIGHT = [220, 230, 248];
  function paper(g) { const c = g.canvas, cw = c.width, ch = c.height, im = g.createImageData(cw, ch), d = im.data, q = darkNow ? PAPER_DARK : PAPER_LIGHT, q0 = q[0], q1 = q[1], q2 = q[2], k = darkNow ? 7 : 5; for (let y = 0, i = 0; y < ch; y++) { const y11 = y * .11, y3 = y * .3, y8 = y * .8; for (let x = 0; x < cw; x++, i += 4) { const v = (n2(x * .02, y11) + n2(x * .09 + 9, y3) * .6 + n2(x * .8, y8) * .5 - 1.05) * k; d[i] = q0 + v; d[i + 1] = q1 + v; d[i + 2] = q2 + v; d[i + 3] = 255; } } g.putImageData(im, 0, 0); }
  function sign(W, H, host) {
    const text = (host && host.dataset.text) || 'Nikit Hamal', left = host && host.dataset.text ? 0 : NAME_LEFT(W), roomy = W > 430, side = roomy ? 74 : 16, L = nameLayout(W - side, H, text, left + (left ? side * .3 : side * .5)), out = [Object.assign(still(g => paper(g, W, H)), { flat: true })];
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
    i: { w: .33, s: [[[.1, .62], [.09, .3], [.11, .09], [.23, .02]]], dot: [.1, .92] },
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
  const paintName = (g, L, col = 'navy') => L.strokes.forEach(q => brush(g, q.pts, L.s * .19, col, { sd: q.sd, wet: .55, a: .12, b: .24, dry: .4 }));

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
    const u = m.W > 430 ? 13 : 9.5, k = m.dpr, make = (w, h, ox, oy, paint) => { const c = D.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d'); g.scale(k, k); g.translate(ox, oy); paint(g); return c; };
    const body = make(u, u * 2, u / 2, u, g => {
      brush(g, P([[0, -u * .38], [0, 0], [0, u * .5]]), u * .22, 'navy', { sd: 4, wet: 1, a: .1, b: .1, dry: 0, over: true });
      g.strokeStyle = `rgb(${PAINT().navy[1]})`; g.lineWidth = Math.max(.8, u * .07); g.lineCap = 'round'; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(0, -u * .36); g.quadraticCurveTo(s * u * .08, -u * .7, s * u * .34, -u * .82); g.stroke(); });
    });
    m.perch = perch; m.air = air;
    return [['red', 'ochre'], ['ochre', 'red'], ['green', 'ochre']].slice(0, m.W > 430 ? 3 : 2).map(([a, b], i) => {
      const on = perch[Math.floor((i + .5) / 3 * perch.length)], p = spot(on);
      const wing = make(u * 1.4, u * 2.4, 1, u * 1.2, g => { leaf(g, 0, u * .08, .72, u * .86, b, 31 + i, .74, .04, .95); leaf(g, 0, -u * .04, -.68, u * 1.2, a, 41 + i, .74, -.05, .95); dot(g, u * .7, -u * .56, u * .13, b, 5 + i, true); });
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
      [-1, 1].forEach(q => { g.save(); g.scale(q * open, 1); g.drawImage(f.wing, -1, -u * 1.2, f.wing.width / m.dpr, f.wing.height / m.dpr); g.restore(); });
      g.drawImage(f.body, -u / 2, -u, f.body.width / m.dpr, f.body.height / m.dpr); g.restore();
    });
  }

  // ---- essay covers: a small painting of its own for every slug. Essays are a garden under a sun, reflections sit by
  // water, poems are a few blooms seen close. Everything is sized from the height, so thumbnails and heads match.
  const hash = s => { let n = 7; for (const ch of String(s)) n = (n * 31 + ch.charCodeAt(0)) >>> 0; return n % 99991 + 1; };
  const sheet = still(g => paper(g, g.canvas.width / Math.hypot(g.getTransform().a, g.getTransform().b), g.canvas.height / Math.hypot(g.getTransform().a, g.getTransform().b)));
  const sun = (x, y, r, c, sd) => still(g => dot(g, x, y, r, c, sd));
  const wave = (x0, x1, y, a, w, col, sd, ph) => still(g => brush(g, P(Array.from({ length: 7 }, (_, i) => [x0 + (x1 - x0) * i / 6, y + Math.sin(i * 1.7 + ph) * a])), w, col, { sd, wet: .5, a: .9, b: 1.6, dry: .7 }));
  // a flower on its stem: kind 0 open, 1 tulip, 2 a dab, 3 a bracket in bloom
  function flower(x, y, h, z, kind, col, sd, lean = 0) {
    const mid = col === 'ochre' ? 'red' : 'ochre', code = ['{', '<', ';', '}', '>'][sd % 5];
    const head = kind === 0 ? D1(z, col, mid, sd, 7) : kind === 1 ? T1(z * .8, col, sd) : kind === 2 ? O1(z * .42, col, sd) : { k: code, c: col, r: z * .95 };
    return shoot(Object.assign({ x, y, h, lean, lv: h > z * 1.6 ? [[.34, sd % 2 ? 1 : -1, .9], [.55, sd % 2 ? -1 : 1, .7]] : [], ll: z * 1.05, sw: Math.max(1.6, z * .17), sd }, head));
  }
  function cover(W, H, host) {
    const key = (host && host.dataset.seed) || 'cover', mood = (host && host.dataset.mood) || 'essay', n = hash(key), r = rng(n), out = [sheet];
    const cols = ['red', 'navy', 'ochre'], turn = Math.floor(r() * 3), c = i => cols[(i + turn) % 3], left = r() < .5, X = u => W * (left ? u : 1 - u), gy = H * .9;
    const bed = (from, to, h) => { for (let x = from; x < to; x += H * (.07 + r() * .05)) out.push(tuft(x, gy + 2, H * h * (.7 + r() * .6), 4, (n + x * 7) | 0)); };
    if (mood === 'reflection') {
      out.push(sun(X(.66 + r() * .14), H * .32, H * .15, r() < .5 ? 'red' : 'ochre', n % 97));
      out.push(wave(-4, W + 4, H * .68, H * .018, H * .07, 'navy', 3, r() * 6), wave(W * .1, W * .95, H * .8, H * .022, H * .055, 'green', 4, r() * 6), wave(-4, W * .8, H * .91, H * .018, H * .065, 'navy', 5, r() * 6));
      for (let k = 0; k < 7; k++) out.push(blade(X(.04 + k * .022 + r() * .02), H * .96, H * (.24 + r() * .3), (r() - .5) * .5, Math.max(2, H * .024), n % 500 + k));
      out.push(flower(X(.17 + r() * .08), H * .92, H * (.46 + r() * .14), H * .14, Math.floor(r() * 2), c(0), n % 701 + 3, (r() - .5) * .2));
    } else if (mood === 'poem') {
      const k = Math.max(3, Math.round(W / H * 2.4));
      for (let i = 0; i < k; i++) { const u = (i + .5 + (r() - .5) * .5) / k; out.push(flower(W * u, H * 1.02, H * (.32 + r() * .42), H * (.13 + r() * .1), Math.floor(r() * 3), c(i), n % 613 + i * 7, (r() - .5) * .24)); }
      bed(H * .05, W, .2);
    } else {
      out.push(still(g => brush(g, P([[-4, gy + 2], [W * .3, gy - 1], [W * .66, gy + 2], [W + 4, gy]]), H * .075, 'green', { sd: n % 41 + 1, wet: .45, a: .4, b: .6, dry: .7 })));
      out.push(sun(X(.74 + r() * .12), H * (.27 + r() * .08), H * (.1 + r() * .05), c(2), n % 89));
      bed(H * .04, W * .24, .2); bed(W * .76, W, .17);
      out.push(flower(X(.2 + r() * .07), gy, H * (.5 + r() * .12), H * (.19 + r() * .04), n % 2 ? 3 : 0, c(0), n % 401 + 5, (r() - .5) * .18));
      out.push(flower(X(.34 + r() * .07), gy, H * (.24 + r() * .14), H * .12, 1 + (n >> 3) % 2, c(1), n % 307 + 11, (r() - .5) * .2));
      out.push(flower(X(.07), gy, H * (.2 + r() * .1), H * .09, (n >> 5) % 3, c(2), n % 211 + 17));
      if (W > H * 1.4) out.push(flower(X(.57 + r() * .1), gy, H * (.12 + r() * .12), H * .09, (n >> 7) % 3, c(2), n % 173 + 23), flower(X(.84 + r() * .06), gy, H * (.26 + r() * .1), H * .12, (n >> 9) % 4, c(1), n % 131 + 29, (r() - .5) * .2));
      if (r() < .55) out.push(sway(X(.5), H * .34, [X(.5) - H * .25, H * .1, X(.5) + H * .25, H * .6], g => bird(g, X(.5), H * .32, H * .11, c(1), c(0), left ? 1 : -1, n % 53, true), .3));
    }
    return out;
  }
  // the little planting that closes an essay
  function sprig(W, H) {
    const gy = H - 6, out = [still(g => brush(g, P([[W * .08, gy], [W * .5, gy + 1], [W * .92, gy - 1]]), H * .07, 'green', { sd: 8, wet: .4, a: 1.4, b: 2.2, dry: .8 }))];
    for (let k = 0; k < 13; k++) { const x = W * (.14 + k * .06); out.push(tuft(x, gy + 1, H * (.13 + .12 * Math.sin(k / 12 * Math.PI)), 3, 500 + k * 9)); }
    [[.27, .36, .15, 1, 'ochre', 5, -.14], [.38, .52, .2, 3, 'navy', 10, -.08], [.5, .64, .24, 0, 'red', 13, 0], [.62, .5, .2, 3, 'navy', 18, .08], [.73, .34, .15, 1, 'ochre', 21, .14]]
      .forEach(([u, h, z, k, col, sd, l]) => out.push(flower(W * u, gy, H * h, H * z, k, col, sd, l)));
    return out;
  }
  // ---- the paintings on the link preview cards: one subject each ----------------------------------------------------
  function pop(W, H, host) {
    const key = (host && host.dataset.seed) || '', gy = H - 12, out = [sheet];
    const ground = () => { out.push(still(g => brush(g, P([[8, gy], [W * .35, gy - 2], [W * .7, gy + 1], [W - 8, gy - 1]]), 7, 'green', { sd: 6, wet: .45, a: 1, b: 1.8, dry: .75 }))); };
    const grass = (from, to, h, sd) => { for (let x = from, k = 0; x < to; x += 9 + (k * 5) % 6, k++) out.push(tuft(x, gy + 1, h + (k * 7) % 7, 3, sd + k * 3)); };
    const art = paint => out.push(still(paint)), stroke = (g, a, w, col, sd, o) => brush(g, P(a), w, col, Object.assign({ sd, wet: .8, a: .08, b: .14, dry: .2 }, o));
    if (key === 'consica') {
      ground(); grass(14, 74, 9, 11); grass(W - 74, W - 12, 9, 61);
      art(g => { g.save(); g.translate(W * .26, H * .5); glyph(g, '{', 30, 'navy', 5); g.restore(); g.save(); g.translate(W * .74, H * .5); glyph(g, '}', 30, 'red', 9); g.restore(); });
      out.push(flower(W * .5, gy, H * .52, 24, 0, 'red', 31), flower(W * .41, gy, H * .32, 15, 1, 'ochre', 44, -.14), flower(W * .59, gy, H * .36, 15, 1, 'navy', 58, .14), flower(W * .11, gy, H * .2, 9, 2, 'ochre', 63), flower(W * .9, gy, H * .24, 10, 0, 'navy', 72));
    } else if (key === 'ai') {
      const L = [[[.16, .28], [.16, .54], [.16, .8]], [[.39, .18], [.39, .43], [.39, .66], [.39, .87]], [[.62, .3], [.62, .56], [.62, .8]], [[.84, .52]]].map(l => l.map(([u, v]) => [W * u, H * v]));
      art(g => { g.globalAlpha = .75; L.slice(0, -1).forEach((l, i) => l.forEach((p, j) => L[i + 1].forEach((q, k) => { if (Math.abs(p[1] - q[1]) < H * .3) stroke(g, [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 1], q], 2.6, 'green', 3 + i + j * 5 + k * 11); }))); g.globalAlpha = 1; });
      art(g => { L.slice(0, -1).forEach((l, i) => l.forEach(([x, y], j) => dot(g, x, y, 8, ['navy', 'red', 'ochre'][(i + j) % 3], 5 + i * 7 + j))); daisy(g, W * .84, H * .52, 24, 'red', 'ochre', 6, 8); });
    } else if (key === 'nebians') {
      const cx = W * .5, by = H * .82;
      art(g => { [-1, 1].forEach(s => { const x = u => cx + s * u; stroke(g, [[x(2), by - 4], [x(32), by - 14], [x(66), by - 12], [x(96), by - 2]], 5, 'navy', 3 + s); stroke(g, [[x(2), by - 24], [x(30), by - 40], [x(62), by - 38], [x(90), by - 26]], 3.4, 'navy', 8 + s); stroke(g, [[x(90), by - 27], [x(93), by - 14], [x(96), by - 2]], 3.4, 'navy', 12 + s);
        [[-4, 0], [-11, 0]].forEach(([d], i) => stroke(g, [[x(16), by - 17 + d], [x(40), by - 24 + d], [x(72), by - 19 + d]], 2, i ? 'red' : 'ochre', 20 + i + s)); }); stroke(g, [[cx, by - 24], [cx, by - 3]], 4, 'navy', 2); });
      out.push(flower(cx, by - 22, H * .4, 17, 1, 'red', 37), flower(W * .12, H - 8, H * .34, 14, 0, 'ochre', 45), flower(W * .88, H - 8, H * .42, 15, 3, 'navy', 51));
      grass(14, 52, 8, 71); grass(W - 52, W - 12, 8, 91);
    } else if (key === 'lami') {
      ground(); grass(W * .3, W * .7, 8, 17);
      out.push(flower(W * .34, gy, H * .46, 25, 1, 'red', 15, .3), flower(W * .66, gy, H * .46, 25, 1, 'ochre', 22, -.3), flower(W * .12, gy, H * .24, 11, 0, 'navy', 33), flower(W * .88, gy, H * .26, 11, 0, 'navy', 40));
      art(g => { const hx = W * .5, hy = H * .2; [-1, 1].forEach(s => stroke(g, [[hx, hy + 13], [hx + s * 12, hy + 3], [hx + s * 12, hy - 7], [hx + s * 6, hy - 9], [hx, hy - 3]], 5.5, 'red', 4 + s)); dot(g, W * .39, H * .16, 2.6, 'ochre', 5); dot(g, W * .63, H * .13, 3.2, 'navy', 7); });
    } else if (key === 'astroweb') {
      const cx = W * .5, cy = H * .5, ring = (rx, ry, a0, a1, tilt) => Array.from({ length: 17 }, (_, i) => { const a = a0 + (a1 - a0) * i / 16, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]; });
      art(g => { dot(g, cx, cy, 25, 'ochre', 5); stroke(g, ring(78, 24, -.2, TAU - .5, -.16), 2.8, 'navy', 9); stroke(g, ring(122, 40, 2.4, 6.9, -.16), 1.8, 'red', 13); dot(g, cx + 76, cy - 3, 6.5, 'red', 3); dot(g, cx - 110, cy + 27, 5, 'green', 4);
        stroke(g, [[W * .15, H * .16], [W * .09, H * .24], [W * .085, H * .36], [W * .13, H * .47], [W * .2, H * .48]], 9, 'navy', 6, { ws: t => .25 + .9 * Math.sin(Math.PI * t) }); });
      [[.3, .14, 7, 'red'], [.9, .2, 10, 'navy'], [.8, .82, 6, 'ochre'], [.16, .8, 6, 'navy'], [.68, .1, 4, 'ochre']].forEach(([u, v, z, col], i) => art(g => daisy(g, W * u, H * v, z, col, col, 3 + i, 4)));
    } else { ground(); grass(14, W - 12, 8, 11); [[.2, .36, 0, 'red'], [.4, .52, 3, 'navy'], [.6, .4, 1, 'ochre'], [.8, .48, 0, 'navy']].forEach(([u, h, k, col], i) => out.push(flower(W * u, gy, H * h, 17, k, col, 9 + i * 8))); }
    return out;
  }
  // a scene painted once into a canvas of its own (the link cards)
  const stills = new Map();
  function paint(kind, seed, W, H) {
    darkNow = R.getAttribute('data-theme') === 'dark'; const dpr = Math.min(2, devicePixelRatio || 1), dk = darkNow, key = [kind, seed, W, H, dpr, dk].join();
    let c = stills.get(key); if (c) return c;
    c = D.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px';
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    for (const it of SCENES[kind](W, H, { dataset: { seed } })) { const m = { W, H, dpr }; bake(it, m); if (!it.sprite) continue; g.globalCompositeOperation = dk ? 'source-over' : 'multiply'; if (it === sheet) g.globalCompositeOperation = 'source-over'; g.drawImage(it.sprite, it.at[0], it.at[1], it.at[2] - it.at[0], it.at[3] - it.at[1]); }
    stills.set(key, c); return c;
  }

  // ---- prioritized non-blocking bake queue (MessageChannel, 10ms slices) ---------------------------------------------
  const bakeQueue = [];
  let bakeScheduled = false;
  const _yield = (() => {
    if (typeof MessageChannel === 'undefined') return fn => setTimeout(fn, 0);
    const ch = new MessageChannel(); let cb = null;
    ch.port1.onmessage = () => { const f = cb; cb = null; if (f) f(); };
    return fn => { cb = fn; ch.port2.postMessage(0); };
  })();
  const PRIO = { meadow: 0, banner: 0, 'corner-l': 1, 'corner-r': 1, beds: 2, 'beds-front': 2, cover: 3, garden: 4, sprig: 4 };
  function pumpBake() {
    bakeScheduled = false;
    const deadline = performance.now() + 10;
    while (bakeQueue.length) {
      const job = bakeQueue[0], m = job.m;
      if (job.gen !== m.gen || !m.host.isConnected) { bakeQueue.shift(); continue; }
      while (job.idx < job.items.length) {
        bake(job.items[job.idx++], m);
        if (performance.now() >= deadline) { bakeScheduled = true; _yield(pumpBake); return; }
      }
      bakeQueue.shift();
      m.items = job.items; m.springs = null; m.flies = job.perch ? swarm(m, job.perch, job.air) : null; m.ready = true;
      draw(m, performance.now(), true);
      if (performance.now() >= deadline) { if (bakeQueue.length) { bakeScheduled = true; _yield(pumpBake); } return; }
    }
  }
  function enqueueBake(job) {
    for (let i = bakeQueue.length - 1; i >= 0; i--) if (bakeQueue[i].m === job.m) bakeQueue.splice(i, 1);
    let pos = bakeQueue.length;
    while (pos > 0 && bakeQueue[pos - 1].prio > job.prio) pos--;
    bakeQueue.splice(pos, 0, job);
    if (!bakeScheduled) { bakeScheduled = true; _yield(pumpBake); }
  }

  // ---- one canvas ----------------------------------------------------------------------------------------------------
  const mounts = [];
  function mount(host) {
    const kind = host.dataset.codeArt; if (!SCENES[kind] || host.firstElementChild) return;
    const cv = D.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    const m = { host, cv, phys: /^(beds|meadow|banner)/.test(kind), W: 0, H: 0, dpr: 1, g: null, items: [], visible: false, ready: false, gen: 0, last: 0, theme: null };
    let near = kind !== 'cover' && kind !== 'garden' && kind !== 'sprig';
    const build = () => {
      if (!near) return;
      darkNow = R.getAttribute('data-theme') === 'dark';
      const W = Math.round(host.clientWidth), H = Math.round(host.clientHeight || 120), dpr = Math.min(2, devicePixelRatio || 1), th = darkNow; if (!W || !H) return;
      if (W === m.W && H === m.H && dpr === m.dpr && th === m.theme) return;
      Object.assign(m, { W, H, dpr, theme: th, ready: false }); m.gen++;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; m.g = cv.getContext('2d');
      const sc = SCENES[kind](W, H, host);
      const items = sc.map((it, i) => Object.assign({}, it, { b: 0, v: 0, q: 0, qv: 0, ph: i * 1.7 + kind.length, sp: .0008 + (i % 5) * .0001 }));
      enqueueBake({ m, gen: m.gen, prio: PRIO[kind] ?? 3, items, idx: 0, perch: sc.perch, air: sc.air });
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
  // paint one layer into a canvas just big enough for it
  function bake(it, m) {
    const b = it.box ? [Math.floor(Math.max(-40, it.box[0])), Math.floor(Math.max(-40, it.box[1])), Math.ceil(Math.min(m.W + 40, it.box[2])), Math.ceil(Math.min(m.H + 6, it.box[3]))] : [0, 0, m.W, m.H];
    if (b[2] <= b[0] || b[3] <= b[1]) return;
    const c = D.createElement('canvas'); c.width = Math.round((b[2] - b[0]) * m.dpr); c.height = Math.round((b[3] - b[1]) * m.dpr);
    const g = c.getContext('2d'); g.scale(m.dpr, m.dpr); g.translate(-b[0], -b[1]); it.paint(g); it.sprite = c; it.at = b;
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
      for (const it of m.items) { if (!it.sprite) continue; if (it.ax == null || reduce) g.drawImage(it.sprite, it.at[0], it.at[1], it.at[2] - it.at[0], it.at[3] - it.at[1]); else if (it.turn) turned(g, it); else bent(g, it); }
      if (m.flies) flutter(m, t, dt, mx, my, since);
      return;
    }
    for (const it of m.items) {
      if (!it.sprite) continue;
      // thin paint over paint gets darker; on a dark page it simply covers
      g.globalCompositeOperation = it.flat || m.theme ? 'source-over' : 'multiply';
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
    const tick = t => { requestAnimationFrame(tick); if (D.hidden) return; const slow = t - last >= 33; if (slow) last = t; for (const m of mounts) if (slow || m.phys) draw(m, t); };
    requestAnimationFrame(tick);
  }
  window.CodeArt = { mount: mountAll, paint };
  const boot = () => mountAll();
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
