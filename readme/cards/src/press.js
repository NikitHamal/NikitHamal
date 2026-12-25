// Ink press: the small software renderer behind the Consica Labs plates, here for the art on this site.
// Scenes are built from curves and solids in code, lit once, then printed as an
// ordered dither in a few inks. No image files, no WebGL, no canvas read-back
// of anything that is not type set by the page itself.
(root => {
  'use strict';
  const {sin,cos,abs,sqrt,PI,min,max,floor,ceil,round}=Math,TAU=PI*2;
  const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
  const step=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
  const rnd=(x,y=0,s=0)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,1274126177);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>15)>>>0)/4294967296;};
  const noise=(x,y,s=0)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(rnd(i,j,s),rnd(i+1,j,s),a),mix(rnd(i,j+1,s),rnd(i+1,j+1,s),a),b)*2-1;};
  const fbm=(x,y,s=0,n=4)=>{let v=0,a=.5;for(let i=0;i<n;i++){v+=a*noise(x,y,s+i);x=x*2.03+7.1;y=y*2.03-3.7;a*=.5;}return v;};
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>{const l=sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
  const B4=new Float32Array([0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16));
  const AO12_R=new Float32Array(12);for(let j=0;j<12;j++)AO12_R[j]=sqrt((j+.5)/12);
  const AO8_R=new Float32Array(8);for(let j=0;j<8;j++)AO8_R[j]=sqrt((j+.5)/8);
  // Every soft edge here is a handful of jittered samples: an angle (j + chance) * turn, for a fixed j. The fixed part is
  // looked up and the rest, a small angle either side of nought, is a short series good to about 1e-11: the same dots as
  // Math.sin and Math.cos, several times sooner.
  const spokes=(n,turn,first=0)=>{const c=new Float64Array(n),s=new Float64Array(n),h=new Int32Array(n);for(let j=0;j<n;j++){const a=(j+.5)*turn;c[j]=cos(a);s[j]=sin(a);h[j]=Math.imul(j+first,1274126177);}return{c,s,h};};
  const AO12=spokes(12,2.4),AO8=spokes(8,2.4,9),SOFT=spokes(4,1.571),SOFT_Y=Int32Array.from([0,1,2,3],j=>Math.imul(j,668265263)),SOFT_A=Math.imul(5,1274126177),SOFT_R=Math.imul(6,1274126177);
  const chance=h=>{h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>15)>>>0)/4294967296;};
  const sinS=q=>{const w=q*q;return q*(1+w*(-1/6+w*(1/120+w*(-1/5040+w*(1/362880+w*(-1/39916800+w*(1/6227020800-w/1307674368000)))))));};
  const cosS=q=>{const w=q*q;return 1+w*(-1/2+w*(1/24+w*(-1/720+w*(1/40320+w*(-1/3628800+w*(1/479001600+w*(-1/87178291200+w/20922789888000)))))));};

  // ---- Placement: 3x4 matrices, written left to right as you would say them.
  const I=[1,0,0,0,0,1,0,0,0,0,1,0];
  const compose=(a,b)=>{const o=[];for(let r=0;r<3;r++)for(let c=0;c<4;c++)o.push(a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c===3?a[r*4+3]:0));return o;};
  const place=(...ops)=>ops.reduce((m,o)=>compose(o,m),I);
  const move=(x,y,z=0)=>[1,0,0,x,0,1,0,y,0,0,1,z];
  const size=(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0];
  const rx=a=>[1,0,0,0,0,cos(a),-sin(a),0,0,sin(a),cos(a),0],ry=a=>[cos(a),0,sin(a),0,0,1,0,0,-sin(a),0,cos(a),0],rz=a=>[cos(a),-sin(a),0,0,sin(a),cos(a),0,0,0,0,1,0];
  // Turn +y to point along d.
  const aim=(d,up=[0,0,1])=>{const y=unit(d);let x=cross(y,up);if(sqrt(x[0]*x[0]+x[1]*x[1]+x[2]*x[2])<1e-4)x=[1,0,0];x=unit(x);const z=cross(x,y);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0];};
  const at=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]];

  // ---- Solids. A mesh is {v:[x,y,z,nx,ny,nz,u,v,...], f:[a,b,c,...]}.
  function grid(nu,nv,fn,{loopU=false,loopV=false}={}) {
    const p=[],v=[],f=[],w=nu+1;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(fn(i/nu,j/nv));
    const g=(i,j)=>{if(loopU)i=(i+nu)%nu;else i=clamp(i,0,nu);if(loopV)j=(j+nv)%nv;else j=clamp(j,0,nv);return p[j*w+i];};
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++) {
      const c=p[j*w+i];let n=cross(sub(g(i+1,j),g(i-1,j)),sub(g(i,j+1),g(i,j-1)));
      if(sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])<1e-9){const e=j<nv/2?1:-1;n=cross(sub(g(i+1,j+e),g(i-1,j+e)),mul(sub(g(i,j+e),c),e));}
      n=unit(n);v.push(c[0],c[1],c[2],n[0],n[1],n[2],i/nu,j/nv);
      if(i<nu&&j<nv){const a=j*w+i;f.push(a,a+1,a+w,a+1,a+w+1,a+w);}
    }
    return{v,f};
  }
  const join=(...ms)=>{const v=[],f=[];for(const m of ms.flat(9)){const o=v.length/8;for(const x of m.v)v.push(x);for(const i of m.f)f.push(i+o);}return{v,f};};
  function bend(m,M) {
    const v=new Array(m.v.length),c=cof(M);
    for(let i=0;i<v.length;i+=8){const a=at(M,[m.v[i],m.v[i+1],m.v[i+2]]),x=m.v[i+3],y=m.v[i+4],z=m.v[i+5],n=unit([c[0]*x+c[1]*y+c[2]*z,c[3]*x+c[4]*y+c[5]*z,c[6]*x+c[7]*y+c[8]*z]);v[i]=a[0];v[i+1]=a[1];v[i+2]=a[2];v[i+3]=n[0];v[i+4]=n[1];v[i+5]=n[2];v[i+6]=m.v[i+6];v[i+7]=m.v[i+7];}
    return{v,f:m.f};
  }
  const cof=m=>[m[5]*m[10]-m[6]*m[9],m[6]*m[8]-m[4]*m[10],m[4]*m[9]-m[5]*m[8],m[2]*m[9]-m[1]*m[10],m[0]*m[10]-m[2]*m[8],m[1]*m[8]-m[0]*m[9],m[1]*m[6]-m[2]*m[5],m[2]*m[4]-m[0]*m[6],m[0]*m[5]-m[1]*m[4]];
  // Break a 2D line wherever it turns sharply, so corners stay crisp.
  function runs(p,closed=false,crease=.6) {
    const o=[];let cur=[];const q=closed?[...p,p[0]]:p,m=q.length;
    const sharp=i=>{const a=q[i===0?(closed?m-2:0):i-1],b=q[i],c=q[i===m-1?(closed?1:m-1):i+1];const x0=b[0]-a[0],x1=b[1]-a[1],y0=c[0]-b[0],y1=c[1]-b[1];const l=sqrt(x0*x0+x1*x1)*sqrt(y0*y0+y1*y1);return l>1e-12&&(x0*y0+x1*y1)/l<cos(crease);};
    for(let i=0;i<m;i++){cur.push(q[i]);if(i>0&&i<m-1&&sharp(i)){o.push(cur);cur=[q[i]];}}
    if(cur.length>1)o.push(cur);return o;
  }
  // Profile [[radius,height],...] spun around y.
  const lathe=(prof,seg=40,{from=0,to=TAU,crease=.6,flute=null}={})=>join(runs(prof,false,crease).map(r=>grid(seg,r.length-1,(u,v)=>{
    const p=r[round(v*(r.length-1))],a=mix(from,to,u),k=flute?flute(a,p):1;return[p[0]*k*cos(a),p[1],-p[0]*k*sin(a)];},{loopU:abs(to-from-TAU)<1e-6})));
  // Smooth curve through points of any dimension.
  function curve(pts,seg=8,closed=false,tight=0) {
    const n=pts.length,out=[],k=(1-tight)/2,last=closed?n:n-1,dim=pts[0].length,g=i=>closed?pts[(i+n)%n]:pts[clamp(i,0,n-1)];
    for(let i=0;i<last;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);for(let s=0;s<seg;s++){const t=s/seg,t2=t*t,t3=t2*t,p=[];for(let q=0;q<dim;q++)p.push((2*t3-3*t2+1)*b[q]+(t3-2*t2+t)*(c[q]-a[q])*k+(3*t2-2*t3)*c[q]+(t3-t2)*(d[q]-b[q])*k);out.push(p);}}
    if(!closed)out.push(pts[n-1].slice());return out;
  }
  // Round tube along [x,y,z,(radius)] points, with a carried frame so it never twists.
  function tube(path,r,seg=10,{closed=false,cap=true,shape=null}={}) {
    const n=path.length,T=[],N=[],B=[];
    for(let i=0;i<n;i++)T.push(unit(sub(path[closed?(i+1)%n:min(n-1,i+1)],path[closed?(i-1+n)%n:max(0,i-1)])));
    let nn=unit(cross(T[0],abs(T[0][1])>.9?[1,0,0]:[0,1,0]));
    for(let i=0;i<n;i++){nn=unit(sub(nn,mul(T[i],dot(nn,T[i]))));N.push(nn);B.push(cross(T[i],nn));}
    const rad=i=>path[i][3]??(typeof r==='function'?r(i/(n-1)):r);
    const m=grid(seg,closed?n:n-1,(u,v)=>{const i=closed?round(v*n)%n:round(v*(n-1)),a=u*TAU,q=rad(i)*(shape?shape(a,v):1);return add(path[i],add(mul(N[i],q*cos(a)),mul(B[i],q*sin(a))));},{loopU:true,loopV:closed});
    if(closed||!cap)return m;
    const caps=[0,n-1].map(i=>{const q=rad(i),d=i?1:-1;return grid(seg,4,(u,v)=>{const a=u*TAU*d,h=v*PI/2;return add(path[i],add(mul(T[i],d*q*.6*sin(h)),add(mul(N[i],q*cos(h)*cos(a)),mul(B[i],q*cos(h)*sin(a)))));},{loopU:true});});
    return join(m,caps);
  }
  const ball=(r=1,s=20)=>grid(s,s/2|0,(u,v)=>{const a=u*TAU,b=(v-.5)*PI;return[r*cos(b)*cos(a),r*sin(b),-r*cos(b)*sin(a)];},{loopU:true});
  function ears(poly) {
    const n=poly.length,ix=[...Array(n).keys()],t=[];let area=0;for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1];}if(area<0)ix.reverse();
    const c=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);let guard=n*n;
    while(ix.length>3&&guard-->0)for(let i=0;i<ix.length;i++){const a=ix[(i+ix.length-1)%ix.length],b=ix[i],d=ix[(i+1)%ix.length],A=poly[a],B=poly[b],D=poly[d];if(c(A,B,D)<=1e-12)continue;
      if(ix.some(k=>k!==a&&k!==b&&k!==d&&c(A,B,poly[k])>=0&&c(B,D,poly[k])>=0&&c(D,A,poly[k])>=0))continue;t.push(a,b,d);ix.splice(i,1);break;}
    if(ix.length===3)t.push(...ix);return t;
  }
  // Flat shape pushed out along z with a small bevel.
  function slab(poly,depth,bevel=0) {
    let A=0;const n=poly.length;for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1];}if(A<0)poly=[...poly].reverse();
    const inset=poly.map((p,i)=>{const a=poly[(i+n-1)%n],b=poly[(i+1)%n],u0=p[0]-a[0],u1=p[1]-a[1],w0=b[0]-p[0],w1=b[1]-p[1],lu=sqrt(u0*u0+u1*u1)||1,lw=sqrt(w0*w0+w1*w1)||1,m0=-(u1/lu+w1/lw),m1=u0/lu+w0/lw,l=sqrt(m0*m0+m1*m1)||1,k=min(2,2/l);return[p[0]+m0/l*bevel*k,p[1]+m1/l*bevel*k];});
    const h=depth/2,out=[],xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),x0=min(...xs),y0=min(...ys),W=max(...xs)-x0||1,H=max(...ys)-y0||1,tri=ears(inset);
    for(const s of[1,-1]){const v=[];for(const p of inset)v.push(p[0],p[1],s*h,0,0,s,(p[0]-x0)/W,(p[1]-y0)/H);out.push({v,f:tri.slice()});}
    const rs=runs(poly.map((p,i)=>[p[0],p[1],i]),true);
    for(const r of rs){const rings=bevel?[[1,-h],[0,-h+bevel],[0,h-bevel],[1,h]]:[[0,-h],[0,h]];for(let k=0;k<rings.length-1;k++)out.push(grid(r.length-1,1,(u,v)=>{const q=r[round(u*(r.length-1))],[ins,z]=rings[k+v],p=ins?inset[q[2]]:q;return[p[0],p[1],z];}));}
    return join(out);
  }
  const box=(w,h,d,b=0)=>slab([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],d,b);
  const rod=(a,b,r,seg=8)=>tube([a,b],r,seg);

  // ---- Rasteriser ---------------------------------------------------------
  // Screen verts are x, y, q (bigger is nearer). `frag` runs on every visible dot; `into` keeps the dot's place,
  // facing and material instead, without a call for each one.
  function fill(m,M,view,zbuf,W,H,frag,into=null,which=0,hole=null) {
    const n=m.v.length/8,S=new Float32Array(n*3),full=!!(frag||into),P=full?new Float32Array(n*3):null,N=full?new Float32Array(n*3):null,c=cof(M),v=m.v,o=[0,0,0],det=M[0]*c[0]+M[1]*c[1]+M[2]*c[2]<0?-1:1;
    const m0=M[0],m1=M[1],m2=M[2],m3=M[3],m4=M[4],m5=M[5],m6=M[6],m7=M[7],m8=M[8],m9=M[9],m10=M[10],m11=M[11];
    const c0=c[0]*det,c1=c[1]*det,c2=c[2]*det,c3=c[3]*det,c4=c[4]*det,c5=c[5]*det,c6=c[6]*det,c7=c[7]*det,c8=c[8]*det;
    for(let i=0;i<n;i++){
      const k=i*8,x=v[k],y=v[k+1],z=v[k+2],X=m0*x+m1*y+m2*z+m3,Y=m4*x+m5*y+m6*z+m7,Z=m8*x+m9*y+m10*z+m11;
      view(X,Y,Z,o);const i3=i*3;S[i3]=o[0];S[i3+1]=o[1];S[i3+2]=o[2];
      if(full){
        P[i3]=X;P[i3+1]=Y;P[i3+2]=Z;
        const a=v[k+3],b=v[k+4],d=v[k+5];
        N[i3]=c0*a+c1*b+c2*d;N[i3+1]=c3*a+c4*b+c5*d;N[i3+2]=c6*a+c7*b+c8*d;
      }
    }
    const f=m.f;
    for(let t=0;t<f.length;t+=3){
      const a=f[t],b=f[t+1],d=f[t+2],a3=a*3,b3=b*3,d3=d*3;
      const ax=S[a3],ay=S[a3+1],az=S[a3+2],bx=S[b3],by=S[b3+1],bz=S[b3+2],dx=S[d3],dy=S[d3+1],dz=S[d3+2];
      if(!(az>0&&bz>0&&dz>0))continue;
      const e1x=bx-ax,e1y=by-ay,e2x=dx-ax,e2y=dy-ay,area=e1x*e2y-e1y*e2x;
      if(abs(area)<1e-9)continue;
      const k=1/area;
      const x0=max(0,ceil(min(ax,bx,dx)-.5)),x1=min(W-1,floor(max(ax,bx,dx)-.5)),y0=max(0,ceil(min(ay,by,dy)-.5)),y1=min(H-1,floor(max(ay,by,dy)-.5));
      if(x0>x1||y0>y1)continue;
      const dw1x=e2y*k,dw1y=-e2x*k,dw2x=-e1y*k,dw2y=e1x*k;
      const px0=x0+.5-ax,py0=y0+.5-ay;
      let rowW1=px0*dw1x+py0*dw1y,rowW2=px0*dw2x+py0*dw2y;
      if(!full){
        for(let y=y0;y<=y1;y++,rowW1+=dw1y,rowW2+=dw2y){
          let w1=rowW1,w2=rowW2,i=y*W+x0;
          for(let x=x0;x<=x1;x++,i++,w1+=dw1x,w2+=dw2x){
            const w0=1-w1-w2;
            if(w0>=0&&w1>=0&&w2>=0){const q=w0*az+w1*bz+w2*dz;if(q>zbuf[i])zbuf[i]=q;}
          }
        }
        continue;
      }
      const pax=P[a3],pay=P[a3+1],paz=P[a3+2],pbx=P[b3],pby=P[b3+1],pbz=P[b3+2],pdx=P[d3],pdy=P[d3+1],pdz=P[d3+2];
      const nax=N[a3],nay=N[a3+1],naz=N[a3+2],nbx=N[b3],nby=N[b3+1],nbz=N[b3+2],ndx=N[d3],ndy=N[d3+1],ndz=N[d3+2];
      const a8=a*8,b8=b*8,d8=d*8,uax=v[a8+6],vay=v[a8+7],ubx=v[b8+6],vby=v[b8+7],udx=v[d8+6],vdy=v[d8+7];
      if(into){
        const{px,py,pz,nx,ny,nz,uu,vv,id,list=null}=into;
        for(let y=y0;y<=y1;y++,rowW1+=dw1y,rowW2+=dw2y){
          let w1=rowW1,w2=rowW2,i=y*W+x0;
          for(let x=x0;x<=x1;x++,i++,w1+=dw1x,w2+=dw2x){
            const w0=1-w1-w2;
            if(w0<0||w1<0||w2<0)continue;
            const q=w0*az+w1*bz+w2*dz;if(q<=zbuf[i])continue;
            const iq=1/q,A=w0*az*iq,B=w1*bz*iq,D=w2*dz*iq,X=A*pax+B*pbx+D*pdx,Y=A*pay+B*pby+D*pdy,Z=A*paz+B*pbz+D*pdz,u=A*uax+B*ubx+D*udx,t=A*vay+B*vby+D*vdy;
            if(hole!==null&&hole(u,t,X,Y,Z))continue;
            zbuf[i]=q;px[i]=X;py[i]=Y;pz[i]=Z;nx[i]=A*nax+B*nbx+D*ndx;ny[i]=A*nay+B*nby+D*ndy;nz[i]=A*naz+B*nbz+D*ndz;uu[i]=u;vv[i]=t;if(list!==null&&id[i]===0)list[into.count++]=i;id[i]=which;
          }
        }
        continue;
      }
      for(let y=y0;y<=y1;y++,rowW1+=dw1y,rowW2+=dw2y){
        let w1=rowW1,w2=rowW2,i=y*W+x0;
        for(let x=x0;x<=x1;x++,i++,w1+=dw1x,w2+=dw2x){
          const w0=1-w1-w2;
          if(w0<0||w1<0||w2<0)continue;
          const q=w0*az+w1*bz+w2*dz;if(q<=zbuf[i])continue;
          const iq=1/q,A=w0*az*iq,B=w1*bz*iq,D=w2*dz*iq;
          if(frag(i,q,A*pax+B*pbx+D*pdx,A*pay+B*pby+D*pdy,A*paz+B*pbz+D*pdz,A*nax+B*nbx+D*ndx,A*nay+B*nby+D*ndy,A*naz+B*nbz+D*ndz,A*uax+B*ubx+D*udx,A*vay+B*vby+D*vdy)!==false)zbuf[i]=q;
        }
      }
    }
  }

  // For each 4 by 4 tile of a map: the highest and lowest value within `m` cells of it.
  function bounds(map,size,m) {
    const n=ceil(size/4),rowHi=new Float32Array(size*n),rowLo=new Float32Array(size*n),hi=new Float32Array(n*n),lo=new Float32Array(n*n);
    for(let y=0;y<size;y++)for(let t=0;t<n;t++){const a=t*4-m,b=t*4+3+m,o=y*size;let h=-Infinity,l=a<0||b>=size?-Infinity:Infinity;for(let x=max(0,a),e=min(size-1,b);x<=e;x++){const v=map[o+x];if(v>h)h=v;if(v<l)l=v;}rowHi[y*n+t]=h;rowLo[y*n+t]=l;}
    for(let t=0;t<n;t++){const a=t*4-m,b=t*4+3+m;for(let x=0;x<n;x++){let h=-Infinity,l=a<0||b>=size?-Infinity:Infinity;for(let y=max(0,a),e=min(size-1,b);y<=e;y++){const i=y*n+x;if(rowHi[i]>h)h=rowHi[i];if(rowLo[i]<l)l=rowLo[i];}hi[t*n+x]=h;lo[t*n+x]=l;}}
    return{hi,lo,n};
  }

  // ---- Inks. Each ramp runs dark to light; paper follows the last ink. ------
  const hex=h=>{const n=parseInt(h.slice(1),16);return(255<<24|(n&255)<<16|(n&65280)|n>>16)>>>0;};
  const INKS={
    light:{blue:['#0c1246','#1c2870','#374898','#6878b8','#a9b4de','#e3e8f7'],red:['#5e0822','#9c1032','#d01f42','#e94f69','#f79dab','#fde3e6'],green:['#0b3a2b','#12563f','#25805d','#5cab84','#a3d2b5','#e6f4ea'],amber:['#5b2707','#8b420d','#c06a1a','#e4993a','#f6c878','#fdeecb'],pink:['#570d28','#8d1d45','#c93f67','#ea7b95','#f8b6c2','#fde9eb']},
    dark:{blue:['#1b2a66','#2f48a4','#5272da','#8ba6fa','#c2d1ff','#f2f5ff'],red:['#5a0f28','#a3173b','#ec3059','#ff6d88','#ffb3c1','#ffeef0'],green:['#0f3d2f','#1c6249','#3c9a73','#7ccaa1','#b9ecce','#effcf3'],amber:['#532a0c','#8d4c14','#cf7f26','#f4b04b','#ffdb96','#fff6e0'],pink:['#4e1228','#90294c','#dd537b','#ff93aa','#ffc6d1','#fff0f2']},
  };
  const NAMES=['blue','red','green','amber','pink'];

  // `faces` lists the weights of Poppins that are part of the picture itself; it waits for those and no others.
  const scenes={};
  const define=(name,spec)=>{scenes[name]={w:1200,h:640,faces:[],...spec};};
  // `flex` scenes take the shape of their box: the height sets the scale, a wide box shows more on both sides, and
  // one narrower than `flex` shrinks the drawing to fit.
  const shape=(spec,W,H)=>spec.flex?max(spec.flex,spec.h*W/H):spec.w;
  // Sprites and plates may bring their own scene along instead of the name of one.
  const find=scene=>typeof scene==='string'?scenes[scene]:scene;

  // Set the scene up: the solids, the camera and the light. Quick, and all that a page needs of its own when a worker
  // does the exposing. `types` is lettering that another thread has already set, in the order the scene asks for it.
  function stage(spec,W,H,dark,make,types=null) {
    // The drawing is fitted inside the box, never cropped; spare room stays open.
    const sw=shape(spec,W,H),k=min(W/sw,H/spec.h),ox=(W-sw*k)/2,oy=(H-spec.h*k)/2,S={w:sw,h:spec.h,k,ox,oy,dark,items:[],moving:null,live:null,make,
      cam:{eye:[0,1,8],to:[0,0,0],lens:2.2,shift:[0,0]},light:[-.5,.85,.6],reach:5,ambient:.3,key:.85,grain:.09,ground:null,fade:null,edge:.5,sweep:.3,types:types||[],set:types?0:-1,
      add(m,mat,...ops){S.items.push([m,mat,place(...ops)]);return S;}};
    spec.build(S);
    // Moving parts belong to a still picture too, and leave their shadow in a moving one.
    if(S.moving&&make!==false)for(const[m,mat,...ops]of S.moving(spec.still??3.6))S.items.push([m,make?{...mat,ghost:1}:mat,place(...ops)]);
    const e=S.cam.eye,e0=e[0],e1=e[1],e2=e[2],F=unit(sub(S.cam.to,e)),R=unit(cross(F,S.cam.up||[0,1,0])),U=cross(R,F),fl=S.cam.lens*(spec.flex?spec.h:spec.w)*k/2,cx=W/2+S.cam.shift[0]*k,cy=H/2+S.cam.shift[1]*k;
    const F0=F[0],F1=F[1],F2=F[2],R0v=R[0],R1v=R[1],R2v=R[2],U0=U[0],U1=U[1],U2=U[2];
    const view=(X,Y,Z,o)=>{X-=e0;Y-=e1;Z-=e2;const z=X*F0+Y*F1+Z*F2;if(z<.05){o[2]=-1;return;}const iz=1/z;o[0]=cx+fl*(X*R0v+Y*R1v+Z*R2v)*iz;o[1]=cy-fl*(X*U0+Y*U1+Z*U2)*iz;o[2]=iz;};
    S.project=p=>{const o=[0,0,0];view(p[0],p[1],p[2],o);return[(o[0]-ox)/k,(o[1]-oy)/k,1/o[2]];};
    // Shadow map, seen from the light.
    const L=unit(S.light),L0=L[0],L1=L[1],L2=L[2],SR=S.shadow||900,lr=unit(cross(L,[0,1,.01])),lu=cross(lr,L),c=S.cam.to,c0=c[0],c1=c[1],c2=c[2],sk=SR/2/S.reach,soft=(S.soft??1.6)*SR/900,bias=.02*S.reach/5,bias15=bias*1.5;let smap=null,hi=null,lo=null,tiles=0;
    const lr0=lr[0],lr1=lr[1],lr2=lr[2],lu0=lu[0],lu1=lu[1],lu2=lu[2],SRh=SR/2;
    const lview=(X,Y,Z,o)=>{X-=c0;Y-=c1;Z-=c2;o[0]=SRh+sk*(X*lr0+Y*lr1+Z*lr2);o[1]=SRh-sk*(X*lu0+Y*lu1+Z*lu2);o[2]=50+X*L0+Y*L1+Z*L2;};
    S.shadows=(map,far)=>{S.smap=smap=map;S.far=far;hi=far.hi;lo=far.lo;tiles=far.n;};
    // How much light reaches a spot, 0 to 1, from four samples around it. Most spots are plainly lit or plainly in the
    // dark: the map's bounds around them settle that, and only the edges of a shadow need the samples.
    const lit=(X,Y,Z,nx,ny,nz,i)=>{
      const dX=X+nx*bias15-c0,dY=Y+ny*bias15-c1,dZ=Z+nz*bias15-c2,sx=SRh+sk*(dX*lr0+dY*lr1+dZ*lr2),sy=SRh-sk*(dX*lu0+dY*lu1+dZ*lu2),sz=50+dX*L0+dY*L1+dZ*L2+bias;
      if(sx>=0&&sy>=0&&sx<SR&&sy<SR){const q=(sy>>2)*tiles+(sx>>2);if(hi[q]<=sz)return 1;if(lo[q]>sz)return 0;}
      const h=Math.imul(i,374761393);let s=0;
      for(let j=0;j<4;j++){const g=h^SOFT_Y[j],q=(chance(g^SOFT_A)-.5)*1.571,r=soft*(.4+1.2*chance(g^SOFT_R)),cq=cosS(q),sq=sinS(q),x=floor(sx+r*(SOFT.c[j]*cq-SOFT.s[j]*sq)),y=floor(sy+r*(SOFT.s[j]*cq+SOFT.c[j]*sq));if(x<0||y<0||x>=SR||y>=SR||smap[y*SR+x]<=sz)s++;}
      return s*.25;};
    // One dot: diffuse, a studio reflection for shiny things, engraving on top.
    const res=[0,0,0,0];
    function shade(mat,X,Y,Z,a,b,d,u,v,i,occ) {
      let l=sqrt(a*a+b*b+d*d)||1;a/=l;b/=l;d/=l;let vx=e0-X,vy=e1-Y,vz=e2-Z;l=sqrt(vx*vx+vy*vy+vz*vz)||1;vx/=l;vy/=l;vz/=l;let q=a*vx+b*vy+d*vz;if(q<0){a=-a;b=-b;d=-d;q=-q;}
      if(mat.bump){const g=mat.bump(u,v,X,Y,Z);a+=g[0];b+=g[1];d+=g[2];l=sqrt(a*a+b*b+d*d)||1;a/=l;b/=l;d/=l;q=max(0,a*vx+b*vy+d*vz);}
      const s=mat.flat?1:lit(X,Y,Z,a,b,d,i),nl=max(0,a*L0+b*L1+d*L2);
      let t=(mat.tone??.7)*(S.ambient*(.72+.28*b)*occ+S.key*nl*s*(.45+.55*occ)+(mat.fill??.12)*max(0,-a*.8+d*.3)*occ);
      const Rx=2*q*a-vx,Ry=2*q*b-vy,Rz=2*q*d-vz,sh=mat.shine||0;
      if(sh){// Soft boxes above, a dark horizon, a pale floor.
        const h=Ry,w=Math.atan2(Rx,Rz),env=.12+.55*step(.12,.5,h)*(.55+.45*cos(w*2+1))+.5*step(.93,.99,sin(w*1.5+.7)*step(.95,.2,abs(h-.25))) +.3*step(-.1,-.7,h);
        t=mix(t,env*(.4+.6*occ)*(.5+.5*s),sh*(.55+.45*(1-q)*(1-q)));
      }
      const hs=max(0,Rx*L0+Ry*L1+Rz*L2);t+=(mat.spec||0)*Math.pow(hs,mat.tight||24)*s;
      t+=(mat.rim||0)*Math.pow(1-q,3)*occ;
      if(mat.tex)t=mat.tex(t,u,v,X,Y,Z,q,s,res);
      res[0]=t;res[1]=(mat.glint??(sh*.5+(mat.spec||0)*.35))*(.3+.7*s)*occ;res[2]=clamp((Rx*.8+Ry*.45+1.2)/2.4)*255|0;res[3]=q;return t;
    }
    return Object.assign(S,{W,H,view,shade,res,lview,lit,SR,soft,eye:[cx,cy,fl,F,R,U]});
  }

  // Light the scene and keep only what the moving print needs. It pauses often, so a
  // page can spread the work over many frames and keep scrolling smoothly.
  function* exposing(S) {
    const{W,H,k,ox,oy,dark,view,lview,lit,shade,res,SR,soft}=S,[cx,cy,fl,F,R,U]=S.eye,[e0,e1,e2]=S.cam.eye,[c0,,c2]=S.cam.to,[F0,F1,F2]=F,[R0v,R1v,R2v]=R,[U0,U1,U2]=U;
    const smap=new Float32Array(SR*SR);yield;for(const[m,mat,M]of S.items)if(mat.cast!==false){fill(m,M,lview,smap,SR,SR,null);yield;}
    S.shadows(smap,bounds(smap,SR,ceil(soft*1.6)+1));yield;
    const n=W*H,z=new Float32Array(n),px=new Float32Array(n),py=new Float32Array(n),pz=new Float32Array(n),nx=new Float32Array(n),ny=new Float32Array(n),nz=new Float32Array(n),uu=new Float32Array(n),vv=new Float32Array(n),id=new Uint16Array(n),mats=[null];
    const into={px,py,pz,nx,ny,nz,uu,vv,id};
    for(const[m,mat,M]of S.items){if(mat.ghost)continue;let q=mats.indexOf(mat);if(q<0)q=mats.push(mat)-1;fill(m,M,view,z,W,H,null,into,q,mat.hole||null);yield;}
    const tone=new Float32Array(n).fill(-9),gloss=new Float32Array(n),refl=new Uint8Array(n),ink=new Uint8Array(n);
    const aoVal=S.ao??.5,invAo2=3/(aoVal*aoVal),aoScale=aoVal*fl,aoOccK=2.6/12,invK=1/k;
    for(let i=0;i<n;i++){
      if(!(i&2047))yield;
      const mi=id[i];if(!mi)continue;
      const mat=mats[mi],x=i%W,y=i/W|0,nxi=nx[i],nyi=ny[i],nzi=nz[i],pxi=px[i],pyi=py[i],pzi=pz[i];
      let l=sqrt(nxi*nxi+nyi*nyi+nzi*nzi)||1;let a=nxi/l,b=nyi/l,d=nzi/l;
      if(a*(e0-pxi)+b*(e1-pyi)+d*(e2-pzi)<0){a=-a;b=-b;d=-d;}
      let occ=0;const R0=aoScale*z[i];
      const hxy=Math.imul(x,374761393)^Math.imul(y,668265263);
      for(let j=0;j<12;j++){
        const t=(chance(hxy^AO12.h[j])-.5)*2.4,r=R0*AO12_R[j],ct=cosS(t),st=sinS(t),X=floor(x+r*(AO12.c[j]*ct-AO12.s[j]*st)+.5),Y=floor(y+r*(AO12.s[j]*ct+AO12.c[j]*st)+.5);
        if(X<0||Y<0||X>=W||Y>=H)continue;
        const q=Y*W+X;if(id[q]===0||q===i)continue;
        const dx=px[q]-pxi,dy=py[q]-pyi,dz=pz[q]-pzi,dn=dx*a+dy*b+dz*d;if(dn<=0)continue;
        const dd2=dx*dx+dy*dy+dz*dz,dp=dn/(sqrt(dd2)||1e-6)-.12;
        if(dp>0)occ+=dp/(1+dd2*invAo2);
      }
      occ=clamp(1-occ*aoOccK);
      let t=shade(mat,pxi,pyi,pzi,nxi,nyi,nzi,uu[i],vv[i],i,occ);
      // Engraved contour where one form passes in front of another.
      if(mat.edge!==0){
        let cv=0,ov=0;const zi=z[i],ziLim=zi/1.018;
        if(x+1<W){const q=i+1;if(!id[q])ov=1;else if(z[q]<ziLim)cv=1;else if(id[q]===mi){const l2=sqrt(nx[q]*nx[q]+ny[q]*ny[q]+nz[q]*nz[q])||1;if((nx[q]*nxi+ny[q]*nyi+nz[q]*nzi)/(l2*l)<.55)cv=max(cv,.45);}}
        if(x>0){const q=i-1;if(!id[q])ov=1;else if(z[q]<ziLim)cv=1;else if(id[q]===mi){const l2=sqrt(nx[q]*nx[q]+ny[q]*ny[q]+nz[q]*nz[q])||1;if((nx[q]*nxi+ny[q]*nyi+nz[q]*nzi)/(l2*l)<.55)cv=max(cv,.45);}}
        if(y+1<H){const q=i+W;if(!id[q])ov=1;else if(z[q]<ziLim)cv=1;else if(id[q]===mi){const l2=sqrt(nx[q]*nx[q]+ny[q]*ny[q]+nz[q]*nz[q])||1;if((nx[q]*nxi+ny[q]*nyi+nz[q]*nzi)/(l2*l)<.55)cv=max(cv,.45);}}
        if(y>0){const q=i-W;if(!id[q])ov=1;else if(z[q]<ziLim)cv=1;else if(id[q]===mi){const l2=sqrt(nx[q]*nx[q]+ny[q]*ny[q]+nz[q]*nz[q])||1;if((nx[q]*nxi+ny[q]*nyi+nz[q]*nzi)/(l2*l)<.55)cv=max(cv,.45);}}
        t=mix(t,mat.line??.04,cv*S.edge*(mat.edge??1));if(ov)t=dark?max(t,.34):mix(t,.05,S.edge*.8*(mat.edge??1));
      }
      tone[i]=t+S.grain*((rnd(x,y,1)-.5)*1.5+.5*noise(x*.22,y*.22,2));gloss[i]=res[1];refl[i]=res[2];ink[i]=typeof mat.ink==='function'?mat.ink(uu[i],vv[i],pxi,pyi,pzi,(x-ox)*invK,(y-oy)*invK):mat.ink||0;
    }
    // Cast shadow on the bare page: loose dots, nothing else.
    if(S.ground!==null){
      const g=S.ground,gs=S.groundShade||(()=>1),reachPad=S.reach*1.25+aoVal,ao2=aoVal*aoVal,ifl=1/fl;
      // How many covered dots lie above and to the left of each: tells at once whether any lie within a box.
      const w1=W+1,sum=new Int32Array(w1*(H+1));for(let y=0;y<H;y++){let run=0;for(let x=0;x<W;x++){if(id[y*W+x])run++;sum[(y+1)*w1+x+1]=sum[y*w1+x+1]+run;}}
      for(let y=0;y<H;y++){
        if(!(y&3))yield;
        const vy=-(y+.5-cy)*ifl,rowO=y*W;
        for(let x=0;x<W;x++){
          const i=rowO+x;if(id[i])continue;
          const vx=(x+.5-cx)*ifl,dx=F0+R0v*vx+U0*vy,dy=F1+R1v*vx+U1*vy,dz=F2+R2v*vx+U2*vy;
          if(dy>=-.001)continue;
          const t=(g-e1)/dy,X=e0+dx*t,Z=e2+dz*t;
          // Early-reject empty background pixels outside the shadow & AO reach of the scene.
          if(abs(X-c0)>reachPad||abs(Z-c2)>reachPad)continue;
          let s=0;for(let j=0;j<3;j++)s+=1-lit(X,g,Z,0,1,0,i+j*7919);s/=3;
          let near=0;const rBase=aoScale/t,R=ceil(rBase)+1,xa=x-R,xb=x+R+1,ya=max(0,y-R),yb=min(H,y+R+1);
          if(xa<0||xb>W||sum[yb*w1+xb]-sum[ya*w1+xb]-sum[yb*w1+xa]+sum[ya*w1+xa]>0){
            const hxy=Math.imul(x,374761393)^Math.imul(y,668265263);
            for(let j=0;j<8;j++){const a=(chance(hxy^AO8.h[j])-.5)*2.4,r=rBase*AO8_R[j],ct=cosS(a),st=sinS(a),q=floor(y+r*(AO8.s[j]*ct+AO8.c[j]*st)*.6+.5)*W+floor(x+r*(AO8.c[j]*ct-AO8.s[j]*st)+.5);if(q>=0&&q<n&&id[q]!==0){const ddx=px[q]-X,ddy=py[q]-g,ddz=pz[q]-Z;if(ddx*ddx+ddy*ddy+ddz*ddz<ao2)near++;}}
          }
          if(s===0&&near===0)continue;
          const v=clamp(max(s*.62,near*.1125))*gs(X,Z);
          if(v>.02&&v*(dark?.8:1)>B4[(x&3)+4*(y&3)]*.55+rnd(x,y,3)*.5){tone[i]=dark?.12:.3-.18*v;gloss[i]=0;ink[i]=S.groundInk||0;}
        }
      }
    }
    if(S.fade)for(let i=0;i<n;i++)if(tone[i]>-5){const x=i%W,y=i/W|0,q=S.fade((x-ox)*invK,(y-oy)*invK,px[i],py[i],pz[i],id[i]);if(q<1&&.45*rnd(x>>1,y>>1,31)+.55*rnd(x,y,32)>q)tone[i]=-9;}
    yield;if(S.after)S.after({W,H,k,ox,oy,tone,ink,gloss,refl,id,px,py,pz,z});
    S.items=null;return Object.assign(S,{z,tone,gloss,refl,ink});
  }

  const finish=work=>{let r;do r=work.next();while(!r.done);return r.value;};
  const sheet=(spec,{dark,width=0,height=0,dot:cell=1})=>[round((width||spec.w)/cell),round((height||(width||spec.w)*spec.h/spec.w)/cell),!!(dark||spec.night)];
  const maker=canvas=>(w,h)=>{const c=canvas.ownerDocument.createElement('canvas');c.width=w;c.height=h;return c;};
  // The slow half of createPainter, in slices. Hand the result back as `plate`.
  const prepare=(canvas,options)=>{const spec=find(options.scene),[W,H,dark]=sheet(spec,options);return exposing(stage(spec,W,H,dark,canvas?maker(canvas):null));};

  const palette=(spec,dark)=>{const pal=new Uint32Array(NAMES.length*8),set=INKS[dark?'dark':'light'];NAMES.forEach((q,i)=>{set[q].forEach((c,j)=>pal[i*8+j]=hex(c));pal[i*8+6]=!dark&&spec.paper!==0?hex('#ffffff'):pal[i*8+5];});return pal;};
  // The print order of every dot. Dots with no shine never change once printed, so they are listed apart.
  function order({W,H,tone,gloss,wave}) {
    const n=W*H,thr=new Float32Array(n),on=new Uint32Array(n),rest=new Uint32Array(n);let a=0,b=0;
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){thr[i]=.66*B4[(x&3)+4*(y&3)]+.34*rnd(x,y,77);if(tone[i]>-5){if(wave||gloss[i]!==0)on[a++]=i;else rest[b++]=i;}}
    return{thr,on:on.slice(0,a),rest:rest.slice(0,b)};
  }

  // The worker's half of a moving plate: everything createPainter needs that is not code, ready to hand over.
  function exposePlate({scene,dark,W,H,types}) {
    const S=finish(exposing(stage(find(scene),W,H,dark,()=>null,types))),o={tone:S.tone,gloss:S.gloss,refl:S.refl,ink:S.ink,...order(S)};
    return S.moving?{...o,z:S.z,smap:S.smap,far:S.far}:o;
  }

  // The page's half: set the scene, let `ask` have a worker expose it, and put the two together. Null when `ask` gives up.
  async function developed(scene,options,ask,make=maker({ownerDocument:document})) {
    const spec=find(scene),[W,H,dark]=sheet(spec,options),S=stage(spec,W,H,dark,make);S.items=null;
    const res=await ask({type:'expose',scene,dark,W,H,types:S.types});if(!res||res.error)return res;
    if(res.smap)S.shadows(res.smap,res.far);return Object.assign(S,res.plate);
  }

  // Pure headless still-frame pixel renderer for Web Workers (zero DOM dependency).
  function renderStillPixels({scene,dark=false,width=0,height=0,dot:cell=1,plate=null}={}) {
    const spec=find(scene);if(!spec)throw new Error('Unknown plate: '+scene);
    const [W,H,night]=sheet(spec,{dark,width,height,dot:cell});dark=night;
    const S=plate||finish(exposing(stage(spec,W,H,dark,null))),n=W*H,pal=palette(spec,dark);
    const out=new Uint32Array(n),lut=new Float32Array(256),tone=S.tone,gloss=S.gloss,refl=S.refl,ink=S.ink;
    const t=spec.still??3.6,sw=((t*.13)%1.9)*1.5-.35;
    for(let j=0;j<256;j++){const d=(j/255-sw)*7;lut[j]=S.sweep*Math.exp(-d*d);}
    const wave=S.wave;
    for(let i=0;i<n;i++){
      if(tone[i]<=-5)continue;
      const x=i%W,y=i/W|0,thr=.66*B4[(x&3)+4*(y&3)]+.34*rnd(x,y,77);
      let v=tone[i]+gloss[i]*lut[refl[i]];
      if(wave)v=wave(i,v,t,x,y);
      if(dark)v=v*1.02-.09;
      let j=(v*6.2+thr-.35)|0;if(v<0)j=0;
      out[i]=pal[ink[i]*8+(j>6?6:j)];
    }
    return {W,H,cell,pixels:out,moves:!!S.moving};
  }

  // Working space for moving parts, shared by every plate: only one is ever printing.
  let desk=null;
  function bench(n) {
    if(!desk||desk.id.length<n){const f=()=>new Float32Array(n);desk={px:f(),py:f(),pz:f(),nx:f(),ny:f(),nz:f(),uu:f(),vv:f(),id:new Uint16Array(n),list:new Uint32Array(n),count:0};}
    return desk;
  }

  // Returns paint(seconds). `dots` is the number of printed dots across.
  function createPainter(canvas,{scene=canvas.dataset.plate,dark=false,still=false,width=0,height=0,dot:cell=1,plate=null}={}) {
    const spec=find(scene);if(!spec)throw new Error('Unknown plate: '+scene);const make=maker(canvas),[W,H,night]=sheet(spec,{dark,width,height,dot:cell});dark=night;
    const S=plate||finish(exposing(stage(spec,W,H,dark,make))),n=W*H;
    canvas.width=W*cell;canvas.height=H*cell;
    const pal=palette(spec,dark),{thr,on,rest}=S.thr?S:order(S);
    const under=cell===1?canvas:make(W,H),ug=under.getContext('2d'),pic=ug.createImageData(W,H),out=new Uint32Array(pic.data.buffer),g=canvas.getContext('2d');
    const lut=new Float32Array(256),tone=S.tone,gloss=S.gloss,refl=S.refl,ink=S.ink;let touched=[];
    const M=S.moving?n:0,zf=M?S.z.slice():null,mt=new Float32Array(M),mg=new Float32Array(M),mr=new Uint8Array(M),mi=new Uint8Array(M);let held=NaN,fresh=true;
    const put=(i,v,q)=>{if(dark)v=v*1.02-.09;let j=(v*6.2+thr[i]-.35)|0;if(v<0)j=0;return pal[q*8+(j>6?6:j)];};
    return time=>{
      const t=still?spec.still??3.6:time;
      const sw=((t*.13)%1.9)*1.5-.35;for(let j=0;j<256;j++){const d=(j/255-sw)*7;lut[j]=S.sweep*Math.exp(-d*d);}
      if(fresh){fresh=false;for(let m=0;m<rest.length;m++){const i=rest[m];out[i]=put(i,tone[i],ink[i]);}}
      const wave=S.wave;
      if(wave)for(let m=0;m<on.length;m++){const i=on[m];out[i]=put(i,wave(i,tone[i]+gloss[i]*lut[refl[i]],t,i%W,i/W|0),ink[i]);}
      else for(let m=0;m<on.length;m++){const i=on[m];out[i]=put(i,tone[i]+gloss[i]*lut[refl[i]],ink[i]);}
      // Moving parts are printed again only when they have moved.
      const key=S.moving?S.movingKey?S.movingKey(t):t:null;
      if(key!==held){for(const i of touched){zf[i]=S.z[i];out[i]=tone[i]<=-5?0:gloss[i]===0&&!wave?put(i,tone[i],ink[i]):out[i];}touched=[];}
      // Depth first, light second, so that every dot is lit once however many parts pass over it.
      if(S.moving&&key!==held){
        const b=bench(n),parts=S.moving(t);b.count=0;parts.forEach(([m,mat,...ops],q)=>fill(m,place(...ops),S.view,zf,W,H,null,b,q+1,mat.hole||null));
        const{px,py,pz,nx,ny,nz,uu,vv,id,list}=b;touched=list.slice(0,b.count);
        for(const i of touched){const mat=parts[id[i]-1][1];id[i]=0;S.shade(mat,px[i],py[i],pz[i],nx[i],ny[i],nz[i],uu[i],vv[i],i,1);let w=S.res[0];if(S.res[3]<.2)w=mix(w,dark?.4:.05,.5);mt[i]=w+S.grain*(rnd(i%W,i/W|0,1)-.5);mg[i]=S.res[1];mr[i]=S.res[2];mi[i]=typeof mat.ink==='function'?mat.ink(uu[i],vv[i],px[i],py[i],pz[i]):mat.ink||0;}
      }
      held=key;for(const i of touched)out[i]=put(i,mt[i]+mg[i]*lut[mr[i]],mi[i]);
      ug.putImageData(pic,0,0);
      if(cell>1){g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(under,0,0,W*cell,H*cell);}
      if(S.live){g.save();g.setTransform(S.k*cell,0,0,S.k*cell,S.ox*cell,S.oy*cell);g.textAlign='center';g.textBaseline='middle';S.live(g,t,tools(g,dark,S));g.restore();}
    };
  }
  // Type and marks for the moving layer, in plate units.
  function tools(g,dark,S) {
    const set=INKS[dark?'dark':'light'],col=(name,l)=>set[name][l];
    return{col,type(text,x,y,{ink='blue',level=dark?3:1,size=15,alpha=1,font='bold SIZEpx "Courier New","Liberation Mono",monospace',turn=0}={}){if(alpha<=.02)return;g.globalAlpha=min(1,alpha);g.fillStyle=col(ink,level);g.font=font.replace('SIZE',size);if(turn){g.save();g.translate(x,y);g.rotate(turn);g.fillText(text,0,0);g.restore();}else g.fillText(text,x,y);g.globalAlpha=1;},
      dotAt(x,y,s,{ink='blue',level=dark?3:1,alpha=1}={}){if(alpha<=.02)return;g.globalAlpha=min(1,alpha);g.fillStyle=col(ink,level);g.fillRect(x-s/2,y-s/2,s,s);g.globalAlpha=1;}};
  }
  const NEPALI='500 SIZEpx Poppins,"Noto Sans Devanagari","Mukta",sans-serif';
  // Set type once and read its coverage back, for lettering that sits on a surface.
  function setType(S,w,h,draw) {
    let d=null;if(S.set>=0)d=S.types[S.set++];
    else{const c=S.make(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.textAlign='center';g.textBaseline='middle';draw(g);const a=g.getImageData(0,0,w,h).data;d=new Uint8Array(w*h);for(let i=0;i<d.length;i++)d[i]=a[i*4+3];S.types.push(d);}
    return(u,v)=>{const x=floor(u*w),y=floor(v*h);return x<0||y<0||x>=w||y>=h?0:d[y*w+x]/255;};
  }

  root.InkPress={define,scenes,createPainter,prepare,exposePlate,developed,renderStillPixels,INKS,NEPALI,setType,K:{clamp,mix,step,rnd,noise,fbm,sub,add,mul,dot,cross,unit,place,move,size,rx,ry,rz,aim,at,grid,join,bend,lathe,curve,tube,ball,slab,box,rod,TAU,PI}};
})(globalThis);
