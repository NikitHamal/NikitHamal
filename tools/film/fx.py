"""Effects, props and type for the film engine. Everything returns fn(t) -> svg string."""
import math
import os
import random

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

from engine import W, H, FPS, f, f2, EASE

HERE = os.path.dirname(os.path.abspath(__file__))
_fonts = {}


def _font(name):
    if name not in _fonts:
        _fonts[name] = TTFont(os.path.join(HERE, 'fonts', name + '.woff'))
    return _fonts[name]


# ------------------------------------------------------------------ type
class Type:
    """Text as glyph outlines (identical everywhere). Each glyph is addressable for animation."""

    def __init__(self, film, text, size, font='archivo-black', track=0.0, cap=.7):
        ft = _font(font)
        gs, cmap, upem = ft.getGlyphSet(), ft.getBestCmap(), ft['head'].unitsPerEm
        self.film, self.size, self.cap = film, size, cap * 100
        self.glyphs = []
        x = 0.0
        for i, ch in enumerate(text):
            name = cmap.get(ord(ch))
            adv = gs[name].width * 100 / upem if name else 30
            gid = 'g_%s_%d' % (font[:3], ord(ch))
            if ch != ' ' and name and ('def_' + gid) not in film.__dict__:
                pen = SVGPathPen(gs, ntos=lambda v: ('%.1f' % v).rstrip('0').rstrip('.'))
                gs[name].draw(TransformPen(pen, (100 / upem, 0, 0, -100 / upem, 0, 0)))
                film.defs.append('<path id="%s" d="%s"/>' % (gid, pen.getCommands()))
                film.__dict__['def_' + gid] = 1
            self.glyphs.append(dict(ch=ch, gid=gid, adv=adv, x=x + adv / 2, i=i))
            x += adv + track * 100
        self.total = x - track * 100

    @property
    def width(self):
        return self.total * self.size / 100

    def draw(self, cx, cy, fill, per=None, op=1.0):
        """per(glyph_index) -> dict(x,y,r,sx,sy,o,fill) offsets, or None to skip the glyph."""
        s = self.size / 100
        o = ''
        for g in self.glyphs:
            if g['ch'] == ' ':
                continue
            d = dict(x=0, y=0, r=0, sx=1, sy=1, o=1)
            if per:
                p = per(g['i'])
                if p is None:
                    continue
                d.update(p)
            if d['o'] <= .01:
                continue
            gx = cx + (g['x'] - self.total / 2) * s + d['x']
            gy = cy + d['y']
            col = d.get('fill', fill)
            o += '<use href="#%s" xlink:href="#%s" fill="%s"%s transform="translate(%s %s) rotate(%s) scale(%s %s) translate(%s %s)"/>' % (
                g['gid'], g['gid'], col, (' opacity="%s"' % f2(d['o'] * op)) if d['o'] * op < .99 else '',
                f(gx), f(gy), f(d['r']), f2(s * d['sx']), f2(s * d['sy']), f(-g['adv'] / 2), f(self.cap / 2))
        return o

    def gx(self, i, cx):
        g = self.glyphs[i]
        return cx + (g['x'] - self.total / 2) * self.size / 100


# ------------------------------------------------------------------ helpers
def _u(t, t0, life):
    return (t - t0) / life


def burst(x, y, t0, col='#fff', r=70, n=9, life=.3, seed=1, core='#fff'):
    rng = random.Random(seed)
    jit = [(rng.uniform(.7, 1.25), rng.uniform(-.08, .08)) for _ in range(n)]

    def fn(t):
        u = _u(t, t0, life)
        if not 0 <= u < 1:
            return ''
        R = r * EASE['out5'](min(1, u * 2.2))
        pts = []
        for i in range(n):
            a = math.tau * i / n + jit[i][1]
            pts.append((x + math.cos(a) * R * jit[i][0], y + math.sin(a) * R * jit[i][0]))
            b = a + math.tau / n / 2
            pts.append((x + math.cos(b) * R * .32, y + math.sin(b) * R * .32))
        d = 'M' + 'L'.join('%s %s' % (f(a), f(b)) for a, b in pts) + 'Z'
        o = '<path d="%s" fill="%s" opacity="%s"/>' % (d, col, f2(1 - u * u))
        if u < .6:
            o += '<circle cx="%s" cy="%s" r="%s" fill="%s" opacity="%s"/>' % (f(x), f(y), f(R * .28 * (1 - u)), core, f2(1 - u))
        return o
    return fn


