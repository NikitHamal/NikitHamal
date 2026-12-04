"""Move library and scene dressing shared by the films.

Every move returns a clip (K or Fn). Poses are written for a figure facing +x and are mirrored by the
clip's facing sign `f`, so a figure fighting left uses the exact same pose with f=-1.
Moves expose .hit (seconds into the clip where the strike lands) so VFX can be tied to it.
"""
import math
from engine import *

# ------------------------------------------------------------------ poses (angles from straight down, forward positive)
STAND = P()
READY = P(lean=8, ft=36, fs=-14, bt=-28, bs=-14, fu=60, fl=86, bu=38, bl=92, wa=52)
HIGH = P(lean=-8, ft=24, fs=6, bt=-26, bs=-18, fu=150, fl=168, bu=138, bl=158, wa=-8)
CHOPD = P(lean=26, ft=52, fs=-6, bt=-34, bs=-14, fu=92, fl=98, bu=70, bl=92, wa=-6)
SWEEP_W = P(lean=16, ft=44, fs=-16, bt=-40, bs=-24, fu=62, fl=60, bu=50, bl=58, wa=-150)
SWEEP_S = P(lean=30, ft=62, fs=-12, bt=-46, bs=-26, fu=84, fl=92, bu=70, bl=84, wa=-4)
THRUST_W = P(lean=14, ft=40, fs=-18, bt=-36, bs=-20, fu=24, fl=70, bu=10, bl=60, wa=20)
THRUST_S = P(lean=30, ft=62, fs=-10, bt=-48, bs=-22, fu=92, fl=90, bu=80, bl=88, wa=0)
RISE_W = P(lean=20, ft=50, fs=-20, bt=-40, bs=-30, fu=30, fl=50, bu=20, bl=40, wa=-100)
RISE_S = P(lean=-8, ft=34, fs=-4, bt=-28, bs=-12, fu=140, fl=160, bu=120, bl=150, wa=8)
PARRY = P(lean=4, ft=34, fs=-10, bt=-28, bs=-12, fu=100, fl=122, bu=84, bl=130, wa=34)
DUCK = P(lean=34, ft=74, fs=-44, bt=-22, bs=-84, fu=70, fl=96, bu=50, bl=90, wa=30)
HOP = P(lean=-16, ft=26, fs=16, bt=-14, bs=-34, fu=70, fl=90, bu=48, bl=84, wa=40)
DRAW_A = P(lean=14, ft=40, fs=-14, bt=-30, bs=-16, fu=-10, fl=50, bu=30, bl=70)
STAND_H = P(lean=4, ft=8, fs=3, bt=-8, bs=-3, fu=34, fl=64, bu=26, bl=48)  # hand on hilt
HIT_A = P(lean=-30, head=-18, ft=28, fs=14, bt=-12, bs=-26, fu=-40, fl=-56, bu=-62, bl=-74)
LIE = P(lean=0, rot=-86, ft=10, fs=6, bt=-6, bs=-2, fu=30, fl=40, bu=-20, bl=-10)
KNEEL = P(lean=10, ft=88, fs=-90, bt=-70, bs=-98, fu=20, fl=44, bu=14, bl=40)
PUNCH_W = P(lean=12, ft=40, fs=-14, bt=-32, bs=-18, fu=-28, fl=-56, bu=62, bl=88)
PUNCH_S = P(lean=26, ft=54, fs=-8, bt=-40, bs=-20, fu=92, fl=92, bu=-24, bl=-40)
KICK_W = P(lean=-6, ft=70, fs=-50, bt=-8, bs=-6, fu=-20, fl=10, bu=50, bl=80)
KICK_S = P(lean=-20, ft=96, fs=84, bt=-4, bs=-4, fu=-34, fl=-2, bu=46, bl=70)
LOW_KICK_S = P(lean=-30, ft=88, fs=88, bt=10, bs=6, fu=-40, fl=-10, bu=50, bl=60, rot=0)
TUCK = P(lean=24, ft=100, fs=-60, bt=90, bs=-70, fu=80, fl=140, bu=70, bl=130)
STRETCH = P(lean=-6, ft=14, fs=10, bt=-16, bs=-12, fu=160, fl=172, bu=150, bl=170)
LAND = P(lean=30, ft=72, fs=-48, bt=-34, bs=-70, fu=70, fl=96, bu=40, bl=80)
SIT_FRONT = P(lean=0, ft=-72, fs=100, bt=72, bs=-100, fu=-24, fl=-4, bu=24, bl=4)
CHEER = P(lean=-4, ft=10, fs=4, bt=-10, bs=-4, fu=160, fl=176, bu=150, bl=170)
SHRUG = P(lean=2, fu=38, fl=96, bu=-30, bl=40)
POINT = P(lean=4, fu=92, fl=92, bu=-12, bl=20)
SLUMP = P(lean=28, head=18, ft=8, fs=4, bt=-6, bs=-2, fu=2, fl=16, bu=-6, bl=8)
CROUCH_HAND = P(lean=36, ft=72, fs=-44, bt=-26, bs=-82, fu=30, fl=14, bu=44, bl=20)


