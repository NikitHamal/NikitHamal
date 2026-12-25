// Small film engine: tracks, a jointed figure, cloth, and a compiler to one SMIL svg.
const FPS=60;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,f)=>a+(b-a)*f,R=Math.PI/180;
const E={lin:f=>f,in:f=>f*f*f,in2:f=>f*f,out:f=>1-(1-f)**3,out2:f=>1-(1-f)**2,io:f=>f<.5?4*f*f*f:1-(-2*f+2)**3/2,sine:f=>.5-.5*Math.cos(Math.PI*f),snap:f=>1-(1-f)**5,
 back:f=>{const c=1.9;return 1+(c+1)*(f-1)**3+c*(f-1)**2},el:f=>f<=0?0:f>=1?1:1+2**(-9*f)*Math.sin((f*7-.75)*2.094),hold:f=>f<1?0:1};
class Tr{ // keys are [t, value|array, ease]; with no ease the curve flows through (monotone cubic)
 constructor(k=[]){this.k=[];for(const q of k)this.add(...q)}
 add(t,v,e){this.k.push({t,v:Array.isArray(v)?v:[v],e});this.s=null;return this}
 prep(){const k=this.k;k.sort((a,b)=>a.t-b.t);const n=k.length,d=k[0].v.length;this.d=d;this.m=k.map(()=>new Array(d).fill(0));
  for(let j=0;j<d;j++)for(let i=1;i<n-1;i++){if(k[i].e||k[i+1].e)continue;const h0=k[i].t-k[i-1].t,h1=k[i+1].t-k[i].t;if(h0<=0||h1<=0)continue;
   const a=(k[i].v[j]-k[i-1].v[j])/h0,b=(k[i+1].v[j]-k[i].v[j])/h1;if(a*b<=0)continue;const w1=2*h1+h0,w2=h1+2*h0;this.m[i][j]=(w1+w2)/(w1/a+w2/b)}this.s=1}
 at(t){if(!this.s)this.prep();const k=this.k,n=k.length;if(t<=k[0].t)return k[0].v;if(t>=k[n-1].t)return k[n-1].v;
  let lo=0,hi=n-1;while(lo<hi){const m=(lo+hi+1)>>1;if(k[m].t<=t)lo=m;else hi=m-1}const a=k[lo],b=k[lo+1],h=b.t-a.t,f=h>0?(t-a.t)/h:1;
  if(b.e){const g=(E[b.e]||E.io)(f);return a.v.map((x,j)=>lerp(x,b.v[j],g))}
  const f2=f*f,f3=f2*f;return a.v.map((x,j)=>x*(2*f3-3*f2+1)+this.m[lo][j]*h*(f3-2*f2+f)+b.v[j]*(3*f2-2*f3)+this.m[lo+1][j]*h*(f3-f2))}
 v(t){return this.at(t)[0]}
 last(){this.k.sort((a,b)=>a.t-b.t);return this.k[this.k.length-1].v}}
const KEYS=['hx','hh','lean','bend','neck','aA','rA','aB','rB','fax','fay','fbx','fby'];
const BASE={hx:0,hh:50,lean:0,bend:0,neck:0,aA:13,rA:.93,aB:-14,rB:.93,fax:7,fay:0,fbx:-8,fby:0};
const vec=o=>KEYS.map(k=>o[k]!==undefined?o[k]:BASE[k]);
const G=296,HEAD=14,TOR=40,LEG=[27,27],ARM=[22,22];
function ik(ax,ay,bx,by,l1,l2,s){let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1e-6;const mx=(l1+l2)*.998;if(d>mx){bx=ax+dx/d*mx;by=ay+dy/d*mx;dx=bx-ax;dy=by-ay;d=mx}
 const mn=Math.abs(l1-l2)+2;const dd=Math.max(d,mn);const a=(l1*l1-l2*l2+dd*dd)/(2*dd),h=Math.sqrt(Math.max(0,l1*l1-a*a));const ux=dx/d,uy=dy/d;return[[ax+ux*a-uy*h*s,ay+uy*a+ux*h*s],[bx,by]]}
