"""Warrior. A staff fighter in a lantern courtyard. Six thugs, one giant, one slam that breaks the screen."""
from engine import *
from fx import *
from common import *

ID = 'warrior'
ALT = 'Nikit Hamal. A stick warrior with a staff fights six thugs and a giant in a lantern-lit courtyard, then breaks the screen with one slam.'
BG, CR, AMB, RED = '#150e0b', '#f3ede0', '#ffb347', '#d6403a'
GY = 352


def make():
    F = Film(ID, 17.0, BG, 'Nikit Hamal. Warrior')
    cam = F.cam
    cam.set(0, cx=500, cy=226, z=1.05)
    F.static('<rect x="-300" y="-50" width="1700" height="%d" fill="#241811"/>' % (GY + 50) +
             ''.join('<rect x="%d" y="40" width="120" height="190" fill="#1a110c"/><path d="M%d 40V230M%d 135H%d" stroke="#2f2018" stroke-width="5"/>' % (x, x + 60, x, x + 120) for x in range(-100, 1200, 260)) +
             '<rect x="-300" y="0" width="1700" height="26" fill="#0e0907"/>', 1, .5)
    F.static('<rect x="-300" y="%d" width="1700" height="300" fill="#1d130d"/><path d="M-300 %dH1400" stroke="#4a3022" stroke-width="3"/>' % (GY, GY) +
             ''.join('<path d="M%d %dV420" stroke="#2a1a12" stroke-width="2"/>' % (x, GY) for x in range(-300, 1400, 90)), 3, 1)
    F.static('<rect x="-60" y="-50" width="46" height="520" fill="#0b0705"/><rect x="1010" y="-50" width="46" height="520" fill="#0b0705"/>', 200, 1.3)

    def lanterns(t):
        o = ''
        for i, x in enumerate((170, 500, 830)):
            sw = math.sin(t * 1.6 + i * 1.3) * 5
            lit = 1.0 if not (13.0 < t < 13.9) else 0.0
            o += '<path d="M%d 26L%s 92" stroke="#0b0705" stroke-width="3"/>' % (x, f(x + sw))
            o += '<circle cx="%s" cy="112" r="%s" fill="%s" opacity="%s"/>' % (f(x + sw), f(70 + 6 * math.sin(t * 7 + i)), AMB, f2(.1 * lit))
            o += '<circle cx="%s" cy="112" r="40" fill="%s" opacity="%s"/>' % (f(x + sw), AMB, f2(.14 * lit))
            o += '<rect x="%s" y="92" width="28" height="40" rx="9" fill="%s" opacity="%s"/><rect x="%s" y="92" width="28" height="40" rx="9" fill="none" stroke="#0b0705" stroke-width="3"/>' % (f(x + sw - 14), '#e6572e', f2(.6 + .4 * lit), f(x + sw - 14))
        return o
    F.add(lanterns, 2, .5)
    F.add(embers(0, 17, AMB, 18, 4, 30), 205, None)
    vignette(F, .6)

    me = F.actor(Actor(CR, BG, cf='#a8a498', gy=GY, x=500, k=1.25, sw=6.4, band=RED, seed=7), 60)
    me.pose(0, .01, 'stand', ra=20, re=30).to(0, .01, 'lin', eye=.3, face=1)
    me.hold(staff(150, '#8a5a38', RED, .38), 'r', None, tip=93, trail='#ffe0a0')
    GUARD = dict(la=58, le=48, ra=64, re=34, lean=8)

    def thug(x0, x1, face, tc, k=1.2, col='#a69a8a', hat=False, seed=1, t0=.3):
        e = F.actor(Actor(col, BG, cf='#6e655a', gy=GY, x=x0, k=k, sw=6.4 if k < 1.4 else 10, face=face, seed=seed), 55)
        e.pose(0, .01, 'stand')
        e.cycle(t0, t0 + 2.0, 'walk', .2)
        e.to(t0, 2.0, 'out', x=x1)
        e.pose(t0 + 2.0, .3, 'guard', 'io', brow=1)
        if hat:
            e.crown('<path d="M-17 -3q17 -17 34 0z" fill="#d8c9a0"/>', None, 0, -8)
        return e

    def knock(e, t, x1, h=70, sp=-420, o=2.2):
        e.pose(t, .1, 'stagger', 'out')
        e.to(t, .9, 'out', x=x1)
        e.jump(t + .02, t + .9, h)
        e.to(t, .9, 'lin', spin=sp)
        e.pose(t + .9, .12, 'down', 'out')
        F.add(dust(x1, GY, t + .9, 8, '#6a5a4a', .8, 60, 18, 13, int(x1)), 20)
        e.to(t + o, .5, 'io', o=0)

    L1 = thug(-120, 280, 1, 0, seed=2)
    R1 = thug(1130, 720, -1, 0, hat=True, seed=3)
    L2 = thug(-260, 190, 1, 0, seed=4, hat=True)
    R2 = thug(1280, 820, -1, 0, seed=5)
    L3 = thug(-400, 80, 1, 0, seed=6)
    for e in (L1, R1, L2, R2, L3):
        pass
    # ---------------------------------------------------------- intro
    cam.to(0, 2.4, 'io', z=1.25, cy=232)
    me.to(2.0, .4, 'out', eye=1.1, brow=1)
    me.pose(2.2, .3, 'stand', 'out', ra=40, re=60, la=30, le=70)
    me.to(2.5, .6, 'lin', wr=720)
    me.set(3.15, wr=0)
    me.pose(3.1, .25, 'guard', 'back', **GUARD)
    cam.to(2.6, .8, 'io', z=1.05, cy=226)
    F.add(radial_lines(500, 240, 3.1, 3.25, '#fff', .3, 20), 150, None)

    # 1. left jab
    me.set(3.3, face=-1)
    L1.cycle(3.5, 4.0, 'run', .1)
    L1.to(3.5, .5, 'lin', x=410)
    L1.pose(3.5, .12, 'chamber', 'out', ra=140, re=-30)
    me.pose(3.4, .2, 'guard', 'io', **GUARD)
    me.pose(3.85, .08, 'lunge', 'out5', ra=88, re=0, lean=20)
    hit(F, 3.95, 392, 288, '#fff', 1.3, '#ffd45a', .6, ang=180, spread=100, fl=.3)
    F.freeze(3.95, .09)
    knock(L1, 3.95, 190, 60, -400)
    me.pose(4.1, .25, 'guard', 'io', **GUARD)
    # 2. right sweep
    me.set(4.3, face=1)
    R1.cycle(4.4, 4.9, 'run', .1)
    R1.to(4.4, .5, 'lin', x=590)
    R1.pose(4.4, .12, 'chamber', 'out', ra=140, re=-30)
    me.pose(4.55, .2, 'crouch', 'out', ra=60, re=6, la=30, le=10, lean=30)
    me.pose(4.8, .1, 'crouch', 'out5', ra=86, re=0, lean=40)
    me.to(4.8, .1, 'out5', wr=-18)
    hit(F, 4.9, 590, 336, '#fff', 1.2, '#ffd45a', .5, ang=-90, spread=100)
    R1.pose(4.9, .1, 'stagger', 'out')
    R1.jump(4.92, 5.5, 90)
    R1.to(4.9, .6, 'out', x=660)
    R1.to(4.9, .6, 'lin', spin=-360)
    R1.pose(5.5, .1, 'down', 'out', spin=0)
    F.add(dust(660, GY, 5.5, 8, '#6a5a4a', .8, 60, 18, 13, 9), 20)
    R1.to(7.0, .5, 'io', o=0)
    me.to(5.0, .2, 'out', wr=0)
    me.pose(5.15, .3, 'guard', 'io', **GUARD)
    # 3. double split kick
    L2.cycle(5.5, 6.0, 'run', .1)
    L2.to(5.5, .5, 'lin', x=400)
    L2.pose(5.5, .12, 'chamber', 'out', ra=140, re=-30)
    R2.cycle(5.5, 6.0, 'run', .1)
    R2.to(5.5, .5, 'lin', x=600)
    R2.pose(5.5, .12, 'chamber', 'out', ra=140, re=-30)
    me.pose(5.7, .15, 'crouch', 'out', lean=20)
    me.jump(5.85, 6.45, 90)
    me.pose(5.85, .12, 'air', 'out', la=60, le=40, ra=60, re=40, ll=-84, lk=4, rl=84, rk=4, lean=0)
    me.to(5.9, .5, 'lin', spin=0)
    F.slow(5.9, 6.4, .35)
    hit(F, 6.03, 395, 292, '#fff', 1.3, '#ffd45a', .6, ang=180, spread=100)
    hit(F, 6.03, 605, 292, '#fff', 1.3, '#ffd45a', .6, ang=0, spread=100, fl=.4)
    me.pose(6.45, .15, 'crouch', 'out')
    me.pose(6.6, .3, 'guard', 'io', **GUARD)
    knock(L2, 6.03, 220, 80, -500)
    knock(R2, 6.03, 780, 80, -500)
    # 4. flying kick from the left
    L3.cycle(6.3, 7.0, 'run', .1)
    L3.to(6.3, .7, 'lin', x=300)
    L3.jump(7.0, 7.7, 120)
    L3.pose(7.0, .12, 'tuck', 'out')
    L3.pose(7.2, .15, 'sidekick', 'out5')
    L3.to(7.0, .6, 'lin', x=430)
    me.set(6.9, face=-1)
    me.pose(7.35, .12, 'guard', 'out', ra=110, re=-50, la=70, le=40)
    hit(F, 7.5, 420, 270, '#fff', 1.2, '#ffd45a', .5, ang=180, spread=120)
    me.pose(7.62, .1, 'lunge', 'out5', ra=60, re=0)
    me.to(7.62, .1, 'out5', wr=-14)
    hit(F, 7.72, 395, 255, '#fff', 1.4, '#fff', .8, ang=-30, spread=120, fl=.3)
    knock(L3, 7.72, 120, 100, -540)
    me.pose(7.9, .3, 'guard', 'io', **GUARD)
    me.to(7.9, .1, 'out', wr=0)
    # 5. the giant
    G = F.actor(Actor('#c2674f', BG, cf='#8a4a3a', gy=GY, x=1200, k=1.85, sw=11, face=-1, seed=9), 58)
    G.pose(0, .01, 'stand').to(0, .01, 'lin', brow=1)
    G.crown('<path d="M-8 -10q-4 -14 4 -22M9 -9q6 -12 0 -24" stroke="#f3ede0" stroke-width="3.5" fill="none" stroke-linecap="round"/>', None, 0, -4)
    G.cycle(7.8, 9.6, 'walk', .2, period=1.2, A=22, arm=8)
    G.to(7.8, 1.8, 'out', x=760)
    me.set(8.1, face=1)
    cam.to(8.0, 1.0, 'io', z=1.0, cx=560, cy=222)
    cam.to(8.2, .5, 'lin', tr=.3)
    cam.to(8.7, .5, 'lin', tr=0)
    me.pose(8.1, .2, 'guard', 'io', **GUARD)
    for i, tj in enumerate((9.0, 9.35)):
        me.pose(tj, .1, 'lunge', 'out5', ra=88, re=0, lean=20)
        hit(F, tj + .1, 640, 270, '#fff', .9, '#ffd45a', .4, ang=0, spread=90)
        me.pose(tj + .12, .15, 'guard', 'io', **GUARD)
    G.pose(9.6, .3, 'wind', 'io', face=-1, la=-30, ra=-150, re=20)
    G.pose(9.95, .09, 'lunge', 'in', ra=60, re=0, lean=18)
    F.freeze(10.04, .12)
    me.pose(10.04, .1, 'stagger', 'out')
    me.to(10.04, .8, 'out', x=130)
    me.jump(10.06, 10.85, 90)
    me.to(10.04, .8, 'lin', spin=-540)
    me.pose(10.85, .12, 'down', 'out', spin=0)
    me.to(10.04, .1, 'out', wr=0, eye=1)
    hit(F, 10.04, 560, 280, '#fff', 1.7, '#ffd45a', .9, ang=180, spread=90, fl=.5)
    F.add(dust(130, GY, 10.85, 10, '#6a5a4a', .9, 80, 20, 15, 5), 20)
    G.pose(10.1, .4, 'stand', 'io', la=-30)
    G.cycle(10.2, 11.4, 'walk', .2, period=1.2, A=22, arm=8)
    G.to(10.2, 1.2, 'io', x=470)
    cam.to(10.2, 1.0, 'io', z=1.0, cx=360, cy=226)
    me.pose(11.2, .4, 'crouch', 'io', brow=1)
    me.pose(11.5, .3, 'guard', 'back', **GUARD)
    me.to(11.5, .1, 'out', brow=1)
    me.set(11.2, face=1)
    # run, leap, slam
    me.cycle(11.8, 12.3, 'sprint', .06)
    me.to(11.8, .5, 'in2', x=340)
    me.ghost(11.8, 12.6, 4, .045, .35)
    me.jump(12.3, 13.0, 170)
    me.pose(12.3, .12, 'tuck', 'out', ra=170, re=0, la=150, le=0)
    me.to(12.3, .7, 'lin', x=455)
    me.to(12.3, .08, 'out', wr=10)
    me.pose(12.62, .1, 'air', 'out', ra=175, re=0, la=165, le=0, lean=10)
    me.pose(12.84, .08, 'lunge', 'in', ra=10, re=0, lean=34, la=20, le=0)
    me.to(12.84, .08, 'in', wr=-16)
    F.slow(12.5, 12.95, .3)
    F.ink(12.97, 13.03)
    F.freeze(13.0, .22)
    hit(F, 13.0, 470, 210, '#fff', 2.2, '#fff', 1.0, spread=360, fl=.9)
    F.add(radial_lines(470, 230, 13.03, 13.3, '#fff', .6, 34), 150, None)
    F.add(ring(470, 260, 13.0, 520, '#fff', .8, 8, 10, .5), 95)
    G.pose(13.0, .2, 'stagger', 'out', lean=-10)
    G.pose(13.3, .5, 'down', 'out', lean=-88)
    G.to(13.0, .8, 'out', x=620)
    me.pose(13.1, .5, 'stand', 'out', ra=20, re=0, lean=2)
    # ---------------------------------------------------------- title
    TB = 13.1
    shatter(F, TB, 13.75, 470, 210, 1.5, 4, 11, '#fff')
    cam.to(13.0, .3, 'lin', tr=1.0)
    cam.to(13.3, .8, 'out', tr=0)
    T0 = 13.75
    for a in (G, L1, R1, L2, R2, L3):
        a.hide(T0, 40)
    me.hide(T0, 40)
    F.add(lambda t: ('<rect width="%d" height="%d" fill="%s"/><path d="M0 %dH%d" stroke="#4a3022" stroke-width="3"/><rect y="%d" width="%d" height="100" fill="#1d130d"/>' % (W, H, '#1a100c', GY, W, GY, W)) if t >= T0 else '', 240, None)
    F.add(lambda t: ('<circle cx="500" cy="120" r="260" fill="%s" opacity=".07"/><circle cx="500" cy="120" r="150" fill="%s" opacity=".09"/>' % (AMB, AMB)) if t >= T0 else '', 241, None)
    ms = F.actor(Actor(CR, BG, cf='#a8a498', gy=GY, x=220, k=1.4, sw=6.8, band=RED, seed=7), 260, None)
    ms.pose(0, .01, 'stand', ra=20, re=0).to(0, .01, 'lin', face=1)
    ms.hold(staff(168, '#8a5a38', RED, .1), 'r', None, tip=None)
    ms.hide(0, T0)
    ms.pose(T0 + .3, .5, 'stand', 'out', ra=12, re=0)
    end_card(F, T0 + .35, 610, 150, CR, RED, 'drop', 92, 14, role_col='#c9b9a4', y_role=216)
    F.post(lambda t: '<rect width="%d" height="%d" fill="#000" opacity="%s"/>' % (W, H, f2(min(1, (t - 16.4) / .5))) if t > 16.4 else '')
    F.add(fade(0, .6, '#000', 1, 0), 300, None)
    return F