def at(pose, x=None, **kw):
    d = dict(pose)
    d.update(kw)
    if x is not None:
        d['x'] = x
    return d


# ------------------------------------------------------------------ moves


def stand(x, f=1, dur=0.5, pose=None, item=None):
    p = at(pose or STAND, x)
    return K((0, p), (dur, p), f=f, item=item)


def strike(x, f, wpose, spose, dx, wind=.26, hit_dur=.08, hold=.06, rec=.32, item=None, base=None, wx=-6, sm=None, wind_ease='io'):
    """Generic anticipation, strike, hold, recover."""
    base = base or READY
    sm = sm or ('blade' if item in ('katana', 'staff', 'hammer') else None)
    k = K((0, at(base, x)),
          (wind, at(wpose, x + f * wx), wind_ease),
          (wind + hit_dur, at(spose, x + f * dx, sm=sm), 'snap'),
          (wind + hit_dur + hold, at(spose, x + f * dx, sm=None), 'lin'),
          (wind + hit_dur + hold + rec, at(base, x + f * dx), 'io'), f=f, item=item)
    k.hit = wind + hit_dur
    return k


def chop(x, f, dx=30, **kw):
    return strike(x, f, HIGH, CHOPD, dx, item=kw.pop('item', 'katana'), **kw)


def sweep(x, f, dx=34, **kw):
    return strike(x, f, SWEEP_W, SWEEP_S, dx, item=kw.pop('item', 'katana'), **kw)


def thrust(x, f, dx=60, **kw):
    return strike(x, f, THRUST_W, THRUST_S, dx, item=kw.pop('item', 'katana'), **kw)


def rising(x, f, dx=30, **kw):
    return strike(x, f, RISE_W, RISE_S, dx, item=kw.pop('item', 'katana'), **kw)


def punch(x, f, dx=26, **kw):
    return strike(x, f, PUNCH_W, PUNCH_S, dx, sm='fist', base=kw.pop('base', READY.copy() if False else P(lean=8, ft=34, fs=-12, bt=-26, bs=-12, fu=44, fl=96, bu=30, bl=100)), **kw)


def kick(x, f, dx=24, high=True, **kw):
    return strike(x, f, KICK_W, KICK_S if high else LOW_KICK_S, dx, sm='foot', base=kw.pop('base', P(lean=6, ft=20, fs=-6, bt=-20, bs=-10, fu=40, fl=90, bu=30, bl=80)), wind=kw.pop('wind', .24), **kw)


def parry(x, f, dur=.5, item='katana', slide=0, base=None):
    k = K((0, at(base or READY, x)), (.08, at(PARRY, x), 'out'), (dur, at(PARRY, x - f * slide), 'out'), f=f, item=item)
    k.hit = .08
    return k


def duck(x, f, dur=.5, item='katana'):
    k = K((0, at(READY, x)), (.1, at(DUCK, x), 'out'), (dur - .15, at(DUCK, x)), (dur, at(READY, x), 'io'), f=f, item=item)
    return k


def hop_back(x, f, dx=60, h=26, dur=.42, item='katana', pose=HOP):
    def fn(tau):
        u = clamp(tau / dur)
        st = at(pose, x - f * dx * ease('out', u))
        st['air'] = 4 * h * u * (1 - u)
        st['lean'] = lerp(pose['lean'], 4, u * u)
        return st
    return Fn(fn, dur, f, item)


