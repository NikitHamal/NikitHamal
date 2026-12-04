"""Stick film engine.

One scene description produces one self-contained animated SVG (SMIL only, no scripts, no
external fonts) that GitHub renders inside <img>. Everything is simulated frame by frame in
Python and written out as discrete SMIL tracks, so every pose is exact:

  * the rig is angle based and mirrored by a facing sign, so a figure that walks left faces left
  * feet are auto-grounded from the pose, so crouches, sits, kicks and flips never float or sink
  * clips blend into each other, locomotion is distance driven (no foot sliding)
  * a trailing scarf is simulated, blades / feet / fists leave smears, bodies leave afterimages
  * camera has follow smoothing, zoom, roll, shake, parallax layers and letterbox bars
  * VFX: impact bursts, dust, sparks, shock rings, slash glows, flashes, impact frames, glass
    shatter, speed lines, captions, word objects that can be kicked, sliced and erased
"""
import math

FPS = 24
W, H = 1000, 420
FLOOR = 340

# ------------------------------------------------------------------ helpers


def rad(a):
    return a * math.pi / 180.0


def lerp(a, b, u):
    return a + (b - a) * u


def clamp(v, a=0.0, b=1.0):
    return a if v < a else b if v > b else v


def hrand(i, s=0):
    x = math.sin(i * 12.9898 + s * 78.233 + 4.1414) * 43758.5453
    return x - math.floor(x)


def _back(u):
    c = 1.70158
    return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2


EASE = {
    'lin': lambda u: u,
    'io': lambda u: u * u * (3 - 2 * u),
    'in': lambda u: u * u * u,
    'out': lambda u: 1 - (1 - u) ** 3,
    'snap': lambda u: 1 - (1 - u) ** 5,
    'back': _back,
    'ioq': lambda u: 2 * u * u if u < .5 else 1 - 2 * (1 - u) ** 2,
    'step': lambda u: 1.0 if u >= 1 else 0.0,
    'spring': lambda u: 1 - math.exp(-6 * u) * math.cos(10 * u),
}


def ease(name, u):
    return EASE[name](clamp(u))


def kf(keys, t, default_ease='io'):
    """keys: [(t, value[, ease])] numeric (or tuple) values; value at t."""
    if t <= keys[0][0]:
        return keys[0][1]
    for i in range(1, len(keys)):
        if t <= keys[i][0]:
            a, b = keys[i - 1], keys[i]
            e = b[2] if len(b) > 2 else default_ease
            u = ease(e, (t - a[0]) / max(1e-6, b[0] - a[0]))
            if isinstance(a[1], (tuple, list)):
                return tuple(lerp(p, q, u) for p, q in zip(a[1], b[1]))
            return lerp(a[1], b[1], u)
    return keys[-1][1]


def fv(v, op=False):
    if isinstance(v, str):
        return v
    if isinstance(v, bool):
        return '1' if v else '0'
    if op:
        s = ('%.2f' % v).rstrip('0').rstrip('.')
    else:
        s = ('%.1f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


# Helvetica advance widths (per 1000 em), enough for textLength layout on any OS
_HW = {' ': 278, '!': 278, '"': 355, '#': 556, '$': 556, '%': 889, '&': 667, "'": 191, '(': 333, ')': 333,
       '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278, ':': 278, ';': 278, '<': 584, '=': 584,
       '>': 584, '?': 556, '@': 1015, '[': 278, ']': 278, '_': 556, '{': 334, '}': 334, '|': 260, '~': 584}
for _c in '0123456789':
    _HW[_c] = 556
for _c, _w in zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ',
                  [667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611,
                   722, 667, 944, 667, 667, 611]):
    _HW[_c] = _w
for _c, _w in zip('abcdefghijklmnopqrstuvwxyz',
                  [556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278,
                   556, 500, 722, 500, 500, 500]):
    _HW[_c] = _w


def tw(s, size, bold=False, mono=False):
    if mono:
        return len(s) * size * 0.6
    return sum(_HW.get(c, 556) for c in s) * size / 1000.0 * (1.06 if bold else 1.0)


SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif"
MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace"

# ------------------------------------------------------------------ frame collection

WORLD_LAYERS = ['sky', 'far', 'mid', 'near', 'ground', 'back', 'fig', 'fx', 'front']
SCREEN_LAYERS = ['ui', 'flash', 'shard', 'bars']
ALL_LAYERS = WORLD_LAYERS + SCREEN_LAYERS
TRANS = {'tr': 'translate', 'rot': 'rotate', 'sc': 'scale'}


class Frame:
    def __init__(self):
        self.items = []

    def add(self, layer, key, tag, z=0.0, text=None, **a):
        self.items.append((layer, z, key, tag, text, a))

    def path(self, layer, key, d, z=0.0, **a):
        self.add(layer, key, 'path', z, d=d, **a)

    def circle(self, layer, key, x, y, r, z=0.0, **a):
        self.add(layer, key, 'circle', z, cx=x, cy=y, r=max(r, 0), **a)

    def ellipse(self, layer, key, x, y, rx, ry, z=0.0, **a):
        self.add(layer, key, 'ellipse', z, cx=x, cy=y, rx=max(rx, 0), ry=max(ry, 0), **a)

    def rect(self, layer, key, x, y, w, h, z=0.0, **a):
        self.add(layer, key, 'rect', z, x=x, y=y, width=max(w, 0), height=max(h, 0), **a)

    def line(self, layer, key, x1, y1, x2, y2, z=0.0, **a):
        self.add(layer, key, 'path', z, d='M%s %sL%s %s' % (fv(x1), fv(y1), fv(x2), fv(y2)), **a)

    def text(self, layer, key, x, y, s, z=0.0, **a):
        self.add(layer, key, 'text', z, text=s, x=x, y=y, **a)


def poly(pts, close=True):
    d = 'M' + 'L'.join('%s %s' % (fv(x), fv(y)) for x, y in pts)
    return d + ('Z' if close else '')


_CAMEL = {'text_length': 'textLength', 'length_adjust': 'lengthAdjust'}


def an(name):
    return _CAMEL.get(name) or name.replace('_', '-')


def attr_str(a):
    out = []
    for k, v in a.items():
        if v is None or k in TRANS:
            continue
        out.append('%s="%s"' % (an(k), esc(fv(v, 'opacity' in k))))
    tr = [(TRANS[k], a[k]) for k in ('tr', 'rot', 'sc') if k in a and a[k] is not None]
    if tr:
        out.append('transform="%s"' % ' '.join('%s(%s)' % (n, ' '.join(fv(x) for x in (v if isinstance(v, (tuple, list)) else (v,)))) for n, v in tr))
    return ' '.join(out)


# ------------------------------------------------------------------ SMIL track assembly


class Rec:
    """Records per-frame attribute values of one keyed element."""

    def __init__(self, n, meta):
        self.n = n
        self.meta = meta
        self.vis = [False] * n
        self.attrs = {}

    def put(self, i, a):
        self.vis[i] = True
        for k, v in a.items():
            if v is None:
                continue
            if isinstance(v, (tuple, list)):
                v = ' '.join(fv(x) for x in v)
            else:
                v = fv(v, 'opacity' in k)
            self.attrs.setdefault(k, [None] * self.n)[i] = v


def fill_seq(seq):
    last = None
    for v in seq:
        if v is not None:
            last = v
            break
    out = []
    for v in seq:
        if v is not None:
            last = v
        out.append(last)
    return out


