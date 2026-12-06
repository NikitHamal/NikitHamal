"""Bug. A giant bug breaks the screen, eats the name, and gets cut open. The letters come home."""
from engine import *
from fx import *
from common import *

ID = 'bug'
ALT = 'Nikit Hamal. A giant bug breaks the page and eats the name letter by letter. A stick swordsman cuts it open and the letters fly home.'
PAGE, VOID, PAPER, AMBER, BUGC = '#14171a', '#1d0d0c', '#f2efe6', '#ffb400', '#e5483a'
GY = 352


def make():
    F = Film(ID, 17.0, VOID, 'Nikit Hamal. Bug')
    cam = F.cam
    T_BREAK, T_FALL = 2.3, 2.85

    def bg(t):
        void = t >= T_FALL - .02
        o = '<rect width="%d" height="%d" fill="%s"/>' % (W, H, VOID if void else PAGE)
        col = BUGC if void else '#2a2f33'
        d = ''.join('M%d 0V%d' % (x, H) for x in range(0, W + 1, 50)) + ''.join('M0 %dH%d' % (y, W) for y in range(0, H + 1, 50))
        o += '<path d="%s" stroke="%s" stroke-width="1" opacity="%s"/>' % (d, col, '.22' if void else '1')
        o += '<rect y="%d" width="%d" height="%d" fill="%s"/><path d="M0 %dH%d" stroke="%s" stroke-width="3"/>' % (GY, W, H - GY, '#26100e' if void else '#1c2024', GY, W, BUGC if void else '#3a4147')
        return o
    F.add(bg, 0, None)
    vignette(F, .55)
    # ---------------- type
    ty = Type(F, NAME, 104, track=.01)
    rl = Type(F, ROLE, 15, font='inter-700', track=.09, cap=.72)
    n = len(ty.glyphs)
    HY = 150
    bt = Track(x=1250, y=-150, s=1.0, m=0, fl=0)
    # bug flight
    bt.to(T_BREAK, .01, 'lin', x=1000, y=-120)
    bt.to(T_BREAK, .45, 'in2', x=820, y=200)           # smashes in
    bt.to(2.8, .6, 'io', x=860, y=130)
    order = list(range(n - 1, -1, -1))
    te = {}
    t = 3.5
    for i in order:
        if ty.glyphs[i]['ch'] == ' ':
            te[i] = t
            continue
        gx = ty.gx(i, 500)
        bt.to(t - .22, .22, 'out', x=gx + 76, y=HY + 4)
        te[i] = t
        t += .27
    T_ALL = t
    bt.to(T_ALL, .5, 'io', x=700, y=170, s=1.35)
    bt.to(T_ALL + 1.6, .01, 'lin', x=700)
    mouth = lambda tt: (bt.val('x', tt) - 78 * bt.val('s', tt), bt.val('y', tt) + 14 * bt.val('s', tt))
    # hero swat
    bt.to(6.0, .5, 'in2', x=470, y=300)
    bt.to(6.5, .15, 'out', x=420, y=310, m=1)
    bt.to(6.9, .5, 'io', x=700, y=170)
    # bullets
    me = F.actor(Actor('#f1ede4', '#14171a', cf='#a8a498', gy=GY, x=-80, k=1.25, sw=6.4, band=AMBER, seed=3), 60)
    me.pose(0, .01, 'stand')
    me.cycle(.5, 1.7, 'walk', .2)
    me.to(.5, 1.2, 'lin', x=400)
    me.to(1.9, .3, 'out', head=-28)
    me.pose(2.1, .3, 'cheer', 'out', head=-14)
    me.pose(2.35, .2, 'cower', 'out')
    me.hold(katana(98, '#eef0f4', '#8a5a1c', AMBER), 'r', [(7.4, 30)], tip=106, trail='#ffffff')
    me.wear(sheath(62, '#2a2a30', AMBER), None, 4, -6, -16)
    # swat: flung left
    me.pose(2.8, .3, 'stand', 'io')
    me.to(6.35, .12, 'out', x=400)
    me.pose(6.4, .12, 'stagger', 'out')
    me.to(6.55, .6, 'out', x=90)
    me.jump(6.55, 7.15, 80)
    me.to(6.55, .6, 'lin', spin=-540)
    me.pose(7.15, .15, 'down', 'out', spin=0)
    me.pose(7.9, .4, 'crouch', 'io')
    me.pose(8.3, .35, 'guard', 'back', brow=1)
    me.to(8.3, .1, 'out', x=90)
    me.to(8.3, .7, 'io', x=330)
    hit(F, 6.45, 440, 300, '#fff', 1.5, BUGC, .8, ang=180, spread=120, fl=.4)
    F.freeze(6.45, .1)
    F.add(dust(90, GY, 7.15, 8, '#6a6a60', .8, 70, 20, 14, 2), 20)
    me.set(0, face=1)
    # glow up
    F.add(ring(330, 300, 8.6, 160, AMBER, .6, 5), 80)
    F.add(ring(330, 300, 8.75, 260, '#fff', .5, 3), 80)
    F.post(flash(8.6, .3, AMBER, .35))
    # bullets: shot at 9.2, 9.9, 10.6, 11.3 ; deflected back
    BUL = []
    for k, ts in enumerate((9.2, 9.85, 10.5, 11.15)):
        BUL.append(ts)
        me.pose(ts + .38, .1, 'guard', 'out', ra=118, re=-60, la=70, le=40)
        me.pose(ts + .48, .12, 'lunge', 'out5', ra=60, re=0)
        me.pose(ts + .64, .25, 'guard', 'io')
        hit(F, ts + .52, 440, 292, '#fff', 1.0, AMBER, .35, ang=0, spread=90)
    def bullets(t):
        o = ''
        for ts in BUL:
            if ts <= t < ts + .5:
                u = (t - ts) / .5
                mx, my = mouth(ts)
                x, y = mx + (440 - mx) * u, my + (292 - my) * u
                o += '<rect x="%s" y="%s" width="16" height="16" fill="%s" transform="rotate(%s %s %s)"/>' % (f(x - 8), f(y - 8), BUGC, f(u * 360), f(x), f(y))
            elif ts + .52 <= t < ts + 1.0:
                u = (t - ts - .52) / .48
                x, y = 440 + (mouth(ts)[0] - 440) * u, 292 + (mouth(ts)[1] - 292) * u
                o += '<rect x="%s" y="%s" width="16" height="16" fill="%s" transform="rotate(%s %s %s)"/>' % (f(x - 8), f(y - 8), AMBER, f(u * 360), f(x), f(y))
        return o
    F.add(bullets, 70)
    # bug takes the hits and drops
    bt.to(9.2, .2, 'out', m=1)
    bt.to(9.2, .01, 'lin', x=700, y=170)
    for ts in BUL:
        bt.bump(ts + 1.0, .25, fl=1)
        hit(F, ts + 1.0, mouth(ts)[0], mouth(ts)[1], BUGC, .8, '#fff', .4, spread=360)
    bt.to(11.9, .3, 'in2', x=720, y=300, s=1.35)
    # dash and cut
    me.pose(11.9, .15, 'crouch', 'out', lean=30)
    me.cycle(12.1, 12.55, 'sprint', .06)
    me.to(12.1, .45, 'in2', x=640)
    me.ghost(12.1, 12.7, 3, .05, .3)
    me.pose(12.62, .1, 'lunge', 'out5', ra=30, re=0, lean=28)
    me.pose(12.78, .4, 'guard', 'io')
    F.ink(12.66, 12.72)
    F.slow(12.5, 12.85, .3)
    hit(F, 12.68, 720, 290, '#fff', 2.0, '#fff', 1.0, spread=360, fl=.8)
    F.add(radial_lines(720, 290, 12.7, 12.95, '#fff', .55, 30), 150, None)
    DEAD = 12.72
    glitch(F, 2.2, 2.5, 3, 1.2)
    glitch(F, 6.4, 6.7, 5, 1.0)
    glitch(F, 12.72, 13.1, 8, 1.4)
    shatter(F, T_BREAK + .1, T_FALL, 820, 200, 1.5, 7, 11, '#fff')
    cam.bump(T_BREAK, .5, tr=1.0)
    cam.bump(6.45, .5, tr=.9)
    cam.bump(12.72, .6, tr=1.0)

    # ---------------- bug drawing
    def bug(t):
        if t < T_BREAK or (t >= DEAD):
            return ''
        s = bt.val('s', t)
        x, y = bt.val('x', t), bt.val('y', t) + math.sin(t * 5) * 6
        m = bt.val('m', t)
        fl = bt.val('fl', t)
        if x > 1200:
            return ''
        eating = any(te[i] - .3 < t < te[i] + .05 for i in te)
        mo = 1 if eating or m > .5 else .25 + .25 * math.sin(t * 8)
        body = '#fff' if fl > .5 else BUGC
        dark = '#ffd0c8' if fl > .5 else '#9d2a20'
        fw = math.sin(t * 90)
        o = '<g transform="translate(%s %s) scale(%s)">' % (f(x), f(y), f2(s))
        o += '<ellipse cx="14" cy="-40" rx="52" ry="%s" fill="#f2efe6" opacity=".4" transform="rotate(%s 14 -40)"/>' % (f(10 + 8 * abs(fw)), f(-24 - 10 * fw))
        o += '<ellipse cx="34" cy="-36" rx="46" ry="%s" fill="#f2efe6" opacity=".3" transform="rotate(%s 34 -36)"/>' % (f(9 + 7 * abs(fw)), f(-12 + 8 * fw))
        for i in range(3):
            lx = -34 + i * 34
            a = math.sin(t * 9 + i * 1.7) * 10
            o += '<path d="M%s 30L%s 56L%s 82" stroke="%s" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' % (f(lx), f(lx + a), f(lx + a * 1.6 - 8), dark)
        o += '<ellipse rx="80" ry="50" fill="%s"/><path d="M6 -48V48" stroke="%s" stroke-width="5"/>' % (body, dark)
        o += '<circle cx="-34" cy="-14" r="9" fill="%s"/><circle cx="38" cy="14" r="11" fill="%s"/><circle cx="-8" cy="24" r="7" fill="%s"/>' % (dark, dark, dark)
        o += '<circle cx="-82" cy="4" r="32" fill="%s"/>' % dark
        o += '<circle cx="-94" cy="-8" r="13" fill="#fff"/><circle cx="-98" cy="-7" r="6" fill="#111"/><circle cx="-72" cy="-14" r="10" fill="#fff"/><circle cx="-76" cy="-13" r="5" fill="#111"/>'
        o += '<path d="M-100 -22l16 -9M-78 -26l10 -12" stroke="#111" stroke-width="4" stroke-linecap="round"/>'
        g = 8 + 18 * mo
        o += '<path d="M-106 14l-18 %s M-100 24l-14 %s" stroke="%s" stroke-width="7" fill="none" stroke-linecap="round"/>' % (f(g), f(g + 10), dark)
        o += '<path d="M-106 14l-18 %s" stroke="#f2efe6" stroke-width="2" fill="none"/>' % f(-g * .2)
        o += '</g>'
        return o
    F.add(bug, 56)

    # ---------------- the name
    rng = random.Random(5)
    spin = [rng.choice((-1, 1)) * rng.uniform(300, 720) for _ in range(n)]
    ret = {}
    k = 0
    for i in range(n):
        if ty.glyphs[i]['ch'] != ' ':
            ret[i] = DEAD + .05 + k * .075
            k += 1

    def per(t):
        def fn(i):
            g = ty.glyphs[i]
            if g['ch'] == ' ':
                return None
            ti = .35 + i * .1
            if t < ti:
                return None
            pop = EASE['back'](min(1, (t - ti) / .25))
            d = dict(sx=pop, sy=pop, o=1)
            if t < te[i] - .32:
                if T_BREAK < t < T_ALL:
                    d['x'] = math.sin(t * 70 + i) * 2.5
                return d
            if t < te[i]:
                u = (t - (te[i] - .32)) / .32
                mx, my = mouth(te[i])
                hx = ty.gx(i, 500)
                e = EASE['in2'](u)
                d.update(x=(mx - hx) * e, y=(my - HY) * e, r=spin[i] * u * .5, sx=1 - .85 * e, sy=1 - .85 * e)
                return d
            if t < ret[i]:
                return None
            u = min(1, (t - ret[i]) / .95)
            e = EASE['out'](u)
            sx0, sy0 = 720, 290
            hx = ty.gx(i, 500)
            d.update(x=(sx0 - hx) * (1 - e), y=(sy0 - HY) * (1 - e) - 150 * 4 * u * (1 - u), r=spin[i] * (1 - e), sx=1 + .4 * (1 - e), sy=1 + .4 * (1 - e))
            return d
        return fn

    def name(t):
        o = ty.draw(500, HY, PAPER, per(t))
        if t < T_ALL + .2:
            tl = len(NAME)
            nvis = sum(1 for i in range(n) if t >= .35 + i * .1)
            if nvis < n and int(t * 3) % 2 == 0 or (nvis >= n and int(t * 2.5) % 2 == 0 and t < 2.3):
                cx = ty.gx(min(nvis, n - 1), 500) + (0 if nvis < n else 34)
                o += '<rect x="%s" y="%s" width="10" height="80" fill="%s"/>' % (f(cx - 5), f(HY - 40), AMBER)
        if t > 13.6:
            k3 = min(1, (t - 13.6) / .5)
            o += '<rect x="%s" y="%s" width="%s" height="4" fill="%s"/>' % (f(500 - ty.width / 2), f(HY + 52), f(ty.width * EASE['out5'](k3)), AMBER)
            o += rl.draw(500, HY + 82, '#c9c4b4', per=lambda i: dict(o=1 if (t - 13.9) > i * .03 else 0))
        return o
    F.add(name, 40, None)
    for i, g in enumerate(ty.glyphs):
        if g['ch'] != ' ':
            F.add(burst(ty.gx(i, 500), HY + 24, ret[i] + .95, AMBER, 22, 7, .2, i), 92, None)
    # hero wins
    me.pose(13.2, .4, 'cheer', 'out')
    me.to(13.2, .3, 'out', eye=1, brow=0, mouth=1)
    F.post(lambda t: '<rect width="%d" height="%d" fill="#000" opacity="%s"/>' % (W, H, f2(min(1, (t - 16.4) / .5))) if t > 16.4 else '')
    F.add(fade(0, .5, '#000', 1, 0), 300, None)
    cam.set(0, cx=500, cy=210, z=1.0)
    return F
