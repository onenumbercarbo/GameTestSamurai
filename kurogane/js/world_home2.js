// Parte 2B da casa: oficina, cozinha, horta viva, decoração do pátio e o gato.
import * as THREE from 'three';
import {Geo} from './world_geo.js';
import {PROP,K} from './props.js';
import {mass} from './world_flora.js';
import {solidMaterial} from './world_mat.js';
import {CROP,DECOR_SLOTS} from './home_data2.js';
import {makeNoise} from './world_layout.js';
import {makeRng} from './util.js';
const {w,beam,post,vine,lit,thatch,WOOD,DARK,OLD,STONE,IRON,STRAW,PLASTER,VERM,WHITE,CLOTHR,CLOTHI,cloth,crest}=K,GOLD=0xc9a24a;
const jar=(g,x,z,s,hex)=>{g.color(hex,.08).mat(5,.05,.1).push(x,-.03,z,0,0,0,s).lathe([[0,0],[.22,0],[.34,.28],[.3,.56],[.17,.66],[.21,.74],[.14,.73]],9).pop();};
// armadura no suporte
function armorStand(g,x,z,ry,body,trim){g.push(x,0,z,ry);w(g,DARK);beam(g,0,.05,0,.55,.1,.4);g.tube([[0,0,0],[0,1.5,0]],.04,5);g.color(body,.05).mat(6,0,.2);g.push(0,.78,0).lathe([[.2,0],[.27,.06],[.3,.36],[.24,.6],[.1,.66]],8).pop();for(let i=0;i<5;i++){const a=(i-2)*.62;g.push(Math.sin(a)*.27,.46,Math.cos(a)*.2,a).box(.2,.36,.04,{taper:.8}).pop();}for(const s of[-1,1])g.push(s*.37,1.06,0,0,0,s*.3).box(.2,.36,.3,{bev:.03}).pop();
  g.color(trim,.05).mat(5,0,.7);g.push(0,1.45,0).lathe([[.24,0],[.2,.06],[.19,.16],[.1,.27],[0,.3]],8).pop();g.tube([[-.24,1.86,.12],[-.1,1.62,.16],[.1,1.62,.16],[.24,1.86,.12]],.025,4);g.color(CLOTHR).mat(6);beam(g,0,.8,.24,.5,.07,.05);g.pop();}
const bench=(g,x,z,ry,L)=>{g.push(x,0,z,ry);w(g,OLD);for(const s of[-1,1])for(const q of[-.26,.26])beam(g,s*(L/2-.12),.4,q,.1,.8,.1);beam(g,0,.84,0,L,.1,.72);w(g,DARK);beam(g,0,.3,0,L-.3,.06,.5);g.color(0x7a4a2c,.1).mat(6);g.push(-L*.2,.89,.05,.3).box(.6,.03,.42).pop();g.color(CLOTHR,.05).mat(6);g.push(L*.22,.94,-.1,.2,0,Math.PI/2).cyl(.09,.09,.4,7).pop();g.color(0xb8bcc0).mat(5,0,.8);g.push(L*.05,.9,.2,.7).box(.26,.02,.05).pop();g.pop();};
const kamado=(g,x,z,s,n=2)=>{g.push(x,0,z,0,0,0,s);g.color(0xb39a78,.05).mat(5,.05).push(0,-.1,0).box(.95*n,.85,.95,{bev:.09,taper:.94}).pop();for(let i=0;i<n;i++){const X=(i-(n-1)/2)*.9;lit(g,.95);g.push(X,.08,.45).box(.34,.3,.06).pop();g.color(0x2b2c30).mat(5,0,.5);g.push(X,.7,0).lathe([[.05,-.12],[.34,-.02],[.4,.16],[.34,.2],[.3,.16],[0,.12]],10).pop();if(!i){w(g,OLD);g.push(X,.87,0).cyl(.33,.33,.06,10).pop();beam(g,X,.96,0,.36,.07,.08);}else{g.color(0xe9dcc0).mat(5,0,.1);g.push(X,.83,0).cyl(.29,.29,.02,10).pop();}}g.pop();};
const shelf=(g,x,y,z,L,r)=>{w(g,DARK);beam(g,x,y,z,L,.06,.26);const C=[0x8a4a30,0xd8cba8,0x4a6a68,0x9a7a40];for(let i=0;i<Math.floor(L/.3);i++){g.push(0,y+.04,0);jar(g,x-L/2+.18+i*.3,z,.32,C[(i+(r.next()*4|0))%4]);g.pop();}};

