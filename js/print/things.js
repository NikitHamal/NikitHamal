// The things: one solid object for each essay, built here from curves and lit by the press.
// y is up, the ground is y = 0, and an object is about three units tall and stands in the middle of its box.
(({InkPress:P})=>{
  const {clamp,mix,step,rnd,noise,fbm,curve,tube,lathe,grid,join,bend,ball,slab,box,rod,move,rx,ry,rz,size,place,at,TAU,PI}=P.K,{sin,cos,abs,floor,hypot,pow,max,min,sqrt,sign,round}=Math;
  const {person,gear}=P.parts;
  const m=(ink,tone,o={})=>({ink,tone,spec:.2,tight:12,rim:.12,...o});
  const cyl=(r,h,seg=36,b=.03)=>lathe([[0,h],[r-b,h],[r,h-b],[r,b],[r-b,0],[0,0]],seg),cone=(r0,r1,h,seg=36)=>lathe([[0,h],[r1,h],[r0,0],[0,0]],seg);
  const ring=(R,r,seg=10,n=64)=>tube([...Array(n)].map((_,i)=>[R*cos(i/n*TAU),R*sin(i/n*TAU),0]),r,seg,{closed:true});
  const BLUE=0,RED=1,GREEN=2,AMBER=3,PINK=4;
  // a petal or a leaf along +x, 1 long, folded on its middle
  const petal=(w,fold=.3,lift=.2,pt=2)=>grid(8,14,(u,v)=>{const q=(u-.5)*2,h=w*pow(sin(PI*pow(clamp(v*.97+.015),.72)),1/pt)*.5;return[v,q*h,fold*abs(q)*h*1.6+lift*(v-v*v*1.15)];});
  const leafy=m(GREEN,.78,{tex:(t,u,v)=>abs(u-.5)<.05?t*.5:t*(.85+.25*step(.35,.65,abs(((v*7+abs(u-.5)*5)%1)-.5)*2))});
  const veined=(ink,tone=.8)=>m(ink,ink===AMBER?tone+.08:tone,{tex:(t,u,v)=>t*(.64+.44*step(.05,.75,v))*(abs(u-.5)<.05&&v<.8?.78:1)});
  // an open flower facing +z, radius 1
  function bloom(add,ink,mid,n,...ops){const p=veined(ink);for(const[L,w,z,o,up]of[[1,min(.74,4/n),0,0,.2],[.66,min(.64,3.3/n),.1,.5,.32]])for(let i=0;i<n;i++)add(petal(w,.3,up),p,size(L*.88),move(.12,0,0),rz((i+o)/n*TAU+.2),move(0,0,z+(i%2)*.02),...ops);
    add(ball(1,28),m(mid,mid===AMBER?.8:.7,{tex:(t,u,v)=>t*(.74+.5*step(.2,.75,abs(sin(u*TAU*9))*abs(sin(v*PI*9))))}),size(.3,.3,.2),move(0,0,.14),...ops);}
  const leaf=(add,L,a,...ops)=>add(petal(.44,.5,.2,1.5),leafy,size(L),rx(-.5),rz(a),...ops);
  const tuft=(add,x,z,h=.5,n=6,s=1)=>{for(let i=0;i<n;i++){const u=(i+.5)/n-.5,k=h*(.6+.5*rnd(i,s,3)),l=u*1.1+(rnd(i,s)-.5)*.3;add(tube(curve([[x+u*h*.6,0,z,.032],[x+u*h*.6+l*k*.25,k*.55,z,.022],[x+u*h*.6+l*k,k,z,.004]],3),null,5,{cap:false}),m(GREEN,.5+.35*rnd(i,s,9),{edge:.6}));}};
  // grass and small flowers along the ground, wherever a wide box leaves room beside the object
  const meadow=(S,add,from,z=0,every=.62)=>{const W=S.half+.3;for(let x=from,i=0;x<W;x+=every*(.8+.5*rnd(i,4)),i++)for(const s of[-1,1]){const X=s*(x+.2*rnd(i,s+3)),Z=z+(rnd(i,s+5)-.5)*1.1;tuft(add,X,Z,.34+.3*rnd(i,s+7),6,i*2+s);if(rnd(i,s+9)>.55){const h=.5+.5*rnd(i,s+11),c=[RED,AMBER,BLUE,PINK][floor(4*rnd(i,s+13))];add(tube([[X+.1,0,Z],[X+.16,h,Z]],.03,6),m(GREEN,.55));bloom(add,c,c===AMBER?RED:AMBER,6,size(.23),rx(-.25),move(X+.16,h,Z+.03));}}};
  const HEART=[...Array(64)].map((_,i)=>{const a=i/64*TAU;return[pow(sin(a),3),(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16];});
  // a cushion with the outline of a flat shape
  const puff=(poly,d)=>join([1,-1].map(s=>grid(poly.length,9,(u,v)=>{const p=poly[round(u*poly.length)%poly.length],q=1-pow(1-v,1.6);return[p[0]*(1-q),p[1]*(1-q),s*d*sqrt(1-pow(1-q,2.4))];},{loopU:true})));
  const book=(add,w,h,d,ink,y,turn,x=0,z=0)=>{const o=[ry(turn),move(x,y,z)],c=m(ink,.62,{spec:.25}),pg=m(BLUE,1.0,{tex:(t,u,v,X,Y)=>t*(.82+.2*(sin(Y*190)>0?1:0))});add(box(w,.045,d,.012),c,move(0,.022,0),...o);add(box(w,.045,d,.012),c,move(0,h-.022,0),...o);add(box(w-.12,h-.09,d-.1,.005),pg,move(.02,h/2,0),...o);add(lathe([[0,d/2],[h/2,d/2],[h/2,-d/2],[0,-d/2]],20,{from:PI/2,to:PI*1.5}),{...c,tex:(t,u,v)=>t*(abs(v-.3)<.03||abs(v-.7)<.03?1.5:1)},rx(PI/2),move(-w/2,h/2,0),...o);};
  const cloud=(add,mat,s,...ops)=>[[0,0,0,.62],[-.62,-.12,.05,.44],[.62,-.1,.05,.47],[-.28,.3,-.05,.46],[.32,.34,-.05,.42],[-1.05,-.24,.05,.27],[1.08,-.22,.05,.3],[.05,-.2,.3,.44]].forEach(([x,y,z,r])=>add(ball(r,26),mat,move(x,y,z),size(s),...ops));
  const pale=m(BLUE,1.02,{spec:.1,tex:(t,u,v,X,Y)=>t*(.94+.08*noise(X*5,Y*5,3))});

  const go=(S,n,parts)=>{S.movingKey=t=>floor(t*n);S.moving=t=>parts(floor(t*n)/n);};

  const T={}; // name: [ground tint, build(S, add), {options}]

  // ---- essays -------------------------------------------------------------------------------------------------------
  // Which self? Dolls inside dolls, down to one too small to have a face.
  T['the-lie-of-being-yourself']=['red',(S,add)=>{
    const body=curve([[.02,0],[.56,0],[.66,.1],[.76,.52],[.7,.98],[.5,1.3],[.455,1.42],[.5,1.64],[.44,1.95],[.24,2.13],[.01,2.18]],6);
    const doll=(k,x,z,a,b,turn=0)=>{const face=(X,Y)=>hypot((X-x-turn*k*.4)/k,(Y/k-1.66)*1.05)<.31,near=Z=>Z>z,apron=(X,Y)=>hypot((X-x-turn*k*.5)/k*1.15,(Y/k-.62)*1.0)<.5;
      add(lathe(body,56),{...m(a,.66,{spec:.35,shine:.08}),ink:(u,v,X,Y,Z)=>near(Z)&&face(X,Y)?AMBER:near(Z)&&apron(X,Y)?b:Y/k>1.36||abs(Y/k-1.3)<.05?b:a,
        tex:(t,u,v,X,Y,Z)=>{if(!near(Z))return t;const p=(X-x-turn*k*.4)/k,q=Y/k-1.66;if(face(X,Y)){if(k<.4)return 1.02;const e=min(hypot(p-.12,q-.03),hypot(p+.12,q-.03));if(e<.042)return .05;if(abs(hypot(p,q+.03)-.13)<.018&&q<-.09&&abs(p)<.09)return .2;if(min(hypot(p-.19,q+.08),hypot(p+.19,q+.08))<.045)return .7;if(q>.17-.5*p*p*4&&k>.4)return .22;return 1.04;}
          if(apron(X,Y)){const g=(X-x-turn*k*.5)/k,h=Y/k-.62,l=hypot(g,h),w=Math.atan2(h,g);if(l<.1)return 1.1;if(l<.1+.24*abs(cos(w*2.5)))return 1.02;return t*.92;}return t;}},size(k),move(x,0,z));};
    doll(1.36,-.72,-.35,RED,BLUE,.1);doll(.96,.72,.2,BLUE,PINK,-.05);doll(.62,1.52,.72,GREEN,RED,-.1);doll(.36,.1,1.15,AMBER,GREEN,0);
    if(S.wide){doll(1.2,-3.0,-.2,GREEN,AMBER,.15);doll(.84,-4.5,.1,PINK,BLUE,.15);doll(.56,-5.6,.3,BLUE,RED,.15);doll(1.1,3.1,-.1,PINK,GREEN,-.15);doll(.78,4.5,.1,AMBER,RED,-.15);doll(.5,5.5,.3,RED,BLUE,-.15);}
  },{flex:640}];
  // A dog chasing its tail.
  T['the-wrong-guy-trying-to-wake-up']=['amber',(S,add)=>{
    const fur=m(AMBER,.78,{tex:(t,u,v,X,Y,Z)=>t*(.86+.2*noise(X*7+Z*3,Y*9+Z*7,4)),rim:.2}),dark=m(BLUE,.3,{spec:.6}),R=1.12,A=q=>-.6+q*TAU*.86,q3=(q,h,r=R)=>[r*cos(A(q)),h,r*sin(A(q))];
    // tail, back, shoulders and neck in one bent line
    const sp=[[0,1.0,.05],[.05,1.12,.075],[.12,1.2,.1],[.19,1.08,.13],[.25,.98,.3],[.36,.96,.36],[.5,.98,.33],[.63,1.0,.4],[.72,1.1,.37],[.8,1.3,.28],[.86,1.42,.27]].map(([q,h,r])=>[...q3(q,h),r]);add(tube(curve(sp,8),null,30),fur);
    for(const[q,k]of[[.29,-1],[.31,1],[.66,-1],[.68,1]]){const p=q3(q,.8,R+k*.2),f=q3(q+.02,.05,R+k*.26);add(tube(curve([[...p,.19],[...K3(p,f,.55),.12],[...f,.1]],6),null,14),fur);add(ball(1,14),fur,size(.15,.09,.13),move(f[0],.07,f[2]));}
    const h=q3(.9,1.52),t=A(.9)+PI/2,H=[ry(-t),move(...h)];add(ball(.4,30),fur,size(1.05,1,.95),...H);add(lathe(curve([[0,.42],[.13,.4],[.2,.2],[.26,-.05]],5),24),fur,rz(-PI/2),move(.26,-.1,0),...H);add(ball(.085,14),dark,move(.68,-.05,0),...H);
    for(const s of[-1,1]){add(ball(.062,12),dark,move(.3,.13,s*.22),...H);add(slab(curve([[-.16,.06],[.14,.1],[.13,-.24],[0,-.46],[-.14,-.26]],5,true),.07,.025),m(RED,.5),rz(-.18),rx(-s*.32),move(-.02,.27,s*.37),...H);}
    add(tube(ringAt(q3(.79,1.26),.31,A(.79)+PI/2),.05,8,{closed:true}),m(BLUE,.6,{shine:.2}));
    for(let i=0;i<3;i++){const r=1.95+.3*i,a0=.9+i*1.9,n=22;add(tube([...Array(n)].map((_,j)=>{const a=a0+j/n*(1.5-.3*i);return[r*cos(a),.03,r*sin(a),.035*sin(PI*j/(n-1))+.004];}),null,5),m(RED,.6,{cast:false}));}
    if(S.wide)meadow(S,add,3.3,-.1);
  },{eye:[0,5.4,8.4],to:[0,.75,0],flex:680}];
  const K3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
  // a hoop round a point of the dog's neck, square to the way it runs
  const ringAt=(c,r,a)=>[...Array(30)].map((_,i)=>{const w=i/30*TAU,s=r*cos(w);return[c[0]+s*cos(a+PI/2),c[1]+r*sin(w)*.95+.0,c[2]+s*sin(a+PI/2)];});
  // Trust: the lock left open, and something growing out of the keyhole.
  T['you-never-trusted-anyone-2']=['green',(S,add)=>{
    const brass=m(AMBER,.78,{shine:.3,spec:.6,tight:26}),steel=m(BLUE,.66,{shine:.5,spec:.6}),hole=m(BLUE,.08,{edge:.4});
    add(box(2.1,1.65,.8,.2),{...brass,tex:(t,u,v,X,Y,Z)=>Z>.38&&(abs(abs(X)-.86)<.02||abs(abs(Y-.84)-.64)<.02)&&abs(X)<.88&&abs(Y-.84)<.66?t*.45:t},move(0,.84,0));
    const U=curve([[-.62,1.5,0],[-.62,2.3,0],[-.55,2.72,0],[-.3,2.98,0],[.02,3.06,0],[.34,2.98,0],[.58,2.72,0],[.66,2.35,0],[.66,2.12,0]],7);add(tube(U,.16,20),steel,move(.62,0,0),ry(-.5),move(-.62,.0,0));
    add(cyl(.3,.05,30),steel,rx(PI/2),move(0,.98,.38));add(cyl(.13,.05,24),hole,rx(PI/2),move(0,1.02,.405));add(slab([[-.055,0],[.055,0],[.11,-.38],[-.11,-.38]],.05),hole,move(0,1.0,.43));
    add(tube(curve([[0,.94,.42],[.08,.98,.85],[.2,1.3,1.05],[.24,1.72,1.0]],8),.045,8),m(GREEN,.6));bloom(add,RED,AMBER,8,size(.5),rx(-.2),ry(.15),move(.24,1.78,1.05));leaf(add,.5,.5,move(.16,1.2,1.02));leaf(add,.42,2.7,move(.12,1.08,.98));
    const key=[size(.95),rz(.12),rx(-PI/2+.12),ry(.5),move(-1.15,.12,1.35)];add(ring(.26,.07,10),steel,...key);add(rod([.26,0,0],[1.2,0,0],.06,10),steel,...key);for(const[x,h]of[[.92,.24],[1.12,.3]])add(box(.1,h,.09,.02),steel,move(x,-h/2,0),...key);
    if(S.wide)meadow(S,add,2.5,-.2);
  }];
  // Pleasure, a moment later.
  T['how-to-be-happy-2']=['pink',(S,add)=>{
    const cream=m(PINK,.86,{spec:.4,tight:18,tex:(t,u,v,X,Y,Z)=>t*(.9+.16*fbm(X*4,Y*4+Z*3,3,3))}),wafer=m(AMBER,.78,{tex:(t,u,v)=>t*(abs(((u*18+v*7)%1)-.5)<.1||abs(((u*18-v*7+70)%1)-.5)<.1?.5:1.06)});
    const o=[];for(let i=0;i<60;i++){const a=i/60*TAU,r=1.45+.24*noise(cos(a)*2+3,sin(a)*2,5)+.16*noise(cos(a)*5,sin(a)*5,8);o.push([r*cos(a),r*.86*sin(a)]);}
    add(bend(slab(o,.14,.06),rx(-PI/2)),cream,move(0,.07,.1));add(ball(1,40),cream,size(1.0,.74,.95),move(0,.5,0));add(lathe(curve([[1.0,-.05],[1.09,.05],[1.02,.16],[.9,.16]],5),44,{flute:a=>1+.05*sin(a*9)+.03*sin(a*17)}),cream,rz(.2),move(-.12,.98,0));
    add(lathe([[0,2.0],[.05,1.98],[.82,.03],[.8,0],[0,0]],48),wafer,rz(.2),move(-.13,1.0,0));add(lathe([[.8,.02],[.87,.04],[.85,.26],[.72,.26]],48),{...wafer,tone:.66},rz(.2),move(-.13,1.0,0));
    for(const[x,z,r]of[[1.95,.6,.16],[-1.85,.9,.12],[2.2,-.2,.09],[-2.1,.2,.08]])add(ball(1,16),cream,size(r,r*.5,r),move(x,r*.3,z));
    const c=[1.35,.27,1.05];add(ball(.27,22),m(RED,.62,{spec:.9,tight:30}),move(...c));add(tube(curve([[c[0],c[1]+.22,c[2]],[c[0]+.12,.85,c[2]],[c[0]+.4,1.12,c[2]-.1]],6),.025,6),m(GREEN,.5));
    if(S.wide)for(let i=0;i<22;i++){const s=i%2?1:-1,x=s*(2.7+rnd(i,1)*(S.half-2.6)),z=-.6+1.9*rnd(i,2);i%3?add(cyl(.05,.36,8,.02),m([RED,BLUE,GREEN,AMBER][i%4],.75),rz(PI/2),ry(rnd(i,3)*PI),move(x,.05,z)):add(ball(1,14),cream,size(.13,.07,.12),move(x,.04,z));}
  }];
  // Unity: four pieces, and not two of them fit.
  T['unity-is-a-lie']=['blue',(S,add)=>{
    const piece=(e,s=1.24)=>{const o=[],side=(k,ax)=>{const h=s/2,p=[[-h,0],[-.17,0],[-.11,.05],[-.16,.16],[-.17,.26],[-.1,.36],[0,.39],[.1,.36],[.17,.26],[.16,.16],[.11,.05],[.17,0]].map(([x,y])=>[x,(y*k)+h]);for(const[x,y]of k?p:[p[0]]){const a=ax*-PI/2;o.push([x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]);}};e.forEach((k,i)=>side(k,i));const q=[];for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length],n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/.2));for(let j=0;j<n;j++)q.push([mix(a[0],b[0],j/n),mix(a[1],b[1],j/n)]);}return q;};
    const put=(e,ink,x,y,a,z=0)=>add(slab(piece(e),.34,.05),m(ink,.7,{spec:.35,rim:.2}),rz(a),move(x,y,z));
    const four=[[[1,1,-1,1],RED,-1.0,2.4,.1,.05],[[1,1,1,1],BLUE,1.04,2.5,-.14,-.1],[[1,1,1,-1],AMBER,-1.06,.62,-.12,-.05],[[1,-1,1,1],GREEN,1.0,.6,.16,.12]].map(([e,...q])=>[slab(piece(e),.34,.05),...q]);go(S,12,t=>four.map(([g,ink,x,y,a,z],i)=>[g,m(ink,.7,{spec:.35,rim:.2}),rz(a+.05*sin(t*.8+i*1.7)),move(x*(1+.03*sin(t*.6+i)),y+.05*sin(t*.9+i*2.1),z)]));
    if(S.wide)[[3.1,2.0,.5,PINK],[4.7,.95,-.5,AMBER],[6.1,2.15,.3,BLUE],[-3.1,1.0,-.4,GREEN],[-4.6,2.2,.35,RED],[-6.1,1.0,-.2,PINK]].forEach(([x,y,a,ink],i)=>put([i%2?1:-1,1,i%3?1:-1,1],ink,x,y,a,-.4));
    S.ground=null;
  },{eye:[-1.2,2.6,9.4],to:[0,1.56,0],lens:4.2,flex:640}];
  // As I am: spines and all.
  T['take-me-as-i-am']=['amber',(S,add)=>{
    const skin=m(GREEN,.7,{rim:.2,tex:(t,u,v)=>t*(.72+.42*pow(abs(cos(u*TAU*6)),.7))}),fl=a=>1+.075*cos(a*12),spine=m(AMBER,1.05,{edge:.3});
    add(lathe([[0,.0],[.72,0],[.76,.04],[.98,.86],[1.1,.88],[1.12,1.14],[1.0,1.16],[.94,1.02],[0,1.0]],48),m(RED,.64,{spec:.3,tex:(t,u,v,X,Y)=>Y>.4&&Y<.6?(abs(((u*14)%1)-.5)*.2+.4>abs(Y*1-.1)&&1?t*1.45:t):t}));add(ball(1,30),m(BLUE,.3,{tex:(t,u,v,X,Y,Z)=>t*(.6+rnd(X*14,Z*14))}),size(.95,.1,.95),move(0,1.02,0));
    add(lathe(curve([[.44,0],[.62,.35],[.66,.95],[.6,1.5],[.4,1.86],[.02,1.98]],7),72,{flute:fl}),skin,move(0,1.0,0));
    const arm=(p,r)=>add(tube(curve(p,8),r,40,{shape:a=>1+.04*cos(a*8)}),{...skin,tex:(t,u,v)=>t*(.72+.42*pow(abs(cos(u*TAU*4)),.7))});arm([[.4,1.85,0],[.95,1.88,.05],[1.18,2.05,.05],[1.2,2.55,.05]],.25);arm([[-.4,1.55,.1],[-.85,1.55,.12],[-1.05,1.72,.12],[-1.06,2.05,.12]],.21);
    for(let i=0;i<90;i++){const a=(i%12)/12*TAU,y=1.22+floor(i/12)*.23,r=.7*(y>2.4?1-(y-2.4)*.55:1);if(sin(a)>.2)continue;const p=[r*cos(a),y,-r*sin(a)];for(const d of[-.5,0,.5])add(rod(p,[p[0]*1.1+d*.09*-sin(a),y+.07,p[2]*1.12+.02],.011,4),spine);}
    bloom(add,PINK,AMBER,9,size(.5),rx(-.75),move(.02,3.02,.12));bloom(add,PINK,AMBER,7,size(.24),rx(-.6),move(1.2,2.86,.1));
    if(S.wide)for(const[x,k,z]of[[3.0,.62,0],[-3.0,.72,-.2],[4.7,.8,-.2],[-4.8,.55,.1],[6.3,.5,.2],[-6.3,.7,0]]){add(lathe([[0,0],[.72,0],[.98,.86],[1.1,.88],[1.12,1.14],[.94,1.1],[0,1.0]],40),m(x>0?BLUE:RED,.62,{spec:.3}),size(k),move(x,0,z));add(ball(1,72),{...skin,tex:(t,u,v)=>t*(.7+.44*pow(abs(cos(u*TAU*7)),.7))},size(.82*k,(.7+.4*rnd(x*9,2))*k,.82*k),move(x,1.5*k,z));bloom(add,x>4||x<-5?RED:PINK,AMBER,7,size(.42*k),rx(-.7),move(x,2.25*k,z+.35*k));}
  },{to:[0,1.66,0],lens:4.4}];
  // Neither in nor out: a door with nothing on either side of it.
  T['where-is-god']=['pink',(S,add)=>{
    const wood=m(BLUE,.66,{spec:.25,tex:(t,u,v,X,Y,Z)=>t*(.84+.22*noise(X*3,Y*22,4))}),leafM=m(RED,.8,{spec:.3,tex:(t,u,v,X,Y)=>t*(.88+.18*noise(X*24,Y*2.4,6))}),stone=m(AMBER,.9,{tex:(t,u,v,X,Y,Z)=>t*(.8+.3*fbm(X*3+Z,Y*4+Z*3,5,3))});
    for(const[w,d,y]of[[2.7,1.9,.1],[2.2,1.4,.3]])add(box(w,.2,d,.04),stone,move(0,y,.15));
    for(const x of[-.92,.92])add(box(.24,2.5,.36,.03),wood,move(x,1.65,0));add(box(2.4,.26,.46,.04),wood,move(0,2.98,0));add(box(2.08,.12,.4,.03),m(BLUE,.8),move(0,2.78,0));
    const panels=join([[.44,1.62,.5,.86],[1.1,1.62,.5,.86],[.44,.56,.5,.8],[1.1,.56,.5,.8]].map(([x,y,w,h])=>bend(box(w,h,.06,.045),move(x,y,.06)))),plank=bend(box(1.54,2.28,.12,.02),move(.77,1.14,0)),knob=bend(ball(.085,16),move(1.4,1.08,.16));
    go(S,12,t=>{const D=[ry(.85+.22*sin(t*.55)),move(-.79,.42,.12)];return[[plank,leafM,...D],[panels,m(RED,.94,{spec:.35}),...D],[knob,m(AMBER,.9,{shine:.5,spec:.9}),...D]];});
    tuft(add,-1.55,.5,.5,7,1);tuft(add,1.62,.2,.55,7,2);tuft(add,1.35,.95,.36,6,3);if(S.wide)meadow(S,add,2.4,0);
  },{eye:[.8,3.0,9.4],to:[0,1.52,0]}];
  // Effort clouds effortless.
  T['effort-clouds-effortless']=['blue',(S,add)=>{
    const sun=[-.35,2.0,-1.3];add(ball(1.05,44),m(AMBER,.98,{spec:.3,rim:.1,tex:(t,u,v,X,Y)=>t*(.95+.1*noise(X*6,Y*6,2))}),move(...sun));const rays=[0,1].map(k=>join([...Array(8)].map((_,i)=>bend(cone(.11,.02,k?.36:.62,10),place(move(0,1.22,0),rz((i*2+k)/16*TAU))))));go(S,14,t=>rays.map((q,k)=>[q,m(k?RED:AMBER,.84),rz(-t*.1),move(...sun)]));
    cloud(add,pale,1.12,move(.35,1.22,.5));cloud(add,{...pale,ink:BLUE,tone:.82},.5,move(-1.35,.55,1.0));
    if(S.wide){cloud(add,pale,.8,move(3.6,2.1,-.3));cloud(add,pale,.55,move(5.6,1.1,.2));cloud(add,pale,.72,move(-3.7,1.2,-.1));cloud(add,pale,.5,move(-5.7,2.3,-.2));}
  },{ground:null,eye:[0,1.9,9.6],to:[0,1.72,0],lens:4.4}];
  // Love, worked by strings.
  T['in-relationship-there-is-no-love']=['red',(S,add)=>{
    const wood=m(AMBER,.8,{spec:.25,tex:(t,u,v,X,Y,Z)=>t*(.84+.22*noise(X*4,Z*16+Y*9,4))}),heart=m(RED,.7,{spec:.6,tight:16,shine:.12}),thread=m(BLUE,.3,{edge:.4,cast:false}),B=bend(puff(HEART,.62),size(1.02)),limb=m(BLUE,.55,{spec:.3});
    const part=(a,x=0,k=1)=>{const o=[rz(a),move(x,3.35,0)],T=[size(k)];const q=(mesh,mat,...ops)=>[mesh,mat,...ops,...T,...o];const cross=join(bend(box(2.5,.17,.24,.05),ry(.18)),bend(box(.22,.17,1.5,.05),ry(.18)));
      return[q(cross,wood,move(0,-.1,0)),q(B,heart,move(0,-2.02,0)),q(join([[-1.12,-.18,-1.2,-1.75],[1.12,-.18,1.2,-1.75],[-.46,-.2,-.46,-1.2],[.46,-.2,.46,-1.2]].map(([a,b,c,d])=>rod([a,b,0],[c,d,c<-1||c>1?.1:.12],.016,5))),thread),
        q(join([-1,1].map(s=>join(tube(curve([[s*.8,-1.95,0,.07],[s*1.05,-2.1,.05,.065],[s*1.2,-1.8,.1,.06]],6),null,10),bend(ball(.11,12),move(s*1.2,-1.76,.1)),tube(curve([[s*.3,-2.68,0,.07],[s*.36,-3.0,.06,.065],[s*.34,-3.24,.04,.06]],6),null,10),bend(ball(1,12),place(size(.12,.07,.17),move(s*.35,-3.27,.1)))))),limb)];};
    S.movingKey=t=>floor(t*14);S.moving=t=>{const w=floor(t*14)/14;return part(.07*sin(w*1.3));};
    if(S.wide)for(const[x,k,a]of[[3.6,.72,.1],[-3.6,.72,-.12],[6.0,.5,-.06],[-6.0,.5,.08]])for(const[mesh,mat,...ops]of part(a,x,k))add(mesh,mat,...ops);
  },{still:1.0,eye:[0,2.3,9.6],to:[0,1.62,0]}];
  // One egg is not like the others, and the nest holds it too.
  T['love-is-acceptance']=['green',(S,add)=>{
    const twig=i=>m(AMBER,.42+.4*rnd(i,1),{edge:.7}),nest=(x,z,k,n,odd)=>{const o=[size(k),move(x,0,z)];add(lathe(curve([[.02,.24],[.8,.3],[1.22,.72],[1.4,.95],[1.62,.72],[1.45,.25],[1.0,.02],[.02,0]],5),48),m(AMBER,.34,{tex:(t,u,v)=>t*(.7+.6*abs(noise(u*90,v*46+u*30,2)))}),...o);
      for(let i=0;i<n;i++){const a0=rnd(i,2)*TAU,q=rnd(i,3),y=.12+.86*q,R=1.02+.56*sin(PI*(.12+.7*q))+.1*(rnd(i,4)-.5),L=.9+.9*rnd(i,5),p=[];for(let j=0;j<9;j++){const a=a0+(j/8-.5)*L;p.push([(R+.05*sin(j*2+i))*cos(a),y+.12*(rnd(i,6)-.5)*(j-4)*.5+.03*sin(j+i),(R+.05*sin(j*2+i))*sin(a),.042*(1-.6*abs(j/4-1))]);}add(tube(p,null,5),twig(i),...o);}
      const egg=(ex,ez,ink,a,e=1,h=.92)=>{const g=[lathe(curve([[.01,-.5],[.27,-.41],[.38,-.12],[.33,.2],[.17,.46],[.01,.54]],6),32),m(ink,ink===RED?.68:.86,{spec:.5,tight:18,tex:(t,u,v,X,Y)=>t*(noise(u*17,v*13,ink+3)>.52?.5:1)}),size(e*1.12)];if(ink===RED)go(S,14,t=>[[...g,rz(a+.1*sin(t*7)*pow(max(0,sin(t*.9)),3)),rx(.2),move(ex,h,ez),...o]]);else add(...g,rz(a),rx(.2),move(ex,h,ez),...o);};
      egg(-.52,.12,BLUE,.5);egg(.02,-.4,BLUE,.05);if(odd){egg(.46,.22,RED,-.38,1.24,1.02);egg(-.08,.52,BLUE,.2,1,.9);}else egg(.4,.2,BLUE,-.3);};
    nest(0,0,1,150,1);leaf(add,.9,.5,move(1.35,.5,.6));leaf(add,.8,2.75,move(-1.4,.45,.6));leaf(add,.6,.15,move(1.25,.2,1.0));
    if(S.wide){nest(4.4,-.3,.62,70,0);nest(-4.5,-.2,.68,70,0);meadow(S,add,2.6,-1.9,.9);}
  },{eye:[0,4.6,8.6],to:[0,.78,0],lens:5.4,flex:620}];
  // Books can be handed over. Wisdom sits on top of them and looks at you.
  T['wisdom-cannot-be-taught']=['amber',(S,add)=>{
    book(add,2.5,.36,1.7,RED,0,.08);book(add,2.2,.3,1.55,GREEN,.36,-.14,.06);
    const y=.66,feather=(t,u,v,X,Y)=>{const r=floor(Y*6.4),q=((X*5+(r%2)*.5)%1+1)%1-.5,w=((Y*6.4)%1);return t*(abs(w-.25-1.6*q*q)<.12?.55:1.02);};
    const body=m(BLUE,.62,{spec:.2,rim:.2,tex:feather}),belly={...m(BLUE,.62),ink:(u,v,X,Y,Z)=>Z>.1&&hypot(X/.56,(Y-y-.72)/.72)<1?AMBER:BLUE,tex:(t,u,v,X,Y,Z)=>feather(Z>.1&&hypot(X/.56,(Y-y-.72)/.72)<1?t*1.35:t,u,v,X,Y)};
    add(lathe(curve([[.02,0],[.5,.02],[.78,.4],[.82,.85],[.72,1.25],[.74,1.6],[.62,1.98],[.3,2.16],[.02,2.2]],7),56),belly,size(1,1,.86),move(0,y,0));
    for(const s of[-1,1]){const e=[move(s*.31,y+1.62,.55),];add(cyl(.33,.09,36,.04),m(AMBER,.92,{tex:(t,u,v,X,Y)=>t*(.8+.25*abs(sin(u*TAU*12)))}),rx(PI/2-.12),ry(s*.22),...e);add(cyl(.2,.05,30),m(BLUE,1.1,{edge:.6}),rx(PI/2-.12),ry(s*.22),move(0,0,.07),...e);add(ball(.125,18),m(BLUE,.1,{spec:1.4,tight:40}),move(s*.03,0,.13),...e);
      add(cone(.17,.01,.42,14),m(BLUE,.5),rz(-s*.42),move(s*.5,y+1.98,.06));add(petal(.6,.3,.1,1.7),m(BLUE,.46,{tex:(t,u,v)=>t*(.7+.6*abs(((v*9)%1)-.5))}),size(1.35),rz(-PI/2-s*.12),ry(s*1.15),move(s*.72,y+1.32,.12));
      for(const k of[-.09,.03,.15])add(ball(1,10),m(AMBER,.8),size(.06,.06,.13),move(s*.28+k-.03,y+.04,.62));}
    add(cone(.11,.01,.3,12),m(RED,.7,{spec:.5}),rx(PI/2+.75),move(0,y+1.52,.66));
    if(S.wide)for(const[x,n]of[[3.1,3],[-3.2,4],[5.2,5],[-5.4,2]])for(let i=0,Y=0;i<n;i++){const h=.24+.16*rnd(i,x*3);book(add,1.5+.4*rnd(i,x),h,1.2,[BLUE,RED,AMBER,GREEN,PINK][floor(5*rnd(i,x*7))],Y,(rnd(i,x*5)-.5)*.5,x,-.2);Y+=h;}
  }];
  // Two edges that turn out to be one.
  T['the-non-dual-relationship']=['pink',(S,add)=>{
    const M=(R,w,d)=>{const n=200,s=8,face=k=>grid(s,n,(u,v)=>{const a=v*TAU,h=a/2+.6,q=(u-.5)*w,z=k*d/2;const c=cos(h),e=sin(h),r=R+q*c-z*e,y=q*e+z*c;return[r*cos(a),y,r*sin(a)];}),edge=k=>grid(2,n,(u,v)=>{const a=v*TAU,h=a/2+.6,q=k*w/2,z=(u-.5)*d,c=cos(h),e=sin(h),r=R+q*c-z*e,y=q*e+z*c;return[r*cos(a),y,r*sin(a)];});return[join(face(1),face(-1)),join(edge(1),edge(-1))];};
    const[f,e]=M(1.42,1.06,.14),o=[rx(.52),rz(-.16),move(0,1.55,0)],mat={...m(RED,.7,{spec:.35,rim:.15,shine:.1}),ink:(u,v)=>u-.5*v>0&&u-.5*v<.5?RED:BLUE,tex:(t,u,v)=>{const q=u-.5*v;return abs(q)<.022&&u>.03||abs(q-.5)<.022&&u<.97?1.05:t;}};go(S,12,t=>[[f,mat,ry(t*.35),...o],[e,m(AMBER,.8),ry(t*.35),...o]]);
    if(S.wide)for(const[x,k,a]of[[4.0,.52,.5],[-4.0,.52,-.4],[6.2,.32,-.3],[-6.2,.32,.4]])for(const[mm,mt]of[[f,mat],[e,m(AMBER,.8)]])add(mm,mt,rx(.7),rz(a),size(k),move(x,1.4,0));
  },{eye:[0,3.0,9.2],to:[0,1.5,0]}];
  // There is only one step.
  T['there-is-only-one-step']=['blue',(S,add)=>{
    const rail=m(AMBER,.8,{tex:(t,u,v,X,Y)=>t*(.84+.22*noise(X*18,Y*2.2,4)),spec:.25}),o=[rx(-.2),ry(-.38),move(.05,0,.35)];
    for(const x of[-.62,.62]){add(box(.17,3.5,.26,.04),rail,move(x,1.75,0),...o);add(box(.23,.16,.32,.03),m(BLUE,.4),move(x,.08,0),...o);for(let y=1.25;y<3.3;y+=.5)add(cyl(.05,.02,14,.005),m(BLUE,.2),rz(-x/abs(x)*-PI/2),move(x-.085*sign(x),y,0),...o);}
    add(rod([-.66,.72,0],[.66,.72,0],.095,18),m(RED,.7,{spec:.5}),...o);
    cloud(add,pale,.92,move(.02,3.2,.1));tuft(add,-1.25,.4,.44,7,3);tuft(add,1.2,.7,.4,7,5);add(tube([[1.42,0,.1],[1.5,.55,.1]],.03,6),m(GREEN,.55));bloom(add,RED,AMBER,7,size(.27),rx(-.2),move(1.5,.58,.14));
    if(S.wide){cloud(add,pale,.55,move(3.3,2.75,-.6));cloud(add,pale,.42,move(-3.6,2.45,-.4));cloud(add,pale,.38,move(5.6,2.2,-.4));cloud(add,pale,.46,move(-5.9,2.8,-.4));meadow(S,add,2.4,0);}
  },{to:[0,1.78,0],lens:4.2}];
  // Everything moves; the middle doesn't.
  T['what-is-divine-self']=['amber',(S,add)=>{
    const pr=curve([[.02,0],[.1,.14],[.24,.4],[.72,.92],[1.18,1.32],[1.22,1.5],[1.1,1.66],[.5,1.86],[.2,1.98],[.13,2.2],[.12,2.75],[.17,2.84],[.15,2.98],[.02,3.04]],6),L=lathe(pr,72);
    const top=a=>[[L,{...m(RED,.68,{spec:.7,tight:24,shine:.18}),ink:(u,v,X,Y,Z)=>v>.72?AMBER:v>.52?(floor(u*12)%2?BLUE:AMBER):v>.34?(v>.4?RED:BLUE):BLUE,tex:(t,u,v)=>abs(v-.52)<.006||abs(v-.34)<.006||abs(v-.72)<.006?t*.4:t},ry(a),rz(-.14),move(-.12,.02,0)]];
    S.movingKey=t=>floor(t*18);S.moving=t=>top(floor(t*18)/18*3.1);
    const q=[];for(let i=0;i<150;i++){const a=i*.115,r=.12+i*.0125;q.push([r*cos(a),.02,r*sin(a)*.96,.022+.012*sin(i*.4)]);}add(tube(q,null,5),m(BLUE,.45,{cast:false,edge:.3}),move(-.1,0,0));
    if(S.wide)for(const[x,k,c]of[[3.9,.46,0],[-4.0,.52,1],[6.1,.34,2],[-6.2,.38,3]]){const[[me,ma]]=top(0);add(me,ma,ry(c),rz(x>0?1.12:-1.12),size(k),move(x,.52*k*1.1,.2));}
  }];
  // One falls because another did.
  T['interconnectedness']=['green',(S,add)=>{
    const n=ceil((S.half+1)/.46),D=box(.17,1.55,.86,.035);for(let i=-ceil(n*1.7);i<=n;i++){const x=i*.46,q=step(1.1,-1.5,x),a=q*1.12,z=.32*sin(x*.62)-.1,ink=i===3?RED:[BLUE,AMBER,BLUE,GREEN][((i%4)+4)%4],yaw=-.2*cos(x*.62)*.6;
      add(D,m(ink,ink===AMBER?.84:.66,{spec:.3,tex:(t,u,v,X,Y,Z)=>t}),move(.085,.775,0),rz(-a),move(x-.085+sin(a)*.05,q>.9?.03:0,0),ry(yaw),move(0,0,z));
      const dots=[[[0,0]],[[-.18,.18],[.18,-.18]],[[-.2,.2],[0,0],[.2,-.2]],[[-.2,.2],[.2,.2],[-.2,-.2],[.2,-.2]]];for(const[h,s]of[[1.14,i+n],[.42,i*3+n]])for(const[p,r]of dots[abs(s)%4])add(cyl(.062,.03,12,.01),m(BLUE,ink===AMBER?.15:1.1,{edge:.3}),rz(-PI/2),move(.17,h+p,r),rz(-a),move(x-.085+sin(a)*.05,q>.9?.03:0,0),ry(yaw),move(0,0,z));}
    if(S.wide)return;
  },{eye:[5.2,3.6,8.2],to:[.1,.72,0],lens:5.2}];
  const ceil=Math.ceil;
  // A rose without a single thorn.
  const rose=(add,ink,k,...ops)=>{const p=(R,h,open,w,a,z)=>grid(16,14,(u,v)=>{const q=(u-.5)*2,s=a+q*w*(.55+.45*sin(min(1,v*1.25)*PI*.5)),top=1-.42*pow(abs(q),3.2),y=v*top,rr=R*(.3+.8*pow(sin(min(1,v*1.05)*PI*.5),.8))+open*pow(v,3)*(1-.35*q*q);return[rr*sin(s),h*y-open*.55*pow(v,5)*(1-q*q*.6)+z,rr*cos(s)];});
    const mat=m(ink,.7,{spec:.25,rim:.15,tex:(t,u,v)=>(t*.8+.1)*(.55+.55*v)*(v>.9?1.35:1)*(min(u,1-u)<.05?1.25:1)});
    for(const[n,R,h,o,w,z]of[[2,.13,1.0,0,1.9,.14],[3,.26,1.02,.04,1.25,.1],[4,.42,1.0,.12,.95,.05],[5,.58,.88,.26,.74,0],[6,.7,.66,.46,.6,-.06]])for(let j=0;j<n;j++)add(p(R+(j%2)*.045,h,o,w,j/n*TAU+R*7,z),mat,size(k),...ops);
    for(let j=0;j<5;j++)add(petal(.3,.4,-.2,1.5),leafy,rx(PI/2),size(.7*k),rz(-.45),ry(j/5*TAU),...ops);add(ball(.24*k,16),m(GREEN,.62),...ops);};
  T['a-love-that-never-hurts']=['red',(S,add)=>{
    const glass=m(BLUE,.72,{spec:.8,tight:26,shine:.35,rim:.2,tex:(t,u,v)=>t*(v>.3&&v<.36?.6:1)});add(lathe(curve([[.02,0],[.5,.01],[.62,.12],[.66,.45],[.5,.82],[.2,1.02],[.17,1.3],[.25,1.42],[.21,1.44],[.13,1.3]],6),48),glass);
    add(tube(curve([[0,1.2,0],[.03,1.7,.02],[-.04,2.1,.04]],7),.055,10),m(GREEN,.6));leaf(add,.72,.35,move(.02,1.62,.05));leaf(add,.62,2.75,move(-.0,1.78,.05));rose(add,RED,1.02,rx(.5),rz(.08),move(-.05,2.18,.06));
    for(const[x,z,a]of[[.95,.6,.4],[-1.05,.8,2.1],[1.35,.95,1.2]])add(petal(.7,.35,.24,2.4),veined(RED,.7),size(.42),rx(-PI/2),ry(a),move(x,.05,z));
    if(S.wide)for(const[x,k,c]of[[3.0,.7,PINK],[-3.0,.75,AMBER],[4.8,.85,RED],[-4.9,.65,PINK],[6.4,.6,AMBER],[-6.5,.8,RED]]){add(tube(curve([[x,0,0],[x+.06,1.1*k*1.5,0],[x-.03,1.35*k*1.5,.05]],6),.05,8),m(GREEN,.6));leaf(add,.6*k,.4,move(x,.8*k,.05));leaf(add,.55*k,2.7,move(x,1.05*k,.05));rose(add,c,.72*k,rx(.45),move(x-.03,1.45*k*1.4,.05));}
  },{to:[0,1.56,0]}];
  // We came out of this world, as an apple comes out of a tree.
  T['we-came-out-of-this-world']=['blue',(S,add)=>{
    const c=[0,1.28,0],land=(X,Y,Z)=>fbm(X*1.05+3.2,Y*1.05+Z*1.3,6,4)>-.02;
    add(ball(1.22,64),{...m(BLUE,.7,{spec:.3,rim:.2}),ink:(u,v,X,Y,Z)=>land(X,Y,Z)?GREEN:BLUE,tex:(t,u,v,X,Y,Z)=>land(X,Y,Z)?t*(.9+.3*noise(X*9,Y*9+Z*5,3)):t*(.94+.12*sin(Y*40+noise(X*3,Z*3,2)*4))},move(...c));
    const on=(a,b)=>[move(0,1.2,0),rz(a),rx(b),move(...c)];
    const tree=(k,a,b)=>{add(cyl(.05*k,.4*k,8),m(AMBER,.4),...on(a,b));for(const[y,r]of[[.3,.3],[.52,.24],[.72,.16]])add(cone(r*k,.02,.36*k,14),m(GREEN,.62,{spec:.1}),move(0,y*k,0),...on(a,b));};
    tree(1.1,.62,.1);tree(.85,.92,.25);tree(.8,.4,.35);tree(1,-1.25,.2);tree(.8,-1.55,.35);tree(.9,1.5,.2);tree(.8,2.3,.3);tree(.9,-2.4,.2);
    add(box(.42,.3,.34,.015),m(AMBER,.95),move(0,.14,0),...on(-.62,.22));add(slab([[-.27,0],[.27,0],[0,.24]],.42,.01),m(RED,.66),move(0,.28,0),...on(-.62,.22));add(box(.09,.16,.02),m(BLUE,.15),move(0,.09,.18),...on(-.62,.22));
    add(person({armL:2.3,armR:.5,bendL:.2}),m(RED,.62,{rim:.3,spec:.4}),size(.56),ry(.3),...on(-.06,.12));
    for(const[a,k,y]of[[.5,.26,1.9],[2.6,.3,.9],[4.6,.24,2.05]])cloud(add,pale,k,move(1.75*cos(a),y,1.2*sin(a)));
    if(S.wide)for(const[x,y,r,k]of[[3.6,2.3,.34,AMBER],[-3.8,1.0,.3,RED],[5.6,.9,.2,BLUE],[-5.7,2.2,.42,PINK]]){add(ball(r,26),m(k,.72,{spec:.3,tex:(t,u,v)=>t*(abs(sin(v*18))>.8?.75:1)}),move(x,y,-.4));if(k===PINK)add(bend(ring(.68,.035,8),size(1,1,1)),m(AMBER,.8),rx(1.25),rz(.3),move(x,y,-.4));}
  },{ground:null,to:[0,1.5,0],eye:[0,2.4,9.4],lens:4.3}];
  // A swing, and nothing you have to do.
  T['how-to-be-happy']=['green',(S,add)=>{
    const bark=m(AMBER,.5,{tex:(t,u,v,X,Y,Z)=>t*(.7+.55*abs(noise(X*3,Y*12+Z*9,4)))}),W=S.half+.6,Y=3.25;
    add(tube(curve([[-W,Y-.2,-.1,.24],[-W*.5,Y+.02,0,.22],[0,Y+.05,0,.2],[W*.5,Y-.02,0,.16],[W,Y+.18,0,.1]],14),null,20),bark);
    for(let x=-W+.2,i=0;x<W;x+=.34,i++){if(abs(abs(x)-.78)<.12)continue;const s=rnd(i,1)>.38?1:-1;leaf(add,.46+.24*rnd(i,2),s*(.7+.6*rnd(i,3))+(rnd(i,4)>.5?0:s*.9),move(x,Y+s*.12,.14+.1*rnd(i,5)));if(rnd(i,6)>.8)bloom(add,rnd(i,7)>.5?PINK:RED,AMBER,6,size(.2),rx(.1),move(x+.15,Y-.05,.3));}
    const rope=join([-.78,.78].map(x=>tube(curve([[x,0,0],[x*1.0,-1.2,0],[x*.98,-2.42,0]],10),.035,7))),knots=join([-.78,.78].flatMap(x=>[bend(ring(.24,.05,8,30),place(ry(PI/2),move(x,.03,0))),bend(ball(.075,10),move(x*.98,-2.52,0))])),seat=box(1.9,.12,.56,.03);
    S.movingKey=t=>floor(t*16);S.moving=t=>{const a=.36*sin(floor(t*16)/16*1.55),o=[rx(-a),move(0,Y,0)];return[[rope,m(AMBER,.92,{tex:(t,u,v)=>t*(.75+.4*abs(sin(u*TAU+v*160)))}),...o],[knots,m(AMBER,.8),...o],[seat,m(RED,.7,{spec:.35}),move(0,-2.44,0),...o]];};
    tuft(add,-1.4,.2,.42,7,2);tuft(add,1.45,.3,.46,7,4);tuft(add,.2,-.5,.3,6,6);if(S.wide)meadow(S,add,2.3,0);
  },{still:2.9,to:[0,1.72,0],lens:4.5,eye:[1.8,2.8,9.2]}];
  // You, a home.
  T['you']=['pink',(S,add)=>{
    const o=[];for(let i=0;i<48;i++){const a=i/48*TAU,r=1.9+.16*noise(cos(a)*2,sin(a)*2,4)+.06*noise(cos(a)*6,sin(a)*6,5);o.push([r*cos(a),r*.8*sin(a)]);}add(bend(slab(o,.34,.1),rx(-PI/2)),m(GREEN,.72,{tex:(t,u,v,X,Y,Z)=>t*(.84+.3*noise(X*9,Z*9,3))}),move(0,.17,0));add(bend(slab(o.map(([x,y])=>[x*.93,y*.93]),.3,.02),rx(-PI/2)),m(AMBER,.55,{tex:(t,u,v,X,Y,Z)=>t*(.7+.4*noise(X*8,Y*12+Z*3,3))}),move(0,-.12,0));
    const H=[ry(-.42),move(-.12,.34,-.12)],wall=m(BLUE,1.02,{tex:(t,u,v,X,Y)=>t*(((Y*8)%1)<.1?.82:1)}),lamp=m(AMBER,1.02,{flat:1,edge:.5}),trim=m(BLUE,.5);
    add(box(1.6,1.15,1.2,.02),wall,move(0,.57,0),...H);add(slab([[-1.0,0],[1.0,0],[0,.92]],1.46,.02),m(RED,.64,{tex:(t,u,v,X,Y)=>t*(.8+.3*(((Y*7)%1+1)%1))}),move(0,1.12,0),...H);add(slab([[-.72,0],[.72,0],[0,.66]],1.5,.0),wall,move(0,1.14,0),...H);add(box(.24,.72,.24,.02),m(RED,.5),move(.5,1.75,-.2),...H);
    add(box(.42,.76,.05,.02),m(RED,.55,{spec:.3}),move(-.38,.4,.61),...H);add(ball(.035,8),lamp,move(-.24,.4,.66),...H);add(box(.52,.5,.03,.01),lamp,move(.38,.68,.6),...H);for(const[w,h]of[[.04,.56],[.6,.04]])add(box(w,h,.06),trim,move(.38,.68,.62),...H);add(box(.64,.07,.14,.02),trim,move(.38,.4,.64),...H);add(cyl(.17,.03,24,.01),lamp,rx(PI/2),move(0,1.42,.75),...H);
    const puffs=ball(1,16);go(S,12,t=>[0,1,2,3,4].map(i=>{const q=(t*.12+i/5)%1;return[puffs,pale,size((.07+.17*q)*step(1,.8,q)*step(0,.08,q)+.001),move(.2+.62*q+.05*sin(q*9),2.62+.85*q,-.42)];}));
    add(tube(curve([[1.12,.3,.72],[1.13,.62,.72],[1.1,.86,.74]],5),.045,8),m(GREEN,.6));leaf(add,.42,.42,move(1.1,.84,.74));leaf(add,.42,2.7,move(1.1,.84,.74));tuft2(add,-1.3,.34,.7,.36);tuft2(add,.4,.34,1.15,.26);
    sea(S,add,1.95);
  },{to:[0,1.4,0],lens:4.3,ground:null,flex:640}];
  const tuft2=(add,x,y,z,h)=>{for(let i=0;i<6;i++){const u=i/5-.5;add(tube([[x+u*h*.6,y,z,.03],[x+u*h*1.2,y+h*(.7+.3*rnd(i,3)),z,.004]],null,5,{cap:false}),m(GREEN,.45));}};
  // short engraved strokes of water round an island
  const sea=(S,add,R)=>{const n=S.wide?120:44;for(let i=0;i<n;i++){const a=rnd(i,1)*TAU,far=rnd(i,2),x=S.wide?(rnd(i,3)*2-1)*(S.half+.4):(R+.12+far*.9)*cos(a),z=S.wide?-1.9+far*4.4:(R*.8+.12+far*.7)*sin(a);if(hypot(x/R,z/(R*.8))<1.04)continue;const l=.24+.4*rnd(i,4);add(tube(curve([[x-l,-.2,z,.004],[x-l*.3,-.18,z,.026],[x+l*.3,-.2,z,.026],[x+l,-.18,z,.004]],4),null,5,{cap:false}),m(BLUE,.62+.3*rnd(i,5),{cast:false,edge:.3}));}};
  // Perfect: seeds set down by the golden angle.
  T['perfect']=['amber',(S,add)=>{
    const sun=(k,n,...ops)=>{for(const[c,L,o,z]of[[21,1.72,0,-.12],[21,1.5,.5,-.04]])for(let i=0;i<c;i++)add(petal(.3,.35,.3,1.8),veined(AMBER,.84),size(L*k*.62),move(.92*k*.82,0,0),rz((i+o)/c*TAU),move(0,0,z*k),...ops);add(ball(1,40),m(AMBER,.3),size(.98*k,.98*k,.3*k),...ops);
      for(let i=0;i<n;i++){const a=i*2.39996,r=.93*sqrt((i+.5)/n),z=.3*sqrt(max(0,1-r*r))+.02;add(ball(1,8),m(r>.62?RED:r>.36?AMBER:GREEN,.66+.2*(i%3)*.5,{spec:.5}),size(.072*(.75+.35*r)*k),move(r*cos(a)*k,r*sin(a)*k,z*k),...ops);}};
    sun(1,210,rx(-.12),ry(.12),move(0,1.98,.1));add(tube(curve([[0,1.6,-.25],[.05,.8,-.25],[0,-.4,-.2]],6),.1,12),m(GREEN,.6));leaf(add,1.15,.35,move(.05,.42,-.05));leaf(add,1.05,2.8,move(-.02,.62,-.05));
    if(S.wide)for(const[x,k,y]of[[3.5,.6,1.5],[-3.4,.66,1.65],[5.6,.5,1.2],[-5.6,.46,1.1]]){sun(k,90,rx(-.1),ry(x>0?-.25:.25),move(x,y,0));add(tube([[x,y-.4,-.2],[x+.05,-.4,-.2]],.07,8),m(GREEN,.6));leaf(add,.7*k*1.4,.4,move(x,y-1.3*k-.15,0));leaf(add,.65*k*1.4,2.75,move(x,y-1.1*k-.15,0));}
  },{ground:null,to:[0,1.72,0],lens:4.0,eye:[0,1.9,9.6]}];
  // The seer and the seen: one lamp throwing the whole picture.
  T['everything-is-thought']=['blue',(S,add)=>{
    const shell=m(BLUE,.56,{spec:.4,shine:.15,rim:.15}),steel=m(BLUE,.8,{shine:.5,spec:.6}),red=m(RED,.68,{spec:.4}),o=[ry(.35),move(-.55,0,0)];
    add(box(1.55,1.1,.8,.12),shell,move(0,.95,0),...o);add(box(1.2,.14,.7,.03),m(BLUE,.35),move(0,.36,0),...o);for(const[x,z]of[[-.5,.25],[.5,.25],[-.5,-.25],[.5,-.25]])add(cyl(.08,.32,12),steel,move(x,0,z),...o);
    add(cyl(.33,.22,32),steel,rz(-PI/2),move(.76,.98,.05),...o);add(cyl(.25,.34,32),m(BLUE,.35,{shine:.4}),rz(-PI/2),move(.92,.98,.05),...o);add(cyl(.19,.03,28,.01),m(AMBER,1.1,{flat:1}),rz(-PI/2),move(1.25,.98,.05),...o);
    for(let i=0;i<6;i++)add(box(.09,.42,.03,.005),m(BLUE,.15,{edge:.3}),move(-.55+i*.14,1.0,.41),...o);add(ball(.075,12),red,move(.45,.72,.42),...o);add(ball(.075,12),m(AMBER,.85),move(.45,1.2,.42),...o);
    add(rod([-.25,1.5,0],[-.62,2.3,0],.06,10),steel,...o);add(rod([.15,1.5,0],[.62,2.05,0],.06,10),steel,...o);
    const reel=R=>{const n=5;return[grid(80,14,(u,v)=>{const a=u*TAU,r=R*(.1+.9*v);return[r*cos(a),r*sin(a),0];},{loopU:true}),{...red,hole:(u,v)=>{const q=((u*n)%1)-.5;return v>.28&&v<.82&&abs(q)<.34&&hypot(q*1.35,(v-.55)*1.7)<.46;}}];},[g1,m1]=reel(.72),[g2,m2]=reel(.56),hub=bend(lathe([[0,.2],[.12,.2],[.14,.05],[.14,-.05],[.12,-.2],[0,-.2]],24),rx(PI/2));
    const rim=R=>join(bend(ring(R,.035,8),move(0,0,.13)),bend(ring(R,.035,8),move(0,0,-.13)),bend(lathe([[R*.86,-.12],[R*.86,.12]],60),rx(PI/2)));const r1=rim(.72),r2=rim(.56);
    S.movingKey=t=>floor(t*12);S.moving=t=>{const a=-floor(t*12)/12*1.4;return[[-.62,2.34,g1,m1,r1,a],[.66,2.08,g2,m2,r2,a*1.28]].flatMap(([x,y,g,mm,r,w])=>[[g,mm,rz(w),move(0,0,.13),move(x,y,.02),...o],[g,mm,rz(w),move(0,0,-.13),move(x,y,.02),...o],[r,red,move(x,y,.02),...o],[hub,m(AMBER,.85),move(x,y,.02),...o]]);};
    // the beam, loose dots that thin out as they go
    const far=S.wide?S.half+.5:3.4;add(join(lathe([[.17,0],[.17+far*.3,far]],70),bend(lathe([[.1,0],[.1+far*.17,far]],50),I0)),m(AMBER,1.08,{flat:1,edge:0,cast:false,spec:0,rim:0,hole:(u,v,X,Y,Z)=>rnd(X*170,Y*170,3)<.6+.36*v}),rz(-PI/2),move(1.3,.98,.05),...o);
    if(S.wide)for(let i=0;i<4;i++)book(add,1.3,.26,1.0,[RED,GREEN,AMBER,PINK][i],i*.26,(rnd(i,3)-.5)*.5,-4.2,0);
  },{eye:[.6,2.6,9.4],to:[.15,1.5,0],flex:700}];
  const I0=[1,0,0,0,0,1,0,0,0,0,1,0];
  // Blessed: a light by your side.
  T['blessed']=['amber',(S,add)=>{
    const tin=m(RED,.62,{spec:.6,tight:22,shine:.18}),wire=m(BLUE,.42,{spec:.5}),lamp=(x,z,k)=>{const o=[size(k),move(x,0,z)];
      add(lathe(curve([[.02,0],[.78,0],[.84,.08],[.8,.34],[.56,.48],[.44,.56],[.46,.68],[.38,.72],[.02,.72]],5),48),tin,...o);add(cyl(.09,.1,16),m(AMBER,.8),rx(PI/2),move(.0,.2,.8),...o);
      for(let i=0;i<4;i++){const a=i/4*TAU+.4;add(tube(curve([[.44*cos(a),.72,.44*sin(a)],[.62*cos(a),1.05,.62*sin(a)],[.58*cos(a),1.55,.58*sin(a)],[.36*cos(a),1.92,.36*sin(a)]],7),.028,6),wire,...o);}
      for(const[y,R]of[[1.05,.62],[1.5,.6]])add(bend(ring(R,.026,6),rx(PI/2)),wire,move(0,y,0),...o);
      for(const s of[-1,1])add(tube(curve([[s*.74,.3,0],[s*.95,.9,0],[s*.9,1.7,0],[s*.62,2.08,0],[s*.3,2.2,0]],8),.055,10),tin,...o);
      add(lathe(curve([[.4,1.9],[.46,1.96],[.4,2.08],[.3,2.14],[.34,2.24],[.28,2.42],[.02,2.5]],5),40),tin,...o);add(tube([...Array(22)].map((_,i)=>{const a=i/21*PI;return[.93*cos(a),1.72+1.3*sin(a),0];}),.035,8),wire,...o);
      const fl=[lathe(curve([[.01,0],[.13,.08],[.23,.3],[.17,.56],[.06,.78],[.01,.94]],7),28),m(AMBER,.7,{flat:1,edge:.8,tex:(t,u,v)=>v<.45?1.1:.62})];if(!x)go(S,10,t=>[[...fl,size(1+.05*sin(t*9),1+.09*sin(t*6.3)+.05*sin(t*11),1),rz(.05*sin(t*4.7)),move(0,.72,0),...o]]);else add(...fl,move(0,.72,0),...o);};
    lamp(0,0,1.06);const glow=(x,R)=>add(grid(60,20,(u,v)=>{const a=u*TAU,r=.8+v*R;return[x+r*cos(a),.01,r*sin(a)*.95];}),m(AMBER,.95,{flat:1,edge:0,cast:false,hole:(u,v,X,Y,Z)=>rnd(X*42,Z*42,5)<.35+.7*v}));glow(0,1.3);
    if(S.wide){for(const[x,k]of[[3.5,.62],[-3.5,.62],[5.7,.44],[-5.7,.44]])lamp(x,-.1,k);meadow(S,add,1.9,-1.3,.9);}
  },{to:[0,1.56,0],lens:4.4}];
  // I offer him mud.
  T['i-offer-my-curse-to-god']=['green',(S,add)=>{
    const clay=m(BLUE,.62,{spec:.45,shine:.12,tex:(t,u,v,X,Y)=>Y>.98&&Y<1.14&&abs(((u*24)%1)-.5)<.24?t*1.55:abs(Y-.94)<.015||abs(Y-1.18)<.015?t*.45:t}),mud=m(AMBER,.22,{spec:.7,tight:20,tex:(t,u,v,X,Y,Z)=>t*(.8+.4*fbm(X*4,Z*4+Y*3,3,3))});
    add(lathe(curve([[.02,0],[.6,0],[.62,.08],[.42,.18],[.5,.32],[1.12,.72],[1.4,1.2],[1.44,1.36],[1.34,1.36],[1.24,1.16],[.02,1.1]],6),60),clay);add(ball(1,44),mud,size(1.3,.36,1.28),move(0,1.24,0));for(const[a,l]of[[1.95,.5],[.95,.34]])add(tube(curve([[1.3*cos(a),1.36,1.3*sin(a),.17],[1.46*cos(a),1.32,1.46*sin(a),.13],[1.4*cos(a),1.24-l*.6,1.4*sin(a),.07],[1.28*cos(a),1.2-l,1.28*sin(a),.1]],6),null,14),mud);
    const lotus=(k,...ops)=>{for(const[n,L,a,o]of[[9,1.02,.3,0],[8,.98,.68,.5],[7,.9,1.02,.2],[5,.74,1.28,.6]])for(let i=0;i<n;i++)add(petal(.56,-.3,-.16,1.7),m(PINK,.86,{spec:.2,rim:.15,tex:(t,u,v)=>t*(1.06-.3*v*v)*(abs(u-.5)<.03?.82:1)}),rx(-PI/2),size(L),rz(a),move(.1,0,0),ry((i+o)/n*TAU),size(k),...ops);add(cyl(.17,.22,20),m(AMBER,.9),move(0,.06,0),size(k),...ops);};
    lotus(1.12,move(0,1.62,.05));add(tube([[0,1.35,0],[0,1.66,.03]],.08,10),m(GREEN,.6));leaf(add,.8,.12,move(.5,1.5,.5));
    if(S.wide)for(const[x,k]of[[3.6,.66],[-3.6,.7],[5.7,.5],[-5.8,.52]]){lotus(k,move(x,.24,0));add(cyl(.9*k*1.5,.06,40),m(GREEN,.66,{tex:(t,u,v)=>t*(abs(((u*12)%1)-.5)<.06?.6:1)}),move(x,.05,0));}
  },{to:[0,1.28,0],lens:5.0,eye:[0,3.8,9.0]}];
  // God and the ocean, and a boat made of paper.
  const boat=()=>{const hull=[[-1.1,.62,0],[1.1,.62,0]],k=.34,f=[];const tri=(a,b,c)=>{const n=P.K.unit(P.K.cross(P.K.sub(b,a),P.K.sub(c,a)));f.push({v:[a,b,c].flatMap(p=>[...p,...n,0,0]),f:[0,1,2]});},q=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
    for(const s of[1,-1]){q([-.62,0,0],[.62,0,0],[1.15,.6,0],[.5,.42,s*k]);tri([-.62,0,0],[.5,.42,s*k],[-.5,.42,s*k]);tri([-.62,0,0],[-.5,.42,s*k],[-1.15,.6,0]);tri([-.5,.42,s*k],[.5,.42,s*k],[0,1.32,0]);}return join(f);};
  T['god-and-the-ocean']=['blue',(S,add)=>{
    const W=S.half+.9,h=(x,z)=>.26*sin(x*1.25+z*.7)+.13*sin(x*2.1-z*1.3+2.6)+.5*step(-.4,-2.4,z)*(1+.35*sin(x*.8+1.3)),nx=min(240,ceil(W*26));
    add(grid(nx,90,(u,v)=>{const x=(u-.5)*2*W,z=mix(-3.2,4.6,v);return[x,.55+h(x,z),z];}),m(BLUE,.62,{spec:.4,rim:.2,edge:0,tex:(t,u,v,X,Y,Z)=>{const c=abs(((Y*8.5+.5*noise(X*1.1,Z*1.1,4)+Z*2.2)%1+1)%1-.5);const crest=h(X,Z);return crest>.38+.12*noise(X*5,Z*9,3)&&Z>-2.0||crest>.72+.1*noise(X*5,Z*9,3)?1.12:t*(c<.09?1.5:.92);}}));
    const B=boat(),pap=m(BLUE,1.04,{spec:.15,rim:0}),flag=slab([[0,0],[.42,.14],[0,.28]],.03);
    S.movingKey=t=>floor(t*14);S.moving=t=>{const w=floor(t*14)/14,o=[size(1.15),rz(.08+.09*sin(w*1.2)),ry(-.35),move(0,.66+.07*sin(w*1.2+.8),.2)];return[[B,pap,...o],[rod([0,1.2,0],[0,1.8,0],.022,6),m(RED,.4),...o],[flag,m(RED,.7),move(.01,1.5,0),...o]];};
    add(ball(.62,36),m(AMBER,.98,{spec:.2,cast:false}),move(S.wide?3.4:1.35,2.75,-3.6));
  },{ground:null,eye:[0,3.0,9.2],to:[0,1.3,0]}];
  // An old radio cannot play your videos.
  T['i-and-you-cannot-love']=['red',(S,add)=>{
    const wood=m(AMBER,.7,{spec:.35,tight:18,tex:(t,u,v,X,Y,Z)=>t*(.84+.24*noise(X*2,Y*16+Z*6,4))}),cream=m(AMBER,1.05),dark=m(BLUE,.3,{shine:.3,spec:.5}),o=[ry(-.3)];
    add(box(3.1,1.95,1.0,.14),wood,move(0,1.17,0),...o);for(const[x,z]of[[-1.1,.3],[1.1,.3],[-1.1,-.3],[1.1,-.3]])add(cyl(.09,.22,12),dark,move(x,0,z),...o);
    add(box(2.7,1.54,.06,.03),cream,move(0,1.16,.5),...o);add(cyl(.6,.07,48),{...m(BLUE,.55),tex:(t,u,v,X,Y,Z)=>t*(((hypot(u*40,0)|0)%2)?.9:.55)},rx(PI/2),move(-.62,1.12,.5),...o);for(let i=-4;i<=4;i++){const w=.56*sqrt(1-pow(i/5,2));add(rod([-.62-w,1.12+i*.115,.58],[-.62+w,1.12+i*.115,.58],.026,6),m(BLUE,.35),...o);}add(ring(.6,.05,10),m(RED,.66,{spec:.5}),move(-.62,1.12,.56),...o);
    add(box(1.16,.46,.05,.02),m(BLUE,.16,{edge:.5}),move(.66,1.52,.53),...o);for(let i=0;i<12;i++)add(box(.02,i%3?.1:.2,.02),m(AMBER,1.1,{flat:1,edge:0}),move(.16+i*.09,1.44+(i%3?0:.05),.565),...o);const nd=box(.03,.38,.03);go(S,12,t=>[[nd,m(RED,.8,{flat:1}),move(.68+.4*sin(t*.5)+.03*sin(t*4.1),1.52,.58),...o]]);
    for(const[x,r]of[[.3,.17],[.72,.17],[1.08,.11]]){add(cyl(r,.16,26,.04),dark,rx(PI/2),move(x,.86,.52),...o);add(box(.03,r*.8,.03),m(AMBER,1.1,{flat:1}),move(x,.86+r*.4,.7),...o);}
    add(rod([1.2,2.1,-.2],[1.95,3.35,-.35],.028,8),m(BLUE,.7,{shine:.5}),...o);add(ball(.06,10),m(RED,.7,{spec:.6}),move(1.95,3.36,-.35),...o);add(tube(curve([[-.9,2.1,0],[-.85,2.36,0],[-.5,2.44,0],[.5,2.44,0],[.85,2.36,0],[.9,2.1,0]],7),.05,10),dark,...o);
    if(S.wide)for(let i=0;i<14;i++){const s=i%2?1:-1,r=2.6+(i>>1)*.62,n=16;if(r>S.half+1)continue;add(tube([...Array(n)].map((_,j)=>{const a=(j/(n-1)-.5)*(1.1-.05*i*.5);return[s*r*cos(a)*1.0,1.3+r*.34*sin(a)*2,0,.05*sin(PI*j/(n-1))+.006];}),null,6),m(i%4<2?RED:BLUE,.7,{cast:false}));}
  },{to:[.1,1.55,0],flex:640,lens:4.7}];
  // Not trust: security.
  T['you-have-never-trusted-anyone-or-anything-your-entire-life']=['amber',(S,add)=>{
    const iron=m(BLUE,.64,{spec:.4,shine:.14,rim:.12}),steel=m(BLUE,.86,{shine:.5,spec:.6}),brass=m(AMBER,.82,{shine:.4,spec:.7,tight:26}),red=m(RED,.66,{spec:.5}),o=[ry(.36)];
    add(box(2.6,2.5,2.0,.1),iron,move(0,1.45,0),...o);for(const[x,z]of[[-.95,.65],[.95,.65],[-.95,-.65],[.95,-.65]])add(cyl(.18,.22,16),m(BLUE,.3),move(x,0,z),...o);
    add(box(2.16,2.06,.16,.05),{...iron,tone:.9},move(0,1.45,1.02),...o);add(box(1.86,1.76,.05,.02),{...iron,tone:.72},move(0,1.45,1.11),...o);for(let i=0;i<20;i++){const q=i/20*4,s=floor(q),f=(q-s)*2-1,[x,y]=[[f,1],[1,-f],[-f,-1],[-1,f]][s];add(ball(.05,10),steel,move(x*1.01,1.45+y*.96,1.12),...o);}
    for(const y of[2.05,.85])add(cyl(.09,.36,14),steel,move(-1.14,y-.18,1.08),...o);
    add(cyl(.42,.1,48),brass,rx(PI/2),move(.42,1.78,1.12),...o);add(cyl(.3,.12,48),{...m(BLUE,.2,{spec:.5}),tex:(t,u,v)=>t},rx(PI/2),move(.42,1.78,1.18),...o);for(let i=0;i<20;i++){const a=i/20*TAU;add(box(.018,i%5?.06:.1,.02),m(BLUE,.1,{edge:0}),move(0,.36,0),rz(a),move(.42,1.78,1.23),...o);}add(cyl(.12,.14,24),brass,rx(PI/2),move(.42,1.78,1.28),...o);add(box(.03,.16,.03),red,move(.42,1.96,1.31),...o);
    const sp=join([0,1,2,3,4].map(i=>rod([0,0,0],[.5*cos(i/5*TAU),.5*sin(i/5*TAU),0],.045,10))),kn=join([0,1,2,3,4].map(i=>bend(ball(.085,14),move(.52*cos(i/5*TAU),.52*sin(i/5*TAU),0)))),hb=bend(cyl(.13,.3,24),rx(PI/2));go(S,12,t=>{const w=[rz(.3+2.2*sin(t*.45)+.5*sin(t*1.3)),move(-.36,1.05,1.3)];return[[sp,steel,...w,...o],[kn,red,...w,...o],[hb,brass,move(-.36,1.05,1.1),...o]];});
    if(S.wide)for(let i=0;i<30;i++){const s=i%2?1:-1,x=s*(2.7+(i>>1)*.42);if(abs(x)>S.half+.5)continue;const y=.5+.32*pow((abs(x)-4.7)/2,2);add(tube([...Array(26)].map((_,j)=>{const a=j/26*TAU;return[.31*cos(a),.17*sin(a),0];}),.06,8,{closed:true}),steel,rx((i>>1)%2?PI/2:.0),move(x,y,.2));}
  },{to:[0,1.42,0]}];
  // Two ends of a line, and no line.
  T['we-never-met']=['green',(S,add)=>{
    const d=S.wide?min(S.half*.5,3.4):.92,can=(s,ink)=>{const o=[rz(-PI/2*s),ry(-s*.42),move(s*d,1.0,0)],r=.62;add(lathe([[0,0],[r-.02,0],[r,.03],[r,.2],[r-.03,.24],[r,.28],[r,.52],[r-.03,.56],[r,.6],[r,.84],[r-.03,.88],[r,.92],[r,1.12],[r+.03,1.15],[r-.03,1.16],[r-.06,1.12],[r-.06,.06],[0,.06]],56),{...m(ink,.66,{spec:.6,shine:.22,tight:22}),ink:(u,v)=>v>.32&&v<.52?AMBER:ink,tex:(t,u,v)=>v>.8?t*.4:t},...o);
      const y=.36;add(box(.9,.1,.7,.03),m(GREEN,.5),move(s*(d+.55),.05,.2));add(cyl(.12,.34,14),m(GREEN,.6),move(s*(d+.55),.08,.2));};
    can(-1,RED);can(1,BLUE);const str=m(BLUE,.35,{edge:.5,tex:(t,u,v)=>t*(.7+.6*abs(sin(u*TAU+v*90)))}),gap=S.wide?.7:.16;
    for(const s of[-1,1]){const x0=s*(d-.05),x1=s*gap,e=[[x0,1.0,.0],[mix(x0,x1,.3),.62,.1],[mix(x0,x1,.62),.2,.22],[mix(x0,x1,.85),.06,.4],[x1,.05,.45+.1*s]];add(tube(curve(e,9),.036,7),str);for(let i=0;i<4;i++)add(tube(curve([[x1,.05,.45+.1*s,.018],[x1-s*.12,.07+.05*i*.4,.45+.1*s+(i-1.5)*.05,.012],[x1-s*.24,.06+.08*i*.5,.45+.1*s+(i-1.5)*.12,.004]],4),null,5),m(BLUE,.35));}
    if(S.wide)meadow(S,add,d+2.0,0,.8);
  },{to:[0,.92,0],lens:4.9,flex:700}];

  // Any essay written after these gets a pot of flowers of its own, planted from its name.
  const hash=s=>{let n=7;for(const ch of String(s))n=(n*31+ch.charCodeAt(0))>>>0;return n%99991+1;};
  const pot=slug=>{const n=hash(slug),R=(i)=>rnd(i,n,5),inks=[RED,BLUE,AMBER,PINK],c=i=>inks[(i+n)%4],tint=['amber','green','blue','pink','red'][n%5];return[tint,(S,add)=>{
    const vase=[[[.02,0],[.55,0],[.8,.35],[.74,.8],[.42,1.08],[.36,1.22],[.46,1.32],[.4,1.32],[.3,1.2]],[[.02,0],[.62,0],[.7,.1],[.92,1.0],[1.02,1.05],[1.0,1.25],[.9,1.25],[.84,1.08]],[[.02,0],[.42,0],[.5,.1],[.95,.5],[.98,.8],[.7,1.1],[.6,1.22],[.66,1.3],[.56,1.3],[.5,1.18]]][n%3],w=n%7;
    add(lathe(curve(vase,6),52),m(c(1),.62,{spec:.5,shine:.12,tex:(t,u,v,X,Y)=>(w%2?abs(((u*12)%1)-.5)<.12+.1*sin(Y*5):abs(((Y*5)%1)-.5)<.14)?t*1.5:t}));
    const k=3+n%3;for(let i=0;i<k;i++){const a=(i-(k-1)/2)*(.46-.03*k)+(R(i)-.5)*.12,h=1.0+.62*R(i+9)+(i===(k>>1)?.3:0),x=sin(a)*h*1.05,y=1.2+cos(a)*h,z=.12*(i%2?1:-1);add(tube(curve([[x*.12,1.05,0],[x*.55,mix(1.2,y,.55),z*.5],[x,y,z]],6),.045,8),m(GREEN,.6));leaf(add,.5+.2*R(i+20),x>0?.5:2.6,move(x*.5,mix(1.2,y,.5),z+.05));
      const ink=c(i+(i?2:0)),kd=floor(3*R(i+30));if(kd===1)rose(add,ink,.5,rx(.4),rz(-a),move(x,y,z));else bloom(add,ink,ink===AMBER?RED:AMBER,6+floor(5*R(i+40)),size(.44+.16*R(i+50)),rx(-.12),rz(-a),move(x,y+.05,z+.1));}
    if(S.wide)meadow(S,add,1.9,.1);
  },{to:[0,1.62,0],lens:4.2}];};


  // ---- pictures inside the essays: small, on the bare page ------------------------------------------------------------------
  const inset={flex:600,lens:4.6,to:[0,1.4,0]};
  // A fixed image of yourself, and what it can't hold.
  T['figure:frame']=['',(S,add)=>{
    const gold=m(AMBER,.78,{shine:.25,spec:.6}),o=[ry(-.34),rx(-.07),move(-.35,0,0)],w=2.3,h=2.7,y=1.5;
    for(const s of[-1,1]){add(box(.3,h+.3,.24,.06),gold,move(s*w/2,y,0),...o);add(box(w+.3,.3,.24,.06),gold,move(0,y+s*h/2,0),...o);add(box(.07,h-.02,.3,.02),m(RED,.6),move(s*(w/2-.16),y,0),...o);add(box(w-.3,.07,.3,.02),m(RED,.6),move(0,y+s*(h/2-.16),0),...o);for(const q of[-1,1])add(ball(.2,20),gold,move(s*w/2,y+q*h/2,.04),...o);}
    add(rod([0,2.6,-.1],[0,.02,-1.2],.06),m(AMBER,.45),...o);
    const wing=(k,c)=>grid(40,14,(u,v)=>{const a=u*TAU,q=v*k*(.62+.3*cos(a-.7)+.16*cos(2*a-1.2));return[.02+q*cos(a)*.8+k*.42*v,q*sin(a)+k*.2*v,.03*sin(v*3)];},{loopU:true}),spots=c=>m(c,.74,{tex:(t,u,v)=>t*(v>.84?.35:abs(v-.55)<.09?1.4:1)});
    const fly=(x,y,z,k,c,t,turn)=>[1,-1].flatMap(s=>[[wing(k,c),spots(c),size(s,1,1),ry(-s*t),rz(turn),move(x,y,z)],[wing(k*.68,c),spots(c===RED?AMBER:PINK),rz(-1.25),size(s,1,1),ry(-s*t),rz(turn),move(x,y,z)]]).concat([[tube([[0,-.3*k,0,.03],[0,.1,0,.05],[0,.42*k,0,.03]],null,8),m(BLUE,.2),rz(turn),move(x,y,z)]]);
    const all=[[.55,1.85,.75,.78,RED,.5,-.5],[1.75,2.6,.7,.55,BLUE,.75,-.75],[2.45,1.55,.5,.42,AMBER,.6,-.35]];
    go(S,14,t=>all.flatMap(([x,y,z,k,c,f,a],i)=>fly(x,y+.06*sin(t*1.7+i*2),z,k,c,f+.42*sin(t*7+i*1.9),a)));
  },{...inset,to:[.55,1.5,0],lens:4.4,still:2.2}];
  // Shaped by everything that ever touched you: one small tree, every leaf from somewhere else.
  T['figure:tree']=['',(S,add)=>{
    add(lathe([[0,0],[.62,0],[.66,.04],[.84,.62],[.94,.64],[.95,.8],[.82,.82],[.78,.7],[0,.68]],48),m(BLUE,.62,{spec:.35,tex:(t,u,v,X,Y)=>Y>.24&&Y<.42?t*(((u*16)%1)<.5?1.5:.9):t}));add(ball(1,24),m(AMBER,.35,{tex:(t,u,v,X,Y,Z)=>t*(.6+rnd(X*14,Z*14))}),size(.8,.08,.8),move(0,.72,0));
    const bark=m(AMBER,.46,{tex:(t,u,v)=>t*(.7+.5*abs(sin(u*TAU*3+v*9)))}),tips=[];
    add(tube(curve([[0,.7,0,.17],[.12,1.1,0,.14],[-.06,1.55,0,.115],[.05,1.95,0,.09]],8),null,14),bark);
    for(const[a,b,l,y]of[[-1.0,.2,1.25,1.35],[1.05,.1,1.3,1.5],[-.5,-.3,1.2,1.85],[.55,.3,1.25,1.9],[.02,-.1,1.15,1.95]]){const x1=sin(a)*l*.95,y1=y+cos(a)*l*.72+.1;add(tube(curve([[0,y,0,.075],[x1*.45,y+(y1-y)*.32,b*.5,.05],[x1,y1,b,.022]],7),null,9),bark);tips.push([x1,y1,b,a],[x1*.62,y+(y1-y)*.52,b*.7,a]);}
    const inks=[RED,GREEN,AMBER,BLUE,PINK],one=petal(.46,.4,.2,1.6),two=petal(.85,.3,.2,2.6),three=petal(.26,.5,.15,1.4);
    tips.forEach(([x,y,z,a],i)=>{const n=i%2?8:15;for(let j=0;j<n;j++){const q=rnd(i,j,1)*TAU,r=.08+.34*sqrt(rnd(i,j,2))*(i%2?.7:1),c=inks[(i*2+j)%5],k=.36+.12*rnd(i,j,4);add([one,two,three][(i+j)%3],m(c,c===AMBER?.86:.74,{tex:(t,u,v)=>t*(abs(u-.5)<.05?.6:1)}),size(k),rx(-.35+rnd(i,j,5)*.35),rz(q),move(x+r*cos(q),y+r*sin(q),z+.12+.3*rnd(i,j,3)));}});
    for(const[x,z,c,a]of[[1.45,.5,RED,.4],[-1.4,.6,BLUE,2.4],[1.9,-.1,AMBER,1.3]])add(one,m(c,.75),size(.42),rx(-1.35),ry(a),move(x,.05,z));
  },{...inset,to:[0,1.62,0],lens:4.1}];
  // No centre to uncover: an onion, opened, and it is rings all the way in.
  T['figure:onion']=['',(S,add)=>{
    const skin=m(AMBER,.72,{spec:.4,rim:.2,tex:(t,u,v)=>t*(.78+.34*pow(abs(cos(u*TAU*9)),2))}),prof=curve([[.12,0],[.7,.12],[1.02,.62],[.98,1.08],[.6,1.5],[.2,1.78],[.1,2.1],[.04,2.34]],8);
    add(lathe(prof,64),skin,rz(-.05),move(-1.35,.02,-.5));for(let i=0;i<9;i++)add(tube([[-1.35+.1*cos(i),.03,-.45,.02],[-1.35+.35*cos(i*.7),.0,-.45+.35*sin(i*.7),.006]],null,5),m(AMBER,.4));
    for(let i=0;i<4;i++)add(tube(curve([[-1.24,2.25,-.5,.05],[-1.24+(i-1.5)*.1,2.6,-.5,.04],[-1.24+(i-1.5)*.3,2.95+.1*(i%2),-.5,.008]],5),null,7),m(GREEN,.6));
    const o=[rx(-.32),ry(-.28),move(1.05,1.03,.35)],W=(x,y)=>{const a=Math.atan2(y,x);return 1.03+.05*cos(a*2)+.2*pow(max(0,sin(a)),14);};
    const disc=grid(120,40,(u,v)=>{const a=u*TAU,r=v*W(cos(a),sin(a));return[r*cos(a),r*sin(a),0];},{loopU:true});
    add(disc,{...m(PINK,1),ink:(u,v)=>v>.955?AMBER:v<.12?BLUE:PINK,tex:(t,u,v)=>v>.955?.7:v<.12?1.06:t*([.99,.86,.72,.56,.41,.27].some(r=>abs(v-r)<.018)?.45:1.0+.08*cos(v*50))},...o);
    add(grid(72,24,(u,v)=>{const a=u*TAU,q=v*PI/2,r=cos(q)*W(cos(a),sin(a));return[r*cos(a),r*sin(a),-.98*sin(q)];},{loopU:true}),skin,...o);
    for(const[x,z,a,k]of[[2.55,.75,.3,.62],[-.1,1.3,1.9,.5],[-2.75,.4,2.7,.5]])add(grid(18,12,(u,v)=>{const b=(u-.5)*1.7,h=(v-.5)*1.3*cos((u-.5)*2.6);return[sin(b),.34*cos(b)-.2,h];}),{...skin,tex:(t,u,v)=>t*(.75+.35*abs(sin(v*30)))},size(k),ry(a),move(x,.13,z));
  },{...inset,to:[0,1.25,0],eye:[0,2.4,9.4],lens:4.5}];
  // Threads loosening: the ball was only ever the winding.
  T['figure:yarn']=['',(S,add)=>{
    const wool=(c,t=.72)=>m(c,t,{spec:.08,tex:(q,u,v)=>q*(.72+.4*abs(sin(v*260+u*TAU)))}),wind=(R,c,n,at)=>{add(ball(R*.985,40),wool(c,.56),rx(.6),...at);for(let k=0;k<n;k++){const ax=[rx(rnd(k,1)*PI),ry(rnd(k,2)*PI),rz(rnd(k,3)*PI)],off=(rnd(k,4)-.5)*.9*R,q=sqrt(R*R-off*off);add(bend(ring(q,.052,7,56),move(0,0,off)),wool(c,.66+.16*rnd(k,5)),...ax,...at);}};
    wind(1.12,RED,72,[move(-.95,1.12,0)]);wind(.62,BLUE,44,[move(1.25,.62,-.75)]);
    const line=curve([[-.2,.3,.95,.052],[.35,.06,1.35,.052],[1.1,.06,1.2,.052],[1.75,.06,.55,.052],[2.35,.06,.75,.052],[2.3,.06,1.35,.052],[1.75,.06,1.25,.052],[1.95,.3,.75,.052],[2.75,.75,.3,.05],[3.05,1.4,.1,.045],[2.7,1.85,0,.04],[2.4,1.6,0,.036],[2.75,1.3,0,.03],[3.35,1.6,0,.022],[3.75,2.15,0,.01]],12);add(tube(line,null,8),wool(RED,.74));
    const nd=[rz(.62),move(-.95,1.25,.1)];add(tube([[0,-1.75,0,.05],[0,1.55,0,.05]],null,10),m(AMBER,.8,{spec:.5}),...nd);add(ball(.13,16),m(AMBER,.7,{spec:.5}),move(0,1.6,0),...nd);const n2=[rz(-.5),move(-.95,1.2,-.35)];add(tube([[0,-1.7,0,.05],[0,1.6,0,.05]],null,10),m(AMBER,.8,{spec:.5}),...n2);add(ball(.13,16),m(AMBER,.7,{spec:.5}),move(0,1.65,0),...n2);
  },{...inset,to:[.55,1.25,0],lens:4.3}];
  // Unity: many different pencils, one string.
  T['figure:pencils']=['',(S,add)=>{
    const inks=[RED,AMBER,BLUE,GREEN,PINK,BLUE,RED,AMBER,GREEN],hex=a=>1-.05*abs(cos(a*3));
    inks.forEach((c,i)=>{const a=i/9*TAU+.3,r=i<7?.36:.1,L=1.9+.75*rnd(i,2),q=i<7?a*9/7:a,sx=(rnd(i,3)-.5)*.34+.42*cos(q)*r,sz=.4*sin(q)*r,o=[move(0,-1.25,0),rz(-sx*1.25),rx(sz*1.2),move(r*cos(q),1.28,r*sin(q))];
      add(lathe([[.15,0],[.15,L]],24,{flute:hex}),m(c,.7,{spec:.4,tex:(t,u,v)=>t*(((u*6)%1)<.08?.7:1)}),...o);add(lathe([[.15,L],[.05,L+.32]],24,{flute:hex}),m(AMBER,1.0),...o);add(lathe([[.052,L+.31],[.004,L+.46]],12),m(c,.45),...o);add(cyl(.15,.07,20,.01),m(c,.4),...o);});
    for(const y of[1.17,1.26,1.35])add(bend(ring(.56,.05,8,60),rx(PI/2)),m(AMBER,.95,{tex:(t,u,v)=>t*(.7+.45*abs(sin(v*120+u*TAU)))}),rz(.02),move(0,y,0));
    for(const s of[-1,1]){add(tube(curve([[0,1.26,.58,.045],[s*.36,1.6,.72,.045],[s*.66,1.42,.72,.045],[s*.4,1.18,.68,.045],[0,1.26,.6,.045]],8),null,8),m(AMBER,.95));add(tube(curve([[0,1.24,.6,.045],[s*.22,.9,.75,.045],[s*.36,.5,.72,.04]],6),null,8),m(AMBER,.95));}
    add(ball(.1,14),m(AMBER,.85),move(0,1.26,.62));
    for(const[x,z,a,c]of[[2.15,.5,.35,GREEN],[-2.2,.4,2.75,RED]]){const o=[rz(-PI/2),ry(a),move(x,.15,z)];add(lathe([[.15,-.9],[.15,.7]],24,{flute:hex}),m(c,.7,{spec:.4}),...o);add(lathe([[.15,.7],[.05,1.02]],24,{flute:hex}),m(AMBER,1.0),...o);add(lathe([[.052,1.01],[.004,1.16]],12),m(c,.45),...o);add(cyl(.15,.02,20,.004),m(c,.4),move(0,-.92,0),...o);}
  },{...inset,to:[0,1.55,0],lens:4.2}];
  // The good one and the bad one: only the masks have met.
  T['figure:masks']=['',(S,add)=>{
    const eye=(x,y,s)=>hypot((x-s*.36)/.2,(y-.2)/.12)<1,mouth=(x,y,up)=>{const q=x/.46;if(abs(q)>1)return false;const c=-.42+(up?1:-1)*.2*(q*q-.5);return abs(y-c)<.085*sqrt(1-q*q)+.02;};
    const face=(up,c,c2)=>{const f=(u,v)=>{const a=u*TAU,r=sin(v*PI/2),x=.86*r*cos(a),y=(1.08+(sin(a)<0?.1:0))*r*sin(a);return[x,y,.5*cos(v*PI/2)+.16*Math.exp(-pow(x/.12,2)-pow((y+.02)/.26,2))];};
      return[grid(120,60,f,{loopU:true}),{...m(c,.8,{spec:.45,rim:.2}),hole:(u,v)=>{const[x,y]=f(u,v);return eye(x,y,1)||eye(x,y,-1)||mouth(x,y,up);},ink:(u,v)=>{const[x,y]=f(u,v);return hypot(x-.5,y+.12)<.15||hypot(x+.5,y+.12)<.15||(abs(hypot((abs(x)-.36)/.27,(y-.44)/.12)-1)<.22&&y>.44)?c2:c;},tex:(t,u,v)=>v>.95?t*.6:t}];};
    const stick=m(AMBER,.72,{spec:.3});
    for(const[s,up,c,c2]of[[-1,true,AMBER,RED],[1,false,BLUE,PINK]]){const o=[ry(-s*-.62),rz(-s*.06),move(s*1.28,2.05,0)];const[g,mt]=face(up,c,c2);add(g,mt,...o);add(rod([-s*.0,-.95,.05],[s*.12,-2.02,.1],.055),stick,...o);
      for(let i=0;i<3;i++)add(tube(curve([[s*.72,.42,0,.05],[s*(1.0+.1*i),.35-.2*i,-.1,.045],[s*(1.02+.16*i),-.25-.22*i,-.05,.04],[s*(1.2+.1*i),-.75-.2*i,-.1,.012]],7),null,7),m([RED,PINK,AMBER][(i+(s>0?1:0))%3],.7),...o);}
  },{...inset,to:[0,1.62,0],eye:[0,2.2,9.4],lens:4.3}];
  // Trust, not security: the bridge has gaps, and somebody is already walking.
  T['figure:bridge']=['',(S,add)=>{
    const rock=m(BLUE,.66,{spec:.08,tex:(t,u,v,X,Y,Z)=>t*(.72+.42*noise(X*3,Y*7+Z*2,4))}),grass=m(GREEN,.7,{tex:(t,u,v,X,Y,Z)=>t*(.82+.3*noise(X*9,Z*9,3))}),wood=m(AMBER,.8,{tex:(t,u,v,X)=>t*(.8+.3*noise(X*30,v*4,2))}),rope=m(AMBER,.55),R=1.75,Y=1.62,dip=x=>Y-.42*(1-pow(x/R,2));
    for(const s of[-1,1]){const o=[];for(let i=0;i<30;i++){const a=i/30*TAU,r=1+.16*noise(cos(a)*2+s*5,sin(a)*2,3);o.push([.92*r*cos(a),.72*r*sin(a)]);}
      add(bend(lathe([[.52,-1.0],[.66,-.4],[.72,.3],[.86,1.0],[.94,1.5],[.0,1.52]],40,{flute:a=>1+.09*sin(a*3+s)+.06*sin(a*7)}),size(1,1,.85)),rock,move(s*2.6,0,0));add(bend(slab(o,.16,.06),rx(-PI/2)),grass,move(s*2.6,Y-.06,0));
      for(const z of[-.42,.42])add(rod([s*R,Y-.1,z],[s*(R+.02),Y+.78,z],.06),wood);tuft2(add,s*2.75,Y,.35,.34);tuft2(add,s*3.15,Y,-.1,.26);}
    for(const z of[-.42,.42]){const top=[...Array(21)].map((_,i)=>{const x=(i/10-1)*R;return[x,dip(x)+.68-.1*(1-pow(x/R,2)),z];});add(tube(top,.028,7),rope);add(tube(top.map(([x])=>[x,dip(x)-.03,z*.9]),.028,7),rope);for(let i=2;i<20;i+=3)add(rod([top[i][0],dip(top[i][0]),z*.95],top[i],.014,5),rope);}
    for(let i=0;i<13;i++){if(i===7||i===8||i===10)continue;const x=(i/6-1)*R*.96;add(box(.2,.06,.86,.015),wood,rz(i===4?.12:.24*x/R),move(x,dip(x),0));}
    add(box(.2,.06,.86,.015),wood,rz(.9),ry(.4),move(.55,.12,.25));
    add(person({armL:1.25,armR:-1.0,bendL:.2,bendR:.2,hip:.32,knee:.25}),m(RED,.66,{rim:.3,spec:.4}),size(.62),ry(PI/2-.2),move(-.02,dip(-.02)+.03,0));
  },{...inset,to:[0,1.35,0],eye:[-1.1,2.9,9.4],lens:4.05,ground:null}];

  const cache=new Map();
  // 'cover:slug:mood' or 'figure:name' to a scene for the press
  P.thing=name=>{let s=cache.get(name);if(s)return s;const[kind,seed]=name.split(':'),d=T[kind==='cover'?seed:seed?kind+':'+seed:kind]||pot(seed||name),[tint,make,o={}]=d;
    cache.set(name,s={w:600,h:600,flex:o.flex||600,tint,still:o.still??3.6,build(S){
      const lens=o.lens||4.7,eye=o.eye||[0,3.1,9.4],to=o.to||[0,1.42,0];S.cam={eye,to,lens,shift:[0,0]};const dist=hypot(eye[0]-to[0],eye[1]-to[1],eye[2]-to[2]);
      S.half=S.w/2/(lens*S.h/2)*dist;S.wide=S.w>1300;S.light=o.light||[-.5,.9,.7];S.reach=o.reach||max(3.4,min(8,S.half+.4));S.shadow=S.wide?1100:min(900,max(420,S.h*S.k*2|0));S.ao=.42;S.ground=o.ground===undefined?0:o.ground;S.grain=o.grain??.07;S.edge=.6;S.ambient=.34;
      S.groundInk={blue:BLUE,red:RED,green:GREEN,amber:AMBER,pink:PINK}[tint]||BLUE;make(S,(...a)=>S.add(...a));
    }});return s;};
  P.things=Object.keys(T);
})(globalThis);
