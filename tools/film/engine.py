"""Film engine. Frame-sampled SVG movies that play in a GitHub <img> with no script.

Every frame is drawn by Python, so anything is possible: skeleton actors with correct
facing, gait phase locked to distance travelled (no foot sliding), cameras with parallax,
slow motion and hit-stop, impact frames, glitch, and a screen that really shatters.
Frames are laid out in a strip and stepped with discrete SMIL transforms (one animation
per second of film), so runtime cost stays low.
"""
import math
import random
from bisect import bisect_left

W, H, FPS = 1000, 420, 24
CH = 24  # frames per strip chunk


def f(v):
    s = '%.1f' % v
    if s.endswith('.0'):
        s = s[:-2]
    return '0' if s == '-0' else s


def f2(v):
    s = ('%.2f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


# ------------------------------------------------------------------ easing
def _back(u, c=2.2):
    return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2


def _elastic(u):
    if u in (0, 1):
        return u
    return 2 ** (-9 * u) * math.sin((u * 10 - .75) * (2 * math.pi) / 3) + 1


def _bounce(u):
    n, d = 7.5625, 2.75
    if u < 1 / d: return n * u * u
    if u < 2 / d: u -= 1.5 / d; return n * u * u + .75
    if u < 2.5 / d: u -= 2.25 / d; return n * u * u + .9375
    u -= 2.625 / d; return n * u * u + .984375


EASE = {
    'lin': lambda u: u,
    'io': lambda u: u * u * (3 - 2 * u),
    'io3': lambda u: 4 * u ** 3 if u < .5 else 1 - (-2 * u + 2) ** 3 / 2,
    'out': lambda u: 1 - (1 - u) ** 3,
    'out5': lambda u: 1 - (1 - u) ** 5,
    'in': lambda u: u ** 3,
    'in2': lambda u: u * u,
    'back': _back,
    'elastic': _elastic,
    'bounce': _bounce,
    'hold': lambda u: 0 if u < 1 else 1,
}


# ------------------------------------------------------------------ tracks
class Track:
    """Named scalar channels with eased keyframes. Author chronologically with to()."""

    def __init__(self, **init):
        self.k = {n: [(0.0, float(v), 'lin')] for n, v in init.items()}
        self._t = {n: [0.0] for n in init}

    def val(self, n, t):
        ks = self.k[n]
        if t <= ks[0][0]:
            return ks[0][1]
        if t >= ks[-1][0]:
            return ks[-1][1]
        i = bisect_left(self._t[n], t)
        t0, v0, _ = ks[i - 1]
        t1, v1, e = ks[i]
        u = (t - t0) / (t1 - t0) if t1 > t0 else 1.0
        return v0 + (v1 - v0) * EASE[e](u)

    def to(self, t, dur=0.3, ease='io', **vals):
        for n, v in vals.items():
            if n not in self.k:
                raise KeyError(n)
            cur = self.val(n, t)
            ks = [k for k in self.k[n] if k[0] < t]
            if not ks or ks[-1][0] < t:
                ks.append((t, cur, 'lin'))
            ks.append((t + max(dur, 0.001), float(v), ease))
            self.k[n] = ks
            self._t[n] = [k[0] for k in ks]
        return self

    def set(self, t, **vals):
        return self.to(t, 0.001, 'lin', **vals)

    def at(self, t):
        return {n: self.val(n, t) for n in self.k}

    def bump(self, t, dur, ease_in='out', ease_out='io', **vals):
        back = {n: self.val(n, t) for n in vals}
        self.to(t, dur * .4, ease_in, **vals)
        self.to(t + dur * .4, dur * .6, ease_out, **back)
        return self


# ------------------------------------------------------------------ camera
class Cam(Track):
    def __init__(self, cx=W / 2, cy=H / 2, z=1.0):
        super().__init__(cx=cx, cy=cy, z=z, rot=0, tr=0)

    def tf(self, t, p=1.0):
        v = self.at(t)
        z = 1 + (v['z'] - 1) * p
        cx = W / 2 + (v['cx'] - W / 2) * p
        cy = H / 2 + (v['cy'] - H / 2) * p
        q = round(t * FPS)
        a = v['tr']
        sx = a * a * 26 * (math.sin(q * 2.9) + .6 * math.sin(q * 5.3 + 1)) * (.4 + .6 * p)
        sy = a * a * 20 * (math.sin(q * 3.7 + 2) + .6 * math.sin(q * 6.1)) * (.4 + .6 * p)
        sr = a * a * 1.6 * math.sin(q * 4.1) * p
        r = v['rot'] * p + sr
        return 'translate(%s %s) rotate(%s) scale(%s) translate(%s %s)' % (f(W / 2 + sx), f(H / 2 + sy), f(r), f2(z), f(-cx), f(-cy))

    def follow(self, actor, t0, t1, ox=0.0, oy=None, lag=.3, y=None):
        """Bake a smoothed follow of an actor between t0 and t1."""
        cx = self.val('cx', t0)
        cy = self.val('cy', t0)
        n = max(1, int(round((t1 - t0) * FPS)))
        dt = (t1 - t0) / n
        a = 1 - math.exp(-dt / lag)
        for i in range(1, n + 1):
            t = t0 + dt * i
            px, py = actor.pos(t)
            cx += (px + ox - cx) * a
            if oy is not None:
                cy += (py + oy - cy) * a
            self.to(t - dt, dt, 'lin', cx=cx, **({'cy': cy} if oy is not None else {}))
        return self


# ------------------------------------------------------------------ actors
POSE = dict(
    stand=dict(lean=0, head=0, la=-6, le=12, ra=6, re=12, ll=-4, lk=4, rl=5, rk=4, spin=0),
    guard=dict(lean=8, head=0, la=58, le=70, ra=74, re=52, ll=-30, lk=28, rl=40, rk=44, spin=0),
    crouch=dict(lean=26, head=-8, la=-30, le=30, ra=40, re=60, ll=-24, lk=110, rl=72, rk=116, spin=0),
    sit=dict(lean=0, head=0, la=26, le=100, ra=34, re=96, ll=72, lk=152, rl=84, rk=150, spin=0),
    lunge=dict(lean=24, head=-6, la=-40, le=24, ra=92, re=0, ll=-64, lk=4, rl=78, rk=22, spin=0),
    kick=dict(lean=-24, head=6, la=-70, le=30, ra=60, re=40, ll=-4, lk=6, rl=96, rk=4, spin=0),
    sidekick=dict(lean=-34, head=4, la=-80, le=20, ra=70, re=30, ll=-6, lk=8, rl=92, rk=2, spin=0),
    punch=dict(lean=16, head=-4, la=34, le=122, ra=92, re=0, ll=-34, lk=22, rl=46, rk=52, spin=0),
    chamber=dict(lean=8, head=0, la=60, le=120, ra=30, re=130, ll=-30, lk=22, rl=44, rk=50, spin=0),
    tuck=dict(lean=10, head=0, la=70, le=40, ra=84, re=40, ll=92, lk=116, rl=100, rk=118, spin=0),
    air=dict(lean=-6, head=0, la=120, le=20, ra=140, re=30, ll=-40, lk=60, rl=50, rk=70, spin=0),
    stagger=dict(lean=-20, head=-12, la=-70, le=26, ra=-46, re=30, ll=-18, lk=14, rl=14, rk=24, spin=0),
    down=dict(lean=-88, head=0, la=-110, le=10, ra=-70, re=10, ll=86, lk=2, rl=84, rk=2, spin=0),
    cheer=dict(lean=-4, head=-6, la=150, le=14, ra=160, re=10, ll=-8, lk=6, rl=8, rk=6, spin=0),
    shrug=dict(lean=0, head=8, la=40, le=110, ra=46, re=100, ll=-4, lk=4, rl=5, rk=4, spin=0),
    point=dict(lean=4, head=0, la=-6, le=14, ra=90, re=0, ll=-6, lk=4, rl=8, rk=4, spin=0),
    cower=dict(lean=30, head=14, la=90, le=120, ra=100, re=120, ll=-18, lk=60, rl=34, rk=70, spin=0),
    wind=dict(lean=-12, head=0, la=-30, le=30, ra=-120, re=30, ll=-34, lk=24, rl=36, rk=34, spin=0),
)

GAIT = dict(
    walk=dict(A=26, K=42, K0=6, arm=22, elb=18, lean=3, air=0, st=.9),
    jog=dict(A=40, K=80, K0=14, arm=48, elb=70, lean=9, air=3, st=.85),
    run=dict(A=56, K=104, K0=20, arm=72, elb=86, lean=15, air=8, st=.8),
    sprint=dict(A=64, K=118, K0=24, arm=84, elb=92, lean=24, air=12, st=.78),
)


class Actor(Track):
    DEF = dict(x=0, air=0, lean=0, head=0, la=-6, le=12, ra=6, re=12, ll=-4, lk=4, rl=5, rk=4,
               face=1, eye=1, brow=0, mouth=0, sc=1, spin=0, wr=0, wl=0, o=1, hip=0)
    TORSO, HEADR, UA, FA, TH, SH = 30, 10.5, 17, 16, 24, 24

    def __init__(self, c='#f1ede4', e='#141417', cf=None, gy=360, x=0, k=1.0, sw=6.0, face=1, band=None,
                 seed=1, **init):
        d = dict(self.DEF)
        d.update(init)
        d['x'], d['face'] = x, face
        super().__init__(**d)
        self.c, self.e, self.cf, self.kk, self.sw, self.band, self.seed = c, e, cf or c, k, sw, band, seed
        self.gy = Track(g=gy)
        self.cyc, self.jumps, self.props, self.wears, self.ghosts, self.trails, self.warn, self.crowns = [], [], [], [], [], [], [], []
        self._cache = {}
        self.hidden = []
        rng = random.Random(seed)
        self.blinks = [1.0 + rng.random() * 2.5 + i * 3.2 for i in range(40)]

    # ---- authoring
    def pose(self, t, dur, name, ease='io', **over):
        d = dict(POSE[name])
        d.update(over)
        return self.to(t, dur, ease, **d)

    def cycle(self, t0, t1, kind='run', ramp=.16, amp=1.0, period=None, **over):
        g = dict(GAIT[kind])
        g.update(over)
        self.cyc.append(dict(a=t0, b=t1, g=g, ramp=ramp, amp=amp, period=period, x0=self.val('x', t0), kind=kind))
        return self

    def jump(self, t0, t1, h):
        self.jumps.append((t0, t1, h))
        return self

    def hold(self, svg, side='r', spans=None, tip=None, trail=None, behind=False, rot=0):
        """Attach a prop to a hand. Prop origin is the grip, +y runs along the forearm."""
        self.props.append(dict(svg=svg, side=side, spans=spans, tip=tip, trail=trail, behind=behind, rot=rot))
        return self

    def wear(self, svg, spans=None, x=0, y=0, rot=0):
        self.wears.append(dict(svg=svg, spans=spans, x=x, y=y, rot=rot))
        return self

    def crown(self, svg, spans=None, x=0, y=0):
        """Head accessory (hat, horns). Origin is the head centre, drawn for a figure facing right."""
        self.crowns.append(dict(svg=svg, spans=spans, x=x, y=y))
        return self

    def ghost(self, t0, t1, n=3, dt=.045, op=.35):
        self.ghosts.append((t0, t1, n, dt, op))
        return self

    def hide(self, t0, t1):
        self.hidden.append((t0, t1))
        return self

    # ---- evaluation
    def eval(self, t):
        v = self.at(t)
        for c in self.cyc:
            if c['a'] - 1e-9 <= t <= c['b'] + 1e-9:
                w = max(0.0, min(1.0, (t - c['a']) / c['ramp'], (c['b'] - t) / c['ramp']))
                w = w * w * (3 - 2 * w) * c['amp']
                g = c['g']
                k = self.kk * v['sc']
                L = (self.TH + self.SH) * k
                stride = 4 * L * math.sin(math.radians(g['A'])) * g['st']
                if c['period']:
                    ph = 2 * math.pi * (t - c['a']) / c['period']
                else:
                    ph = 2 * math.pi * (self.val('x', t) - c['x0']) * v['face'] / stride
                    # facing lint: moving against facing during a gait
                    dx = (self.val('x', t + .02) - self.val('x', t - .02)) * v['face']
                    if dx < -1.5 and w > .5:
                        self.warn.append((round(t, 2), c['kind']))
                s, co = math.sin(ph), math.cos(ph)
                A, K, K0, arm, elb = g['A'], g['K'], g['K0'], g['arm'], g['elb']
                tgt = dict(
                    rl=A * s, ll=-A * s,
                    rk=K0 + K * max(0, co), lk=K0 + K * max(0, -co),
                    ra=-arm * s + arm * .15, la=arm * s + arm * .15,
                    re=elb + elb * .25 * max(0, co), le=elb + elb * .25 * max(0, -co),
                    lean=g['lean'], head=-g['lean'] * .5, air=g['air'] * abs(s) ** .8,
                )
                for n, x in tgt.items():
                    v[n] = v[n] * (1 - w) + x * w
        for a, b, h in self.jumps:
            if a <= t <= b:
                u = (t - a) / (b - a)
                v['air'] += h * 4 * u * (1 - u)
        return v

    def fk(self, v):
        k = self.kk * v['sc']
        fc = v['face']
        T, HR, UA, FA, TH, SH = [q * k for q in (self.TORSO, self.HEADR, self.UA, self.FA, self.TH, self.SH)]
        Lr = math.radians(v['lean'])
        dn = lambda a, ln: (math.sin(math.radians(a)) * ln * fc, math.cos(math.radians(a)) * ln)
        neck = (math.sin(Lr) * T * fc, -math.cos(Lr) * T)
        sh = (neck[0] * .93, neck[1] * .93)
        hd = math.radians(v['lean'] + v['head'])
        hc = (neck[0] + math.sin(hd) * (HR + 2) * fc, neck[1] - math.cos(hd) * (HR + 2))
        P = dict(hip=(0.0, 0.0), neck=neck, sh=sh, head=hc)
        for s in 'lr':
            ua, el = v[s + 'a'], v[s + 'e']
            d1, d2 = dn(ua, UA), dn(ua + el, FA)
            P[s + 'el'] = (sh[0] + d1[0], sh[1] + d1[1])
            P[s + 'ha'] = (P[s + 'el'][0] + d2[0], P[s + 'el'][1] + d2[1])
            th, kn = v[s + 'l'], v[s + 'k']
            d3, d4 = dn(th, TH), dn(th - kn, SH)
            P[s + 'kn'] = d3
            P[s + 'an'] = (d3[0] + d4[0], d3[1] + d4[1])
            sa = math.radians(th - kn)
            # foot points forward of the shin
            P[s + 'to'] = (P[s + 'an'][0] + math.cos(sa) * 7 * k * fc, P[s + 'an'][1] - math.sin(sa) * 7 * k * fc * fc)
        sp = math.radians(v['spin'] * fc)
        if abs(sp) > 1e-6:
            cs, sn = math.cos(sp), math.sin(sp)
            for n in P:
                x, y = P[n]
                P[n] = (x * cs - y * sn, x * sn + y * cs)
        P['_ymax'] = max(P[n][1] for n in ('lan', 'ran', 'lkn', 'rkn', 'hip', 'lto', 'rto', 'lha', 'rha', 'neck')) 
        P['_ymax'] = max(P['_ymax'], hc[1] + HR)
        return P

    def frame(self, t):
        key = round(t * 4000)
        r = self._cache.get(key)
        if r:
            return r
        v = self.eval(t)
        P = self.fk(v)
        gy = self.gy.val('g', t)
        ox, oy = v['x'], gy - P['_ymax'] - v['air'] + v['hip']
        r = (v, P, (ox, oy))
        if len(self._cache) > 4000:
            self._cache.clear()
        self._cache[key] = r
        return r

    def w(self, t, n):
        v, P, (ox, oy) = self.frame(t)
        return (P[n][0] + ox, P[n][1] + oy)

    def pos(self, t):
        return self.w(t, 'hip')

    def center(self, t):
        a, b = self.w(t, 'hip'), self.w(t, 'head')
        return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)

    def hand(self, t, side='r'):
        v, P, (ox, oy) = self.frame(t)
        el, ha = self.w(t, side + 'el'), self.w(t, side + 'ha')
        ang = math.degrees(math.atan2(ha[0] - el[0], ha[1] - el[1]))
        return dict(x=ha[0], y=ha[1], ang=ang, el=el)

    def prop_tf(self, t, p):
        h = self.hand(t, p['side'])
        v = self.frame(t)[0]
        ang = h['ang'] + (v['wr' if p['side'] == 'r' else 'wl'] + p['rot']) * v['face']
        return h['x'], h['y'], -ang

    def tip(self, t, p):
        x, y, r = self.prop_tf(t, p)
        a = math.radians(-r)
        return x + math.sin(a) * p['tip'], y + math.cos(a) * p['tip']

    def visible(self, t):
        return not any(a <= t < b for a, b in self.hidden)

    # ---- drawing
    def render(self, t, ink=False, tint=None):
        if not self.visible(t):
            return ''
        out = ''
        for a, b, n, dt, op in self.ghosts:
            if a <= t <= b:
                for i in range(n, 0, -1):
                    out += self._draw(max(t - dt * i, 0), op * (1 - i / (n + 1)), ink, True)
        out += self._draw(t, 1, ink, False, tint)
        # blade trails
        for p in self.props:
            if p['trail'] and p['tip'] and self._on(p['spans'], t):
                out += self._trail(t, p, ink)
        return out

    @staticmethod
    def _on(spans, t):
        return spans is None or any(a <= t < b for a, b in spans)

    def _trail(self, t, p, ink):
        dt = 1.0 / FPS
        pts = []
        for i in range(0, 4):
            tt = max(t - dt * i * .7, 0)
            x, y, r = self.prop_tf(tt, p)
            a = math.radians(-r)
            s, c = math.sin(a), math.cos(a)
            L = p['tip']
            pts.append(((x + s * L, y + c * L), (x + s * L * .86, y + c * L * .86)))
        sp = math.hypot(pts[0][0][0] - pts[2][0][0], pts[0][0][1] - pts[2][0][1]) / (dt * 1.5)
        if sp < 900:
            return ''
        col = '#000' if ink else p['trail']
        o = ''
        for i in range(len(pts) - 1):
            (a1, b1), (a2, b2) = pts[i], pts[i + 1]
            op = (1 - i / (len(pts) - 1)) * min(.5, sp / 3500 + .18)
            o += '<path d="M%s %sL%s %sL%s %sL%s %sZ" fill="%s" opacity="%s"/>' % (
                f(a1[0]), f(a1[1]), f(a2[0]), f(a2[1]), f(b2[0]), f(b2[1]), f(b1[0]), f(b1[1]), col, f2(op))
        return o

    def _draw(self, t, op, ink, ghost, tint=None):
        v, P, (ox, oy) = self.frame(t)
        pp = lambda n: '%s %s' % (f(P[n][0] + ox), f(P[n][1] + oy))
        c = '#000' if ink else (tint or self.c)
        cf = '#000' if ink else (tint or self.cf)
        if ghost:
            c = cf = self.c
        k = self.kk * v['sc']
        sw = self.sw * k
        far = 'M%sL%sL%sL%sM%sL%sL%s' % (pp('hip'), pp('lkn'), pp('lan'), pp('lto'), pp('sh'), pp('lel'), pp('lha'))
        near = 'M%sL%sL%sL%sM%sL%sL%s' % (pp('hip'), pp('rkn'), pp('ran'), pp('rto'), pp('sh'), pp('rel'), pp('rha'))
        torso = 'M%sL%s' % (pp('hip'), pp('neck'))
        st = 'fill="none" stroke-linecap="round" stroke-linejoin="round"'
        o = ''
        for pr in self.props:
            if pr['behind'] and self._on(pr['spans'], t) and not ghost:
                o += self._prop(t, pr, ink)
        o += '<path d="%s" %s stroke="%s" stroke-width="%s"/>' % (far, st, cf, f(sw))
        o += '<path d="%s" %s stroke="%s" stroke-width="%s"/>' % (torso, st, c, f(sw * 1.18))
        for w_ in self.wears:
            if self._on(w_['spans'], t) and not ghost:
                hx, hy = P['hip'][0] + ox, P['hip'][1] + oy
                o += '<g transform="translate(%s %s) scale(%s 1) translate(%s %s) rotate(%s)">%s</g>' % (f(hx), f(hy), v['face'], f(w_['x']), f(w_['y']), f(w_['rot']), w_['svg'])
        o += '<path d="%s" %s stroke="%s" stroke-width="%s"/>' % (near, st, c, f(sw))
        hx, hy = P['head'][0] + ox, P['head'][1] + oy
        HR = self.HEADR * k
        fc_ = v['face']
        o += '<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (f(hx), f(hy), f(HR), c)
        if self.band and not ghost:
            o += self._band(t, v, P, ox, oy, HR, ink)
        for cr in self.crowns:
            if self._on(cr['spans'], t) and not ghost:
                o += '<g transform="translate(%s %s) rotate(%s) scale(%s 1) translate(%s %s)">%s</g>' % (
                    f(hx), f(hy), f((v['lean'] + v['head'] + v['spin']) * fc_), fc_, f(cr['x'] * k), f(cr['y'] * k), cr['svg'] if not ink else cr['svg'].replace('fill="#', 'fill="#000" data-x="#'))
        for pr in self.props:
            if not pr['behind'] and self._on(pr['spans'], t) and not ghost:
                o += self._prop(t, pr, ink)
        if not ink and not ghost:
            o += self._face(t, v, hx, hy, HR)
        if ghost:
            return '<g opacity="%s">%s</g>' % (f2(op * v['o']), o)
        if v['o'] < .999:
            o = '<g opacity="%s">%s</g>' % (f2(max(0, v['o'])), o)
        return o

    def _prop(self, t, pr, ink):
        x, y, r = self.prop_tf(t, pr)
        svg = pr['svg'] if not ink else pr['svg'].replace('fill="#', 'fill="#000" data-x="#').replace('stroke="#', 'stroke="#000" data-x="#')
        return '<g transform="translate(%s %s) rotate(%s)">%s</g>' % (f(x), f(y), f(r), svg)

    def _face(self, t, v, hx, hy, HR):
        fc = v['face']
        hd = math.radians((v['lean'] + v['head'] + v['spin'] * fc) * fc)
        cs, sn = math.cos(hd), math.sin(hd)
        rot = lambda x, y: (hx + x * cs - y * sn, hy + x * sn + y * cs)
        eye = v['eye']
        for b in self.blinks:
            if 0 <= t - b < .14:
                eye = min(eye, .08)
        ex, ey = rot(HR * .42 * fc, -HR * .12)
        e = self.e
        o = ''
        r = HR * .2
        if eye < .2:
            o += '<path d="M%s %sL%s %s" stroke="%s" stroke-width="%s" stroke-linecap="round"/>' % (
                f(ex - r * 1.2 * fc), f(ey), f(ex + r * 1.2 * fc), f(ey), e, f(HR * .12))
        else:
            o += '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (f(ex), f(ey), f(r * .95), f(r * 1.25 * min(eye, 1.4)), e)
        bw = v['brow']
        if abs(bw) > .05 or eye < .2:
            bx, by = rot(HR * .42 * fc, -HR * .42)
            dy = bw * HR * .22
            o += '<path d="M%s %sL%s %s" stroke="%s" stroke-width="%s" stroke-linecap="round"/>' % (
                f(bx - r * 1.5 * fc), f(by - dy * .0 - dy), f(bx + r * 1.7 * fc), f(by + dy), e, f(HR * .12))
        mo = v['mouth']
        mx, my = rot(HR * .5 * fc, HR * .46)
        if mo > .12:
            o += '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (f(mx), f(my), f(HR * .13), f(HR * .1 + HR * .2 * mo), e)
        elif mo < -.12:
            o += '<path d="M%s %sq%s %s %s 0" stroke="%s" stroke-width="%s" fill="none" stroke-linecap="round"/>' % (
                f(mx - HR * .18 * fc), f(my + HR * .08), f(HR * .18 * fc), f(-HR * .16), f(HR * .36 * fc), e, f(HR * .1))
        return o

    def _band(self, t, v, P, ox, oy, HR, ink):
        fc = v['face']
        hx, hy = P['head'][0] + ox, P['head'][1] + oy
        col = '#000' if ink else self.band
        hd = math.radians((v['lean'] + v['head']) * fc)
        cs, sn = math.cos(hd), math.sin(hd)
        # knot sits behind the head
        kx, ky = hx - fc * HR * .95 * cs + HR * .2 * sn * fc, hy - fc * HR * .95 * sn - HR * .2 * cs * 0 - HR * .12
        o = '<path d="M%s %sL%s %s" stroke="%s" stroke-width="%s" stroke-linecap="round"/>' % (
            f(hx - fc * HR * .98 * cs - HR * .42 * -sn), f(hy - fc * HR * .98 * sn - HR * .42 * cs),
            f(hx + fc * HR * .98 * cs - HR * .42 * -sn), f(hy + fc * HR * .98 * sn - HR * .42 * cs), col, f(HR * .34))
        o += '<path d="M%s %s' % (f(kx), f(ky))
        pts = []
        for j, (lag, wob) in enumerate(((.05, 1), (.11, -1), (.18, 1), (.26, -1))):
            tt = max(t - lag, 0)
            vv, PP, (ox2, oy2) = self.frame(tt)
            dxl = max(-26, min(26, (PP['head'][0] + ox2) - hx)) * .7
            dyl = max(-18, min(18, (PP['head'][1] + oy2) - hy)) * .7
            px = hx + dxl - fc * HR * 1.0 * (j + 1) * .55
            py = hy + dyl + 2 + j * 2.2 + math.sin(t * 9 + j * 1.3) * 2.4 * (j + 1) * .5
            # trail lags behind motion, then settles behind the head
            pts.append((px, py))
        o += ''.join('L%s %s' % (f(x), f(y)) for x, y in pts)
        o += '" stroke="%s" stroke-width="%s" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' % (col, f(HR * .26))
        o += '<path d="M%s %s' % (f(kx), f(ky + 3))
        o += ''.join('L%s %s' % (f(x), f(y + 5 + math.sin(t * 7 + i) * 2)) for i, (x, y) in enumerate(pts[:3]))
        o += '" stroke="%s" stroke-width="%s" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' % (col, f(HR * .22))
        return o


