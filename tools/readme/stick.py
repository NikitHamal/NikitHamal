"""Stick figure rig and film helpers for the README stories.

SMIL only, so GitHub renders it inside <img>. Everything is keyed on one master
loop of D seconds. A story is a few scenes (hard cuts), each with its own camera.
"""
from common import A, AD, EASE, SANS, f, esc, ft, windows, wordmark, svg

W, H = 1000, 420
BAR = 30
GROUND = 332
LEG = 50  # hip height above the ground for a standing figure at scale 1

THEMES = {
    'light': dict(bg='#f4f1ea', ink='#18181b', mute='#8d8a82', soft='#e2ded3', line='#cfcabd', bar='#18181b'),
    'dark': dict(bg='#111113', ink='#f1efe9', mute='#7a776f', soft='#1f1f23', line='#34343a', bar='#000000'),
}


def pal(theme, acc_light, acc_dark):
    t = dict(THEMES[theme])
    t['acc'] = acc_light if theme == 'light' else acc_dark
    t['name'] = theme
    return t


def xy(v):
    if isinstance(v, (tuple, list)):
        return '%s %s' % (f(v[0]), f(v[1]))
    return str(v)


def key(kf, D):
    """Sort keyframes and nudge duplicate times so SMIL accepts them."""
    kf = sorted(kf, key=lambda k: k[0])
    out = []
    for k in kf:
        k = list(k)
        if out and k[0] <= out[-1][0]:
            k[0] = out[-1][0] + 0.002
        out.append(tuple(k))
    return [k for k in out if k[0] <= D]


