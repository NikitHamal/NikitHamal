const{Tr,Actor,strand,Film,Col,E,clamp,lerp,R,G,n1,mixc}=require('./engine.js');const fs=require('fs');
const theme=process.argv[2]||'dark',D=theme=='dark',OUT=process.argv[3]||__dirname+`/film-${theme}.svg`;
const GL=JSON.parse(fs.readFileSync(__dirname+'/glyphs.json'));
const T=58,BG=D?'#0d1117':'#ffffff',FG=D?'#f0f3f6':'#1f2328',DIM=D?'#262d37':'#dde1e7',SUN='#ffb02e',COB=D?'#5a6bff':'#3f51f0',VOID='#06060f',INK='#1c0d1a',CREAM='#fff3dc';
const film=new Film(T);let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+(b-a)*rnd();
// ------------------------------------------------------------ poses
const P={stand:{},
 proud:{hh:51,lean:-4,bend:-4,neck:2,aA:52,rA:.52,aB:-48,rB:.52,fax:12,fbx:-12},
 guard:{hh:43,lean:8,bend:5,neck:-6,aA:92,rA:.8,aB:86,rB:.56,fax:15,fbx:-17},
 tip:{hh:50,lean:5,bend:8,neck:14,aA:20,rA:.8,aB:-10,rB:.9},
 lookdown:{hh:49,lean:9,bend:10,neck:26,aA:24,rA:.92,aB:-14,rB:.9},
 shield:{hh:47,lean:-10,bend:-4,neck:-4,aA:142,rA:.62,aB:-26,rB:.85,fax:12,fbx:-14},
 reach:{hh:51,lean:4,aA:172,rA:1,aB:-34,rB:.9,fax:8,fbx:-12},
 up2:{hh:51.5,lean:-5,bend:-5,neck:-6,aA:166,rA:1,aB:-166,rB:1,fax:10,fbx:-10},
 wave1:{hh:50,lean:-4,neck:5,aA:112,rA:.98,aB:-16,rB:.92},wave2:{hh:50,lean:-2,neck:-4,aA:150,rA:1,aB:-16,rB:.92},
 crane:{hh:51,lean:0,aA:112,rA:.8,aB:-112,rB:.8,fax:12,fay:26,fbx:0,fby:0},
 star:{hh:50,aA:128,rA:1,aB:-128,rB:1,fax:25,fay:0,fbx:-25,fby:0},
 fold:{hh:50.5,lean:-3,neck:-2,aA:62,rA:.42,aB:52,rB:.36,fax:9,fbx:-9},
 crouch:{hh:27,lean:38,bend:10,neck:-24,aA:-26,rA:.8,aB:-52,rB:.8,fax:9,fbx:-13},
 land:{hh:24,lean:30,bend:12,neck:-22,aA:54,rA:.86,aB:-46,rB:.9,fax:14,fbx:-15},
 air:{hh:50,lean:6,neck:-8,aA:118,rA:.85,aB:-70,rB:.9,fax:16,fay:22,fbx:-14,fby:6},
 airup:{hh:50,lean:8,neck:-8,aA:165,rA:1,aB:-30,rB:.9,fax:14,fay:24,fbx:-10,fby:4},
 startle:{hh:50,lean:-20,bend:-6,neck:6,aA:118,rA:.8,aB:84,rB:.86,fax:18,fay:14,fbx:-6,fby:8},
 fly:{hh:50,lean:-42,bend:-6,neck:26,aA:-44,rA:.9,aB:40,rB:.7,fax:50,fay:42,fbx:4,fby:42},
 pw:{hh:44,lean:-7,bend:-4,neck:6,aA:-38,rA:.6,aB:70,rB:.6,fax:14,fbx:-19},
 ph:{hx:7,hh:44,lean:20,bend:4,neck:-10,aA:78,rA:1,aB:-32,rB:.52,fax:24,fbx:-23},
 ph2:{hx:7,hh:44,lean:20,bend:4,neck:-10,aA:-30,rA:.52,aB:80,rB:1,fax:24,fbx:-23},
 kw:{hh:47,lean:-4,aA:40,rA:.6,aB:-30,rB:.7,fax:4,fay:24,fbx:-10},
 kh:{hx:4,hh:49,lean:-24,bend:-4,neck:16,aA:-36,rA:.9,aB:56,rB:.7,fax:52,fay:56,fbx:-6},
 head1:{hx:-4,hh:45,lean:-22,bend:-8,neck:-14,aA:-30,rA:.8,aB:-40,rB:.8,fax:16,fbx:-16},
 head2:{hx:9,hh:44,lean:34,bend:8,neck:-10,aA:-44,rA:.85,aB:-54,rB:.85,fax:18,fbx:-24},
 dazed:{hh:46,lean:-14,neck:-20,aA:22,rA:.9,aB:-6,rB:.95,fax:16,fbx:-10},
 upw:{hx:2,hh:28,lean:30,bend:6,neck:-14,aA:-20,rA:.55,aB:50,rB:.5,fax:18,fbx:-18},
 uph:{hx:6,hh:53,lean:-8,bend:-6,neck:-8,aA:160,rA:1,aB:-30,rB:.7,fax:10,fbx:-14,fby:7},
 blown:{hh:50,lean:-52,bend:-14,neck:-22,aA:66,rA:.95,aB:88,rB:.95,fax:30,fay:26,fbx:16,fby:10},
 lie:{hh:7,lean:-84,bend:-2,neck:-2,aA:-44,rA:.95,aB:128,rB:.9,fax:46,fay:1,fbx:40,fby:3},
 sit:{hh:9,lean:-14,bend:6,neck:16,aA:-30,rA:.86,aB:34,rB:.8,fax:42,fay:0,fbx:30,fby:0},
 rise:{hh:28,lean:26,bend:8,neck:8,aA:20,rA:.9,aB:-10,rB:.9,fax:14,fbx:-16},
 menace:{hh:47,lean:12,bend:10,neck:-14,aA:28,rA:.86,aB:-34,rB:.86,fax:18,fbx:-20},
 pull:{hh:40,lean:16,bend:6,neck:4,aA:70,rA:.8,aB:60,rB:.7,fax:18,fbx:-14},
 yank:{hh:47,lean:-20,bend:-4,neck:4,aA:150,rA:.9,aB:100,rB:.7,fax:12,fbx:-22},
 staffback:{hh:38,lean:12,bend:4,neck:-12,aA:-46,rA:.86,aB:70,rB:.62,fax:22,fbx:-24},
 swordlow:{hh:38,lean:10,bend:4,neck:-12,aA:-40,rA:.8,aB:66,rB:.6,fax:22,fbx:-24},
 dash:{hx:6,hh:34,lean:44,bend:4,neck:-30,aA:70,rA:1,aB:-60,rB:.9,fax:30,fbx:-30,fby:8},
 after:{hx:0,hh:30,lean:26,bend:4,neck:-14,aA:88,rA:1,aB:-70,rB:.95,fax:28,fbx:-30},
 over:{hx:-3,hh:47,lean:-14,bend:-6,neck:4,aA:176,rA:.86,aB:-30,rB:.6,fax:18,fbx:-16},
 chop:{hx:8,hh:36,lean:30,bend:8,neck:-18,aA:52,rA:1,aB:-40,rB:.7,fax:28,fbx:-22},
 block:{hh:38,lean:-6,bend:0,neck:0,aA:128,rA:.92,aB:60,rB:.7,fax:16,fbx:-22},
 duck:{hh:19,lean:34,bend:14,neck:-10,aA:-30,rA:.8,aB:30,rB:.7,fax:18,fbx:-18},
 slash:{hx:6,hh:40,lean:16,neck:-6,aA:92,rA:1,aB:-50,rB:.7,fax:26,fbx:-22},
 jab:{hx:9,hh:38,lean:26,neck:-16,aA:84,rA:1,aB:60,rB:.7,fax:30,fbx:-26},
 hurt:{hx:-4,hh:42,lean:30,bend:24,neck:12,aA:40,rA:.9,aB:56,rB:.9,fax:20,fbx:-8},
 airover:{hh:50,lean:-22,bend:-16,neck:4,aA:192,rA:.95,aB:176,rB:.9,fax:-2,fay:16,fbx:-22,fby:22},
 smash:{hx:6,hh:22,lean:42,bend:10,neck:-26,aA:50,rA:1,aB:30,rB:.8,fax:22,fbx:-24},
 rest:{hh:50,lean:-5,bend:-3,neck:2,aA:-20,rA:.62,aB:-40,rB:.5,fax:11,fbx:-11},
 gup:{hh:50,lean:-8,bend:-4,neck:-2,aA:168,rA:.96,aB:-24,rB:.9,fax:14,fbx:-14},
 gdown:{hx:4,hh:31,lean:58,bend:14,neck:-34,aA:-6,rA:1,aB:-74,rB:.95,fax:21,fbx:-20},
 roll:{hh:18,lean:60,bend:40,neck:30,aA:50,rA:.5,aB:60,rB:.5,fax:16,fay:6,fbx:4,fby:4},
 kneel:{hh:25,lean:26,bend:16,neck:30,aA:18,rA:.9,aB:2,rB:.95,fax:14,fbx:-30,fby:0},
 fist:{hh:46,lean:0,bend:-2,neck:-6,aA:150,rA:.8,aB:-34,rB:.7,fax:13,fbx:-14},
 open:{hh:50.5,lean:-6,bend:-5,neck:-4,aA:84,rA:1,aB:-84,rB:1,fax:8,fbx:-8},
 palm:{hh:50,lean:5,neck:0,aA:96,rA:.9,aB:-14,rB:.93},
 hug:{hh:49,lean:8,bend:6,neck:10,aA:92,rA:.72,aB:74,rB:.76,fax:9,fbx:-9}};
