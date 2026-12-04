"""BUG. A README, a build that fails, and what lives in the code. 33 s.

 0.6  the dev walks onto the page; a bug drops in and eats the title
 5.0  first whack
 6.0  Android, Django and SvelteKit crack open; three more bugs, the dev fights them off
13.0  the code block splits: NullPointerException
14.8  charge, flip over it, counter, the slam knocks every word off the page
20.6  swatted into the edge of the screen: cracks, glass, the screen breaks
22.4  inside the terminal: commit, test, BUILD SUCCESSFUL
27.4  the page heals word by word
"""
from engine import *
from moves import *

BG = '#0d1117'
FG = '#e6edf3'
MUTE = '#8b949e'
RED = '#f85149'
GRN = '#56d364'
ORG = '#ff8a3d'
HAM = {'wood': '#b98a58', 'head': '#c9d1d9', 'edge': '#30363d'}


class Bug:
    def __init__(self, wp, s=1.0, col=ORG, label=None):
        self.wp, self.s, self.col, self.label = wp, s, col, label
        self.die = None
        self.dir = 1
        self.phase = 0.0

    def pos(self, t):
        wp = self.wp
        if t <= wp[0][0]:
            return wp[0][1], wp[0][2]
        for i in range(1, len(wp)):
            if t <= wp[i][0]:
                a, b = wp[i - 1], wp[i]
                u = ease(b[3] if len(b) > 3 else 'lin', (t - a[0]) / max(1e-6, b[0] - a[0]))
                return lerp(a[1], b[1], u), lerp(a[2], b[2], u)
        return wp[-1][1], wp[-1][2]

    def draw(self, fr, t, key):
        wp = self.wp
        if t < wp[0][0] or (self.die is not None and t > self.die + .7):
            return
        s = self.s
        x, y = self.pos(t)
        if self.die is not None and t >= self.die:
            u = (t - self.die) / .7
            gx, gy = self.pos(self.die)
            fr.ellipse('fig', key + 'g', gx, 337, 22 * s * min(1, u * 6) ** .5, 3.2 * s, z=3, fill=GRN, opacity=.85 * (1 - u))
            for k in range(5):
                a = k * 1.3 + 7
                fr.circle('fig', '%sd%d' % (key, k), gx + math.cos(a) * 24 * s * min(1, u * 5), 334 - 8 * s * math.sin(u * 3), 2.2 * s, z=3, fill=GRN, opacity=1 - u)
            return
        x2, y2 = self.pos(t + .04)
        if abs(x2 - x) > .01:
            self.dir = 1 if x2 > x else -1
        self.phase += math.hypot(x2 - x, y2 - y) * .5 + .12
        d = self.dir
        air = abs(y2 - y) > 2.0
        lg = []
        for k in range(3):
            off = (k - 1) * 6 * s
            sw = math.sin(self.phase + k * 2.1) * 4 * s
            for sg in (-1, 1):
                lg.append('M%s %sL%s %s' % (fv(x + off), fv(y + 2 * s), fv(x + off + sg * 6 * s + sw * sg * .5), fv(y + 11 * s + (0 if air else -abs(sw) * .4))))
        fr.path('fig', key + 'l', ''.join(lg), z=3, fill='none', stroke=self.col, stroke_width=1.8 * s ** .7, stroke_linecap='round')
        fr.ellipse('fig', key + 'b', x, y, 11 * s, 7 * s, z=3.1, fill=self.col)
        fr.circle('fig', key + 'h', x + d * 11 * s, y - 1 * s, 5.2 * s, z=3.2, fill=self.col)
        fr.path('fig', key + 'a', 'M%s %sq%s %s %s %sM%s %sq%s %s %s %s' % (fv(x + d * 13 * s), fv(y - 4 * s), fv(d * 4 * s), fv(-8 * s), fv(d * 10 * s), fv(-9 * s + math.sin(self.phase) * 2),
                                                                           fv(x + d * 13 * s), fv(y - 3 * s), fv(d * 7 * s), fv(-4 * s), fv(d * 13 * s), fv(-4 * s + math.cos(self.phase) * 2)),
                z=3.2, fill='none', stroke=self.col, stroke_width=1.2 * s ** .6, stroke_linecap='round')
        fr.circle('fig', key + 'e', x + d * 13 * s, y - 2.5 * s, 1.5 * s, z=3.3, fill='#fff')
        fr.path('fig', key + 's', 'M%s %sh%sM%s %sh%s' % (fv(x - 3 * s), fv(y - 2 * s), fv(3 * s), fv(x - 8 * s), fv(y + 1.5 * s), fv(3 * s)), z=3.3, fill='none', stroke='#7a2d0e', stroke_width=1.4 * s ** .6, stroke_linecap='round')
        if air:
            wing = math.sin(t * 90) * 5 * s
            fr.ellipse('fig', key + 'w', x - d * 2 * s, y - 8 * s - abs(wing) * .5, 9 * s, 3 * s + abs(wing) * .5, z=3.4, fill='#ffffff', opacity=.5)
        if self.label:
            fr.text('fig', key + 't', x, y - 12 * s - 6, self.label, z=6, fill='#fff', font_size=13, font_family=MONO, font_weight=700, text_anchor='middle')


