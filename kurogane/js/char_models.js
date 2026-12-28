// Definições de cada personagem no estilo pictórico: volumes angulosos, poucos planos de cor e silhueta própria.
import * as THREE from 'three';
import {VS,Builder,TAU,S,mix,hex,mulc,noise,hash,mat4,aim,B,joints,TORSO,skirtBones,leg,foot,katana,scabbard,yari,yumi} from './char_parts.js';
import {addCorpo,finishCorpo,getCorpo,loadCorpos} from './char_asset.js';
import {NOVOS,corpoDe,variantShape,headTint} from './char_novos.js';
import {yokaiStyle,yokaiParts} from './char_yokai.js';
import {prepareHands,handVariants} from './char_hands.js';
await loadCorpos(); // os modelos precisam estar prontos antes de getModel (síncrono)
const PI=Math.PI;
const SKIN=[0xc9906a,0xb87a55,0xd6a07c,0xa86c48];
const wide=(k,kz=k)=>TORSO.map(r=>[r[0],r[1]*mix(1,k,S(1.5,1.4,r[0])),r[2]*mix(1,kz,S(1.5,1.4,r[0])),r[3]*mix(1,kz,S(1.5,1.4,r[0]))]);
// cadeia (cabelo, faixa, capa): pontos de repouso -> ossos
function chain(rig,anchor,pts,o={}){const first=rig.J.length;for(const p of pts)rig.J.push(p.slice());rig.chains.push({anchor,first,n:pts.length,stiff:o.stiff??.25,back:o.back??0,wind:o.wind??1,grav:o.grav??1,drag:o.drag??.9,side:o.side||0});return first;}
const wChain=(first,pts,anchor)=>p=>{// peso pela projeção mais próxima
  let best=1e9,bi=0,bt=0;for(let i=0;i<pts.length-1;i++){const a=pts[i],c=pts[i+1],d=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],L=d[0]**2+d[1]**2+d[2]**2;let t=((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/L;const tt=Math.min(i===pts.length-2?1.3:1,Math.max(0,t));const q=(p[0]-a[0]-d[0]*tt)**2+(p[1]-a[1]-d[1]*tt)**2+(p[2]-a[2]-d[2]*tt)**2;if(q<best-1e-9){best=q;bi=i;bt=Math.min(1,tt);}}
  return[first+bi,1-bt,first+bi+1,bt];};
// mechas: poucas lâminas largas e angulosas ao longo de uma cadeia
function strands(b,rig,pts,first,n,o){const W=wChain(first,pts);for(let i=0;i<n;i++){const r1=hash(i*3.1+o.seed),r2=hash(i*7.7+o.seed),r3=hash(i*1.9+o.seed+5);const ox=((i+.5)/n-.5)*2*o.w,oz=(r2-.5)*2*(o.d||o.w*.5),L=mix(o.min??.7,1,r3),m=pts.length,P=[];for(let k=0;k<5;k++){const t=k/4*L*(m-1),j=Math.min(m-2,t|0),f=t-j;const q=[0,1,2].map(c=>mix(pts[j][c],pts[j+1][c],f));const sp=Math.sin(Math.min(1,k/4*1.6)*PI/2)*(1-.35*k/4);P.push([q[0]+ox*sp+.012*noise(i*9+k*.8,3),q[1],q[2]+oz*sp]);}
    const w=o.sw||.03;b.ribbon(P,t=>w*(.3+.7*Math.sin(Math.min(1,t*2.6)*PI/2))*(1-t**2.4*.94)*(.75+.5*r2),[1,0,o.tw?noise(i,4)*o.tw:.25*(r1-.5)],{nv:o.nv||5,nu:2,bow:.55,keep:i%2===0,skin:W,mat:[.5,0,4],uv:[.12+.1*r1,.6],col:(u)=>mulc(o.col,(u<.4?1.5:.8)*(.8+.4*r1))});}}
 // pele do decote a desenhar junto da próxima gola







// prato cônico (chapéus)
function cone(b,o){b.at(mat4(o.p||[0,1.705,-.005],o.r||[0,0,0]),()=>{const R=o.R,H=o.H,n=o.nu||16;b.surf(n,4,(u,v)=>{const a=u*TAU,t=v,r=R*t*(1+(o.fray&&t>.99?.05*noise(u*60,1):0)),y=H*(1-Math.pow(t,o.pw||1.05))-(o.droop?o.droop*t**4:0)+(o.fray&&t>.99?.012*noise(u*50,3):0);return[Math.sin(a)*r,y,Math.cos(a)*r];},{closed:true,skin:B.head,mat:o.mat,uv:[o.us||4,1],col:o.col});
    b.surf(n,1,(u,v)=>{const a=u*TAU,r=R*(1-v*.98)*.985;return[Math.sin(a)*r,H*(1-(1-v*.98)**1.05)-.012,Math.cos(a)*r];},{closed:true,skin:B.head,mat:[.95,0,5],uv:[4,1],col:mulc(o.under||hex(0x4a3820),.55)});});}

const M={};
const LK=l=>{const o={};for(const k in l||{})o[k]=hex(l[k]);return o;};
const BLADES={garca:{w:.0145,L:.78,cur:.045},cinza_viva:{w:.0185,ember:1},dente_portao:{w:.026,L:.80,cur:.02,serr:1,th:1.7}},SPEARS={pinho:{w:.028,L:.26,tassel:0x7a2a20},agulha:{w:.020,L:.44,tassel:0x3f6a84},haste:{w:.040,L:.36,cross:1,tassel:0x8f2018}};
const SK=(rows)=>rows;// ombro suave de manga: começo arredondado comum
const SH=[[-.085,.012],[-.055,.044]],TN=[.92,0,1];
// perna de calça larga em panos; y1 topo, y0 barra

const boot=(b,J,s,c1,c2,o={})=>{leg(b,J,s,{y0:.07,y1:o.y1??.44,nu:7,nv:5,rad:[[.07,.040,.046],[.16,.046,.054],[.32,.060,.066],[.44,.062,.068]],mat:TN,col:y=>Math.round(y*22)%2?c1:c2});foot(b,J,s,{col:o.foot||c1,sole:hex(0x4a3420),strap:o.strap||c2,sc:o.sc,mat:o.mat});};
// ================= REN
M.ren=(v,opt={})=>{const wm=opt.main||null,wa=opt.arco||null,ar=opt.armor||null,lance=wm?.slot==='lanca';const J=joints(),b=new Builder(),r={J,b,chains:[],weapon:'katana',grip2:-.155};
  const BR=hex(0xc49f54),SL=hex(0x8a97a8),IN=hex(0x444f66),HB=hex(0x161a24),W=hex(0x3b4860),CR=getCorpo('ren');
  r.smooth=r.openFront=1;addCorpo(b,CR,null,null,ar?.id);
  // abas do manto: atrás e dos lados, até o joelho
  const kk=skirtBones(r,{n:8,rows:1,y1:.56,r1:.205,leg:[.135,.12]});
  const tb=[-.05,1.07,-.165];for(const[dx,L,w]of[[-.045,.48,.030],[.030,.38,.025]]){const p=[0,1,2,3].map(i=>[tb[0]+dx*(1+i*.4),1.06-L*i/3,-.204-i*.028]);const f=chain(r,B.hips,p,{stiff:.07,back:.14,wind:1.35});b.ribbon(p,t=>w*(1+.25*t),[1,0,.15],{nv:8,nu:6,th:.006,bow:.2,keep:1,skin:wChain(f,p),mat:TN,col:(u,q)=>q>.88?BR:mulc(IN,u<.4?1.25:.78)});}
  const spD=[-.40,.90,-.07],spC=[-.035,1.20,-.225];if(!lance)b.at(aim(spC,spD,[.0,.1,-1]),()=>yari(b,B.chest,{up:.62,dn:.80,r:.0155,L:.36,w:.038,col:hex(0x242a36),brass:BR,tassel:BR}));
  const sc=[-.255,1.215,-.190],sd=[-.865,.50,-.02];scabbard(b,J,B.chest,sc,sd,{L:.84,col:hex(0x1b202b)});r.sheath={p:[sc[0]+sd[0]*.055,sc[1]+sd[1]*.055,sc[2]],d:sd.map(x=>-x),e:[0,.3,1]};
  {const p=[0,1,2,3].map(i=>[-.15+.006*i,1.14-.10*i,-.235-.006*i]);const f=chain(r,B.chest,p,{stiff:.06,back:.17});strands(b,r,p,f,2,{seed:8,w:.010,sw:.016,nv:4,col:BR});}
  {const l=LK(wm?.look);if(lance){b.at(aim(r.sheath.p,r.sheath.d,r.sheath.e),()=>katana(b,B.chest,{wrap:hex(0x1a1c26),brass:BR}));const o=SPEARS[wm.id]||{};Object.assign(r,yari(b,B.wpn,{up:1.02,dn:.78,r:.0155,deco:1,steel:l.steel,col:l.wrap||hex(0x242a36),brass:l.brass||BR,glow:l.glow,...o,tassel:o.tassel&&hex(o.tassel)}));r.weapon='yari';r.set='yari';r.grip2=.52;r.sheath={p:spC.map((x,i)=>x-spD[i]*.26),d:spD,e:[0,.1,-1],r:spC.map((x,i)=>x+spD[i]*.34)};}else Object.assign(r,katana(b,B.wpn,{w:.018,wrap:l.wrap||hex(0x1a1c26),steel:l.steel,brass:l.brass||BR,glow:l.glow,...(BLADES[wm?.id]||{})}));const w=LK(wa?.look);yumi(b,B.bow,B.str,B.arr,{col:w.wood||hex(0x1c1512),wrap:w.wrap||BR,glow:w.glow});}
  for(const x of[.034,-.034]){const p=[[x*.25,1.77,-.10],[x*.7,1.70,-.155],[x,1.56,-.158],[x*1.12,1.42,-.166],[x*1.15,1.27,-.178],[x*1.05,1.10,-.186]],f=chain(r,B.head,p,{stiff:.15,back:.12,wind:1.1});}
  for(const s of[1,-1]){const p=[[s*.030,1.762,.066],[s*.068,1.715,.082],[s*.085,1.62,.078],[s*.080,1.50,.080]];const f=chain(r,B.head,p,{stiff:.24,wind:1.4,side:s});}
  for(const s of[1,-1]){const p=[[s*.012,1.75,-.115],[s*.045,1.66,-.19],[s*.06,1.53,-.205],[s*.07,1.38,-.21]];const f=chain(r,B.head,p,{stiff:.17,back:.15,wind:.8});}
  // ATENÇÃO: o cabelo do modelo do Blender está preso aos ossos das cadeias acima pelo índice; a capa vem DEPOIS delas
  // ossos da capa: os mesmos com a capa escura ou com o manto de névoa (só o desenho muda)
  const capeW=(t,x,w0,w1)=>x*mix(w0,w1,t),mist=ar?.id==='manto_nevoa';
  const cv={cols:5,rows:5,first:J.length};r.cape=cv;
  for(let i=0;i<cv.cols;i++){const x=(i/(cv.cols-1)-.5)*2;for(let k=0;k<cv.rows;k++){const t=k/(cv.rows-1);J.push([capeW(t,x,.195,mist?.30:.365),mix(1.44,(mist?.66:.52-.07*(1-Math.abs(x))),t),-.184-.095*t+.04*x*x*(1-t)]);}}
  const capeSkin=(p,u,t)=>{const a=u*(cv.cols-1),i=Math.min(cv.cols-2,a|0),f=a-i,q=Math.min(.9999,t)*(cv.rows-1),k=q|0,g=q-k,c0=cv.first+i*cv.rows+k,c1=c0+cv.rows;return[c0,(1-f)*(1-g),c1,f*(1-g),c0+1,(1-f)*g,c1+1,f*g];};
  // capa escura esvoaçante com pontas rasgadas e pingentes metálicos (assinatura visual da referência)
  if(mist){// manto de névoa: pano claro em dois tons, com barra e mais longo
    const A=LK(ar.look).body,Tm=LK(ar.look).trim,C=mulc(A,1.6);
    b.surf(14,10,(u,t)=>{const x=(u-.5)*2,wave=Math.sin(u*PI*6)*.016*S(.08,.7,t);return[x*mix(.205,.33,t),mix(1.46,.62,t)-.025*x*x,-.188-.108*t+.048*x*x*(1-t)-wave];},
      {keep:1,skin:capeSkin,vs:VS(10,.90),mat:TN,col:(u,t)=>t>.905?Tm:mulc(C,Math.round(u*14)%2?1.05:.80)});
    }else{
    // capa com o mesmo acabamento do corpo: cor, pregas, debrum e rasgos vêm do atlas
    const[u0,v0,uw,vh]=CR.d.capeRect,nu=16,i0=b.uv.length,vs=VS(12,.91);
    b.surf(nu,12,(u,t)=>{const x=(u-.5)*2,wave=Math.sin(u*PI*6)*.014*S(.08,.7,t);return[x*mix(.200,.385,t),mix(1.46,.46-.07*(1-Math.abs(x)),t)-.025*x*x,-.186-.108*t+.048*x*x*(1-t)-wave];},
      {keep:1,skin:capeSkin,vs,mat:[.9,0,8],col:[1,1,1]});
    for(let j=0,k=i0;j<vs.length;j++)for(let i=0;i<=nu;i++){b.uv[k++]=u0+vs[j]*uw;b.uv[k++]=v0+i/nu*vh;}
  }
  r.hideBow=true;return r;};
// ================= BANDIDO
M.bandido=v=>{const J=joints({sw:.19}),b=new Builder(),r={J,b,chains:[],weapon:'katana',grip2:-.15,smooth:1};const SC=[hex(0xa03424),hex(0x35506a),hex(0x9a7a30)][v%3];
  const H=headTint(v),tf=m=>m[2]===8&&!m[1]?[[1,1,1],[.82,1.02,.92],[1.12,.86,.80]][v%3]:m[2]===9&&m[0]>.5?[[1,1,1],[.88,.86,.85],[1.07,1.06,1.05],[.94,.90,.88]][(v>>1)%4]:m[2]===10?H.hair:m[2]===11?H.eye:null;tf.beard=H.beard;if(getCorpo('bandido')?.d.anime){b.yk=r.yokai=yokaiStyle('bandido',v);yokaiParts(b,J,b.yk);}addCorpo(b,getCorpo('bandido'),tf,variantShape(v));
  skirtBones(r,{n:8,rows:1,y1:.64,r1:.21,leg:[.12,.1]});
  {const p=[0,1,2].map(i=>[.10,1.04-i*.13,.170+i*.014]);const f=chain(r,B.hips,p,{stiff:.1});b.ribbon(p,()=>.026,[1,0,0],{nv:6,nu:5,th:.006,keep:1,skin:wChain(f,p),mat:TN,col:SC});}scabbard(b,J,B.hips,[.17,1.04,.10],[-.12,.30,.95],{L:.74,col:hex(0x3a2418)});
  {const p=[[0,1.52,-.10],[.03,1.44,-.18],[.05,1.31,-.20],[.05,1.17,-.21]];const f=chain(r,B.chest,p,{stiff:.07,back:.13,wind:1.5});b.ribbon(p,t=>.038*(1-.35*t),[1,0,.1],{nv:8,nu:6,th:.008,keep:1,skin:wChain(f,p),mat:TN,col:SC});}
  Object.assign(r,katana(b,B.wpn,{L:.68,w:.019,chip:1,steel:hex(0xa4a8aa),wrap:hex(0x3a2a1c),brass:hex(0x5c4a34)}));return r;};
const cache=new Map();
// coxa e joelho por baixo de saia, abas ou avental: recuam só na profundidade (char_mat.js), para não furar o tecido
function markLegs(r){if(!r.skirt)return;const g=r.geo,P=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight,a=new Uint8Array(P.count),leg=new Set([B.thL,B.shL,B.thR,B.shR]);
  for(let i=0;i<P.count;i++){let w=0;for(let j=0;j<4;j++)if(leg.has(I.getComponent(i,j)))w+=W.getComponent(i,j);const y=P.getY(i);const front=r.openFront&&P.getZ(i)>0?1-S(.11,.17,Math.abs(P.getX(i))):0;a[i]=Math.round(255*Math.min(1,w)*Math.min(1,Math.max(0,(y-.32)/.14))*(1-front));}
  const at=new THREE.BufferAttribute(a,1,true);g.setAttribute('aleg',at);g.userData.low.setAttribute('aleg',at);}
// aldeões com corpo novo
const ALDEAO=[['aldeao',.98,[1,1,1]],['aldea',.95,[1,1,1]],['idoso',.95,[1,1,1]],['aldea',.93,[.80,.98,1.20]]];
function aldeaoNovo(n){const a=ALDEAO[n],CR=a&&getCorpo(a[0]);if(!CR)return null;const b=new Builder(),r={J:joints(CR.d.j),b,chains:[],weapon:'none',grip2:0,scale:a[1],smooth:1,tip:0,base:0};
  addCorpo(b,CR,m=>m[2]===8&&!m[1]?a[2]:null);if(CR.d.skirt){skirtBones(r,CR.d.skirt);}return r;}
export function getModel(kind,variant,opt){const f=kind==='aldeao'&&ALDEAO[variant&3]&&getCorpo(ALDEAO[variant&3][0])?aldeaoNovo:NOVOS[kind]&&corpoDe(kind,variant|0)?NOVOS[kind]:M[kind]||M.bandido,nv={ren:1,goro:1,monge:1,shizuku:1,afogada:2,barqueiro:2,bruto:2,capitao:2,aldeao:4,aluno:4}[kind]||6,n=((variant|0)%nv+nv)%nv;const id=w=>typeof w==='string'?w:w?.id||'';const k=kind+n+(opt?`|${id(opt.main)}|${id(opt.arco)}|${id(opt.armor)}`:'');let r=cache.get(k);if(r){cache.delete(k);cache.set(k,r);return r;}r=f(n,opt||{});const hl=prepareHands(r),bb=r.b;r.geo=bb.build();finishCorpo(r.geo,bb);r.anime=!!bb.anime;r.b=null;r.key=k;r.low=r.geo.userData.low;r.low.boundingSphere=r.geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.95,0),2.1);markLegs(r);r.hands=handVariants(r.geo,hl);cache.set(k,r);return r;}
// arma avulsa, para as telas da forja
export function weaponGeo(w){const k='w|'+w.id;let g=cache.get(k);if(g)return g;const b=new Builder(),l=LK(w.look);let m;if(w.slot==='arco'){yumi(b,0,0,0,{col:l.wood,wrap:l.wrap,glow:l.glow});m=[-.62,1.2];}else if(w.slot==='lanca'){const o=SPEARS[w.id]||{};yari(b,0,{up:.55,dn:.55,r:.0145,deco:1,steel:l.steel,col:l.wrap,brass:l.brass,glow:l.glow,...o,tassel:o.tassel&&hex(o.tassel)});m=[-.55,.95];}else{katana(b,0,{wrap:l.wrap,steel:l.steel,brass:l.brass,glow:l.glow,...(BLADES[w.id]||{})});m=[-.21,.86];}g=b.build();g.userData.span=m;cache.set(k,g);return g;}