const H=new Actor(P),S=new Actor(P);H.seed=0;S.seed=2;
// contact freeze: keep the pose for a few frames after a hit
const hitp=(A,t,name,o,fr=.07)=>{A.p(t,name,o,'in2');A.p(t+fr,name,o)};
const FX=[];const DUSTS=[];
// ------------------------------------------------------------ 1. the dot wakes up
const I1=698.3,I1Y=100;
H.F.add(0,1);H.p(0,'stand');H.ball.add(0,[1,1,1]);
H.x(0,I1).x(1.0,I1,'lin');[1.05,1.12,1.19,1.26,1.33,1.40].forEach((t,i)=>H.x(t,I1+(i%2?-1:1)*(1+i*.45)));H.x(1.62,I1-9,'sine').x(2.15,652,'lin').x(2.5,628,'lin').x(2.72,617,'lin').x(3.1,610,'out2');
H.jmp.push({t0:1.62,t1:2.15,y0:I1Y,y1:0,h:9,tp:.34},{t0:2.15,t1:2.5,y0:0,y1:0,h:32,tp:.5},{t0:2.5,t1:2.72,y0:0,y1:0,h:9,tp:.5});
H.Y.add(1.0,I1Y).k[0]={t:0,v:[I1Y]};H.Y.add(1.62,I1Y,'hold').add(1.6201,0,'hold');
H.Q.add(1.42,1).add(1.55,.8).add(1.7,1.12).add(2.1,1.15).add(2.15,1.1).add(2.18,.62,'out').add(2.3,1.12).add(2.46,1.05).add(2.52,.78).add(2.62,1).add(2.74,.92).add(2.84,1);
H.eye.add(.01,0).add(3.12,0).add(3.2,1.15,'out').add(3.3,1).add(4.4,1);
H.look.add(3.2,[0,0]).add(3.35,[0,0]).add(3.42,[-1,0]).add(3.58,[-1,0]).add(3.66,[1,0]).add(3.84,[1,0]).add(3.92,[0,-.9]).add(4.1,[0,-.9]);
H.Q.add(3.9,1).add(4.02,.72).add(4.12,.7).add(4.26,1.2,'out').add(4.42,.95).add(4.56,1);
H.ball.add(4.08,[1,1,1]).add(4.32,[0,1,0],'out').add(4.42,[0,1,0]).add(4.66,[0,0,0],'back');
H.p(4.3,'stand').p(4.7,'star',{hh:49},'out').p(4.86,'star').p(5.05,'lookdown',{aA:60,rA:.7,aB:40,rB:.7}).p(5.35,'lookdown',{aA:66,rA:.72,aB:46,rB:.7,neck:34}).p(5.62,'up2').p(5.8,'up2');
H.look.add(4.6,[0,.2]).add(5.05,[.7,-1]).add(5.35,[.7,-1]).add(5.55,[.5,.9]).add(5.85,[.5,.9]).add(6.0,[1,.2]);
// ------------------------------------------------------------ 2. he takes the apostrophe for a scarf
H.face(5.95,-1).p(6.0,'guard',{lean:14});H.x(6.0,610).x(6.95,392,'sine').x(7.32,350,'lin').x(7.6,322,'out2');H.run(6.02,6.94);
H.p(6.9,'crouch',{hh:36}).p(7.12,'airup').p(7.24,'airup',{aA:150}).p(7.42,'land').p(7.62,'stand');H.jump(6.95,7.4,0,0,34);
const TA=7.2; // he has it
for(const[t,f]of[[7.72,1],[7.86,-1],[8.0,1],[8.14,-1]])H.face(t,f,.11);
H.p(7.74,'star',{aA:100,aB:-100}).p(8.1,'star',{aA:100,aB:-100}).p(8.3,'proud',{hh:47}).p(8.42,'proud').p(8.95,'proud',{neck:-6});
H.look.add(7.0,[1,.8]).add(7.5,[.6,0]).add(8.3,[1,.4]).add(8.8,[1,.4]);
// ------------------------------------------------------------ 3. light, and a shadow
H.p(9.0,'proud').p(9.25,'shield').p(10.0,'shield',{lean:-13}).p(10.35,'stand');
H.x(9.0,322).x(9.4,330).look.add(9.2,[1,.8]).add(10.1,[1,.8]).add(10.4,[1,0]);
H.face(10.45,1).p(10.6,'stand').p(10.85,'lookdown').p(11.25,'lookdown').p(11.45,'stand',{neck:12});
H.look.add(10.6,[1,-.2]).add(10.85,[1,-1]).add(11.3,[1,-1]).add(11.5,[1,-.7]).add(13.2,[1,-.7]);
H.p(11.6,'wave1').p(11.8,'wave2').p(12.0,'wave1').p(12.2,'wave2').p(12.38,'wave1').p(12.6,'stand').p(12.72,'stand',{hh:46}).p(12.92,'crane').p(13.2,'crane').p(13.36,'crouch',{hh:36}).p(13.55,'star',{hh:50,fay:5,fby:5},'out').p(13.72,'star',{hh:46}).p(14.35,'star',{hh:46}).p(14.6,'stand').p(14.85,'tip').p(15.35,'tip',{hh:44,lean:20,neck:18,aA:30});
H.jump(13.4,13.7,0,0,14);
H.look.add(13.6,[1,-.6]).add(14.4,[1,-.7]).add(15.35,[1,-.9]);
H.p(15.42,'tip',{hh:44,lean:20,neck:18,aA:30}).p(15.56,'startle',{},'out').p(15.8,'land',{lean:-6,neck:0,hh:36}).p(16.05,'guard',{lean:-8}).p(17.3,'guard',{lean:-6});
H.x(15.44,330).x(15.8,282,'out2');H.jump(15.46,15.76,0,0,20);H.eye.add(15.4,1).add(15.5,1.35).add(16.6,1.25).add(17.2,1);
H.look.add(15.56,[1,-.4]).add(16.6,[1,.3]);
// the shadow copies him with a growing delay, then stops copying
const dl=new Tr([[0,0],[11.4,0],[11.6,.1],[12.9,.14],[13.3,.2]]);const own=13.32;
S.F.add(0,1);S.p(own,'crane').p(13.55,'stand').p(13.9,'fold').p(15.0,'fold').p(15.4,'fold',{neck:8}).p(15.7,'crouch',{hh:40,lean:20}).p(16.7,'menace',{hh:44}).p(17.1,'menace').p(17.5,'menace',{neck:-20});
S.x(own,330).x(15.6,330).x(16.7,392,'io');S.flat=new Tr([[0,1],[15.7,1],[16.75,0,'io']]);S.eye=new Tr([[0,0],[15.36,0],[15.44,1.2,'out'],[15.6,1]]);S.face(16.2,-1,.4);
S.look.add(15.5,[-1,0]).add(16.6,[1,.2]).add(17.4,[1,.2]);
S.link=t=>{if(t<own){const h=H.state(Math.max(0,t-dl.v(t)));return{...h,flat:1,ball:[0,0,0],Q:1}}
 if(t>=MG)return{...H.state(t),flat:SF2.v(t)};return S.state(t)};
