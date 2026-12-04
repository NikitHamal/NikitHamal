"""Rooftop. A night chase across the city: shuriken, a long leap past the moon, a kick off the edge."""
from engine import *
from fx import *
from common import *

ID = 'rooftop'
ALT = 'Nikit Hamal. A stick ninja chases a rival across night rooftops, deflects shuriken, leaps past the moon and kicks him off the edge.'
BG, CR, RED, AMB = '#101116', '#f1ede4', '#d6403a', '#ffb347'
ROOFS = [(-500, 520, 340), (650, 1050, 300), (1200, 1700, 340), (1850, 2500, 310)]


def make():
    F = Film(ID, 15.5, BG, 'Nikit Hamal. Rooftop')
    cam = F.cam
    cam.set(0, cx=250, cy=215, z=1.05)
    rng = random.Random(5)
    F.static(twinkle(60, '#d8d3c4', 3, 240, -100, 1400), 0, .03)
    F.static('<circle cx="790" cy="130" r="112" fill="#efe9d6"/><circle cx="760" cy="108" r="14" fill="#101116" opacity=".08"/><circle cx="820" cy="160" r="9" fill="#101116" opacity=".08"/>'
             '<circle cx="790" cy="130" r="180" fill="#efe9d6" opacity=".05"/>', 2.5, .04)

    def skyline(seed, x0, x1, hmin, hmax, col, win, y=420):
        r = random.Random(seed)
        o, x = '', x0
        while x < x1:
            w = r.uniform(50, 120)
            h = r.uniform(hmin, hmax)
            o += '<rect x="%s" y="%s" width="%s" height="%s" fill="%s"/>' % (f(x), f(y - h), f(w), f(h), col)
            if win:
                for _ in range(int(w * h / 1800)):
                    o += '<rect x="%s" y="%s" width="5" height="7" fill="%s" opacity="%s"/>' % (f(x + r.uniform(4, w - 9)), f(y - r.uniform(10, h - 8)), AMB, f2(r.uniform(.25, .8)))
            x += w + r.uniform(0, 14)
        return o
    F.static(skyline(1, -300, 1500, 90, 260, '#16181f', False), 2, .22)
    F.static(skyline(2, -400, 1700, 70, 210, '#1d2028', True), 3, .5)
    bl = ''
    for i, (x0, x1, y) in enumerate(ROOFS):
        bl += '<rect x="%d" y="%d" width="%d" height="500" fill="#262932"/><rect x="%d" y="%d" width="%d" height="8" fill="#3a3e4a"/>' % (x0, y, x1 - x0, x0, y, x1 - x0)
        for wx in range(x0 + 30, x1 - 40, 70):
            for wy in range(y + 40, 420, 62):
                lit = rng.random() < .35
                bl += '<rect x="%d" y="%d" width="26" height="34" fill="%s" opacity="%s"/>' % (wx, wy, AMB if lit else '#1a1c23', '.85' if lit else '1')
        bl += '<rect x="%d" y="%d" width="46" height="26" fill="#1a1c23"/><path d="M%d %dV%d" stroke="#1a1c23" stroke-width="3"/>' % (x0 + 90, y - 26, x1 - 70, y, y - 70)
    F.static(bl, 4, 1)
    F.add(drift(0, 15.5, '#3a3e4a', 10, 2, 40, 30, 4, -120), 205, None)
    vignette(F, .55)

    def route(a, t0, x0, speed, gaps, kind='sprint'):
        t, x = t0, x0
        a.to(t, .01, 'lin', x=x)
        jumps = []
        for g0, g1, yn in gaps:
            te = t + ((g0 - 14) - x) / speed
            a.cycle(t, te, kind, .1)
            a.to(t, te - t, 'lin', x=g0 - 14)
            dj = ((g1 + 14) - (g0 - 14)) / speed * .95
            a.to(te, dj, 'lin', x=g1 + 14)
            a.jump(te, te + dj, 60 + (g1 - g0) * .25)
            a.pose(te, .1, 'tuck', 'out', ra=-30, re=20, la=-40, le=20, lean=14)
            a.pose(te + dj * .45, dj * .3, 'air', 'io', ra=130, re=10, la=100, le=10)
            a.gy.to(te, dj, 'lin', g=yn)
            jumps.append((te, te + dj))
            t, x = te + dj, g1 + 14
        return t, x, jumps

    def run_to(a, t, x, x1, speed, kind='sprint'):
        te = t + (x1 - x) / speed
        a.cycle(t, te, kind, .1)
        a.to(t, te - t, 'lin', x=x1)
        return te

    me = F.actor(Actor(CR, BG, cf='#a8a498', gy=340, x=100, k=1.25, sw=6.4, band=RED, seed=4), 60)
    me.pose(0, .01, 'stand')
    me.hold(katana(96, '#eceef2', '#7a1f1c', AMB), 'r', None, tip=104, trail='#ffffff')
    rv = F.actor(Actor('#d6403a', BG, cf='#8a2a22', gy=300, x=700, k=1.25, sw=6.4, band='#f1ede4', seed=8), 58)
    rv.pose(0, .01, 'stand')
    # --- act 1: run
    th, xh, jh = route(me, .3, 100, 300, [(520, 650, 300), (1050, 1200, 340)])
    tr_, xr, jr = route(rv, .3, 700, 300, [(1050, 1200, 340)])
    te = run_to(rv, tr_, xr, 1560, 300)
    # camera
    cam.follow(me, .3, 4.6, ox=210, lag=.35)
    cam.to(.3, 1.5, 'io', z=1.12)
    for tj0, tj1 in jh[:1]:
        F.add(dust(650, 300, tj1, 6, '#5a5e6a', .6, 40, 14, 10, 1), 20)
    # hero arrives, rival waits, turns
    t_stop = run_to(me, th, xh, 1330, 300)
    me.pose(t_stop, .2, 'guard', 'out', lean=10)
    rv.pose(te, .2, 'stand', 'out', ra=20, re=60)
    rv.set(te + .25, face=-1)
    rv.pose(te + .3, .3, 'guard', 'io', ra=40, re=70, la=50, le=70)
    TS = max(t_stop + .2, 4.6)
    cam.to(t_stop, .6, 'io', z=1.15, cx=1440, cy=225)
    # shuriken x3 and deflections
    for i in range(3):
        ts = TS + i * .55
        rv.pose(ts - .15, .12, 'chamber', 'out', ra=150, re=-20)
        rv.pose(ts, .1, 'lunge', 'out5', ra=96, re=0, lean=8, rl=40, rk=40, ll=-30, lk=20)
        rv.pose(ts + .14, .25, 'guard', 'io', ra=40, re=70, la=50, le=70)
        arr = ts + .32
        thrown(F, ts + .05, arr, (1545, 262), (1365, 270), shuriken(10), 1400)
        me.pose(arr - .14, .1, 'guard', 'out', ra=118, re=-60, la=70, le=40)
        me.pose(arr - .03, .08, 'lunge', 'out5', ra=60, re=0)
        me.pose(arr + .1, .25, 'guard', 'io', lean=10)
        hit(F, arr, 1372, 272, '#fff', 1.0, AMB, .35, ang=-20, spread=120)
        if i < 2:
            thrown(F, arr, arr + .4, (1372, 272), (1760, 90 - i * 40), shuriken(10), -1400, 0)
        else:
            thrown(F, arr, arr + .32, (1372, 272), (1545, 262), shuriken(10), -1400, 0)
    TH = TS + 2 * .55 + .32
    hit(F, TH, 1548, 262, RED, 1.3, '#fff', .7, ang=0, spread=180, fl=.35)
    F.freeze(TH, .1)
    rv.pose(TH, .1, 'stagger', 'out')
    rv.to(TH, .2, 'out', x=1580)
    rv.pose(TH + .35, .3, 'guard', 'io', brow=1)
    # flee
    tf = TH + .7
    rv.set(tf, face=1)
    tr2, xr2, jr2 = route(rv, tf, 1580, 330, [(1700, 1850, 310)])
    t_end_r = run_to(rv, tr2, xr2, 2180, 330)
    rv.set(t_end_r + .05, face=-1)
    rv.pose(t_end_r + .05, .3, 'guard', 'io', brow=1)
    # chase and the long leap, slow motion past the moon
    tc = tf + .25
    me.set(tc, face=1)
    me.pose(tc - .2, .2, 'crouch', 'out', lean=26)
    th2, xh2, jh2 = route(me, tc, 1330, 360, [(1700, 1850, 310)])
    te_ = run_to(me, th2, xh2, 2040, 330)
    j0, j1 = jh2[0]
    F.slow(j0 + .02, j1, .3)
    F.ink(j0 + (j1 - j0) * .55, j0 + (j1 - j0) * .55 + .05)
    me.ghost(j0, j1 + .1, 3, .06, .3)
    cam.to(tc, .01, 'lin', cx=cam.val('cx', tc))
    cam.follow(me, tc, te_ + .2, ox=150, lag=.3)
    cam.to(j0 - .1, .4, 'io', z=.92)
    cam.to(j1 + .1, .8, 'io', z=1.15)
    # clash
    me.pose(te_, .2, 'guard', 'out', lean=10)
    tx = te_ + .3
    hx = 2100
    for i in range(3):
        t = tx + i * .42
        up = i % 2 == 0
        rv.pose(t, .12, 'chamber', 'out', ra=165 if up else 70, re=-20)
        rv.pose(t + .12, .08, 'lunge', 'out5', ra=36 if up else 84, re=0)
        me.pose(t + .08, .1, 'guard', 'out', ra=120 if up else 60, re=-60 if up else 20, la=70, le=40)
        hit(F, t + .2, 2108, 262 if up else 288, '#fff', 1.0 + .2 * i, AMB, .45, spread=360, seed=i + 9)
        me.pose(t + .3, .1, 'guard', 'io')
        rv.pose(t + .3, .1, 'guard', 'io')
    tk = tx + 3 * .42 + .1
    me.pose(tk, .12, 'chamber', 'out')
    me.pose(tk + .12, .12, 'sidekick', 'out5')
    F.freeze(tk + .24, .1)
    F.ink(tk + .24, tk + .3)
    hit(F, tk + .24, 2150, 275, '#fff', 2.0, '#fff', 1.0, ang=0, spread=100, fl=.7)
    rv.pose(tk + .24, .1, 'stagger', 'out')
    rv.to(tk + .24, .9, 'out', x=2640)
    rv.jump(tk + .26, tk + 1.2, 60)
    rv.to(tk + .24, .9, 'lin', spin=-540)
    rv.gy.to(tk + .7, .9, 'in2', g=900)
    rv.hide(tk + 1.9, 99)
    me.pose(tk + .5, .5, 'stand', 'out', ra=10, re=20, lean=-2)
    cam.to(tk + .3, 1.2, 'io', z=1.0, cx=2060, cy=222)
    # title over the moon
    T0 = tk + 1.7
    F.post(flash(T0 - .1, .5, '#fff', .8))
    end_card(F, T0, 500, 150, CR, RED, 'type', 96, 14, role_col='#c9c4b4', y_role=216)
    F.D = T0
    F.sd = T0 + 3.6
    F.add(lambda t: '<rect width="%d" height="%d" fill="%s" opacity="%s"/>' % (W, H, BG, f2(min(.65, (t - T0) / 1.0))) if t > T0 else '', 240, None)
    F.post(lambda t: '<rect width="%d" height="%d" fill="#000" opacity="%s"/>' % (W, H, f2(min(1, (t - (T0 + 3.0)) / .5))) if t > T0 + 3.0 else '')
    F.add(fade(0, .6, '#000', 1, 0), 300, None)
    return F