def changes(seq):
    ch = []
    prev = object()
    for i, v in enumerate(seq):
        if v != prev:
            ch.append((i, v))
            prev = v
    return ch


def anim_xml(name, ch, n, dur):
    kt = ';'.join(('%.4f' % (i / n)).rstrip('0').rstrip('.') if i else '0' for i, _ in ch)
    vals = ';'.join(esc(v) for _, v in ch)
    base = 'dur="%ss" repeatCount="indefinite" calcMode="discrete" keyTimes="%s" values="%s"' % (fv(dur), kt, vals)
    if name in TRANS:
        return '<animateTransform attributeName="transform" type="%s" additive="sum" %s/>' % (TRANS[name], base)
    return '<animate attributeName="%s" %s/>' % (an(name), base)


def rec_xml(rec, n, dur):
    layer, z, key, tag, text = rec.meta
    static, anims = {}, []
    for k, seq in rec.attrs.items():
        ch = changes(fill_seq(seq))
        if len(ch) == 1:
            static[k] = ch[0][1]
        else:
            anims.append(anim_xml(k, ch, n, dur))
    vch = changes(['visible' if v else 'hidden' for v in rec.vis])
    if len(vch) > 1:
        anims.append(anim_xml('visibility', vch, n, dur))
    elif not rec.vis[0]:
        static['visibility'] = 'hidden'
    # static transform pieces
    tr = [(TRANS[k], static.pop(k)) for k in ('tr', 'rot', 'sc') if k in static]
    parts = ' '.join('%s="%s"' % (an(k), esc(v)) for k, v in static.items())
    if tr and not any('animateTransform' in x for x in anims):
        parts += ' transform="%s"' % ' '.join('%s(%s)' % (a, b) for a, b in tr)
    elif tr:
        # animated transforms present: static ones become a base transform
        parts += ' transform="%s"' % ' '.join('%s(%s)' % (a, b) for a, b in tr)
    if tag == 'text':
        return '<text %s>%s%s</text>' % (parts, esc(text or ''), ''.join(anims))
    if anims:
        return '<%s %s>%s</%s>' % (tag, parts, ''.join(anims), tag)
    return '<%s %s/>' % (tag, parts)


# ------------------------------------------------------------------ rig

IDLE = dict(lean=3, head=0, fu=12, fl=38, bu=-10, bl=16, ft=7, fs=3, bt=-7, bs=-3, wa=0, rot=0, air=0, x=0)
NUM = tuple(IDLE.keys())
TORSO, HR, UA, FA, TH, SH = 34.0, 11.5, 17.5, 16.5, 22.0, 22.0


def P(base=None, **kw):
    d = dict(IDLE)
    if base:
        d.update(base)
    d.update(kw)
    return d


def reach(sx, sy, tx, ty, l1, l2, bend=1):
    """Two bone IK in figure-local coords (x forward, y down). Returns (upper, lower) angles from down."""
    dx, dy = tx - sx, ty - sy
    d = max(1e-3, min(math.hypot(dx, dy), l1 + l2 - 0.01))
    a = math.atan2(dx, dy)
    c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)
    b = math.acos(c) * bend
    u = a - b
    ex, ey = sx + math.sin(u) * l1, sy + math.cos(u) * l1
    l = math.atan2(tx - ex, ty - ey)
    return math.degrees(u), math.degrees(l)


class Clip:
    def __init__(self, t0, obj, blend):
        self.t0, self.obj, self.blend = t0, obj, blend
        self.dur = obj.dur


class K:
    """Pose keyframes. K((t, pose[, ease]), ...) ; pose dict may hold x, sm, tint, item, ghost, vis, f."""

    def __init__(self, *keys, f=1, item=None, vis=1, view=None):
        self.view = view
        self.keys = [(k[0], P(k[1]) if False else k[1], k[2] if len(k) > 2 else 'io') for k in keys]
        self.f, self.item, self.vis = f, item, vis
        self.dur = self.keys[-1][0]
        x = None
        for t, p, e in self.keys:
            if 'x' in p:
                x = p['x']
        self.x0 = next((p['x'] for t, p, e in self.keys if 'x' in p), 0)

    def __call__(self, tau):
        keys = self.keys
        tau = clamp(tau, keys[0][0], keys[-1][0])
        i = 0
        while i < len(keys) - 2 and tau > keys[i + 1][0]:
            i += 1
        if len(keys) == 1:
            a = b = keys[0]
        else:
            a, b = keys[i], keys[i + 1]
        u = ease(b[2], (tau - a[0]) / max(1e-6, b[0] - a[0])) if b is not a else 0
        st = {}
        for k in NUM:
            va = a[1].get(k, None)
            vb = b[1].get(k, None)
            if k == 'x':
                va = self._carry(i, 'x')
                vb = self._carry(i + 1 if b is not a else i, 'x')
            else:
                va = IDLE[k] if va is None else va
                vb = IDLE[k] if vb is None else vb
            st[k] = lerp(va, vb, u)
        for k in ('sm', 'tint', 'ghost', 'item', 'op', 'shut'):
            v = None
            for j in range(len(keys)):
                if keys[j][0] <= tau + 1e-9 and k in keys[j][1]:
                    v = keys[j][1][k]
            if v is None and k == 'item':
                v = self.item
            st[k] = v
        st['f'] = self.f
        st['vis'] = self.vis
        st['view'] = self.view
        return st

    def _carry(self, i, k):
        v = 0
        for j in range(0, i + 1):
            if k in self.keys[j][1]:
                v = self.keys[j][1][k]
        return v


class Move:
    """Distance driven locomotion. kind: walk, run, sneak, or a custom amplitude via kw."""
    KINDS = {'walk': dict(A=27, F=44, B=24, E=18, lean=6, bob=0, R=0),
             'run': dict(A=44, F=82, B=52, E=62, lean=20, bob=7, R=1),
             'sneak': dict(A=18, F=48, B=10, E=40, lean=14, bob=0, R=0),
             'sprint': dict(A=52, F=90, B=60, E=70, lean=28, bob=9, R=1)}

    def __init__(self, x0, x1, dur, kind='walk', f=None, item=None, base=None, wa=0, sm=None, freq=None):
        self.x0, self.x1, self.dur = x0, x1, dur
        self.f = f if f is not None else (1 if x1 >= x0 else -1)
        self.k = dict(self.KINDS[kind])
        self.item, self.base, self.wa, self.sm = item, base or {}, wa, sm
        L = TH + SH
        v = abs(x1 - x0) / max(dur, 1e-3)
        self.freq = freq or max(0.35, v / (4 * L * math.sin(rad(self.k['A'])) * 1.02))
        self.ph0 = 0.0

    def __call__(self, tau):
        k = self.k
        ph = 2 * math.pi * self.freq * tau + self.ph0
        u = clamp(tau / max(self.dur, 1e-3))
        x = lerp(self.x0, self.x1, u)

        def leg(p):
            th = k['A'] * math.sin(p)
            flex = k['F'] * max(0.0, math.cos(p)) + 6 * max(0.0, -math.cos(p))
            return th, th - flex

        ft, fs = leg(ph)
        bt, bs = leg(ph + math.pi)
        fu = -k['B'] * math.sin(ph)
        bu = k['B'] * math.sin(ph)
        st = P(self.base, lean=k['lean'], ft=ft, fs=fs, bt=bt, bs=bs, fu=fu, fl=fu + k['E'], bu=bu, bl=bu + k['E'],
               wa=self.wa, x=x)
        if k['R']:
            st['air'] = k['bob'] * max(0.0, -math.cos(2 * ph))
        else:
            st['air'] = 0
        if self.base:
            for kk in ('fu', 'fl', 'wa'):
                if kk in self.base:
                    st[kk] = self.base[kk]
        st['f'], st['item'], st['sm'], st['tint'], st['ghost'], st['vis'], st['op'] = self.f, self.item, self.sm, None, None, 1, None
        return st