export const BUILD2=({block,panel,deck,stone,lampion,chimney})=>({
  oficina(g,f,lv,r){
    if(!lv){PROP.ruina(g,f,{id:'oficina',w:4.8,d:3.8,v:.5},r);return{col:[['b',-1.54,-1.9,1.1,.3,1.3],['b',.67,-.5,1.3,.9,1.3]]};}
    const W=[0,4.6,5.2,5.8][lv],D=3.4,H=[0,2.35,2.6,2.8][lv],col=[],fires=[];g.color(0x4a4038,.08).mat(1).push(0,-.18,0).box(W+.2,.24,D+.2).pop();for(let i=0;i<=4;i++)for(const s of[-1,1])stone(g,-W/2+i*W/4,-.2,s*D/2,.9,.32,.4,0,.25);
    if(lv===1){w(g,DARK);for(const x of[-W/2+.1,W/2-.1])for(const z of[-D/2+.1,D/2-.1])post(g,x,z,.1,H,7);for(const z of[-D/2+.1,D/2-.1])beam(g,0,H,z,W+.5,.2,.18);panel(g,W/2-.1,-D/2+.1,-W/2+.1,-D/2+.1,H,'t');panel(g,W/2-.1,D/2-.1,W/2-.1,-D/2+.1,H,'t');thatch(g,f,W+1.1,D/2+.8,1.7,H+.05,r);
      bench(g,-.5,.1,0,2.2);armorStand(g,1.5,-.7,.1,0x5a3a26,0x2a1c14);col.push(['b',0,-D/2+.1,W/2,.12,H],['b',W/2-.1,0,.12,D/2,H],['b',-.5,.1,1.15,.4,.9],['c',1.5,-.7,.35,1.8],['c',-W/2+.1,D/2-.1,.14,H],['c',W/2-.1,D/2-.1,.14,H]);}
    else{const k=lv===3;block(g,f,{W,D,H,front:k?'svs':'pvs',back:'ppp',left:'ps',right:'sp',roof:'tile',eave:1.25,rise:k?1.35:1.6,moss:k?.12:.35,post:k?0x4a2a1c:DARK,hex:k?0x39475a:0x4b5863,lift:k?.36:.22});col.push(['b',0,0,W/2+.05,D/2+.08,H+1.8]);
      bench(g,-W/2-.1,2.75,.15,1.9);armorStand(g,W/2-.5,2.65,-.1,0x7a2a22,0x2b2d33);col.push(['b',-W/2-.1,2.75,1,.4,.9],['c',W/2-.5,2.65,.36,1.8]);
      if(k){armorStand(g,W/2+.5,2.5,-.3,0x2c2e33,0xff8a4c);col.push(['c',W/2+.5,2.5,.36,1.8]);g.push(0,H+2,0);block(g,f,{W:2.6,D:1.7,H:.8,front:'s',back:'p',left:'p',right:'p',eave:.8,rise:.85,moss:.1,post:0x4a2a1c,hex:0x39475a,lift:.3});g.pop();for(const s of[-1,1]){lampion(g,s*1.1,H-.35,D/2+.5);fires.push({x:s*1.1,y:H-.35,z:D/2+.5,s:.28,soft:1});}g.push(0,H+.35,D/2+1.3);w(g,0x241a14);beam(g,0,0,0,1.4,.56,.09);g.push(0,0,.05);crest(g,0,.22,GOLD);g.pop();g.pop();}
      else{lampion(g,.9,H-.35,D/2+.5);fires.push({x:.9,y:H-.35,z:D/2+.5,s:.28,soft:1});}
      jar(g,-W/2+1.6,2.2,.8,0x7a2418);jar(g,-W/2+2.05,2.3,.6,0x1f1f24);}
    // couros esticados ao lado
    for(let i=0;i<lv;i++){g.push(-W/2-1,0,-.9+i*.75,Math.PI/2+.1);w(g,OLD);for(const s of[-1,1])g.tube([[s*.42,-.1,0],[s*.42,1.4,0]],.035,5);g.tube([[-.5,1.36,0],[.5,1.36,0]],.03,5);g.color([0x8a5a36,0x5a3a26,0x9a7048][i],.05).mat(6,0,0,.05);g.surf((u,t)=>[(.5-u)*(.72+.1*Math.sin(t*6)),1.32-t*.95,.02],2,2);g.pop();}col.push(['b',-W/2-1,-.9+(lv-1)*.375,.12,.4+lv*.34,1.4]);
    return{col,fires};},
  cozinha(g,f,lv,r){
    if(!lv){PROP.ruina(g,f,{id:'cozinha',w:4.4,d:3.8,v:.5},r);return{col:[['b',-1.4,-1.9,1.1,.3,1.3],['b',.6,-.5,1.3,.9,1.3]]};}
    const W=[0,4.2,5,5.6][lv],D=3.4,H=[0,2.3,2.55,2.8][lv],k=lv===3,pc=k?0x4a2a1c:DARK,col=[],fires=[],smoke=[];g.color(0x54483c,.08).mat(1).push(0,-.18,0).box(W+.2,.24,D+.2).pop();for(let i=0;i<=4;i++)for(const s of[-1,1])stone(g,-W/2+i*W/4,-.2,s*D/2,.9,.32,.4,0,.25);
    w(g,pc);for(const x of[-W/2+.1,W/2-.1])for(const z of[-D/2+.1,D/2-.1])post(g,x,z,.11,H,7);for(const z of[-D/2+.1,D/2-.1])beam(g,0,H,z,W+.5,.2,.18);for(const x of[-W/2+.1,W/2-.1])beam(g,x,H,0,.18,.18,D+.3);
    panel(g,-W/2+.1,-D/2+.1,W/2-.1,-D/2+.1,H,lv>1?'p':'t');panel(g,W/2-.1,D/2-.1,W/2-.1,-D/2+.1,H,lv>1?'p':'t');panel(g,-W/2+.1,-D/2+.1,-W/2+.1,-.1,H,lv>1?'s':'t');
    if(lv===1)thatch(g,f,W+1.2,D/2+.85,1.7,H+.05,r);else{g.push(0,H+.12,0);g.roof(W+1.5,D/2+1.05,1.5,{lift:k?.34:.2,moss:k?.12:.4,hex:k?0x39475a:0x4b5863,curve:1.35});g.pop();
      // respiro da fumaça sobre a cumeeira
      g.push(-W*.18,H+1.62,0);w(g,pc);for(const s of[-1,1])for(const q of[-.3,.3])beam(g,s*.5,.2,q,.09,.5,.09);g.push(0,.42,0);g.roof(1.7,.75,.5,{lift:.12,moss:.2,hex:k?0x39475a:0x4b5863});g.pop();g.pop();}
    kamado(g,-W*.18,-.85,lv>1?1.02:.9,lv>1?3:2);fires.push({x:-W*.18-.5,y:.28,z:-.35,s:.42});smoke.push([-W*.18,H+(lv===1?1.75:2.1),0]);col.push(['b',-W*.18,-.85,lv>1?1.5:.9,.5,1],['b',0,-D/2+.1,W/2,.12,H],['b',W/2-.1,0,.12,D/2,H],['b',-W/2+.1,-D/4,.12,D/4,H],['c',-W/2+.1,D/2-.1,.15,H]);
    shelf(g,.7,1.5,-D/2+.32,1.9,r);if(lv>1)shelf(g,.7,2,-D/2+.32,1.9,r);
    // mesa, legumes e réstias
    g.push(1.1,0,.75);w(g,OLD);beam(g,0,.72,0,1.3,.09,.75);for(const s of[-1,1])beam(g,s*.52,.34,0,.1,.7,.6);g.color(0xf0ead8,.04).mat(5);for(let i=0;i<3;i++)g.push(-.35+i*.17,.82,.1,.4).blob(.07,1,()=>0,{amp:0,sq:[1,1,1.7]}).pop();g.color(0xe08a35,.05).mat(5);g.push(.36,.88,-.06).blob(.16,1,()=>0,{amp:0,sq:[1.1,.75,1.1]}).pop();g.pop();col.push(['b',1.1,.75,.68,.42,.8]);
    for(let i=0;i<3+lv;i++){const x=-W/2+.6+i*(W-1.2)/(2+lv);g.color(i%2?0xd8452e:0xe6d3a0,.08).mat(6,0,0,.12);for(let q=0;q<3;q++)g.push(x,H-.24-q*.16,D/2-.1,q).blob(.075,0,()=>0,{amp:0}).pop();}
    jar(g,W/2+.55,.4,.95,0x6d5a48);jar(g,W/2+.6,-.45,1.15,0x8a5a3a);col.push(['b',W/2+.6,0,.36,.8,.8]);if(lv>1){g.push(-W/2-.6,0,1,.2);PROP.barrel(g);g.pop();col.push(['c',-W/2-.6,1,.4,1]);lampion(g,0,H-.4,D/2+.25);fires.push({x:0,y:H-.4,z:D/2+.25,s:.28,soft:1});}
    if(k){g.push(0,H+.55,D/2+1.15);w(g,0x241a14);beam(g,0,0,0,1.4,.56,.09);g.push(0,0,.05);crest(g,0,.22,GOLD);g.pop();g.pop();g.push(-W/2-1.1,0,-.4,.6);PROP.bale(g,f,{v:.8},r);g.pop();col.push(['b',-W/2-1.1,-.4,.65,.45,.9]);}
    g.push(-W/2+.9,H-.06,D/2+.02);for(let i=0;i<3;i++){g.push(i*.44,0,0);cloth(g,.42,.6,k?CLOTHR:CLOTHI,{sway:.5});g.pop();}g.pop();
    return{col,fires,smoke};},
  horta(g,f,lv,r,{H}){const col=[],n=[0,2,4,6][lv],P=lv?H.plots:[];
    const fence=(x,z,a)=>{g.push(x,0,z,a);PROP.fence(g,f,{},r);g.pop();col.push(a?['b',x,z,.1,1.25,1.1]:['b',x,z,1.25,.1,1.1]);};
    for(const[x,z,a]of[[-2.1,-2.9,0],[.6,-2.9,0],[-3.5,-1.5,1.57],[-3.5,1.1,1.57],[3.5,-1.5,1.57]])fence(x,z,a);
    if(!lv){PROP.canteiro(g,f,{},r);col.push(['b',0,0,2.8,2,.3]);return{col};}
    fence(3.5,1.1,1.57);fence(2.9,-2.9,0);
    // canteiros 3x2 emoldurados; os ainda não abertos ficam no mato
    for(let i=0;i<6;i++){const x=(i%3-1)*2.15,z=i<3?-1.55:.75;g.push(x,0,z);
      if(i>=n){f.color(0x5f7a48,.1).mat(7,.4,.5,.3);for(const a of[.2,1.7]){f.push(r.range(-.4,.4),-.05,0,a);f.quad([-.6,0,0],[.6,0,0],[.6,.6,0],[-.6,.6,0]);f.pop();}g.pop();continue;}
      w(g,OLD,.1);for(const s of[-1,1]){beam(g,0,.1,s*.78,1.86,.3,.1);beam(g,s*.9,.1,0,.1,.3,1.6);}g.color(0x4a3222,.05).mat(1);g.push(0,-.12,0).box(1.74,.3,1.5).pop();g.color(0x3a2618,.05).mat(1);for(let q=0;q<3;q++)beam(g,0,.2,-.48+q*.48,1.66,.07,.2);
      const p=P[i];if(p)crop(g,f,p.crop,p.left<=0?1:1-p.left/(CROP[p.crop].days+.35),p.left<=0,r);g.pop();}
    col.push(['b',0,-1.55,3.1,.82,.3],['b',0,.75,3.1,.82,.3]);
    // espantalho, tina e ferramentas
    g.push(2.95,0,-2.3,-.4);w(g,DARK);g.tube([[0,-.2,0],[0,1.9,0]],.05,5);g.tube([[-.7,1.35,0],[.7,1.4,0]],.04,5);g.color(lv>1?0x46606a:0x6a5f50).mat(6,0,0,.3);g.surf((u,t)=>[(.5-u)*(1.15-.2*t),1.44-t*.85,.07],3,3);g.color(STRAW,.1).mat(6);g.push(0,1.62,0).lathe([[.08,-.1],[.17,.05],[.12,.22],[0,.26]],7).pop();g.push(0,1.8,0).lathe([[.44,-.06],[.2,.08],[0,.2]],8).pop();g.pop();
    g.push(-2.95,0,2.25,.3);PROP.barrel(g);g.color(0x3f7a80).mat(5,0,.8).push(0,.82,0).cyl(.27,.27,.03,9).pop();g.pop();col.push(['c',-2.95,2.25,.4,1]);if(lv>1){w(g,0xa8914e);g.tube([[-2.95,1.35,2.1],[-2.95,1.2,-.2],[-2.9,1.05,-2.4]],.06,6);for(const z of[1.7,-.4,-2.4])g.tube([[-2.95,0,z],[-2.95,1.3,z]],.04,5);}
    if(lv>2){for(const x of[-3.5,3.5]){g.push(x,0,2.6);w(g,VERM);beam(g,0,1,0,.12,2,.12);g.pop();}w(g,VERM);beam(g,0,2.05,2.6,7.4,.14,.14);beam(g,0,1.8,2.6,7,.08,.1);for(let i=0;i<5;i++)vine(f,-2.8+i*1.4,2,2.66,0,.9,.6,r);col.push(['c',-3.5,2.6,.12,2],['c',3.5,2.6,.12,2]);}
    return{col};},
  decor(g,f,lv,r,{H,spots,ground,y0,noise}){const col=[];let pond=false;
    for(const s of DECOR_SLOTS){const id=H.placedAt(s),p=spots[s];if(!id||!p||!DRAW[id])continue;g.push(p.x,(p.y??ground(p.x,p.z))-y0,p.z,p.yaw);DRAW[id](g,f,r,noise,s);g.pop();const R=RADIUS[id];if(R&&s!=='lago')col.push(['c',p.x,p.z,R,R>.3&&id!=='jardim_pedra'?2:.6]);if(id==='carpas'&&s==='lago')pond=true;}
    return{col,pond};},
});
const RADIUS={lanternas:.3,banco:.6,sinos_vento:.3,bonsai:.4,cerejeira:.35,carpas:.75,jardim_pedra:0,estandarte:.15,mascara_goro:.3,sino_rachado:.6};
// culturas em volumes simples: k = crescimento 0..1
function crop(g,f,id,k,ripe,r){const s=.35+.65*k;for(let q=0;q<3;q++)for(let i=0;i<(id==='abobora'?2:4);i++){const x=id==='abobora'?-.45+i*.9:-.63+i*.42,z=-.48+q*.48;if(id==='abobora'&&q===1&&k<.5)continue;g.push(x+r.range(-.05,.05),.22,z,r.range(0,6),0,0,s*r.range(.88,1.1));
  const blade=(n,h,o,wd,hex,lay=6)=>{for(let a=0;a<n;a++){g.color(hex,.12).mat(lay,0,0,.1);g.push(0,0,0,a/n*6.283);g.surf((u,t)=>[(.5-u)*wd*(t<.5?.5+t:1.6-t*1.5),Math.sin(t*1.9)*h,t*o],1,2);g.pop();}};
  if(id==='nabo'){blade(5,.42,.2,.13,0x6f9a50);if(k>.6)g.color(0xf4eede,.03).mat(5).push(0,.02,0).blob(.11,1,()=>0,{amp:0,sq:[1,.9,1]}).pop();}
  else if(id==='arroz'){blade(6,.7,.22,.06,ripe?0xd8b65a:0x8aa850);if(ripe)for(let a=0;a<3;a++){g.color(0xecd488).mat(6,0,0,.2);g.push(Math.sin(a*2.1)*.2,.6,Math.cos(a*2.1)*.2,a,.5).box(.05,.17,.05).pop();}}
  else if(id==='cha'){g.color(0x5f8458,.12).mat(8,0,0,.06);g.push(0,.2,0).blob(.21,1,()=>0,{amp:0,sq:[1,.85,1]}).pop();if(ripe)blade(4,.42,.12,.08,0xa8c878);}
  else if(id==='pimenta'){blade(5,.42,.2,.11,0x4f7a48);if(k>.6)for(let a=0;a<4;a++){g.color(ripe?0xd8402a:0x9aa848).mat(5,0,.2);g.push(Math.sin(a*1.6)*.15,.22+a*.04,Math.cos(a*1.6)*.15,0,2.9).lathe([[.035,0],[.03,.06],[0,.17]],4).pop();}}
  else{blade(6,.3,.4,.24,0x5f8a4c);if(k>.5)g.color(ripe?0xe0812c:0x9aa050,.05).mat(5,0,.1).push(.22,.08,.16).blob(ripe?.24:.14,1,()=>0,{amp:0,sq:[1.15,.78,1.15]}).pop();}
  g.pop();}}
