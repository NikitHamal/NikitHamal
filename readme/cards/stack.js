// The stack tiles, with the two from the film on top of them: they run in, slap hands and run on.
const{THEMES,STACK,tile,type,pills,save}=require('./cards.js');
const{Actor,Tr,Film,strand,clamp,n1}=require('../film/engine.js');
const SUN='#ffb02e',ST=6; // stroke of the bodies, as in the film
const POSES={stand:{},crouch:{hh:33,lean:30,bend:8,neck:-18,aA:-30,rA:.8,aB:-52,rB:.8,fax:10,fbx:-13},air:{hh:50,lean:14,neck:-10,aA:118,rA:.85,aB:-70,rB:.9,fax:24,fay:16,fbx:-24,fby:12},
  skid:{hx:-5,hh:41,lean:-16,bend:-4,neck:10,aA:58,rA:.9,aB:-40,rB:.9,fax:24,fbx:-8},wind:{hh:34,lean:10,bend:6,neck:-8,aA:-34,rA:.8,aB:-30,rB:.8,fax:10,fbx:-11},
  five:{hh:51,lean:8,bend:2,neck:-6,aA:126,rA:1,aB:-52,rB:.8,fax:-4,fay:18,fbx:-15,fby:5},land:{hh:35,lean:16,bend:8,neck:-12,aA:36,rA:.8,aB:-38,rB:.85,fax:13,fbx:-13},glad:{hh:50.5,lean:-6,bend:-4,neck:-4,aA:58,rA:.62,aB:-50,rB:.62,fax:10,fbx:-10}};
