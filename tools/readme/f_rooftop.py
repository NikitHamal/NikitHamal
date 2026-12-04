"""ROOFTOP. Night chase over six roofs, ending through a billboard and the screen. 19.5 s.

 0.3  the chaser arrives; the thief holds up what he stole
 3.0  gap after gap, a crate, a high flip to the tallest roof
10.0  mid-air kick, the thief tumbles, the stolen build is caught
12.6  flying kick through the billboard; the screen breaks
15.4  sunrise end card
"""
from engine import *
from moves import *

CP = [(-800, 330), (600, 330), (700, 290), (1150, 290), (1250, 340), (1700, 340), (1800, 270), (2300, 270), (2420, 320), (2900, 320),
      (3050, 300), (3900, 300)]
BUILD = [(-900, 600, 330), (700, 1150, 290), (1250, 1700, 340), (1800, 2300, 270), (2420, 2900, 320), (3050, 3900, 300)]


def floor_at(x):
    if x <= CP[0][0]:
        return CP[0][1]
    for i in range(1, len(CP)):
        if x <= CP[i][0]:
            a, b = CP[i - 1], CP[i]
            return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))
    return CP[-1][1]


def make():
    T = 19.5
    f = Film('rooftop', T, bg='#0a0e11', title='Nikit Hamal. Rooftop')
    f.defs = (gradient('sky', [(0, '#06090b'), (.7, '#121c20'), (1, '#24343a')]) + vignette('vg', '#000', .6)
              + '<radialGradient id="mn"><stop offset="0" stop-color="#fff6d0" stop-opacity=".45"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></radialGradient>'
              + '<linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3c0" stop-opacity=".55"/><stop offset="1" stop-color="#fff3c0" stop-opacity="0"/></linearGradient>')
    f.static('sky', '<rect x="-2000" y="-1500" width="4000" height="2100" fill="url(#sky)"/>')
    f.static('sky', twinkle(60, '#fff', -380, 100, -900, 900, 11), z=1)
    f.static('ui', '<circle cx="860" cy="70" r="120" fill="url(#mn)"/><circle cx="860" cy="70" r="30" fill="#fff6d0"/>', z=-5, windows=[(0, 14.0)])

    def skyline(seed, base, hmin, hmax, col, x0=-2500, x1=6500, lit=0.0):
        out = []
        x = x0
        k = 0
        while x < x1:
            w = 50 + 70 * hrand(k, seed)
            h = hmin + (hmax - hmin) * hrand(k, seed + 1)
            out.append('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (x, base - h, w, h + 400, col))
            if lit:
                for wy in range(int(base - h + 10), base - 8, 16):
                    for wx in range(int(x + 6), int(x + w - 8), 12):
                        if hrand(wx * 7 + wy, seed + 3) < lit:
                            out.append('<rect x="%d" y="%d" width="5" height="7" fill="#ffd98a" opacity="%s"/>' % (wx, wy, fv(.35 + .5 * hrand(wx + wy, 2), True)))
            x += w + 4 * hrand(k, seed + 2)
            k += 1
        return ''.join(out)
    f.static('far', skyline(1, 330, 120, 280, '#0f171b', lit=.12))
    f.static('mid', skyline(5, 345, 90, 230, '#16222a', lit=.2))
    # towers with blinking aviation lights
    f.static('mid', ''.join('<rect x="%d" y="40" width="3" height="120" fill="#16222a"/><circle cx="%d" cy="40" r="3.5" fill="#ff4d3d"><animate attributeName="opacity" values="1;.1;1" dur="1.4s" repeatCount="indefinite" begin="%ss"/></circle>' % (x, x + 1, fv(-k * .4)) for k, x in enumerate((-300, 700, 1800, 2900, 4000))), z=1)
    roofs = ''
    for k, (a, b, top) in enumerate(BUILD):
        roofs += '<rect x="%d" y="%d" width="%d" height="500" fill="#1d2b31"/><rect x="%d" y="%d" width="%d" height="6" fill="#33474f"/>' % (a, top, b - a, a, top, b - a)
        for wy in range(top + 24, 520, 30):
            for wx in range(a + 14, b - 20, 26):
                if hrand(wx + wy * 3, 9 + k) < .35:
                    roofs += '<rect x="%d" y="%d" width="12" height="16" fill="#ffd98a" opacity="%s"/>' % (wx, wy, fv(.5 + .4 * hrand(wx, wy), True))
    f.static('ground', roofs)
    props = ('<rect x="80" y="262" width="60" height="68" fill="#2a3a41"/><rect x="74" y="256" width="72" height="8" fill="#33474f"/>'
             '<rect x="1450" y="302" width="38" height="38" fill="#7a5632" stroke="#4a331c" stroke-width="2"/><path d="M1450 302L1488 340M1488 302L1450 340" stroke="#4a331c" stroke-width="2"/>'
             '<rect x="1980" y="238" width="3" height="32" fill="#4b6068"/><rect x="2110" y="244" width="40" height="26" fill="#2a3a41"/><rect x="2750" y="298" width="3" height="22" fill="#4b6068"/>'
             '<rect x="3100" y="270" width="46" height="30" fill="#2a3a41"/>')
    f.static('ground', props, z=1)
    # billboard on the last roof
    bb = ('<rect x="3380" y="204" width="8" height="96" fill="#33474f"/><rect x="3590" y="204" width="8" height="96" fill="#33474f"/>'
          '<rect x="3340" y="70" width="300" height="136" rx="6" fill="#0a0e11" stroke="#ff8a3d" stroke-width="5"/><rect x="3350" y="80" width="280" height="116" fill="#1d2b31" opacity=".9"/>'
          '<text x="3490" y="152" text-anchor="middle" font-family="%s" font-weight="900" font-size="54" fill="#ffd36b" textLength="230" lengthAdjust="spacingAndGlyphs">SHIP IT</text>'
          '<path d="M3360 92L3420 190M3500 84L3470 120M3580 100L3540 190" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>' % SANS)
    f.static('back', bb)
    f.static('back', '<g><polygon points="0,0 700,-90 700,90" fill="url(#beam)"><animateTransform attributeName="transform" type="rotate" values="-8 0 0;10 0 0;-8 0 0" dur="9s" repeatCount="indefinite"/></polygon></g>', z=5)
    rain = ''.join('<line x1="%d" y1="-20" x2="%d" y2="14" stroke="#9fb7c0" stroke-width="1" opacity=".35"><animateTransform attributeName="transform" type="translate" values="0 -20;-60 460" dur="%ss" begin="%ss" repeatCount="indefinite"/></line>'
                   % (-100 + 1250 * hrand(k, 2), -100 + 1250 * hrand(k, 2) + 8, fv(.7 + .5 * hrand(k, 3)), fv(-hrand(k, 4))) for k in range(70))
    f.static('flash', rain)
    f.static('ui', '<rect width="1000" height="420" fill="url(#vg)"/>', z=-1)
    f.parallax.update({'sky': 0.0, 'far': 0.18, 'mid': 0.45, 'near': 0.9})

    fx = f.fxm
    HR_ = f.actor('hero', '#f4f4f0', back='#9aa3a0', scale=1.15, scarf='#ff4d3d', trail='#ffffff', z=2, shadow='#000', eye='#0a0e11', floor=floor_at)
    VL = f.actor('thief', '#ffb02e', back='#a5731c', scale=1.15, scarf='#222222', trail='#ffe3a8', z=1.5, shadow='#000', eye='#0a0e11', floor=floor_at)
    ORBP = P(STAND, lean=10, fu=84, fl=126, bu=40, bl=70)

    # ---- intro
    VL.add(0, K((0, at(CHEER, 420)), (.01, at(CHEER, 420)), f=-1))
    HR_.add(0, run_to(-120, 300, 1.9, kind='run'))
    HR_.add(2.2, K((0, at(P(READY, lean=14, ft=30, fs=-10), 300)), (.5, at(P(READY, lean=6), 300), 'io'), f=1))
    VL.add(1.7, K((0, at(CHEER, 420)), (.35, at(P(STAND, fu=100, fl=120, lean=-6), 420), 'out'), (1.2, at(P(STAND, fu=100, fl=120, lean=-6), 420)), f=-1))
    fx.caption(2.0, 2.9, '!', 300, 160, 34, '#ff4d3d', 'middle', 800)
    VL.add(2.85, K((0, at(ORBP, 420)), (.14, at(ORBP, 420)), f=1))
    fx.frames(1.9, 1, '#ffffff', .8)
    fx.flash(1.9, .6, '#cfe8ff', .5)

    # ---- the chase
    def both(tv, delay, kind, xa_v, xa_h, xb, dur, hdur=None, base=ORBP):
        VL.add(tv, run_to(xa_v, xb, dur, kind=kind, base=ORBP))
        HR_.add(tv + delay, run_to(xa_h, xb, hdur or dur, kind=kind))

    def jump(tv, delay, xa, xb, h, dur, spin=0, hdelay=None):
        VL.add(tv, leap(xa, xb, 1, h, dur, spin, None, up=ORBP, mid=TUCK, down=LAND, tuck_amt=.7 if not spin else 1))
        HR_.add(tv + (delay if hdelay is None else hdelay), leap(xa, xb, 1, h, dur, spin, None, up=READY, mid=TUCK, down=LAND, tuck_amt=.7 if not spin else 1))
        for tt in (tv + dur, tv + delay + dur):
            fx.dust(tt, xb, floor_at(xb), 7, 40, 1.1, '#9fb0b6')
            fx.shake(tt, 3, .2)

    d = .7
    t0 = 3.0
    VL.add(t0 - .1, K((0, at(ORBP, 420)), (.1, at(ORBP, 420)), f=1))
    VL.add(t0, run_to(420, 585, .6, kind='sprint', base=ORBP))
    HR_.add(t0 + 0.2, run_to(300, 585, .8, kind='sprint'))
    jump(t0 + .6, d - .1, 585, 790, 70, .8)           # gap 1
    both(t0 + 1.4, d - .1, 'sprint', 790, 790, 1100, 1.0)
    jump(t0 + 2.4, d - .1, 1100, 1310, 70, .8)        # gap 2
    both(t0 + 3.2, d - .1, 'sprint', 1310, 1310, 1410, .4)
    jump(t0 + 3.6, d - .1, 1410, 1490, 46, .42, 0)    # crate
    both(t0 + 4.02, d - .1, 'sprint', 1490, 1490, 1690, .7)
    jump(t0 + 4.72, d - .1, 1690, 1860, 130, .9, 360)  # up to the tall roof, flip
    VL.add(t0 + 5.62, run_to(1860, 2290, 1.4, kind='sprint', base=ORBP))
    HR_.add(t0 + 5.62 + d - .1 + .0, run_to(1860, 2270, .85, kind='sprint'))
    tl = t0 + 7.02                                    # V leaps off the tall roof
    VL.add(tl, leap(2290, 2500, 1, 70, 1.0, 0, None, up=ORBP, mid=TUCK, down=LAND, tuck_amt=.7))
    tk = tl + .62
    HR_.add(tl + .25, leap(2270, 2540, 1, 66, .75, 0, None, up=READY, mid=KICK_S, down=LAND, tuck_amt=1.0, sm='foot'))

    def tumble(x0, vx, dur):
        def fn(tau):
            u = clamp(tau / dur)
            st = at(HIT_A, x0 + vx * ease('out', u))
            st['air'] = 36 * 4 * u * (1 - u)
            st['rot'] = 446 * ease('io', u)
            st['tint'] = '#ffffff' if tau < .08 else None
            return st
        return Fn(fn, dur, 1)
    xv = lerp(2290, 2500, .62)
    VL.add(tk, tumble(xv, 190, 1.0), blend=0)
    VL.add(tk + 1.0, K((0, at(P(LIE, rot=86), xv + 190)), (3.0, at(P(LIE, rot=86), xv + 190)), f=1))
    VL.add(tk + 4.0, getup(xv + 190, 1, .8))
    fx.impact(tk, xv + 30, 250, 2.2, '#fff', '#ffd36b', 12)
    fx.frames(tk, 2, '#ffffff')
    fx.sparks(tk, xv + 30, 250, 20, 380, -40, 110, '#ffd35a', .6)
    fx.shake(tk, 14, .5)
    fx.slash(tk, (xv - 60, 290), (xv + 90, 220), 22, '#fff', .26)
    fx.dust(tk + 1.0, xv + 190, floor_at(xv + 190), 8, 60, 1.4, '#9fb0b6')
    # the stolen thing is caught
    tc = tk + .95
    th0 = tc + .02
    HR_.add(tl + 1.0, run_to(2540, 2880, .8, kind='sprint', base=P(STAND, fu=120, fl=130)))
    jump_h = th0 + .0
    HR_.add(tl + 1.8, leap(2880, 3070, 1, 60, .7, 0, None, up=READY, mid=TUCK, down=LAND, tuck_amt=.7))
    fx.dust(tl + 2.5, 3070, 300, 6, 40, 1, '#9fb0b6')
    HR_.add(tl + 2.5, run_to(3070, 3200, .45, kind='sprint', base=P(STAND, fu=120, fl=130)))
    tf = tl + 2.95
    FK = P(KICK_S, lean=-12, fu=-40, fl=-10)
    HR_.add(tf, leap(3200, 3640, 1, 125, 1.0, 0, None, up=LAND, mid=FK, down=LAND, tuck_amt=1.0, sm='foot'))
    tcr = tf + .5
    fx.speed(tf, tcr + .1, '#ffffff', 14, .5)
    fx.speed(tk - .4, tk + .3, '#ffffff', 12, .5)

    def orb(fr, t, i):
        if t < t0 - .1:
            hp = VL.at(t, 'fh')
        elif t < tk:
            hp = VL.at(t, 'fh')
        elif t < tc:
            p0 = VL.at(tk, 'fh')
            p1 = HR_.at(tc, 'fh')
            u = (t - tk) / (tc - tk)
            hp = (lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) - 110 * 4 * u * (1 - u))
        else:
            hp = HR_.at(t, 'fh')
        if t > tcr:
            return
        x, y = hp[0], hp[1] - 9
        pul = 1 + .15 * math.sin(t * 12)
        fr.circle('fx', 'orbg', x, y, 24 * pul, z=9, fill='#56f08a', opacity=.25)
        fr.circle('fx', 'orbm', x, y, 14 * pul, z=9.1, fill='#56f08a', opacity=.45)
        fr.circle('fx', 'orbc', x, y, 7.5, z=9.2, fill='#eafff0')
    f.hook(orb)
    fx.ring(tc, 2600, 260, 60, '#56f08a', .6, 3)

    # ---- through the billboard
    xb, yb = 3490, 138
    fx.frames(tcr, 2, '#ffffff')
    fx.frames(tcr + 2 / FPS, 1, '#0a0e11')
    fx.impact(tcr, xb, yb, 3.0, '#fff', '#ffd36b', 14)
    fx.sparks(tcr, xb, yb, 34, 560, -90, 180, '#ffd35a', .9, g=800)
    fx.ring(tcr, xb, yb, 200, '#fff', .6, 6)
    fx.shake(tcr, 18, .8)
    fx.cracks(tcr - .45, tcr, xb, yb, col='#ffffff', seed=4, n=10)
    END = '#f4c27a'
    fx.shatter(tcr, 500, 200, '#1d2b31', '#fff', 1.3, 12, 8)
    f.backdrop(tcr, END)
    f.static('ui', '<circle cx="500" cy="400" r="150" fill="#fff1c8"/><circle cx="500" cy="400" r="260" fill="#fff1c8" opacity=".35"/>'
             + skyline(3, 420, 30, 120, '#2a1a12', -100, 1100), z=1, windows=[(tcr, 99)])
    fx.caption(tcr + 1.0, 18.8, 'Nikit Hamal', 500, 200, 54, '#2a1a12', 'middle', 700, SANS, 6, .5)

    def card(fr, t, i):
        if tcr + 1.5 <= t <= 18.8:
            u = ease('out', (t - tcr - 1.5) / .6)
            fr.rect('ui', 'cardline', 500 - 40 * u, 222, 80 * u, 3, z=5, fill='#ff4d3d')
        a = 1 - t / .6 if t < .6 else 0
        if t > 18.8:
            a = (t - 18.8) / .7
        if a > 0:
            fr.rect('bars', 'fade', 0, 0, 1000, 420, z=9, fill='#0a0e11' if t < 5 else END, opacity=min(1, a))
    f.hook(card)
    fx.bars(.2, 2.8, 28)
    fx.bars(tk - .8, tk + 1.5, 28)

    # camera
    f.cam_keys = [(0, (420, 250, 1.35, 0)), (2.0, (340, 262, 1.3, 0)), (3.0, (450, 250, 1.1, 0)), (tl, (2300, 220, 1.05, 0)), (tk, (2420, 235, 1.5, 0), 'out'), (tk + 1.0, (2500, 240, 1.2, 0)),
                  (tf, (3300, 190, 1.1, 0)), (tcr, (3480, 160, 1.45, 0), 'in'), (tcr + .4, (3480, 160, 1.2, 0)), (tcr + 1.0, (500, 210, 1.0, 0))]
    f.cam_smooth = .17

    def follow(t, tgt):
        if t < 2.9 or t > tcr - .05:
            return None
        hx, hy = HR_.at(t, 'hip')
        vx, vy = VL.at(t, 'hip')
        if t < tk:
            return ((hx + vx) / 2 + 60, (hy + vy) / 2 - 20, tgt[2], tgt[3])
        return (hx + 120, hy - 30, tgt[2], tgt[3])
    f.cam_follow = follow
    return f