class Fig:
    """A stick figure. Origin is the hip. Angles are degrees, positive swings forward
    (the way the figure faces); knees bend backward when positive."""
    TORSO, HEAD, UA, FA, TH, SH = 34, 12, 20, 19, 25, 25
    NEU = dict(head=0, la=-10, lf=10, ra=12, rf=10, ll=-5, lk=2, rl=6, rk=2)
    JOINTS = ('head', 'la', 'lf', 'ra', 'rf', 'll', 'lk', 'rl', 'rk')

    def __init__(self, D, color, th, sw=5, k=1.0, scarf=False, face=1, at=(0, 0), rprop=''):
        self.rprop = rprop
        self.D, self.c, self.sw, self.k, self.scarf, self.th = D, color, sw, k, scarf, th
        self.pos = [(0, xy(at), 'io')]
        self.lean = [(0, 0, 'io')]
        self.flip = [(0, face)]
        self.j = {n: [(0, self.NEU[n], 'io')] for n in self.JOINTS}
        self.cur = dict(x=at[0], y=at[1], lean=0, **{n: self.j[n][0][1] for n in self.JOINTS})
        self.op = None

    def pose(self, t, ease='io', pe=None, x=None, y=None, lean=None, flip=None, **joints):
        pe = pe or ease
        c = self.cur
        if x is not None:
            c['x'] = x
        if y is not None:
            c['y'] = y
        self.pos.append((t, xy((c['x'], c['y'])), pe))
        if lean is not None:
            c['lean'] = lean
        self.lean.append((t, c['lean'], ease))
        if flip is not None:
            self.flip.append((t, flip))
        for n in self.JOINTS:
            if n in joints:
                c[n] = joints[n]
            self.j[n].append((t, c[n], ease))
        return self

    def hold(self, t):
        return self.pose(t)

    def sit(self, t, ease='io', **kw):
        kw.setdefault('ll', 88)
        kw.setdefault('rl', 84)
        kw.setdefault('lk', 88)
        kw.setdefault('rk', 90)
        return self.pose(t, ease, **kw)

    def stand(self, t, ease='io', **kw):
        base = dict(self.NEU, lean=0)
        base.update(kw)
        return self.pose(t, ease, **base)

    def locomote(self, t0, t1, x0, x1, y, amp=32, period=0.7, lean=5, bend=45, arm=0.85, bob=3, elbow=30, loop=False, hold=None):
        """Run or walk from x0 to x1 over [t0, t1]; ends at neutral."""
        import math
        n = max(2, int(round((t1 - t0) / (period / 8.0))))
        for i in range(n + 1):
            t = t0 + (t1 - t0) * i / n
            ph = 2 * math.pi * (t - t0) / period
            s, cph = math.sin(ph), math.cos(ph)
            x = x0 + (x1 - x0) * i / n
            hy = y + bob * (1 - abs(math.cos(ph))) - bob * 0.5
            taper = 1 if (i < n or loop) else 0
            N = self.NEU
            kw = dict(ll=N['ll'] * (1 - taper) + amp * s * taper, rl=N['rl'] * (1 - taper) - amp * s * taper,
                      lk=N['lk'] * (1 - taper) + bend * max(0, cph) * taper, rk=N['rk'] * (1 - taper) + bend * max(0, -cph) * taper,
                      la=N['la'] * (1 - taper) - amp * arm * s * taper, ra=N['ra'] * (1 - taper) + amp * arm * s * taper,
                      lf=N['lf'] * (1 - taper) + (elbow + 8) * taper, rf=N['rf'] * (1 - taper) + (elbow + 8) * taper, head=0)
            kw.update(hold or {})
            self.pose(t, 'lin', x=x, y=hy if taper else y, lean=lean * taper, **kw)
        return self

    def jump(self, t0, t1, x0, x1, y, h=60, **kw):
        """Ballistic hop with a tuck, from t0 to t1."""
        n = 10
        for i in range(n + 1):
            u = i / n
            yy = y - 4 * h * u * (1 - u)
            tuck = 4 * u * (1 - u)
            self.pose(t0 + (t1 - t0) * u, 'lin', x=x0 + (x1 - x0) * u, y=yy, lean=8 * tuck,
                      ll=40 * tuck, rl=20 * tuck, lk=70 * tuck, rk=50 * tuck,
                      la=-150 * tuck - 10, ra=-140 * tuck + 12, lf=20, rf=20, head=0)
        return self

    def render(self):
        D, c, sw, k = self.D, self.c, self.sw, self.k
        st = 'stroke="%s" stroke-width="%s" stroke-linecap="round" fill="none"' % (c, sw)

        def rot(name, sign, inner, px, py):
            kf = [(t, f(v * sign), e) for t, v, e in key(self.j[name], D)]
            return ('<g transform="translate(%s,%s)"><g>%s%s</g></g>' %
                    (f(px), f(py), A('transform', kf, D, tt='rotate'), inner))

        def limb(name, sign, ua, fa, sub, px, py, prop=''):
            fore = sub
            inner = ('<path d="M0 0V%s" %s/>' % (ua, st) +
                     '<g transform="translate(0,%s)">%s</g>' % (ua, rot(fore[0], fore[1], '<path d="M0 0V%s" %s/>%s' % (fa, st, ('<g transform="translate(0,%s)">%s</g>' % (fa, prop)) if prop else ''), 0, 0)))
            return rot(name, sign, inner, px, py)

        head = rot('head', 1, '<circle cx="0" cy="%s" r="%s" fill="%s"/>' % (-(self.HEAD + 2), self.HEAD, c), 0, -self.TORSO)
        scarf = ''
        if self.scarf:
            a = 'M0 %s Q-10 %s -17 %s' % (-self.TORSO + 3, -self.TORSO + 1, -self.TORSO + 10)
            b = 'M0 %s Q-9 %s -19 %s' % (-self.TORSO + 3, -self.TORSO + 9, -self.TORSO + 3)
            scarf = ('<path d="%s" stroke="%s" stroke-width="%s" stroke-linecap="round" fill="none">'
                     '<animate attributeName="d" dur="0.9s" repeatCount="indefinite" values="%s;%s;%s" calcMode="spline" keyTimes="0;.5;1" keySplines="%s;%s"/></path>'
                     % (a, self.th['acc'], sw + 1.5, a, b, a, EASE['soft'], EASE['soft']))
        torso = '<path d="M0 0V%s" %s/>' % (-self.TORSO, st)
        la = limb('la', -1, self.UA, self.FA, ('lf', -1), 0, -self.TORSO + 5)
        ra = limb('ra', -1, self.UA, self.FA, ('rf', -1), 0, -self.TORSO + 5, self.rprop)
        ll = limb('ll', -1, self.TH, self.SH, ('lk', 1), 0, 0)
        rl = limb('rl', -1, self.TH, self.SH, ('rk', 1), 0, 0)
        # far limbs first (slightly muted), near limbs on top
        far = '<g opacity=".55">%s%s</g>' % (rl, la)
        body = far + torso + head + scarf + ll + ra
        lean = '<g>%s%s</g>' % (A('transform', [(t, f(v), e) for t, v, e in key(self.lean, D)], D, tt='rotate'), body)
        scl = '<g transform="scale(%s)">%s</g>' % (f(k), lean)
        fl = key(self.flip, D)
        flip = '<g>%s%s</g>' % (AD('transform', [(t, '%s 1' % v) for t, v in fl], D, tt='scale'), scl)
        pos = '<g>%s%s</g>' % (A('transform', key(self.pos, D), D, tt='translate'), flip)
        if self.op:
            return '<g opacity="0">%s%s</g>' % (A('opacity', self.op, D, 'lin'), pos)
        return pos