class Fn:
    """Wrap a function tau->state-dict as a clip."""

    def __init__(self, fn, dur, f=1, item=None):
        self.fn, self.dur, self.f, self.item = fn, dur, f, item

    def __call__(self, tau):
        st = P(self.fn(tau))
        st.setdefault('sm', None)
        st.setdefault('tint', None)
        st.setdefault('ghost', None)
        st.setdefault('op', None)
        st['f'] = st.get('f', self.f)
        st['item'] = st.get('item', self.item)
        st['vis'] = st.get('vis', 1)
        return st


def mix(a, b, u):
    out = dict(b)
    for k in NUM:
        out[k] = lerp(a[k], b[k], u)
    return out


class Actor:
    def __init__(self, film, name, color, back=None, eye='#fff', scale=1.0, sw=6.0, scarf=None, floor=None,
                 z=0.0, breath=1.0, shadow='#000', trail='#fff', item_col=None, hair=None):
        self.film, self.name, self.color = film, name, color
        self.back = back or color
        self.eye, self.s, self.sw = eye, scale, sw
        self.scarf = scarf
        self.floor = floor or (lambda x: FLOOR)
        self.z = z
        self.breath = breath
        self.shadow = shadow
        self.trail = trail
        self.item_col = item_col or {}
        self.clips = []
        self.hist = []
        self.chain = None
        self.view = 'side'
        film.actors.append(self)

    # ---- authoring
    def add(self, t0, obj, blend=0.1):
        self.clips.append(Clip(t0, obj, blend))
        return self

    def hold(self, t0, pose, dur=0.01, f=1, item=None, blend=0.1):
        return self.add(t0, K((0, pose), (dur, pose), f=f, item=item), blend)

    # ---- evaluation (pure in t)
    def state(self, t):
        cl = self.clips
        if not cl:
            return P(f=1)
        idx = 0
        for i, c in enumerate(cl):
            if c.t0 <= t:
                idx = i
        c = cl[idx]
        tau = t - c.t0
        st = c.obj(tau)
        if idx > 0 and c.blend > 0 and tau < c.blend:
            pc = cl[idx - 1]
            prev = pc.obj(pc.dur + (t - c.t0 - 0.0) if False else pc.dur)
            st = dict(st)
            u = ease('io', tau / c.blend)
            m = mix(prev, st, u)
            st.update(m)
        return st

    def joints(self, st, s=None):
        s = s or self.s
        f = st['f']

        def v(L, a):
            return (math.sin(rad(a)) * f * L * s, math.cos(rad(a)) * L * s)

        neck = (math.sin(rad(st['lean'])) * f * TORSO * s, -math.cos(rad(st['lean'])) * TORSO * s)
        sh = (neck[0] * .93, neck[1] * .93)
        ha = st['lean'] + st['head']
        hd = ((HR + 3.5) * s)
        head = (neck[0] + math.sin(rad(ha)) * f * hd, neck[1] - math.cos(rad(ha)) * hd)

        def add(p, q):
            return (p[0] + q[0], p[1] + q[1])

        J = {'hip': (0, 0), 'neck': neck, 'sh': sh, 'head': head}
        J['fe'] = add(sh, v(UA, st['fu']))
        J['fh'] = add(J['fe'], v(FA, st['fl']))
        J['be'] = add(sh, v(UA, st['bu']))
        J['bh'] = add(J['be'], v(FA, st['bl']))
        J['fk'] = v(TH, st['ft'])
        J['fa'] = add(J['fk'], v(SH, st['fs']))
        J['bk'] = v(TH, st['bt'])
        J['ba'] = add(J['bk'], v(SH, st['bs']))
        for nm, an_ in (('ff', 'fs'), ('bf', 'bs')):
            a = rad(st[an_])
            ank = J['fa' if nm == 'ff' else 'ba']
            J[nm] = (ank[0] + math.cos(a) * f * 6.5 * s, ank[1] - math.sin(a) * 6.5 * s)
        ang = rad(st['rot'] * f)
        if abs(ang) > 1e-6:
            c, sn = math.cos(ang), math.sin(ang)
            J = {k: (p[0] * c - p[1] * sn, p[0] * sn + p[1] * c) for k, p in J.items()}
        return J

    def world(self, t):
        """World coordinates of all joints (and hip) at time t."""
        st = self.state(t)
        J = self.joints(st)
        fl = self.floor(st['x'])
        low = max(J['hip'][1] + 3, J['fa'][1] + 3, J['ff'][1] + 3, J['ba'][1] + 3, J['bf'][1] + 3, J['fk'][1] + 3,
                  J['bk'][1] + 3, J['head'][1] + HR * self.s, J['fh'][1] + 3, J['bh'][1] + 3, J['neck'][1] + 3)
        hy = fl - low - st['air']
        hx = st['x']
        return {k: (hx + p[0], hy + p[1]) for k, p in J.items()}, st, fl

    def at(self, t, name):
        return self.world(t)[0][name]

    # ---- drawing
    def draw(self, fr, t, i):
        st = self.state(t)
        if not st['vis']:
            self.hist = []
            return
        s = self.s
        br = self.breath
        if br:
            ph = 2 * math.pi * t / 2.6 + sum(map(ord, self.name)) % 7
            sti = dict(st)
            sti['lean'] += br * 1.1 * math.sin(ph)
            sti['fu'] += br * 2.0 * math.sin(ph + 1)
            sti['bu'] += br * 2.0 * math.sin(ph + 2)
            sti['head'] += br * 1.2 * math.sin(ph + .6)
            fade = 1.0 - clamp(abs(st['air']) / 6.0)
            for k in ('lean', 'fu', 'bu', 'head'):
                st[k] = lerp(st[k], sti[k], fade)
        W_, st, fl = self.world_from(st)
        z = self.z
        col = st['tint'] or self.color
        bcol = st['tint'] or self.back
        n = self.name
        op = st['op']
        extra = {} if op is None else {'opacity': op}
        # shadow
        hx = W_['hip'][0]
        hgt = clamp((fl - W_['hip'][1] - 30) / 160.0)
        if self.shadow:
            fr.ellipse('ground', n + 'sh', hx, fl + 1, 24 * s * (1 - .4 * hgt), 4.2 * s * (1 - .4 * hgt), z=1 + z,
                       fill=self.shadow, opacity=0.28 * (1 - hgt) * (1 if op is None else op))

        def pl(*names):
            return 'M' + 'L'.join('%s %s' % (fv(W_[k][0]), fv(W_[k][1])) for k in names)

        bkd = pl('sh', 'be', 'bh') + pl('hip', 'bk', 'ba', 'bf')
        frd = pl('hip', 'neck') + pl('hip', 'fk', 'fa', 'ff') + pl('sh', 'fe', 'fh')
        # scarf
        if self.scarf:
            self._scarf(fr, W_, st, z, extra)
        # afterimages
        if st['ghost']:
            for gi, (gb, gf, gh) in enumerate([self.hist[j] for j in (-4, -8) if len(self.hist) >= -j]):
                o = (0.34, 0.17)[gi]
                fr.path('fig', n + 'gb%d' % gi, gb, z=z - .3 - gi * .01, fill='none', stroke=self.trail, stroke_width=self.sw * s,
                        stroke_linecap='round', stroke_linejoin='round', opacity=o)
                fr.path('fig', n + 'gf%d' % gi, gf, z=z - .29 - gi * .01, fill='none', stroke=self.trail, stroke_width=self.sw * s,
                        stroke_linecap='round', stroke_linejoin='round', opacity=o)
                fr.circle('fig', n + 'gh%d' % gi, gh[0], gh[1], HR * s, z=z - .28 - gi * .01, fill=self.trail, opacity=o)
        self.hist.append((bkd, frd, W_['head']))
        if len(self.hist) > 12:
            self.hist.pop(0)
        sw = self.sw * s
        fr.path('fig', n + 'bk', bkd, z=z, fill='none', stroke=bcol, stroke_width=sw, stroke_linecap='round',
                stroke_linejoin='round', **extra)
        item = st['item']
        if item and item.endswith('_b'):
            self._item(fr, W_, st, item[:-2], z + .05, 'b', extra)
        fr.path('fig', n + 'fr', frd, z=z + .1, fill='none', stroke=col, stroke_width=sw, stroke_linecap='round',
                stroke_linejoin='round', **extra)
        hd = W_['head']
        fr.circle('fig', n + 'hd', hd[0], hd[1], HR * s, z=z + .2, fill=col, **extra)
        f = st['f']
        ang = rad(st['lean'] + st['head'] + st['rot'] * f)
        fwd = (math.cos(ang) * f, math.sin(ang))
        if (st.get('view') or self.view) == 'front':
            for k, sg in (('e1', -1), ('e2', 1)):
                if st.get('shut'):
                    fr.line('fig', n + k, hd[0] + sg * 4.2 * s - 2.4 * s, hd[1] - 0.2 * s, hd[0] + sg * 4.2 * s + 2.4 * s, hd[1] - 0.2 * s, z=z + .21, stroke=self.eye, stroke_width=1.5 * s, stroke_linecap='round', **extra)
                    continue
                fr.circle('fig', n + k, hd[0] + sg * 4.2 * s, hd[1] - 0.5 * s, 1.9 * s, z=z + .21, fill=self.eye, **extra)
        else:
            fr.circle('fig', n + 'e1', hd[0] + fwd[0] * 5.2 * s - fwd[1] * 0, hd[1] + fwd[1] * 5.2 * s - 1.2 * s, 2.0 * s,
                      z=z + .21, fill=self.eye, **extra)
        if item and not item.endswith('_b'):
            self._item(fr, W_, st, item, z + .3, 'f', extra)
        # smears
        key = None
        tip = None
        if item and not item.endswith('_b'):
            tip = self._tip
        cur = {'blade': (W_['fh'], tip) if tip else None, 'foot': (W_['fa'], W_['ff']), 'bfoot': (W_['ba'], W_['bf']), 'fist': (W_['fe'], W_['fh']),
               'bfist': (W_['be'], W_['bh'])}
        self.smh = getattr(self, 'smh', [])
        self.smh.append(cur)
        if len(self.smh) > 6:
            self.smh.pop(0)
        sm = st['sm']
        if sm:
            hist = [h[sm] for h in self.smh if h.get(sm)]
            for q in range(len(hist) - 1):
                a, b = hist[q], hist[q + 1]
                u = (q + 1) / max(1, len(hist) - 1)
                if sm == 'blade':
                    a0 = (a[0][0] * .35 + a[1][0] * .65, a[0][1] * .35 + a[1][1] * .65)
                    b0 = (b[0][0] * .35 + b[1][0] * .65, b[0][1] * .35 + b[1][1] * .65)
                    fr.path('fx', n + 'sm%d' % q, poly([a0, a[1], b[1], b0]), z=z, fill=self.trail, opacity=0.55 * u)
                else:
                    fr.path('fx', n + 'sm%d' % q, poly([a[1], b[1]], False), z=z, fill='none', stroke=self.trail,
                            stroke_width=(self.sw + 6) * s * u, stroke_linecap='round', opacity=0.5 * u)

    def world_from(self, st):
        J = self.joints(st)
        fl = self.floor(st['x'])
        low = max(J['hip'][1] + 3, J['fa'][1] + 3, J['ff'][1] + 3, J['ba'][1] + 3, J['bf'][1] + 3, J['fk'][1] + 3,
                  J['bk'][1] + 3, J['head'][1] + HR * self.s, J['fh'][1] + 3, J['bh'][1] + 3, J['neck'][1] + 3)
        hy = fl - low - st['air']
        hx = st['x']
        return {k: (hx + p[0], hy + p[1]) for k, p in J.items()}, st, fl

    def _item(self, fr, W_, st, item, z, hand, extra):
        s = self.s
        f = st['f']
        h = W_['fh' if hand == 'f' else 'bh']
        fl_ = st['fl' if hand == 'f' else 'bl']
        a = rad(fl_ + st['wa'] + st['rot'] * f * 0)  # from down
        a_rot = a
        # body rotation applies to direction too
        d = (math.sin(a_rot) * f, math.cos(a_rot))
        r = rad(st['rot'] * f)
        d = (d[0] * math.cos(r) - d[1] * math.sin(r), d[0] * math.sin(r) + d[1] * math.cos(r))
        nx, ny = -d[1], d[0]
        n = self.name + 'i' + hand
        ic = self.item_col
        if item == 'katana':
            base = (h[0] - d[0] * 9 * s, h[1] - d[1] * 9 * s)
            gp = (h[0] + d[0] * 5 * s, h[1] + d[1] * 5 * s)
            tip = (h[0] + d[0] * 58 * s, h[1] + d[1] * 58 * s)
            fr.line('fig', n + 'hl', base[0], base[1], gp[0], gp[1], z=z, stroke=ic.get('wrap', '#222'), stroke_width=3.6 * s,
                    stroke_linecap='round', **extra)
            fr.path('fig', n + 'bl', poly([(gp[0] + nx * 1.7 * s, gp[1] + ny * 1.7 * s), (tip[0] + nx * .2, tip[1] + ny * .2),
                                           (gp[0] - nx * 1.3 * s, gp[1] - ny * 1.3 * s)]), z=z + .01, fill=ic.get('blade', '#e8edf2'), **extra)
            fr.line('fig', n + 'gd', gp[0] - nx * 4 * s, gp[1] - ny * 4 * s, gp[0] + nx * 4 * s, gp[1] + ny * 4 * s, z=z + .02,
                    stroke=ic.get('guard', '#c9a24a'), stroke_width=2.4 * s, stroke_linecap='round', **extra)
            self._tip = tip
        elif item == 'staff':
            a0 = (h[0] - d[0] * 52 * s, h[1] - d[1] * 52 * s)
            tip = (h[0] + d[0] * 58 * s, h[1] + d[1] * 58 * s)
            fr.line('fig', n + 'st', a0[0], a0[1], tip[0], tip[1], z=z, stroke=ic.get('wood', '#8a5a3a'), stroke_width=3.8 * s,
                    stroke_linecap='round', **extra)
            fr.line('fig', n + 'sc', tip[0] - d[0] * 7, tip[1] - d[1] * 7, tip[0], tip[1], z=z + .01, stroke=ic.get('cap', '#d9c07a'),
                    stroke_width=4.4 * s, stroke_linecap='round', **extra)
            self._tip = tip
        elif item == 'hammer':
            a0 = (h[0] - d[0] * 14 * s, h[1] - d[1] * 14 * s)
            tip = (h[0] + d[0] * 52 * s, h[1] + d[1] * 52 * s)
            fr.line('fig', n + 'hm', a0[0], a0[1], tip[0], tip[1], z=z, stroke=ic.get('wood', '#8a5a3a'), stroke_width=4 * s,
                    stroke_linecap='round', **extra)
            hw, hh = 15 * s, 11 * s
            c = (tip[0], tip[1])
            pts = [(c[0] + d[0] * hh + nx * hw, c[1] + d[1] * hh + ny * hw), (c[0] + d[0] * hh - nx * hw, c[1] + d[1] * hh - ny * hw),
                   (c[0] - d[0] * hh - nx * hw, c[1] - d[1] * hh - ny * hw), (c[0] - d[0] * hh + nx * hw, c[1] - d[1] * hh + ny * hw)]
            fr.path('fig', n + 'hh', poly(pts), z=z + .01, fill=ic.get('head', '#9aa3ad'), stroke=ic.get('edge', '#444'), stroke_width=1.6, **extra)
            self._tip = (tip[0] + d[0] * hh, tip[1] + d[1] * hh)
        elif item == 'sheath':
            hp = W_['hip']
            dd = (-f * 0.86, 0.5)
            r = rad(st['rot'] * f)
            dd = (dd[0] * math.cos(r) - dd[1] * math.sin(r), dd[0] * math.sin(r) + dd[1] * math.cos(r))
            a0 = (hp[0] + f * 5 * s, hp[1] - 6 * s)
            fr.line('fig', n + 'shth', a0[0] - dd[0] * 14 * s, a0[1] - dd[1] * 14 * s, a0[0] + dd[0] * 44 * s, a0[1] + dd[1] * 44 * s, z=z - .25,
                    stroke=ic.get('sheath', '#3a2a22'), stroke_width=3.4 * s, stroke_linecap='round', **extra)
            self._tip = h
        elif item == 'torch':
            tip = (h[0] + d[0] * 20 * s, h[1] + d[1] * 20 * s)
            fr.line('fig', n + 'tc', h[0] - d[0] * 8, h[1] - d[1] * 8, tip[0], tip[1], z=z, stroke='#5a3a22', stroke_width=3.6 * s, stroke_linecap='round', **extra)
            self._tip = tip
        else:
            self._tip = h

    def _scarf(self, fr, W_, st, z, extra):
        s = self.s
        hd = W_['head']
        f = st['f']
        anchor = (hd[0] - f * 8 * s, hd[1] - 2 * s)
        N = 8
        seg = 6.2 * s
        if self.chain is None:
            self.chain = [[anchor[0] - f * seg * k, anchor[1] + k * 0.5, anchor[0] - f * seg * k, anchor[1] + k * 0.5] for k in range(N)]
        c = self.chain
        for _ in range(2):
            c[0][0], c[0][1] = anchor
            for k in range(1, N):
                x, y, px, py = c[k]
                vx, vy = (x - px) * 0.86, (y - py) * 0.86
                nxp = x + vx - f * 0.35
                nyp = y + vy + 0.45 + 0.35 * math.sin(self.film.t * 9 + k * .8)
                c[k][2], c[k][3] = x, y
                c[k][0], c[k][1] = nxp, nyp
            for k in range(1, N):
                dx, dy = c[k][0] - c[k - 1][0], c[k][1] - c[k - 1][1]
                d = math.hypot(dx, dy) or 1
                c[k][0] = c[k - 1][0] + dx / d * seg
                c[k][1] = c[k - 1][1] + dy / d * seg
        left, right = [], []
        for k in range(N):
            if k == 0:
                nx_, ny_ = 0, 1
            else:
                dx, dy = c[k][0] - c[k - 1][0], c[k][1] - c[k - 1][1]
                d = math.hypot(dx, dy) or 1
                nx_, ny_ = -dy / d, dx / d
            w = (3.0 - 2.4 * k / (N - 1)) * s
            left.append((c[k][0] + nx_ * w, c[k][1] + ny_ * w))
            right.append((c[k][0] - nx_ * w, c[k][1] - ny_ * w))
        fr.path('fig', self.name + 'sc', poly(left + right[::-1]), z=z + .15, fill=self.scarf, **extra)


