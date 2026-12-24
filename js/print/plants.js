// The garden, as solids: stems, leaves, petals, grass and pieces of code, built from a list of strokes and lit by the
// press. A list comes from js/code-art.js, in page pixels; each plant is one small picture of its own, so it can bend.
(({InkPress:P})=>{
  const {clamp,mix,step,rnd,noise,curve,tube,lathe,grid,join,bend,ball,rx,ry,rz,move,size,place,TAU,PI}=P.K,{sin,cos,abs,pow,sqrt,atan2,max,min,hypot,floor}=Math;
  const INK={navy:0,red:1,green:2,ochre:3,pink:4};
  // round clay for letters and brackets, waxy for leaves and petals
  const clay=ink=>({ink,tone:ink===3?.74:ink===1?.66:.6,spec:.42,tight:16,rim:.16,shine:.1});
  const wax=(ink,tone,tex)=>({ink,tone,spec:.2,tight:10,rim:.1,tex});
  // a bar with softened square edges, swept along a line and closed at both ends
  function bar(p,depth,n=4.5,cap=.3) {
    const N=p.length,T=p.map((_,i)=>P.K.unit(P.K.sub(p[min(N-1,i+1)],p[max(0,i-1)]))),rows=[],end=(i,s)=>[1,.72,.4,.12].forEach(h=>rows.push([i,s*p[i][3]*cap*sin(h*PI/2),pow(cos(h*PI/2),.35)*(h===1?0:1)]));
    end(0,-1);for(let i=0;i<N;i++)rows.push([i,0,1]);const tail=rows.length;end(N-1,1);const back=rows.splice(tail).reverse();rows.push(...back);
    return grid(36,rows.length-1,(u,v)=>{const[i,off,k]=rows[Math.round(v*(rows.length-1))],a=u*TAU,q=p[i][3]*k,c=cos(a),e=sin(a),m=q/pow(pow(abs(c),n)+pow(abs(e),n),1/n),t=T[i];return[p[i][0]+t[0]*off-t[1]*e*m,p[i][1]+t[1]*off+t[0]*e*m,p[i][2]+c*m*depth];},{loopU:true});
  }
  const flat=k=>a=>1/sqrt(pow(cos(a)/k,2)+pow(sin(a),2));
  // one blade of a leaf or a petal: along +x from 0 to 1, folded along its middle, its tip turning back
  const blade=(w,bow,fold,lift,pt=1.5)=>grid(8,16,(u,v)=>{const q=(u-.5)*2,wide=w*pow(sin(PI*pow(clamp(v*.97+.015),.72)),1/pt)*.5;return[v,bow*sin(PI*v)*.9+q*wide,fold*abs(q)*wide*1.6+lift*(v-v*v*1.15)];});
  const KIND={
    // a tapering round stroke, or a flat one
    brush(S,o,T,k,z){const n=o.p.length,p=o.p.map(([x,y],i)=>{const[X,Y]=T(x,y);return[X,Y,z+(o.z||0)*k,max(.012,o.r[i]*k)];});if(n<2)return;S.add(o.bar?bar(p,o.bar,o.q):tube(p,null,o.w*k>.5?20:10,{shape:flat(o.flat||.8)}),clay(INK[o.c]));},
    leaf(S,o,T,k,z){const[X,Y]=T(o.x,o.y),a=T.turn(o.a),ink=INK[o.c],L=o.L*k,m=T.flip,vein=(t,u,v)=>{const q=abs(u-.5);return q<.045?t*.5:t*(.86+.24*step(.35,.65,abs(((v*7+q*5)%1)-.5)*2));};
      S.add(blade(o.fat*1.12,o.bend*m,.5,.16),wax(ink,o.wing?(ink===3?.66:.56):ink===3?.86:.76,o.c==='green'?vein:(t,u,v)=>t*(.8+.34*v)*(abs(u-.5)<.05&&v<.7?.7:1)),size(L),rx(-.18),rz(a),move(X,Y,z+.1+(o.n%7)*.03));},
    dot(S,o,T,k,z){const[X,Y]=T(o.x,o.y);S.add(ball(o.r*k,22),clay(INK[o.c]),move(X,Y,z+o.r*k*.5));},
    daisy(S,o,T,k,z){const[X,Y]=T(o.x,o.y),r=o.r*k,ink=INK[o.c],mid=INK[o.mid],n=o.n,p=wax(ink,ink===3?.88:.8,(t,u,v)=>t*(.62+.46*step(.05,.75,v))*(abs(u-.5)<.05&&v<.8?.78:1));
      const at=[rx(-.22),ry(.14),move(X,Y,z+.35)],ring=(m,L,w,dz,off,up)=>{for(let i=0;i<m;i++){const a=o.s*1.7+(i+off)/m*TAU;S.add(blade(w,.04,.3,up,2.3),p,size(r*L),move(r*.12,0,0),rz(a),move(0,0,dz+(i%2)*.02),...at);}};
      ring(n,.92,min(.74,4/n),0,0,.2);if(o.r>=9)ring(n,.62,min(.64,3.3/n),.09*r,.5,.3);
      S.add(ball(1,26),{...clay(mid),tex:(t,u,v)=>o.r<9?t:t*(.74+.5*step(.2,.75,abs(sin(u*TAU*9))*abs(sin(v*PI*9))))},size(r*.3,r*.3,r*.2),move(0,0,.13*r),...at);},
    tulip(S,o,T,k,z){const[X,Y]=T(o.x,o.y),r=o.r*k,ink=INK[o.c],mat=wax(ink,ink===3?.86:.74,(t,u,v)=>t*(.72+.34*v)*(abs(u-.5)<.04?.72:1));
      const cup=(a,h,w)=>grid(10,14,(u,v)=>{const q=(u-.5)*2,s=a+q*w*pow(sin(PI*pow(clamp(v*.94+.03),.62)),.8),R=r*(.2+.62*sin(PI*pow(v,.7)*.86));return[R*sin(s),v*r*h,R*cos(s)];});
      for(const[a,h,w]of[[PI*.72,1.5,.8],[-PI*.72,1.5,.8],[PI,1.42,.8],[.95,1.44,.78],[-.95,1.44,.78],[0,1.62,.74]])S.add(cup(a,h,w),mat,rx(.16),rz(o.t||0),move(X,Y,z+.4));
      S.add(ball(r*.28,12),wax(2,.7),move(X,Y+r*.02,z+.4));},
    blade(S,o,T,k,z){const p=o.p.map(([x,y],i)=>{const[X,Y]=T(x,y);return[X,Y,z+o.d*k,max(.008,o.r[i]*k)];});S.add(tube(p,null,6,{shape:flat(.6),cap:false}),wax(2,.5+.34*o.t));},
  };
  // A sprite is {list,x0,y0,w,h,u}: strokes, the corner and size of its box in page pixels, and pixels to one unit.
  P.sprite=d=>({w:d.w,h:d.h,build(S){
    const{x0,y0,w,h,u}=d,D=15;
    S.cam={eye:[0,0,D],to:[0,0,0],lens:2*u*D/w,shift:[0,0]};S.light=[-.55,.85,.75];S.reach=max(w,h)/u*.75;S.shadow=min(700,max(160,max(w,h)*2|0));S.soft=1.2;S.ao=.4;S.ambient=.36;S.key=.8;S.grain=.07;S.edge=.55;S.sweep=0;
    // seen a little from above: what stands nearer slides down, so tops and edges show
    const lean=[1,0,-.16,0,0,1,-.3,0,0,0,1,0],add=S.add;S.add=(m,mat,...ops)=>add(m,mat,...ops,lean);
    d.list.forEach((o,i)=>{const m=o.m,k=sqrt(abs(m[0]*m[3]-m[1]*m[2]))/u,flip=m[0]*m[3]-m[1]*m[2]<0?-1:1;
      const T=(x,y)=>[(m[0]*x+m[2]*y+m[4]-x0-w/2)/u,-(m[1]*x+m[3]*y+m[5]-y0-h/2)/u];T.turn=a=>-atan2(m[1]*cos(a)+m[3]*sin(a),m[0]*cos(a)+m[2]*sin(a));T.flip=-flip;
      KIND[o.k](S,o,T,k,(o.layer||0)*.32);});
  }});
})(globalThis);
