"""ZEN. A walk, a bow, a proper lotus sit, a storm of thoughts, and the watcher. 36 s.

 1.0  walks to the cushion beside a moonlit pond      12.0  twelve thoughts swarm his head
 5.0  bows, squats, settles into lotus (front view)   18.6  one breath. the rings push them out and they pop
 8.2  breathing, aura, ripples                        19.5  the watcher rises out of the body
                                                      26.0  it dissolves into the stars; dawn
                                                      30.0  he stands and walks into the light
"""
from engine import *
from moves import *

PRAY = P(lean=4, fu=30, fl=152, bu=26, bl=150, ft=6, fs=2, bt=-6, bs=-2)
SQUAT = P(lean=22, ft=84, fs=-76, bt=64, bs=-66, fu=60, fl=40, bu=40, bl=30)
LOTUS = P(lean=0, ft=-80, fs=100, bt=80, bs=-100, fu=40, fl=20, bu=-40, bl=-20)
LOTUS_UP = P(LOTUS, fu=70, fl=40, bu=-70, bl=-40)
ARMS_OUT = P(LOTUS, fu=118, fl=130, bu=-118, bl=-130)
ARMS_UP = P(LOTUS, fu=160, fl=172, bu=-160, bl=-172, lean=-3)
BOW = P(PRAY, lean=30, head=10)


def icon(fr, key, kind, x, y, op):
    dk = '#2d3b34'
    fr.circle('fx', key + 'c', x, y, 19, z=5, fill='#eef3ec', stroke='#9db2a6', stroke_width=1.5, opacity=op * .95)
    kw = dict(z=5.1, fill='none', stroke=dk, stroke_width=1.8, stroke_linecap='round', stroke_linejoin='round', opacity=op)
    if kind == 0:
        fr.path('fx', key + 'i', 'M%s %sh18v12h-18ZM%s %sL%s %sL%s %s' % (fv(x - 9), fv(y - 6), fv(x - 9), fv(y - 6), fv(x), fv(y + 1), fv(x + 9), fv(y - 6)), **kw)
    elif kind == 1:
        fr.path('fx', key + 'i', 'M%s %sa8 8 0 1 0 .01 0ZM%s %sV%s H%s' % (fv(x - 8), fv(y), fv(x), fv(y - 5), fv(y), fv(x + 4)), **kw)
    elif kind == 2:
        fr.path('fx', key + 'i', 'M%s %sa8 8 0 1 0 .01 0ZM%s %sh6M%s %sh6' % (fv(x - 8), fv(y), fv(x - 3), fv(y - 3), fv(x - 3), fv(y + 3)), **dict(kw, stroke='#a8801e'))
    elif kind == 3:
        fr.path('fx', key + 'i', 'M%s %sl-5-4M%s %sl-6 0M%s %sl-5 4M%s %sl5-4M%s %sl6 0M%s %sl5 4' % ((fv(x - 5), fv(y - 2)) * 1 + (fv(x - 5), fv(y)) + (fv(x - 5), fv(y + 3)) + (fv(x + 5), fv(y - 2)) + (fv(x + 5), fv(y)) + (fv(x + 5), fv(y + 3))), **kw)
        fr.ellipse('fx', key + 'b', x, y + 1, 5.5, 8, z=5.2, fill=dk, opacity=op)
    elif kind == 4:
        fr.path('fx', key + 'i', 'M%s %sh20v11h-9l-5 5v-5h-6ZM%s %sh.1M%s %sh.1M%s %sh.1' % (fv(x - 10), fv(y - 8), fv(x - 5), fv(y - 2), fv(x), fv(y - 2), fv(x + 5), fv(y - 2)), **kw)
    elif kind == 5:
        fr.path('fx', key + 'i', 'M%s %sh10v18h-10ZM%s %sh4' % (fv(x - 5), fv(y - 9), fv(x - 2), fv(y + 6)), **kw)
    else:
        fr.path('fx', key + 'i', 'M%s %sC%s %s %s %s %s %sC%s %s %s %s %s %sC%s %s %s %s %s %sZ' % (fv(x), fv(y + 8), fv(x - 14), fv(y - 2), fv(x - 8), fv(y - 11), fv(x), fv(y - 4), fv(x + 8), fv(y - 11), fv(x + 14), fv(y - 2), fv(x), fv(y + 8), fv(x), fv(y + 8), fv(x), fv(y + 8), fv(x), fv(y + 8)), **dict(kw, stroke='#c0554a'))