const DRAW={
  lanternas(g){w(g,DARK);for(const s of[-1,1])g.tube([[s*1.1,-.2,0],[s*1.1,2.3,0]],.05,6);beam(g,0,2.25,0,2.6,.08,.08);const C=[[1.35,.55,.2],[1.5,.95,.55],[1.35,.4,.16]];for(let i=0;i<3;i++){const x=-.7+i*.7;g.color(0xffffff,0).mat(5,0,-1);g.col=C[i].map(v=>v*.62);g.push(x,1.75-(i%2)*.16,0).lathe([[.1,-.26],[.2,-.17],[.23,0],[.2,.17],[.1,.26]],8).pop();w(g,0x241a14);g.push(x,2-(i%2)*.16,0).cyl(.1,.1,.06,7).pop();}},
  banco(g){w(g,0x9a7448);beam(g,0,.46,0,1.7,.1,.46);for(const s of[-1,1])beam(g,s*.6,.2,0,.12,.44,.4);g.color(CLOTHR).mat(6);g.push(-.35,.52,0).box(.5,.06,.42).pop();},
  sinos_vento(g){w(g,DARK);for(const s of[-1,1])g.tube([[s*.55,-.2,0],[s*.5,2,0]],.045,5);beam(g,0,1.98,0,1.4,.09,.09);for(let i=0;i<4;i++){const x=-.36+i*.24;g.color(GOLD,.05).mat(5,0,.9,.1);g.push(x,1.62-(i%2)*.12,0).lathe([[.09,0],[.08,.04],[.06,.13],[0,.16]],7).pop();g.color(i%2?CLOTHR:WHITE).mat(6,0,0,.8);g.push(x,1.44-(i%2)*.12,0).box(.09,.3,.006,{cy:true}).pop();}},
  bonsai(g,f,r,n){w(g,DARK);beam(g,0,.5,0,.8,.08,.6);for(const s of[-1,1])beam(g,s*.32,.24,0,.08,.5,.5);g.color(0x3f6470).mat(5,0,.3);g.push(0,.54,0).box(.56,.17,.4,{bev:.03,taper:1.08}).pop();g.color(0x6e5a4c).mat(4);g.tube([[0,.7,0],[.12,.88,.02],[-.08,1.06,0],[.1,1.24,.02]],[.06,.05,.035,.02],5);for(const[x,y,s]of[[.26,1.02,.2],[-.26,1.16,.22],[.1,1.36,.24]]){f.m=g.m.clone();mass(f,f,r,{x,y,z:0},s,s*.5,5,1,0x5f7d5c,s*.6,.1,1,n);}},
  cerejeira(g,f,r,n){g.color(0x5a4640).mat(4);g.tube([[0,-.3,0],[.15,.8,.1],[-.1,1.7,0],[.2,2.6,.1]],[.22,.17,.13,.08],7,{us:1,vs:.3});const B=[[1.45,2.65,.4],[-1.45,2.4,.2],[.2,3.55,0],[-.6,2.95,-1.25],[.75,2.75,1.3],[-.7,3.3,.6],[.9,3.2,-.6]];/* camadas achatadas e desencontradas, não bolas */for(const[x,y,z]of B){g.color(0x5a4640).mat(4);g.tube([[-.05,1.7,0],[x*.6,y-.35,z*.6],[x,y,z]],[.1,.06,.03],4);f.m=g.m.clone();mass(f,f,r,{x,y,z},.92,.34,9,2,0xd99c98,.6,.7,1,n);}},
  carpas(g,f,r,n,slot){if(slot==='lago')return;g.color(STONE,.1).mat(5,.3).push(0,-.1,0).lathe([[.72,0],[.76,.42],[.64,.44],[.6,.34],[0,.32]],10).pop();g.color(0x2f6a70).mat(5,0,.9).push(0,.36,0).cyl(.62,.62,.02,10).pop();for(let i=0;i<3;i++){const a=i*2.1;g.color(i%2?0xf2ead8:0xe0602c).mat(5,0,.3);g.push(Math.sin(a)*.3,.4,Math.cos(a)*.3,a+1.5).blob(.12,1,()=>0,{amp:0,sq:[.45,.2,1.3]}).pop();}},
  jardim_pedra(g,f,r,n){g.color(0xd8d0ba,.02).mat(5);g.push(0,-.12,0).cyl(1.5,1.46,.17,16).pop();for(let q=1;q<4;q++){g.color(0xb8b09a,.02).mat(5);const P=[];for(let i=0;i<=16;i++){const a=i/16*6.283;P.push([Math.cos(a)*q*.36+.2,.055,Math.sin(a)*q*.36]);}g.tube(P,.022,3,{cap:false});}for(const[x,z,s]of[[.2,0,.34],[-.7,.5,.22],[-.5,-.6,.17]])g.color(0x7c8280,.1).mat(3,.5).push(x,.08,z,x*9).blob(s,2,n,{amp:.4,sq:[1,1.2,.9],off:x}).pop();},
  estandarte(g){w(g,DARK);g.tube([[0,-.3,0],[0,4.6,0]],[.06,.035],6);beam(g,.5,4.4,0,1.15,.05,.05);g.push(.55,4.36,0);cloth(g,1,3.1,CLOTHR,{sway:.9});crest(g,-.8,.32,WHITE);g.pop();g.color(GOLD).mat(5,0,.9).push(0,4.58,0).lathe([[.02,0],[.08,.08],[0,.26]],6).pop();},
  mascara_goro(g){w(g,DARK);g.tube([[0,-.2,0],[0,1.5,0]],.07,6);beam(g,0,.06,0,.6,.12,.6);g.push(0,1.55,.08);g.color(0x8e2018,.04).mat(5,0,.4);g.push(0,0,0).blob(.36,2,()=>0,{amp:0,sq:[1,1.15,.6]}).pop();g.color(0x2a1a14).mat(5);for(const s of[-1,1]){beam(g,s*.14,.1,.2,.16,.08,.06,0,0,s*.35);g.color(0xe8c070).mat(5,0,.8);g.push(s*.14,.04,.21).box(.09,.05,.04,{cy:true}).pop();g.push(s*.2,.36,.02,0,0,-s*.4).lathe([[.06,0],[.04,.16],[0,.34]],5).pop();g.color(0xf0e6cc).mat(5);g.push(s*.11,-.2,.22,0,s>0?0:0).lathe([[.03,0],[0,.13]],4).pop();g.color(0x2a1a14).mat(5);}beam(g,0,-.2,.18,.34,.09,.08);g.pop();},
  sino_rachado(g){w(g,DARK);for(const s of[-1,1]){g.tube([[s*.85,-.2,.35],[s*.7,1.9,0]],.07,6);g.tube([[s*.85,-.2,-.35],[s*.7,1.9,0]],.07,6);}beam(g,0,1.9,0,1.9,.14,.16);g.color(0x5f7a5c,.04).mat(5,.12,.85);g.push(.04,.62,0,0,0,.05).lathe([[.42,0],[.47,.03],[.45,.12],[.4,.55],[.34,.9],[.18,1.06],[0,1.1]],12).pop();g.color(0x101814).mat(5);let y=.64,x=.02;for(let i=0;i<5;i++){const X=x+(i%2?.07:-.08);g.push((x+X)/2+.04,y+.09,.455-i*.022,0,-.08,Math.atan2(X-x,.18)*-1).box(.035,.21,.03,{cy:true}).pop();x=X;y+=.17;}},
};

