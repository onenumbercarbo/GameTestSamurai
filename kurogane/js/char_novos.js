// Versões novas dos demais tipos: corpo comum (char_base) + roupas/armaduras do Blender + armas, capas e fitas procedurais.
// Juntas, ossos e campos do rig iguais aos das versões antigas (que continuam como reserva em char_models.js).
import {VS,FACE,faceUV,Builder,TAU,S,mix,hex,mixc,mulc,noise,hash,mat4,aim,B,joints,HC,skirtBones,katana,scabbard,yari,club,yumi,broom} from './char_parts.js';
import {getMesh} from './assets.js';
import {addAsset} from './char_asset.js';
const PI=Math.PI,SKIN=[0xc9906a,0xb87a55,0xd6a07c,0xa86c48];
const TN=[.92,0,1],LQ=[.38,.35,3],LT=[.62,0,6],MT=[.3,.8,3],SK=[.6,0,0],HR=[.5,0,4];
const c=(col,m=TN,k=1)=>[mulc(col,k),m];
function chain(r,anchor,pts,o={}){const first=r.J.length;for(const p of pts)r.J.push(p.slice());r.chains.push({anchor,first,n:pts.length,stiff:o.stiff??.25,back:o.back??0,wind:o.wind??1,grav:o.grav??1,drag:o.drag??.9});return first;}
const wChain=(first,pts)=>p=>{let best=1e9,bi=0,bt=0;for(let i=0;i<pts.length-1;i++){const a=pts[i],q=pts[i+1],d=[q[0]-a[0],q[1]-a[1],q[2]-a[2]],L=d[0]**2+d[1]**2+d[2]**2,t=((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/L,tt=Math.min(i===pts.length-2?1.3:1,Math.max(0,t)),dist=Math.hypot(p[0]-a[0]-tt*d[0],p[1]-a[1]-tt*d[1],p[2]-a[2]-tt*d[2]);if(dist<best){best=dist;bi=i;bt=Math.min(1,Math.max(0,t));}}return[first+bi,1-bt,first+bi+1,bt];};
// fita com espessura presa a uma cadeia nova
function tie(b,r,anchor,pts,wid,col,o={},side=[1,0,.15]){const f=chain(r,anchor,pts,o);b.ribbon(pts,t=>wid*(1-.25*t),side,{nv:7,nu:5,th:o.th??.004,keep:1,skin:wChain(f,pts),mat:TN,col});return f;}
// mecha em tubo achatado, ponta fina
function tail(b,r,anchor,pts,n,wid,spread,col,o={}){const f=chain(r,anchor,pts,o),W=wChain(f,pts);for(let i=0;i<n;i++){const x=(n>1?i/(n-1)-.5:0)*2*spread,L=i===n>>1?1:.66+.3*hash(i*3+pts.length),m=pts.length;
    const P=[0,1,2,3].map(k=>{const t=k/3*L*(m-1),j=Math.min(m-2,t|0),g=t-j,sp=Math.sin(Math.min(1,k/3*1.6)*PI/2)*(1-.3*k/3);return[mix(pts[j][0],pts[j+1][0],g)+x*sp,mix(pts[j][1],pts[j+1][1],g),mix(pts[j][2],pts[j+1][2],g)+(hash(i)-.5)*spread*sp];});
    b.tube(P,t=>{const w=wid*(.6+.8*Math.sin(Math.min(1,t*1.8)*PI*.6))*(1-t**3*.92);return[w,w*.45];},{nu:5,nv:7,keep:1,skin:W,mat:HR,col:mulc(col,.85+.4*hash(i+7))});}}
function cone(b,o){b.at(mat4(o.p,o.r),()=>{const{R,H}=o,n=32;b.surf(n,6,(u,v)=>{const a=u*TAU;return[Math.sin(a)*R*v,H*(1-Math.pow(v,o.pw||1.05))-(o.droop||0)*v**4,Math.cos(a)*R*v];},{closed:true,keep:1,skin:B.head,mat:o.mat,uv:[4,1],col:o.col});
    b.surf(n,2,(u,v)=>{const a=u*TAU,q=1-v*.97,rr=R*q*(v?.985:1);return[Math.sin(a)*rr,H*(1-Math.pow(q,o.pw||1.05))-(o.droop||0)*q**4-.011*Math.sin(Math.min(1,v*8)*PI/2),Math.cos(a)*rr];},{closed:true,keep:1,skin:B.head,mat:[.95,0,5],uv:[4,1],col:o.under});});}
// monta r: corpo comum + peças do tipo
function body(kind,o){const J=joints(o.j),b=new Builder(),r={J,b,chains:[],weapon:o.weapon,grip2:o.grip2??0,smooth:1,...o.rig};const sk=o.sk;
  if(o.skirt)skirtBones(r,o.skirt);
  const base=getMesh('char_base'),J0=base.joints,head=o.head||'m',hs=o.hand||1,hd=o.headSc||1;b.handSc=hs;
  const pal={skin:[sk,SK],face:[sk,[.58,0,7],(x,y)=>faceUV(o.face,x,y-HC[1])],hair:[o.hair||hex(0x1c1411),HR],...o.pal};
  const gl=o.glove?{...pal,skin:o.glove}:null;
  const hands=['handL','handR'];
  const hbase=[...(o.neck===false?[]:['base']),'head_'+head];
  addAsset(b,base,pal,hbase,hd===1?null:(x,y,z,g)=>g&&g.startsWith('head')?[HC[0]+(x-HC[0])*hd,HC[1]+(y-HC[1])*hd,HC[2]+(z-HC[2])*hd]:[x,y,z]);
  addAsset(b,base,gl||pal,hands,(x,y,z,g)=>{const k=g==='handL'?B.haL:B.haR,w0=J0[k],w=J[k];return[w[0]+(x-w0[0])*hs,w[1]+(y-w0[1])*hs,w[2]+(z-w0[2])*hs];});
  addAsset(b,getMesh('char_'+kind),pal,o.groups||['base']);
  if(gl)b.skinPal={skin:gl.skin};
  return r;}

export const NOVOS={
lanceiro:v=>{const C=[hex(0x33506c),hex(0x4c4256),hex(0x3a5a4e)][v%3],L=[hex(0x2c3038),hex(0x38282a),hex(0x2c3434)][v%3],T=[hex(0xb03c28),hex(0xc29a4c),hex(0xb0babc)][v%3];
  const r=body('lanceiro',{j:{sw:.196},weapon:'yari',grip2:.52,sk:hex(SKIN[(v+1)%4]),face:v%2?FACE.lanceiro1:FACE.lanceiro,skirt:{n:8,rows:1,y1:.68,r1:.215,leg:[.12,.1]},
    pal:{jacket:c(C),lining:c(C,TN,.7),wrap:c(L,LT,1.2),pants:c(C,TN,.85),boot:c(L,LT),foot:c(hex(0x302c2c),LT),sole:c(hex(0x4a3420)),strap:c(L,LT,1.6),armor:c(L,LQ,1.15),trim:c(T,MT),lace:c(T,TN,.8),sash:c(T,TN,.8)}}),{b,J}=r;
  cone(b,{p:[0,1.728,-.008],r:[.08,0,0],R:.238,H:.130,pw:1.25,mat:[.35,.5,3],under:hex(0x5a1c14),col:(u,t)=>t>.93?T:mulc(L,Math.round(u*16)%2?1.45:1.15)});
  for(const s of[1,-1])b.ribbon([[s*.085,1.73,.02],[s*.078,1.64,.062],[s*.046,1.565,.088],[0,1.543,.096]],()=>.007,[0,0,1],{nv:7,nu:4,th:.003,keep:1,skin:B.head,mat:TN,col:T});
  b.surf(14,5,(u,t)=>{const a=(u-.5)*2.7+PI;return[Math.sin(a)*(.098+.042*t),1.715-t*.21-.008*Math.sin(u*25)*t,Math.cos(a)*(.112+.040*t)-.008];},{keep:1,skin:B.head,mat:TN,col:(u,t)=>mulc(C,t>.9?.6:.9+.1*Math.sin(u*25))});
  Object.assign(r,yari(b,B.wpn,{up:1.25,dn:.75,w:.024,tassel:T,col:hex(0x5a2418)}));return r;},

arqueiro:v=>{const C=[hex(0x596a48),hex(0x6e6048),hex(0x4a5f6a)][v%3],H=mulc(C,.62),T=hex(0xa8834a),sk=mulc(hex(SKIN[(v+2)%4]),.85);
  const r=body('arqueiro',{j:{sw:.180},weapon:'bow',sk,face:FACE.arqueiro,skirt:{n:8,rows:1,y1:.64,r1:.20,leg:[.11,.1]},glove:[hex(0x4a3626),LT],
    pal:{jacket:c(C),lining:c(C,TN,.7),collar:c(H),wrap:c(hex(0x4e3826),LT),pants:c(H,TN,1.1),boot:c(hex(0x5e5038),LT),foot:c(hex(0x2e261c),LT),sole:c(hex(0x3a3022)),strap:c(hex(0x3a3022),LT),leather:c(hex(0x4a3220),LT),hood:c(H,TN,1.15),veil:c(H,TN,.8)}}),{b,J}=r;
  b.at(aim([.09,1.19,-.205],[-.38,.92,-.08],[0,0,1]),()=>{b.lathe([[0,-.27],[.046,-.27],[.050,.10],[.060,.19],[.048,.20]],{nu:14,flat:.72,skin:B.chest,mat:LT,col:(u,q)=>q>.7||q<.2?T:hex(0x4a2c1a)});for(let i=0;i<5;i++){const x=(hash(i)-.5)*.055,z=(hash(i+9)-.5)*.04,y=.33+hash(i+3)*.05;b.tube([[x,.10,z],[x*1.3,y,z*1.3]],()=>.004,{straight:1,nu:4,nv:1,skin:B.chest,mat:[.8,0,0],col:hex(0x8a7048)});for(let k=0;k<2;k++)b.surf(1,3,(u,q)=>{const a=k/2*PI+i,w=.05*Math.sin(Math.min(1,q*1.2)*PI*.8);return[x*1.25+Math.sin(a)*(u-.5)*w,y-.10+q*.11,z*1.25+Math.cos(a)*(u-.5)*w];},{skin:B.chest,keep:1,mat:[.9,0,0],col:i%3?hex(0xe0d8c4):hex(0xa03424)});}});
  yumi(b,B.bow,B.str,B.arr,{col:hex(0x5a2c18)});r.tip=1.1;r.base=0;return r;},

bruto:v=>{const C=[hex(0x5a4438),hex(0x4a5650)][v%2],T=[hex(0xb03c28),hex(0xc08a34)][v%2],HB=hex(0x15100d),sk=hex(SKIN[(v+1)%4]);
  const r=body('bruto',{j:{sw:.250,hw:.125,al:1.06},weapon:'club',grip2:-.30,rig:{scale:1.14,wideArm:1},sk,face:v%2?FACE.bruto1:FACE.bruto,skirt:{n:8,rows:1,y1:.62,r1:.27,leg:[.15,.12]},neck:false,hand:1.24,headSc:1.03,hair:HB,
    pal:{jacket:c(C),wrap:c(hex(0x7a6044),LT),pants:c(C,TN,.7),boot:c(hex(0x6a5a42),LT),foot:c(sk,SK),sole:c(hex(0x54472f)),strap:c(hex(0x3a2818),LT),cloth:c(T),gold:c(hex(0xd0a850),MT),rope:c(hex(0xc4a76c),[.95,0,5])}}),{b,J}=r;
  const rows=[[1.28,.200,.172],[1.385,.215,.175],[1.435,.180,.130],[1.49,.125,.105]];
  for(let i=0;i<20;i++){const a=i/20*TAU,k=.5+.5*Math.cos(a),y=1.50-.22*Math.pow(k,1.3),p=[Math.sin(a)*(.14+.05*k),y,Math.cos(a)*(Math.cos(a)>0?.11+.135*Math.pow(k,.7):.15)-.01];b.blob(p,[.029,.029,.029],{nu:7,nv:5,skin:B.chest,mat:[.3,0,3],col:i===0?hex(0xd0a850):hex(0x5a2418)});}
  Object.assign(r,club(b,B.wpn,{L:.98,H:.50,r:.076,col:hex(0x5a4030),rows:5}));return r;},

capitao:v=>{const L=[hex(0x26242c),hex(0x2e2426)][v%2],T=hex(0xc89a4a),R=[hex(0xb5301f),hex(0x2f5f86)][v%2],C=hex(0x34313c);
  const r=body('capitao',{j:{sw:.206},weapon:'katana',grip2:-.185,rig:{scale:1.06},sk:hex(0x8a644a),face:FACE.mascara,skirt:{n:8,rows:1,y1:.64,r1:.235,leg:[.13,.11]},neck:false,glove:[hex(0x3a302c),LT],
    pal:{jacket:c(C),lining:c(C,TN,.7),armor:c(L,LQ,1.3),trim:c(T,MT,.9),lace:c(R,TN,.9),gold:c(T,MT,1.1),wrap:c(L,LT,1.3),pants:c(R,TN,.55),boot:c(L,LT),foot:c(L,LT),sole:c(hex(0x2a2018)),strap:c(L,LT,1.8),sash:c(R),
      helmet:c(L,[.3,.6,3],1.25),helmet2:c(L,[.3,.7,3],2.1),mask:c([hex(0x9c2418),hex(0x363a44)][v%2],[.34,.45,3]),maw:c(hex(0x0c0605),[.95,0,0]),teeth:c(hex(0xe4d6ac),[.5,0,0]),whisker:c(hex(0xd8d0c0),HR)}}),{b,J}=r;
  const cols=4,rowsN=4,first=[];for(let i=0;i<cols;i++){const x=(i/(cols-1)-.5)*2,p=[];for(let k=0;k<rowsN;k++){const t=k/(rowsN-1);p.push([x*mix(.18,.31,t),mix(1.43,.30,t),-.230-.07*t+.045*x*x*(1-t)]);}first.push(chain(r,B.chest,p,{stiff:.08,back:.240,wind:1.1}));}
  b.surf(24,14,(u,t)=>{const x=(u-.5)*2;return[x*mix(.18,.33,t),mix(1.455,.24,t)-.02*x*x+(t>.98?.035*noise(u*9,2):0),-.232-.07*t+.045*x*x*(1-t)+.05*(1-S(0,.12,t))-.016*Math.sin(u*PI*9)*S(.05,.6,t)];},{keep:1,skin:(p,u,t)=>{const a=u*(cols-1),i=Math.min(cols-2,a|0),f=a-i,q=Math.min(.9999,t)*(rowsN-1),k=q|0,g=q-k;return[first[i]+k,(1-f)*(1-g),first[i+1]+k,f*(1-g),first[i]+k+1,(1-f)*g,first[i+1]+k+1,f*g];},vs:VS(14,.93),mat:TN,uv:[.6,1.2],col:(u,t)=>t>.9305?T:mulc(R,.82+.22*Math.sin(u*PI*9))});
  scabbard(b,J,B.hips,[.22,1.03,.13],[-.10,.24,.96],{L:.92,col:hex(0x7a1c14)});Object.assign(r,katana(b,B.wpn,{L:.90,w:.021,H:.32,cur:.05,wrap:hex(0x4a1814)}));return r;},

goro:()=>{const I=hex(0x3a3d45),I2=hex(0x5a5d66),RU=hex(0x74442c),T=hex(0xa67c38),EM=hex(0xff5a14),C=hex(0x241e20),IR=[.42,.7,3];
  const r=body('goro',{j:{sw:.275,hw:.125,al:1.08},weapon:'club',grip2:-.36,rig:{scale:1.9,wideArm:1,ember:1},sk:hex(0x2a2224),face:FACE.mascara,skirt:{n:8,rows:1,y1:.62,r1:.29,leg:[.17,.14]},neck:false,hand:1.42,headSc:1.02,glove:c(I2,IR),
    pal:{under:c(C,[.95,0,0]),ember:[EM,[.9,0,0,.85]],armor:c(mixc(I,RU,.18),IR,1.15),shoulder:c(mixc(I2,hex(0x4a6048),.45),IR,.9),trim:c(T,MT,.85),lace:c(I2,IR,1.2),iron:c(I2,IR),sole:c(C),strap:c(C,LT),rope:c(hex(0xb8a670),[.95,0,5]),
      helmet:c(I,IR,1.2),helmet2:c(I2,IR,1.4),mask:c(mixc(I,RU,.35),IR,1.1),maw:c(hex(0x080403),[.95,0,0]),teeth:c(hex(0xc8b890),[.5,0,0]),whisker:c(hex(0x5a4838),HR),eye:[hex(0xffb050),[.9,0,0,1]],horn:c(hex(0x8a7a62),[.55,0,3])}}),{b,J}=r;
  for(const a of[-.7,-.05,.6,2.3,3.1,3.9]){const R=.305,p=[0,1,2].map(i=>[Math.sin(a)*(R+i*.012)+(i%2?.022:-.014)*Math.cos(a),.985-i*.12,Math.cos(a)*(R*.93+i*.012)]),f=chain(r,B.hips,p,{stiff:.12,wind:1.2});for(let k=0;k<2;k++){const A=p[k],D=p[k+1];b.surf(1,1,(u,q)=>[mix(A[0],D[0],q)+Math.cos(a)*(u-.5)*.075,mix(A[1],D[1],q),mix(A[2],D[2],q)-Math.sin(a)*(u-.5)*.075],{keep:1,skin:wChain(f,p),mat:[.9,0,0],col:mulc(hex(0xe8dfc8),k%2?.72:1)});}}
  for(const s of[-1,0,1])tail(b,r,B.head,[[s*.05,1.70,-.12],[s*.10,1.55,-.25],[s*.14,1.36,-.31],[s*.15,1.16,-.32]],5,.028,.07,hex(0x5a4838),{stiff:.12,back:.28});
  Object.assign(r,club(b,B.wpn,{L:1.18,H:.56,r:.100,col:hex(0x383a42),rows:5,ember:1}));return r;},

aldeao:v=>{const fem=v%2===1,sk=hex(SKIN[v%4]),C=[hex(0x7e8c80),hex(0xa86a54),hex(0x657a94),hex(0xb0966a)][v%4],D=mulc(C,.5);
  return Object.assign(body('aldeao',{j:{sw:.172},weapon:'none',rig:{scale:fem?.94:.98},sk,head:fem?'f':'m',face:fem?FACE.aldeao1:FACE.aldeao0,hand:fem?.9:.96,hair:hex(0x1a1512),groups:['base',fem?'f':'m'],
    skirt:fem?{n:8,rows:2,y1:.54,y2:.18,r1:.18,r2:.20,leg:[.085,.075]}:{n:8,rows:1,y1:.60,r1:.20},
    pal:{jacket:c(C),lining:c(C,TN,.7),collar:c(hex(0xd8ccb0),TN,.9),sash:c(fem?hex(0xa03a2c):hex(0x5a4c38)),pants:c(D,TN,1.1),apron:c(hex(0x46566e)),hem:c(C,TN,.55),tabi:c(sk,SK,.9),sole:c(hex(0xa0906e),[.9,0,5]),strap:c(hex(0x6a5c42),LT),band:c(hex(0xc04a3a)),kerchief:c(fem?hex(0xd8ccb0):hex(0xb4bcbc))}}),{tip:0,base:0});},

aluno:(v,opt={})=>{const fem=v===1||v===3,wp=opt.main==='yari'?'yari':opt.main==='yumi'?'bow':'katana',sw=[.186,.170,.204,.166][v];
  const sk=hex([0xd3a07c,0xdcae8c,0xb97f58,0xc99670][v]),T=hex([0xd8d0bc,0xc8d0d4,0x43586f,0xd8cab0][v]),H=hex([0x34425a,0x84363a,0x2c2f38,0x50644e][v]),X=hex([0xa83222,0xd0a03c,0xd06038,0x7fc0b4][v]),HB=hex([0x1a1410,0x261810,0x141010,0x3a2416][v]);
  const r=body('aluno',{j:{sw,hw:v===2?.102:.092},weapon:wp,grip2:wp==='yari'?.52:-.15,rig:{scale:[.985,.94,1,.915][v],stow:1},sk,head:fem?'f':'m',face:FACE['aluno'+v],hand:fem?.92:1,hair:HB,groups:['base',['a','b','c','b'][v],'h'+v],
    pal:{jacket:c(T),lining:c(T,TN,.7),collar:c(v===2?hex(0x26313f):mulc(T,.62)),wrap:c(X),pants:c(H),sash:c(H,TN,.72),tabi:c(hex(0xd8d0c0)),sole:c(hex(0x5a4028),LT),strap:c(X),accent:c(X)}}),{b,J}=r;
  for(const d of[-.022,.024])tie(b,r,B.hips,[0,1,2].map(i=>[.03+d*(1+i*.4),1.06-i*.12,.160+i*.016]),.019,mulc(H,1.35),{stiff:.12,wind:1.2},[1,0,0]);
  b.blob([.03,1.075,.158],[.030,.024,.020],{skin:B.hips,mat:TN,col:mulc(H,1.4),nu:10,nv:7});
  if(v===1){tail(b,r,B.head,[[0,1.765,-.105],[0,1.72,-.17],[0,1.56,-.18],[0,1.40,-.185],[0,1.22,-.195]],7,.024,.036,HB,{stiff:.14,back:.125,wind:1.1});b.blob([0,1.760,-.112],[.032,.028,.030],{skin:B.head,mat:TN,col:X,nu:10,nv:7});
    for(const s of[1,-1])tail(b,r,B.head,[[s*.050,1.752,.072],[s*.082,1.70,.080],[s*.086,1.62,.076],[s*.084,1.56,.074]],2,.0085,.006,HB,{stiff:.3});}
  if(v===2)for(const d of[-.022,.024])tie(b,r,B.head,[[d*.4,1.70,-.112],[.015+d,1.63,-.165],[.02+d*1.6,1.52,-.18],[.03+d*2,1.40,-.19]],.016,X,{stiff:.08,back:.12,wind:1.6},[1,0,.2]);
  if(v===3)b.blob([.092,1.715,.04],[.012,.022,.018],{skin:B.head,keep:1,mat:[.4,0,0],col:X,nu:8,nv:6});
  if(wp==='yari')Object.assign(r,yari(b,B.wpn,{up:1.1,dn:.7,w:.022,L:.22,col:hex(0x8a6a3c),tassel:X}));else if(wp==='bow'){yumi(b,B.bow,B.str,B.arr,{col:hex(0x6a4426),wrap:X});r.tip=1.1;r.base=0;}else Object.assign(r,katana(b,B.wpn,{L:.68,w:.017,wrap:X,steel:hex(0xb4bcc2)}));
  r.J.push([0,0,0]);r.broom=r.J.length-1;broom(b,r.broom);return r;},

monge:()=>{const sk=hex(0xdcb498),W=hex(0xd8d2c2),K=hex(0x3a3644),P=hex(0x7a5270),G=hex(0xd0a44c);
  const r=body('monge',{j:{sw:.170},weapon:'staff',rig:{scale:.93},sk,head:'old',face:FACE.monge,hand:.9,skirt:{n:8,rows:2,y1:.52,y2:.09,r1:.20,r2:.245,leg:[.09,.09]},
    pal:{jacket:c(K),lining:c(W,TN,.6),collar:c(W),white:c(W),hood:c(W),hem:c(K,TN,.6),kesa:c(P),gold:c(G,MT),beads:c(hex(0x6a2e1c),[.35,0,3]),sole:c(hex(0x5a4026),LT),strap:c(hex(0x3a2a2a),LT)}}),{b}=r;
  b.tube([[0,-1.05,0],[0,0,0],[0,.655,0]],()=>.0145,{straight:1,nu:10,nv:3,skin:B.wpn,keep:1,mat:LT,col:hex(0x6a442c)});const torus=(R,t,n,m,f)=>b.surf(n,m,(u,v)=>{const a=u*TAU,q=v*TAU;return f(Math.cos(a)*(R+Math.cos(q)*t),Math.sin(a)*(R+Math.cos(q)*t),Math.sin(q)*t);},{closed:true,keep:1,skin:B.wpn,mat:MT,col:G});
  torus(.060,.009,24,6,(x,y,z)=>[x,.715+y*1.15,z]);for(const s of[-1,1])for(const y of[.68,.735])torus(.022,.0045,14,5,(x,yy,z)=>[s*.062+z,y+yy-.012,x]);
  r.tip=.75;r.base=.5;r.J.push([0,0,0]);r.broom=r.J.length-1;broom(b,r.broom);return r;}
};