# ------------------------------------------------------------------ FX


class FX:
    def __init__(self, film):
        self.film = film
        self.n = 0

    def _id(self, p):
        self.n += 1
        return '%s%d' % (p, self.n)

    def add(self, fn):
        self.film.fx.append(fn)

    def dust(self, t0, x, y, n=7, spread=34, size=1.0, col='#cfc7b4', rise=14, life=0.7, layer='fx'):
        base = self._id('du')

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > life:
                return
            u = tau / life
            for k in range(n):
                dirn = (k / max(1, n - 1) - .5) * 2
                sx = dirn * spread * (0.4 + 0.6 * hrand(k, 3))
                px = x + sx * ease('out', u) + (hrand(k, 5) - .5) * 6
                py = y - rise * ease('out', u) * (0.4 + hrand(k, 7)) - 2
                r = (4 + 6 * hrand(k, 9)) * size * (0.5 + 0.9 * ease('out', u))
                fr.circle(layer, '%s_%d' % (base, k), px, py, r, z=5, fill=col, opacity=0.5 * (1 - u) ** 1.4)
        self.add(fn)

    def impact(self, t0, x, y, size=1.0, col='#fff', col2=None, spikes=9, life=0.26, rot=0.0):
        base = self._id('im')
        col2 = col2 or col

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > life:
                return
            u = tau / life
            e = ease('out', u)
            R = (14 + 46 * e) * size
            r0 = R * 0.35 * (1 - u)
            pts = []
            for k in range(spikes * 2):
                a = rad(rot) + k * math.pi / spikes
                rr = (R * (0.65 + 0.7 * hrand(k, 11))) if k % 2 == 0 else r0
                pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
            fr.path('fx', base + 'p', poly(pts), z=9, fill=col, opacity=1 - u * u)
            fr.circle('fx', base + 'c', x, y, R * 0.28 * (1 - u), z=9.1, fill=col2)
            fr.circle('fx', base + 'r', x, y, R * 0.9, z=8.9, fill='none', stroke=col2, stroke_width=3 * (1 - u) * size + .2, opacity=.8 * (1 - u))
        self.add(fn)

    def sparks(self, t0, x, y, n=10, speed=240, ang=-90, spread=70, col='#ffd35a', life=0.5, g=520, ln=0.045, w=2.2):
        base = self._id('sp')

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > life:
                return
            u = tau / life
            for k in range(n):
                a = rad(ang + (hrand(k, 2) - .5) * spread * 2)
                v = speed * (0.45 + 0.75 * hrand(k, 4))
                vx, vy = math.cos(a) * v, math.sin(a) * v
                px = x + vx * tau
                py = y + vy * tau + 0.5 * g * tau * tau
                qx, qy = px - (vx) * ln, py - (vy + g * tau) * ln
                fr.line('fx', '%s_%d' % (base, k), qx, qy, px, py, z=8, stroke=col, stroke_width=w * (1 - u * .6), stroke_linecap='round',
                        opacity=1 - u ** 2)
        self.add(fn)

    def shock(self, t0, x, y, R=90, col='#fff', life=0.45, w=4, squash=0.22):
        base = self._id('sk')

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > life:
                return
            u = tau / life
            e = ease('out', u)
            fr.ellipse('fx', base, x, y, R * e, R * e * squash, z=4, fill='none', stroke=col, stroke_width=w * (1 - u) + .3, opacity=.9 * (1 - u))
        self.add(fn)

    def ring(self, t0, x, y, R=90, col='#fff', life=0.4, w=4):
        base = self._id('rg')

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > life:
                return
            u = tau / life
            e = ease('out', u)
            fr.circle('fx', base, x, y, R * e, z=7, fill='none', stroke=col, stroke_width=w * (1 - u) + .3, opacity=.9 * (1 - u))
        self.add(fn)

    def slash(self, t0, p0, p1, w=14, col='#fff', life=0.22, bow=0.0):
        base = self._id('sl')

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > life:
                return
            u = tau / life
            head = ease('out', min(1, u * 2.2))
            tail = ease('in', clamp((u - .15) / .85)) * .9
            a = (lerp(p0[0], p1[0], tail), lerp(p0[1], p1[1], tail))
            b = (lerp(p0[0], p1[0], head), lerp(p0[1], p1[1], head))
            dx, dy = b[0] - a[0], b[1] - a[1]
            d = math.hypot(dx, dy) or 1
            nx, ny = -dy / d * w * (1 - u) * .5, dx / d * w * (1 - u) * .5
            mx, my = (a[0] + b[0]) / 2 + nx * bow * 4, (a[1] + b[1]) / 2 + ny * bow * 4
            fr.path('fx', base, 'M%s %sQ%s %s %s %sQ%s %s %s %sZ' % (fv(a[0]), fv(a[1]), fv(mx + nx), fv(my + ny), fv(b[0]), fv(b[1]),
                                                                  fv(mx - nx), fv(my - ny), fv(a[0]), fv(a[1])), z=9, fill=col, opacity=1 - u * u)
        self.add(fn)

    def flash(self, t0, dur=0.12, col='#fff', op=0.9):
        base = self._id('fl')

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > dur:
                return
            fr.rect('flash', base, 0, 0, W, H, fill=col, opacity=op * (1 - tau / dur))
        self.add(fn)

    def frames(self, t0, n=2, col='#fff', op=1.0, text=None):
        """Hard impact frames: n full frames of solid colour."""
        base = self._id('if')

        def fn(fr, t):
            if t0 <= t < t0 + n / FPS - 1e-6:
                fr.rect('flash', base, 0, 0, W, H, fill=col, opacity=op)
        self.add(fn)

    def shake(self, t0, amp=8, dur=0.4, freq=34):
        self.film.shakes.append((t0, amp, dur, freq))

    def speed(self, t0, t1, col='#fff', n=14, op=0.5, ang=0, layer='flash'):
        base = self._id('sd')

        def fn(fr, t):
            if t < t0 or t > t1:
                return
            e = min(1, (t - t0) / 0.12, (t1 - t) / 0.12)
            for k in range(n):
                y = hrand(k, 21) * H
                ln = 80 + 220 * hrand(k, 22)
                x = ((hrand(k, 23) * (W + 300) - (t - t0) * (900 + 700 * hrand(k, 24))) % (W + 300)) - 150
                fr.line(layer, '%s_%d' % (base, k), x, y, x + ln, y, z=1, stroke=col, stroke_width=1.2 + 1.8 * hrand(k, 25), opacity=op * e * (.4 + .6 * hrand(k, 26)))
        self.add(fn)

    def caption(self, t0, t1, s, x=W / 2, y=H - 36, size=22, col='#fff', anchor='middle', weight=700, font=SANS, ls=0, pop=0.18):
        base = self._id('cp')

        def fn(fr, t):
            if t < t0 or t > t1:
                return
            e = min(ease('back', (t - t0) / pop), 1.0)
            o = min(1, (t - t0) / 0.1, (t1 - t) / 0.2)
            sz = size * (0.6 + 0.4 * e)
            fr.text('ui', base, x, y, s, z=5, fill=col, font_size=sz, font_family=font, font_weight=weight, text_anchor=anchor,
                    opacity=o, letter_spacing=ls)
        self.add(fn)

    def cracks(self, t0, t1, cx, cy, stages=((0.0, 0.5), (0.5, 1.0)), col='#fff', seed=3, n=9):
        """Glass cracks growing out of a point until t1 (the break)."""
        base = self._id('cr')

        def fn(fr, t):
            if t < t0 or t >= t1:
                return
            u = (t - t0) / (t1 - t0)
            g = ease('out', u)
            for k in range(n):
                a = rad(k * 360 / n + (hrand(k, seed) - .5) * 28)
                L = (120 + 520 * hrand(k, seed + 1)) * g
                pts = [(cx, cy)]
                for q in range(1, 5):
                    ll = L * q / 4
                    j = (hrand(k * 7 + q, seed + 2) - .5) * 26
                    pts.append((cx + math.cos(a) * ll - math.sin(a) * j, cy + math.sin(a) * ll + math.cos(a) * j))
                fr.path('shard', '%s_%d' % (base, k), poly(pts, False), z=1, fill='none', stroke=col, stroke_width=1.6 if k % 2 else 2.4, stroke_linejoin='round', opacity=.9)
            for ring_i, R in enumerate((50, 120, 210)):
                if g * 600 > R:
                    pts = []
                    for k in range(n + 1):
                        a = rad(k * 360 / n)
                        rr = R * (0.85 + 0.3 * hrand(k + ring_i * 9, seed + 5))
                        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * .8))
                    fr.path('shard', '%s_r%d' % (base, ring_i), poly(pts, False), z=1, fill='none', stroke=col, stroke_width=1.3, opacity=.7)
        self.add(fn)

    def shatter(self, t0, cx, cy, col='#101018', edge='#fff', life=1.1, n=11, seed=5):
        """Screen breaks into radial shards that tumble away revealing whatever is under."""
        base = self._id('sh')
        rays = sorted(rad(k * 360 / n + (hrand(k, seed) - .5) * 24) for k in range(n))
        radii = [0, 70, 170, 330, 900]
        cells = []
        for ri in range(len(radii) - 1):
            for ki in range(n):
                a0, a1 = rays[ki], rays[(ki + 1) % n] + (2 * math.pi if ki == n - 1 else 0)
                r0 = radii[ri] * (0.8 + 0.4 * hrand(ri * 31 + ki, seed + 1))
                r1 = radii[ri + 1] * (0.8 + 0.4 * hrand((ri + 1) * 31 + ki, seed + 1))
                if ri == 0:
                    r0 = 0
                pts = [(cx + math.cos(a0) * r0, cy + math.sin(a0) * r0 * .85), (cx + math.cos(a0) * r1, cy + math.sin(a0) * r1 * .85),
                       (cx + math.cos(a1) * r1, cy + math.sin(a1) * r1 * .85), (cx + math.cos(a1) * r0, cy + math.sin(a1) * r0 * .85)]
                if ri == 0:
                    pts = pts[:3] + [(cx, cy)]
                cells.append((ri, ki, pts))

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > life:
                return
            u = tau / life
            for ri, ki, pts in cells:
                mx = sum(p[0] for p in pts) / len(pts)
                my = sum(p[1] for p in pts) / len(pts)
                seed_ = ri * 17 + ki
                dx, dy = mx - cx, my - cy
                d = math.hypot(dx, dy) or 1
                delay = 0.02 + 0.05 * ri + .04 * hrand(seed_, 8)
                tt = max(0.0, tau - delay)
                vx = dx / d * (60 + 160 * hrand(seed_, 6)) * (1 + .5 * ri)
                vy = dy / d * (60 + 120 * hrand(seed_, 7)) - 90
                ox, oy = vx * tt, vy * tt + 0.5 * 900 * tt * tt
                a = (hrand(seed_, 9) - .5) * 5 * tt
                c, sn = math.cos(a), math.sin(a)
                q = [(mx + ox + (px - mx) * c - (py - my) * sn, my + oy + (px - mx) * sn + (py - my) * c) for px, py in pts]
                op = clamp(1 - (tau - 0.05) / (life - 0.05)) ** .8
                fr.path('shard', '%s_%d_%d' % (base, ri, ki), poly(q), z=2, fill=col, opacity=.82 * op, stroke=edge, stroke_width=1.6,
                        stroke_linejoin='round', stroke_opacity=.9 * op)
        self.add(fn)

    def bars(self, t0, t1, h=34, col='#000', speed=0.35):
        base = self._id('br')

        def fn(fr, t):
            if t < t0 - speed or t > t1 + speed:
                return
            e = ease('io', min((t - (t0 - speed)) / speed, ((t1 + speed) - t) / speed, 1))
            fr.rect('bars', base + 'a', 0, -1, W, h * e + 1, fill=col)
            fr.rect('bars', base + 'b', 0, H - h * e, W, h * e + 1, fill=col)
        self.add(fn)

    def burst_particles(self, t0, x, y, n=14, col='#fff', speed=200, life=0.8, g=300, r=3, layer='fx', up=-0.4):
        base = self._id('bp')

        def fn(fr, t):
            tau = t - t0
            if tau < 0 or tau > life:
                return
            u = tau / life
            for k in range(n):
                a = 2 * math.pi * hrand(k, 31)
                v = speed * (0.3 + 0.8 * hrand(k, 32))
                px = x + math.cos(a) * v * tau
                py = y + (math.sin(a) + up) * v * tau + 0.5 * g * tau * tau
                fr.circle(layer, '%s_%d' % (base, k), px, py, r * (0.5 + hrand(k, 33)) * (1 - u * .5), z=6, fill=col, opacity=1 - u * u)
        self.add(fn)