// ---- vida miúda: gato que passeia e dorme, carpas no lago
export function createCritters(G,L,group,H,spots){
  const mat=solidMaterial(false,G.quality),mk=fn=>{const g=new Geo(()=>.5);fn(g);const m=new THREE.Mesh(g.build(),mat);m.castShadow=false;m.receiveShadow=true;m.visible=false;group.add(m);return m;},C=0xe8dcc8,D=0x3a322e,O=0xd08a48;
  const face=(g,x,y,z)=>{g.color(C,0).mat(5);g.push(x,y,z).blob(.085,1,()=>0,{amp:0,sq:[1,.88,.9]}).pop();g.color(O,0).mat(5);for(const s of[-1,1])g.push(x+s*.05,y+.055,z,0,0,-s*.15).lathe([[.035,0],[0,.075]],4).pop();g.color(D,0).mat(5);for(const s of[-1,1])g.push(x+s*.033,y+.01,z+.074).box(.014,.022,.01).pop();};
  const sleep=mk(g=>{g.color(C,0).mat(5);g.push(0,.08,0).blob(.2,2,()=>0,{amp:0,sq:[1.15,.5,.95]}).pop();g.color(O,0).mat(5);g.push(-.05,.11,-.05).blob(.15,1,()=>0,{amp:0,sq:[1,.55,.9]}).pop();face(g,.1,.11,.12);g.color(O,0).mat(5);const P=[];for(let i=0;i<=6;i++){const a=2.6+i*.5;P.push([Math.cos(a)*.21,.06,Math.sin(a)*.19]);}g.tube(P,.03,5);});
  const body=mk(g=>{g.color(C,0).mat(5);g.push(0,.21,0).blob(.12,2,()=>0,{amp:0,sq:[.78,.82,1.65]}).pop();g.color(O,0).mat(5);g.push(0,.25,-.05).blob(.1,1,()=>0,{amp:0,sq:[.8,.7,1.3]}).pop();face(g,0,.33,.2);g.color(O,0).mat(5,0,0,.12);g.tube([[0,.25,-.17],[0,.36,-.26],[.02,.5,-.27],[.05,.56,-.22]],[.028,.026,.022,.012],5);});
  const legs=[0,1].map(k=>mk(g=>{g.color(C,0).mat(5);for(const[x,z]of k?[[.055,.13],[-.055,-.13]]:[[-.055,.13],[.055,-.13]])g.push(x,-.17,z).cyl(.022,.026,.18,5).pop();}));
  const fish=[0,1,2,3].map(i=>mk(g=>{g.color([0xe0602c,0xf2ead8,0xe88a3a,0xf0d8c0][i],0).mat(5,0,.4);g.push(0,0,0).blob(.1,1,()=>0,{amp:0,sq:[.55,.4,2]}).pop();g.quad([-.01,0,-.16],[.01,0,-.16],[.09,0,-.32],[-.09,0,-.32]);g.quad([.09,0,-.32],[.01,0,-.16],[-.01,0,-.16],[-.09,0,-.32]);}));
  const r=makeRng(41);let on=false,st='sleep',t=6,a={x:0,z:0},p={x:0,z:0,yaw:0},time=0;
  const slot=()=>DECOR_SLOTS.find(s=>H.placedAt(s)==='gato');
  const pick=()=>{const h=spots[slot()];if(r.chance(.45))return h;const q=spots.gato;return q[(r.next()*q.length)|0];};
  return{get cat(){return on?{...p,state:st}:null;},sync(first){const s=slot();if(!!s!==on||first){on=!!s;if(on){const h=spots[s];p={x:h.x,z:h.z,yaw:h.yaw};st='sleep';t=8;}}const w=L.water,k=H.placedAt('lago')==='carpas'&&w;for(const f of fish)f.visible=!!k;},
    update(dt,world){time+=dt;if(fish[0].visible){const w=L.water;fish.forEach((f,i)=>{const k=time*(.22+.05*i)+i*1.7,R=w.r*(.32+.1*(i%3)),x=w.x+Math.cos(k)*R,z=w.z+Math.sin(k*1.13)*R*.8,dx=-Math.sin(k)*R,dz=Math.cos(k*1.13)*R*.9;f.position.set(x,L.waterY-.02,z);f.rotation.y=Math.atan2(dx,dz)+Math.sin(time*5+i)*.12;});}
      sleep.visible=on&&st==='sleep';body.visible=legs[0].visible=legs[1].visible=on&&st!=='sleep';if(!on)return;t-=dt;
      if(st==='walk'){const d=Math.hypot(a.x-p.x,a.z-p.z);if(d<.12||t<0){st=r.chance(.55)?'sleep':'sit';t=st==='sleep'?r.range(18,40):r.range(4,9);}else{const s=world.steer(p.x,p.z,a.x,a.z,.2),q=world.resolveCircle(p.x+s.x*dt*.85,p.z+s.z*dt*.85,.18);p.x=q.x;p.z=q.z;let k=(Math.atan2(s.x,s.z)-p.yaw)%6.2832;if(k>Math.PI)k-=6.2832;if(k<-Math.PI)k+=6.2832;p.yaw+=k*Math.min(1,dt*5);}}
      else if(t<0){a=pick();st='walk';t=30;}
      const y=L.heightAt(p.x,p.z);if(st==='sleep'){sleep.position.set(p.x,y,p.z);sleep.rotation.y=p.yaw;sleep.scale.y=1+.04*Math.sin(time*1.8);}else{const m=st==='walk'?1:0;body.position.set(p.x,y+Math.abs(Math.sin(time*7))*.012*m,p.z);body.rotation.set(m?0:-.32,p.yaw,0,'YXZ');legs.forEach((l,i)=>{l.position.set(p.x,y+.17,p.z);l.rotation.set(Math.sin(time*7+i*Math.PI)*.42*m,p.yaw,0,'YXZ');});}},
    dispose(){for(const m of[sleep,body,...legs,...fish])m.geometry.dispose();}};
}