def _sc(v):
    return '%s %s' % (f(v), f(v)) if isinstance(v, (int, float)) else xy(v)


def _kf(D, kf, conv):
    return [((a[0], conv(a[1])) + tuple(a[2:])) for a in key(kf, D)]


def obj(D, inner, pos=None, rot=None, sc=None, op=None, x=0, y=0, ease='io'):
    """Animated prop. Keyframes are (t, value[, ease]); pos values may be (x, y)."""
    s = inner
    if sc:
        s = '<g>%s%s</g>' % (A('transform', _kf(D, sc, _sc), D, ease, tt='scale'), s)
    if rot:
        s = '<g>%s%s</g>' % (A('transform', _kf(D, rot, f), D, ease, tt='rotate'), s)
    if pos:
        s = '<g>%s%s</g>' % (A('transform', _kf(D, pos, xy), D, ease, tt='translate'), s)
    else:
        s = '<g transform="translate(%s,%s)">%s</g>' % (f(x), f(y), s)
    if op:
        s = '<g opacity="0">%s%s</g>' % (A('opacity', key(op, D), D, 'lin'), s)
    return s


def show(D, inner, spans, fade=0.12):
    """Visible only inside the (t0, t1) spans."""
    return '<g opacity="0">%s%s</g>' % (A('opacity', windows(spans, D, fade), D, 'lin'), inner)


def grow(D, inner, t0, t1, ox=0, oy=0, axis='x', ease='out'):
    """Scale from 0 to 1 along one axis between t0 and t1, then stay."""
    z = '0 1' if axis == 'x' else '1 0'
    return ('<g transform="translate(%s,%s)"><g>%s<g transform="translate(%s,%s)">%s</g></g></g>'
            % (f(ox), f(oy), A('transform', [(0, z), (t0, z), (t1, '1 1', ease)], D, tt='scale'), f(-ox), f(-oy), inner))


def pop(D, inner, t0, ox=0, oy=0, dur=0.35):
    return ('<g transform="translate(%s,%s)"><g>%s<g transform="translate(%s,%s)">%s</g></g></g>'
            % (f(ox), f(oy), A('transform', [(0, '0 0'), (t0, '0 0'), (t0 + dur * 0.6, '1.12 1.12', 'out'), (t0 + dur, '1 1', 'io')], D, tt='scale'), f(-ox), f(-oy), inner))


def ring(D, cx, cy, t0, color, r1=60, dur=0.9, sw=3):
    return ('<circle cx="%s" cy="%s" r="2" fill="none" stroke="%s" stroke-width="%s" opacity="0">%s%s</circle>'
            % (f(cx), f(cy), color, sw, A('r', [(0, 2), (t0, 2), (t0 + dur, r1, 'out')], D),
               A('opacity', [(0, 0), (t0, 0), (t0 + 0.01, 0.9), (t0 + dur, 0)], D, 'lin')))