const MG=52.9,SF2=new Tr([[0,0],[MG,0],[MG+.9,1,'io']]);
// ------------------------------------------------------------ 4. it takes his place in the name
S.p(17.7,'tip',{lean:-2,neck:-16,aA:-10});S.face(17.62,1).look.add(17.7,[1,.8]).add(18.1,[1,.8]).add(18.4,[1,.2]);S.p(18.05,'crouch',{hh:38});
S.x(18.05,392).x(19.15,640,'sine').x(19.6,I1,'lin');S.run(18.06,19.12);S.p(19.12,'crouch',{hh:32}).p(19.32,'airup').p(19.52,'air',{hh:44}).p(20.2,'stand');
S.jmp.push({t0:19.16,t1:19.62,y0:0,y1:I1Y,h:52,tp:.62});S.Y=new Tr([[0,0]]);
S.ball=new Tr([[0,[0,0,0]],[19.36,[0,0,0]],[19.64,[1,1,1],'io'],[21.6,[1,1,1]],[21.9,[0,0,0],'out']]);S.Q.add(19.6,1).add(19.68,.7).add(19.82,1.1).add(19.98,1);
S.face(19.9,-1).look.add(19.8,[0,0]).add(20.0,[1,-.2]);S.eye.add(19.9,1).add(20.1,.45).add(20.9,.45).add(21.0,1.3);
H.p(18.3,'tip',{neck:-4}).p(19.2,'tip',{neck:-8}).p(19.7,'stand',{neck:-6}).p(19.95,'startle',{fay:0,fby:0,hh:49,lean:-10,aA:70,rA:.6,aB:50,rB:.6},'out').p(20.1,'guard',{lean:18}).p(20.24,'crouch',{hh:36});
H.x(20.22,282).x(21.04,560,'sine').x(21.36,650,'lin').x(21.72,724,'lin').x(21.95,740,'out2');H.run(20.24,21.02);H.p(21.02,'crouch',{hh:34}).p(21.2,'air').p(21.36,'fly',{},'in2').p(21.46,'fly').p(21.66,'air').p(21.86,'land').p(22.15,'guard');
H.jmp.push({t0:21.04,t1:21.36,y0:0,y1:70,h:14,tp:.6},{t0:21.36,t1:21.8,y0:70,y1:0,h:8,tp:.35});H.eye.add(19.9,1).add(20,1.3).add(20.3,1);H.look.add(19.6,[1,.6]).add(21.3,[1,.6]).add(21.8,[1,0]);
const K1=21.36;
S.x(K1,I1,'hold').x(21.72,800,'lin').x(21.94,838,'lin').x(22.3,862,'out2');S.jmp.push({t0:K1,t1:21.72,y0:I1Y,y1:0,h:20,tp:.35},{t0:21.72,t1:21.94,y0:0,y1:0,h:18,tp:.5});
S.rot.add(K1,0).add(21.94,360,'lin').add(21.9401,0,'hold');S.p(21.9,'land').p(22.1,'land',{lean:20}).p(22.4,'guard');S.eye.add(21.5,1.2).add(22.2,.7).add(22.5,.8);S.look.add(22.2,[1,0]);
FX.push(['ring',K1,684,196,64],['burst',K1,686,196,9,70]);
// ------------------------------------------------------------ 5. every blow meets the same blow
H.x(22.3,740).x(22.75,737,'io');S.x(22.4,862).x(22.75,853,'io');const mid=795;
const clash=(t,a,b,wA,wB,y,x=mid,r=44)=>{H.p(t-.15,wA,{},'out2');S.p(t-.15,wB||wA,{},'out2');hitp(H,t,a);hitp(S,t,b||a);FX.push(['ring',t,x,G-y,r],['burst',t,x,G-y,6,r*.9])};
clash(23.0,'ph','ph','pw','pw',84);clash(23.36,'kh','kh','kw','kw',58);clash(23.72,'ph2','ph2','pw','pw',86);
H.x(23.8,737).x(23.98,736);S.x(23.8,853).x(23.98,854);clash(24.08,'head2','head2','head1','head1',94,mid,54);
H.x(24.14,736).x(24.5,722,'out2');S.x(24.14,854).x(24.5,868,'out2');for(const[A,s]of[[H,1],[S,-1]]){A.p(24.38,'dazed').p(24.6,'dazed',{lean:-4,neck:18}).p(24.82,'dazed',{lean:-10,neck:-16}).p(25.0,'guard')}
H.eye.add(24.1,.2).add(24.8,.2).add(24.95,1);S.eye.add(24.1,.2).add(24.8,.2).add(24.95,.8);
// he slips under and lands one
S.p(25.2,'pw').p(25.36,'ph',{},'in2').p(25.48,'ph');H.p(25.22,'guard').p(25.36,'upw',{},'out2').p(25.5,'upw');hitp(H,25.62,'uph',{},.12);H.x(25.1,722).x(25.5,772,'io').x(26.2,774);S.x(25.1,868).x(25.36,836,'in2');
const K2=25.62;S.p(K2,'blown',{hh:48,lean:-26},'in2').p(25.9,'blown').p(26.22,'lie').p(26.5,'lie').p(26.75,'sit').x(K2,836).x(26.2,886,'lin').x(26.4,894,'out2');S.jmp.push({t0:K2,t1:26.2,y0:0,y1:0,h:58,tp:.45});
FX.push(['ring',K2,822,196,74],['burst',K2,822,196,10,84]);H.p(26.0,'proud',{hh:47}).p(26.4,'proud').p(27.0,'proud',{lean:-8});
S.eye.add(K2,.2).add(26.5,.2).add(26.8,1);
// being hit makes it bigger
S.S=new Tr([[0,1],[26.9,1],[27.05,.95],[27.35,1.36,'back']]);S.p(27.0,'rise').p(27.35,'menace',{hh:49,aA:46,aB:-52,rA:.95,rB:.95}).p(27.7,'menace');S.x(26.9,894).x(27.3,886,'io');FX.push(['pulse',27.1,886,210,86]);
H.p(27.25,'startle',{fay:0,fby:0,hh:49,lean:-14,aA:60,rA:.6},'out').p(27.6,'guard',{lean:-4});H.look.add(27.2,[1,.1]).add(27.4,[1,.7]);
// ------------------------------------------------------------ 6. letters for weapons
S.face(27.86,1).p(28.0,'pull',{lean:20}).p(28.25,'pull',{lean:10}).p(28.4,'yank',{},'out').p(28.7,'yank').p(28.95,'over').p(29.2,'swordlow');S.x(27.8,886).x(28.0,850,'io').x(28.5,850).x(29.2,872);S.face(28.8,-1);
H.face(27.9,-1).p(27.95,'guard');H.x(27.7,776).x(28.35,738,'sine').x(28.9,738).x(29.3,690);H.run(27.86,28.32,'run');H.p(28.36,'pull').p(28.52,'yank',{},'out').p(28.8,'reach',{aA:150,rA:.9}).p(29.2,'reach',{aA:150,rA:.9}).p(29.5,'staffback');H.face(28.9,1);
H.W=new Tr([[0,0],[28.36,0],[28.55,20],[28.7,60],[29.35,780,'io'],[29.6,840-90-60]]);H.W.k.pop();H.W.add(29.6,800,'out');
const Wb=t=>H.W.v(t); // 800 = 80 past two turns
// ------------------------------------------------------------ 7. the duel under the sun
const SK=29.0; // sky opens
H.x(29.8,640,'io').x(31.3,634);S.x(29.8,872).x(30.0,884).x(31.3,890);
H.p(30.0,'staffback').p(31.2,'staffback',{hh:33,lean:18});S.p(30.0,'swordlow').p(31.2,'swordlow',{hh:33,lean:18});H.look.add(29.0,[1,.3]).add(30,[1,.2]);
S.W=new Tr([[0,180],[27.98,180],[28.42,100,'out'],[28.75,20],[29.2,-118]]);
const DX=31.42;H.p(DX-.1,'staffback',{hh:28,lean:30}).p(DX,'dash',{},'in2').p(DX+.13,'slash',{hh:36},'out2').p(DX+.42,'after').p(DX+1.1,'after');S.p(DX-.1,'swordlow',{hh:28,lean:30}).p(DX,'dash',{},'in2').p(DX+.13,'slash',{hh:36},'out2').p(DX+.42,'after').p(DX+1.1,'after');
H.x(DX-.08,628,'io').x(DX+.24,852,'in2').x(DX+.6,892,'out');S.x(DX-.08,896,'io').x(DX+.24,670,'in2').x(DX+.6,632,'out');
H.W.add(DX,800).add(DX+.16,810).add(DX+.3,890,'out');S.W.add(DX,-118).add(DX+.12,-60).add(DX+.3,100,'out');
FX.push(['ring',DX+.15,762,212,96],['burst',DX+.15,762,212,12,130],['cut',DX+.15,762,214,330]);
// turn, and trade blows
const D2=32.55;H.face(D2,-1,.2).p(D2+.1,'guard');S.face(D2,1,.2).p(D2+.1,'over');H.W.add(D2-.05,890).add(D2+.2,790);S.W.add(D2-.05,100).add(D2+.2,-40);
H.x(D2,892).x(D2+.35,842,'io');S.x(D2,632).x(D2+.35,716,'io');
const b1=33.05;S.p(b1-.1,'over');hitp(S,b1,'chop');S.W.add(b1-.1,-50).add(b1,62,'in2');H.p(b1-.12,'guard');hitp(H,b1,'block');H.W.add(b1-.14,790).add(b1,790+20);H.W.add(b1+.1,810);
const b2=33.48;S.p(b2-.12,'swordlow').W.add(b1+.1,62).add(b2-.12,-100,'out2').add(b2+.06,120,'in2');S.p(b2,'slash').p(b2+.14,'slash');H.p(b2-.06,'duck',{},'out2').p(b2+.1,'duck');
const b3=33.86;S.p(b3-.08,'slash',{lean:4});H.p(b3-.1,'duck',{hh:26});hitp(H,b3,'jab',{},.1);hitp(S,b3,'hurt',{},.1);H.W.add(b2,810).add(b3,811,'in2').add(b3+.1,811);H.x(b2,846).x(b3,828,'in2');S.x(b3-.05,716).x(b3+.45,664,'out');S.W.add(b3,130).add(b3+.4,150);
S.S.add(b3,1.36).add(b3+.3,1.74,'back');FX.push(['ring',b1,800,190,56],['burst',b1,800,190,8,64],['ring',b3,752,214,70],['burst',b3,752,214,8,76],['pulse',b3+.08,680,190,110]);
S.p(b3+.45,'menace');
// the leap
const J0=34.5,J1=36.05;H.x(b3+.1,828).x(J0-.05,850,'io').x(J1,726,'lin').x(J1+.5,726);H.p(b3+.35,'guard').p(J0-.06,'crouch',{hh:22}).p(J0+.2,'airover').p(J1-.3,'airover',{lean:-30}).p(J1,'smash',{},'in').p(J1+.45,'smash');H.jump(J0,J1,0,0,152,.46);
H.W.add(b3+.35,790).add(J0,780).add(J0+.25,700).add(J1-.25,690).add(J1,818,'in').add(J1+.5,818);
S.p(J0+.2,'menace',{neck:-26}).p(J1-.2,'block',{lean:-14}).p(J1,'crouch',{},'in');S.W.add(J0+.3,150).add(J1-.3,90).add(J1,90);S.look.add(33,[1,.1]).add(J0+.4,[1,.9]).add(J1,[1,.9]);S.x(J0,664).x(J1+.1,664);
FX.push(['ring',J1,668,240,190],['ring',J1+.08,668,240,120],['burst',J1,668,240,16,230]);
// ------------------------------------------------------------ 8. he thinks he won
H.p(J1+.85,'stand',{hh:47}).p(J1+1.0,'rest').p(J1+1.9,'rest');H.W.add(J1+.6,818).add(J1+1.0,650,'io');H.face(J1+1.05,1);H.look.add(J1+.6,[1,-.3]).add(J1+1.2,[1,.3]).add(J1+1.9,[1,.3]).add(J1+2.15,[-1,.2]).add(J1+2.4,[-1,.9]);
H.x(J1+.8,726).x(J1+1.2,740,'io').x(J1+2.6,740);
const GX=560,GT=36.75; // the giant grows behind him
S.S.add(J1,1.74).add(J1+.01,.2,'hold').add(GT,.2,'hold').add(GT+1.7,4.1,'io');S.Q.add(J1,1).add(GT,.5).add(GT+1.2,1);S.x(J1+.12,GX,'hold').x(39.4,GX);S.p(J1+.05,'crouch').p(GT+.3,'crouch',{neck:0}).p(GT+1.0,'rise').p(GT+1.75,'menace').p(GT+2.1,'menace',{neck:-4});S.eye.add(J1,.8).add(J1+.02,0,'hold').add(GT+1.35,0).add(GT+1.5,1,'out');
S.look.add(J1+.2,[1,-.6]).add(39,[1,-.8]);
H.p(38.3,'rest',{neck:10}).p(38.55,'startle',{fay:0,fby:0,hh:48,lean:-6},'out').p(38.8,'block',{hh:30,lean:-16});H.face(38.45,-1);H.x(38.7,740).x(39.1,762);H.W.add(38.3,650).add(38.8,630);
// the fist comes down
const K3=39.5;S.p(39.0,'gup').p(39.28,'gup',{lean:-14}).p(K3,'gdown',{},'in').p(K3+.35,'gdown');H.p(39.1,'crouch').p(39.24,'air').p(39.42,'roll',{},'out2').p(39.72,'land').p(40.0,'startle',{fay:0,fby:0,hh:44,lean:-14});H.x(39.14,762).x(39.52,872,'lin').x(39.9,900,'out2');H.jump(39.14,39.5,0,0,30);

