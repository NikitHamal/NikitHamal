"""Story 1: Ship. Code becomes an app, the app lands in strangers' hands."""
from stick import *

ID = 'ship'
NAME = 'Ship'
TAGS = ['Android', 'Code']
D = 20.0
THEMES = {'light': pal('light', '#e0622b', '#e0622b'), 'dark': pal('dark', '#ff8a4c', '#ff8a4c')}


def hero(th):
    ink, mute, soft, acc = th['ink'], th['mute'], th['soft'], th['acc']
    # ---- scene 1: the desk
    me = Fig(D, ink, th, scarf=True, at=(380, 307))
    me.sit(0.01, y=307, x=380, lean=4, la=38, lf=62, ra=34, rf=66, head=6)
    t = 0.6
    while t < 5.0:
        me.pose(t, 'soft', la=38, lf=58, ra=34, rf=72, head=8)
        me.pose(t + 0.17, 'soft', la=34, lf=72, ra=38, rf=58, head=4)
        t += 0.34
    desk = ('<rect x="420" y="292" width="320" height="10" rx="3" fill="%s"/><rect x="440" y="302" width="10" height="30" fill="%s"/><rect x="710" y="302" width="10" height="30" fill="%s"/>'
            % (ink, ink, ink))
    chair = '<rect x="345" y="309" width="52" height="8" rx="3" fill="%s"/><path d="M349 309V262M371 317V332M349 317V332" stroke="%s" stroke-width="5" stroke-linecap="round"/>' % (mute, mute)
    monitor = ('<rect x="520" y="184" width="170" height="100" rx="8" fill="%s" stroke="%s" stroke-width="5"/><path d="M605 284V292M575 292H635" stroke="%s" stroke-width="5" stroke-linecap="round"/>' % (soft, ink, ink))
    code = lines_of_code(D, th, 540, 200, 0.9, [(0, 60, 1), (14, 90, 0), (14, 64, 0), (28, 70, 1), (14, 100, 0), (0, 40, 1)], step=0.55)
    mug = ('<rect x="700" y="272" width="16" height="20" rx="3" fill="%s"/><path d="M716 277q8 0 8 7t-8 5" stroke="%s" stroke-width="3" fill="none"/>'
           '<path d="M704 266q-4 -6 0 -11t0 -9" stroke="%s" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".6"><animate attributeName="d" dur="2s" repeatCount="indefinite" values="M704 266q-4 -6 0 -11t0 -9;M708 266q4 -6 0 -11t0 -9;M704 266q-4 -6 0 -11t0 -9"/></path>' % (acc, acc, mute))
    s1 = camera(D, ground(th) + chair + desk + monitor + code + mug + me.render(),
                pan=[(0, (540, 262)), (5.2, (520, 258))], zoom=[(0, 1.4), (5.2, 1.65)])

    # ---- scene 2: the phone assembles
    px, py = 500, 214
    phone = ('<rect x="-62" y="-118" width="124" height="236" rx="22" fill="%s" stroke="%s" stroke-width="6"/>' % (soft, ink))
    ui = []
    ui.append(grow(D, '<rect x="-48" y="-102" width="96" height="20" rx="10" fill="%s"/>' % ink, 5.9, 6.3, -48, -92))
    ui.append(pop(D, '<circle cx="-30" cy="-54" r="12" fill="%s"/>' % acc, 6.4, -30, -54))
    for i in range(3):
        a = 6.7 + i * 0.35
        ui.append(obj(D, '<rect x="-48" y="0" width="96" height="34" rx="10" fill="%s" stroke="%s" stroke-width="2.5"/><rect x="-38" y="10" width="40" height="6" rx="3" fill="%s"/><rect x="-38" y="21" width="62" height="5" rx="2.5" fill="%s" opacity=".5"/>' % (th['bg'], ink, ink, ink),
                      pos=[(0, (0, -34 + i * 42 + 40)), (a, (0, -34 + i * 42 + 40)), (a + 0.4, (0, -34 + i * 42), 'out')], op=[(0, 0), (a, 0), (a + 0.2, 1)], ease='out'))
    ui.append(pop(D, '<rect x="-24" y="-24" width="48" height="48" rx="16" fill="%s"/><path d="M-9 0H9M0 -9V9" stroke="%s" stroke-width="5" stroke-linecap="round"/>' % (acc, th['bg']), 8.0, 0, 0, 0.5))
    fab = obj(D, ''.join(ui[-1:]), x=26, y=80)
    ui = ui[:-1]
    rings = ring(D, 26, 80, 8.4, acc, 70, 0.9)
    s2 = camera(D, ground(th, y=GROUND) +
                obj(D, '<g>' + phone + ''.join(ui) + fab + rings + '</g>',
                    pos=[(5.2, (px, py + 14)), (5.8, (px, py), 'out'), (7.0, (px, py - 5)), (8.2, (px, py + 2)), (9.4, (px, py - 3))]),
                pan=[(5.2, (500, 214)), (9.4, (500, 214))], zoom=[(5.2, 1.0), (9.4, 1.12)])

    # ---- scene 3 and 4: the phones arrive, the name appears
    gx = 150
    nik = Fig(D, ink, th, scarf=True, k=1.3, sw=6, at=(gx, GROUND - 65))
    nik.stand(0.01, x=gx, y=GROUND - 65)
    others = []
    xs = [430, 560, 690, 820]
    throws = [10.1, 10.75, 11.4, 12.05]
    flight = 0.95
    for i, tx in enumerate(xs):
        o = Fig(D, mute, th, sw=4.5, k=1.05, face=-1, at=(tx, GROUND - 52.5))
        o.stand(0.01, x=tx, y=GROUND - 52.5)
        tc = throws[i] + flight
        o.stand(tc - 0.5, 'io', x=tx, y=GROUND - 52.5)
        o.stand(tc - 0.12, 'out', la=150, ra=160, lf=0, rf=0, lean=-4)
        o.stand(tc + 0.7, 'io', la=30, ra=24)
        hop = 14.6 + i * 0.25
        o.stand(hop - 0.02, 'io')
        for r in range(4):
            a = hop + r * 1.0
            o.jump(a, a + 0.75, tx, tx, GROUND - 52.5, h=50)
            o.stand(a + 0.9, 'io', la=150, ra=150, lf=0, rf=0)
        others.append(o)
    # Nikit throws, then waves
    for tt in throws:
        nik.stand(tt - 0.4, 'io', ra=-70, rf=40, lean=-3, la=-10)
        nik.stand(tt, 'out', ra=105, rf=10, lean=6, la=10)
    nik.stand(13.0, 'io', ra=20, lean=0)
    w = 14.0
    while w < 19.8:
        nik.stand(w, 'soft', ra=160, rf=0 if (int(w * 2) % 2) else 50)
        w += 0.35
    flights = []
    for i, tx in enumerate(xs):
        t0 = throws[i]
        a = arc(t0, t0 + flight, (gx + 34, 175), (tx - 4, 190), 80)
        bob = []
        tl = t0 + flight
        for j in range(8):
            bob.append((tl + 0.45 * (j + 1), (tx - 4, 186 + (-6 if j % 2 else 4)), 'soft'))
        phone_icon = '<rect x="-8" y="-14" width="16" height="28" rx="4" fill="%s" stroke="%s" stroke-width="2.5"/><rect x="-4" y="-9" width="8" height="12" rx="2" fill="%s"/>' % (acc, ink, th['bg'])
        flights.append(obj(D, phone_icon, pos=[(0, (gx + 34, 175)), (t0 - 0.01, (gx + 34, 175))] + a + bob,
                           op=[(0, 0), (t0 - 0.01, 0), (t0, 1)], rot=[(t0, 0), (t0 + flight, 360, 'lin')]))
    wm = title_card(D, th, 15.4, y=150, hgt=62, sw=7)
    line = grow(D, '<rect x="190" y="166" width="620" height="4" rx="2" fill="%s"/>' % acc, 16.4, 17.2, ox=190, oy=166)
    s3 = camera(D, ground(th) + nik.render() + ''.join(o.render() for o in others) + ''.join(flights) + wm + line,
                pan=[(9.4, (480, 220)), (19.6, (500, 214))], zoom=[(9.4, 1.0), (19.6, 1.0)])
    scenes = [scene(D, th, 0, 5.2, s1), scene(D, th, 5.2, 9.4, s2), scene(D, th, 9.4, D - 0.4, s3)]
    return frame(D, th, scenes, '', 'Nikit Hamal, Ship', 'A stick figure codes an app, the app takes shape, and phones land in strangers\' hands before the name appears.')

