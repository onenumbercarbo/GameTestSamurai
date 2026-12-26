// Casa do Sino: prédios que crescem com as obras (0 ruína, 1 simples, 2 bom, 3 imponente), andaimes, colisores e pisos.
import * as THREE from 'three';
import {Geo,lateRange} from './world_geo.js';
import {makeRng,clamp} from './util.js';
import {PROP,K,HOOK} from './props.js';
import {solidMaterial,floraMaterial,U} from './world_mat.js';
import {LOTS,HALF,MN,MS} from './world_layout.js';
import {DECOR_SLOTS} from './home_data2.js';
import {BUILD2,createCritters} from './world_home2.js';
const {w,beam,post,vine,lit,thatch,shimenawa,WOOD,DARK,OLD,STONE,IRON,STRAW,PLASTER,VERM,WHITE,CLOTHR,CLOTHI,cloth,crest}=K,GOLD=0xc9a24a,TAU=Math.PI*2;
const stone=(g,x,y,z,W,H,D,ry=0,m=.4,rx=0,rz=0)=>g.color(0x78766c,.18).mat(5,m,.04).push(x,y,z,ry,rx,rz).stone(W,H,D,{bev:.05,jit:.02}).pop();
let warm=true;
const paper=(g,k=.6)=>warm?lit(g,k*.62):g.color(0xcfc4a6,.05).mat(6);
// painel de parede entre dois pontos: 'p' reboco, 's' shoji, 'v' vão escuro com porta, 't' tábuas
function panel(g,x0,z0,x1,z1,H,t){const L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(-(z1-z0),x1-x0);g.push((x0+x1)/2,0,(z0+z1)/2,a);
  if(t==='s'){paper(g,.62);g.push(0,.12,0).box(L-.08,H-.2,.03).pop();w(g,DARK);const n=Math.max(2,Math.round(L/.36)),m=Math.max(3,Math.round(H/.42));g.detail(()=>{for(let i=0;i<=n;i++)beam(g,-L/2+.05+i*(L-.1)/n,H/2,.03,.035,H-.1,.035);for(let i=1;i<m;i++)beam(g,0,.1+i*(H-.2)/m,.03,L-.1,.03,.03);});beam(g,0,.3,.035,L,.42,.05);}
  else if(t==='v'){g.color(0x150e0a).mat(6);g.push(0,.05,-.35).box(L,H-.1,.03).pop();w(g,DARK);beam(g,-L*.3,H/2,.02,L*.4,H-.1,.05);g.push(0,H-.12,.08);for(let i=0;i<3;i++){g.push((i-1)*L/3,0,0);cloth(g,L/3-.03,.62,CLOTHI,{sway:.5});g.pop();}g.pop();}
  else if(t==='t'){const n=Math.round(L/.27);for(let i=0;i<n;i++){w(g,OLD,.16);beam(g,-L/2+(i+.5)*L/n,H/2,0,L/n-.014,H,.06);}w(g,DARK);beam(g,0,H*.42,.05,L,.09,.05);}
  else{g.color(PLASTER,.07).mat(5,.12);g.surf((u,q)=>[(u-.5)*L,q*H,0],3,3,{us:L*.5,vs:1.2,k:(u,q)=>.66+.38*Math.min(1,q*1.5+.1)*(1-.3*Math.max(0,q-.8)*5)});w(g,OLD,.1);const n=Math.round(L/.34);for(let i=0;i<n;i++)beam(g,-L/2+(i+.5)*L/n,.4,.03,L/n-.015,.8,.05);w(g,DARK);beam(g,0,.84,.05,L,.09,.07);}
  g.pop();}
// corpo de casa: W x D, paredes H; f/b/l/r são os painéis de cada lado
function block(g,f,o){const{W,D,H,y=0,front='svs',back='ppp',left='pp',right='pp',roof='tile',eave=1,rise=1.6,moss=.35,post:pc=DARK,hex=0x46525e}=o;g.push(0,y,0);
  w(g,pc);for(const sx of[-1,1])for(const sz of[-1,1])g.push(sx*W/2,0,sz*D/2).box(.2,H+.1,.2,{bev:.02}).pop();
  const side=(s,a,b)=>{const n=s.length;for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],q=p(t0),r=p(t1);panel(g,q[0],q[1],r[0],r[1],H,s[i]);if(i){w(g,pc);g.push(q[0],0,q[1]).box(.14,H,.14).pop();}}};
  side(front,[-W/2,D/2],[W/2,D/2]);side(back,[W/2,-D/2],[-W/2,-D/2]);side(right,[W/2,D/2],[W/2,-D/2]);side(left,[-W/2,-D/2],[-W/2,D/2]);
  w(g,pc);for(const s of[-1,1]){beam(g,0,H+.08,s*D/2,W+.5,.22,.2);beam(g,s*W/2,H+.08,0,.2,.22,D+.5);}
  if(roof==='thatch')thatch(g,f,W+eave*1.3,D/2+eave,rise,H+.1,g.R);else if(roof==='tile'){g.push(0,H+.2,0);g.roof(W+eave*1.7,D/2+eave,rise,{lift:o.lift??.24,moss,curve:1.4,pitch:.32,hex});g.pop();}
  const gy=H+.15,gt=H+.15+rise*(roof==='thatch'?.86:.82);if(roof)for(const s of[-1,1]){g.color(PLASTER,.05).mat(5,.12);const a=[s*W/2,gy,-D/2],b=[s*W/2,gy,D/2],c=[s*W/2,gt,0];g.quad(s>0?b:a,s>0?a:b,c,c,2,1,.75);w(g,pc);beam(g,s*(W/2+.03),(gy+gt)/2,0,.1,gt-gy,.14);}
  g.pop();}