# ------------------------------------------------------------------ words (text that can be kicked, sliced, erased)


class Word:
    def __init__(self, s, x, y, size, col, bold=False, mono=False, strike=False):
        self.s, self.x, self.y, self.size, self.col, self.bold, self.mono, self.strike = s, x, y, size, col, bold, mono, strike
        self.w = tw(s, size, bold, mono)
        self.fx = []  # (t, kind, params)

    def center(self):
        return self.x + self.w / 2, self.y - self.size * 0.35

    def fly(self, t, vx, vy, spin=0.0, g=900, land=None):
        self.fx.append((t, 'fly', (vx, vy, spin, g, land)))
        return self

    def erase(self, t, dur=0.3):
        self.fx.append((t, 'erase', dur))
        return self

    def restore(self, t, dur=0.3):
        self.fx.append((t, 'restore', dur))
        return self

    def hop(self, t, h=10, dur=0.3):
        self.fx.append((t, 'hop', (h, dur)))
        return self

    def state(self, t):
        x, y, rot, op = 0.0, 0.0, 0.0, 1.0
        for ft, kind, p in sorted(self.fx, key=lambda e: e[0]):
            if t < ft:
                break
            tau = t - ft
            if kind == 'fly':
                vx, vy, spin, g, land = p
                tt = tau
                yy = vy * tt + 0.5 * g * tt * tt
                if land is not None and yy > land:
                    yy = land
                    tt2 = (-vy + math.sqrt(vy * vy + 2 * g * land)) / g
                    tt = tt2
                x, y, rot = vx * tt, yy, spin * tt
            elif kind == 'erase':
                op = 1 - clamp(tau / p)
                x, y, rot, op = x, y, rot, op
            elif kind == 'restore':
                x, y, rot = 0.0, 0.0, 0.0
                op = clamp(tau / p)
            elif kind == 'hop':
                h, d = p
                if tau < d:
                    y = -4 * h * (tau / d) * (1 - tau / d)
        return x, y, rot, op

    def draw(self, fr, t, key, layer='back', z=0.0):
        x, y, rot, op = self.state(t)
        cx, cy = self.center()
        a = dict(fill=self.col, font_size=self.size, font_family=MONO if self.mono else SANS, font_weight=700 if self.bold else 400,
                 text_length=self.w, length_adjust='spacingAndGlyphs', opacity=op)
        if abs(rot) > 0.01:
            a['rot'] = (rot * 57.3 * 0.1 if False else math.degrees(rot), cx + x, cy + y)
        fr.text(layer, key, self.x + x, self.y + y, self.s, z=z, **a)
        if self.strike:
            fr.line(layer, key + 's', self.x, self.y - self.size * .33, self.x + self.w, self.y - self.size * .33, z=z + .01, stroke=self.col, stroke_width=1.8, opacity=op)


