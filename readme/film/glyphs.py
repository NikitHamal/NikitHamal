import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
def load(p):
    f=TTFont(p);return f,f.getGlyphSet(),f.getBestCmap(),f['head'].unitsPerEm
def r(v):return ('%.1f'%v).rstrip('0').rstrip('.').replace('-0','0') if abs(v)<.05 else ('%.1f'%v).rstrip('0').rstrip('.')
def outline(font,ch,size,ox,oy):
    f,gs,cm,u=font;g=gs[cm[ord(ch)]];pen=DecomposingRecordingPen(gs);g.draw(pen);s=size/u;cs=[];cur=None
    P=lambda p:(ox+p[0]*s,oy-p[1]*s)
    for op,a in pen.value:
        if op=='moveTo':cur={'d':'','b':[1e9,1e9,-1e9,-1e9]};cs.append(cur)
        pts=[P(p) for p in a if p]
        for x,y in pts:
            b=cur['b'];b[0]=min(b[0],x);b[1]=min(b[1],y);b[2]=max(b[2],x);b[3]=max(b[3],y)
        if op=='qCurveTo':
            for i in range(len(pts)-1):
                c=pts[i];e=pts[i+1] if i==len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2)
                cur['d']+='Q%s %s %s %s'%(r(c[0]),r(c[1]),r(e[0]),r(e[1]))
        elif op=='closePath':cur['d']+='Z'
        else:cur['d']+={'moveTo':'M','lineTo':'L','curveTo':'C'}[op]+' '.join(r(v) for p in pts for v in p)
    return cs,g.width*s
def line(font,txt,size,x,y,track=0):
    out=[]
    for ch in txt:
        cs,w=outline(font,ch,size,x,y);out.append({'ch':ch,'x':x,'w':w,'cs':cs});x+=w+track
    return out,x
S=load('Poppins-600.ttf');M=load('/home/user/w/ogf/Poppins-500.ttf')
size=150
_,w=line(S,"Hi, I'm Nikit",size,0,0,-2);size*=868/w
t,w=line(S,"Hi, I'm Nikit",size,46,300,-2)
def flat(font,txt,size,x,y,c=False):
    l,e=line(font,txt,size,0,y)
    if c:x=x-e/2
    l,e=line(font,txt,size,x,y);return {'d':''.join(k['d'] for g in l for k in g['cs']),'x0':x,'x1':e}
sub=flat(M,"I build apps, and I write about non-duality.",23,50,356)
end=flat(M,"Not two.",30,480,364,True)
json.dump({'size':size,'title':t,'sub':sub,'end':end},open('glyphs.json','w'))
print(size,w)
for g in t:print(g['ch'],round(g['x']),[[round(v) for v in c['b']] for c in g['cs']])