def leap(x0, x1, f, h=90, dur=.8, spin=0, item=None, pre=.0, up=LAND, mid=TUCK, down=LAND, tuck_amt=1.0, base=None, sm=None):
    """Parabolic jump. spin = degrees of forward rotation over the flight (positive = forward flip)."""
    def fn(tau):
        u = clamp(tau / dur)
        x = lerp(x0, x1, u)
        tk = math.sin(math.pi * u) ** 0.8 * tuck_amt
        st = {}
        for k in NUM:
            a = up.get(k, IDLE[k]) if u < .5 else down.get(k, IDLE[k])
            st[k] = lerp(a, mid.get(k, IDLE[k]), tk)
        st['x'] = x
        st['air'] = 4 * h * u * (1 - u)
        st['rot'] = spin * ease('io', clamp((u - .12) / .76))
        st['sm'] = sm
        return st
    return Fn(fn, dur, f, item)


def hit_react(x, f, dx=70, dur=.55, fall=False, item=None, tint_frames=2):
    """Knocked away from the attacker (f is the facing of the victim; knockback is behind them)."""
    def fn(tau):
        u = clamp(tau / dur)
        e = ease('out', u)
        st = at(HIT_A, x - f * dx * e)
        st['air'] = 14 * 4 * u * (1 - u) if fall else 5 * math.sin(math.pi * u)
        if fall:
            st['rot'] = -86 * ease('in', clamp((u - .35) / .65)) - 14 * math.sin(math.pi * clamp(u * 2))
        st['tint'] = '#ffffff' if tau < tint_frames / FPS else None
        return st
    return Fn(fn, dur, f, item)


def lie(x, f, dur=.6, item=None):
    p = at(LIE, x)
    return K((0, p), (dur, p), f=f, item=item)


def getup(x, f, dur=.8, item=None):
    return K((0, at(LIE, x)), (dur * .35, at(KNEEL, x), 'out'), (dur * .7, at(KNEEL, x), 'lin'), (dur, at(READY, x), 'io'), f=f, item=item)


def draw_sword(x, f, dur=.5, sheath=True):
    k = K((0, at(STAND_H, x), 'io', ), (dur * .45, at(DRAW_A, x), 'out', ), (dur * .7, at(P(lean=12, ft=38, fs=-14, bt=-30, bs=-16, fu=70, fl=96, bu=40, bl=92, wa=40), x, sm='blade'), 'snap'),
          (dur, at(READY, x), 'out'), f=f, item='katana')
    k.hit = dur * .45
    return k


def run_to(x0, x1, dur, f=None, item=None, kind='run', base=None, sm=None, freq=None):
    return Move(x0, x1, dur, kind, f=f, item=item, base=base, sm=sm, freq=freq)


def turn(x, f, dur=.3, item=None, pose=None):
    p = at(pose or READY, x)
    return K((0, p), (dur, p), f=f, item=item)


def point_to(x, f, dur=.8, item=None):
    return K((0, at(STAND, x)), (.2, at(POINT, x, lean=8), 'out'), (dur, at(POINT, x, lean=8)), f=f, item=item)


# ------------------------------------------------------------------ scene dressing (static + native SMIL loops)


def gradient(gid, stops, x2=0, y2=1):
    s = ''.join('<stop offset="%s" stop-color="%s"/>' % (o, c) for o, c in stops)
    return '<linearGradient id="%s" x1="0" y1="0" x2="%d" y2="%d">%s</linearGradient>' % (gid, x2, y2, s)


def hills(color, base, amp, seed, x0=-600, x1=1600, step=60, op=1.0):
    pts = []
    x = x0
    while x <= x1:
        y = base - amp * (0.5 + 0.5 * math.sin(x * 0.006 + seed) * math.sin(x * 0.0023 + seed * 2.1)) - amp * 0.3 * math.sin(x * 0.013 + seed * 3)
        pts.append((x, y))
        x += step
    d = 'M%s %sL' % (fv(x0), 600) + 'L'.join('%s %s' % (fv(a), fv(b)) for a, b in pts) + 'L%s 600Z' % fv(x1)
    return '<path d="%s" fill="%s" opacity="%s"/>' % (d, color, op)