def camera(D, inner, pan=None, zoom=None, cx=W / 2, cy=H / 2):
    """pan: [(t, (px, py))] the world point under the screen centre; zoom: [(t, z)]."""
    s = inner
    if pan:
        s = '<g>%s%s</g>' % (A('transform', _kf(D, pan, lambda v: xy((-v[0], -v[1]))), D, 'io', tt='translate'), s)
    else:
        s = '<g transform="translate(%s,%s)">%s</g>' % (f(-cx), f(-cy), s)
    if zoom:
        s = '<g>%s%s</g>' % (A('transform', _kf(D, zoom, _sc), D, 'io', tt='scale'), s)
    return '<g transform="translate(%s,%s)">%s</g>' % (f(cx), f(cy), s)


def ground(th, x0=-400, x1=1400, y=GROUND, dash=None):
    return '<path d="M%s %sH%s" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % (x0, y, x1, th['line'])


def title_card(D, th, t0, t1=None, y=236, hgt=84, sw=8):
    """The name, drawn on stroke by stroke at t0 and held to the end of the loop."""
    t1 = t1 or D - 0.6
    wm, w = wordmark('NIKIT HAMAL', 500, y, hgt, th['ink'], sw, gap=1.5, anchor='middle', draw=(D, t0, 0.7, 0.13, None, 0))
    return wm


def frame(D, th, scenes, defs='', title='', desc=''):
    """Assemble scenes, letterbox and a thin progress line."""
    body = ['<rect width="%d" height="%d" fill="%s"/>' % (W, H, th['bg'])]
    body += scenes
    body.append('<rect width="%d" height="%d" fill="%s"/><rect y="%d" width="%d" height="%d" fill="%s"/>' % (W, BAR, th['bar'], H - BAR, W, BAR, th['bar']))
    body.append('<rect y="%d" width="%d" height="3" fill="%s" transform="scale(0 1)">%s</rect>' % (H - 3, W, th['acc'], A('transform', [(0, '0 1'), (D, '1 1')], D, 'lin', tt='scale')))
    return svg(W, H, ''.join(body), defs, title, desc)


def scene(D, th, t0, t1, inner, cam=None, fade=0.1, clip=True):
    """One shot: visible between t0 and t1, clipped to the letterboxed frame."""
    cid = 'c%d' % int(t0 * 100)
    cl = '<clipPath id="%s"><rect y="%d" width="%d" height="%d"/></clipPath>' % (cid, BAR, W, H - 2 * BAR)
    inner = '<g clip-path="url(#%s)">%s</g>' % (cid, inner)
    return cl + show(D, inner, [(t0, t1)], fade)


# ---------------------------------------------------------------- strip
SKILLS = ['Kotlin', 'Jetpack Compose', 'Material 3', 'Django', 'Python', 'SvelteKit', 'Firebase', 'Flutter',
          'TypeScript', 'JavaScript', 'Tailwind', 'MySQL', 'Redis', 'Git']


def strip(th):
    """A small stick figure runs on the spot while the skill labels roll past."""
    from common import marquee, text_w
    SW, SH = 1000, 96
    DD = 36.0
    items = []
    for sk in SKILLS:
        w = max(110, text_w(sk, 17) + 56)
        fr = ('<text x="%s" y="50" text-anchor="middle" font-family="%s" font-size="17" font-weight="600" fill="%s">%s</text>'
              % (f(w / 2), SANS, th['ink'], esc(sk)))
        items.append((w, fr))
    m, total = marquee(items, DD)
    fig = Fig(3.6, th["acc"], th, sw=4, k=0.5, scarf=True, at=(70, 62))
    fig.locomote(0, 3.6, 70, 70, 62, amp=34, period=0.6, lean=8, bend=50, bob=2, loop=True)
    cut = '<rect width="%d" height="%d" fill="%s"/>' % (SW, SH, th['bg'])
    fade_l = '<rect width="130" height="%d" fill="%s"/>' % (SH, th['bg'])
    body = (cut + '<g transform="translate(130,0)">%s</g>' % m + fade_l +
            '<path d="M0 90H%d" stroke="%s" stroke-width="2"/>' % (SW, th['line']) +
            '<g transform="translate(0,2)">%s</g>' % fig.render())
    return svg(SW, SH, body, '', 'Skills')


