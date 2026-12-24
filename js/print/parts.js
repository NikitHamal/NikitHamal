// Shared parts: soft lofts, set type with depth, toothed wheels and small people.
(({InkPress:P})=>{
  const K=P.K,{clamp,mix,step,curve,tube,lathe,grid,join,bend,ball,slab,box,rod,move,rx,ry,rz,size,place,aim,TAU,PI}=K,{sin,cos,abs,sign,pow,round}=Math;
  // Rounded-square section, lofted through [height, halfWidth, halfDepth, depthShift, squareness].
  const loft=(secs,seg=72)=>grid(seg,secs.length-1,(u,v)=>{const [y,a,b,z,e]=secs[round(v*(secs.length-1))],q=u*TAU,c=cos(q),s=sin(q);return[a*sign(c)*pow(abs(c),2/e),y,z-b*sign(s)*pow(abs(s),2/e)];},{loopU:true});
  const quad=(w,h,nu=1,nv=1,f=null)=>grid(nu,nv,(u,v)=>{const x=(u-.5)*w,y=(.5-v)*h;return f?f(x,y,u,v):[x,y,0];});
  // Lettering with depth: thin sheets of the same type, one behind another.
  function word(S,mask,w,h,depth,front,side,...ops) {
    const n=Math.max(4,round(depth/w*S.k*S.w*.5)),q=quad(w,h),hole=(u,v)=>mask(u,v)<.5;const f={...front,hole},s={...side,hole,edge:0};
    for(let i=0;i<n;i++)S.add(q,s,move(0,0,-depth/2+depth*i/n),...ops);S.add(q,f,move(0,0,depth/2),...ops);
  }
  // A clock wheel in the xy plane: rim, teeth, arms and hub.
  function gear(R,teeth,depth,{arms=5,rim=.16,hub=.2,tooth=.085}={}) {
    const o=[];for(let i=0;i<teeth;i++)for(const[a,r]of[[0,1-tooth],[.22,1-tooth],[.34,1],[.62,1],[.74,1-tooth]])o.push([R*r*cos((i+a)/teeth*TAU),R*r*sin((i+a)/teeth*TAU)]);
    const face=z=>grid(teeth*5,1,(u,v)=>{const p=o[round(u*teeth*5)%(teeth*5)],q=u*TAU,r=R*(1-tooth-rim);return v?[p[0],p[1],z]:[r*cos(q),r*sin(q),z];});
    const wall=grid(teeth*5,1,(u,v)=>{const p=o[round(u*teeth*5)%(teeth*5)];return[p[0],p[1],(v-.5)*depth];}),inner=grid(48,1,(u,v)=>{const q=u*TAU,r=R*(1-tooth-rim);return[r*cos(q),r*sin(q),(v-.5)*depth];},{loopU:true});
    const spokes=[...Array(arms)].map((_,i)=>bend(slab([[R*hub*.8,-R*.045],[R*(1-tooth-rim*.7),-R*.03],[R*(1-tooth-rim*.7),R*.03],[R*hub*.8,R*.045]],depth*.8),rz(i/arms*TAU)));
    const boss=bend(lathe([[0,depth*1.3],[R*hub*.45,depth*1.3],[R*hub*.5,depth*.6],[R*hub,depth*.55],[R*hub,-depth/2]],28),rx(PI/2));
    return join(face(depth/2),face(-depth/2),wall,inner,spokes,boss);
  }
  // A person about 1.7 tall. Angles in radians; a pose is a handful of numbers.
  function person({lean=0,hip=0,knee=0,armL=.3,armR=.3,bendL=.3,bendR=.3,wide=.12,skirt=false,hat=0}={}) {
    const sit=hip>.8,h=sit?.46:.86,parts=[],leg=s=>{const a=hip,k=knee,p=[s*.1,h,0],q=[s*(.1+wide*.5),h-.42*cos(a),.42*sin(a)],r=[q[0]+s*wide*.2,q[1]-.42*cos(a-k),q[2]+.42*sin(a-k)];return[tube([[...p,.095],[...q,.075],[...r,.05]],null,8),bend(ball(1,10),place(size(.055,.05,.11),move(r[0],r[1]-.01,r[2]+.05)))];};
    const top=y=>[0,h+y*cos(lean),y*sin(lean)],arm=(s,a,b)=>{const p=top(.5);p[0]+=s*.17;const d=[s*.12+s*.08*abs(sin(a)),-cos(a),sin(a)],q=K.add(p,K.mul(d,.27)),e=[-s*.12,-cos(a+b),sin(a+b)],r=K.add(q,K.mul(e,.26));return tube([[...p,.06],[...q,.048],[...r,.038]],null,8);};
    parts.push(leg(-1),leg(1),tube([[...top(-.06),.14],[...top(.1),.15],[...top(.32),.165],[...top(.48),.15],[...top(.57),.07]],null,14),arm(-1,armL,bendL),arm(1,armR,bendR),bend(ball(1,14),place(size(.105,.13,.115),move(...top(.74)))));
    if(skirt)parts.push(bend(lathe([[.13,h+.05],[.2,h-.2],[.27,h-.6]],16),move(0,0,0)));
    if(hat)parts.push(bend(lathe([[0,.13],[.08,.12],[.12,.04],[.12,0],[.17,-.01]],16),move(...top(.78))));
    return join(parts);
  }
  // The quiet sky of small marks every plate shares.
  function sky(g,t,{type},list){list.forEach(([x,y,c,red],i)=>type(c,x,y+3*sin(t*.6+i),{ink:red||'blue',size:17,alpha:.25+.5*(.5+.5*sin(t*1.3+i*1.9))}));}
  P.parts={loft,quad,word,gear,person,sky};
})(globalThis);