const lampion=(g,x,y,z,k=.5)=>{g.push(x,y,z);warm?lit(g,k):g.color(0xe0d6bd,.05).mat(6);g.lathe([[.1,-.24],[.18,-.17],[.2,0],[.18,.17],[.1,.24]],8);g.color(0x241a14).mat(4);g.push(0,.22,0).cyl(.1,.1,.05,7).pop();g.push(0,-.27,0).cyl(.1,.1,.05,7).pop();g.pop();};
const deck=(g,x,z,W,D,h)=>{w(g,DARK);beam(g,x,h*.5,z,W-.2,h-.06,D-.2);const n=Math.round(D/.24);for(let i=0;i<n;i++){w(g,OLD,.12);beam(g,x,h,z-D/2+(i+.5)*D/n,W,.07,D/n-.012);}};
function rubble(g,r,n,W,D){for(let i=0;i<n;i++){const x=r.range(-W/2,W/2),z=r.range(-D/2,D/2);if(r.chance(.5))g.color(0x46525e,.25).mat(8,.8,.2).push(x,.06,z,r.range(0,6),r.range(-.4,.4),r.range(-.3,.3)).box(.34,.05,.36,{bev:.015}).pop();else stone(g,x,-.05,z,r.range(.2,.5),r.range(.14,.32),r.range(.2,.45),r.range(0,6),.8);}}
function ruin(g,f,W,D,r,o={}){
  for(let i=0;i<Math.round(W/1.1);i++)for(const s of[-1,1])if(r.chance(.82))stone(g,-W/2+(i+.5)*1.1,-.25,s*D/2,.9,.42,.6,r.range(-.1,.1),.75);
  for(let i=0;i<Math.round(D/1.1);i++)for(const s of[-1,1])if(r.chance(.75))stone(g,s*W/2,-.25,-D/2+(i+.5)*1.1,.6,.4,.9,r.range(-.1,.1),.75);
  const P=o.posts||[[-1,-1,2.5],[1,-1,1.5],[-.1,-1,.8],[1,1,.6],[-1,.4,1.2]];for(const[x,z,h]of P){w(g,0x64564a,.3);g.mat(4,.5);g.push(x*W/2,0,z*D/2,r.range(0,6),r.range(-.09,.09),r.range(-.09,.09));g.tube([[0,-.2,0],[0,h,0],[.05,h+.3,.03]],[.13,.12,.015],7,{us:2,cap:false});g.pop();vine(f,x*W/2,h*.95,z*D/2+.15,0,.6,h*.8,r);}
  // esqueleto do telhado que ainda resiste
  if(o.frame!==0&&W>5.5){const h=2.7,x0=-W/2,x1=-W*.05,z=-D/2;w(g,0x64564a);g.mat(4,.35);for(const[x,zz,k]of[[x0,z,h],[x1,z,h+.1],[x0,z+D*.55,h-.1]]){g.push(x,0,zz,0,r.range(-.03,.03),r.range(-.04,.04));g.box(.2,k,.2,{bev:.02});g.pop();}beam(g,(x0+x1)/2-.2,h,z,x1-x0+1.1,.2,.18,0,0,.02);beam(g,x0,h-.06,z+D*.27,.18,.2,D*.7,0,.03);for(let i=0;i<5;i++){const x=x0+.2+i*(x1-x0)/4.6;g.tube([[x,h+.05,z-.3],[x+r.range(-.15,.15),h+1.25-i*.12,z+D*(.42-.05*i)]],.055,5);}g.push((x0+x1)/2-.5,h+.12,z-.35,0,-.02);g.roofSlope(W*.26,1.3,-.95,{moss:.95,lift:0,curve:1});g.pop();vine(f,x1,h,z+.15,0,.9,1.8,r);vine(f,x0+.9,h+.05,z+.2,0,1.3,1.4,r);}
  // trecho de parede de pé e viga caída
  g.color(PLASTER,.1).mat(5,.65);g.surf((u,t)=>[-W/2+.3+u*W*.36,t*(1.5-u*.9+.12*Math.sin(u*11)),-D/2],5,3,{us:1.5,vs:1,k:(u,t)=>.55+.4*t});vine(f,-W*.32,1.25,-D/2+.1,0,1.5,1.2,r);
  w(g,0x4d4036);g.mat(4,.5);g.push(W*.1,.35,D*.05,.5,0,.16);g.tube([[-W*.36,0,0],[W*.36,0,0]],.13,7);g.pop();g.push(-W*.1,.22,D*.22,-.7);g.tube([[-W*.28,0,0],[W*.26,.1,0]],.1,6);g.pop();
  if(o.roof!==0){g.push(W*.16,.5,-D*.16,.25,.36,.12);g.roofSlope(W*.5,1.7,.45,{moss:.95,lift:.02,curve:1.1});g.pop();}
  rubble(g,r,14,W*1.05,D*1.05);}