class Actor{
 constructor(poses){this.P=poses;this.pose=new Tr();this.X=new Tr();this.Y=new Tr([[0,0]]);this.F=new Tr();this.S=new Tr([[0,1]]);this.Q=new Tr([[0,1]]);this.rot=new Tr([[0,0]]);
  this.ball=new Tr();this.flat=new Tr([[0,0]]);this.look=new Tr([[0,[1,0]]]);this.eye=new Tr([[0,1]]);this.cyc=[];this.jmp=[];this.W=null;this.two=new Tr([[0,0]]);this.drag=.03;this.c=new Map()}
 p(t,name,o,e){const b={...(typeof name=='string'?this.P[name]:name),...(o||{})};if(!b)throw name;this.pose.add(t,vec(b),e);return this}
 hold(t){this.pose.add(t,this.pose.last());return this}
 x(t,v,e){this.X.add(t,v,e);return this}
 face(t,v,d=.12){const l=this.F.k.length?this.F.last()[0]:v;this.F.add(t-d/2,l);this.F.add(t+d/2,v,'io');return this}
 jump(t0,t1,y0,y1,h,tp=.5){this.jmp.push({t0,t1,y0,y1,h,tp});return this} // h = extra height above the straight line
 run(t0,t1,kind='run',bl=.12){this.cyc.push({t0,t1,kind,bl});return this}
 y(t){let v=this.Y.v(t);for(const j of this.jmp)if(t>=j.t0&&t<=j.t1){const f=(t-j.t0)/(j.t1-j.t0),g=f<j.tp?f/j.tp/2:.5+(f-j.tp)/(1-j.tp)/2;return lerp(j.y0,j.y1,f)+j.h*4*g*(1-g)}
  let b=null;for(const j of this.jmp)if(t>j.t1&&(!b||j.t1>b.t1))b=j;return b?Math.max(0,b.y1+(v)):v}
 phase(c,t){ // cycles from distance covered
  if(!c.tab){c.tab=[0];const n=Math.ceil((c.t1-c.t0+.4)*120);let p=this.X.v(c.t0-.2);for(let i=1;i<=n;i++){const q=this.X.v(c.t0-.2+i/120);c.tab.push(c.tab[i-1]+Math.abs(q-p));p=q}}
  const i=clamp((t-c.t0+.2)*120,0,c.tab.length-1);const a=c.tab[Math.floor(i)],b=c.tab[Math.min(c.tab.length-1,Math.floor(i)+1)];return lerp(a,b,i%1)/((c.kind=='run'?118:c.kind=='sneak'?60:74)*this.S.v(t))}
 cycle(c,t){const u=this.phase(c,t),run=c.kind=='run';const st=run?25:18,li=run?26:10,du=run?.42:.58;
  const ft=p=>{p-=Math.floor(p);if(p<du)return[lerp(st,-st,p/du)+(run?4:0),0];const f=(p-du)/(1-du);return[lerp(-st,st,E.sine(f))+(run?4:0),li*Math.sin(Math.PI*f)*(run?(1.15-.5*f):1)]};
  const a=ft(u),b=ft(u+.5),sw=Math.cos(2*Math.PI*(u+.02));
  return vec(run?{hx:2,hh:46+3.5*Math.sin(4*Math.PI*(u-.12)),lean:20,bend:4,neck:-8,aA:-sw*62+6,rA:.72,aB:sw*62+6,rB:.72,fax:a[0],fay:a[1],fbx:b[0],fby:b[1]}:
   {hx:0,hh:49.5+1.6*Math.sin(4*Math.PI*(u-.1)),lean:4,bend:1,neck:0,aA:-sw*30+2,rA:.93,aB:sw*30+2,rB:.93,fax:a[0],fay:a[1],fbx:b[0],fby:b[1]})}
 vecAt(t){if(!this.sp){const w=2*Math.PI*7.5,z=.56,h=1/240,ix=[4,5,7],N=Math.ceil(60*240);this.sp=ix.map(()=>new Float32Array(N));const st=ix.map(i=>[this.raw(0)[i],0]);const lead=2*z/w;for(let n=0;n<N;n++){const r=this.raw(n*h+lead);ix.forEach((i,k)=>{const s=st[k],e=r[i]-s[0];if(Math.abs(e)>250){s[0]=r[i];s[1]=0}else{s[1]+=(e*w*w-s[1]*2*z*w)*h;s[0]+=s[1]*h}this.sp[k][n]=s[0]})}}
  const v=this.raw(t).slice(),i=clamp(Math.round(t*240),0,this.sp[0].length-1);v[4]=this.sp[0][i];v[5]=this.sp[1][i];v[7]=this.sp[2][i];return v}
 raw(t){let v=this.pose.at(t);for(const c of this.cyc){const w=clamp(Math.min((t-c.t0)/c.bl,(c.t1-t)/c.bl));if(w>0){const g=E.sine(w),q=this.cycle(c,t);v=v.map((x,i)=>lerp(x,q[i],g))}}return v}
 state(t){return{v:this.vecAt(t),vd:this.vecAt(t-this.drag),X:this.X.v(t),Y:this.y(t),F:this.F.v(t),S:this.S.v(t),Q:this.Q.v(t),rot:this.rot.v(t),ball:this.ball.k.length?this.ball.at(t):[0,0,0],flat:this.flat.v(t),W:this.W?this.W.v(t):0,two:this.two.v(t)}}
 // joints in world space
 sk(t){const key=Math.round(t*960);let r=this.c.get(key);if(r)return r;const s=this.link?this.link(t):this.state(t);const v={},d={};KEYS.forEach((k,i)=>{v[k]=s.v[i];d[k]=s.vd[i]});
  const br=Math.sin(t*2.6+(this.seed||0));const hip=[v.hx,v.hh+br*.35];const dir=(a,l)=>[Math.sin(a*R)*l,Math.cos(a*R)*l];
  const m=dir(v.lean,TOR*.55),mid=[hip[0]+m[0],hip[1]+m[1]],n=dir(v.lean+v.bend,TOR*.45),sh=[mid[0]+n[0],mid[1]+n[1]];
  const nk=dir(d.lean*.6+v.lean*.4+v.bend+d.neck,22),head=[sh[0]+nk[0],sh[1]+nk[1]];const ss=[sh[0]-n[0]*.22,sh[1]-n[1]*.22-br*.3];
  const arm=(a,r)=>[ss[0]+Math.sin((a+v.lean*.5)*R)*44*r,ss[1]-Math.cos((a+v.lean*.5)*R)*44*r];
  let hA=arm(v.aA,v.rA),hB=arm(d.aB,d.rB);const wd=[Math.sin(s.W*R),Math.cos(s.W*R)];if(s.two>0){const q=[hA[0]-wd[0]*24,hA[1]-wd[1]*24];hB=[lerp(hB[0],q[0],s.two),lerp(hB[1],q[1],s.two)]}
  const A=ik(ss[0],ss[1],hA[0],hA[1],...ARM,-1),B=ik(ss[0],ss[1],hB[0],hB[1],...ARM,-1),C=ik(hip[0],hip[1],v.fax,v.fay,...LEG,1),D=ik(hip[0],hip[1],v.fbx,v.fby,...LEG,1);
  const pts={hip,mid,sh,ss,head,eA:A[0],hA:A[1],eB:B[0],hB:B[1],kA:C[0],fA:C[1],kB:D[0],fB:D[1]};
  const c=[0,HEAD-4],b=s.ball;const part={hip:0,mid:0,sh:0,ss:0,head:2,eA:1,hA:1,eB:1,hB:1,kA:0,fA:0,kB:0,fB:0};
  const Fe=clamp(s.F,-1,1)*.97,Fz=Math.sqrt(1-Fe*Fe),Z={eA:9,hA:10,eB:-9,hB:-10,kA:6,fA:6.5,kB:-6,fB:-6.5};const cr=Math.cos(s.rot*R),sr=Math.sin(s.rot*R),pv=[hip[0],b[0]>.99?c[1]:hip[1]+8];
  for(const k in pts){let[x,y]=pts[k];const w=b[part[k]];x=lerp(x,c[0],w);y=lerp(y,c[1],w);
   if(s.rot){const dx=x-pv[0],dy=y-pv[1];x=pv[0]+dx*cr+dy*sr;y=pv[1]-dx*sr+dy*cr}
   x=(x*Fe+(Z[k]||0)*(1-w)*Fz)*s.S/Math.sqrt(s.Q);y=y*s.S*s.Q;const up=[s.X+x,G-s.Y-y],fl=[s.X+x*1.05+(y+s.Y)*.62,G+9+(y+s.Y)*.64+x*.12];pts[k]=[lerp(up[0],fl[0],s.flat),lerp(up[1],fl[1],s.flat)]}
  pts.S=s.S;pts.F=s.F;pts.W=s.W;pts.flat=s.flat;pts.Q=s.Q;pts.rot=s.rot;this.c.set(key,pts);return pts}
 body(t,part=0){const p=this.sk(t);const f=a=>n1(a[0])+' '+n1(a[1]),mx=(a,b,g)=>[lerp(a[0],b[0],g),lerp(a[1],b[1],g)];
  const L=(a,j,b)=>`M${f(a)}L${f(mx(a,j,.62))}Q${f(j)} ${f(mx(j,b,.38))}L${f(b)}`;
  return part?L(p.ss,p.eB,p.hB)+L(p.hip,p.kB,p.fB):`M${f(p.hip)}Q${f(p.mid)} ${f(p.sh)}L${f(p.head)}`+L(p.ss,p.eA,p.hA)+L(p.hip,p.kA,p.fA)}
 headD(t){const p=this.sk(t);return`M${n1(p.head[0])} ${n1(p.head[1])}h.1`}
 eyes(t){const p=this.sk(t),l=this.look.at(t),S=p.S,F=p.F,m=(this.mad?this.mad.v(t):0)*2.6*S;let e=this.eye.v(t);for(const b of this.blink||[])if(t>b&&t<b+.16)e*=1-Math.sin((t-b)/.16*Math.PI);const x=p.head[0]+l[0]*5.4*F*S,y=p.head[1]-l[1]*4.5*S;const g=4.1*S*(1-.22*Math.abs(l[0]))+m*.3,h=3.1*S*e,w=1.7*S*(1-e);
  const q=k=>`M${n1(x+k*g-w+k*m*.5)} ${n1(y-h+m*.25)}L${n1(x+k*g+w-k*m*.3)} ${n1(y+h)}`;return q(-1)+q(1)}}
