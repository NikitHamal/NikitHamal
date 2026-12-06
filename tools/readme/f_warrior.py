"""WARRIOR. A staff fighter, a courtyard, six thugs, one giant. 34 s.

 0.0  staff twirl, the crew walks in           13.0  the ground shakes, the giant arrives
 3.2  six beats: block, counter, send flying   16.0  slam, sweep, shin strike, swatted across the yard
 8.0  one staff spin takes two at once         23.0  back on his feet, the leap
12.0  they run                                 26.0  the screen cracks and breaks, end card
"""
from engine import *
from moves import *

WD = {'wood': '#b98a58', 'cap': '#f0d58a', 'head': '#8e9a92', 'edge': '#2b3a33'}
GD = {'wood': '#8a5a3a', 'head': '#98a39b', 'edge': '#222'}


def make():
    f = Film('warrior', 34.0, bg='#0e1815', title='Nikit Hamal. Warrior')
    f.defs = (gradient('sky', [(0, '#08110f'), (.7, '#16261f'), (1, '#2a3a2c')]) + vignette('vg', '#000', .6)
              + '<radialGradient id="lg"><stop offset="0" stop-color="#ffb347" stop-opacity=".85"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>'
              + '<radialGradient id="mn"><stop offset="0" stop-color="#fffbe0" stop-opacity=".5"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient>')
    f.static('sky', '<rect x="-2000" y="-1500" width="4000" height="2100" fill="url(#sky)"/>')
    f.static('sky', '<circle cx="-160" cy="30" r="170" fill="url(#mn)"/><circle cx="-160" cy="30" r="40" fill="#fff8d6"/>', z=1)
    f.static('sky', twinkle(70, '#fff8d6', -400, 140, -900, 900, 3), z=2)
    roofs = ''.join('<path d="M%d 330 L%d 250 Q%d 232 %d 226 L%d 226 Q%d 232 %d 250 L%d 330Z" fill="#101c18"/><rect x="%d" y="226" width="10" height="-8" fill="#101c18"/>'
                    % (x, x + 20, x + 90, x + 120, x + 140, x + 170, x + 240, x + 260, x + 120) for x in range(-1400, 3000, 520))
    f.static('far', roofs)
    f.static('far', '<path d="M-2000 330H4000V380H-2000Z" fill="#101c18"/>')
    f.static('mid', ''.join('<rect x="%d" y="236" width="9" height="104" fill="#0b1411"/>' % x for x in range(-1600, 3200, 260)) + '<rect x="-2000" y="236" width="6000" height="9" fill="#0b1411"/>', z=0)
    lan = ''
    for k, x in enumerate(range(-1500, 3100, 260)):
        lan += ('<g><circle cx="%d" cy="270" r="70" fill="url(#lg)"><animate attributeName="opacity" values=".9;.6;1;.7;.9" dur="%ss" repeatCount="indefinite" begin="%ss"/></circle>'
                '<line x1="%d" y1="245" x2="%d" y2="256" stroke="#0b1411" stroke-width="2"/><rect x="%d" y="256" width="16" height="22" rx="6" fill="#e8742a"/><rect x="%d" y="256" width="16" height="4" fill="#3a1c0c"/></g>'
                % (x + 4, fv(2.2 + hrand(k, 2)), fv(-hrand(k, 3) * 2), x + 4, x + 4, x - 4, x - 4))
    f.static('mid', lan, z=1)
    f.static('ground', '<rect x="-2000" y="340" width="6000" height="400" fill="#233229"/><rect x="-2000" y="340" width="6000" height="4" fill="#5a7566"/>')
    f.static('ground', ''.join('<path d="M%d 340 L%d 420" stroke="#1a261f" stroke-width="2"/>' % (x, x - 120) for x in range(-2000, 3400, 90)), z=1)
    f.static('ground', '<rect x="-2000" y="362" width="6000" height="2" fill="#1a261f"/><rect x="-2000" y="392" width="6000" height="2" fill="#1a261f"/>', z=1)
    f.static('front', drift(30, '#ffb347', 100, 360, dur=(6, 12), seed=3, kind='dot', size=(2, 5), x0=-1500, x1=2800, rise=1, op=.9), z=1)
    f.static('ui', '<rect width="1000" height="420" fill="url(#vg)"/>', z=-1)
    f.parallax.update({'sky': 0.0, 'far': 0.2, 'mid': 0.6, 'near': 0.9})
    f.parallax['front'] = 1.3

    fx = f.fxm
    H = f.actor('hero', '#f6f0e0', back='#b3ad9c', scale=1.15, scarf='#ff5a3c', trail='#ffffff', item_col=WD, z=2, shadow='#000', eye='#0e1815')
    cols = ['#e0a458', '#8cc5a5', '#e08a8a', '#cfd4c8', '#d6c36a', '#f0b98c']
    T = [f.actor('thug%d' % i, c, back='#6a665a', scale=1.1, sw=6, trail='#fff', item_col=WD, z=1 - i * .01, shadow='#000', eye='#0e1815') for i, c in enumerate(cols)]
    G = f.actor('giant', '#d9564a', back='#9c3a32', scale=2.4, sw=5.5, trail='#ffd0c0', item_col=GD, z=.5, shadow='#000', eye='#fff3d0')
    pos = {'h': 500}

    H.add(0, K((0, at(READY, 500)), (.01, at(READY, 500)), f=1, item='staff'))

    def twirl(x, f_, dur):
        def fn(tau):
            u = tau / dur
            st = at(P(READY, fu=95, fl=95, bu=60, bl=70), x)
            st['wa'] = -60 + 1080 * ease('io', u)
            st['sm'] = 'blade'
            return st
        return Fn(fn, dur, f_, 'staff')

    def spin(x, f_, dur=.9):
        def fn(tau):
            u = clamp(tau / dur)
            e = ease('io', u)
            st = at(P(lean=10, ft=40, fs=-14, bt=-34, bs=-14, fu=84, fl=90, bu=96, bl=96), x)
            st['wa'] = -90 + 720 * e
            st['sm'] = 'blade'
            return st
        return Fn(fn, dur, f_, 'staff')

    H.add(.4, twirl(500, 1, 2.2))
    H.add(2.7, K((0, at(READY, 500)), (.3, at(READY, 500)), f=1, item='staff'))

    def impact_at(t, x, y, size=1.2, shake=8):
        fx.impact(t, x, y, size, '#fffdf2', '#ffd36b')
        fx.sparks(t, x, y, 12, 320, -60, 90, '#ffd35a', .5)
        fx.ring(t, x, y, 50 * size, '#fff', .3, 3)
        fx.shake(t, shake, .3)

    def beat(t, th, side, atk, counter, item=None, block=True, dxc=40, fly=210, gone=12.2, hit_item=None):
        hx = pos['h']
        tx = hx + side * 120
        th.add(t - 1.1, run_to(tx + side * 560, tx, 1.0, f=-side, kind='walk', item=item))
        th.add(t - .12, stand(tx, -side, .1, READY if item else P(lean=8, ft=24, fs=-8, bt=-20, bs=-10, fu=44, fl=96, bu=30, bl=100), item))
        m = atk(tx, -side, 20)
        th.add(t, m)
        tht = t + m.hit
        tx2 = tx - side * 20
        if block:
            pm = parry(hx, side, .45, 'staff', slide=12)
            H.add(tht - pm.hit, pm, blend=.05)
            hy = H.at(tht, 'fh')[1] - 12
            impact_at(tht, (H.at(tht, 'fh')[0] + th.at(tht, 'fh')[0]) / 2, hy)
            tc = tht + .14
            hx += -side * 12
        else:
            tc = t + .02
        c = counter(hx, side, dxc, item='staff')
        H.add(tc, c, blend=.05)
        thit = tc + c.hit
        th.add(thit - .03, hit_react(tx2, -side, fly, .85, True, item), blend=0)
        hp = H.at(thit, 'fh')
        impact_at(thit, hp[0] + side * 40, hp[1] + 8, 1.6, 11)
        fx.frames(thit, 1, '#ffffff', .85)
        fx.dust(thit + .5, tx2 + side * fly * .8, FLOOR, 6, 40, 1.1, '#6a8576')
        landx = tx2 + side * fly
        th.add(thit + .85, lie(landx, -side, gone - thit - .85, item))
        th.add(gone, getup(landx, -side, .8, item))
        th.add(gone + .8, run_to(landx, landx + side * 1100, 1.8, f=side, kind='run'))
        pos['h'] = hx + side * dxc
        return tc + c.dur

    def fly_clash(t, side):  # unused hook for symmetry
        pass

    # ------------------------------------------------------------ the beats
    beat(3.3, T[0], 1, lambda x, f_, dx: punch(x, f_, dx), lambda x, f_, dx, item: sweep(x, f_, dx, item=item))
    beat(4.9, T[1], -1, lambda x, f_, dx: kick(x, f_, dx), lambda x, f_, dx, item: rising(x, f_, dx, item=item), block=False)
    # the double: two attackers, one spin
    hx = pos['h']
    for th, side, item, mv in ((T[2], -1, 'staff', chop), (T[3], 1, 'hammer', chop)):
        tx = hx + side * 118
        th.add(5.8, run_to(tx + side * 560, tx, 1.2, f=-side, kind='walk', item=item))
        th.add(7.0, stand(tx, -side, .1, READY, item))
        m = mv(tx, -side, 20, item=item, wind=.5)
        th.add(7.15, m)
    H.add(7.25, stand(hx, 1, .1, READY, 'staff'))
    sp = spin(hx, 1, .9)
    H.add(7.45, sp, blend=.1)
    tr_, tl_ = 7.45 + .3, 7.45 + .62
    impact_at(tr_, hx + 70, 252, 1.7, 12)
    impact_at(tl_, hx - 70, 252, 1.7, 12)
    fx.frames(tr_, 1, '#fff', .8)
    fx.ring(7.8, hx, 300, 120, '#fff', .5, 4)
    T[3].add(tr_ - .03, hit_react(hx + 98, -1, 230, .85, True, 'hammer'), blend=0)
    T[2].add(tl_ - .03, hit_react(hx - 98, 1, 230, .85, True, 'staff'), blend=0)
    for th, side, item in ((T[3], 1, 'hammer'), (T[2], -1, 'staff')):
        lx = hx + side * (98 + 230)
        th.add(8.5, lie(lx, -side, 3.7, item))
        th.add(12.2, getup(lx, -side, .8, item))
        th.add(13.0, run_to(lx, lx + side * 1100, 1.8, f=side, kind='run'))
    H.add(8.4, K((0, at(READY, hx)), (.4, at(READY, hx)), f=1, item='staff'))
    pos['h'] = hx

    # leaping thug, then the chief
    def leapatk(x, f_, dx, item=None, **kw):
        m = leap(x - f_ * 300, x, f_, 120, .8, 0, 'staff', up=HIGH, mid=HIGH, down=CHOPD, sm='blade')
        m.hit = .8
        return m
    beat(9.0, T[4], 1, leapatk, lambda x, f_, dx, item: kick(x, f_, dx, item=item), item='staff', fly=230, gone=12.4)

    def flipkick(x, f_, dx, item=None):
        m = leap(x, x + f_ * 80, f_, 62, .68, 360, item, up=LAND, mid=KICK_S, down=LAND, sm='foot')
        m.hit = .36
        return m
    beat(10.7, T[5], -1, lambda x, f_, dx: chop(x, f_, dx, item='staff'), flipkick, item='staff', fly=250, gone=12.6)
    H.add(11.9, K((0, at(READY, pos['h'])), (.3, at(STAND, pos['h'], item='staff')), f=1, item='staff'))
    hx_end = pos['h']

    # ------------------------------------------------------------ the giant
    gx0 = hx_end + 900
    G.add(0, K((0, at(STAND, 2200)), (.1, at(STAND, 2200)), f=-1, item='hammer'))
    G.add(12.9, run_to(gx0 + 700, hx_end + 330, 3.0, f=-1, item='hammer', kind='walk', base=P(STAND, fu=40, fl=70, wa=0), freq=.5))
    steps = [13.4 + .98 * k for k in range(3)]
    for ts in steps:
        fx.shake(ts, 7, .35)
        fx.dust(ts, G.at(ts, 'fa')[0], FLOOR, 6, 60, 1.6, '#6a8576')
    fx.bars(12.6, 15.8, 34)
    hx_ = hx_end
    gx = hx_end + 330
    G.add(15.9, stand(gx, -1, .1, READY, 'hammer'))
    H.add(14.2, K((0, at(STAND, hx_)), (.5, at(P(STAND, fu=60, fl=88, wa=50), hx_ + 10)), f=1, item='staff'))
    # slam
    SLAM = at(CHOPD, wa=-98, lean=36)
    gs = strike(gx, -1, HIGH, SLAM, 46, wind=.85, hit_dur=.1, hold=.4, rec=.7, item='hammer', base=READY)
    G.add(16.2, gs, blend=.1)
    ts = 16.2 + gs.hit
    gx = gx - 46
    fx.shock(ts, gx - 190, FLOOR + 3, 300, '#fff', .6, 6)
    fx.shock(ts + .1, gx - 190, FLOOR + 3, 200, '#ffb347', .5, 4)
    fx.dust(ts, gx - 190, FLOOR, 12, 150, 2.0, '#6a8576')
    fx.sparks(ts, gx - 190, FLOOR, 22, 420, -90, 80, '#ffd35a', .7)
    fx.frames(ts, 1, '#ffffff', .9)
    fx.shake(ts, 18, .7)
    H.add(ts - .5, hop_back(hx_ + 10, 1, 90, 20, .5, 'staff'))
    hx_ = hx_ + 10 - 90
    H.add(ts + .1, K((0, at(READY, hx_)), (.3, at(READY, hx_)), f=1, item='staff'))
    # sweep: jump over
    gsw = strike(gx, -1, SWEEP_W, SWEEP_S, 40, wind=.8, hit_dur=.1, hold=.3, rec=.6, item='hammer', base=READY)
    G.add(18.5, gsw, blend=.2)
    t2 = 18.5 + gsw.hit
    fx.speed(t2 - .15, t2 + .2, '#fff', 10, .5)
    H.add(t2 - .38, leap(hx_, hx_ + 20, 1, 120, .76, 0, 'staff', up=LAND, mid=TUCK, down=LAND, tuck_amt=.9))
    fx.dust(t2, gx - 150, FLOOR, 8, 90, 1.4, '#6a8576')
    fx.shake(t2, 8, .4)
    gx -= 40
    hx_ += 20
    H.add(t2 + .45, K((0, at(LAND, hx_)), (.3, at(READY, hx_), 'out'), f=1, item='staff'))
    # shin strike, swatted
    th2 = thrust(hx_, 1, 60, item='staff')
    H.add(20.2, th2, blend=.05)
    tsh = 20.2 + th2.hit
    impact_at(tsh, hx_ + 60 + 70, FLOOR - 40, 1.2, 6)
    hx_ += 60
    gb = strike(gx, -1, PUNCH_W, PUNCH_S, 20, wind=.55, hit_dur=.1, hold=.2, rec=.5, item='hammer', base=READY)
    G.add(20.45, gb, blend=.1)
    tb = 20.45 + gb.hit
    H.add(tb - .03, hit_react(hx_, 1, 300, .9, True, 'staff'), blend=0)
    impact_at(tb, hx_ + 20, 250, 2.2, 16)
    fx.frames(tb, 2, '#ffffff')
    fx.dust(tb + .5, hx_ - 300, FLOOR, 8, 60, 1.4, '#6a8576')
    fx.shake(tb + .7, 10, .4)
    hl_ = hx_ - 300
    H.add(tb + .95, lie(hl_, 1, 21.8 - tb - .95 + 1.1, 'staff'))
    G.add(21.4, K((0, at(READY, gx - 20)), (.3, at(P(READY, fu=-20, fl=-10, wa=0), gx - 20), 'io'), (.9, at(READY, gx - 20), 'io'), f=-1, item='hammer'))
    # the rise
    H.add(23.0, getup(hl_, 1, 1.0, 'staff'))
    H.add(24.05, K((0, at(READY, hl_)), (.35, at(P(READY, lean=14, fu=70, fl=92, wa=45), hl_)), f=1, item='staff'))
    fx.burst_particles(23.6, hl_, 300, 18, '#ffb347', 150, 1.4, -120, 3, up=-1.2)
    fx.ring(23.9, hl_, 290, 120, '#ffb347', .8, 3)
    fx.bars(21.8, 24.6, 34)
    # the leap
    gpos = gx - 20
    apex_x = gpos - 100
    hs = hl_ + 120
    hleap = leap(hl_ + 60, 2 * apex_x - (hl_ + 60), 1, 210, 1.0, 0, 'staff', up=HIGH, mid=HIGH, down=CHOPD, sm='blade')
    H.add(24.5, run_to(hl_, hl_ + 60, .4, f=1, item='staff', kind='run', base=READY))
    H.add(24.9, hleap, blend=.05)
    ta = 24.9 + .5
    impact_at(ta, gpos - 20, 120, 3, 20)
    fx.frames(ta, 2, '#ffffff')
    fx.frames(ta + 2 / FPS, 1, '#0b1411')
    fx.ring(ta, gpos - 20, 120, 220, '#fff', .6, 6)
    fx.sparks(ta, gpos - 20, 120, 30, 520, -90, 180, '#ffd35a', .8, g=700)
    G.add(ta - .02, hit_react(gpos, -1, 180, 1.1, True, 'hammer'), blend=0)
    H.add(25.95, K((0, at(LAND, 2 * apex_x - (hl_ + 60))), (.5, at(READY, 2 * apex_x - (hl_ + 60)), 'out'), f=1, item='staff'))
    fx.shock(26.0, gpos + 180, FLOOR + 3, 360, '#fff', .8, 7)
    fx.dust(26.0, gpos + 180, FLOOR, 14, 190, 2.2, '#6a8576')
    fx.shake(26.0, 20, .9)
    fx.cracks(26.0, 27.3, 600, 215, col='#fff', seed=5, n=10)
    fx.shake(27.3, 14, .6)
    f.backdrop(27.3, '#0b1411')
    fx.shatter(27.3, 600, 215, '#16261f', '#fff', 1.2, 11, 4)
    fx.flash(27.3, .12, '#fff', .8)
    fx.caption(28.5, 33.3, 'Nikit Hamal', 500, 220, 54, '#f6f0e0', 'middle', 700, SANS, 6, .5)

    def card(fr, t, i):
        if 29.0 <= t <= 33.3:
            u = ease('out', (t - 29.0) / .6)
            fr.rect('ui', 'cardline', 500 - 40 * u, 242, 80 * u, 3, z=5, fill='#ff5a3c')
        a = 0.0
        if t < .7:
            a = 1 - t / .7
        if t > 33.3:
            a = (t - 33.3) / .7
        if a > 0:
            fr.rect('bars', 'fade', 0, 0, 1000, 420, z=9, fill='#0b1411', opacity=min(1, a))
    f.hook(card)
    fx.bars(2.9, 3.0, 0)

    f.cam_keys = [(0, (500, 245, 1.2, 0)), (3.0, (500, 255, 1.3, 0)), (12.0, (500, 255, 1.3, 0)), (13.0, (500, 235, .95, 0)), (15.8, (500, 215, .85, 0)),
                  (16.0, (500, 225, .9, 0)), (20.0, (500, 230, .95, 0)), (20.5, (500, 240, 1.15, 0)), (21.5, (500, 250, 1.2, 0)), (23.0, (500, 270, 1.15, 0)),
                  (24.0, (500, 270, 1.9, 0)), (24.6, (500, 215, 1.2, 0)), (25.0, (500, 175, 1.05, 0)), (ta, (500, 160, 1.0, 0), 'out'), (26.2, (500, 235, 1.0, 0)), (27.0, (500, 235, 1.0, 0))]
    f.cam_smooth = .14

    def follow(t, tgt):
        hxx = H.at(t, 'hip')[0]
        if t < 12.5:
            return (hxx * .75 + 500 * .25, tgt[1], tgt[2], tgt[3])
        if t < 23.8:
            gxx = G.at(t, 'hip')[0]
            if gxx > 3000:
                return (hxx + 150, tgt[1], tgt[2], tgt[3])
            return ((hxx + gxx) / 2, tgt[1], tgt[2], tgt[3])
        gxx = G.at(t, 'hip')[0]
        return ((hxx + gxx) / 2 if t > 24.4 else hxx + 80, tgt[1], tgt[2], tgt[3])
    f.cam_follow = follow
    return f
