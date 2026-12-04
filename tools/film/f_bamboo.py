"""Bamboo. Meditation, an ambush, a duel in slow motion, a giant, one clean cut."""
from engine import *
from fx import *
from common import *

ID, NAME_ = 'bamboo', 'Bamboo'
ALT = 'Nikit Hamal. A stick swordsman meditates in a moonlit bamboo grove, fights an ambush and a giant, and ends with one clean cut.'
BG, CR, RED, GOLD = '#0c110e', '#f1ede4', '#d6403a', '#e8a317'
GY = 352


def make():
    F = Film(ID, 24.6, BG, 'Nikit Hamal. Bamboo')
    cam = F.cam
    cam.set(0, cx=500, cy=262, z=1.0)
    # ---------------------------------------------------------- world
    moon = ('<circle cx="720" cy="120" r="92" fill="#efe9d6"/><circle cx="694" cy="100" r="13" fill="#0c110e" opacity=".09"/>'
            '<circle cx="752" cy="150" r="8" fill="#0c110e" opacity=".09"/><circle cx="700" cy="150" r="5" fill="#0c110e" opacity=".07"/>')
    F.static(twinkle(46, '#d8d3c4', 2, 230, -200, 1300), 0, .04)
    F.static(moon, 2.5, .08)
    F.static('<circle cx="720" cy="120" r="150" fill="#efe9d6" opacity=".05"/><circle cx="720" cy="120" r="210" fill="#efe9d6" opacity=".035"/>', 1, .08)
    F.static(stalks(1, 30, -500, 1500, '#16221b', 20, 700, '#050806', .35), 2, .4)
    F.static(stalks(2, 11, -500, 1600, '#1d2e25', 20, 700, '#050806', .35), 3, .75)
    F.static('<rect x="-500" y="%d" width="2300" height="400" fill="#101813"/><path d="M-500 %dH1800" stroke="#2a3a30" stroke-width="4"/>' % (GY, GY), 4, 1)
    F.static('<path d="M-500 %dH1800" stroke="#050806" stroke-width="14" opacity=".35"/>' % (GY + 8), 5, 1)
    F.static(stalks(3, 4, -200, 1300, '#060907', 15, 700, None), 200, 1.5)

    def sway(t):
        o = ''
        for i, (x, w) in enumerate(((120, 11), (330, 9), (610, 12), (880, 10), (1090, 9))):
            bend = math.sin(t * .9 + i * 1.7) * 14
            o += '<path d="M%d 700 C%d 430 %s 200 %s -60" stroke="#1a2a21" stroke-width="%d" fill="none"/>' % (x, x, f(x + bend * .4), f(x + bend), w)
        return o
    F.add(sway, 3.5, .75)
    F.add(drift(0, 24.6, '#2c4234', 18, 4, 60, 40, 6, -50), 205, None)
    F.add(embers(0, 11.5, '#d8e8a0', 16, 8, 14), 206, None)
    vignette(F, .6)

    # ---------------------------------------------------------- actors
    me = F.actor(Actor(CR, BG, cf='#a8a498', gy=GY, x=500, k=1.25, sw=6.4, band=RED, seed=11), 60)
    kat = katana(96, '#eceef2', '#7a1f1c', GOLD)
    me.hold(kat, 'r', [(5.0, 17.4), (19.2, 30)], tip=104, trail='#ffffff')
    me.wear(sheath(62, '#2a2a30', RED), None, 4, -6, -16)
    me.pose(0, .01, 'sit').to(0, .01, 'lin', eye=.08, lean=2, face=1)

    def enemy(x, face, tl, col='#b9b6a8', k=1.25, seed=1):
        e = F.actor(Actor(col, BG, cf='#7c7a6f', gy=GY, x=x, k=k, sw=6.4 if k < 1.5 else 10, face=face, seed=seed), 55)
        e.set(0, air=900)
        e.pose(tl - 1.0, .01, 'tuck')
        e.to(tl - 1.0, 1.0, 'in2', air=0)
        e.pose(tl - .14, .14, 'crouch', 'out')
        e.pose(tl + .35, .35, 'guard', 'io')
        e.to(tl + .35, .2, 'out', brow=1, mouth=0)
        return e
    e1 = enemy(250, 1, 3.4, seed=2)
    e2 = enemy(745, -1, 3.95, seed=3)
    e3 = enemy(815, -1, 4.5, seed=4)
    for e, tl, x in ((e1, 3.4, 250), (e2, 3.95, 745), (e3, 4.5, 815)):
        F.add(dust(x, GY, tl, 10, '#7c786c', .9, 80, 22, 16, int(x)), 20)
        F.add(ring(x, GY - 2, tl, 110, '#cfc9b8', .5, 3, 8, .22), 21)
        cam.bump(tl, .35, tr=.45)
    knife = '<path d="M0 -8V6" stroke="#5a3a28" stroke-width="5" stroke-linecap="round"/><path d="M0 7V34" stroke="#c9c9cf" stroke-width="3.4" stroke-linecap="round"/>'
    for e in (e1, e2, e3):
        e.hold(knife, 'r', [(0, 18)], tip=34)

    # ---------------------------------------------------------- act 1: stillness
    cam.to(0, 5.2, 'io', z=1.42, cy=272)
    for i in range(3):
        me.to(.2 + i * 1.7, .85, 'io', lean=-1.5).to(1.05 + i * 1.7, .85, 'io', lean=3.5)
    me.to(4.6, .12, 'out', eye=1.3, brow=1, lean=0)
    cam.bump(4.62, .4, z=1.5)
    F.freeze(4.72, .16)
    me.pose(4.9, .2, 'crouch', 'out')
    me.pose(5.1, .32, 'guard', 'back')
    F.add(radial_lines(500, 230, 4.72, 4.88, '#fff', .35, 24), 150, None)
    F.add(speed_lines(5.0, 5.12, '#fff', .5, 10, 1, 4, 200, 330), 150, None)

    # ---------------------------------------------------------- act 2a: the left one
    cam.to(5.3, 1.0, 'io', z=1.12, cx=470, cy=252)
    me.set(5.9, face=-1)
    me.to(5.55, .35, 'io', x=470)
    me.pose(5.7, .25, 'guard', 'io', lean=10)
    e1.cycle(6.0, 6.62, 'run', .1)
    e1.to(6.0, .62, 'lin', x=395)
    e1.hold(knife, 'r', [(0, 20)], tip=34)
    e1.pose(6.0, .12, 'chamber', 'out', ra=140, re=-30)
    me.pose(6.5, .12, 'guard', 'out', ra=120, re=-60, la=70, le=40, lean=4)       # parry
    hit(F, 6.62, 418, 285, '#fff', 1.1, '#ffd45a', .5, ang=180, spread=120)
    F.freeze(6.62, .09)
    me.pose(6.75, .1, 'chamber', 'out', ra=165, re=-30, lean=-4)
    me.pose(6.87, .1, 'lunge', 'out5', ra=26, re=0, lean=26)
    me.to(6.87, .14, 'out5', x=390)
    e1.pose(6.62, .08, 'stagger', 'out')
    e1.pose(6.95, .1, 'stagger', 'out', lean=-30)
    hit(F, 6.95, 372, 292, '#fff', 1.5, '#fff', .8, ang=180, spread=140, fl=.4)
    e1.jump(6.97, 7.85, 70)
    e1.to(6.97, .88, 'out', x=130)
    e1.to(6.97, .88, 'lin', spin=-420)
    e1.pose(6.97, .12, 'stagger', 'out', spin=0)
    e1.to(6.97, .88, 'lin', spin=-440)
    e1.pose(7.85, .15, 'down', 'out', spin=-90)
    e1.to(7.85, .15, 'out', spin=0, lean=-88)
    F.add(dust(130, GY, 7.85, 9, '#7c786c', .9, 80, 20, 15, 5), 20)
    e1.to(8.9, .5, 'io', o=0)
    F.slow(6.8, 7.25, .5)
    me.pose(7.15, .35, 'guard', 'io')

    # ---------------------------------------------------------- act 2b: the flying kick
    cam.to(7.2, .9, 'io', z=1.15, cx=520, cy=252)
    me.set(7.6, face=1)
    me.pose(7.5, .3, 'guard', 'io', lean=10)
    e2.hold(knife, 'r', [(0, 7.65)], tip=34)
    e2.pose(7.6, .14, 'crouch', 'out')
    e2.jump(7.75, 8.6, 130)
    e2.to(7.75, .85, 'lin', x=450)
    e2.pose(7.75, .18, 'tuck', 'out')
    e2.pose(7.95, .15, 'sidekick', 'out5')
    me.pose(8.0, .16, 'crouch', 'out', lean=34)
    me.to(8.0, .2, 'out', x=420)
    F.add(speed_lines(7.95, 8.3, '#fff', .35, 10, -1, 6, 120, 300), 150, None)
    me.pose(8.28, .09, 'lunge', 'out5', ra=165, re=-8, lean=10, rl=40, rk=20, ll=-24, lk=14)
    me.to(8.28, .12, 'out5', x=450)
    me.to(8.28, .1, 'out5', wr=-20)
    hit(F, 8.37, 440, 250, '#fff', 1.4, '#fff', .8, ang=-60, spread=120, fl=.35)
    F.freeze(8.37, .1)
    e2.pose(8.37, .1, 'stagger', 'out')
    e2.to(8.37, .9, 'lin', x=250)
    e2.jump(8.4, 9.35, 110)
    e2.to(8.4, .95, 'lin', spin=-540)
    e2.pose(9.35, .15, 'down', 'out', spin=0)
    F.add(dust(250, GY, 9.35, 9, '#7c786c', .9, 80, 20, 15, 6), 20)
    e2.to(10.2, .5, 'io', o=0)
    me.pose(8.5, .35, 'guard', 'io')
    me.to(8.5, .3, 'out', wr=0)

    # ---------------------------------------------------------- act 2c: spin cut
    cam.to(9.4, .8, 'io', z=1.2, cx=520, cy=250)
    e3.hold(knife, 'r', [(0, 12)], tip=34)
    e3.cycle(9.5, 10.2, 'run', .1)
    e3.to(9.5, .7, 'lin', x=640)
    e3.pose(9.5, .15, 'chamber', 'out', ra=150, re=-20)
    me.pose(9.7, .25, 'guard', 'io', lean=12)
    me.pose(10.05, .16, 'crouch', 'out')
    me.jump(10.2, 10.85, 70)
    me.pose(10.2, .12, 'tuck', 'out', ra=100, re=0, la=60, le=0)
    me.to(10.2, .5, 'lin', spin=360, x=610)
    me.to(10.7, .1, 'out', spin=360)
    me.pose(10.2, .1, 'tuck', 'out', ra=96, re=0, la=70, le=0, rl=40, rk=40, ll=40, lk=50, spin=0)
    F.slow(10.2, 10.75, .35)
    F.ink(10.52, 10.58)
    hit(F, 10.56, 650, 290, '#fff', 1.7, '#fff', 1.0, ang=0, spread=360, fl=.6)
    me.ghost(10.2, 10.7, 3, .05, .3)
    e3.pose(10.56, .1, 'stagger', 'out')
    e3.jump(10.58, 11.5, 90)
    e3.to(10.58, .92, 'lin', x=840)
    e3.to(10.58, .92, 'lin', spin=480)
    e3.pose(11.5, .15, 'down', 'out', spin=0)
    me.pose(10.85, .2, 'crouch', 'out')
    me.pose(11.1, .5, 'guard', 'io')
    me.set(11.6, face=1)
    F.add(dust(840, GY, 11.5, 9, '#7c786c', .9, 80, 20, 15, 7), 20)
    e3.to(12.4, .5, 'io', o=0)

    # ---------------------------------------------------------- act 3: the giant
    boss = F.actor(Actor('#c9453d', BG, cf='#8a2f2a', gy=GY, x=860, k=2.0, sw=12, face=-1, seed=21), 58)
    boss.set(0, air=1400)
    club = staff(250, '#4a3426', '#8a2f2a', .3)
    boss.hold(club, 'r', None, tip=None)
    horns = '<path d="M-5 -10q-4 -16 4 -24M8 -9q6 -14 0 -26" stroke="#f1ede4" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    boss.crown(horns, None, 0, -4)
    boss.pose(0, .01, 'tuck')
    boss.to(0, .01, 'lin', brow=1, mouth=1)
    # shadow on the moon + rumble
    F.post(lambda t: '<rect width="%d" height="%d" fill="#000" opacity="%s"/>' % (W, H, f2(.4 * min(1, max(0, (t - 12.2) / .6)) * (1 if t < 13.5 else max(0, 1 - (t - 13.5) / .4)))) if 12.2 < t < 13.9 else '')
    cam.to(12.0, .6, 'io', z=1.0, cx=500, cy=232)
    cam.to(12.2, .9, 'lin', tr=.5)
    boss.to(12.6, .001, 'lin', x=800)
    boss.to(12.6, .8, 'in2', air=0)
    boss.pose(13.25, .14, 'crouch', 'out')
    F.freeze(13.4, .1)
    cam.to(13.4, .1, 'lin', tr=1.0)
    cam.to(13.5, .8, 'out', tr=0)
    F.add(ring(800, GY, 13.4, 420, '#e9d9b8', .7, 5, 10, .18), 22)
    F.add(dust(800, GY, 13.4, 16, '#8a8478', 1.1, 220, 40, 26, 9), 21)
    F.add(sparks(800, GY, 13.4, 22, 640, '#e8a317', .9, ang=-90, spread=150, seed=8), 91)
    F.post(flash(13.4, .22, '#fff', .8))
    F.add(radial_lines(800, 250, 13.4, 13.6, '#fff', .5, 30), 150, None)
    boss.pose(13.55, .5, 'stand', 'io', lean=-4, la=-40, le=40)
    me.pose(12.4, .5, 'guard', 'io', lean=12)
    me.to(12.4, 1.0, 'io', x=420)
    # boss strides in, raises the club, slams
    boss.cycle(14.1, 15.2, 'walk', .2, period=1.1, A=24, arm=8)
    boss.to(14.1, 1.1, 'in2', x=640)
    boss.pose(15.2, .4, 'wind', 'io', face=-1, la=-30, ra=-170, re=20)
    boss.to(15.2, .4, 'io', x=620)
    boss.pose(15.62, .09, 'lunge', 'in', ra=36, re=0, lean=24)
    F.freeze(15.71, .12)
    cam.bump(15.71, .5, tr=1.0)
    F.add(ring(540, GY, 15.71, 360, '#e9d9b8', .6, 5, 10, .16), 22)
    F.add(dust(540, GY, 15.71, 14, '#8a8478', 1.0, 180, 36, 22, 10), 21)
    F.add(sparks(540, GY, 15.71, 20, 640, '#e8a317', .8, ang=-90, spread=120, seed=9), 91)
    F.post(flash(15.71, .16, '#fff', .55))
    me.pose(15.5, .12, 'crouch', 'out')
    me.jump(15.6, 16.15, 90)
    me.pose(15.6, .2, 'tuck', 'out')
    me.to(15.6, .5, 'out', x=330)
    # dash through
    me.pose(16.2, .22, 'guard', 'io', lean=16)
    me.cycle(16.5, 17.0, 'sprint', .08)
    me.to(16.5, .5, 'in2', x=900)
    me.ghost(16.5, 17.2, 4, .045, .35)
    me.set(16.4, face=1)
    F.slow(16.9, 17.4, .3)
    me.pose(17.0, .12, 'lunge', 'out5', ra=20, re=0, lean=30)
    me.to(17.0, .08, 'out5', wr=0)
    me.pose(17.12, .3, 'stand', 'out', ra=-10, re=0, la=-10, lean=-6)
    F.ink(16.96, 17.02)
    F.add(radial_lines(700, 250, 17.06, 17.3, '#fff', .5, 30), 150, None)
    cam.to(16.4, .6, 'io', z=1.05, cx=700, cy=240)
    boss.pose(16.4, .3, 'wind', 'io', ra=-170, re=20, la=-30)
    boss.to(16.4, .3, 'lin', x=640)
    # sheathing: the blade goes back, boss is still standing
    me.hold('', 'r')  # placeholder keeps prop order stable
    boss.pose(17.3, .5, 'stagger', 'io', lean=-6)

    # the single cut: a line across the boss, then the whole screen splits
    def cutline(t):
        if not 17.5 < t < 18.2:
            return ''
        u = min(1, (t - 17.5) / .12)
        x0, y0, x1, y1 = 520, 120, 520 + 360 * u, 120 + 360 * u
        return '<path d="M520 120L%s %s" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' % (f(x1), f(y1))
    F.freeze(17.5, .25)

    # ---------------------------------------------------------- act 4: title
    T0 = 18.6
    screen_cut(F, T0, 52, 620, 230, 1.0, '#fff')
    # new scene after the cut
    ms = F.actor(Actor(CR, BG, cf='#a8a498', gy=GY, x=440, k=1.25, sw=6.4, band=RED, seed=11), 62)
    ms.hide(0, T0)
    ms.pose(T0, .01, 'stand', lean=-2, ra=-6, re=0).to(T0, .01, 'lin', face=1)
    ms.hold(kat, 'r', [(T0, T0 + .5)], tip=104)
    ms.wear(sheath(62, '#2a2a30', RED), [(T0, 40)], 4, -6, -16)
    ms.pose(T0 + .3, .5, 'stand', 'io', ra=60, re=60)
    ms.pose(T0 + 1.2, .5, 'stand', 'io')
    # hide the old fight after the cut
    for a in (me, boss, e1, e2, e3):
        a.hide(T0, 40)
    cam.to(T0, .8, 'io', z=1.0, cx=500, cy=232)
    end_card(F, T0 + .35, 640, 180, CR, RED, 'slice', 86, 14, role_col='#c9c4b4')
    F.post(lambda t: '<rect width="%d" height="%d" fill="#000" opacity="%s"/>' % (W, H, f2(min(1, (t - 24.1) / .5))) if t > 24.1 else '')
    F.add(fade(0, 0.7, '#000', 1, 0), 300, None)
    return F