function scaffold(g,W,D,H,r){const bam=()=>g.color(0xa8914e,.14).mat(4,0,.12),x=W/2+.75,z=D/2+.75,n=Math.max(2,Math.round(W/2.4)),m=Math.max(2,Math.round(D/2.6));
  const P=[];for(let i=0;i<=n;i++)P.push([-x+2*x*i/n,-z]);for(let i=0;i<=m;i++)for(const s of[-1,1])P.push([s*x,-z+2*z*i/m]);
  for(const[a,b]of P){bam();g.tube([[a,-.2,b],[a+r.range(-.05,.05),H,b],[a,H+.5,b]],.055,6);}
  for(const y of[H*.36,H*.7,H]){bam();g.tube([[-x-.3,y,-z],[x+.3,y+.03,-z]],.042,5);for(const s of[-1,1])g.tube([[s*x,y,-z-.3],[s*x,y,z+.3]],.042,5);}
  bam();for(const s of[-1,1]){g.tube([[s*x,.1,-z],[s*x,H*.7,z]],.036,5);}
  for(const s of[-1,1]){w(g,OLD,.15);for(let i=0;i<3;i++)beam(g,s*(x-.28+i*.2-.05),H*.36+.05,0,.18,.05,D*.9);}
  // lona e material empilhado
  g.push(-x-.06,H*.98,-D*.1,-Math.PI/2);cloth(g,D*.55,H*.6,0xcbb990,{sway:.5});g.pop();
  g.push(x+.1,0,z*.55,Math.PI/2+.1,0,0,.8);PROP.logs(g,null,{v:.5},r);g.pop();for(let i=0;i<5;i++)stone(g,-x-.1+r.range(-.2,.2),i>2?.28:-.02,z*.5+(i%3)*.42-.4,.44,.28,.36,r.range(-.2,.2),0);}
const chimney=(g,x,z,H,W,k)=>{for(let y=0;y<H;y+=.42){const t=1-y/H*.28;for(let i=0;i<4;i++){const a=i*Math.PI/2+(Math.round(y/.42)%2)*.02;stone(g,x+Math.sin(a)*W*.27*t,y-.1,z+Math.cos(a)*W*.27*t,W*.98*t,.43,W*.5*t,a,.18);}}g.color(0x1a1512).mat(5);g.push(x,H-.02,z).box(W*.5,.06,W*.5).pop();if(k){g.color(IRON).mat(3,0,.5);g.push(x,H*.72,z).box(W*.86,.1,W*.86,{bev:.02}).pop();}};
const anvil=(g,x,z,r)=>{g.push(x,0,z);PROP.stump(g,null,{},r);g.color(0x3c4046,.05).mat(5,0,.95);g.push(0,.5,0).box(.34,.16,.26,{bev:.03}).pop();g.push(0,.64,0).box(.72,.17,.3,{bev:.035}).pop();g.tube([[.34,.73,0],[.62,.76,0]],[.12,.015],7);g.color(WOOD).mat(4);g.push(-.1,.84,.06,.6,0,Math.PI/2).cyl(.022,.022,.55,5).pop();g.color(0x3c4046).mat(5,0,.8);g.push(-.24,.8,-.14,.6).box(.12,.13,.22,{bev:.015}).pop();g.pop();};
const furnace=(g,x,z,s)=>{g.push(x,0,z,0,0,0,s);for(let y=0;y<3;y++)for(let i=0;i<4;i++){const a=i*Math.PI/2;if(i===0&&y<2){for(const q of[-1,1])stone(g,q*.62,y*.4-.1,.55,.44,.41,.5,0,.1);continue;}stone(g,Math.sin(a)*.55,y*.4-.1,Math.cos(a)*.55,1.6,.41,.55,a,.1);}lit(g,1.1);g.push(0,.12,.36).box(.78,.42,.06).pop();g.color(0x2a120a,.3).mat(3);for(let i=0;i<5;i++)g.push(-.3+i*.15,.1,.56,i).box(.15,.12,.13,{jit:.02}).pop();g.color(IRON).mat(3,0,.5);g.push(0,1.1,0).box(1.75,.12,1.7,{bev:.03}).pop();g.pop();};
const dummy=(g,x,z)=>{g.push(x,0,z);w(g,DARK);g.tube([[0,-.2,0],[0,1.75,0]],.07,7);g.tube([[-.62,1.28,0],[.62,1.28,0]],.045,6);g.color(STRAW,.15).mat(6);g.push(0,.7,0).lathe([[.1,0],[.24,.05],[.26,.35],[.22,.72],[.1,.78]],9,3).pop();g.push(0,1.52,0).lathe([[.05,0],[.15,.06],[.16,.2],[.08,.3],[0,.32]],8,2).pop();g.color(0x6e5528).mat(6);for(const y of[.85,1.1,1.3])g.push(0,y,0).lathe([[.25,-.02],[.28,0],[.25,.02]],9).pop();g.color(CLOTHR).mat(6);g.push(0,1.62,0).lathe([[.165,-.03],[.175,0],[.165,.03]],9).pop();g.pop();};