def ring(x, y, t0, r1=120, col='#fff', life=.5, sw=4, r0=6, squash=1.0):
    def fn(t):
        u = _u(t, t0, life)
        if not 0 <= u < 1:
            return ''
        R = r0 + (r1 - r0) * EASE['out'](u)
        return '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="none" stroke="%s" stroke-width="%s" opacity="%s"/>' % (
            f(x), f(y), f(R), f(R * squash), col, f(sw * (1 - u) + .5), f2(1 - u))
    return fn


def sparks(x, y, t0, n=14, v=520, col='#ffd45a', life=.5, g=1100, ang=None, spread=360, seed=1, w=2.4):
    rng = random.Random(seed)
    ps = []
    for _ in range(n):
        a = math.radians((ang if ang is not None else 0) + rng.uniform(-spread / 2, spread / 2))
        s = v * rng.uniform(.35, 1)
        ps.append((math.cos(a) * s, math.sin(a) * s, rng.uniform(.6, 1.1)))

    def fn(t):
        u = t - t0
        if not 0 <= u < life:
            return ''
        k = u / life
        o = ''
        for vx, vy, l in ps:
            if k > l:
                continue
            px, py = x + vx * u, y + vy * u + .5 * g * u * u
            qx, qy = x + vx * (u - .035), y + vy * (u - .035) + .5 * g * (u - .035) ** 2
            o += '<path d="M%s %sL%s %s" stroke="%s" stroke-width="%s" stroke-linecap="round" opacity="%s"/>' % (
                f(qx), f(qy), f(px), f(py), col, f(w * (1 - k * .6)), f2(min(1, (l - k) * 3)))
        return o
    return fn


def dust(x, y, t0, n=8, col='#8a8478', life=.8, spread=70, rise=26, size=14, seed=1, dirx=0):
    rng = random.Random(seed)
    ps = [(rng.uniform(-1, 1), rng.uniform(.5, 1.2), rng.uniform(.6, 1.2)) for _ in range(n)]

    def fn(t):
        u = _u(t, t0, life)
        if not 0 <= u < 1:
            return ''
        o = ''
        e = EASE['out'](u)
        for a, b, c in ps:
            r = size * (.5 + e * c)
            o += '<circle cx="%s" cy="%s" r="%s" fill="%s" opacity="%s"/>' % (
                f(x + a * spread * e + dirx * e * 30), f(y - rise * e * b - r * .4), f(r), col, f2(.7 * (1 - u) ** 1.5))
        return o
    return fn


def flash(t0, dur=.2, col='#fff', a=.9):
    def fn(t):
        u = _u(t, t0, dur)
        if not 0 <= u < 1:
            return ''
        return '<rect width="%d" height="%d" fill="%s" opacity="%s"/>' % (W, H, col, f2(a * (1 - u) ** 2))
    return fn


def fade(t0, t1, col='#000', a0=0.0, a1=1.0):
    def fn(t):
        if t < t0:
            return ''
        u = min(1, (t - t0) / max(t1 - t0, 1e-6))
        a = a0 + (a1 - a0) * u
        if a <= .004:
            return ''
        return '<rect width="%d" height="%d" fill="%s" opacity="%s"/>' % (W, H, col, f2(a))
    return fn


