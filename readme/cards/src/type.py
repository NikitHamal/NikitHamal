# Poppins as outlines, so the cards look the same on every machine: python3 type.py <folder with the ttf files>
import json,sys,os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
out={}
for w in('300','400','500'):
    f=TTFont(os.path.join(sys.argv[1],f'poppins-{w}-latin.ttf'));gs,cm,u=f.getGlyphSet(),f.getBestCmap(),f['head'].unitsPerEm;t={}
    for c in list(range(32,127))+[0x2019,0x201c,0x201d,0xb7]:
        if c not in cm:continue
        p=SVGPathPen(gs,ntos=lambda v:str(round(v)));gs[cm[c]].draw(p);t[chr(c)]=[round(gs[cm[c]].width*1000/u),p.getCommands()]
    assert u==1000;out[w]=t
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'type.json'),'w'),separators=(',',':'),ensure_ascii=False)