// ------------------------------------------------------------ 9. the dark
const V0=40.05,V1=40.95,VC=41.35;
H.ballv=0;H.x(V1,900).x(V1+.02,480,'hold').x(49.0,480).x(51.0,604,'sine').x(51.95,604).x(52.4,615,'io').x(52.7,616).x(MG+.05,637,'io');
H.p(40.6,'startle',{fay:0,fby:0,hh:44,lean:-20}).p(41.0,'fly',{lean:-20,aA:150,aB:-150,rA:1,rB:1}).p(41.9,'airover',{lean:-10}).p(42.3,'air').p(42.42,'land',{},'in2').p(42.62,'land',{hh:21}).p(43.0,'kneel').p(43.9,'kneel').p(44.25,'kneel',{neck:4});
H.jmp.push({t0:V1+.02,t1:42.4,y0:330,y1:0,h:20,tp:.3});H.Y.add(V1,0).add(V1+.02,0);
H.rot.add(V1,0).add(42.36,360,'lin').add(42.37,0,'hold');H.face(41.0,1,.02).W.add(41,630);
H.look.add(39,[1,.9]).add(41,[1,0]).add(42.6,[.4,-.9]).add(43.8,[.4,-.9]).add(44.2,[1,.9]).add(50,[1,.8]).add(51,[1,.2]);H.eye.add(38.4,1).add(38.5,1.35).add(42.3,1.2).add(42.5,.2).add(43.6,.2).add(43.75,1.2).add(44.5,1);
const GV=812,SV=3.2;
S.x(V1,GX).x(V1+.02,GV,'hold').x(48.9,GV).x(51.0,676,'sine').x(51.95,676).x(52.4,662,'io').x(52.7,661).x(MG,650,'io');S.face(V1+.03,-1,.02);S.S.add(V1,4.1).add(V1+.02,SV,'hold').add(48.9,SV).add(51.0,1,'sine');S.eye.add(40.5,1).add(V1+.02,0,'hold').add(43.45,0).add(43.75,1.1,'out').add(44,.8).add(46.2,.8).add(46.8,1.05);
S.look.add(V1,[1,-.8]).add(V1+.05,[1,-.8]).add(48.9,[1,-.8]).add(51,[1,.1]);
S.p(41,'menace',{hh:49}).p(44.6,'menace',{hh:49});
// he lifts a fist, it lifts a fist
H.p(44.7,'rise').p(45.1,'guard').p(45.5,'fist').p(46.35,'fist',{lean:2}).p(46.75,'stand',{neck:6}).p(47.05,'stand',{lean:4,neck:22}).p(47.4,'stand',{neck:4}).p(47.65,'wave1').p(47.9,'wave2').p(48.15,'wave1').p(48.4,'wave2').p(48.75,'stand').p(49.1,'open').p(49.5,'open').p(49.9,'stand').p(50.95,'stand').p(51.3,'palm').p(51.9,'palm').p(52.35,'hug').p(MG+.25,'hug').p(MG+.7,'stand',{neck:8});
H.run(49.75,51.05,'walk',.25);
const LK=[44.75,48.95],lk0=S.link;S.link=t=>{if(t>LK[0]&&t<MG){const s=S.state(t),h=H.state(t-lerp(.16,.04,clamp((t-49)/2))),w=clamp((t-LK[0])/.5);return{...s,v:s.v.map((x,i)=>lerp(x,h.v[i],w)),vd:s.vd.map((x,i)=>lerp(x,h.vd[i],w))}}return lk0(t)};
H.mad=new Tr([[0,0],[20.1,0],[20.25,1],[25.6,1],[25.9,0],[27.9,0],[28.3,1],[36.3,1],[36.6,0],[44.9,0],[45.2,.9],[46.3,.9],[46.7,0]]);S.mad=new Tr([[0,0],[16.6,0],[17.0,.7],[19.7,.7],[19.9,0],[21.5,0],[22.2,1],[J1,1],[GT,1],[46.2,.9],[47.2,0]]);
H.blink=[4.95,8.7,10.95,12.45,14.1,14.5,18.7,30.4,37.2,46.95,48.6,50.5,53.95,55.1];S.blink=[17.3,18.0,29.9,38.9,46.7,48.9,51.6];
// ------------------------------------------------------------ 10. one again
H.face(53.6,1);H.p(53.75,'stand').p(53.95,'wave1').p(54.2,'wave2').p(54.45,'wave1').p(54.7,'wave2').p(55.0,'stand').p(55.3,'crouch').p(55.52,'airup').p(55.75,'air');H.eye.add(52.3,1).add(52.45,.1).add(MG+.6,.1).add(MG+.75,1.1).add(55.8,1).add(56.35,1).add(56.5,0);
H.look.add(52,[1,.2]).add(53.6,[.6,.1]).add(53.9,[0,.1]).add(55.0,[0,.1]).add(55.25,[1,.9]).add(55.9,[0,0]).add(56.4,[0,0]);
H.x(55.3,637).x(55.85,I1,'lin');H.jmp.push({t0:55.34,t1:55.88,y0:0,y1:I1Y,h:56,tp:.62});H.ball.add(55.62,[0,0,0]).add(55.9,[1,1,1],'io').add(T,[1,1,1]);H.Q.add(55.86,1).add(55.94,.7).add(56.08,1.12).add(56.22,1);

// ============================================================ colours
const hero=new Col([[0,FG],[SK+.25,FG],[SK+.8,INK],[V0+.6,INK],[V1,CREAM],[MG,CREAM],[MG+.4,FG]]),shade=new Col([[0,COB],[SK+.3,COB],[SK+.8,'#2b2ad0'],[V0+.6,'#2b2ad0'],[V1,'#5162ff'],[MG,'#5162ff'],[MG+.4,COB]]);
const heroF=new Col([[0,D?'#a9b3bf':'#59616b'],[SK+.25,D?'#a9b3bf':'#59616b'],[SK+.8,'#4b2230'],[V0+.6,'#4b2230'],[V1,'#b9ad97'],[MG,'#b9ad97'],[MG+.4,D?'#a9b3bf':'#59616b']]),shadeF=new Col([[0,COB],[15.7,COB],[16.7,D?'#3a47bd':'#2a38b4'],[SK+.3,D?'#3a47bd':'#2a38b4'],[SK+.8,'#1a1a86'],[V0+.6,'#1a1a86'],[V1,'#323eb0'],[MG,'#323eb0'],[MG+.05,COB]]);
const paper=new Col([[0,BG],[SK+.25,BG],[SK+.8,'#ffb45c'],[V0+.6,'#ffb45c'],[V1,VOID],[MG,VOID],[MG+.4,BG]]);
const letter=new Col([[0,FG],[1.7,FG],[3.0,DIM],[SK+.2,DIM],[SK+.8,'#c4371f'],[V1,'#c4371f'],[V1+.05,DIM],[56.2,DIM],[57.4,FG]]);
const gline=new Col([[0,D?'#3d444d':'#c9d0d8'],[SK+.2,D?'#3d444d':'#c9d0d8'],[SK+.8,INK],[V1,INK],[V1+.05,D?'#3d444d':'#c9d0d8']]);
const scarfC=new Col([[0,SUN],[SK+.25,SUN],[SK+.8,CREAM],[V0+.6,CREAM],[V1,SUN]]);
const spark=t=>t>SK&&t<V0?CREAM:SUN;

// ============================================================ camera
const shakes=[[2.15,2],[7.42,2],[15.8,3],[K1,9],[21.94,4],[23.0,5],[23.36,5],[23.72,5],[24.08,9],[K2,10],[26.22,5],[27.2,5],[28.4,4],[28.52,4],[DX+.15,9],[b1,7],[b3,8],[J1,20],[K3,24],[42.4,6]];
const rumble=new Tr([[0,0],[GT,0],[GT+1.4,3.4],[K3,3],[V1,0]]);
const cam=new Tr([[0,[480,230,1,0]],[1.55,[480,230,1,0]],[2.7,[600,226,1.5,0]],[3.4,[604,232,1.62,0]],[5.8,[600,226,1.55,0]],[7.2,[372,222,1.5,0]],[8.9,[366,222,1.58,0]],[10.3,[392,214,1.24,0]],[11.0,[410,266,1.5,0]],[13.2,[408,270,1.56,0]],[14.6,[400,274,1.6,0]],[15.35,[384,280,1.72,0]],[15.75,[352,260,1.75,0]],[17.4,[342,240,1.7,-1.2]],[18.2,[420,226,1.45,0]],[19.6,[500,214,1.26,0]],[20.2,[506,212,1.24,0]],[21.1,[620,212,1.36,0]],[21.5,[712,214,1.5,1.2]],[22.6,[792,230,1.6,0]],[23.0,[795,234,1.85,-1.5]],[23.5,[795,232,1.95,1.5]],[24.05,[795,226,2.1,0]],[24.9,[795,232,1.75,0]],[25.5,[806,228,1.8,-1.5]],[26.1,[836,214,1.55,0]],[27.0,[836,222,1.6,0]],[27.6,[822,212,1.5,0]],[28.6,[790,216,1.32,0]],[30.0,[762,210,1.2,0]],[31.35,[762,216,1.38,0]],[31.7,[762,214,1.46,1.6]],[32.4,[762,214,1.34,0]],[33.05,[780,214,1.55,-1.4]],[33.86,[752,220,1.72,1]],[34.5,[762,206,1.42,0]],[34.85,[772,140,1.36,-1]],[35.2,[772,108,1.34,-2]],[35.7,[746,136,1.36,-1]],[36.1,[690,214,1.5,2]],[36.6,[700,220,1.55,0]],[37.4,[738,222,1.75,0]],[38.5,[672,22,.72,0]],[39.2,[672,24,.73,-1]],[39.52,[690,70,.86,.8]],[40.95,[690,66,.84,0]],[40.96,[480,196,1.3,0],'hold'],[42.2,[480,196,1.3,0]],[43.3,[486,214,1.42,0]],[44.4,[640,62,.77,0]],[46.4,[640,64,.79,0]],[48.6,[646,68,.8,0]],[51.0,[640,210,1.75,0]],[52.2,[640,222,2.0,0]],[MG,[638,224,2.05,0]],[53.6,[640,238,1.5,0]],[54.2,[572,232,1.15,0]],[55.4,[480,230,1,0]],[T,[480,230,1,0]]]);
const shake=(t,ph)=>{let s=0;for(const[a,m]of shakes)if(t>=a&&t<a+.6)s+=m*Math.exp(-(t-a)*7)*Math.sin((t-a)*62+ph+a);return s+rumble.v(t)*Math.sin(t*47+ph*2)*Math.sin(t*13+ph)};
const camAt=t=>{const[x,y,z,r]=cam.at(t);return{x,y,z,r}};