def speed_lines(t0, t1, col='#fff', op=.55, n=18, dirx=1, seed=3, y0=0, y1=H):
    def fn(t):
        if not t0 <= t < t1:
            return ''
        q = int(t * 30)
        rng = random.Random(q * 7 + seed)
        o = ''
        for _ in range(n):
            y = rng.uniform(y0, y1)
            L = rng.uniform(120, 420)
            x = rng.uniform(-100, W)
            o += '<path d="M%s %sh%s" stroke="%s" stroke-width="%s" opacity="%s" stroke-linecap="round"/>' % (
                f(x), f(y), f(L * dirx), col, f(rng.uniform(1, 3)), f2(op * rng.uniform(.3, 1)))
        return o
    return fn


def radial_lines(cx, cy, t0, t1, col='#fff', op=.5, n=30, seed=5):
    def fn(t):
        if not t0 <= t < t1:
            return ''
        rng = random.Random(int(t * 30) * 11 + seed)
        o = ''
        for _ in range(n):
            a = rng.random() * math.tau
            r0, r1 = rng.uniform(160, 300), rng.uniform(600, 900)
            o += '<path d="M%s %sL%s %s" stroke="%s" stroke-width="%s" opacity="%s"/>' % (
                f(cx + math.cos(a) * r0), f(cy + math.sin(a) * r0), f(cx + math.cos(a) * r1), f(cy + math.sin(a) * r1), col, f(rng.uniform(.8, 2.6)), f2(op * rng.random()))
        return o
    return fn


def rain(t0, t1, col='#9aa4b2', n=70, wind=-.25, seed=2, op=.5, len_=26, speed=900):
    rng = random.Random(seed)
    ps = [(rng.uniform(-200, W + 200), rng.random(), rng.uniform(.6, 1.2)) for _ in range(n)]

    def fn(t):
        if not t0 <= t < t1:
            return ''
        o = 'M0 0'
        d = ''
        for x, ph, sp in ps:
            y = ((t * speed * sp + ph * (H + 80)) % (H + 80)) - 40
            xx = x + wind * y
            d += 'M%s %sl%s %s' % (f(xx), f(y), f(wind * len_), f(len_))
        return '<path d="%s" stroke="%s" stroke-width="1.4" opacity="%s" stroke-linecap="round"/>' % (d, col, f2(op))
    return fn


def drift(t0, t1, col, n=24, seed=4, fall=70, sway=40, size=6, wind=-60, shape='leaf'):
    """Leaves or petals falling. Screen space."""
    rng = random.Random(seed)
    ps = [(rng.uniform(0, W), rng.random(), rng.uniform(.6, 1.3), rng.uniform(0, 6.28)) for _ in range(n)]

    def fn(t):
        if not t0 <= t < t1:
            return ''
        o = ''
        for x, ph, sp, a in ps:
            y = ((t * fall * sp + ph * (H + 60)) % (H + 60)) - 30
            xx = (x + t * wind * sp + math.sin(t * 1.7 * sp + a) * sway) % (W + 60) - 30
            rot = math.sin(t * 2.2 + a) * 70
            o += '<path transform="translate(%s %s) rotate(%s)" d="M%s 0q%s -%s %s 0q-%s %s -%s 0" fill="%s"/>' % (
                f(xx), f(y), f(rot), f(-size), f(size), f(size * .55), f(size * 2), f(size), f(size * .55), f(size), col)
        return o
    return fn


def embers(t0, t1, col='#ffb347', n=26, seed=6, rise=60):
    rng = random.Random(seed)
    ps = [(rng.uniform(0, W), rng.random(), rng.uniform(.5, 1.3), rng.uniform(0, 6.28)) for _ in range(n)]

    def fn(t):
        if not t0 <= t < t1:
            return ''
        o = ''
        for x, ph, sp, a in ps:
            y = H + 20 - ((t * rise * sp + ph * (H + 40)) % (H + 40))
            xx = x + math.sin(t * 1.5 * sp + a) * 24
            o += '<circle cx="%s" cy="%s" r="%s" fill="%s" opacity="%s"/>' % (f(xx), f(y), f(1.2 + sp), col, f2(.35 + .5 * abs(math.sin(t * 3 + a))))
        return o
    return fn


