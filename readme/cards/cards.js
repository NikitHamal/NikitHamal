/* Draws everything under the film in the profile README: node cards.js
   Needs @napi-rs/canvas (only to measure letter pairs and set the lettering inside the pictures). */
const fs=require('fs'),path=require('path'),here=__dirname;
const C=require(process.env.CANVAS||'@napi-rs/canvas');
const TYPE=require('./src/type.json');
for(const f of['press','parts','things'])require('./src/'+f+'.js');
if(process.env.FONTS)for(const w of[300,400,500])C.GlobalFonts.registerFromPath(path.join(process.env.FONTS,`poppins-${w}-latin.ttf`),'P'+w);

// ---- the Labs palette ------------------------------------------------------------------------------------------------
const THEMES={
  light:{s1:'#F6F6F8',s2:'#EDEDF1',s3:'#DEDFE5',chip:'#FFFFFF',ink:'#16120E',ink2:'#484951',ink3:'#676873',
    tones:{pink:['#FBE5E6','#A3384E'],green:['#E4F0E3','#2C6741'],indigo:['#E8EDFA','#1C3276'],amber:['#FCF0D5','#9A5E08']}},
  dark:{s1:'#17181E',s2:'#212229',s3:'#30323B',chip:'#262830',ink:'#F4EFE7',ink2:'#C6C7CD',ink3:'#A6A8B4',
    tones:{pink:['#2D1A20','#F3A8B8'],green:['#162419','#9AD2A8'],indigo:['#161F3A','#B4CBFF'],amber:['#2C2311','#F1C267']}}};
const MAIN={ground:'#171411',edge:'#C08B33',ink:'#FFFFFF',soft:'#CFC8BE'};

// ---- type ------------------------------------------------------------------------------------------------------------
const mc=C.createCanvas(8,8).getContext('2d'),kerns=new Map();
const kern=(w,a,b)=>{const k=w+a+b;if(!kerns.has(k)){if(/[\ue000]/.test(a+b)){kerns.set(k,0);return 0;}mc.font=`1000px P${w}`;kerns.set(k,Math.round(mc.measureText(a+b).width-mc.measureText(a).width-mc.measureText(b).width));}return kerns.get(k);};
const n=v=>String(Math.round(v*100)/100);
function measure(s,w,size,track=0){let x=0;for(let i=0;i<s.length;i++)x+=(TYPE[w][s[i]][0]+(i?kern(w,s[i-1],s[i]):0))*size/1000+(i?track*size:0);return x;}
const used=new Map();let defs='';
const glyph=(w,c)=>{const k=w+c;if(!used.has(k)){const id='g'+used.size.toString(36);used.set(k,id);defs+=`<path id="${id}" d="${TYPE[w][c][1]}"/>`;}return used.get(k);};
function type(s,x,y,{w=400,size=15,fill,track=0,anchor='start'}={}){
  if(anchor==='end')x-=measure(s,w,size,track);if(anchor==='middle')x-=measure(s,w,size,track)/2;
  let o='',p=0;for(let i=0;i<s.length;i++){if(i)p+=kern(w,s[i-1],s[i])+track*1000;if(s[i]!==' ')o+=`<use href="#${glyph(w,s[i])}" x="${Math.round(p)}"/>`;p+=TYPE[w][s[i]][0];}
  return`<g fill="${fill}" transform="translate(${n(x)} ${n(y)}) scale(${+(size/1000).toFixed(5)} ${-(size/1000).toFixed(5)})">${o}</g>`;
}
function wrap(s,width,w,size,track=0){const L=[''];for(const word of s.split(' ')){const t=L.at(-1)?L.at(-1)+' '+word:word;if(measure(t,w,size,track)>width&&L.at(-1))L.push(word);else L[L.length-1]=t;}
  // no single short word left on the last line
  if(L.length>1&&L.at(-1).length<10&&!L.at(-1).includes(' ')&&L.at(-2).split(' ').length>2){const q=L.at(-2).split(' '),m=q.pop();if(measure(m+' '+L.at(-1),w,size,track)<=width){L[L.length-2]=q.join(' ');L[L.length-1]=m+' '+L.at(-1);}}return L;}
const block=(s,x,y,width,lead,o)=>{const L=wrap(s,width,o.w,o.size,o.track);return{svg:L.map((l,i)=>type(l,x,y+i*lead,o)).join(''),end:y+(L.length-1)*lead,lines:L.length};};

