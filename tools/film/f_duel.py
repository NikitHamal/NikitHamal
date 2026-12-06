"""Duel. Two swordsmen, a falling leaf, a clash, a long exchange, one pass, one cut."""
from engine import *
from fx import *
from common import *

ID = 'duel'
ALT = 'Nikit Hamal. Two stick swordsmen stare down at sunset, trade blows, and settle it with a single pass.'
AMB, INK, CRM, RED, SUNC = '#f0a65a', '#16110e', '#fff5e1', '#c92a2a', '#fbe2a4'
GY = 340


def make():
    F = Film(ID, 18.0, AMB, 'Nikit Hamal. Duel')
    cam = F.cam
    cam.set(0, cx=500, cy=232, z=1.0)
    F.static('<circle cx="690" cy="230" r="150" fill="%s"/><circle cx="690" cy="230" r="215" fill="%s" opacity=".22"/>' % (SUNC, SUNC), 1, .05)
    F.static('<path d="M120 %d h6 v-150 q-60 -10 -110 -60 q50 -10 104 24 q-30 -60 -90 -90 q70 10 96 78 q14 -70 56 -110 q-30 80 -22 150 h8 v%d z" fill="#8a4a24" opacity=".55"/>' % (GY - 20, 40), 2, .35)
    F.static('<rect x="-300" y="%d" width="1700" height="300" fill="#2b1712"/><path d="M-300 %dH1400" stroke="#4a2a1d" stroke-width="3"/>' % (GY, GY), 4, 1)
    F.static('<rect x="-300" y="%d" width="1700" height="40" fill="#1d0f0b"/>' % (GY + 40), 5, 1)
    rng = random.Random(3)
    tufts = [(rng.uniform(-200, 1200), rng.uniform(8, 16), rng.uniform(0, 6)) for _ in range(46)]

    def grass(t):
        o = ''
        for x, h, ph in tufts:
            b = math.sin(t * 2.4 + ph + x * .01) * 4
            o += '<path d="M%s %dq%s %s %s %sM%s %dq%s %s %s %s" stroke="#1d0f0b" stroke-width="2.4" fill="none" stroke-linecap="round"/>' % (
                f(x), GY + 4, f(b * .4), f(-h * .6), f(b), f(-h), f(x + 5), GY + 4, f(b * .5), f(-h * .5), f(b * 1.3), f(-h * .85))
        return o
    F.add(grass, 6, 1)
    F.add(drift(0, 18, '#8a3b1d', 10, 2, 30, 50, 5, -90), 205, None)
    vignette(F, .5, '#2b0f06')

    def mk(c, e, cf, band, x, face, seed, blade, grip):
        a = F.actor(Actor(c, e, cf=cf, gy=GY, x=x, k=1.25, sw=6.4, band=band, face=face, seed=seed), 55)
        a.pose(0, .01, 'stand', ra=18, re=70, la=14, le=70).to(0, .01, 'lin', eye=1)
        a.hold(katana(98, blade, grip, '#d9a441'), 'r', [(3.75, 12.3)], tip=106, trail='#ffffff' if blade != '#2a2a2a' else '#2a2a2a')
        a.wear(sheath(62, '#3a2a22', band), None, 4, -6, -16)
        return a
    HE = mk(INK, AMB, '#4a3a30', RED, 300, 1, 1, '#e8e9ee', '#7a1f1c')
    R = mk(CRM, INK, '#d9c9a8', INK, 700, -1, 2, '#3a3a3a', INK)

    # ---- staredown
    cam.to(0, 2.0, 'io', z=1.22, cx=500, cy=238)
    for a in (HE, R):
        a.to(2.0, .2, 'out', brow=1, eye=.7)
    cam.to(2.0, .2, 'io3', z=3.0, cx=314, cy=236)
    cam.to(2.55, .01, 'lin', cx=314)
    cam.to(2.75, .2, 'io3', z=3.0, cx=686, cy=236)
    cam.to(3.4, .45, 'io', z=1.12, cx=500, cy=236)

    def leaf(t):
        if not 1.0 < t < 3.8:
            return ''
        u = (t - 1.0) / 2.7
        x = 500 + math.sin(u * 9) * 36 * (1 - u * .5)
        y = -20 + (GY - 4 + 20) * u ** 1.1
        r = math.sin(u * 11) * 70
        return '<path transform="translate(%s %s) rotate(%s)" d="M-7 0q7 -5 14 0q-7 5 -14 0" fill="#8a3b1d"/>' % (f(x), f(y), f(r))
    F.add(leaf, 30, 1)
    F.add(dust(500, GY, 3.7, 4, '#6a4a3a', .5, 30, 8, 7, 3), 20)

    # ---- the rush
    for a, x1, fc in ((HE, 440, 1), (R, 560, -1)):
        a.pose(3.7, .12, 'crouch', 'out', lean=30)
        a.pose(3.85, .1, 'guard', 'io', lean=22)
        a.cycle(3.95, 4.5, 'sprint', .08)
        a.to(3.95, .55, 'lin', x=x1)
        a.ghost(3.95, 4.5, 3, .05, .3)
    HE.pose(4.45, .1, 'lunge', 'out5', ra=108, re=0)
    R.pose(4.45, .1, 'lunge', 'out5', ra=78, re=0)
    hit(F, 4.56, 500, 268, '#fff', 1.7, '#ffd45a', .9, spread=360, fl=.5)
    F.ink(4.56, 4.62)
    F.freeze(4.56, .14)
    F.add(radial_lines(500, 268, 4.6, 4.8, '#fff', .6, 30), 150, None)
    HE.pose(4.75, .3, 'stagger', 'out', lean=-10).to(4.75, .3, 'out', x=385)
    R.pose(4.75, .3, 'stagger', 'out', lean=-10).to(4.75, .3, 'out', x=615)
    HE.pose(5.05, .3, 'guard', 'io')
    R.pose(5.05, .25, 'tuck', 'out')

    # ---- rival flips over
    cam.to(5.0, .8, 'io', z=1.2, cx=450, cy=232)
    R.jump(5.25, 6.05, 150)
    R.to(5.25, .8, 'lin', x=290)
    R.to(5.25, .8, 'lin', spin=360)
    R.pose(5.25, .15, 'tuck', 'out', spin=0)
    R.set(5.7, face=1)
    R.pose(5.75, .25, 'chamber', 'out', ra=170, re=-20)
    R.to(5.25, .8, 'lin', spin=360)
    R.pose(6.05, .05, 'lunge', 'out5', ra=36, re=0, lean=26, spin=0)
    HE.set(5.7, face=-1)
    HE.pose(5.55, .2, 'chamber', 'out', ra=150, re=-30, lean=2)
    HE.pose(5.9, .15, 'guard', 'out', ra=118, re=-60, la=70, le=40, lean=4)
    F.slow(5.6, 6.2, .4)
    hit(F, 6.07, 332, 262, '#fff', 1.3, '#ffd45a', .7, ang=0, spread=180, fl=.3)
    HE.pose(6.2, .25, 'guard', 'io')
    R.pose(6.2, .25, 'guard', 'io')
    R.to(6.2, .1, 'lin', spin=0)

    # ---- the exchange
    cam.to(6.3, .6, 'io', z=1.45, cx=335, cy=238)
    for i in range(4):
        t = 6.55 + i * .42
        R.pose(t, .14, 'chamber', 'out', ra=170 if i % 2 == 0 else 90, re=-20 if i % 2 == 0 else 20)
        R.pose(t + .14, .08, 'lunge', 'out5', ra=36 if i % 2 == 0 else 80, re=0)
        HE.pose(t + .1, .12, 'guard', 'out', ra=120 if i % 2 == 0 else 60, re=-60 if i % 2 == 0 else 20, la=70, le=40)
        hit(F, t + .24, 335, 262 if i % 2 == 0 else 285, '#fff', 1.0, '#ffd45a', .45, ang=-90, spread=140)
        R.pose(t + .3, .1, 'guard', 'io')
        HE.pose(t + .32, .1, 'guard', 'io')
        cam.bump(t + .24, .3, z=1.55)
    # counter kick
    HE.pose(8.2, .12, 'chamber', 'out', lean=0)
    HE.pose(8.32, .12, 'sidekick', 'out5')
    hit(F, 8.42, 290, 268, '#fff', 1.4, '#fff', .8, ang=180, spread=100, fl=.3)
    F.freeze(8.42, .1)
    R.pose(8.42, .1, 'stagger', 'out')
    R.to(8.42, .35, 'out', x=170)
    R.pose(8.8, .3, 'guard', 'io')
    R.to(8.95, .5, 'in2', x=270)
    R.cycle(8.95, 9.45, 'sprint', .08)
    HE.pose(8.7, .3, 'guard', 'io')
    # rapid clashes
    for i in range(7):
        t = 9.5 + i * .27
        up = i % 2 == 0
        R.pose(t, .1, 'chamber', 'out', ra=170 if up else 70, re=-20 if up else 20)
        R.pose(t + .1, .06, 'lunge', 'out5', ra=36 if up else 84, re=0)
        HE.pose(t + .06, .08, 'chamber', 'out', ra=165 if not up else 70, re=-20 if not up else 20)
        HE.pose(t + .14, .06, 'lunge', 'out5', ra=36 if not up else 84, re=0)
        hit(F, t + .19, 328, 255 if up else 285, '#fff', .9 + .08 * i, '#ffd45a', .35, spread=360, seed=i * 3)
        cam.bump(t + .19, .22, z=1.6 + .04 * (i % 3))
        if i in (2, 5):
            F.add(flash(t + .19, .1, '#fff', .5), 160, None)
    # ---- the pass
    cam.to(11.3, .5, 'io', z=1.0, cx=340, cy=240)
    HE.pose(11.35, .2, 'crouch', 'out', lean=30)
    R.pose(11.35, .2, 'crouch', 'out', lean=30)
    HE.cycle(11.65, 12.2, 'sprint', .06)
    R.cycle(11.65, 12.2, 'sprint', .06)
    HE.to(11.65, .55, 'lin', x=120)
    R.to(11.65, .55, 'lin', x=560)
    HE.ghost(11.65, 12.2, 4, .05, .35)
    R.ghost(11.65, 12.2, 4, .05, .3)
    F.slow(11.8, 12.1, .18)
    F.ink(11.94, 12.0)
    hit(F, 11.97, 325, 262, '#fff', 1.8, '#fff', 1.0, spread=360, fl=.7)
    F.add(radial_lines(325, 262, 12.0, 12.25, '#fff', .55, 30), 150, None)
    HE.pose(12.2, .3, 'stand', 'out', ra=18, re=70, la=14, le=70, lean=4)
    HE.to(12.2, .25, 'out', brow=0, eye=1)
    R.pose(12.2, .3, 'stand', 'out', ra=18, re=70, la=14, le=70, lean=4)
    cam.to(12.3, 1.0, 'io', z=1.12, cx=340, cy=236)
    # blade break and the cut
    F.add(lambda t: '<g transform="translate(%s %s) rotate(%s)"><path d="M0 0V52" stroke="#3a3a3a" stroke-width="3.4" stroke-linecap="round"/></g>' % (
        f(430 + (t - 12.4) * 190), f(250 - 260 * (t - 12.4) + 900 * (t - 12.4) ** 2), f(900 * (t - 12.4))) if 12.4 <= t < 13.2 else '', 62)
    R.hold('<path d="M0 -16V6" stroke="#16110e" stroke-width="5" stroke-linecap="round"/><path d="M0 8V28" stroke="#3a3a3a" stroke-width="3.4" stroke-linecap="round"/>', 'r', [(12.4, 14)], tip=None)
    F.add(ring(430, 262, 12.4, 70, '#fff', .35, 3), 90)
    F.add(sparks(430, 262, 12.4, 10, 300, '#ffd45a', .4, seed=5), 91)
    HE.hold('', 'r')
    def cutline(t):
        if not 12.7 < t < 13.4:
            return ''
        u = min(1, (t - 12.7) / .1)
        o = '<path d="M%s %sL%s %s" stroke="#fff" stroke-width="%s" stroke-linecap="round" opacity="%s"/>' % (f(500), f(150), f(500 + 120 * u), f(150 + 190 * u), f(4 * (1 - (t - 12.7) / .7) + 1), f2(min(1, (13.4 - t) * 2)))
        return o
    F.add(cutline, 92)
    R.pose(13.0, .5, 'stagger', 'io', lean=-14, eye=.3)
    R.pose(13.5, .4, 'down', 'out', lean=-88)
    R.to(13.0, .9, 'out', x=620)
    F.add(dust(620, GY, 13.9, 9, '#6a4a3a', .9, 70, 20, 14, 8), 20)
    F.freeze(13.0, .2)

    # ---- title
    T0 = 14.7
    screen_cut(F, T0, -38, 500, 210, 1.1, '#fff')
    HE.hide(T0, 40)
    R.hide(T0, 40)
    cam.to(T0, .01, 'lin', z=1.0, cx=500, cy=232)
    F.add(lambda t: ('<rect width="%d" height="%d" fill="%s"/><circle cx="640" cy="340" r="190" fill="%s"/><rect y="340" width="%d" height="100" fill="#2b1712"/>' % (W, H, AMB, SUNC, W)) if t >= T0 else '', 240, None)
    ms = F.actor(Actor(INK, AMB, cf='#4a3a30', gy=340, x=230, k=1.4, sw=6.8, band=RED, seed=1), 260, None)
    ms.pose(0, .01, 'stand', ra=18, re=70, la=14, le=70).to(0, .01, 'lin', face=1)
    ms.wear(sheath(62, '#3a2a22', RED), None, 4, -6, -16)
    ms.hide(0, T0 + .02)
    ms.pose(T0 + .4, .6, 'stand', 'io', lean=-3, head=-4)
    end_card(F, T0 + .4, 600, 130, INK, RED, 'slice', 90, 14, role_col='#5a3a22', y_role=196)
    F.post(lambda t: '<rect width="%d" height="%d" fill="#000" opacity="%s"/>' % (W, H, f2(min(1, (t - 17.4) / .5))) if t > 17.4 else '')
    F.add(fade(0, .6, '#000', 1, 0), 300, None)
    return F