def twinkle(n=40, col='#d8d3c4', seed=2, y1=220, x0=0, x1=W, big=1.8):
    rng = random.Random(seed)
    o = ''
    for _ in range(n):
        o += '<circle cx="%s" cy="%s" r="%s" fill="%s" opacity="%s"/>' % (f(rng.uniform(x0, x1)), f(rng.uniform(0, y1)), f2(rng.uniform(.6, big)), col, f2(rng.uniform(.3, .9)))
    return o


def vignette(film, a=.55, col='#000'):
    film.defs.append('<radialGradient id="vg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="%s" stop-opacity="0"/><stop offset="1" stop-color="%s" stop-opacity="%s"/></radialGradient>' % (col, col, a))
    film.post(lambda t: '<rect width="%d" height="%d" fill="url(#vg)"/>' % (W, H))


def bars(film, t0, t1, h=30, col='#000', tin=.5, tout=.5):
    def fn(t):
        if not t0 <= t < t1:
            return ''
        k = min(1, (t - t0) / tin, (t1 - t) / tout)
        hh = h * EASE['io'](max(0, k))
        return '<rect width="%d" height="%s" fill="%s"/><rect y="%s" width="%d" height="%s" fill="%s"/>' % (W, f(hh), col, f(H - hh), W, f(hh), col)
    film.post(fn)


def zoom_punch(cam, t, amt=.08, dur=.35, shake=.5):
    cam.bump(t, dur, z=cam.val('z', t) + amt)
    cam.bump(t, dur, tr=shake)


# ------------------------------------------------------------------ filters
def glitch(film, t0, t1, seed=1, strength=1.0, cols=('#fff', '#ff3b30', '#ffb300')):
    def fl(s, content, i):
        if not t0 <= s < t1:
            return content
        rng = random.Random(i * 31 + seed)
        if rng.random() < .25:
            return content
        gid = 'gl%d' % i
        o = '<g id="%s">%s</g>' % (gid, content)
        for j in range(rng.randint(3, 6)):
            y = rng.uniform(0, H - 20)
            h = rng.uniform(8, 70)
            dx = rng.choice((-1, 1)) * rng.uniform(10, 90) * strength
            o += '<clipPath id="gb%d_%d"><rect y="%s" width="%d" height="%s"/></clipPath><g clip-path="url(#gb%d_%d)"><use href="#%s" xlink:href="#%s" x="%s"/></g>' % (
                i, j, f(y), W, f(h), i, j, gid, gid, f(dx))
        for j in range(rng.randint(1, 3)):
            o += '<rect x="%s" y="%s" width="%s" height="%s" fill="%s" opacity="%s"/>' % (
                f(rng.uniform(0, W)), f(rng.uniform(0, H)), f(rng.uniform(40, 400)), f(rng.uniform(2, 9)), rng.choice(cols), f2(rng.uniform(.4, .9)))
        return o
    film.filter(fl)