def arc(t0, t1, p0, p1, h, n=10):
    """Ballistic keyframes from p0 to p1 with apex height h."""
    out = []
    for i in range(n + 1):
        u = i / n
        out.append((t0 + (t1 - t0) * u, (p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u - 4 * h * u * (1 - u)), 'lin'))
    return out


def lines_of_code(D, th, x, y, t0, rows, step=0.35, h=7, gap=6):
    """Code-like bars that grow in one after another."""
    out = []
    for i, (ind, w, accent) in enumerate(rows):
        a = t0 + i * step
        r = '<rect x="%s" y="%s" width="%s" height="%s" rx="3" fill="%s"/>' % (f(x + ind), f(y + i * (h + gap)), f(w), h, th['acc'] if accent else th['ink'])
        out.append(grow(D, r, a, a + step * 0.9, ox=x + ind, oy=y + i * (h + gap)))
    return ''.join(out)


def bug(D, th, pos, rot=None, flip=1, k=1.0, wig=0.18, color=None):
    """A beetle drawn heading right at the origin (its belly line)."""
    c = color or th['acc']
    d1 = 'M-8 6l-5 9M0 7v10M8 6l5 9'
    d2 = 'M-8 6l-10 5M0 7l5 9M8 6l-2 10'
    legs = ('<path d="%s" stroke="%s" stroke-width="3" stroke-linecap="round" fill="none">'
            '<animate attributeName="d" dur="%ss" repeatCount="indefinite" values="%s;%s;%s"/></path>' % (d1, c, wig, d1, d2, d1))
    body = ('<ellipse rx="15" ry="10" fill="%s"/><circle cx="16" cy="-1" r="7" fill="%s"/><circle cx="19" cy="-3" r="1.8" fill="%s"/>'
            '<path d="M20 -7q6 -9 13 -7M21 -3q9 -5 14 -1" stroke="%s" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
            '<path d="M0 -10V10" stroke="%s" stroke-width="2" opacity=".5"/>'
            '<circle cx="-6" cy="-3" r="2.2" fill="%s"/><circle cx="6" cy="3" r="2.2" fill="%s"/>' % (c, c, th['bg'], c, th['bg'], th['bg'], th['bg']))
    inner = '<g transform="scale(%s %s)">%s%s</g>' % (f(k * flip), f(k), legs, body)
    return obj(D, inner, pos=pos, rot=rot, ease='lin')


def city(D, th, t0, t1, speed=250, y=GROUND):
    """Soft blocks sliding left behind the action, for a sense of running."""
    import random
    r = random.Random(4)
    blocks = []
    x = 0
    while x < 1000:
        w = r.choice([70, 90, 110, 60])
        h = r.choice([60, 100, 140, 80])
        blocks.append('<rect x="%d" y="%d" width="%d" height="%d" rx="6" fill="%s"/>' % (x, y - h, w - 10, h, th['soft']))
        x += w
    one = ''.join(blocks)
    dur = 1000.0 / speed
    two = one + '<g transform="translate(1000,0)">%s</g>' % one
    back = '<g>%s%s</g>' % (A('transform', [(0, '0 0'), (dur, '-1000 0')], dur, 'lin', tt='translate'), two)
    dd = 86.0 / 520.0
    dash = ('<g><path d="M0 %d H2200" stroke="%s" stroke-width="3" stroke-dasharray="46 40"/>%s</g>'
            % (y + 14, th['line'], A('transform', [(0, '0 0'), (dd, '-86 0')], dd, 'lin', tt='translate')))
    return back + '<path d="M0 %d H1000" stroke="%s" stroke-width="3"/>' % (y, th['line']) + dash