// ============================================================ layers
const L=['sky','sun','back','world','grassb','dark','shadow','hero','grassf','fx','cover'];
const line=(a,b)=>`M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;
// --- sun: the dot of the first i
const sunX=new Tr([[0,183],[9.15,183],[10.5,150,'io'],[SK-.4,150],[SK+.6,762,'io'],[V1,762],[V1+.02,150,'hold'],[55.2,150],[56.4,183,'io']]),sunY=new Tr([[0,185.5],[9.15,185.5],[10.5,70,'io'],[SK-.4,70],[SK+.6,176,'io'],[V1,176],[V1+.02,70,'hold'],[55.2,70],[56.4,185.5,'io']]),sunR=new Tr([[0,14],[8.95,14],[9.1,17],[9.3,14],[10.5,22,'io'],[SK-.4,22],[SK+.7,112,'io'],[V1,112],[V1+.02,22,'hold'],[55.2,22],[56.4,14,'io']]);
const sunC=new Col([[0,FG],[8.9,FG],[9.1,SUN],[SK,SUN],[SK+.7,'#ffe3a1'],[V1,'#ffe3a1'],[V1+.02,SUN],[56.2,SUN],[57.0,FG]]);
const glow=new Tr([[0,0],[9.0,0],[9.6,1],[55.4,1],[56.4,0]]);
film.add('sun','circle',{an:{cx:t=>n1(sunX.v(t)),cy:t=>n1(sunY.v(t)),r:t=>n1(sunR.v(t)*(3.4-.7*clamp((sunR.v(t)-22)/90))+Math.sin(t*2)*1.5*glow.v(t)),opacity:t=>+(glow.v(t)*.9).toFixed(2)},st:{fill:'url(#glow)'},win:[8.9,56.5]});
film.add('sun','circle',{an:{cx:t=>n1(sunX.v(t)),cy:t=>n1(sunY.v(t)),r:t=>n1(sunR.v(t)),fill:t=>sunC.at(t)}});
film.add('sky','circle',{an:{cx:t=>n1(sunX.v(t)),cy:t=>n1(sunY.v(t)),r:new_r},st:{fill:'url(#dusk)'},win:[SK,V1]});
function new_r(t){return n1(E.io(clamp((t-SK)/.85))*1150)}
film.add('sky','rect',{st:{x:-700,y:-700,width:2600,height:1700,fill:'#12041c'},an:{opacity:t=>+(clamp((t-GT)/1.8)*.62).toFixed(2)},win:[GT,V1]});
// --- letters
const rest=[],tum=t=>null;const letters=GL.title.filter(g=>g.cs.length);
const fall=(cx,i)=>{const d=cx<560?-1:1,a=K3+.03+Math.abs(cx-600)/1500,u=rr(50,96),dur=rr(.55,.75),rot=d*rr(24,86),dx=d*rr(16,50),dy=rr(4,16);return t=>{const f=clamp((t-a)/dur);if(t>=V1||f<=0)return[0,0,0];return[dx*f,dy*f-u*4*f*(1-f)*.9,rot*E.sine(f)]}};
const falls={};
letters.forEach((g,i)=>{let cs=g.cs;const b=cs.reduce((a,c)=>[Math.min(a[0],c.b[0]),Math.min(a[1],c.b[1]),Math.max(a[2],c.b[2]),Math.max(a[3],c.b[3])],[1e9,1e9,-1e9,-1e9]);const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
 if(i==1||i==7)cs=cs.filter(c=>c.b[3]>220);if(i==4||i==7||i==10)return;const f=fall(cx,i);falls[i]=f;
 const wob=t=>{const e=t-MG;if(e<0||e>1.6)return 0;const d=clamp((e-Math.abs(cx-637)/900));return d>0?-26*Math.sin(d*7)*Math.exp(-d*4):0};
 const d=cs.map(c=>c.d).join('');film.add('world','path',{st:{d},tf:[['translate',t=>{const q=f(t);return[n1(q[0]),n1(q[1]+wob(t))]},.3],['rotate',t=>[n1(f(t)[2]),n1(cx),n1(cy)],.3]]})});
// apostrophe: letter, then scarf, then letter
const AP=letters[4],apc=[339,187];const apT=new Tr([[0,0],[TA,0],[TA+.4,1],[T,1]]);
const apPos=t=>{if(t<TA-.07)return[0,0,0];if(t<9){const p=H.sk(t);const pre=E.io(clamp((t-TA+.07)/.07));if(pre<1)return[(p.hA[0]-apc[0])*pre,(p.hA[1]-apc[1])*pre,0];const f=clamp((t-TA)/.5);const a=[p.hA[0]-apc[0],p.hA[1]-apc[1]],b=[p.sh[0]-apc[0],p.sh[1]-apc[1]];return[lerp(a[0],b[0],E.io(f)),lerp(a[1],b[1],E.io(f)),0]}
 const f=E.io(clamp((t-55.05)/.75)),q=H.sk(55.05).sh;return[lerp(q[0]-apc[0],0,f),lerp(q[1]-apc[1],0,f)-70*4*f*(1-f)*.8,f*360]};
const apC=new Col([[0,SUN],[57,SUN]]);
film.add('front','path',{st:{d:AP.cs[0].d,fill:SUN},an:{opacity:t=>+(t<TA+.45?1:t<8?1-clamp((t-TA-.45)/.2):clamp((t-55.02)/.08)).toFixed(2)},tf:[['translate',t=>apPos(t).slice(0,2).map(n1),.3],['rotate',t=>[n1(apPos(t)[2]),...apc],.5]]});
film.add('lshade','path',{st:{d:letters.filter((g,i)=>i!=4).map((g)=>g.cs.filter(c=>!(g.ch=='i'&&c.b[3]<=205&&g.x<800)).map(c=>c.d).join('')).join(''),fill:D?'#141a23':'#eceff4',transform:'matrix(1 0 -.62 -.64 188 500)'},win:[9.2,56.4],an:{opacity:t=>+(t<SK+.4?clamp((t-9.3)/1.1)*(1-clamp((t-SK)/.4)):clamp((t-MG)/.4)*(1-clamp((t-55.4)/.9))).toFixed(2)}});
// staff: the stem of his own i
const st0=[698.5,255];const stB=new Tr([[0,0],[28.38,0],[28.56,1,'io'],[39.3,1],[39.75,2,'out2'],[V1,2],[V1+.02,0,'hold']]);
const staff=t=>{const w=stB.v(t);let c=st0,a=0;if(w>0){const p=H.sk(t),h=p.hA;a=(p.W*p.F)*R;const off=0;let hc=[h[0]+Math.sin(a)*off,h[1]-Math.cos(a)*off];if(w<=1){c=[lerp(c[0],hc[0],w),lerp(c[1],hc[1],w)]}else{const g=w-1;c=[lerp(hc[0],706,g),lerp(hc[1],293,g)-90*4*g*(1-g)*.6];a+=g*9}}
 const l=45+4*clamp(w);return[[c[0]-Math.sin(a)*l,c[1]+Math.cos(a)*l],[c[0]+Math.sin(a)*l,c[1]-Math.cos(a)*l]]};
const stW=new Tr([[0,23],[28.38,23],[28.6,10,'io'],[V1,10],[V1+.02,23,'hold']]);
const stC=t=>t<28.2?letter.at(t):t<29?mixc(letter.at(t),hero.at(t),(t-28.2)/.4):t<V1?hero.at(t):letter.at(t);
film.add('mid','path',{an:{d:t=>line(...staff(t)),'stroke-width':t=>n1(stW.v(t)),stroke:stC},st:{fill:'none'}});
// sword: the t turned upside down
const grip=[880,200],tg=letters[10];const swB=new Tr([[0,0],[28.28,0],[28.46,1,'io'],[J1,1],[J1+.6,2,'out2'],[V1,2],[V1+.02,0,'hold']]);
const sword=t=>{const w=swB.v(t);if(w<=0)return[...grip,360,1];const p=S.sk(Math.min(t,J1)),h=p.hA;const a=p.W*p.F+180,k=lerp(1,1.16,clamp((p.S-1)/.7));if(w<=1)return[lerp(grip[0],h[0],w),lerp(grip[1],h[1],w),a,lerp(1,k,w)];const g=w-1;return[lerp(h[0],520,g),lerp(h[1],300-96,g)-120*4*g*(1-g)*.6,lerp(a,-346-360,g),k]};
film.add('mid','path',{st:{d:tg.cs.map(c=>c.d).join('')},an:{fill:t=>t<28.2?letter.at(t):t<29?mixc(letter.at(t),COB,(t-28.2)/.4):t<V1?(t<SK+.8?mixc(COB,'#2b2ad0',(t-SK-.2)/.6):'#2b2ad0'):letter.at(t)},tf:[['translate',t=>sword(t).slice(0,2).map(n1),.3],['rotate',t=>n1(sword(t)[2]),.6],['scale',t=>+sword(t)[3].toFixed(2),.02],['translate',()=>grip.map(v=>-v)]]});
// ground
film.add('ground','path',{st:{d:'M-600 301H1600','stroke-width':2,fill:'none'},an:{stroke:t=>gline.at(t)}});
film.add('ground','rect',{st:{x:-700,y:300,width:2600,height:500,fill:INK},an:{opacity:t=>+clamp((t-SK-.3)/.4).toFixed(2)},win:[SK+.3,V1]});
const subO=new Tr([[0,1],[2,1],[2.8,.0],[56.6,0],[57.5,1]]);film.add('ground','path',{st:{d:GL.sub.d,fill:D?'#9aa4b2':'#59636e'},an:{opacity:t=>+subO.v(t).toFixed(2)}});
film.add('ground','path',{st:{d:GL.end.d,fill:FG},an:{opacity:t=>+(clamp((t-54.2)/.6)*clamp((56.6-t)/.5)).toFixed(2)},win:[54.2,56.6]});
// clouds, birds, sparks in the wind
seed=91;const cx0=new Tr([[SK,0],[V1,-120]]);[[430,96,210,15],[610,58,150,10],[905,120,260,17],[1010,80,170,11],[720,238,190,8],[560,206,120,7],[960,226,140,7],[330,150,170,11]].forEach(([x,y,w,h],i)=>{const v=rr(.6,1.5),p=(a,b,c,e)=>`M${a} ${b}h${c}a${e} ${e} 0 0 1 0 ${2*e}h${-c}a${e} ${e} 0 0 1 0 ${-2*e}Z`;
 film.add('clouds','path',{win:[SK+.2,V1],st:{fill:i<4||i==7?'#ffd08a':'#ff9a55',d:p(x,y,w,n1(h/2))+p(n1(x+w*.22),n1(y-h*.8),n1(w*.5),n1(h/2))},an:{opacity:t=>+(clamp((t-SK-.35)/.5)*(i<4||i==7?.5:.75)*(1-.6*clamp((t-GT)/1.8))).toFixed(2)},tf:[['translate',t=>[n1(cx0.v(t)*v),0],.5]]})});
seed=13;const B0=[[0,0],[-22,9],[-40,22],[24,12],[46,20],[70,33]];const bird=(k,s)=>`M${-9*s} ${n1(-k*s)}Q${-4*s} ${n1(-k*s*.9-2)} 0 0Q${4*s} ${n1(-k*s*.9-2)} ${9*s} ${n1(-k*s)}`;const by=new Tr([[SK,[1130,96]],[DX,[880,84]],[DX+.2,[866,80]],[33.2,[420,-70]]]);
B0.forEach(([x,y],i)=>{const s=1-i*.07,d=(.42+i*.03).toFixed(2);film.add('clouds','g',{win:[SK+.5,33.2],st:{fill:'none',stroke:INK,'stroke-width':2.4,'stroke-linecap':'round','stroke-linejoin':'round'},tf:[['translate',t=>{const p=by.at(t);return[n1(p[0]+x),n1(p[1]+y+Math.sin(t*3+i)*3)]},.5]],raw:`<path d="${bird(6,s)}"><animate attributeName="d" dur="${d}s" repeatCount="indefinite" values="${bird(6,s)};${bird(-5,s)};${bird(6,s)}"/></path>`})});
const motes=(lay,win,n,col,box,mv,r0,r1,du,op)=>{for(let i=0;i<n;i++){const x=rr(box[0],box[1]),y=rr(box[2],box[3]),r=rr(r0,r1),d=rr(du[0],du[1]);let q;film.add(lay,'g',{win,raw:`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${col[i%col.length]}" opacity="0"><animate attributeName="opacity" dur="${d.toFixed(2)}s" begin="-${(q=d*rnd()).toFixed(2)}s" repeatCount="indefinite" values="0;${op};${op};0" keyTimes="0;.25;.7;1"/><animateTransform attributeName="transform" type="translate" dur="${d.toFixed(2)}s" begin="-${q.toFixed(2)}s" repeatCount="indefinite" values="0 0;${mv.map(v=>n1(v*rr(.6,1.3))).join(' ')}"/></circle>`})}};
motes('grassf',[SK+.8,V1],26,['#ffe9b8','#ffcf7a',CREAM],[380,1250,120,296],[-210,-46],1.1,2.6,[1.6,3.2],.95);
motes('dark',[V1+.2,MG],40,['#5162ff','#8b96ff','#ffffff'],[60,1230,-150,296],[8,-90],.7,2,[3.5,7],.7);
// grass of the duel
const blades=(n,x0,x1,h0,h1,col,lay,base,seed0)=>{seed=seed0;const N=10;for(let c=0;c<N;c++){const B=[];for(let i=0;i<n/N;i++)B.push([lerp(x0,x1,(c+rnd())/N),rr(h0,h1),rr(3,9),rr(1.5,2.6)]);const sh=k=>B.map(([x,h,l,w])=>{const o=-l*(1.2+k);return`M${n1(x-w)} ${base}Q${n1(x+o*.2)} ${n1(base-h*.55)} ${n1(x+o*1.7)} ${n1(base-h)}Q${n1(x+o*.35+w)} ${n1(base-h*.5)} ${n1(x+w)} ${base}Z`}).join('');
 const dur=rr(1.7,2.5).toFixed(2);const g=new Tr([[0,0],[SK+.35+c*.03,0],[SK+1.0+c*.03,1,'back'],[T,1]]);film.add(lay,'g',{st:{fill:col},win:[SK+.3,V1],raw:`<path d="${sh(0)}"><animate attributeName="d" dur="${dur}s" begin="-${rr(0,2).toFixed(2)}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.45;1" keySplines=".4 0 .6 1;.4 0 .6 1" values="${sh(0)};${sh(1.5)};${sh(0)}"/></path>`,tf:[['translate',()=>[0,base]],['scale',t=>[1,+g.v(t).toFixed(3)],.01],['translate',()=>[0,-base]]]})}};