def shatter(film, t_crack, t_fall, cx, cy, dur=1.5, seed=3, n=11, line='#fff'):
    """Cracks spread from (cx,cy) over the live scene, then the frozen last frame falls apart revealing what comes next."""
    rng = random.Random(seed)
    angs = sorted(rng.uniform(0, math.tau) for _ in range(n))
    radii = [0, 70, 170, 360, 1700]
    V = [[(cx + math.cos(a) * r * (1 + (rng.uniform(-.18, .18) if 0 < j < 4 else 0)), cy + math.sin(a) * r * (1 + (rng.uniform(-.18, .18) if 0 < j < 4 else 0)))
          for j, r in enumerate(radii)] for a in angs]
    shards = []
    for i in range(n):
        for j in range(4):
            a, b = V[i], V[(i + 1) % n]
            poly = [a[j], b[j], b[j + 1], a[j + 1]] if j else [a[0], b[1], a[1]]
            if j == 0:
                poly = [a[0], b[1], a[1]]
            ccx = sum(p[0] for p in poly) / len(poly)
            ccy = sum(p[1] for p in poly) / len(poly)
            ang = math.atan2(ccy - cy, ccx - cx)
            shards.append(dict(poly=poly, c=(ccx, ccy), vx=math.cos(ang) * rng.uniform(40, 160), vy=-rng.uniform(40, 200),
                               w=rng.uniform(-240, 240), dl=j * .045 + rng.random() * .06))
    key = 'sh%d' % seed
    state = {}
    for k, s in enumerate(shards):
        film.defs.append('<clipPath id="%s_%d"><path d="M%s Z"/></clipPath>' % (key, k, 'L'.join('%s %s' % (f(x), f(y)) for x, y in s['poly']).replace('L', 'L', 1)))
    cracks = []
    for i in range(n):
        j = rng.randint(2, 3)
        pts = [V[i][0], V[i][1], V[i][2]] + ([V[i][3]] if j == 3 else [])
        cracks.append(pts)
    rings = [[V[i][1] for i in range(n)] + [V[0][1]], [V[i][2] for i in range(n)] + [V[0][2]]]

    def fl(s, content, i):
        if s < t_crack:
            return content
        if s < t_fall:
            u = min(1, (s - t_crack) / max(.001, (t_fall - t_crack) * .55))
            o = content
            for pts in cracks:
                m = max(1, int(math.ceil(len(pts) * u + .001)))
                seg = pts[:m]
                d = 'M' + 'L'.join('%s %s' % (f(x), f(y)) for x, y in seg)
                o += '<path d="%s" stroke="#000" stroke-width="5" fill="none" opacity=".5"/><path d="%s" stroke="%s" stroke-width="2" fill="none"/>' % (d, d, line)
            if u > .4:
                for rg in rings[:1 if u < .8 else 2]:
                    d = 'M' + 'L'.join('%s %s' % (f(x), f(y)) for x, y in rg)
                    o += '<path d="%s" stroke="%s" stroke-width="1.6" fill="none" opacity=".8"/>' % (d, line)
            return o
        if s >= t_fall + dur:
            return content
        if 'snap' not in state:
            state['snap'] = 1
            film.defs.append('<g id="%s_snap">%s</g>' % (key, film.snapshot(t_fall - .01)))
        t = s - t_fall
        o = content
        for k, sh in enumerate(shards):
            u = max(0.0, t - sh['dl'])
            dy = sh['vy'] * u + 1500 * u * u * .5
            dx = sh['vx'] * u
            if u > 0 and dy > H + 600:
                continue
            op = 1 if t < dur * .7 else max(0, 1 - (t - dur * .7) / (dur * .3))
            o += '<g transform="translate(%s %s) rotate(%s %s %s)"%s><g clip-path="url(#%s_%d)"><use href="#%s_snap" xlink:href="#%s_snap"/></g></g>' % (
                f(dx), f(dy), f(sh['w'] * u), f(sh['c'][0]), f(sh['c'][1]), (' opacity="%s"' % f2(op)) if op < 1 else '', key, k, key, key)
        return o
    film.filter(fl)


# ------------------------------------------------------------------ props
def katana(L=84, blade='#e8e9ee', grip='#c92a2a', guard='#e8a317', w=3.4):
    return ('<path d="M0 -16V6" stroke="%s" stroke-width="5" stroke-linecap="round"/>'
            '<ellipse cy="7" rx="6" ry="2.4" fill="%s"/>'
            '<path d="M0 8V%s" stroke="%s" stroke-width="%s" stroke-linecap="round"/>'
            '<path d="M-.8 14V%s" stroke="#fff" stroke-width="1" opacity=".75" stroke-linecap="round"/>' % (grip, guard, f(L), blade, f(w), f(L - 8)))


def sheath(L=70, col='#2a2a30', band='#c92a2a'):
    return '<path d="M0 0L-%s 0" stroke="%s" stroke-width="5" stroke-linecap="round"/><path d="M-4 0v0" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % (f(L), col, band)