# ------------------------------------------------------------------ film
class Film:
    def __init__(self, fid, story_dur, bg='#101014', title='Nikit Hamal'):
        self.id, self.sd, self.bg, self.title = fid, story_dur, bg, title
        self.cam = Cam()
        self.items = []      # (z, p, fn, kind)
        self.posts = []
        self.filters = []
        self.slows = []
        self.holds = []
        self.ink_spans = []
        self.defs = []
        self.actors = []
        self._n = 0
        self.defs.append('<clipPath id="c"><rect width="%d" height="%d"/></clipPath>' % (W, H))

    # ---- authoring
    def add(self, fn, z=0, p=1.0):
        self.items.append((z, self._n, p, fn, 'fx'))
        self._n += 1
        return self

    def actor(self, a, z=50, p=1.0):
        self.actors.append(a)
        self.items.append((z, self._n, p, a, 'actor'))
        self._n += 1
        return a

    def static(self, svg, z=0, p=1.0, y=0.0, x=0.0):
        """A big static layer, defined once and instanced per frame with the camera parallax."""
        self._n += 1
        i = 'L%d' % self._n
        self.defs.append('<g id="%s">%s</g>' % (i, svg))
        off = ' translate(%s %s)' % (f(x), f(y)) if x or y else ''
        self.items.append((z, self._n, p, lambda t: '<use href="#%s" xlink:href="#%s"%s/>' % (i, i, (' transform="translate(%s %s)"' % (f(x), f(y))) if (x or y) else ''), 'fx'))
        return self

    def post(self, fn):
        self.posts.append(fn)
        return self

    def filter(self, fn):
        self.filters.append(fn)
        return self

    def slow(self, s0, s1, rate):
        self.slows.append((s0, s1, rate))
        return self

    def freeze(self, s, dur):
        self.holds.append((s, dur))
        return self

    def ink(self, s0, s1):
        self.ink_spans.append((s0, s1))
        return self

    # ---- time map
    def _timemap(self):
        cuts = sorted(set([0.0, self.sd] + [x for a, b, r in self.slows for x in (a, b)] + [s for s, d in self.holds]))
        segs, o = [], 0.0
        for a, b in zip(cuts, cuts[1:]):
            for s, d in self.holds:
                if abs(s - a) < 1e-9:
                    segs.append((o, o + d, a, a))
                    o += d
            rate = 1.0
            for s0, s1, r in self.slows:
                if s0 - 1e-9 <= a and b <= s1 + 1e-9:
                    rate = r
            dur = (b - a) / rate
            segs.append((o, o + dur, a, b))
            o += dur
        for s, d in self.holds:
            if abs(s - self.sd) < 1e-9:
                segs.append((o, o + d, s, s))
                o += d
        return segs, o

    def story(self, o):
        for o0, o1, s0, s1 in self._segs:
            if o <= o1 + 1e-9 or o1 == self.out:
                if o1 - o0 < 1e-9:
                    return s0
                u = max(0.0, min(1.0, (o - o0) / (o1 - o0)))
                return s0 + (s1 - s0) * u
        return self.sd

    # ---- composition
    def _ink(self, s):
        return any(a <= s < b for a, b in self.ink_spans)

    def content(self, s):
        """World + actors (camera applied), no filters or post."""
        if self._ink(s):
            return self._ink_frame(s)
        parts, cur, buf = [], object(), []

        def flush():
            if buf:
                parts.append(('<g transform="%s">%s</g>' % (self.cam.tf(s, cur), ''.join(buf))) if cur is not None else ''.join(buf))

        for z, n, p, fn, kind in sorted(self.items, key=lambda i: (i[0], i[1])):
            out = fn.render(s) if kind == 'actor' else fn(s)
            if not out:
                continue
            if p != cur:
                flush()
                cur, buf = p, []
            buf.append(out)
        flush()
        return '<rect width="%d" height="%d" fill="%s"/>' % (W, H, self.bg) + ''.join(parts)

    def _ink_frame(self, s):
        rng = random.Random(int(s * 60))
        cx, cy = W / 2, H * .55
        o = '<rect width="%d" height="%d" fill="#fff"/>' % (W, H)
        for i in range(46):
            a = rng.random() * math.tau
            r0, r1 = 120 + rng.random() * 160, 900
            o += '<path d="M%s %sL%s %s" stroke="#000" stroke-width="%s"/>' % (
                f(cx + math.cos(a) * r0), f(cy + math.sin(a) * r0), f(cx + math.cos(a + .02) * r1), f(cy + math.sin(a + .02) * r1), f(.8 + rng.random() * 3))
        body = ''.join(a.render(s, ink=True) for a in self.actors)
        o += '<g transform="%s">%s</g>' % (self.cam.tf(s, 1.0), body)
        return o

    def compose(self, s, i):
        c = self.content(s)
        for fl in self.filters:
            c = fl(s, c, i)
        c += ''.join(p(s) for p in self.posts)
        return c

    def snapshot(self, s):
        return self.content(s)

    # ---- output
    def prepare(self):
        self._segs, self.out = self._timemap()
        self.N = int(round(self.out * FPS))
        return self

    def frame_svg(self, i):
        o = (i / self.N) * self.out
        s = self.story(o)
        return self.compose(s, i)

    def still(self, i):
        self.prepare() if not hasattr(self, '_segs') else None
        body = self.frame_svg(i)
        return ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 %d %d" width="%d" height="%d"><defs>%s</defs>'
                '<g>%s</g></svg>' % (W, H, W, H, ''.join(self.defs), body))

    def build(self, path):
        self.prepare()
        N, D = self.N, self.N / FPS
        frames = []
        for i in range(N):
            body = self.frame_svg(i)
            frames.append(body)
        chunks = []
        for c0 in range(0, N, CH):
            idx = list(range(c0, min(N, c0 + CH)))
            a, b = idx[0] / FPS, (idx[-1] + 1) / FPS
            kt = ['0'] + ['%.5f' % ((i / FPS) / D) for i in idx[1:]]
            vals = ['0 0'] + ['%d 0' % (-W * j) for j in range(1, len(idx))]
            fr = ''.join(
                '<g transform="translate(%d 0)"><g clip-path="url(#c)">%s</g></g>' % (W * j, frames[i]) if j else '<g clip-path="url(#c)">%s</g>' % frames[i]
                for j, i in enumerate(idx))
            vk, vv = [], []
            if a > 0:
                vk.append('0'); vv.append('hidden')
            vk.append('%.5f' % (a / D)); vv.append('visible')
            if b < D - 1e-9:
                vk.append('%.5f' % (b / D)); vv.append('hidden')
            if vk[0] != '0':
                vk.insert(0, '0'); vv.insert(0, vv[0])
            anim = ''
            if len(idx) > 1:
                anim = '<animateTransform attributeName="transform" type="translate" dur="%.3fs" repeatCount="indefinite" calcMode="discrete" keyTimes="%s" values="%s"/>' % (D, ';'.join(kt), ';'.join(vals))
            chunks.append('<g visibility="%s"><animate attributeName="visibility" dur="%.3fs" repeatCount="indefinite" calcMode="discrete" keyTimes="%s" values="%s"/><g>%s%s</g></g>'
                          % ('visible' if a == 0 else 'hidden', D, ';'.join(vk), ';'.join(vv), anim, fr))
        svg = ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 %d %d" width="%d" height="%d" role="img">'
               '<title>%s</title><defs>%s</defs><rect width="%d" height="%d" fill="%s"/>%s</svg>'
               % (W, H, W, H, self.title, ''.join(self.defs), W, H, self.bg, ''.join(chunks)))
        open(path, 'w').write(svg)
        warns = sorted(set(w for a in self.actors for w in a.warn))
        return len(svg), D, N, warns