blades(150,250,1290,14,40,'#5e1526','grassb',302,11);blades(110,250,1290,8,24,INK,'grassf',303,29);
// --- the dark
film.add('dark','rect',{st:{x:-1500,y:-1500,width:4500,height:3500,fill:VOID},win:[V1-.05,MG]});
film.add('dark','path',{st:{fill:VOID,'fill-rule':'evenodd'},an:{d:t=>{const r=n1(Math.max(.1,E.in2(clamp((t-MG)/.95))*1100));return`M-1500 -1500H3000V2000H-1500ZM${n1(637-r)} 240a${r} ${r} 0 1 0 ${n1(2*r)} 0a${r} ${r} 0 1 0 ${n1(-2*r)} 0Z`}},win:[MG,MG+.95],tol:1});
const coverX=t=>{const p=S.sk(Math.min(t,V1-.01));return[lerp(p.sh[0],p.sh[0],0),p.sh[1]]};
film.add('cover','circle',{st:{fill:VOID},an:{cx:t=>n1(coverX(V0)[0]),cy:t=>n1(coverX(V0)[1]),r:t=>n1(E.in2(clamp((t-V0)/(V1-V0-.05)))*1250),opacity:t=>+(1-clamp((t-V1-.1)/.35)).toFixed(2)},win:[V0,V1+.45]});
// water: ripples and the thin line that joins the two
const ripple=(t,x,s,o=.8)=>{for(let i=0;i<2;i++)film.add('dark','ellipse',{st:{fill:'none',stroke:'#5162ff',cx:x,cy:300},an:{rx:u=>n1(6+E.out2(clamp((u-t-i*.18)/1.7))*150*s),ry:u=>n1(1.5+E.out2(clamp((u-t-i*.18)/1.7))*20*s),opacity:u=>+(o*(1-clamp((u-t-i*.18)/1.7))).toFixed(2),'stroke-width':u=>n1(2.4*(1-clamp((u-t)/1.9))+.3)},win:[t+i*.18,t+i*.18+1.7]})};
ripple(42.4,480,1.5,1);ripple(45.1,486,.5);ripple(43.7,GV,2.4,.7);[50.0,50.45,50.9].forEach((t,i)=>{ripple(t,494+i*46,.5,.7)});ripple(52.3,640,.8);
film.add('dark','path',{st:{fill:'none',stroke:'#5162ff','stroke-linecap':'round'},an:{d:t=>{const h=H.sk(t),s=S.sk(t);const g=E.io(clamp((t-46.5)/.9)),x0=lerp(s.fA[0],h.fA[0],g);return`M${n1(s.fA[0])} 300L${n1(x0)} 300`},'stroke-width':t=>n1(2+2*Math.sin(t*6)**2),opacity:t=>+(clamp((t-46.5)/.3)*clamp((52.3-t)/.4)).toFixed(2)},win:[46.5,52.3]});
film.add('dark','ellipse',{win:[43.5,MG],st:{fill:'url(#aura)'},an:{cx:t=>n1(S.sk(t).head[0]),cy:t=>n1(S.sk(t).head[1]+30*S.S.v(t)),rx:t=>n1(150*S.S.v(t)),ry:t=>n1(170*S.S.v(t)),opacity:t=>+(clamp((t-43.5)/1.2)*.9*clamp((MG-t)/.4)).toFixed(2)}});
const flip=(A,part)=>t=>A.body(t,part).replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,x,y)=>`${n1(+x+Math.sin(t*2.2+y*.11)*1.6)} ${n1(602-y)}`);
for(const[A,c,w0,o]of[[H,'#5162ff',42.3,.42],[S,'#5162ff',43.7,.2]]){film.add('dark','g',{win:[w0,MG],st:{fill:'none',stroke:c,'stroke-linecap':'round','stroke-linejoin':'round'},an:{opacity:t=>+(o*clamp((t-w0)/.6)).toFixed(2)},raw:[0,1].map(k=>film.el('path',{win:[w0,MG],an:{d:flip(A,k),'stroke-width':t=>n1(8*A.S.v(t))},tol:1.6,fps:30})).join('').replace(/ visibility="hidden"/g,'').replace(/<animate attributeName="visibility"[^>]*\/>/g,'')+film.el('path',{win:[w0,MG],an:{d:t=>{const h=A.sk(t).head;return`M${n1(h[0])} ${n1(602-h[1])}h.1`},'stroke-width':t=>n1(28*A.S.v(t))},tol:1.2,fps:30}).replace(/ visibility="hidden"/g,'').replace(/<animate attributeName="visibility"[^>]*\/>/g,'')})}
// --- the two
const sOp=new Tr([[0,0],[9.4,0],[10.2,.85],[15.6,.85],[16.2,1],[J1-.005,1],[J1,0,'hold'],[GT,0],[GT+.02,1,'hold'],[V1,1],[V1+.02,0,'hold'],[43.6,0],[44.7,1],[MG-.24,1],[MG-.03,0],[MG+.3,.0],[MG+1.0,.75],[55.2,.75],[55.6,0],[T,0]]);
const smoke=new Tr([[0,0],[16.3,0],[17.2,1],[19.4,1],[19.7,.35],[21.4,.35],[22,1],[J1,1],[GT+.6,.2],[GT+1.7,1],[51,1],[52.6,.1],[T,.1]]);
const act=(A,id,col,opt)=>{const fc=opt.far;const wins=opt.win;const w=t=>n1(8*A.S.v(t));
 for(const win of wins){film.add(opt.lay,'g',{win,st:{fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},an:{stroke:t=>col.at(t),...(opt.op?{opacity:t=>+opt.op.v(t).toFixed(2)}:{})},
  raw:strip(film.el('path',{win,an:{d:t=>A.body(t,1),'stroke-width':w,stroke:t=>fc.at(t)},tol:.65}))+strip(film.el('path',{win,an:{d:t=>A.body(t),'stroke-width':w},tol:.55}))+strip(film.el('path',{win,an:{d:t=>A.headD(t),'stroke-width':t=>n1(28*A.S.v(t))},tol:.3}))})}};