def staff(L=150, col='#6b4a33', cap='#c92a2a', off=.38):
    return ('<path d="M0 %s V%s" stroke="%s" stroke-width="5.5" stroke-linecap="round"/>'
            '<path d="M0 %s v10 M0 %s v-10" stroke="%s" stroke-width="6.5" stroke-linecap="round"/>' % (f(-L * off), f(L * (1 - off)), col, f(-L * off), f(L * (1 - off)), cap))


def shuriken(r=9, col='#e8e9ee'):
    d = ''
    for i in range(4):
        a = i * math.pi / 2
        d += 'M0 0L%s %sL%s %sZ' % (f(math.cos(a) * r), f(math.sin(a) * r), f(math.cos(a + .6) * r * .35), f(math.sin(a + .6) * r * .35))
    return '<path d="%s" fill="%s"/><circle r="1.8" fill="#111"/>' % (d, col)


def thrown(film, t0, t1, p0, p1, svg, spin=1200, arc=0, z=60):
    """A prop flying from p0 to p1 between t0 and t1, spinning."""
    def fn(t):
        if not t0 <= t < t1:
            return ''
        u = (t - t0) / (t1 - t0)
        x = p0[0] + (p1[0] - p0[0]) * u
        y = p0[1] + (p1[1] - p0[1]) * u - arc * 4 * u * (1 - u)
        return '<g transform="translate(%s %s) rotate(%s)">%s</g>' % (f(x), f(y), f(spin * (t - t0)), svg)
    film.add(fn, z)


def stalks(seed, n, x0, x1, col, w, h=900, joints='#000', jo=.3, y0=-60):
    rng = random.Random(seed)
    o = ''
    for i in range(n):
        x = x0 + (x1 - x0) * i / n + rng.uniform(-14, 14)
        ww = w * rng.uniform(.8, 1.2)
        o += '<rect x="%s" y="%s" width="%s" height="%d" fill="%s"/>' % (f(x), y0, f(ww), h, col)
        if joints:
            for y in range(rng.randint(10, 60), h, rng.randint(70, 100)):
                o += '<rect x="%s" y="%d" width="%s" height="4" fill="%s" opacity="%s"/>' % (f(x - 1), y, f(ww + 2), joints, f2(jo))
    return o


# ------------------------------------------------------------------ preview
def contact_sheet(film, out_png, n=12, cols=4, t0=0.0, t1=None):
    """Render n stills across the film with resvg and montage them. Used while authoring."""
    import subprocess, tempfile
    film.prepare()
    d = tempfile.mkdtemp()
    t1 = t1 if t1 is not None else film.out
    idx = [min(film.N - 1, int((t0 + (t1 - t0) * k / (n - 1)) * FPS)) for k in range(n)]
    for k, i in enumerate(idx):
        open('%s/f%02d.svg' % (d, k), 'w').write(film.still(i))
    bad = []
    for k in range(len(idx)):
        r = subprocess.run(['node', '/tmp/r1.js', '%s/f%02d.svg' % (d, k), '%s/f%02d.png' % (d, k)], capture_output=True, text=True)
        if 'panicked' in r.stderr:
            bad.append(k)
            subprocess.run('convert -size 500x210 xc:red %s/f%02d.png' % (d, k), shell=True)
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    rows = []
    for r0 in range(0, len(idx), cols):
        fs = ' '.join('%s/f%02d.png' % (d, k) for k in range(r0, min(len(idx), r0 + cols)))
        subprocess.run('convert %s -bordercolor "#555" -border 3 +append %s/row%d.png' % (fs, d, r0), shell=True, check=True)
        rows.append('%s/row%d.png' % (d, r0))
    subprocess.run('convert %s -append %s' % (' '.join(rows), out_png), shell=True, check=True)
    if bad:
        print('resvg panics at frames', [(k, idx[k]) for k in bad])
    return [round(film.story(i / film.N * film.out), 2) for i in idx]