def grass(n, color, y, x0=-500, x1=1500, seed=1, hmin=8, hmax=22, sway=2.0, dur=3.2, op=1.0):
    out = []
    for i in range(n):
        x = x0 + (x1 - x0) * hrand(i, seed)
        h = hmin + (hmax - hmin) * hrand(i, seed + 1)
        lean = (hrand(i, seed + 2) - .5) * 8
        ph = -hrand(i, seed + 3) * dur
        d = 'M%s %sQ%s %s %s %s' % (fv(x), fv(y), fv(x + lean * .4), fv(y - h * .6), fv(x + lean), fv(y - h))
        out.append('<path d="%s" stroke="%s" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="%s">'
                   '<animateTransform attributeName="transform" type="skewX" values="0;%s;0;%s;0" dur="%ss" begin="%ss" repeatCount="indefinite"/></path>'
                   % (d, color, op, fv(-sway * 2), fv(sway), fv(dur), fv(ph)))
    return '<g>%s</g>' % ''.join(out)


def drift(n, color, y0, y1, dur=(6, 11), seed=1, kind='leaf', size=(3, 6), x0=-400, x1=1400, rise=0, op=1.0):
    """Things that drift across the screen on endless native loops (leaves, petals, embers, snow)."""
    out = []
    for i in range(n):
        y = lerp(y0, y1, hrand(i, seed))
        d = lerp(dur[0], dur[1], hrand(i, seed + 1))
        sz = lerp(size[0], size[1], hrand(i, seed + 2))
        dy = (60 + 80 * hrand(i, seed + 3)) * (-1 if rise else 1)
        path = 'M%d %s C%d %s %d %s %d %s' % (x1, fv(y), x1 - 400, fv(y + dy * .8), x1 - 800, fv(y - dy * .5), x0, fv(y + dy))
        if kind == 'leaf':
            shape = '<path d="M0 0C%s %s %s %s %s 0C%s %s %s %s 0 0Z" fill="%s" opacity="%s"/>' % (fv(sz * .5), fv(-sz * .7), fv(sz * 1.2), fv(-sz * .5), fv(sz * 1.6), fv(sz), fv(sz * .6), fv(sz * .5), fv(sz * .3), color, op)
        else:
            shape = '<circle r="%s" fill="%s" opacity="%s"/>' % (fv(sz * .4), color, op)
        spin = '<animateTransform attributeName="transform" type="rotate" values="0;360" dur="%ss" begin="%ss" repeatCount="indefinite"/>' % (fv(d * .4), fv(-hrand(i, seed + 5) * d))
        out.append('<g><g>%s%s</g><animateMotion path="%s" dur="%ss" begin="%ss" repeatCount="indefinite"/></g>' % (shape, spin if kind == 'leaf' else '', path, fv(d), fv(-hrand(i, seed + 4) * d)))
    return '<g>%s</g>' % ''.join(out)


def twinkle(n, color, y0, y1, x0=-500, x1=1500, seed=1, rmax=1.6):
    out = []
    for i in range(n):
        x = lerp(x0, x1, hrand(i, seed))
        y = lerp(y0, y1, hrand(i, seed + 1))
        r = 0.6 + (rmax - .6) * hrand(i, seed + 2)
        d = 2 + 3 * hrand(i, seed + 3)
        out.append('<circle cx="%s" cy="%s" r="%s" fill="%s"><animate attributeName="opacity" values="1;.25;1" dur="%ss" begin="%ss" repeatCount="indefinite"/></circle>'
                   % (fv(x), fv(y), fv(r), color, fv(d), fv(-hrand(i, seed + 4) * d)))
    return '<g>%s</g>' % ''.join(out)


def vignette(gid='vg', col='#000', op=0.45):
    return ('<radialGradient id="%s" cx=".5" cy=".5" r=".78"><stop offset=".55" stop-color="%s" stop-opacity="0"/>'
            '<stop offset="1" stop-color="%s" stop-opacity="%s"/></radialGradient>' % (gid, col, col, op))