// Cada receita desenha em coordenadas locais (frente = +z) e devolve {col,decks,fires,smoke} para o mesmo referencial.
const BUILD={
  casa(g,f,lv,r){const W=8.4,D=4.4,oz=-.8;
    if(!lv){ruin(g,f,W,5.4,r);return{col:[['b',-W*.36,-2.6,1.6,.3,1.6],['b',W*.16,-1.1,2.1,1.2,1],['b',.6,.35,2.8,.35,.7],...ruinPosts(W,5.4)]};}
    const Wb=[0,6.6,7.8,8.4][lv],h=.45,H=[0,2.25,2.5,2.6][lv];deck(g,0,oz+.35,Wb+.5,D+1.9,h);
    for(let i=0;i<=5;i++)for(const z of[-3.1,2.45])stone(g,-Wb/2+i*Wb/5,-.25,z,.5,.5,.5,0,.4);stone(g,0,-.12,2.95,1.7,.3,.7,0,.25);
    g.push(0,0,oz);block(g,f,{W:Wb,D,H,y:h,front:lv===1?'svs':lv===2?'svss':'ssvss',back:'ppp',left:lv>1?'ps':'pp',right:lv>1?'sp':'pp',roof:lv===1?'thatch':'tile',eave:lv===1?1.35:1.55,rise:lv===1?2.5:lv===2?1.95:1.35,moss:lv===2?.45:.16,post:lv===3?0x4a2a1c:DARK,hex:lv===3?0x39475a:0x4b5863});g.pop();
    w(g,lv===3?VERM:DARK,.08);const py=[0,2.2,2.55,2.6][lv];for(let i=0;i<4;i++){const x=(i/3-.5)*(Wb-.1);post(g,x,2.25,.075,py,7,h-.05);}beam(g,0,h+py,2.25,Wb+.3,.14,.14);
    const fires=[],col=[['b',0,oz,Wb/2+.05,D/2+.08,H+2.2]];
    if(lv>=2){g.push(-Wb/2+1.3,h+py-.42,2.3);lampion(g,0,0,0);g.pop();g.push(Wb/2-1.3,h+py-.42,2.3);lampion(g,0,0,0);g.pop();for(const x of[-1.9,2.1]){w(g,WOOD);g.push(x,h+.03,1.9).box(.7,.1,.5).pop();g.color(lv===3?CLOTHR:CLOTHI).mat(6);g.push(x,h+.13,1.9).box(.55,.08,.45,{bev:.03}).pop();}
      fires.push({x:-Wb/2+1.3,y:h+py-.42,z:2.3,s:.28,soft:1},{x:Wb/2-1.3,y:h+py-.42,z:2.3,s:.28,soft:1});}
    if(lv===1){g.push(-2.6,0,3.25,.4,0,0,.8);PROP.barrel(g);g.pop();g.push(2.7,0,3.5,.2,0,0,.7);PROP.crate(g,f,{v:.2},r);g.pop();col.push(['c',-2.6,3.25,.36,.9],['b',2.7,3.5,.34,.34,.7]);vine(f,-2.2,2.6,2.7,0,1.3,1,r);}
    if(lv===2){vine(f,-3,3,3,0,1.4,1.1,r);}
    if(lv===3){ // segundo andar recuado, cumeeira dourada e jardim de entrada
      g.push(0,h+H+.75,oz);block(g,f,{W:5.4,D:3,H:1.75,front:'sss',back:'psp',left:'s',right:'s',eave:1.25,rise:1.55,lift:.32,moss:.12,post:0x4a2a1c,hex:0x39475a});w(g,VERM);beam(g,0,.42,1.98,6.2,.07,.09);for(let i=0;i<=8;i++)beam(g,-3.05+i*.7625,.2,1.98,.06,.44,.06);g.pop();
      for(const s of[-1,1]){g.color(GOLD,.04).mat(5,0,.95);g.push(s*3.75,h+H+4.35,oz,s>0?0:Math.PI);g.tube([[0,-.1,0],[.12,.3,0],[-.08,.72,0]],[.16,.13,.02],6);g.pop();g.push(s*2.9,0,3.7);PROP.lantern(g,f,{lit:true},r);g.pop();col.push(['c',s*2.9,3.7,.36,1.9]);fires.push({x:s*2.9,y:1.36,z:3.7,s:.3,soft:1});}
      g.push(0,h+H+3.1,oz+2.06);crest(g,0,.3,GOLD);g.pop();}
    return{col,decks:[[0,2.0,Wb/2+.25,.55,h+.03]],fires,smoke:lv===1?[[1.8,h+H+2.5,oz]]:[]};},
  forja(g,f,lv,r){const W=6,D=4.6;
    if(!lv){ruin(g,f,W,D,r,{posts:[[-1,-1,2.1],[1,-1,1.2],[1,1,.7],[-1,1,.5]]});chimney(g,1.7,-1.3,1.7,1.3);g.push(1.7,0,-.1);rubble(g,r,7,1.6,1.2);g.pop();g.push(-1.2,0,1.2,.5,0,.12);anvil(g,0,0,r);g.pop();return{col:[['b',1.7,-1.3,.75,.75,1.8],['c',-1.2,1.2,.5,.9],['b',-W*.32,-D/2,1.3,.3,1.5],['b',W*.12,-.7,1.5,.9,.9],...ruinPosts(W,D)]};}
    const H=[0,2.5,2.8,3.05][lv],hx=W/2-.1;g.color(0x4a4038,.1).mat(1,.05).push(0,-.18,0).box(W+.2,.24,D+.2,{bev:.05}).pop();
    for(let i=0;i<=5;i++)for(const s of[-1,1])stone(g,-W/2+i*W/5,-.2,s*D/2,1,.32,.45,0,.3);
    w(g,lv===3?0x40261a:DARK);for(const x of[-hx,0,hx])for(const z of[-D/2+.15,D/2-.15]){if(!x&&z>0)continue;post(g,x,z,lv===3?.14:.11,H,8);}for(const z of[-D/2+.15,D/2-.15])beam(g,0,H,z,W+.6,.22,.2);for(const x of[-hx,hx])beam(g,x,H,0,.2,.2,D+.4);
    panel(g,hx,-D/2+.15,-hx,-D/2+.15,H,lv>1?'p':'t');panel(g,-hx,-D/2+.15,-hx,.2,H,'t');
    if(lv===1){thatch(g,f,W+1.2,D/2+.9,1.75,H+.05,r);}else{g.push(0,H+.12,0);g.roof(W+1.5,D/2+1.05,1.45,{lift:.2,moss:lv===2?.4:.12,pitch:.32,hex:lv===3?0x343c48:0x4b5863,curve:1.35});g.pop();}
    const cx=1.75,cz=-D/2-.35,ch=[0,4.9,6,7.4][lv],cw=[0,1.15,1.35,1.55][lv];chimney(g,cx,cz,ch,cw,lv>1);furnace(g,cx,-1.05,lv===1?.8:lv===2?.92:1.05);anvil(g,-.35,.75,r);
    const fires=[{x:cx,y:.42,z:-.45,s:[0,.6,.75,.95][lv]}],col=[['b',cx,-1.35,.95,.95,ch],['b',cx,cz,cw/2,cw/2,ch],['c',-.35,.75,.5,.9],['b',0,-D/2+.15,hx,.12,H],['b',-hx,-1,.12,1.1,H],['c',hx,D/2-.15,.15,H],['c',-hx,D/2-.15,.15,H],['c',hx,-D/2+.15,.15,H]],smoke=[[cx,ch+.1,cz]];
    // fole, tina e lenha
    w(g,WOOD);g.push(.35,.12,-1.35,-Math.PI/2);g.box(.55,.5,.8,{taper:.7,bev:.03});g.pop();col.push(['b',.35,-1.35,.42,.3,.7]);g.push(-1.9,0,-1.35,.3);PROP.barrel(g);g.pop();g.color(0x23404a).mat(5,0,.9).push(-1.9,.82,-1.35).cyl(.27,.27,.03,10).pop();col.push(['c',-1.9,-1.35,.4,1]);
    if(lv>=2){g.push(-2.35,0,.9,Math.PI/2,0,0,.85);PROP.rack(g);g.pop();col.push(['b',-2.35,.9,.25,.8,1.4]);w(g,OLD);beam(g,-.8,1.9,-D/2+.28,2,.07,.12);for(let i=0;i<6;i++){g.color(i%2?0xb8bcc0:0x54585e).mat(5,0,.9);beam(g,-1.6+i*.32,1.62,-D/2+.3,.05,.45+.1*(i%3),.03);}lampion(g,-hx+.5,H-.4,D/2+.1);fires.push({x:-hx+.5,y:H-.4,z:D/2+.1,s:.28,soft:1});}
    if(lv===3){for(const s of[-1,1]){g.push(s*3.5,0,D/2+.55);PROP.banner(g,f,{red:s>0,dark:s<0},r);g.pop();col.push(['c',s*3.5,D/2+.55,.12,4]);}g.push(0,H+.55,D/2+1.16);w(g,0x241a14);beam(g,0,0,0,1.5,.62,.1);g.push(0,0,.05);crest(g,0,.24,GOLD);g.pop();g.pop();g.color(GOLD).mat(5,0,.95);for(const s of[-1,1])g.push(s*3.75,H+1.75,0).lathe([[.05,0],[.14,.1],[.05,.3],[0,.5]],7).pop();chimney(g,2.95,cz+.1,4.6,.8);col.push(['b',2.95,cz+.1,.4,.4,4.6]);smoke.push([2.95,4.7,cz+.1]);}
    return{col,fires,smoke};},
  dojo(g,f,lv,r){const W=9.6,D=6.4;
    if(!lv){ruin(g,f,W,D,r,{posts:[[-1,-1,2.9],[-.35,-1,2.2],[.35,-1,.9],[1,-1,1.7],[1,1,.6],[-1,1,1.1],[.3,1,.4]]});g.push(-1.8,0,.9);for(let i=0;i<7;i++){w(g,OLD,.3);g.mat(4,.45);beam(g,r.range(-.1,.1),.14+r.range(-.05,.05),i*.27,2.8,.06,.22,r.range(-.1,.1),0,r.range(-.05,.05));}g.pop();g.push(3.1,0,2.3,.4,.2);dummy(g,0,0);g.pop();return{col:[['b',-W*.32,-D/2,1.9,.3,1.6],['b',W*.16,-1.1,2.4,1.2,1],['c',3.1,2.3,.35,1.6],...ruinPosts(W,D)]};}
    const h=.4,H=[0,2.6,2.9,3.1][lv],pc=lv===3?VERM:DARK,x0=W/2-.15,z0=D/2-.15;deck(g,0,0,W,D,h);for(let i=0;i<=6;i++)for(const s of[-1,1])stone(g,-W/2+i*W/6,-.25,s*D/2,.5,.42,.5,0,.4);stone(g,0,-.12,D/2+.35,2.6,.27,.65,0,.2);
    // tatames 2x3 com bordas
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){g.color(lv===1?0xa39a5e:0x9aa860,.06).mat(6,0,.02);const x=-2.85+i*1.9,z=-.95+j*2.1;g.push(x,h+.03,z).box(1.84,.05,2.04).pop();g.color(lv===3?0x7c1f1c:0x2a3340).mat(6);for(const s of[-1,1])beam(g,x+s*.87,h+.082,z,.09,.012,2.04);}
    w(g,pc,.06);const xs=[-x0,-x0/3,x0/3,x0],col=[];for(const x of xs)for(const s of[-1,1]){post(g,x,s*z0,lv===3?.15:.12,H,9,h-.03);col.push(['c',x,s*z0,.17,H+h]);}for(const s of[-1,1]){beam(g,0,h+H,s*z0,W+.7,.24,.22);beam(g,s*x0,h+H,0,.22,.22,D+.6);beam(g,0,h+H-.42,s*z0,W,.1,.12);}
    g.push(0,h,0);panel(g,x0/3,-z0,x0,-z0,H-.5,lv>1?'p':'t');panel(g,-x0/3,-z0,x0/3,-z0,H-.5,lv>1?'s':'t');panel(g,-x0,-z0,-x0/3,-z0,H-.5,lv>1?'p':'t');for(const s of[-1,1])panel(g,s*x0,s>0?-z0:-.4,s*x0,s>0?-.4:-z0,H-.5,lv>1?'s':'t');g.pop();
    col.push(['b',0,-z0,x0,.12,H+h],['b',x0,-z0/2-.2,.12,z0/2-.2,H+h],['b',-x0,-z0/2-.2,.12,z0/2-.2,H+h]);
    // estante de armas e pergaminho
    g.push(-3.1,h,-z0+.42);PROP.rack(g);g.pop();col.push(['b',-3.1,-z0+.42,1,.28,1.6]);g.push(0,h+1.95,-z0+.14);cloth(g,.8,1.35,WHITE,{sway:0,curl:0});g.push(0,0,.02);crest(g,-.55,.25,CLOTHR);g.pop();g.pop();if(lv>1){g.push(3.1,h,-z0+.42);PROP.rack(g);g.pop();col.push(['b',3.1,-z0+.42,1,.28,1.6]);}
    const fires=[];if(lv===1)thatch(g,f,W+1.4,D/2+1,2.3,h+H+.05,r);else{g.push(0,h+H+.12,0);g.roof(W+1.9,D/2+1.25,lv===3?1.35:2.05,{lift:lv===3?.42:.28,moss:lv===2?.4:.12,pitch:.34,hex:lv===3?0x39475a:0x4b5863,curve:1.45});g.pop();for(const x of[-2.3,2.3]){lampion(g,x,h+H-.75,z0+.1);fires.push({x,y:h+H-.75,z:z0+.1,s:.3,soft:1});}
      g.push(0,h+H-.02,z0+.42,0,.12);w(g,0x241a14);beam(g,0,0,0,1.9,.6,.09);g.color(GOLD).mat(6,0,.5);for(let i=0;i<3;i++){beam(g,-.55+i*.55,.08,.06,.34,.05,.02,0,0,.2-i*.2);beam(g,-.55+i*.55,-.03,.06,.05,.34,.02);beam(g,-.55+i*.55,-.14,.06,.24,.04,.02);}g.pop();}
    if(lv===3){const y=h+H+1.25;w(g,VERM);for(const x of[-2.6,-.9,.9,2.6])for(const s of[-1,1])post(g,x,s*1.15,.1,1,7,y);g.color(PLASTER,.05).mat(5,.05).push(0,y,0).box(5.2,.95,2.2).pop();g.push(0,y+.95,0);g.roof(7.4,2.5,1.5,{lift:.4,moss:.1,pitch:.34,hex:0x39475a,curve:1.5});g.pop();g.color(GOLD,.04).mat(5,0,.95);for(const s of[-1,1]){g.push(s*3.7,y+2.6,0,s>0?0:Math.PI);g.tube([[0,-.1,0],[.14,.34,0],[-.1,.82,0]],[.18,.14,.02],6);g.pop();}g.push(0,y+1.45,2.0);crest(g,0,.3,GOLD);g.pop();
      for(const s of[-1,1]){g.push(s*(W/2+.6),0,D/2+.8);PROP.banner(g,f,{white:s>0,red:true},r);g.pop();col.push(['c',s*(W/2+.6),D/2+.8,.12,4]);}
      // tambor
      g.push(1.35,h+.75,-z0+.75,0,Math.PI/2);g.color(0x6a2a1a).mat(4,0,.2);g.lathe([[.42,-.4],[.55,-.1],[.55,.1],[.42,.4]],14);g.color(0xe0d2ae).mat(6);g.push(0,.4,0).cyl(.42,.42,.02,14).pop();g.pop();w(g,DARK);beam(g,1.35,h+.14,-z0+.75,.9,.28,.6);col.push(['b',1.35,-z0+.75,.6,.45,1.4]);}
    const D3=lv===1?[[-3.4,5.1]]:[[-3.4,5.1],[3.4,5.1]];for(const[x,z]of D3){dummy(g,x,z);col.push(['c',x,z,.32,1.7]);}
    return{col,decks:[[0,0,W/2,D/2,h+.07]],cam:[[0,0,W/2+.8,D/2+.8,h+H+.05,h+H+1.6]],fires};},
  // jardim comum: melhora com a soma das obras
  patio(g,f,lv,r){const at=(x,z,ry,fn,s=1)=>{g.push(x,L0.ground(x,z)-L0.y0,z,ry,0,0,s);fn();g.pop();},col=[],fires=[];
    const S=[[2.3,-12.5],[-2.3,-8.5],[2.3,-3],[-2.3,2.5],[2.3,8],[-2.3,13],[2.4,18.2],[-2.4,18.2]];S.forEach(([x,z],i)=>{const on=i<2+lv*2;at(x,z,0,()=>PROP.lantern(g,f,{lit:on},r));col.push(['c',x,z,.36,1.9]);if(on)fires.push({x,y:L0.ground(x,z)-L0.y0+1.36,z,s:.3,soft:1});});
    if(lv>=1)for(const x of[-5.4,5.4]){at(x,20.6,.1,()=>PROP.banner(g,f,{white:true},r));col.push(['c',x,20.6,.12,4]);}
    if(lv>=2)for(const[x,z]of[[-3.3,20.6],[3.3,20.6]]){at(x,z,0,()=>PROP.brazier(g,f,{},r));col.push(['c',x,z,.46,1]);fires.push({x,y:L0.ground(x,z)-L0.y0+1.05,z,s:.9});}
    if(lv>=3)for(const[x,z]of[[-5.2,-1.2],[5.6,8.6]]){at(x,z,x>0?-1:1,()=>PROP.statue(g,f,{},r,L0.noise),.9);col.push(['c',x,z,.5,1.9]);}
    const N=[7,5,2,0][lv];for(let i=0;i<N;i++){const x=(i%2?-1:1)*r.range(3.4,6.4),z=-10+i*4.2;at(x,z,r.range(0,6),()=>rubble(g,r,3,1.2,1));}
    return{col,fires};},
};
Object.assign(BUILD,BUILD2({block,panel,deck,stone,lampion,chimney}));
const ruinPosts=(W,D)=>[['c',-W/2,-D/2,.18,2.4],['c',W/2,-D/2,.18,1.5]];
let L0=null;
export const TIER=b=>Math.min(3,Math.floor(((b.casa||0)+(b.forja||0)+(b.dojo||0))/3+.01));