const strip=s=>s.replace(/ visibility="hidden"/,'').replace(/<animate attributeName="visibility"[^>]*\/>/,'');
const sm=[[-9,5,9,6.4],[-3,11,8,5.6],[5,11,7,4.6]].map(([ox,oy,len,w0],i)=>strand({T:53,t0:16,n:5,len:len*1.2,g:-430,damp:.955,w0:w0*1.15,w1:.6,scale:t=>S.S.v(t),grow:t=>.25+smoke.v(t)*.75,anchor:t=>{const p=S.sk(t);return[p.head[0]+ox*p.F*p.S,p.head[1]-oy*p.S*.8]},stiff:t=>{const v=(S.X.v(t+.03)-S.X.v(t-.03))/.06/S.S.v(t),F=S.F.v(t),a=clamp(v/420,-1.3,1.3);const x=-F*.42-a*.9+(i-1)*.16+Math.sin(t*6+i*1.7)*.12,y=-1+Math.abs(a)*.45;const l=Math.hypot(x,y);return{x:x/l,y:y/l,k:.16}},wind:(t,x,f)=>[(-S.F.v(t)*230+Math.sin(t*7+i*2+f*4)*190)*S.S.v(t),Math.sin(t*5+i)*60]}));
for(const win of[[16.3,J1],[GT+.4,V1],[43.6,MG]])for(const s of sm)film.add('shadow','path',{win,an:{d:s,fill:t=>shade.at(t),opacity:t=>+(sOp.v(t)*clamp(smoke.v(t)*3)).toFixed(2)},tol:1.2,fps:20});
act(S,'s',shade,{far:shadeF,lay:'shadow',win:[[9.4,J1],[GT,V1],[43.6,55.7]],op:sOp});
for(const win of[[15.36,J1],[GT+1.3,V1],[43.45,MG-.12]])film.add('shadow','path',{win,st:{fill:'none',stroke:'#fff','stroke-linecap':'round'},an:{d:t=>S.eyes(t),'stroke-width':t=>n1(3.8*S.S.v(t))},tol:.4});
// scarf behind him
const scG=new Tr([[0,.02],[TA+.35,.02],[8.3,1,'out'],[55.0,1],[55.3,.02],[T,.02]]);
const wnd=new Tr([[0,-160],[9,-200],[SK,-200],[SK+1,-560],[31.3,-640],[32.5,-420],[36.6,-420],[38,-700],[V1,-60],[MG,-60],[MG+.4,-460],[54.5,-240],[T,-200]]);
const sc=[0,1].map(i=>strand({T,t0:6,n:6,len:i?8.2:10.6,g:300,damp:.975,w0:4.6,w1:i?2.6:3.6,grow:t=>scG.v(t),anchor:t=>{const p=H.sk(t);return[p.sh[0]-4*p.F,p.sh[1]-4]},wind:(t,x,f)=>[(wnd.v(t)*(H.F.v(t)>0||t>SK?1:t<9.2?-1:.5))*(1+.5*Math.sin(t*3.1+f*2+i)),Math.sin(t*8.3+f*5+i*1.7)*200-60]}));
const swin=[TA+.35,55.3];for(const s of sc)film.add('hero','path',{win:swin,an:{d:s,fill:t=>scarfC.at(t)},tol:1,fps:24});
act(H,'h',hero,{far:heroF,lay:'hero',win:[[0,T]]});
film.add('hero','path',{win:swin,st:{fill:'none','stroke-linecap':'round'},an:{d:t=>{const p=H.sk(t),a=p.sh,F=p.F||1,g=clamp(scG.v(t)*2);return`M${n1(a[0]-5*F*g)} ${n1(a[1]-5)}L${n1(a[0]+5*F*g)} ${n1(a[1]-3)}`},stroke:t=>scarfC.at(t),'stroke-width':t=>n1(9*clamp(scG.v(t)*2))},tol:.4});
film.add('hero','path',{win:[3.1,56.6],st:{fill:'none','stroke-linecap':'round'},an:{d:t=>H.eyes(t),stroke:t=>paper.at(t),'stroke-width':t=>3.8},tol:.35});
// --- pieces of the broken shadow
seed=77;for(let i=0;i<15;i++){const a=rr(-170,-10)*R,v=rr(120,330),r=rr(5,15),x0=664+rr(-14,14),y0=246+rr(-30,30),fx=clamp(x0+Math.cos(a)*v*.9,420,980),h=rr(30,120),d=rr(.5,.85),g0=GT-.1+rr(0,.35);
 const pos=t=>{if(t<J1+d){const f=(t-J1)/d;return[lerp(x0,fx,f),lerp(y0,297,f*f)-h*4*f*(1-f)]}const f=E.in2(clamp((t-g0)/.55));return[lerp(fx,GX+rr(0,0),f),297]};
 film.add('shadow','path',{win:[J1,GT+.75],st:{fill:'none',stroke:'#2b2ad0','stroke-linecap':'round'},an:{d:t=>{const p=pos(t),q=pos(t-.03);const wob=t>J1+d?Math.sin(t*9+i)*2:0;return`M${n1(p[0]-3-wob)} ${n1(p[1])}L${n1(p[0]+3+wob+(p[0]-q[0])*.4)} ${n1(p[1])}`},'stroke-width':t=>n1(r*(t<J1+.05?1.6:1))},tol:.6,fps:30})}
// --- effects
for(const f of FX){const[k,t,x,y,r,rb]=f;const C=k=='pulse'?(t>SK?'#2b2ad0':COB):spark(t);
 if(k=='pulse')for(const d of[0,.09])film.add('fx','circle',{win:[t+d,t+d+.5],st:{cx:x,cy:y,fill:'none',stroke:C},an:{r:u=>n1(6+(r-6)*E.out(clamp((u-t-d)/.5))),'stroke-width':u=>n1(10*(1-clamp((u-t-d)/.5))**1.6+.1)},fps:30});
 if(k=='ring')film.add('fx','circle',{win:[t+.03,t+.4],st:{cx:x,cy:y,fill:'none',stroke:C},an:{r:u=>n1(r*.35+r*.75*E.out(clamp((u-t-.03)/.37))),'stroke-width':u=>n1(4.5*(1-clamp((u-t-.03)/.37))**1.4+.1),opacity:u=>+(1-clamp((u-t-.03)/.37)**2).toFixed(2)},fps:30});
 if(k=='burst'){seed=Math.round(t*100)+3;const n=r+3,rot=rnd()*6,B=[],K=[];for(let i=0;i<n;i++){B.push([(i+rr(-.32,.32))/n*6.283+rot,rr(.6,1.25),rr(2.2,4.6)]);K.push([(i+.5)/n*6.283+rot,rr(.55,1.15)])}
  const star=(u,q)=>{const f=clamp((u-t)/.2),g=(f<.25?E.out(f/.25):1-E.in2((f-.25)/.75))*q;let p='';K.forEach(([a,l],i)=>{const a2=a+3.1416/n,o=rb*.5*l*g,c=rb*.17*g;p+=`${i?'L':'M'}${n1(x+Math.cos(a)*o)} ${n1(y+Math.sin(a)*o)}L${n1(x+Math.cos(a2)*c)} ${n1(y+Math.sin(a2)*c)}`});return p+'Z'};
  film.add('fx','path',{win:[t,t+.2],st:{fill:t>SK&&t<V0?'#ff5a2e':SUN},an:{d:u=>star(u,1)},fps:40});film.add('fx','path',{win:[t,t+.2],st:{fill:'#fff8e8'},an:{d:u=>star(u,.62)},fps:40});
  film.add('fx','path',{win:[t+.03,t+.42],st:{fill:C},an:{d:u=>{const f=clamp((u-t-.03)/.39),a=E.out(f),b=E.out(clamp(f*1.15-.2)/.95);return B.map(([g,l,w])=>{const c=Math.cos(g),q=Math.sin(g),r0=12+rb*l*b*1.05,r1=16+rb*l*a*1.15,rm=(r0*.35+r1*.65),h=w*(1-f);return`M${n1(x+c*r0)} ${n1(y+q*r0)}L${n1(x+c*rm-q*h)} ${n1(y+q*rm+c*h)}L${n1(x+c*r1)} ${n1(y+q*r1)}L${n1(x+c*rm+q*h)} ${n1(y+q*rm-c*h)}Z`}).join('')}},fps:30})}
 if(k=='cut')film.add('fx','path',{win:[t,t+.6],st:{fill:CREAM},an:{d:u=>{const f=clamp((u-t)/.6),w=7*(1-f)**2,l=r*E.snap(clamp(f*2));return`M${n1(x-l)} ${n1(y+6)}L${n1(x)} ${n1(y-w)}L${n1(x+l)} ${n1(y-6)}L${n1(x)} ${n1(y+w)}Z`}},fps:30})}