function pair(W,s,seams){ // everything in the film's own units, s is how small they are drawn
  const V=310,X1=W/s+90,M=W/s/2-36,H=new Actor(POSES),S=new Actor(POSES);S.seed=2;
  const leap=(A,t,x)=>{const d=.5;A.p(t-.12,'crouch',{hh:40}).p(t+.1,'air').p(t+.34,'air',{fay:12,fby:18}).p(t+d,'land').p(t+d+.14,'stand');A.jump(t,t+d,0,0,24);return x+d*V*1.12;};
  const go=(A,t,x,to,seam)=>{A.x(t,x,'lin');let a=t;if(seam&&seam-60>x&&seam<to){const tj=t+(seam-68-x)/V;A.x(tj,seam-68,'lin');A.run(a,tj-.02);const xe=leap(A,tj,seam-68);A.x(tj+.5,xe,'lin');a=tj+.52;x=xe;t=tj+.5;}const e=t+(to-x)/V;A.x(e,to,'lin');A.run(a,e);return e;};
  H.F.add(0,1);S.F.add(0,1);H.p(0,'stand');S.p(0,'stand');
  // in
  const h1=go(H,.1,-80,M+30,seams&&seams[0]);H.p(h1-.02,'stand').p(h1+.12,'skid').p(h1+.34,'skid',{hh:44,lean:-10}).p(h1+.55,'stand');H.x(h1+.36,M+72,'out2');H.face(h1+.62,-1,.2);
  const s1=go(S,.85,-80,M-34,seams&&seams[0]);S.p(s1-.02,'stand').p(s1+.1,'skid').p(s1+.3,'stand');S.x(s1+.28,M-4,'out2');
  // the hands meet
  const m=Math.max(s1+.3,h1+.75)+.12;for(const A of[H,S]){A.p(m,'stand').p(m+.24,'wind').p(m+.44,'five').p(m+.62,'five').p(m+.84,'land').p(m+1.05,'stand').p(m+1.2,'glad').p(m+1.5,'glad').p(m+1.7,'stand');A.jump(m+.28,m+.8,0,0,22);}
  H.x(m+.24,M+76).x(m+.5,M+76,'sine').x(m+.84,M+76,'sine');S.x(m+.24,M-8).x(m+.5,M-8,'sine').x(m+.84,M-8,'sine');
  // and on, side by side
  H.face(m+1.55,1,.2);const h2=go(H,m+1.75,M+76,X1,seams&&seams[1]);const s2=go(S,m+1.9,M-8,X1,seams&&seams[1]);
  return{H,S,T:Math.ceil((s2+.5)*10)/10,meet:m+.54};
}
const strips=new Map();
function figures(W,s,seams,ground,dark,still){
  const key=[W,s].join();if(!strips.has(key))strips.set(key,pair(W,s,seams));const{H,S,T,meet}=strips.get(key),ink=dark?'#f0f3f6':'#1f2328',paper=dark?'#0d1117':'#ffffff',cob=dark?'#5a6bff':'#3f51f0';
  const wind=t=>{const v=(H.X.v(Math.min(T,t+.03))-H.X.v(Math.max(0,t-.03)))/.06;return-v*1.9;};
  const cloth=[0,1].map(i=>strand({T,t0:0,n:6,len:i?7.6:9.8,g:300,damp:.975,w0:4.6,w1:i?2.6:3.6,anchor:t=>{const p=H.sk(t);return[p.sh[0]-4*p.F,p.sh[1]-4];},wind:(t,x,f)=>[wind(t)*(1+.4*Math.sin(t*9+f*2+i))-H.F.v(t)*50,Math.sin(t*11+f*5+i*1.7)*240-60]}));
  const knot=t=>{const a=H.sk(t).sh,F=H.sk(t).F||1;return`M${n1(a[0]-5*F)} ${n1(a[1]-5)}L${n1(a[0]+5*F)} ${n1(a[1]-3)}`;};
  for(const A of[H,S]){A.look.add(.1,[1,0]).add(meet-1.1,[1,0]).add(meet-.4,[1,.5]).add(meet+.3,[1,.5]).add(meet+.7,[1,0]);A.blink=[1.1,meet+.75,T-1.6];}
  let g='';const line='fill="none" stroke-linecap="round" stroke-linejoin="round"';
  if(still){const t=meet;const fig=(A,c)=>`<path d="${A.body(t,1)}" stroke="${c}" stroke-width="8"/><path d="${A.body(t)}" stroke="${c}" stroke-width="8"/><path d="${A.headD(t)}" stroke="${c}" stroke-width="28"/>`;
    g=`<g ${line}>${fig(S,cob)}<path d="${S.eyes(t)}" stroke="#fff" stroke-width="3.8"/></g>`+cloth.map(c=>`<path d="${c(t)}" fill="${SUN}"/>`).join('')+`<g ${line}>${fig(H,ink)}<path d="${knot(t)}" stroke="${SUN}" stroke-width="9"/><path d="${H.eyes(t)}" stroke="${paper}" stroke-width="3.8"/></g>`;}
  else{const F=new Film(T),path=(d,st,tol,fps)=>F.el('path',{an:{d},st,tol,fps}),body=(A,c)=>`<g ${line} stroke="${c}">`+path(t=>A.body(t,1),{'stroke-width':8},.5)+path(t=>A.body(t),{'stroke-width':8},.45)+path(t=>A.headD(t),{'stroke-width':28},.3)+'</g>',eyes=(A,c)=>`<g ${line} stroke="${c}">`+path(t=>A.eyes(t),{'stroke-width':3.8},.35)+'</g>';
    // a small ring of light where the hands meet
    const spark=[...Array(8)].map((_,i)=>{const a=i/8*Math.PI*2+.2,q=t=>clamp((t-meet)/.34),p=H.sk(meet).hA;return F.el('path',{win:[meet,meet+.36],st:{stroke:SUN,'stroke-linecap':'round',fill:'none'},an:{d:t=>{const f=1-(1-q(t))**3,r0=10+22*f*f,r1=12+30*f;return`M${n1(p[0]+Math.cos(a)*r0)} ${n1(p[1]+Math.sin(a)*r0)}L${n1(p[0]+Math.cos(a)*r1)} ${n1(p[1]+Math.sin(a)*r1)}`;},'stroke-width':t=>n1(4.5*(1-q(t))+.3)},tol:.3});}).join('');
    g=body(S,cob)+eyes(S,'#fff')+cloth.map(c=>path(c,{fill:SUN},.9,24)).join('')+body(H,ink)+`<g ${line} stroke="${SUN}">`+path(knot,{'stroke-width':9},.4)+'</g>'+eyes(H,paper)+spark;}
  return`<g transform="translate(0 ${n1(ground-(296+4)*s)}) scale(${s})">${g}</g>`;
}
const wide=still=>[848,186,(T,dark)=>figures(848,.38,[284/.38,568/.38],62,dark,still)+STACK.map(([h,l],i)=>{const w=280,x=i*284;return`<path d="${tile(x,62,w,124,[i?6:20,i<2?6:20,i<2?6:20,i?6:20])}" fill="${T.s1}"/>`+type(h,x+18,88,{w:500,size:15,fill:T.ink,track:-.015})+pills(l,x+15,102,w-24,T,{h:29,size:12,pad:9,gap:5,ic:13}).svg;}).join('')];
const PILL={h:25,size:11,pad:7.5,gap:4,ic:11.5},row=T=>{let y=58;return STACK.map(([h,l],i)=>{const p=pills(l,11,y+27,342,T,PILL),H=p.end-y+11,o=`<path d="${tile(0,y,360,H,[i?5:16,i?5:16,i<2?5:16,i<2?5:16])}" fill="${T.s1}"/>`+type(h,13,y+19,{w:500,size:13,fill:T.ink,track:-.015})+p.svg;y+=H+3;return o;}).join('');};
const SLIM=(()=>{let y=58;for(const[,l]of STACK)y+=pills(l,11,27,342,THEMES.light,PILL).end+11+3;return Math.ceil(y-3);})();
const slim=still=>[360,SLIM,(T,dark)=>figures(360,.36,null,58,dark,still)+row(T)];
for(const still of[false,true]){const e=still?'-still':'';save('stack'+e,wide(still)[0],wide(still)[1],'Stack',wide(still)[2]);save('stack-s'+e,slim(still)[0],slim(still)[1],'Stack',slim(still)[2]);}