def make():
    f = Film('bug', 33.0, bg=BG, title='Nikit Hamal. Bug')
    f.defs = vignette('vg', '#000', .45)
    f.static('sky', '<rect x="-1000" y="-1000" width="3000" height="2000" fill="%s"/>' % BG)
    f.static('back', '<rect x="40" y="0" width="920" height="420" fill="#0d1117"/><rect x="40" y="0" width="1" height="420" fill="#21262d"/><rect x="959" y="0" width="1" height="420" fill="#21262d"/>', z=-2)
    f.static('back', '<rect x="70" y="84" width="600" height="1.5" fill="#30363d"/>', z=-1)
    f.static('back', '<rect x="62" y="204" width="470" height="80" rx="6" fill="#161b22" stroke="#30363d"/>', z=-1)
    f.static('ground', '<rect x="-1000" y="340" width="3000" height="300" fill="#010409"/><rect x="-1000" y="340" width="3000" height="2" fill="#30363d"/>')
    f.static('ground', ''.join('<rect x="%d" y="352" width="%d" height="3" fill="#161b22"/>' % (60 + 120 * k, 70 + 20 * (k % 3)) for k in range(8)), z=1)
    f.static('ui', '<rect width="1000" height="420" fill="url(#vg)"/>', z=-1)
    f.parallax = {}
    fx = f.fxm
    words = []

    def row(text, x, y, size, col, bold=False, mono=False):
        out = []
        cx = x
        for w in text.split(' '):
            o = Word(w, cx, y, size, col, bold, mono)
            out.append(o)
            f.words.append(o)
            words.append(o)
            cx += o.w + (size * .62 if mono else size * .42)
        return out

    T1 = row('Nikit Hamal', 70, 70, 30, FG, True)
    R1 = row('I build Android apps, Django backends and SvelteKit sites,', 70, 118, 17, FG)
    R2 = row('and I write about non-duality. Head of Operations at Consica Labs.', 70, 146, 17, FG)
    R3 = row('Shipping: Lami Nepal, NEBians, Consica Labs.', 70, 174, 17, MUTE)
    C1 = row('$ ./gradlew assembleRelease', 76, 228, 14, MUTE, False, True)
    C2 = row('BUILD FAILED', 76, 250, 14, RED, True, True)
    C3 = row('3 errors, 12 warnings', 76, 272, 14, MUTE, False, True)
    OK2 = row('BUILD SUCCESSFUL', 76, 250, 14, GRN, True, True)
    OK3 = row('0 errors, 0 warnings', 76, 272, 14, MUTE, False, True)
    for w in T1 + R1 + R2 + R3 + C1 + C2 + C3:
        w.erase(0, .01).restore(.15 + hrand(int(w.x + w.y), 3) * .6, .4)
    for w in OK2 + OK3:
        w.erase(0, .01)
    bugs = []

    def mk(wp, s=1.0, label=None, col=ORG):
        b = Bug(wp, s, col, label)
        bugs.append(b)
        return b

    DEV = f.actor('dev', FG, back='#8b949e', scale=1.15, scarf='#ffd33d', trail='#ffffff', item_col=HAM, z=2, shadow='#000', eye=BG)
    HOLD = P(STAND, lean=5, fu=44, fl=84, wa=36)
    DEV.add(0, K((0, at(HOLD, 90)), (.01, at(HOLD, 90)), f=1, item='hammer'))
    DEV.add(.6, run_to(90, 300, 1.8, kind='walk', item='hammer', base=HOLD))
    DEV.add(2.4, K((0, at(HOLD, 300)), (.8, at(HOLD, 300)), f=1, item='hammer'))

    def eat(bug, ws, t0, speed=170, row_dy=-11):
        t = t0
        x, y = bug.pos(t0)
        for w in ws:
            tx = w.x + w.w * .5
            ty = w.y + row_dy
            d = math.hypot(tx - x, ty - y)
            t += max(.12, d / speed)
            bug.wp.append((t, tx, ty))
            w.erase(t - .1, .22)
            x, y = tx, ty
        return t

    def splat(t, x, y, big=1.0):
        fx.burst_particles(t, x, y, int(12 * big), GRN, 190 * big ** .5, .7, 600, 3 * big ** .5, up=-.6)
        fx.impact(t, x, y, .9 * big, '#fff', '#ffd36b', 8, .22)
        fx.shake(t, 4 * big ** .7, .25)

    def whack(t, x, f_, mv, bug, dx=26, lead=.28):
        m = mv(x, f_, dx, item='hammer')
        DEV.add(t, m, blend=.06)
        th = t + m.hit
        hp = DEV.at(th, 'fh')
        tx, ty = hp[0] + f_ * 50, hp[1] + 4
        gx = tx + f_ * 55
        bug.wp.append((th - lead - .25, gx + f_ * 40, 332))
        bug.wp.append((th - lead, gx, 332))
        bug.wp.append((th, tx, ty, 'out'))
        bug.die = th
        splat(th, tx, ty)
        return th + m.dur

    # ---- act 1: the title is eaten
    A = mk([(2.4, 730, -30), (3.1, 730, 56, 'in')])
    t_ = eat(A, [T1[1], T1[0]], 3.2, 420, -10)
    DEV.add(3.2, K((0, at(HOLD, 300)), (.25, at(P(STAND, lean=-6, fu=120, fl=140, wa=0, bu=-20, bl=10), 300), 'out'), (.7, at(P(STAND, lean=-6, fu=120, fl=140, wa=0), 300)), f=-1, item='hammer'))
    fx.caption(3.35, 4.1, '!', 300, 130, 36, RED, 'middle', 800)
    DEV.add(4.0, K((0, at(HOLD, 300)), (.4, at(READY, 300), 'out'), f=-1, item='hammer'))
    t_ = whack(5.4, 300, -1, chop, A, 26)
    # ---- act 2: the words crack, three more
    def crack(w, t):
        w.hop(t, 6, .2).hop(t + .2, 8, .2).hop(t + .4, 12, .2)
        fx.burst_particles(t + .6, w.x + w.w / 2, w.y - 6, 10, FG, 110, .5, 400, 1.6)
    crack(R1[2], 6.0)
    crack(R1[3] if False else R1[4], 6.3)
    crack(R1[7], 6.6)
    B = mk([(6.6, R1[2].x + R1[2].w / 2, R1[2].y - 10)])
    C = mk([(6.9, R1[4].x + R1[4].w / 2, R1[4].y - 10)])
    D = mk([(7.2, R1[7].x + R1[7].w / 2, R1[7].y - 10)])
    tb = eat(B, [R1[1], R1[0]], 6.8, 150)
    tc = eat(C, [R1[5], R1[6]], 7.0, 150)
    td = eat(D, [R1[8], R2[0], R2[1]], 7.4, 150)
    # B drops and attacks
    DEV.add(6.3, K((0, at(READY, 274)), (.3, at(READY, 274)), f=-1, item='hammer'))
    whack(8.3, 274, -1, chop, B, 26)
    # C attacks from the right
    whack(9.6, 248, 1, sweep, C, 30)
    # D gets on his face
    D.wp.append((td + .4, 620, 200, 'in'))
    D.wp.append((10.3, 330, 332, 'in'))
    D.wp.append((10.6, 300, 238, 'out'))
    D.wp.append((11.3, 300, 238))

    def shake_off(tau):
        st = at(P(READY, lean=-8, fu=150, fl=160, bu=140, bl=150, wa=0), 278)
        st['head'] = 10 * math.sin(tau * 26)
        st['lean'] = -8 + 6 * math.sin(tau * 22)
        st['fu'] += 18 * math.sin(tau * 26)
        return st
    DEV.add(10.55, Fn(shake_off, .7, 1, 'hammer'))
    DEV.add(11.25, K((0, at(P(READY, lean=-6, fu=40, fl=70), 278)), (.25, at(READY, 278)), f=1, item='hammer'))
    D.die = 12.0
    D.wp.append((11.95, 300, 238))
    D.wp.append((12.0, 300, 238))
    splat(12.24, 316, 238, 1.1)
    DEV.add(11.9, rising(278, 1, 22, item='hammer'))
    D.die = 11.9 + .34
    D.wp[-1] = (11.9 + .34, 300, 238)
    D.wp[-2] = (11.9 + .3, 300, 238)
    # ---- act 3: the boss
    for w in C2:
        w.hop(12.8, 5, .2).hop(13.0, 7, .2).erase(13.4, .3)
    fx.cracks(12.4, 13.4, 300, 260, col='#ff8a3d', seed=2, n=8)
    BOSS = mk([(13.2, 300, 260), (14.3, 700, 332 - 9 * 4.2 + 4, 'out')], 4.2, 'NullPointerException', '#ff5a3d')
    fx.shock(14.3, 700, 343, 240, '#ff8a3d', .7, 5)
    fx.shake(13.3, 8, 1.0, 16)
    fx.shake(14.3, 14, .6)
    fx.dust(14.3, 700, 338, 10, 120, 2, '#6e7681')
    fx.burst_particles(13.3, 300, 260, 22, ORG, 280, 1.1, 500, 3)
    DEV.add(12.5, K((0, at(READY, 300)), (.8, at(P(READY, lean=-4, ft=20, fs=4), 420), 'io'), f=1, item='hammer'))
    DEV.add(13.3, K((0, at(P(READY, lean=-4, ft=20, fs=4), 420)), (.5, at(READY, 420)), f=1, item='hammer'))
    gy = 332 - 9 * 4.2 + 4
    # charge (dev flips over it)
    BOSS.wp += [(14.7, 770, gy), (15.8, 150, gy, 'lin')]
    DEV.add(14.83, leap(420, 560, 1, 150, .9, 360, 'hammer', up=READY, mid=TUCK, down=READY))
    fx.speed(14.8, 15.8, '#ffffff', 8, .25)
    fx.dust(15.5, 300, 338, 8, 90, 1.6, '#6e7681')
    fx.shake(15.3, 6, .5)
    DEV.add(15.8, K((0, at(LAND, 560)), (.4, at(READY, 560), 'out'), f=-1, item='hammer'))
    # boss turns, lunges back; dev whacks it on the head
    BOSS.wp += [(16.4, 150, gy), (17.2, 400, gy, 'in')]
    m = chop(560, -1, 30, item='hammer')
    DEV.add(16.55, m, blend=.05)
    thh = 16.55 + m.hit
    impact_x = 438
    fx.impact(thh, impact_x, 262, 2.0, '#fff', '#ffd36b', 12)
    fx.frames(thh, 2, '#ffffff')
    fx.sparks(thh, impact_x, 262, 22, 420, -60, 120, '#ffd35a', .6)
    fx.shake(thh, 12, .5)
    BOSS.wp += [(thh + .3, 340, gy, 'out'), (17.5, 340, gy)]
    # slam: the boss jumps, the words fall off the page
    BOSS.wp += [(18.2, 420, gy - 170, 'out'), (18.7, 520, gy, 'in')]
    DEV.add(17.9, hop_back(530, -1, 0, 0, .1, 'hammer')) if False else None
    DEV.add(17.7, K((0, at(READY, 530)), (.5, at(P(READY, lean=-18, ft=26, fs=14), 600), 'out'), (1.1, at(READY, 600), 'io'), f=-1, item='hammer'))
    tsl = 18.7
    fx.shock(tsl, 520, 343, 420, '#ff8a3d', .8, 6)
    fx.dust(tsl, 520, 338, 14, 220, 2, '#6e7681')
    fx.shake(tsl, 22, .9)
    fx.frames(tsl, 1, '#ffffff', .8)
    for k, w in enumerate(words):
        if w in OK2 + OK3:
            continue
        w.fly(tsl + .04 + .02 * (k % 7), (hrand(k, 4) - .5) * 260, -220 - 260 * hrand(k, 5), (hrand(k, 6) - .5) * 9, 1000, 338 - w.y + (hrand(k, 7) - .5) * 14)
    # boss turns on the dev; swat
    BOSS.wp += [(19.5, 470, gy), (20.1, 470, gy), (20.55, 470, gy)]
    DEV.add(19.9, K((0, at(READY, 600)), (.5, at(READY, 560), 'io'), f=-1, item='hammer'))
    swing = strike(470, 1, HIGH, SLAM_ := at(CHOPD, wa=-12), 40, wind=.5, hit_dur=.1, hold=.2, rec=.4, item=None, base=READY) if False else None
    DEV.add(20.5, hit_react(560, -1, 380, .9, True, 'hammer'), blend=0)
    BOSS.wp += [(20.62, 520, gy - 8)]
    fx.impact(20.55, 540, 262, 2.6, '#fff', '#ff8a3d', 12)
    fx.frames(20.55, 2, '#ffffff')
    fx.shake(20.55, 16, .5)
    fx.cracks(21.0, 22.2, 960, 250, col='#ffffff', seed=7, n=11)
    fx.shake(21.1, 8, 1.0, 20)
    BOSS.die = 22.2
    # ---- the terminal
    T_ON, T_OFF = 22.2, 27.9
    f.backdrop(T_ON, '#010409', T_OFF)
    fx.shatter(T_ON, 960, 250, '#0d1117', '#fff', 1.2, 12, 6)
    fx.flash(T_ON, .12, '#fff', .8)
    lines = [(22.8, 'user@portfolio:~$ git commit -m "fix: null check"', 90, FG, False), (24.3, '[main 4f2a9c1] fix: null check', 124, MUTE, False),
             (24.9, 'user@portfolio:~$ ./gradlew test', 176, FG, False), (26.4, 'BUILD SUCCESSFUL in 3s', 222, GRN, True)]
    CW = 10.2

    def terminal(fr, t, i):
        if not (T_ON <= t < T_OFF):
            return
        for li, (t0, s, y, col, bold) in enumerate(lines):
            n_ = len(s)
            rate = 34.0 if not bold else 40.0
            shown = min(n_, int((t - t0) * rate)) if t >= t0 else 0
            for ci in range(shown):
                ch = s[ci]
                if ch != ' ':
                    fr.text('ui', 'tc%d_%d' % (li, ci), 60 + ci * CW, y, ch, z=3, fill=col, font_size=17, font_family=MONO, font_weight=700 if bold else 400)
        blink = int(t * 2.2) % 2 == 0
        if blink:
            li = 0
            for k, (t0, s, y, col, bold) in enumerate(lines):
                if t >= t0:
                    li = k
            fr.rect('ui', 'cursor', 60 + min(len(lines[li][1]), int((t - lines[li][0]) * 34)) * CW + 2, lines[li][2] - 14, 9, 17, z=3, fill=GRN)
        if t > 26.6:
            u = ease('back', (t - 26.6) / .4)
            fr.path('ui', 'check', 'M%s %sl%s %sl%s %s' % (fv(500 - 28 * u), fv(300), fv(18 * u), fv(18 * u), fv(38 * u), fv(-40 * u)), z=3, fill='none', stroke=GRN, stroke_width=9, stroke_linecap='round', stroke_linejoin='round')
    f.hook(terminal)
    fx.ring(26.6, 500, 300, 160, GRN, .8, 4)
    fx.burst_particles(26.8, 500, 300, 26, GRN, 300, 1.0, 400, 3.5, up=-.8)
    # ---- the page heals
    DEV.add(27.0, K((0, at(READY, 480)), (.01, at(READY, 480)), f=1, item='hammer'))
    DEV.add(27.9, K((0, at(READY, 480)), (.5, at(P(HOLD, fu=156, fl=170, wa=0), 480), 'out'), (1.2, at(P(HOLD, fu=156, fl=170, wa=0), 480)), (1.8, at(HOLD, 480), 'io'), f=1, item='hammer'))
    fx.flash(T_OFF, .4, '#ffffff', .5)
    for k, w in enumerate(T1 + R1 + R2 + R3 + C1 + C3):
        w.restore(T_OFF + .05 + .035 * k, .3).hop(T_OFF + .05 + .035 * k, 9, .3)
    for k, w in enumerate(OK2 + OK3):
        w.restore(T_OFF + 1.4 + .1 * k, .4).hop(T_OFF + 1.4 + .1 * k, 9, .3)
    fx.burst_particles(T_OFF + 1.6, 120, 250, 26, GRN, 300, 1.0, 400, 3, up=-1)
    DEV.add(30.0, K((0, at(HOLD, 480)), (.5, at(HOLD, 480)), f=1, item='hammer'))
    DEV.add(30.5, run_to(480, 1250, 2.4, kind='walk', item='hammer', base=HOLD))

    def endcard(fr, t, i):
        if t >= 31.7:
            fr.rect('bars', 'end', 0, 0, 1000, 420, z=5, fill='#010409', opacity=min(1, (t - 31.7) / .5))
            fr.text('bars', 'endname', 500, 222, 'Nikit Hamal', z=10, fill=FG, font_size=50, font_family=SANS, font_weight=700, text_anchor='middle', letter_spacing=6,
                    opacity=min(1, (t - 31.9) / .5) * (1 - clamp((t - 32.5) / .5)))
        a = 1 - t / .6 if t < .6 else 0
        if a > 0:
            fr.rect('bars', 'fade', 0, 0, 1000, 420, z=9, fill='#010409', opacity=a)
    f.hook(endcard)

    def draw_bugs(fr, t, i):
        for k, b in enumerate(bugs):
            b.draw(fr, t, 'bug%d' % k)
    f.hook(draw_bugs)
    fx.bars(12.8, 14.6, 26)
    f.cam_keys = [(0, (500, 210, 1.0, 0)), (12.6, (500, 210, 1.0, 0)), (13.6, (560, 224, 1.12, 0)), (14.8, (520, 214, 1.08, 0)), (18.0, (500, 214, 1.12, 0)), (19.4, (520, 214, 1.0, 0)), (20.4, (700, 224, 1.2, 0)), (21.4, (700, 224, 1.2, 0)),
                  (22.4, (500, 210, 1.0, 0)), (31.0, (500, 210, 1.0, 0))]
    f.cam_smooth = .2
    return f