const dust=(t,x,s=1,dir=0)=>{seed=Math.round(t*77)+5;const B=[];for(let i=0;i<7;i++)B.push([dir?dir*rr(10,60):rr(-46,46),rr(4,22),rr(0,6)]);film.add('fx','path',{win:[t,t+.5],st:{fill:'none','stroke-linecap':'round',opacity:.75},an:{stroke:u=>t>SK&&t<V1?'#f0a25a':D?'#59636e':'#aeb6c0',d:u=>{const f=E.out2(clamp((u-t)/.5));return B.map(([a,b,c])=>`M${n1(x+a*s*f)} ${n1(297-c-b*s*f)}h.1`).join('')},'stroke-width':u=>n1(9*s*Math.sin(Math.PI*(.25+.75*clamp((u-t)/.5)))+.1)},fps:30})};
[[2.15,652,.8],[4.3,610,.7],[6.95,392,.7,1],[7.42,335,1],[13.7,330,.8],[15.8,284,1],[19.15,640,.7,-1],[21.04,560,.9,-1],[21.94,838,1.2],[26.22,886,1.4],[27.2,886,1.3],[28.42,850,.9],[28.55,738,.9],[DX+.02,628,1.3,-1],[DX+.02,896,1.3,1],[DX+.38,880,1.4,1],[DX+.38,644,1.4,-1],[J0,846,1.1],[J1,664,2.6],[J1+.06,712,1.6],[39.55,872,1.2],[55.34,637,.8]].forEach(a=>dust(...a));dust(K3,700,4);
const trail=(win,ends,col,o,len=.085)=>film.add('trail','path',{win,st:{fill:col,opacity:o},an:{d:t=>{const N=6,A=[],B=[];for(let i=0;i<=N;i++){const[p,q]=ends(Math.max(win[0]-.05,t-len*i/N));const f=i/N;A.push(p);B.unshift([lerp(q[0],p[0],f*.9),lerp(q[1],p[1],f*.9)])}return'M'+A.concat(B).map(p=>`${n1(p[0])} ${n1(p[1])}`).join('L')+'Z'}},tol:.8,fps:60});
const stEnd=k=>t=>{const[a,b]=staff(t);const p=k?b:a,q=k?a:b;return[p,[lerp(p[0],q[0],.42),lerp(p[1],q[1],.42)]]};const swEnd=t=>{const[x,y,a,k]=sword(t),c=Math.cos(a*R),q=Math.sin(a*R),P=l=>[x-q*l*k,y+c*l*k];return[P(104),P(34)]};
const TC=D?'#8f9aa8':'#9aa3ad';trail([28.72,29.5],stEnd(0),TC,.5);trail([28.72,29.5],stEnd(1),TC,.5);trail([28.5,29.25],swEnd,COB,.4);
for(const w of[[DX+.02,DX+.42],[b1-.08,b1+.1],[b1+.14,b2-.08],[b2-.1,b2+.16]])trail(w,swEnd,CREAM,.75);for(const w of[[DX+.1,DX+.42],[J1-.22,J1+.04]])for(const k of[0,1])trail(w,stEnd(k),CREAM,.7);
for(const[A,C,t0]of[[H,INK,DX+.05],[S,'#2b2ad0',DX+.05]])[0,.045,.09,.135].forEach((d,i)=>{const t=t0+d;film.add('trail','g',{win:[t,t+.3],st:{fill:'none',stroke:C,'stroke-linecap':'round','stroke-linejoin':'round'},an:{opacity:u=>+(.4*(1-clamp((u-t)/.3))).toFixed(2)},raw:`<path d="${A.body(t)}${A.body(t,1)}" stroke-width="${n1(8*A.S.v(t))}"/><path d="${A.headD(t)}" stroke-width="${n1(28*A.S.v(t))}"/>`})});
for(const[y,o]of[[150,0],[178,.03],[206,.05],[166,.07]])film.add('trail','path',{win:[21.14+o,21.46+o],st:{fill:'none',stroke:TC,'stroke-width':2.6,'stroke-linecap':'round',opacity:.7},an:{d:u=>{const f=clamp((u-21.14-o)/.32);return line([lerp(545,672,E.in2(f)),y],[lerp(560,676,E.out2(f)),y+6])}},fps:30});
// speed lines of the dash
for(const[y,d,o]of[[226,1,0],[250,-1,.02],[204,1,.04],[272,-1,.03],[190,-1,.01]])film.add('fx','path',{win:[DX+o,DX+o+.3],st:{fill:'none',stroke:CREAM,'stroke-width':2.4,'stroke-linecap':'round',opacity:.8},an:{d:u=>{const f=clamp((u-DX-o)/.3),a=lerp(600,930,E.in2(f)),b=lerp(600,930,E.out2(f));const m=v=>d>0?v:1530-v;return line([m(a),y],[m(b),y])}},fps:30});
film.add('top','rect',{st:{width:960,height:460,fill:CREAM},an:{opacity:t=>+(.5*(1-clamp((t-J1)/.22))).toFixed(2)},win:[J1,J1+.22]});
film.add('top','rect',{st:{width:960,height:460,fill:CREAM},an:{opacity:t=>+(.8*(1-clamp((t-MG-.05)/.5))*clamp((t-MG+.12)/.12)).toFixed(2)},win:[MG-.12,MG+.55]});
// --- flowers where the light passed
seed=41;const FC=[SUN,COB,'#ff6b57','#ffd98a'];for(let i=0;i<22;i++){const x=40+i*41+rr(-13,13),h=rr(16,44),k=rr(4,7.5),c=FC[i%4],a=MG+.45+Math.abs(x-637)/520+rr(0,.15),q=rr(-8,8);const g=new Tr([[0,0],[a,0],[a+.7,1,'back'],[56.3+i*.012,1],[56.9+i*.012,0,'io'],[T,0]]);
 const pet=[0,1,2,3,4].map(j=>{const b=j*1.2566-1.57;return`M${n1(q+Math.cos(b)*k*.9)} ${n1(-h+Math.sin(b)*k*.9)}h.1`}).join('');
 film.add('flowers','g',{win:[a,57.3],tf:[['translate',()=>[n1(x),301]],['scale',t=>+g.v(t).toFixed(3),.01]],raw:`<path d="M0 0Q${n1(q*.2)} ${n1(-h*.5)} ${n1(q)} ${n1(-h)}M${n1(q*.1)} ${n1(-h*.35)}q${i%2?7:-7} -2 ${i%2?9:-9} -8" fill="none" stroke="${D?'#3f8f63':'#4b9a6b'}" stroke-width="2.2" stroke-linecap="round"/><path d="${pet}" stroke="${c}" stroke-width="${n1(k*1.35)}" stroke-linecap="round"/><path d="M${n1(q)} ${n1(-h)}h.1" stroke="${c==SUN?'#fff3dc':'#ffb02e'}" stroke-width="${n1(k*.9)}" stroke-linecap="round"/>`})}

// ============================================================ put it together
if(process.env.SZ)for(const k in film.L)console.log(k,(film.L[k].join('').length/1024|0),film.L[k].map(x=>x.length/1024|0).filter(x=>x>15).join(' '));
const g=(n,extra='')=>(film.L[n]||[]).join('');
const camT=(type,fn,tol)=>[type,fn,tol];
const lettersG=film.el('g',{an:{fill:t=>letter.at(t)},raw:g('world')});
const world=g('sky')+g('sun')+g('clouds')+g('lshade')+lettersG+g('ground')+g('mid')+g('grassb')+g('flowers')+g('dark')+g('trail')+g('shadow')+g('hero')+g('front')+g('grassf')+g('fx')+g('cover');
// sword and staff sit above the dark only while they are letters again under it, so they stay below it
const cg=film.el('g',{raw:world,tf:[['translate',t=>[n1(480+shake(t,0)),n1(230+shake(t,2)*.7)],.25],['rotate',t=>+(camAt(t).r).toFixed(2),.05],['scale',t=>+camAt(t).z.toFixed(4),.003],['translate',t=>{const c=camAt(t);return[(-c.x).toFixed(1),(-c.y).toFixed(1)]},.25]]});
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 460" width="960" height="460" role="img"><title>Hi, I'm Nikit. The dot of an i wakes up, fights its own shadow, and finds out they were never two.</title><defs><linearGradient id="dusk" gradientUnits="userSpaceOnUse" x1="0" y1="-120" x2="0" y2="310"><stop offset="0" stop-color="#d3301f"/><stop offset=".55" stop-color="#ff7a2f"/><stop offset="1" stop-color="#ffb45c"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="${SUN}" stop-opacity=".55"/><stop offset=".45" stop-color="${SUN}" stop-opacity=".16"/><stop offset="1" stop-color="${SUN}" stop-opacity="0"/></radialGradient><radialGradient id="aura"><stop offset="0" stop-color="#3a49d8" stop-opacity=".5"/><stop offset="1" stop-color="#3a49d8" stop-opacity="0"/></radialGradient><clipPath id="f"><rect width="960" height="460"/></clipPath></defs><rect width="960" height="460" fill="${BG}"/><g clip-path="url(#f)">${cg}${g('top')}</g></svg>`;
fs.writeFileSync(OUT,svg);console.log(OUT,(svg.length/1024|0)+' KB','gz '+(require('zlib').gzipSync(svg).length/1024|0)+' KB');