const n1=v=>{v=Math.round(v*10)/10;return Object.is(v,-0)?0:v};
// hanging cloth or smoke, simulated once over the whole film; returns a tapered outline
function strand({anchor,n=8,len=7,g=300,wind=()=>[0,0],damp=.985,w0=5,w1=1.5,T,scale=()=>1,grow=()=>1,t0=0,stiff=null}){
 const dt=1/120,N=Math.ceil((T-t0)*120);const p=[],q=[];const a0=anchor(t0);for(let i=0;i<=n;i++){p.push([a0[0],a0[1]+i*2]);q.push([a0[0],a0[1]+i*2])}const fr=[];
 for(let s=0;s<=N;s++){const t=t0+s*dt,a=anchor(t),sc=scale(t),gr=grow(t);if(Math.hypot(a[0]-p[0][0],a[1]-p[0][1])>90*sc)for(let i=0;i<=n;i++){p[i]=[a[0],a[1]];q[i]=[a[0],a[1]]}
  for(let i=1;i<=n;i++){const w=wind(t,p[i][0],i/n);const vx=(p[i][0]-q[i][0])*damp,vy=(p[i][1]-q[i][1])*damp;q[i]=p[i].slice();p[i][0]+=vx+w[0]*dt*dt;p[i][1]+=vy+(g*sc+w[1])*dt*dt}
  if(stiff){const d=stiff(t);for(let i=1;i<=n;i++){const f=d.k*(1-.75*i/n),L=len*sc*gr;p[i][0]+=(p[i-1][0]+d.x*L-p[i][0])*f;p[i][1]+=(p[i-1][1]+d.y*L-p[i][1])*f}}p[0]=a.slice();for(let k=0;k<14;k++)for(let i=1;i<=n;i++){const dx=p[i][0]-p[i-1][0],dy=p[i][1]-p[i-1][1],d=Math.hypot(dx,dy)||1e-4,l=len*sc*gr,o=(d-l)/d;if(i==1){p[i][0]-=dx*o;p[i][1]-=dy*o}else{p[i][0]-=dx*o/2;p[i][1]-=dy*o/2;p[i-1][0]+=dx*o/2;p[i-1][1]+=dy*o/2}}
  if(s%2==0)fr.push(p.map(z=>z.slice()))}
 return t=>{const F=fr[clamp(Math.round((t-t0)*60),0,fr.length-1)],sc=scale(t)*Math.min(1,grow(t)*1.5);const L=[],Rr=[];for(let i=0;i<=n;i++){const a=F[Math.max(0,i-1)],b=F[Math.min(n,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const d=Math.hypot(dx,dy)||1,w=lerp(w0,w1,i/n)*sc;L.push([F[i][0]-dy/d*w,F[i][1]+dx/d*w]);Rr.unshift([F[i][0]+dy/d*w,F[i][1]-dx/d*w])}
  const all=L.concat(Rr);const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let s=`M${n1(all[0][0])} ${n1(all[0][1])}`;for(let i=1;i<all.length-1;i++){const m=mid(all[i],all[i+1]);s+=`Q${n1(all[i][0])} ${n1(all[i][1])} ${n1(m[0])} ${n1(m[1])}`}return s+'Z'}}
// ---------------------------------------------------------------- compile
const NUM=/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g;
const num=s=>typeof s=='number'?[s]:Array.isArray(s)?s.map(Number):s[0]=='#'?[1,3,5].map(i=>parseInt(s.substr(i,2),16)):(s.match(NUM)||[]).map(Number);
function simplify(S,tol){const n=S.length,keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];while(st.length){const[a,b]=st.pop();if(b-a<2)continue;let m=0,mi=-1;const A=S[a],B=S[b];
  for(let i=a+1;i<b;i++){const f=(i-a)/(b-a),V=S[i];let e=0;for(let j=0;j<V.length;j++){const d=Math.abs(V[j]-(A[j]+(B[j]-A[j])*f));if(d>e)e=d}if(e>m){m=e;mi=i}}if(m>tol){keep[mi]=1;st.push([a,mi],[mi,b])}}return keep}
// absolute M/L/Q/h to relative, from the rounded points, so nothing drifts and the numbers are short
function rel(d){let x=0,y=0,sx=0,sy=0,o='';const f=v=>{v=Math.round(v*10)/10;return String(Object.is(v,-0)?0:v).replace(/^(-?)0\./,'$1.')};
 for(const m of d.matchAll(/([MLQHVhaAzZqlm])([^A-Za-z]*)/g)){const c=m[1],a=num(m[2]);if(!'MLQhZ'.includes(c))return null;if(c=='Z'){o+='z';x=sx;y=sy;continue}if(c=='h'){o+='h'+f(a[0]);x+=a[0];continue}
  let s='';for(let i=0;i<a.length;i+=2){for(const v of[a[i]-x,a[i+1]-y]){const q=f(v);s+=(s&&q[0]!='-'?' ':'')+q}}x=a[a.length-2];y=a[a.length-1];if(c=='M'){sx=x;sy=y}o+=c.toLowerCase()+s}return o}
class Film{constructor(T){this.T=T;this.L={};this.order=[]}
 k(t){return(+(t/this.T).toFixed(5)).toString().replace(/^0\./,'.')}
 anim(attr,fn,win,tol,fps=FPS){const[a,b]=win;const n=Math.max(1,Math.round((b-a)*fps));const raw=[],S=[];for(let i=0;i<=n;i++){const v=fn(Math.min(b-1e-4,a+(b-a)*i/n));raw.push(v);S.push(num(v))}
  const len=S[0].length;for(const z of S)if(z.length!==len)throw new Error(attr+' shape changes');const kp=simplify(S,tol);let ks=[],vs=[];for(let i=0;i<=n;i++)if(kp[i]){ks.push(a+(b-a)*i/n);vs.push(Array.isArray(raw[i])?raw[i].join(' '):attr=='d'?(rel(raw[i])||raw[i]):String(raw[i]))}
  if(vs.every(v=>v===vs[0]))return{st:vs[0]};const K=ks.map(t=>this.k(t));if(a>0){K.unshift('0');vs.unshift(vs[0])}if(b<this.T-1e-6){K.push('1');vs.push(vs[vs.length-1])}else K[K.length-1]='1';
  const K2=[],V2=[];K.forEach((k,i)=>{if(i&&i<K.length-1&&k===K2[K2.length-1])return;K2.push(k);V2.push(vs[i])});return{K:K2.join(';'),V:V2.map(v=>String(v).replace(/(^|[ ,A-Za-z-])0\./g,'$1.')).join(';')}}
 add(layer,tag,o){(this.L[layer]=this.L[layer]||[]).push(this.el(tag,o));return this}
 el(tag,{win=[0,this.T],st={},an={},tf=[],tol=.35,inner='',raw='',fps}){win=[Math.max(0,win[0]),Math.min(this.T,win[1])];let at='',ch='';const full=win[0]<=0&&win[1]>=this.T;
  for(const k in an){const tl=k=='opacity'?.02:k=='fill'||k=='stroke'?5:tol;const r=this.anim(k,an[k],win,tl,fps);if(r.st!==undefined)st={...st,[k]:r.st};else{const f=String(an[k](win[0]));st={...st,[k]:f};ch+=`<animate attributeName="${k}" dur="${this.T}s" repeatCount="indefinite" keyTimes="${r.K}" values="${r.V}"/>`}}
  if(!full){st={visibility:win[0]>0?'hidden':'visible',...st};const a=[],v=[];if(win[0]>0){a.push('0');v.push('hidden')}a.push(win[0]>0?this.k(win[0]):'0');v.push('visible');if(win[1]<this.T){a.push(this.k(win[1]));v.push('hidden')}ch+=`<animate attributeName="visibility" calcMode="discrete" dur="${this.T}s" repeatCount="indefinite" keyTimes="${a.join(';')}" values="${v.join(';')}"/>`}
  for(const k in st)at+=` ${k}="${st[k]}"`;const kids=ch+raw+inner;let s=kids?`<${tag}${at}>${kids}</${tag}>`:`<${tag}${at}/>`;
  // transforms, innermost last
  for(const[type,fn,tl]of tf.slice().reverse()){const r=this.anim('transform',fn,win,tl||.08,fps);s=r.st!==undefined?`<g transform="${type}(${r.st})">${s}</g>`:`<g transform="${type}(${fn(win[0]).join?fn(win[0]).join(' '):fn(win[0])})"><animateTransform attributeName="transform" type="${type}" dur="${this.T}s" repeatCount="indefinite" keyTimes="${r.K}" values="${r.V}"/>${s}</g>`}
  return s}}
const mixc=(a,b,f)=>{const A=num(a),B=num(b);return'#'+A.map((x,i)=>Math.round(lerp(x,B[i],clamp(f))).toString(16).padStart(2,'0')).join('')};
class Col{constructor(k){this.t=new Tr(k.map(([t,c,e])=>[t,num(c),e||'lin']))}at(t){return'#'+this.t.at(t).map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,'0')).join('')}}
module.exports={rel,Tr,Actor,strand,Film,Col,E,clamp,lerp,R,G,n1,mixc,num};
