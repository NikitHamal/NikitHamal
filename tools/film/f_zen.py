"""Zen. A monk on a stone is swarmed by notifications. One breath, and everything pops."""
from engine import *
from fx import *
from common import *

ID = 'zen'
ALT = 'Nikit Hamal. A stick monk meditating on a stone is swarmed by notifications, takes one breath, and rises into the sun.'
CREAM, INK, SUN, SAND = '#f4e7cf', '#1c1b19', '#e4572e', '#e3d2ae'
GY = 330


def make():
    F = Film(ID, 21.0, CREAM, 'Nikit Hamal. Zen')
    cam = F.cam
    cam.set(0, cx=500, cy=262, z=1.5)
    # ------------------------------------------------ world
    F.static('<rect x="-300" y="%d" width="1700" height="400" fill="%s"/>' % (GY + 30, SAND) +
             ''.join('<path d="M%d %dh%d" stroke="#c9b68e" stroke-width="2"/>' % (x, GY + 40 + i * 14, 60 + (i * 37) % 90) for i, x in enumerate(range(-200, 1200, 130))) , 1, .6)
    F.static('<path d="M-300 %dH1400" stroke="#cdb98f" stroke-width="3"/>' % (GY + 30), 2, .6)
    F.static('<path d="M360 %d h280 q30 0 30 24 v30 q-60 18 -340 0 v-30 q0 -24 30 -24z" fill="#2b2a28"/>' % (GY - 2), 3, 1)
    F.static('<path d="M376 %dh248" stroke="#4a4843" stroke-width="3" stroke-linecap="round"/>' % (GY + 1), 4, 1)

    def sun(t):
        rise = min(1, t / 3.0)
        y = 210 - 55 * EASE['out'](rise) + (0 if t < 18 else -(t - 18) * 20)
        calm = 1.0 if (t < 3.2 or t > 10.3) else max(.35, 1 - min(1, (t - 3.2) / 3) * .65)
        o = '<circle cx="500" cy="%s" r="96" fill="%s" opacity="%s"/>' % (f(y), SUN, f2(calm))
        o += '<circle cx="500" cy="%s" r="132" fill="%s" opacity="%s"/>' % (f(y), SUN, f2(.12 * calm))
        return o
    F.add(sun, .5, .1)

    def rays(t):
        if not 11.0 < t < 19.0:
            return ''
        k = min(1, (t - 11.0) / 1.2) * (1 if t < 18 else 1)
        o = ''
        a0 = t * .25
        for i in range(16):
            a = a0 + i * math.tau / 16
            o += '<path d="M500 %s L%s %s L%s %s Z" fill="%s" opacity="%s"/>' % (f(212 - (t - 18) * 20 if t > 18 else 156), f(500 + math.cos(a) * 900), f(156 + math.sin(a) * 900), f(500 + math.cos(a + .08) * 900), f(156 + math.sin(a + .08) * 900), SUN, f2(.11 * k))
        return o
    F.add(rays, .8, .1)
    F.add(drift(0, 21, SUN, 14, 3, 40, 60, 5, 30), 205, None)

    # ------------------------------------------------ hero
    me = F.actor(Actor(INK, CREAM, cf='#4a4843', gy=GY, x=500, k=1.3, sw=6.6, band=SUN, seed=5), 60)
    me.pose(0, .01, 'sit').to(0, .01, 'lin', eye=.08, lean=1, face=1)
    me.set(0, hip=0)
    for i in range(6):
        me.to(.2 + i * 1.8, .9, 'io', lean=-1.5).to(1.1 + i * 1.8, .9, 'io', lean=3)
    cam.to(0, 3.2, 'io', z=1.6, cy=270)

    # ------------------------------------------------ notifications
    rng = random.Random(4)
    N = 16
    B = []
    for i in range(N):
        side = -1 if i % 2 else 1
        B.append(dict(ta=3.2 + i * .28, sx=500 + side * rng.uniform(560, 700), sy=rng.uniform(-60, 380), rx=rng.uniform(120, 230), ry=rng.uniform(50, 110),
                      ph=rng.uniform(0, 6.28), dirn=side, col=INK if i % 3 else SUN, pop=10.45 + i * .035, sc=rng.uniform(.9, 1.35)))
    FREEZE, POP = 10.1, 10.45
    hx0 = 500

    def bubbles(t):
        if t < 3.2 or t > 11.2:
            return ''
        hx, hy = me.w(t, 'head')
        o = ''
        for b in B:
            if t < b['ta'] - .01:
                continue
            u = min(1, (t - b['ta']) / 1.1)
            tt = min(t, FREEZE)
            w = 1.2 + (tt - 3.2) * .55
            ang = b['ph'] + w * (tt - 3.2) * b['dirn'] * .9
            ox, oy = hx + math.cos(ang) * b['rx'], hy - 10 + math.sin(ang) * b['ry']
            e = EASE['out5'](u)
            x, y = b['sx'] + (ox - b['sx']) * e, b['sy'] + (oy - b['sy']) * e
            if t >= b['pop']:
                continue
            sc = b['sc'] * (1 + .08 * math.sin(t * 9 + b['ph'])) * (1.0 if t < b['pop'] - .05 else 1.4)
            if FREEZE < t:
                x += math.sin(t * 60 + b['ph']) * 1.6
            far = math.sin(ang) < 0
            col = b['col']
            o += ('<g transform="translate(%s %s) rotate(%s) scale(%s)" opacity="%s"><rect x="-17" y="-12" width="34" height="24" rx="7" fill="%s"/>'
                  '<rect x="-10" y="-5" width="16" height="3.4" rx="1.7" fill="%s"/><rect x="-10" y="2" width="22" height="3.4" rx="1.7" fill="%s" opacity=".7"/>'
                  '<circle cx="15" cy="-12" r="6" fill="%s"/></g>') % (f(x), f(y), f(math.sin(t * 5 + b['ph']) * 8), f2(sc), '.55' if far else '1', col, CREAM, CREAM, SUN if col == INK else INK)
        return o
    F.add(bubbles, 70)
    # pops
    for b in B:
        tp = b['pop']
        def mk(b=b):
            def fn(t):
                if not b['pop'] <= t < b['pop'] + .5:
                    return ''
                hx, hy = me.w(b['pop'], 'head')
                ang = b['ph'] + (1.2 + (FREEZE - 3.2) * .55) * (FREEZE - 3.2) * b['dirn'] * .9
                x, y = hx + math.cos(ang) * b['rx'], hy - 10 + math.sin(ang) * b['ry']
                u = (t - b['pop']) / .5
                o = ''
                for k in range(7):
                    a = k * math.tau / 7 + b['ph']
                    r = 70 * EASE['out'](u)
                    o += '<circle cx="%s" cy="%s" r="%s" fill="%s" opacity="%s"/>' % (f(x + math.cos(a) * r), f(y + math.sin(a) * r + 24 * u * u), f(5 * (1 - u) + 1), b['col'], f2(1 - u))
                o += '<circle cx="%s" cy="%s" r="%s" fill="none" stroke="%s" stroke-width="3" opacity="%s"/>' % (f(x), f(y), f(10 + 50 * u), SUN, f2(1 - u))
                return o
            return fn
        F.add(mk(), 71)

    def scribbles(t):
        if not 4.0 < t < FREEZE:
            return ''
        k = min(1, (t - 4.0) / 4)
        hx, hy = me.w(t, 'head')
        rr = random.Random(int(t * 24))
        o = ''
        for _ in range(int(3 + k * 12)):
            a = rr.uniform(0, 6.28)
            r = rr.uniform(26, 70)
            x, y = hx + math.cos(a) * r, hy + math.sin(a) * r
            o += '<path d="M%s %sl6 -9 l6 9 l6 -9" stroke="%s" stroke-width="2" fill="none" stroke-linecap="round" opacity="%s"/>' % (f(x), f(y), INK, f2(.4 + .5 * rr.random()))
        return o
    F.add(scribbles, 72)
    # human reaction
    me.to(3.4, .2, 'out', eye=.08, brow=-.5)
    me.pose(4.4, .3, 'sit', 'out', eye=.08, brow=1, head=8, la=40, le=110, ra=46, re=104, lean=6)
    me.pose(6.0, .3, 'cower', 'io', eye=.08, brow=1, ll=70, lk=152, rl=84, rk=150, lean=22, la=100, le=130, ra=110, re=130)
    for i in range(10):
        me.to(6.2 + i * .3, .15, 'lin', head=14 if i % 2 else -14)
    me.pose(9.0, .5, 'sit', 'io', eye=.08, brow=1, lean=14, la=60, le=120, ra=60, re=120)
    cam.to(3.4, 6.5, 'lin', tr=.28)
    # ------------------------------------------------ the breath
    me.pose(9.6, .5, 'sit', 'io', lean=-6, head=-6, eye=.08, brow=0)         # inhale
    cam.to(9.4, .8, 'io', z=1.6, cx=500, cy=270, tr=0)
    me.pose(10.1, .12, 'sit', 'out5', lean=6, head=0, eye=.08, brow=0)       # exhale
    F.freeze(10.1, .25)
    F.post(flash(10.12, .5, '#fff', .8))
    for i, r in enumerate((260, 520, 860)):
        hx, hy = 500, 262
        F.add(ring(hx, hy, 10.1 + i * .1, r, SUN, .9, 6 - i, 10, 1.0), 74, None)
    F.add(ring(500, 262, 10.1, 900, '#fff', .6, 14, 10, 1.0), 73, None)
    me.pose(10.6, 1.2, 'sit', 'io', la=20, le=96, ra=26, re=92, lean=0, head=0, eye=.08, brow=0)
    me.to(10.6, 1.5, 'io', eye=.08, brow=0)

    # ------------------------------------------------ levitation
    cam.to(10.8, 2.4, 'io', z=1.15, cx=500, cy=250)
    me.to(11.5, 3.2, 'io', air=90)
    me.to(14.7, 3.5, 'in2', air=700)
    me.to(11.0, .5, 'out', eye=.08)
    cam.to(12.4, 5, 'io', cy=-60)

    def aura(t):
        if not 11.2 < t < 18.4:
            return ''
        hx, hy = me.center(t)
        o = ''
        for i in range(4):
            u = ((t * .6 + i / 4) % 1)
            o += '<circle cx="%s" cy="%s" r="%s" fill="none" stroke="%s" stroke-width="%s" opacity="%s"/>' % (f(hx), f(hy), f(30 + u * 150), SUN, f(4 * (1 - u) + .5), f2(.7 * (1 - u)))
        o += '<circle cx="%s" cy="%s" r="46" fill="%s" opacity=".16"/>' % (f(hx), f(hy), SUN)
        return o
    F.add(aura, 59)

    def ripples(t):
        if not 11.0 < t < 16:
            return ''
        o = ''
        for i in range(3):
            u = ((t * .5 + i / 3) % 1)
            o += '<ellipse cx="500" cy="%d" rx="%s" ry="%s" fill="none" stroke="#c9b68e" stroke-width="3" opacity="%s"/>' % (GY + 70, f(120 + u * 360), f(10 + u * 30), f2(1 - u))
        return o
    F.add(ripples, 2.5)
    F.add(drift(11, 19, SUN, 26, 7, -90, 20, 6, 0), 206, None)

    # ------------------------------------------------ ascend into the sun
    me.hide(18.5, 40)
    F.post(flash(18.2, .9, '#fff', 1.0))
    T0 = 18.55
    def card(t):
        if t < T0:
            return ''
        k = min(1, (t - T0) / .5)
        return ('<rect width="%d" height="%d" fill="%s"/><circle cx="500" cy="118" r="%s" fill="%s"/>' % (W, H, CREAM, f(70 * EASE['out5'](k)), SUN))
    F.add(card, 240, None)
    ms = F.actor(Actor(INK, CREAM, cf='#4a4843', gy=150, x=500, k=.85, sw=6, band=SUN, seed=6), 260, None)
    ms.pose(0, .01, 'sit').to(0, .01, 'lin', eye=.08, face=1)
    ms.hide(0, T0 + .3)
    end_card(F, T0 + .3, 500, 262, INK, SUN, 'zoom', 88, 15, role_col='#5a554c')
    F.add(fade(0, .8, CREAM, 1, 0), 300, None)
    F.post(lambda t: '<rect width="%d" height="%d" fill="%s" opacity="%s"/>' % (W, H, CREAM, f2(min(1, (t - 20.4) / .6))) if t > 20.4 else '')
    return F