// ---- shapes ----------------------------------------------------------------------------------------------------------
const tile=(x,y,w,h,r)=>{const[a,b,c,d]=Array.isArray(r)?r:[r,r,r,r];return`M${n(x+a)} ${n(y)}H${n(x+w-b)}a${b} ${b} 0 0 1 ${b} ${b}V${n(y+h-c)}a${c} ${c} 0 0 1 ${-c} ${c}H${n(x+d)}a${d} ${d} 0 0 1 ${-d} ${-d}V${n(y+a)}a${a} ${a} 0 0 1 ${a} ${-a}Z`;};
const arrow=(cx,cy,r,ground,ink)=>`<circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="${ground}"/><path d="M${n(cx-r*.28)} ${n(cy+r*.28)}L${n(cx+r*.28)} ${n(cy-r*.28)}M${n(cx-r*.16)} ${n(cy-r*.28)}h${n(r*.44)}v${n(r*.44)}" fill="none" stroke="${ink}" stroke-width="${n(Math.max(1.3,r*.1))}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---- pictures: printed by the ink press, kept as runs of dots per ink, so they stay sharp at any size ------------------
const plates=new Map();
function picture(scene,dark,cols,rows){
  const key=[scene,dark,cols,rows].join();if(plates.has(key))return plates.get(key);
  const spec=InkPress.thing(scene),r=InkPress.renderStillPixels({scene:spec,dark,width:cols,height:rows,dot:1}),px=new Uint8Array(r.pixels.buffer),by=new Map();
  for(let y=0;y<r.H;y++)for(let x=0;x<r.W;){const i=(y*r.W+x)*4;if(px[i+3]<128){x++;continue;}const c=px[i]<<16|px[i+1]<<8|px[i+2];let e=x+1;while(e<r.W){const j=(y*r.W+e)*4;if(px[j+3]<128||(px[j]<<16|px[j+1]<<8|px[j+2])!==c)break;e++;}
    if(!by.has(c))by.set(c,{d:'',x:0,y:-1});const q=by.get(c);q.d+=q.y<0?`M${x} ${y}.5h${e-x}`:y===q.y?`m${x-q.x} 0h${e-x}`:`m${x-q.x} ${y-q.y}h${e-x}`;q.x=e;q.y=y;x=e;}
  const out=[...by].map(([c,q])=>`<path stroke="#${c.toString(16).padStart(6,'0')}" d="${q.d}"/>`).join('');plates.set(key,out);return out;
}
const print=(scene,dark,x,y,w,h,cell,clip)=>`<g clip-path="url(#${clip})"><g transform="translate(${n(x)} ${n(y)}) scale(${cell})" fill="none" stroke-width="1.04">${picture(scene,dark,Math.round(w/cell),Math.round(h/cell))}</g></g>`;

const fade=(a,b)=>`<linearGradient id="f" gradientUnits="userSpaceOnUse" x1="${a}" x2="${b}"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="424" height="160"><rect width="424" height="160" fill="url(#f)"/></mask>`;
const files={};
function save(name,W,H,title,draw){for(const mode of['light','dark']){used.clear();defs='';const body=draw(THEMES[mode],mode==='dark');
  const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"><title>${title}</title><defs>${defs}</defs>${body}</svg>`;fs.writeFileSync(path.join(here,`${name}-${mode}.svg`),s);files[name+'-'+mode]=s.length;}}
const both=(name,wide,narrow,title)=>{save(name,...wide.slice(0,2),title,wide[2]);save(name+'-s',...narrow.slice(0,2),title,narrow[2]);};

// ---- intro -----------------------------------------------------------------------------------------------------------
const INTRO='I build tiny AI models, Android apps, Django backends and SvelteKit sites, and I write about non-duality.',ROLE='COO at Consica Labs, Nepal.';
const intro=(W,size,lead,top,H,own)=>[W,H,T=>{const w=s=>wrap(s,W-4,300,size,-.035),all=own?[...w(INTRO),...w(ROLE)]:w(INTRO+' '+ROLE);let left=INTRO.length,o='';
  all.forEach((l,i)=>{const a=l.slice(0,Math.max(0,left)),b=l.slice(Math.max(0,left)),y=top+i*lead;if(a)o+=type(a,0,y,{w:300,size,fill:T.ink,track:-.035});if(b.trim())o+=type(b.trimStart(),a?measure(a,300,size,-.035)+(b[0]===' '?size*.22:0):0,y,{w:300,size,fill:T.ink3,track:-.035});left-=l.length+1;});return o;}];