# ------------------------------------------------------------------ film


class Film:
    def __init__(self, name, dur, bg='#000', title=''):
        self.name, self.T, self.bg, self.title = name, dur, bg, title
        self.N = int(round(dur * FPS))
        self.actors, self.fx, self.shakes = [], [], []
        self.fxm = FX(self)
        self.statics = []      # (layer, z, svg, parallax, windows)
        self.defs = ''
        self.cam_keys = [(0, (W / 2, H / 2, 1.0, 0.0))]
        self.cam_follow = None
        self.cam_smooth = 0.0
        self.cam_cuts = []
        self.draw_hooks = []
        self.words = []
        self.parallax = {'sky': 0.0, 'far': 0.25, 'mid': 0.55, 'near': 0.85}
        self.t = 0.0
        self._cam = None
        self.splits = []
        self.backdrops = []

    # ---- authoring helpers
    def static(self, layer, svg, z=0.0, windows=None, parallax=None):
        self.statics.append((layer, z, svg, parallax, windows))

    def cam(self, t, cx, cy, z=1.0, rot=0.0, ease_='io'):
        self.cam_keys.append((t, (cx, cy, z, rot), ease_))
        self.cam_keys.sort(key=lambda k: k[0])

    def split(self, t0, p0, p1, life=1.4, newbg='#000', gap=620):
        """Slash the screen along p0->p1. The two halves of the world slide apart and reveal newbg."""
        self.splits.append((t0, p0, p1, life, newbg, gap))

    def backdrop(self, t0, color, t1=1e9):
        self.backdrops.append((t0, color, t1))

    def cut(self, t):
        self.cam_cuts.append(t)

    def hook(self, fn):
        self.draw_hooks.append(fn)

    def actor(self, *a, **k):
        return Actor(self, *a, **k)

    # ---- camera
    def camera(self, t):
        tgt = list(kf(self.cam_keys, t))
        if self.cam_follow:
            o = self.cam_follow(t, tgt)
            if o:
                tgt = list(o)
        if self._cam is None or any(abs(t - c) < 0.5 / FPS for c in self.cam_cuts) or self.cam_smooth <= 0:
            self._cam = tgt
        else:
            k = 1 - (1 - self.cam_smooth) ** 1
            self._cam = [lerp(a, b, k) for a, b in zip(self._cam, tgt)]
        cx, cy, z, rot = self._cam
        sx = sy = 0.0
        for t0, amp, dur, freq in self.shakes:
            tau = t - t0
            if 0 <= tau < dur:
                d = (1 - tau / dur) ** 2 * amp
                sx += math.sin(tau * freq * 1.7 + t0 * 3) * d
                sy += math.cos(tau * freq * 2.3 + t0 * 5) * d * 0.8
        return cx, cy, z, rot, sx, sy

    # ---- simulation
    def sim(self, record):
        recs = {}
        cams = []
        for i in range(self.N):
            t = i / FPS
            self.t = t
            fr = Frame()
            for a in self.actors:
                a.draw(fr, t, i)
            for fn in self.fx:
                fn(fr, t)
            for h in self.draw_hooks:
                h(fr, t, i)
            for wi, w in enumerate(self.words):
                w.draw(fr, t, 'w%d' % wi)
            cam = self.camera(t)
            if i in record:
                ri = record[i]
                cams.append(cam)
                for layer, z, key, tag, text, a in fr.items:
                    k = (layer, key)
                    if k not in recs:
                        recs[k] = Rec(len(record), (layer, z, key, tag, text))
                    recs[k].put(ri, a)
        return recs, cams

    def build(self, frames=None):
        if frames is None:
            frames = list(range(self.N))
        record = {f: i for i, f in enumerate(frames)}
        n = len(frames)
        dur = self.T if n > 1 else 1
        recs, cams = self.sim(record)
        by_layer = {l: [] for l in ALL_LAYERS}
        for (layer, key), rec in recs.items():
            by_layer[layer].append((rec.meta[1], 1, rec_xml(rec, n, dur)))
        for layer, z, svg, par, win in self.statics:
            if win:
                vis = [False] * n
                for ri, f in enumerate(frames):
                    t = f / FPS
                    vis[ri] = any(a <= t < b for a, b in win)
                vch = changes(['visible' if v else 'hidden' for v in vis])
                an_ = anim_xml('visibility', vch, n, dur) if len(vch) > 1 else ''
                st_ = '' if vis[0] else ' visibility="hidden"'
                if len(vch) > 1:
                    st_ = ''
                svg = '<g%s>%s%s</g>' % (st_, svg, an_)
            by_layer[layer].append((z, 0, svg))

        def tf(name, vals):
            ch = changes(vals)
            if len(ch) == 1:
                return None, ch[0][1]
            return anim_xml(name, ch, n, dur), ch[0][1]

        out = []
        # layer groups with parallax
        for layer in WORLD_LAYERS:
            items = sorted(by_layer[layer], key=lambda e: (e[0], e[1]))
            if not items:
                continue
            p = self.parallax.get(layer, 1.0)
            for l2, z, svg, par, win in []:
                pass
            vals = ['%s %s' % (fv(-p * c[0]), fv(-c[1])) for c in cams]
            a, v0 = tf('tr', vals)
            out.append('<g transform="translate(%s)">%s%s</g>' % (v0, a or '', ''.join(x[2] for x in items)))
        world = ''.join(out)
        a1, v1 = tf('tr', ['%s %s' % (fv(W / 2 + c[4]), fv(H / 2 + c[5])) for c in cams])
        a2, v2 = tf('rot', [fv(c[3]) for c in cams])
        a3, v3 = tf('sc', [fv(c[2]) for c in cams])
        a1 = (a1 or '').replace('attributeName="transform" type="translate" additive="sum"', 'attributeName="transform" type="translate"')
        a2 = (a2 or '').replace(' additive="sum"', '')
        a3 = (a3 or '').replace(' additive="sum"', '')
        cam_open = ('<g transform="translate(%s)">%s<g transform="rotate(%s)">%s<g transform="scale(%s)">%s' % (v1, a1, v2, a2, v3, a3))
        cam_close = '</g></g></g>'
        screen = ''
        for layer in SCREEN_LAYERS:
            items = sorted(by_layer[layer], key=lambda e: (e[0], e[1]))
            screen += ''.join(x[2] for x in items)
        wrap = '<g id="W">%s%s%s</g>' % (cam_open, world, cam_close)
        extra = ''
        defs = self.defs
        for si, (t0, p0, p1, life, newbg, gap) in enumerate(self.splits):
            dx, dy = p1[0] - p0[0], p1[1] - p0[1]
            d = math.hypot(dx, dy)
            dx, dy = dx / d, dy / d
            nx, ny = -dy, dx
            L = 3000
            A = [(p0[0] - dx * L, p0[1] - dy * L), (p0[0] + dx * L, p0[1] + dy * L)]
            for sgn, nm in ((1, 'a'), (-1, 'b')):
                q = [A[0], A[1], (A[1][0] + nx * L * sgn, A[1][1] + ny * L * sgn), (A[0][0] + nx * L * sgn, A[0][1] + ny * L * sgn)]
                defs += '<clipPath id="sp%d%s"><path d="%s"/></clipPath>' % (si, nm, poly(q))
                vals, vis = [], []
                for f in frames:
                    t = f / FPS
                    u = clamp((t - t0) / life)
                    e = ease('in', u) * gap if u < 1 else gap
                    e2 = ease('out', clamp((t - t0) / 0.18)) * 14
                    vals.append('%s %s' % (fv(nx * (e2 + e) * sgn + dx * e * .12 * sgn), fv(ny * (e2 + e) * sgn + dy * e * .12 * sgn)))
                    vis.append('visible' if t0 <= t < t0 + life + 0.05 else 'hidden')
                ach, v0 = tf('tr', vals)
                vch = changes(vis)
                va = anim_xml('visibility', vch, n, dur) if len(vch) > 1 else ''
                extra += ('<g clip-path="url(#sp%d%s)" transform="translate(%s)" visibility="%s">%s%s<use href="#W"/></g>'
                          % (si, nm, v0, vis[0], (ach or '').replace(' additive="sum"', ''), va))
            vis2 = ['visible' if f / FPS >= t0 else 'hidden' for f in frames]
            vch2 = changes(vis2)
            bd = ('<rect width="%d" height="%d" fill="%s" visibility="%s">%s</rect>' % (W, H, newbg, vis2[0], anim_xml('visibility', vch2, n, dur) if len(vch2) > 1 else ''))
            extra = bd + extra
        for bd_ in self.backdrops:
            t0, color = bd_[0], bd_[1]
            t1 = bd_[2] if len(bd_) > 2 else 1e9
            vis2 = ['visible' if t0 <= f / FPS < t1 else 'hidden' for f in frames]
            vch2 = changes(vis2)
            extra += '<rect width="%d" height="%d" fill="%s" visibility="%s">%s</rect>' % (W, H, color, vis2[0], anim_xml('visibility', vch2, n, dur) if len(vch2) > 1 else '')
        title = esc(self.title)
        return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" role="img">'
                '<title>%s</title><defs>%s</defs><rect width="%d" height="%d" fill="%s"/>%s%s%s</svg>\n'
                % (W, H, W, H, title, defs, W, H, self.bg, wrap, extra, screen))
