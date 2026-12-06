"""DUEL. Two swordsmen, one field, one last cut. 31 s.

 0.0  walk in, sheathed                         12.2  chase across the field, camera tracks
 3.4  stand-off, push in                        14.9  rapid clash chain
 5.0  iaido pass, impact frames                 18.0  hop apart, tension
 7.0  nothing happened. the scarf falls         20.4  both leap, clash at the apex
 8.4  round two: clash, flip-over, counter      23.0  sheathe, the screen is cut in two
                                                24.0  end card
"""
from engine import *
from moves import *

SW = {'blade': '#f2f4f6', 'guard': '#e0b84a', 'wrap': '#1c1410', 'sheath': '#2a1b14'}


def make():
    f = Film('duel', 31.0, bg='#f6c27a', title='Nikit Hamal. Duel')
    f.defs = (gradient('sky', [(0, '#ffe9bd'), (.55, '#f7b56a'), (1, '#e9703a')]) + vignette('vg', '#2a0e04', .5)
              + '<radialGradient id="sun"><stop offset="0" stop-color="#fffbe6"/><stop offset=".55" stop-color="#ffe29a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>')
    # scenery
    f.static('sky', '<rect x="-2000" y="-1500" width="4000" height="2100" fill="url(#sky)"/>')
    f.static('sky', '<circle cx="140" cy="140" r="330" fill="url(#sun)"/><circle cx="140" cy="140" r="64" fill="#fffdf0"/>', z=1)
    f.static('sky', drift(10, '#ffffff', -150, 60, dur=(40, 70), seed=4, kind='dot', size=(40, 90), x0=-1500, x1=1500, op=.18), z=2)
    f.static('far', hills('#d9824a', 330, 90, 1.3, -1500, 3600, 60, .8))
    f.static('mid', hills('#b4562f', 345, 60, 3.1, -1500, 3600, 50), z=1)
    f.static('mid', grass(120, '#8a3d20', 346, -1500, 3600, 5, 10, 26, 2, 3.4, .8), z=2)
    f.static('ground', '<rect x="-2000" y="340" width="6000" height="400" fill="#7d4026"/><rect x="-2000" y="340" width="6000" height="5" fill="#b87444"/>')
    f.static('ground', ''.join('<ellipse cx="%d" cy="%d" rx="%d" ry="2" fill="#5c2e1a" opacity=".5"/>' % (-1500 + 6000 * hrand(i, 3), 352 + 50 * hrand(i, 4), 14 + 30 * hrand(i, 5)) for i in range(90)), z=1)
    f.static('near', grass(260, '#4a2012', 342, -1500, 3600, 9, 10, 30, 3, 2.6), z=1)
    f.static('front', drift(26, '#7a2f14', 120, 380, dur=(5, 9), seed=8, kind='leaf', size=(3, 6.5), x0=-1500, x1=2600), z=1)
    f.static('ui', '<rect width="1000" height="420" fill="url(#vg)"/>', z=-1)
    f.parallax.update({'sky': 0.0, 'far': 0.12, 'mid': 0.45, 'near': 0.9})
    f.parallax['front'] = 1.25

    H = f.actor('hero', '#0f0f12', back='#3a3a42', scale=1.15, scarf='#e03a2a', trail='#ffffff', item_col=SW, z=1, shadow='#2a0e04')
    R = f.actor('rival', '#1d1410', back='#4a3a30', scale=1.15, scarf='#f0c04a', trail='#ffe7a8', item_col=SW, z=0, shadow='#2a0e04', eye='#ffe7a8')
    A = {'h': H, 'r': R}
    pos = {'h': 0, 'r': 0}
    face = {'h': 1, 'r': -1}
    fx = f.fxm

    def clash(t, ax, dx_, size=1.0, shake=6):
        hx = (H.at(t, 'fh')[0] + R.at(t, 'fh')[0]) / 2
        hy = (H.at(t, 'fh')[1] + R.at(t, 'fh')[1]) / 2 - 18
        fx.impact(t, hx, hy, size, '#fffdf2', '#ffd36b', rot=hrand(int(t * 10)) * 30)
        fx.sparks(t, hx, hy, 14, 300, -90, 85, '#ffd35a', .55)
        fx.ring(t, hx, hy, 60 * size, '#fff', .35, 3)
        fx.shake(t, shake, .35)
        fx.dust(t, H.at(t, 'fa')[0], FLOOR, 4, 22, .8)
        fx.dust(t, R.at(t, 'fa')[0], FLOOR, 4, 22, .8)

    def exch(t, atk, dfn, mv, dx=28, slide=None, size=1.0):
        slide = slide if slide is not None else dx
        a, d = A[atk], A[dfn]
        fa, fd = face[atk], face[dfn]
        m = mv(pos[atk], fa, dx)
        a.add(t, m, blend=.06)
        th = t + m.hit
        pm = parry(pos[dfn], fd, .5, slide=slide)
        d.add(th - pm.hit, pm, blend=.05)
        clash(th, 0, 0, size)
        pos[atk] += fa * dx
        pos[dfn] -= fd * slide
        return th

    # ------------------------------------------------------------ act 1: approach and stand-off
    H.add(0, run_to(170, 330, 3.4, kind='walk', item='sheath'))
    R.add(0, run_to(830, 670, 3.4, kind='walk', item='sheath'))
    H.add(3.4, stand(330, 1, 1.6, STAND_H, 'sheath'))
    R.add(3.4, stand(670, -1, 1.6, STAND_H, 'sheath'))

    # ------------------------------------------------------------ act 2: the pass
    def dash(x0, x1, mid, f_, tail):
        return K((0, at(STAND_H, x0)), (.3, at(DRAW_A, x0 - f_ * 12, item='katana'), 'io'),
                 (.43, at(SWEEP_S, mid, sm='blade', ghost=1), 'in'), (.6, at(SWEEP_S, x1 - f_ * 46, sm='blade', ghost=1), 'out'),
                 (.95, at(P(lean=22, ft=40, fs=-10, bt=-34, bs=-16, fu=80, fl=94, bu=60, bl=80, wa=0), x1, sm=None, ghost=None), 'out'),
                 (1.45, at(STAND_H, x1, item='sheath'), 'io'), f=f_, item='sheath')
    H.add(5.0, dash(330, 705, 500, 1, 0))
    R.add(5.0, dash(670, 295, 500, -1, 0))
    tc = 5.43
    fx.frames(tc, 2, '#ffffff')
    fx.frames(tc + 2 / FPS, 1, '#24120a')
    fx.flash(tc + 3 / FPS, .3, '#fff6dc', .8)
    fx.impact(tc, 500, 262, 2.2, '#fffdf2', '#ffd36b', 12)
    fx.sparks(tc, 500, 262, 26, 420, -90, 180, '#ffd35a', .7)
    fx.ring(tc, 500, 262, 140, '#fff', .5, 5)
    fx.shake(tc, 12, .6)
    fx.slash(tc, (350, 330), (650, 200), 30, '#ffffff', .3)
    fx.slash(tc + .02, (650, 330), (350, 190), 22, '#ffe7a8', .3, 1)
    fx.speed(5.3, 5.95, '#fff6dc', 16, .55)
    fx.dust(5.5, 600, FLOOR, 8, 90, 1.2, '#d9a56a')
    fx.dust(5.6, 400, FLOOR, 8, 90, 1.2, '#d9a56a')
    fx.ring(6.45, 705, 300, 22, '#fff', .35, 2)
    fx.ring(6.5, 295, 300, 22, '#fff', .35, 2)

    # the scarf falls: nothing happened, or so it seemed
    def cutscarf(fr, t, i):
        t0 = 7.0
        if t0 <= t < t0 + 1.2:
            tau = t - t0
            x = 695 - 12 * tau
            y = 250 + 90 * tau * tau * 1.4 + 22 * tau
            fr.path('fx', 'scarfcut', poly([(x, y), (x - 14, y + 3), (x - 12, y + 7), (x + 1, y + 4)]), z=4, fill='#e03a2a', rot=(tau * 300, x - 6, y + 4), opacity=1 - tau / 1.4)
    f.hook(cutscarf)
    fx.slash(7.0, (655, 238), (745, 238), 8, '#ffffff', .2)

    # ------------------------------------------------------------ act 3: round two
    H.add(7.3, K((0, at(STAND_H, 705)), (.12, at(DRAW_A, 705, item='katana'), 'out'), (.42, at(READY, 705), 'out'), f=-1, item='sheath'))
    R.add(7.3, K((0, at(STAND_H, 295)), (.12, at(DRAW_A, 295, item='katana'), 'out'), (.42, at(READY, 295), 'out'), f=1, item='sheath'))
    fx.slash(7.45, (655, 240), (770, 300), 10, '#ffffff', .2)
    fx.slash(7.45, (345, 240), (230, 300), 10, '#ffe7a8', .2)
    H.add(7.75, run_to(705, 560, .6, f=-1, item='katana', base=READY, kind='run'))
    R.add(7.75, run_to(295, 440, .6, f=1, item='katana', base=READY, kind='run'))
    pos['h'], pos['r'] = 560, 440
    H.add(8.35, stand(560, -1, .1, READY, 'katana'))
    R.add(8.35, stand(440, 1, .1, READY, 'katana'))
    exch(8.4, 'r', 'h', chop, 30, 30, 1.1)           # clash 1
    # E2: hero sweeps low, rival flips over him
    H.add(9.6, sweep(pos['h'], -1, 40))
    R.add(9.5, leap(pos['r'], 640, 1, 95, .8, 360, 'katana', up=READY, mid=TUCK, down=READY))
    fx.slash(9.94, (560, 318), (470, 318), 16, '#fff', .22)
    fx.dust(9.94, 520, FLOOR, 6, 50, 1)
    fx.dust(10.4, 640, FLOOR, 8, 40, 1.1)
    fx.shake(10.4, 3, .2)
    H.add(10.38, turn(550, 1, .3, 'katana'))
    R.add(10.4, turn(640, -1, .3, 'katana'))
    # E3: rival chops, hero hops back and thrusts through
    m = chop(640, -1, 30)
    R.add(10.55, m, blend=.06)
    fx.slash(10.55 + m.hit, (700, 215), (560, 290), 20, '#ffe7a8', .24)
    H.add(10.62, hop_back(550, 1, 70, 26, .45))
    th = thrust(480, 1, 70)
    H.add(11.12, th, blend=.05)
    t_hit = 11.12 + th.hit
    R.add(t_hit - .03, hit_react(610, -1, 80, .6, False, 'katana'), blend=.02)
    fx.impact(t_hit, 640, 258, 1.5, '#fffdf2', '#ffd36b', 10)
    fx.sparks(t_hit, 640, 258, 14, 360, -30, 55, '#fff', .5)
    fx.shake(t_hit, 9, .4)
    fx.frames(t_hit, 1, '#ffffff')
    R.add(12.05, K((0, at(HIT_A, 690)), (.3, at(READY, 690), 'out'), f=-1, item='katana'))

    # ------------------------------------------------------------ act 4: chase
    R.add(12.4, run_to(690, 1500, 2.0, f=1, item='katana', base=READY, kind='run'))
    H.add(12.7, run_to(550, 1370, 2.1, f=1, item='katana', base=READY, kind='run'))
    fx.speed(12.6, 14.7, '#fff6dc', 14, .38)
    for tt in [12.4 + .13 * k for k in range(16)]:
        fx.dust(tt, R.at(tt, 'hip')[0] - 14, FLOOR, 3, 14, .7, '#d9a56a', life=.5)
    for tt in [12.7 + .13 * k for k in range(16)]:
        fx.dust(tt, H.at(tt, 'hip')[0] - 14, FLOOR, 3, 14, .7, '#d9a56a', life=.5)
    R.add(14.4, K((0, at(READY, 1500)), (.25, at(P(READY, wa=70, fu=90, fl=100, bu=-60, bl=-40), 1500), 'out'), (.6, at(READY, 1500), 'io'), f=-1, item='katana'))
    H.add(14.8, stand(1370, 1, .1, READY, 'katana'))
    pos['h'], pos['r'] = 1370, 1500
    face['h'], face['r'] = 1, -1

    # ------------------------------------------------------------ act 5: clash chain
    plan = [(14.95, 'h', 'r', chop, 26, 1.0), (15.55, 'r', 'h', sweep, 30, 1.0), (16.1, 'h', 'r', rising, 30, 1.0),
            (16.65, 'r', 'h', chop, 26, 1.1), (17.2, 'h', 'r', thrust, 50, 1.4)]
    for t, a_, d_, mv, dx, sz in plan:
        exch(t, a_, d_, mv, dx, dx, sz)
    fx.frames(17.2 + .34, 1, '#ffffff')
    # ------------------------------------------------------------ act 6: hop apart, tension
    H.add(18.0, hop_back(pos['h'], 1, 150, 46, .5))
    R.add(18.0, hop_back(pos['r'], -1, 150, 46, .5))
    hx0, rx0 = pos['h'] - 150, pos['r'] + 150
    ST = P(lean=12, ft=50, fs=-20, bt=-36, bs=-26, fu=50, fl=80, bu=36, bl=84, wa=62)
    H.add(18.55, K((0, at(READY, hx0)), (.5, at(ST, hx0), 'io'), f=1, item='katana'))
    R.add(18.55, K((0, at(READY, rx0)), (.5, at(ST, rx0), 'io'), f=-1, item='katana'))
    fx.ring(19.4, hx0 + 20, 262, 30, '#fff', .8, 1.5)
    fx.ring(19.6, rx0 - 20, 262, 30, '#fff', .8, 1.5)
    # ------------------------------------------------------------ act 7: the leap
    m_ = (hx0 + rx0) / 2
    hl = leap(hx0, rx0 - 100, 1, 110, 1.05, 0, 'katana', up=HIGH, mid=CHOPD, down=CHOPD, sm='blade')
    rl = leap(rx0, hx0 + 100, -1, 110, 1.05, 0, 'katana', up=HIGH, mid=CHOPD, down=CHOPD, sm='blade')
    H.add(20.4, hl, blend=.1)
    R.add(20.4, rl, blend=.1)
    ta = 20.4 + 1.05 / 2
    fx.frames(ta, 2, '#ffffff')
    fx.frames(ta + 2 / FPS, 1, '#24120a')
    fx.frames(ta + 3 / FPS, 1, '#ffffff', .6)
    fx.impact(ta, m_, 200, 3.2, '#fffdf2', '#ffd36b', 14)
    fx.sparks(ta, m_, 200, 30, 480, -90, 180, '#ffd35a', .8, g=700)
    fx.ring(ta, m_, 200, 190, '#fff', .6, 6)
    fx.ring(ta + .08, m_, 200, 110, '#ffd36b', .5, 3)
    fx.shake(ta, 16, .7)
    fx.speed(ta - .3, ta + .5, '#fff6dc', 12, .4)
    fx.dust(21.45, rx0 - 100, FLOOR, 9, 70, 1.3)
    fx.dust(21.45, hx0 + 100, FLOOR, 9, 70, 1.3)
    fx.shake(21.45, 6, .3)
    hx1, rx1 = rx0 - 100, hx0 + 100
    H.add(21.45, K((0, at(LAND, hx1)), (.4, at(LAND, hx1), 'lin'), (.9, at(STAND_H, hx1), 'io'), (1.2, at(STAND_H, hx1, item='sheath'), 'lin'), f=1, item='katana'))
    R.add(21.45, K((0, at(LAND, rx1)), (.4, at(LAND, rx1), 'lin'), (.9, at(STAND_H, rx1), 'io'), (1.4, at(STAND_H, rx1, item='sheath'), 'lin'), f=-1, item='katana'))
    fx.ring(22.6, hx1, 300, 22, '#fff', .4, 2)
    fx.ring(22.85, rx1, 300, 22, '#fff', .4, 2)
    # the last cut
    R.add(23.35, hit_react(rx1, -1, 60, .9, True, 'sheath'), blend=.0)
    f.split(23.0, (1080, 40), (-80, 400), 1.5, '#17100c', 700)
    fx.slash(22.86, (1100, 20), (-100, 420), 20, '#ffffff', .2)
    fx.flash(23.0, .15, '#ffffff', .9)
    fx.shake(23.0, 10, .5)
    # ------------------------------------------------------------ end card
    f.static('ui', '<rect x="470" y="262" width="60" height="3" fill="#e03a2a"><animate attributeName="width" values="0;60;60;0" keyTimes="0;.15;.9;1" dur="1s" repeatCount="1" begin="0s"/></rect>', windows=[(100, 101)])
    fx.caption(24.2, 30.4, 'Nikit Hamal', 500, 240, 54, '#f6ecdc', 'middle', 700, SANS, 6, .5)

    def card_line(fr, t, i):
        if 24.6 <= t <= 30.4:
            u = ease('out', (t - 24.6) / .6)
            fr.rect('ui', 'cardline', 500 - 40 * u, 262, 80 * u, 3, z=5, fill='#e03a2a')
    f.hook(card_line)

    def fade(fr, t, i):
        a = 0.0
        if t < .7:
            a = 1 - t / .7
        if t > 30.3:
            a = (t - 30.3) / .7
        if a > 0:
            fr.rect('bars', 'fade', 0, 0, 1000, 420, z=9, fill='#17100c', opacity=min(1, a))
    f.hook(fade)

    fx.bars(2.9, 7.4, 36)
    fx.bars(18.4, 20.3, 30)
    fx.bars(22.4, 23.4, 36)

    # camera
    f.cam_keys = [(0, (500, 240, 1.0, 0)), (3.4, (500, 240, 1.0, 0)), (4.4, (500, 254, 1.6, 0)), (5.0, (500, 254, 1.65, 0)),
                  (5.43, (500, 254, 1.85, 0), 'in'), (6.2, (500, 246, 1.25, 0)), (7.3, (500, 248, 1.3, 0)), (8.2, (500, 252, 1.55, 0)),
                  (9.4, (500, 252, 1.55, 0)), (12.0, (500, 250, 1.25, 0)), (12.5, (500, 250, 1.1, 0)), (14.5, (500, 250, 1.25, 0)),
                  (15.0, (500, 254, 1.65, 0)), (17.9, (500, 254, 1.6, 0)), (18.2, (500, 250, 1.15, 0)), (18.7, (500, 254, 1.55, 0)),
                  (20.3, (500, 256, 1.8, 0)), (20.62, (500, 215, 1.45, 0)), (ta, (500, 190, 1.55, 0), 'out'), (ta + .45, (500, 215, 1.5, 0), 'io'), (21.45, (500, 256, 1.4, 0)),
                  (22.4, (500, 256, 1.6, 0)), (23.0, (500, 256, 1.9, 0)), (24.0, (500, 256, 1.9, 0))]
    f.cam_smooth = 0.16

    def follow(t, tgt):
        mx = (H.at(t, 'hip')[0] + R.at(t, 'hip')[0]) / 2
        if 5.3 < t < 6.0:
            mx = 500
        return (mx, tgt[1], tgt[2], tgt[3])
    f.cam_follow = follow
    return f