both('intro',intro(848,25,34,28,72),intro(360,17.6,24.5,20,106,1),INTRO+' '+ROLE);

// ---- section headings --------------------------------------------------------------------------------------------------
for(const[h,id]of[['Work','work'],['Tiny AI models','models'],['Stack','stack'],['Essays','essays'],['Contact','contact']])both('head-'+id,[594,32,T=>type(h,0,25,{w:300,size:27,fill:T.ink,track:-.04})],[252,28,T=>type(h,0,22,{w:300,size:22,fill:T.ink,track:-.035})],h);
const pill=(W,H,h,size,pad,label)=>[W,H,T=>{const w=measure(label,500,size)+pad*2+size*1.35,x=W-w,y=H-h-2;return`<path d="${tile(x,y,w,h,h/2)}" fill="${T.s2}"/>`+type(label,x+pad,y+h/2+size*.35,{w:500,size,fill:T.ink})+`<path transform="translate(${n(x+w-pad-size*.62)} ${n(y+h/2)}) scale(${n(size/15)})" d="M-4.5 0H4.5M1-3.7L4.7 0 1 3.7" fill="none" stroke="${T.ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;}];
both('all-essays',pill(254,32,28,12,13,'All essays'),pill(108,28,25,11,11,'All essays'),'All essays');
both('all-models',pill(254,32,28,12,13,'Hugging Face'),pill(108,28,25,11,9,'Hugging Face'),'All models on Hugging Face');

// ---- work ------------------------------------------------------------------------------------------------------------
const WORK=[
  ['lami','Lami Nepal','Flutter, Firebase','Matrimonial and spiritual services, with real-time chat and full Nepali localization.','pink','project:lami'],
  ['nebians','NEBians','Kotlin, Django','Study tools, forums and a result checker for Nepali NEB students, on Android and the web.','green','pop:nebians'],
  ['astroweb','AstroWeb','SvelteKit','Free Vedic astrology on the web: Kundali, Dasha calculations and insights.','indigo','project:astro'],
  ['consica','Consica Labs','COO','Where I run operations and ship product.','amber','pop:consica']];
WORK.forEach(([id,name,label,text,tone,scene],i)=>{
  const right=i%2,last=i>1;
  both('work-'+id,[424,last?138:146,(T,dark)=>{const x=right?4:0,W=420,H=138,[g,k]=T.tones[tone];
    return`<clipPath id="c"><path d="${tile(x,0,W,H,20)}"/></clipPath><path d="${tile(x,0,W,H,20)}" fill="${g}"/>`+(id==='astroweb'?fade(x+W-214,x+W-150)+'<g mask="url(#m)">'+print(scene,dark,x+W-214,0,214,138,1,'c')+'</g>':print(scene,dark,x+W-184,4,176,134,1,'c'))
      +type(label,x+20,30,{w:500,size:12,fill:k})+type(name,x+20,53,{w:500,size:19,fill:T.ink,track:-.025})+block(text,x+20,76,200,18,{w:400,size:12.5,fill:T.ink2}).svg;}],
  [180,last?178:184,(T,dark)=>{const x=right?3:0,W=177,H=178,[g,k]=T.tones[tone];
    return`<clipPath id="c"><path d="${tile(x,0,W,H,16)}"/></clipPath><path d="${tile(x,0,W,H,16)}" fill="${g}"/>`+print(scene,dark,...(id==='astroweb'?[x,92,W,86]:[x+24,100,W-48,78]),.6,'c')
      +type(label,x+13,20,{w:500,size:10,fill:k})+type(name,x+13,38,{w:500,size:15.5,fill:T.ink,track:-.02})+block(text,x+13,55,W-22,14,{w:400,size:10.75,fill:T.ink2}).svg;}],name);
});

// ---- tiny AI models ----------------------------------------------------------------------------------------------------
const MODELS=[
  ['sakhiya','Sakhiya','From 55 KB','Nepali and English text to speech that runs right in the browser.','pink'],
  ['shrota','Shrota','31 MB','Nepali speech to text that writes while you talk.','amber'],
  ['glyph','Glyph OCR','8.9 MB','Reads printed and handwritten Nepali. Made with Prashant Chataut.','indigo'],
  ['transliteration','Transliteration','From 3.3 MB','Type namaste in Roman letters and get \ue000.','green']];
MODELS.forEach(([id,name,size,text,tone],i)=>{
  const right=i%2,last=i>1;
  both('model-'+id,[424,last?104:112,(T,dark)=>{const x=right?4:0,W=420,H=104,[g,k]=T.tones[tone];
    return`<clipPath id="c"><path d="${tile(x,0,W,H,20)}"/></clipPath><path d="${tile(x,0,W,H,20)}" fill="${g}"/>`+print('model:'+id,dark,x+W-152,2,146,100,.8,'c')
      +type(size,x+20,28,{w:500,size:12,fill:k})+type(name,x+20,49,{w:500,size:17,fill:T.ink,track:-.02})+block(text,x+20,69,236,17,{w:400,size:12.5,fill:T.ink2}).svg;}],
  [180,last?116:122,(T,dark)=>{const x=right?3:0,W=177,H=116,[g,k]=T.tones[tone];
    return`<clipPath id="c"><path d="${tile(x,0,W,H,16)}"/></clipPath><path d="${tile(x,0,W,H,16)}" fill="${g}"/>`+print('model:'+id,dark,x+W-74,3,70,48,.5,'c')
      +type(size,x+13,21,{w:500,size:10,fill:k})+type(name,x+13,62,{w:500,size:14.5,fill:T.ink,track:-.02})+block(text,x+13,78,W-22,13.5,{w:400,size:10.75,fill:T.ink2}).svg;}],name);
});

// ---- essays ----------------------------------------------------------------------------------------------------------
const ESSAYS=[['the-lie-of-being-yourself','The lie of being yourself',14,'pink'],['the-wrong-guy-trying-to-wake-up','The wrong guy trying to wake up',13,'amber'],['unity-is-a-lie','Unity is a lie',4,'green'],['there-is-only-one-step','There is only one step',1,'indigo']];
ESSAYS.forEach(([slug,title,mins,tone],i)=>{
  const right=i%2,last=i>1,time=mins+' min read';
  both('essay-'+(i+1),[424,last?104:112,(T,dark)=>{const x=right?4:0,W=420,H=104,[g,k]=T.tones[tone];
    return`<clipPath id="c"><path d="${tile(x,0,W,H,20)}"/></clipPath><path d="${tile(x,0,W,H,20)}" fill="${g}"/>`+print('cover:'+slug+':',dark,x+W-160,2,150,100,.8,'c')
      +block(title,x+20,34,215,22,{w:500,size:16.5,fill:T.ink,track:-.02}).svg+type(time,x+20,H-18,{w:500,size:12,fill:k});}],
  [180,last?140:146,(T,dark)=>{const x=right?3:0,W=177,H=140,[g,k]=T.tones[tone];
    return`<clipPath id="c"><path d="${tile(x,0,W,H,16)}"/></clipPath><path d="${tile(x,0,W,H,16)}" fill="${g}"/>`+print('cover:'+slug+':',dark,x+20,3,W-40,78,.6,'c')
      +block(title,x+13,98,W-22,15.5,{w:500,size:12.5,fill:T.ink,track:-.015}).svg+type(time,x+13,H-9,{w:500,size:10,fill:k});}],title);
});

// ---- stack -----------------------------------------------------------------------------------------------------------
const icon=f=>fs.readFileSync(path.join(here,'../../assets/icons',f+'.svg'),'utf8');
const mark=(f,back)=>{const s=icon(f),vb=(s.match(/viewBox="([^"]+)"/)||[,'0 0 128 128'])[1].split(' ').map(Number);let b=s.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'').replace(/<title>.*?<\/title>/g,'');
  b=b.replace(/fill="(#fff|#ffffff|white)"/gi,`data-b=""`).replace(/fill:\s*(#fff|#ffffff|white)/gi,'fill:BACK').replace(/fill="(?!none)[^"]*"/g,'').replace(/fill:\s*#[0-9a-f]+/gi,'').replace(/style="\s*;*\s*"/g,'').replace(/data-b=""/g,`fill="${back}"`).replace(/BACK/g,back);return[vb,b.trim()];};
const drawn={compose:'<path d="M64 10l47 27v54l-47 27-47-27V37zM17 37l47 27 47-27M64 64v54" fill="none" stroke="INK" stroke-width="10" stroke-linejoin="round"/>',
  m3:(()=>{let d='';for(let i=0;i<96;i++){const a=i/96*Math.PI*2,r=50+6*Math.cos(a*9);d+=(i?'L':'M')+n(64+r*Math.cos(a))+' '+n(64+r*Math.sin(a));}return`<path d="${d}Z"/>`;})()};
const STACK=[['Android',[['Kotlin','kotlin-plain'],['Material 3','m3'],['Flutter','flutter-plain'],['Jetpack Compose','compose'],['Firebase','firebase-plain']]],['Backend',[['Python','python-plain'],['Django','django-plain'],['MySQL','mysql-original'],['Redis','redis-plain'],['Git','git-plain']]],['Web',[['SvelteKit','svelte-original'],['TypeScript','typescript-plain'],['JavaScript','javascript-plain'],['Tailwind','tailwindcss-original']]]];
const pills=(list,x,y,width,T,{h,size,pad,gap,ic})=>{let o='',px=x,py=y;for(const[name,f]of list){const w=pad+ic+size*.5+measure(name,500,size)+pad*1.1;if(px+w>x+width+.5){px=x;py+=h+gap;}
  const[vb,b]=drawn[f]?[[0,0,128,128],drawn[f].replace('INK',T.ink2)]:mark(f,T.chip),s=ic/Math.max(vb[2],vb[3]);
  o+=`<path d="${tile(px,py,w,h,h/2)}" fill="${T.chip}"/><g fill="${T.ink2}" transform="translate(${n(px+pad)} ${n(py+(h-ic)/2)}) scale(${s.toFixed(4)}) translate(${-vb[0]} ${-vb[1]})">${b}</g>`+type(name,px+pad+ic+size*.5,py+h/2+size*.35,{w:500,size,fill:T.ink});px+=w+gap;}return{svg:o,end:py+h};};
module.exports={THEMES,STACK,tile,type,pills,measure,both,save,n,MAIN,files};
require('./stack.js');

// ---- contact ---------------------------------------------------------------------------------------------------------
const G={globe:'<g fill="none" stroke="INK" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5.4 5.2 5.4 12.800 0 18M12 3c-5.400 5.200-5.400 12.800 0 18"/></g>',
  mail:'<g fill="none" stroke="INK" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3.500"/><path d="M3.800 7.500l6.600 5a2.700 2.700 0 0 0 3.200 0l6.600-5"/></g>',
  linkedin:'<path fill="INK" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.850 3.370-1.850 3.601 0 4.267 2.370 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z"/>',
  x:'<path fill="INK" transform="translate(1.200 1.200) scale(.9)" d="M18.244 2.250h3.308l-7.227 8.260 8.502 11.240H16.170l-5.214-6.817L4.990 21.750H1.680l7.730-8.835L1.254 2.250H8.080l4.713 6.231zm-1.161 17.520h1.833L7.084 4.126H5.117z"/>'};
[['portfolio','Portfolio','nikit.is-a.dev','globe'],['email','Email','Write to me','mail'],['linkedin','LinkedIn','in/nikithamal','linkedin'],['x','X','@nikithamal','x']].forEach(([id,name,sub,ic],i)=>{
  const f=i===0,e=i===3,shape=(x,w,h,R,r)=>tile(x,0,w,h,[f?R:r,e?R:r,e?R:r,f?R:r]);
  const ground=(T,x,w,H,R,r)=>f?`<path d="${tile(x+.5,.5,w-1,H-1,[R-.5,r,r,R-.5])}" fill="${MAIN.ground}" stroke="${MAIN.edge}"/>`:`<path d="${shape(x,w,H,R,r)}" fill="${T.s1}"/>`;
  const glyphAt=(T,x,y,s)=>`<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${G[ic].replace(/INK/g,f?MAIN.ink:T.ink)}</g>`;
  both('contact-'+id,[212,64,T=>{const x=i;return ground(T,x,209,64,20,6)+glyphAt(T,x+17,21,.92)+type(name,x+51,29,{w:500,size:14,fill:f?MAIN.ink:T.ink,track:-.01})+type(sub,x+51,46,{w:400,size:12,fill:f?MAIN.soft:T.ink3});}],
    [90,60,T=>{const x=i*2/3;return ground(T,x,88,60,16,5)+glyphAt(T,x+11,10,.75)+type(name,x+11.5,47,{w:500,size:11.5,fill:f?MAIN.ink:T.ink,track:-.01});}],name);
});
if(require.main===module)console.log(Object.entries(files).map(([k,v])=>k+' '+(v/1024|0)+'K').join('\n'));