def make():
    f = Film('zen', 36.0, bg='#060f0d', title='Nikit Hamal. Zen')
    f.defs = (gradient('sky', [(0, '#040a09'), (.6, '#0c1b17'), (1, '#1c3329')]) + vignette('vg', '#000', .65)
              + '<radialGradient id="mn"><stop offset="0" stop-color="#f6f1d0" stop-opacity=".55"/><stop offset="1" stop-color="#f6f1d0" stop-opacity="0"/></radialGradient>'
              + '<radialGradient id="dawn"><stop offset="0" stop-color="#ffd48a" stop-opacity=".95"/><stop offset=".6" stop-color="#f08a4b" stop-opacity=".5"/><stop offset="1" stop-color="#f08a4b" stop-opacity="0"/></radialGradient>'
              + '<radialGradient id="aura"><stop offset="0" stop-color="#d8fff0" stop-opacity=".0"/><stop offset=".7" stop-color="#d8fff0" stop-opacity=".25"/><stop offset="1" stop-color="#d8fff0" stop-opacity="0"/></radialGradient>')
    f.static('sky', '<rect x="-2000" y="-1500" width="4000" height="2100" fill="url(#sky)"/>')
    f.static('sky', twinkle(110, '#ffffff', -420, 120, -900, 900, 7), z=1)
    f.static('ui', '<circle cx="840" cy="78" r="150" fill="url(#mn)"/><circle cx="840" cy="78" r="36" fill="#f9f5da"/>', z=-5)
    trees = ''
    for k in range(40):
        x = -1500 + k * 90 + 40 * hrand(k, 2)
        r = 40 + 36 * hrand(k, 3)
        trees += '<ellipse cx="%d" cy="%d" rx="%d" ry="%d" fill="#0a1613"/><rect x="%d" y="%d" width="6" height="80" fill="#0a1613"/>' % (x, 280 - 10 * hrand(k, 4), r, r * .8, x - 3, 280)
    f.static('far', trees)
    f.static('far', '<rect x="-2000" y="320" width="6000" height="200" fill="#0a1613"/>', z=1)
    # pond with moon reflection
    f.static('mid', '<ellipse cx="560" cy="334" rx="900" ry="12" fill="#0f2620"/><ellipse cx="190" cy="334" rx="30" ry="3" fill="#f9f5da" opacity=".5"><animate attributeName="rx" values="30;22;34;26;30" dur="4s" repeatCount="indefinite"/></ellipse>', z=0)
    lanterns = ''
    for k, x in enumerate((-300, 90, 880, 1260)):
        lanterns += ('<g><circle cx="%d" cy="296" r="60" fill="url(#mn)" opacity=".7"/><rect x="%d" y="312" width="14" height="28" fill="#1c2c26"/>'
                     '<rect x="%d" y="296" width="26" height="18" rx="3" fill="#e9c97a"><animate attributeName="opacity" values="1;.7;1;.85;1" dur="%ss" repeatCount="indefinite"/></rect>'
                     '<path d="M%d 296 L%d 284 L%d 296Z" fill="#1c2c26"/></g>' % (x + 7, x, x - 6, fv(2 + hrand(k, 1)), x - 8, x + 7, x + 22))
    f.static('mid', lanterns, z=1)
    f.static('ground', '<rect x="-2000" y="340" width="6000" height="400" fill="#17241f"/><rect x="-2000" y="340" width="6000" height="4" fill="#2b4238"/>')
    f.static('ground', '<ellipse cx="500" cy="342" rx="64" ry="8" fill="#6b3a30"/><ellipse cx="500" cy="338" rx="58" ry="6" fill="#8c4c3e"/>', z=1)
    f.static('ground', ''.join('<path d="M%d 344 L%d 420" stroke="#101a16" stroke-width="2"/>' % (x, x - 80) for x in range(-2000, 3000, 110)), z=2)
    f.static('front', drift(34, '#e8ffa8', 150, 330, dur=(7, 14), seed=5, kind='dot', size=(2, 5), x0=-1500, x1=2500, rise=1, op=.9), z=1)
    f.static('ui', '<rect width="1000" height="420" fill="url(#vg)"/>', z=-1)
    f.parallax.update({'sky': 0.0, 'far': 0.3, 'mid': 0.7, 'near': 0.9})

    fx = f.fxm
    FL = 330
    Z = f.actor('zen', '#efe9d6', back='#aea899', scale=1.25, scarf='#ff7a4a', trail='#ffffff', eye='#0c1b17', z=2, shadow='#000', floor=lambda x: FLOOR - 10 * ease('io', (f.t - 7.0) / .6) * (1 - ease('io', (f.t - 29.0) / .6)))
    W_ = f.actor('watcher', '#c8f5e6', back='#c8f5e6', scale=1.25, trail='#c8f5e6', eye='#0c1b17', z=3, shadow=None, floor=lambda x: FL, breath=1.5)
    W_.view = 'front'
    Z.view = 'side'
    W_.add(0, K((0, at(LOTUS, 500, op=0.0)), (.01, at(LOTUS, 500, op=0.0)), f=1, view='front', vis=0))

    # ----- walk in, bow, squat, lotus
    Z.add(0, K((0, at(STAND, 120)), (.01, at(STAND, 120)), f=1, view='side'))
    Z.add(1.0, run_to(120, 480, 4.0, f=1, kind='walk'))
    Z.add(5.0, K((0, at(STAND, 480)), (.4, at(PRAY, 480), 'out'), (1.0, at(BOW, 480), 'io'), (1.6, at(PRAY, 480), 'io'), f=1, view='side'))
    Z.add(6.6, K((0, at(PRAY, 480)), (.4, at(P(PRAY, lean=18, ft=40, fs=-30, bt=20, bs=-30), 490), 'io'), (.8, at(SQUAT, 500), 'io'), f=1, view='side'), blend=.1)
    Z.add(7.4, K((0, at(SQUAT, 500, shut=False)), (.5, at(P(LOTUS, lean=6, head=0, fu=50, fl=30, bu=-50, bl=-30), 500), 'out'), (.9, at(LOTUS, 500, shut=True), 'io'), f=1, view='front'), blend=.12)

    def tremble(t0, t1):
        def fn(tau):
            a = clamp(tau / (t1 - t0))
            st = at(LOTUS, 500)
            st['head'] = 2.4 * a * math.sin(tau * 15)
            st['lean'] = 1.6 * a * math.sin(tau * 11 + 1)
            st['shut'] = True
            return st
        return Fn(fn, t1 - t0, 1)
    Z.add(8.3, K((0, at(LOTUS, 500, shut=True)), (3.5, at(LOTUS, 500, shut=True)), f=1, view='front'))
    Z.add(12.0, tremble(12.0, 18.6))
    Z.add(18.6, K((0, at(P(LOTUS, lean=-4), 500, shut=True)), (.7, at(LOTUS, 500, shut=True), 'io'), (1.5, at(LOTUS, 500, shut=True)), f=1, view='front'))
    Z.add(20.1, K((0, at(LOTUS, 500, shut=True)), (6.0, at(LOTUS, 500, shut=True)), f=1, view='front'))
    # opens his eyes, rises, walks into the light
    Z.add(27.2, K((0, at(LOTUS, 500, shut=False)), (.9, at(LOTUS, 500, shut=False)), f=1, view='front'))
    Z.add(28.1, K((0, at(LOTUS, 500)), (.6, at(P(LOTUS, lean=10, fu=60, fl=60, bu=-60, bl=-60), 500), 'io'), (1.1, at(SQUAT, 500), 'io'), f=1, view='front'))
    Z.add(29.2, K((0, at(SQUAT, 500)), (.7, at(PRAY, 500), 'io'), (1.1, at(PRAY, 500)), f=1, view='side'), blend=.12)
    Z.add(30.4, K((0, at(PRAY, 500)), (.35, at(BOW, 500), 'io'), (.9, at(STAND, 500), 'io'), f=1, view='side'))
    Z.add(31.3, run_to(500, 1250, 4.4, f=1, kind='walk'))

    # ----- breathing aura + ripples
    def aura(fr, t, i):
        if 8.2 <= t < 27.0:
            hip = Z.at(t, 'hip')
            cx, cy = hip[0], hip[1] - 36
            e = min(1, (t - 8.2) / 1.2, (27.0 - t) / 1.0)
            ph = (t - 8.2) / 4.0
            for k in range(3):
                u = (ph + k / 3.0) % 1.0
                fr.circle('back', 'aura%d' % k, cx, cy, 40 + 120 * u, z=1, fill='none', stroke='#d8fff0', stroke_width=2.2 * (1 - u) + .3, opacity=.35 * (1 - u) * e)
            fr.circle('back', 'auraglow', cx, cy, 90 + 10 * math.sin(t * 1.57), z=0, fill='url(#aura)', opacity=e)
    f.hook(aura)
    for k in range(5):
        fx.shock(8.4 + k * 4.0, 500, 343, 130 + 20 * k, '#bfe9d8', 2.6, 2.4)
    fx.dust(5.0 + 1.2, 500, FLOOR, 3, 20, .6, '#35584a', life=.8)
    fx.burst_particles(8.0, 500, 330, 10, '#e8ffa8', 40, 1.6, -60, 2, up=-2)

    # ----- the swarm of thoughts
    N = 12
    P0 = [(12.0 + .5 * k, (k * 137) % 360, 1 + .5 * hrand(k, 5), k % 7) for k in range(N)]
    pop_t = 18.62

    def bubbles(fr, t, i):
        if t < 12.0 or t > pop_t + .3:
            return
        hd = Z.at(t, 'head')
        for k, (t0, th0, sp, kind) in enumerate(P0):
            if t < t0:
                continue
            u = clamp((t - t0) / 1.8)
            e = ease('out', u)
            R = lerp(620, 78 + 30 * (k % 3), e)
            th = math.radians(th0) + (t - t0) * (1.4 + sp * 1.4) * (1 + .5 * clamp((t - 15) / 3.5))
            sc = lerp(1.6, 1.0, e)
            x = hd[0] + math.cos(th) * R * 1.35
            y = hd[1] + math.sin(th) * R * .62 - 6
            if t >= pop_t:
                u2 = (t - pop_t) / .3
                x = hd[0] + (x - hd[0]) * (1 + u2 * 1.2)
                y = hd[1] + (y - hd[1]) * (1 + u2 * 1.2)
                op = 1 - u2
            else:
                op = min(1, (t - t0) / .2)
            icon(fr, 'bb%d' % k, kind, x, y, op)
    f.hook(bubbles)
    for k, (t0, th0, sp, kind) in enumerate(P0):
        fx.shake(t0 + 1.7, 1.4, .2)
    fx.ring(18.6, 500, 290, 80, '#d8fff0', .9, 5)
    fx.ring(18.7, 500, 290, 80, '#ffffff', 1.1, 3)
    fx.ring(18.85, 500, 290, 80, '#d8fff0', 1.3, 2)
    fx.flash(18.6, .5, '#ffffff', .3)
    fx.burst_particles(pop_t, 500, 270, 30, '#eef3ec', 420, 1.0, 120, 3.5, up=-.3)
    fx.shake(pop_t, 6, .5)
    fx.caption(13.0, 15.4, 'monkey mind', 500, 70, 20, '#c8f5e6', 'middle', 600, SANS, 4)
    fx.caption(19.0, 22.0, 'who is sitting?', 500, 70, 22, '#c8f5e6', 'middle', 600, SANS, 4)

    # ----- the watcher
    wx = 500

    def rise(dur):
        def fn(tau):
            u = clamp(tau / dur)
            st = at(LOTUS, wx)
            st['air'] = 130 * ease('io', u)
            st['op'] = .6 * min(1, tau / .8)
            st['shut'] = True
            st['ghost'] = 1
            return st
        return Fn(fn, dur, 1)
    W_.add(19.5, K((0, at(LOTUS, wx, op=0, shut=True)), (.01, at(LOTUS, wx, op=0, shut=True)), f=1, view='front'))
    W_.add(19.6, rise(2.6), blend=0)
    W_.view = 'front'
    W_.add(22.2, K((0, at(P(LOTUS, air=130), wx, op=.6, shut=True)), (1.5, at(P(LOTUS_UP, air=130), wx, op=.65, shut=False), 'io'), (2.4, at(P(ARMS_OUT, air=130), wx, op=.7), 'io'),
                   (3.6, at(P(ARMS_OUT, air=130), wx, op=.7), 'lin'), f=1, view='front'))
    W_.add(25.8, K((0, at(P(ARMS_OUT, air=130), wx, op=.7)), (.5, at(P(ARMS_UP, air=150), wx, op=.8), 'out'), (1.3, at(P(ARMS_UP, air=190), wx, op=0.0), 'in'), f=1, view='front'))
    fx.ring(24.6, wx, 215, 40, '#c8f5e6', 1.4, 3)
    fx.ring(24.9, wx, 215, 40, '#ffffff', 1.4, 2)
    fx.flash(25.8, .6, '#d8fff0', .35)
    fx.burst_particles(25.9, wx, 190, 46, '#d8fff0', 220, 2.2, -260, 3, up=-1.4)
    fx.shock(25.9, 500, 343, 260, '#d8fff0', 1.4, 3)

    def tether(fr, t, i):
        if 20.4 <= t < 25.9:
            a = Z.at(t, 'head')
            b = W_.at(t, 'hip')
            e = min(1, (t - 20.4) / .8, (25.9 - t) / .5)
            wob = 8 * math.sin(t * 3)
            fr.path('back', 'tether', 'M%s %sC%s %s %s %s %s %s' % (fv(a[0]), fv(a[1] - 14), fv(a[0] + wob), fv((a[1] + b[1]) / 2), fv(b[0] - wob), fv((a[1] + b[1]) / 2 + 10), fv(b[0]), fv(b[1] + 18)),
                    z=1, fill='none', stroke='#c8f5e6', stroke_width=1.4, stroke_dasharray='2 5', opacity=.6 * e)
    f.hook(tether)

    # ----- dawn
    def dawn(fr, t, i):
        a = clamp((t - 25.5) / 4.5)
        if a > 0:
            fr.ellipse('sky', 'dawn', 130, 150, 760, 220, z=3, fill='url(#dawn)', opacity=a)
            fr.rect('flash', 'dawnwash', 0, 0, 1000, 420, z=1, fill='#f6a85a', opacity=.18 * a)
        if 27.5 <= t < 34.5:
            for k in range(5):
                x = ((t - 27.5) * (110 + 20 * k) + k * 160 - 200) % 1300 - 150
                y = 70 + 22 * k + 14 * math.sin(t * 1.3 + k)
                fl = 5 * math.sin(t * 9 + k * 2)
                fr.path('ui', 'bird%d' % k, 'M%s %sQ%s %s %s %sQ%s %s %s %s' % (fv(x - 11), fv(y - fl), fv(x - 5), fv(y - 7 + fl), fv(x), fv(y), fv(x + 5), fv(y - 7 + fl), fv(x + 11), fv(y - fl)),
                        z=3, fill='none', stroke='#14201b', stroke_width=1.8, stroke_linecap='round', opacity=min(1, (t - 27.5) / 1))
    f.hook(dawn)

    def endcard(fr, t, i):
        if t >= 34.3:
            fr.rect('bars', 'end', 0, 0, 1000, 420, z=5, fill='#060f0d', opacity=min(1, (t - 34.3) / .5))
        a = 1 - t / 1.0 if t < 1.0 else 0
        if a > 0:
            fr.rect('bars', 'fade', 0, 0, 1000, 420, z=9, fill='#060f0d', opacity=a)
        if t >= 34.4:
            fr.text('bars', 'endname', 500, 222, 'Nikit Hamal', z=10, fill='#efe9d6', font_size=50, font_family=SANS, font_weight=700, text_anchor='middle', letter_spacing=6,
                    opacity=min(1, (t - 34.4) / .6) * (1 - clamp((t - 35.5) / .5)))
    f.hook(endcard)
    fx.bars(1.0, 5.0, 30)
    fx.bars(12.0, 19.0, 30)
    fx.bars(26.0, 31.0, 30)

    f.cam_keys = [(0, (500, 245, 1.0, 0)), (5.0, (500, 245, 1.0, 0)), (7.5, (500, 268, 1.45, 0)), (12.0, (500, 270, 1.7, 0)), (18.5, (500, 262, 1.75, 0)), (18.6, (500, 262, 1.5, 0)),
                  (20.5, (500, 230, 1.3, 0)), (25.0, (500, 215, 1.18, 0)), (25.9, (500, 205, 1.1, 0)), (28.0, (500, 255, 1.4, 0)), (31.0, (500, 250, 1.05, 0)), (35, (500, 245, 1.0, 0))]
    f.cam_smooth = .2

    def follow(t, tgt):
        if t < 5.0:
            return (min(500, Z.at(t, 'hip')[0] * .8 + 100), tgt[1], tgt[2], tgt[3])
        if t > 31.5:
            return (Z.at(t, 'hip')[0] * .7 + 150, tgt[1], tgt[2], tgt[3])
        return None
    f.cam_follow = follow
    return f