export function createHomeBuildings(G,L,group,preset,hooks){
  warm=preset.time!=='dia';const H=G.home,q=G.quality,lots=[...LOTS.filter(l=>l.grow),{id:'patio',x:0,z:0,yaw:0,w:0,d:0},{id:'decor',x:0,z:0,yaw:0,w:0,d:0}],S={},flat=id=>id==='patio'||id==='decor';
  const spots=decorSpots(L),crit=createCritters(G,L,group,H,spots);
  const levelOf=id=>id==='patio'?TIER({casa:H.level('casa'),forja:H.level('forja'),dojo:H.level('dojo')}):id==='decor'?0:H.level(id),sig=id=>id==='decor'?DECOR_SLOTS.map(s=>H.placedAt(s)||'').join():levelOf(id)+'/'+(flat(id)?0:H.working(id)>0?1:0),soft=id=>id==='horta'?H.plots.map(p=>p?p.crop+p.left:'').join():'';
  function make(l){const s=S[l.id]||(S[l.id]={meshes:[]});for(const m of s.meshes){group.remove(m);m.geometry.dispose();}s.meshes=[];s.sig=sig(l.id);s.soft=soft(l.id);
    const lv=levelOf(l.id),r=makeRng(911+l.id.length*77+lv*13),y=L.ground(l.x,l.z),g=new Geo(r.next),f=new Geo(r.next);g.R=r;L0={ground:L.ground,y0:y,noise:L.noise};g.baseY=flat(l.id)?null:y;for(const o of[g,f]){o.m.makeRotationY(l.yaw).setPosition(l.x,y,l.z);}
    if(flat(l.id)){for(const o of[g,f])o.m.identity().setPosition(0,y,0);}
    const R=BUILD[l.id](g,sync(f,g),lv,r,{H,spots,ground:L.ground,y0:y,noise:L.noise});
    if(!flat(l.id)&&H.working(l.id)>0){scaffold(g,l.w,l.d,[2.6,3.4,4.2,5][lv]+(l.id==='dojo'?.4:0),r);}
    for(const[o,mat,flo]of[[g,solidMaterial(false,q),0],[f,floraMaterial(),1]]){if(!o.i.length)continue;const geo=o.build(),m=new THREE.Mesh(geo,mat);m.castShadow=false;m.userData.prop=1;m.receiveShadow=true;m.matrixAutoUpdate=false;if(!flo){lateRange(m,geo);m.userData.caster=1;}group.add(m);s.meshes.push(m);}
    const c=Math.cos(l.yaw),n=Math.sin(l.yaw),X=(x,z)=>l.x+x*c+z*n,Z=(x,z)=>l.z-x*n+z*c;
    s.col=[];for(const k of R.col||[]){const x=X(k[1],k[2]),z=Z(k[1],k[2]);if(k[0]==='c')s.col.push({t:0,x,z,r:k[3],y0:y-1,y1:y+k[4],m:k[4]>1.5&&k[3]>.2?7:1,k:l.id});else s.col.push({t:1,x,z,hw:k[3],hd:k[4],c,s:n,y0:y-1,y1:y+k[5],m:k[5]>1.5?7:1,k:l.id});}
    for(const k of R.cam||[])s.col.push({t:1,x:X(k[0],k[1]),z:Z(k[0],k[1]),hw:k[2],hd:k[3],c,s:n,y0:y+k[4],y1:y+k[5],m:2,k:l.id});
    s.decks=(R.decks||[]).map(k=>({x:X(k[0],k[1]),z:Z(k[0],k[1]),hw:k[2],hd:k[3],c,s:n,y:y+k[4]}));s.fires=(R.fires||[]).map(k=>({...k,x:X(k.x,k.z),z:Z(k.x,k.z),y:y+k.y}));s.smoke=(R.smoke||[]).map(k=>({x:X(k[0],k[2]),y:y+k[1],z:Z(k[0],k[2])}));s.tris=g.tris+f.tris;paint(L,l,lv);}
  function gather(){const a=[],d=[],f=[],k=[];for(const id in S){a.push(...S[id].col);d.push(...S[id].decks);f.push(...S[id].fires);k.push(...S[id].smoke);}L.dyn=a;L.decks=d;L.dynFires=f;L.smoke=k;}
  for(const l of lots)make(l);gather();crit.sync(true);
  return{S,spots,crit,refresh(){const ch=lots.filter(l=>S[l.id].sig!==sig(l.id));
    // plantar e colher só redesenha o canteiro: colisores e caminhos não mudam
    if(!ch.length){const h=lots.find(l=>S[l.id].soft!==soft(l.id));if(h){make(h);hooks?.([h],true);}return[];}
    const was=S.decor.sig.split(',');for(const l of ch)make(l);gather();crit.sync();const now=S.decor.sig.split(',');ch.spot=DECOR_SLOTS.map((k,i)=>now[i]&&now[i]!==was[i]?spots[k]:null).filter(Boolean);if(U.uC.value)U.uC.value.needsUpdate=true;hooks?.(ch);return ch;},dispose(){crit.dispose();for(const id in S)for(const m of S[id].meshes)m.geometry.dispose();}};
}
// a folhagem segue a mesma pilha de transformações do sólido
function sync(f,g){return new Proxy(f,{get(t,k){if(k==='push'||k==='surf'){return(...a)=>{t.m=g.m.clone();return t[k](...a);};}const v=t[k];return typeof v==='function'?v.bind(t):v;},set(t,k,v){t[k]=v;return true;}});}
// pinta o terreno do lote: mato alto nas ruínas, chão batido nas obras prontas
function paint(L,l,lv){if(!l.w)return;if(!L.C0)L.C0=L.C.slice();const c=Math.cos(l.yaw),s=Math.sin(l.yaw),R=Math.hypot(l.w,l.d)/2+4.5,i0=Math.max(0,Math.floor((l.x-R+HALF)/MS)),i1=Math.min(MN-1,Math.ceil((l.x+R+HALF)/MS)),j0=Math.max(0,Math.floor((l.z-R+HALF)/MS)),j1=Math.min(MN-1,Math.ceil((l.z+R+HALF)/MS));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=(j*MN+i)*4,x=(i+.5)*MS-HALF,z=(j+.5)*MS-HALF,dx=x-l.x,dz=z-l.z,lx=dx*c-dz*s,lz=dx*s+dz*c,n=L.noise(x*.4,z*.4),e=Math.max(Math.abs(lx)-l.w/2,Math.abs(lz)-l.d/2)+n*.5;
    const C=L.C,B=L.C0;if(lv){const v=clamp(1.15-e/1.1),front=lz>0&&Math.abs(lx)<l.w*.55?clamp(1.2-(lz-l.d/2)/2.8+n*.3):0,d=Math.max(v,front);C[k]=Math.max(B[k],d*255);C[k+1]=B[k+1]*(1-clamp(d*1.4));C[k+2]=B[k+2]*(1-clamp(d*2));}
    else{const v=clamp(1.3-e/1.6)*(lz>l.d/2+.2?0:1),t=clamp(v*(1.1+n*1.6)-.15);C[k]=B[k]*(1-v*.8);C[k+1]=Math.max(B[k+1],v*215);C[k+2]=Math.max(B[k+2],t*(n>-.12?235:0));}}}
HOOK.ruin=(g,f,p,r)=>ruin(g,f,p.w,p.d,r,{});
// lugares de decoração (DECOR_SLOTS) e passeio do gato
function decorSpots(L){const l=LOTS.find(q=>q.id==='casa'),c=Math.cos(l.yaw),s=Math.sin(l.yaw),at=(x,z)=>({x:l.x+x*c+z*s,z:l.z-x*s+z*c});
  return{entrada:{x:4.3,z:-15.2,yaw:-.5},patio_e:{x:4.7,z:5.4,yaw:-1.2},patio_d:{x:-4.7,z:1.2,yaw:1.2},lago:{x:L.water?.x??4.7,z:L.water?.z??-6.4,yaw:0,y:L.waterY},varanda:{...at(4.7,3.7),yaw:l.yaw-.3},jardim:{x:7.4,z:7.4,yaw:-2.2},fundo_e:{x:9.2,z:17.2,yaw:-2.6},fundo_d:{x:-9,z:17.4,yaw:2.6},
    gato:[{x:-3.2,z:3.4},{x:3.3,z:1.6},{...at(-1.8,4.6)},{x:3.6,z:11.4},{x:-3.4,z:-6.8},{x:7.8,z:-3}]};}
