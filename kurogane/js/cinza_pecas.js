// Peças do Castelo em Cinzas, feitas por código. g = sólido com contorno; d = detalhe sem contorno.
import {K} from './props.js';
import {lit} from './agua_pecas.js';
import {makeRng} from './util.js';
import {makeNoise} from './world_layout.js';
const {w,beam,shimenawa}=K,ruido=makeNoise(makeRng(9173));
const PEDRA=[0x77706c,0x6a6462,0x857d76,0x5c5758],CARVAO=[0x2a2322,0x1d1a1b,0x352b27],REBOCO=0xbdb3a4,TELHA=0x34363f,CINZA=0x8d857e,FERRO=0x33303a,VERM=0x7c2a22;
const carvao=(g,r)=>g.color(r.pick(CARVAO),.1).mat(4,0,0);
const veio=(d,r,x,y,z,len)=>{lit(d,.55);d.tube([[x,y,z],[x+r.range(-.03,.03),y+len,z+.004]],[.014,.003],3,{cap:false});};

// muralha de pedra inclinada (ishigaki): fiadas de blocos que recuam; em cima, muro caiado queimado
export function muralha(g,d,r,{len=2.5,h=2.6,muro=true}={}){
  const fiadas=Math.max(2,Math.round(h/.52)),a=h/fiadas,recuo=t=>.75*Math.pow(t,1.6);// frente em +z
  for(let i=0;i<fiadas;i++){const t=i/fiadas,z=-recuo(t);let x=-len/2-.05;while(x<len/2){const l=Math.min(r.range(.55,1.15),len/2+.05-x);g.color(r.pick(PEDRA),.1).mat(5,.12);g.push(x+l/2,i*a-.02,z-.34+r.range(-.04,.05),r.range(-.03,.03),-.12,r.range(-.02,.02)).box(l-.035,a-.015,.6,{bev:.05,jit:.025}).pop();x+=l;}}
  g.color(0x4e494a,.05).mat(5);g.push(0,h-.04,-.95).box(len+.1,.12,1).pop();
  if(!muro)return;
  const alto=r.chance(.24)?r.range(.25,.6):1;g.color(REBOCO,.08).mat(5,.25);g.push(0,h,-.98).box(len+.06,1.05*alto,.24).pop();
  if(alto<1){for(let i=0;i<4;i++){carvao(d,r);d.push(r.range(-len/2,len/2),h+1.05*alto-.05,-.98,0,0,r.range(-.5,.5)).box(.09,r.range(.2,.7),.09).pop();}return;}
  carvao(g,r);beam(g,0,h+1.08,-.98,len+.1,.1,.3);g.color(TELHA,.08).mat(8,.1,.25);for(const s of[-1,1])g.push(0,h+1.2,-.98+s*.17,0,s*.6).box(len+.12,.07,.42,{cy:true}).pop();g.color(TELHA,.05).mat(5,0,.3);g.push(0,h+1.36,-.98).box(len+.12,.1,.14,{cy:true}).pop();
  if(r.chance(.5)){g.color(0x0e0b0c).mat(5);g.push(r.range(-.6,.6),h+.42,-.85).box(.2,.34,.04).pop();}}
export function ameia(g,d,r,{len=2.4}={}){g.color(r.pick(PEDRA),.1).mat(5,.15);g.push(0,-.3,0).box(len+.06,.68,.42,{bev:.05,jit:.02}).pop();g.color(TELHA,.08).mat(8,.1,.2);g.push(0,.4,0).box(len+.14,.09,.54).pop();
  for(let i=0;i<3;i++){g.color(r.pick(PEDRA),.1).mat(5,.1);g.push((i-1)*len/3,-1.5-r.range(0,.2),.12).box(len/3-.05,1.2,.5,{bev:.05,jit:.03}).pop();}}

// torre principal partida ao meio: base de pedra, três andares, o alto rachado e tombado
export function tenshu(g,d,r){
  for(let i=0;i<7;i++){const e=1-i*.028;let x=-9*e;while(x<9*e){const l=Math.min(r.range(1.3,2.4),9*e-x);g.color(r.pick(PEDRA),.1).mat(5,.1);g.push(x+l/2,i*.72-.2,6*e-.6).box(l-.06,.7,1.3,{bev:.08}).pop();x+=l;}}
  g.color(0x55504f,.05).mat(5);g.push(0,-.3,-.4).box(15.4,5.2,10).pop();
  const andar=(W,D,y,H,corte)=>{for(const lado of[-1,1]){const meia=W/2*(corte?.82:1),cx=lado*(W/4+(corte?.55:0));g.push(cx,y,0,0,0,corte?-lado*.07:0);
      g.color(REBOCO,.06).mat(5,.3);g.push(0,0,0).box(meia-(corte?.1:0),H*(corte?r.range(.55,.95):1),D).pop();
      for(let i=0;i<4;i++){carvao(g,r);beam(g,-meia/2+i*meia/3,H/2,D/2+.02,.2,H,.12);}carvao(g,r);beam(g,0,H-.1,D/2+.03,meia,.22,.16);beam(g,0,.15,D/2+.03,meia,.22,.16);
      for(let i=0;i<3;i++){g.color(0x120d0e).mat(5);g.push(-meia/3+i*meia/3,H*.34,D/2+.01).box(.55,.8,.05).pop();if(r.chance(.3)){lit(d,.45);d.push(-meia/3+i*meia/3,H*.36,D/2+.05).box(.3,.34,.02).pop();}}
      g.pop();}};
  const beiral=(W,D,y,falha)=>{for(const s of[0,Math.PI]){g.push(0,y,0,s);const n=Math.round(W/2.2);for(let i=0;i<n;i++){if(falha&&r.chance(falha))continue;const x=-W/2+(i+.5)*W/n,borda=Math.pow(Math.abs(x)/(W/2),3)*.5;g.color(TELHA,.12).mat(8,.1,.3);g.push(x,borda,D/2+.75,0,.46).box(W/n+.04,.16,1.9,{cy:true}).pop();carvao(g,r);g.push(x,borda-.55,D/2+1.55).box(W/n,.14,.14,{cy:true}).pop();}g.pop();}
    for(const s of[-1,1]){g.color(TELHA,.1).mat(8,.1,.3);g.push(s*(W/2+.55),y+.1,0,0,0,-s*.42).box(1.5,.16,D+1.7,{cy:true}).pop();}};
  andar(14,8,4.6,3.2,false);beiral(14,8,7.8,.12);andar(10,6,8.2,2.7,false);beiral(10,6,10.9,.3);andar(7,4.6,11.3,2.5,true);
  // o alto: metade do telhado tombou, a outra segue de pé
  g.push(-2.3,14,0,0,0,.2);g.color(TELHA,.1).mat(8,.1,.3);for(const s of[-1,1])g.push(0,.5,s*1.4,0,s*.6).box(4.4,.18,3.3,{cy:true}).pop();g.color(0x8a6a30,.05).mat(5,0,.7).push(-1.9,1.5,0,0,0,.5).box(.18,.9,.24).pop();g.pop();
  g.push(4.6,8.9,3.6,-.4,.5,-.75);g.color(TELHA,.1).mat(8,.1,.3);g.box(4,.2,3,{cy:true});g.pop();
  for(let i=0;i<16;i++){carvao(g,r);g.push(r.range(-3.4,3.4),r.range(11.5,13.6),r.range(-2,2),r.range(0,6),r.range(-.7,.7),r.range(-.9,.9)).box(.2,r.range(1,2.8),.2).pop();}
  for(let i=0;i<10;i++)veio(d,r,r.range(-6,6),r.range(4.8,9.5),(i%2?4.02:3.05),r.range(.3,.9));}

export function viga(g,d,r,{len=3}={}){const t=r.range(.16,.26);carvao(g,r);g.push(0,t*.7,0,0,r.range(-.05,.05),r.range(-.09,.09)).box(len,t,t,{cy:true,jit:.02}).pop();for(let i=0;i<4;i++){carvao(d,r);d.push(r.range(-len/2,len/2),t*1.2,0,0,r.range(-.6,.6),r.range(-.8,.8)).box(.05,r.range(.15,.4),.05).pop();}
  lit(d,.6);for(let i=0;i<3;i++)d.push(r.range(-len/2,len/2)*.8,t*1.22,0).box(r.range(.08,.3),.012,.04).pop();}
export function coluna(g,d,r,{h=3}={}){carvao(g,r);g.push(0,-.1,0,0,r.range(-.05,.05),r.range(-.05,.05)).box(.34,h,.34,{jit:.02}).pop();for(let i=0;i<3;i++){carvao(d,r);d.push(r.range(-.1,.1),h-.2,r.range(-.1,.1),0,r.range(-.3,.3),r.range(-.3,.3)).box(.08,r.range(.25,.6),.08).pop();}g.color(PEDRA[0],.1).mat(5).push(0,-.05,0).cyl(.34,.28,.22,8).pop();veio(d,r,.175,.3,.02,r.range(.4,1.1));}
export function entulho(g,d,r,{s=1}={}){for(let i=0;i<5;i++){g.color(r.pick(PEDRA),.12).mat(5,.1);g.push(r.range(-.7,.7)*s,.08*s,r.range(-.5,.5)*s,r.range(0,6),r.range(-.3,.3),r.range(-.3,.3)).box(r.range(.2,.5)*s,r.range(.15,.34)*s,r.range(.2,.45)*s,{bev:.03,jit:.04}).pop();}
  for(let i=0;i<7;i++){d.color(TELHA,.2).mat(8,.1,.2);d.push(r.range(-1,1)*s,.03,r.range(-.8,.8)*s,r.range(0,6),r.range(-.4,.4)).box(.26,.035,.3).pop();}
  d.color(CINZA,.05).mat(5);d.push(0,.02,0).blob(.8*s,1,ruido,{amp:.3,sq:[1.2,.14,1],k:()=>1}).pop();}
export function arvoreMorta(g,r,{h=4}={}){carvao(g,r);g.tube([[0,-.2,0],[.1,h*.45,.05],[-.1,h*.75,0],[.05,h,.05]],[.28,.18,.11,.03],7);for(let i=0;i<6;i++){const y=h*(.4+i*.09),a=i*2.3,c=h*.3*(1-i*.08);g.tube([[0,y,0],[Math.sin(a)*c*.6,y+c*.35,Math.cos(a)*c*.6],[Math.sin(a)*c,y+c*.9,Math.cos(a)*c]],[.08,.045,.008],5);}}

export function braseiro(g,d,r){g.color(PEDRA[1],.1).mat(5,.1);g.cyl(.46,.36,.3,8);g.color(FERRO,.05).mat(5,0,.6);for(let i=0;i<3;i++){const a=i*2.09;g.tube([[Math.sin(a)*.34,.3,Math.cos(a)*.34],[Math.sin(a)*.16,.8,Math.cos(a)*.16],[Math.sin(a)*.36,1.05,Math.cos(a)*.36]],.04,5);}g.push(0,.98,0).lathe([[.16,0],[.42,.14],[.5,.34],[.46,.36],[.38,.18],[.1,.1]],10).pop();
  for(let i=0;i<7;i++){carvao(d,r);d.push(r.range(-.22,.22),1.18,r.range(-.22,.22),r.range(0,6),r.range(-.5,.5)).box(.16,.1,.12).pop();}}
export function lanterna(g,d,r){const st=()=>g.color(PEDRA[2],.08).mat(5,.15);st();g.push(0,-.1,0).box(.62,.22,.62).pop();g.push(0,.1,0).cyl(.14,.11,.78,6).pop();g.push(0,.86,0).box(.5,.1,.5).pop();lit(g,.5);g.push(0,.96,0).box(.24,.26,.24).pop();st();for(const x of[-.15,.15])for(const z of[-.15,.15])g.push(x,.96,z).box(.07,.28,.07).pop();g.push(0,1.22,0,Math.PI/4).cyl(.5,.12,.26,4).pop();g.push(0,1.52,0).blob(.1,1,ruido,{amp:.1}).pop();}

// o portão daquela noite: duas folhas enormes, uma ainda aberta, a tranca no chão
export function portao(g,d,r){
  for(const x of[-3.6,3.6]){carvao(g,r);g.push(x,-.3,0).box(.8,5.8,.9,{bev:.06}).pop();g.color(PEDRA[0],.1).mat(5).push(x,-.2,0).box(1.2,.6,1.3,{bev:.08}).pop();}
  carvao(g,r);beam(g,0,5.3,0,8.8,.55,.8);beam(g,0,4.5,0,7.6,.28,.5);g.color(TELHA,.1).mat(8,.1,.3);for(const s of[-1,1])for(let i=0;i<9;i++){if(r.chance(.14))continue;g.push(-4.6+i*1.15,6.05,s*.62,0,s*.55).box(1.17,.13,1.5,{cy:true}).pop();}
  carvao(g,r);beam(g,0,6.45,0,10.6,.2,.3);
  const folha=(lado,ab)=>{g.push(lado*3.2,0,0,lado*ab);for(let i=0;i<7;i++){w(g,[0x4a3224,0x3b281e,0x55392a][i%3],0);g.push(-lado*(.22+i*.44),0,0).box(.42,4.3-(i>4?r.range(.1,.7):0),.22).pop();}g.color(FERRO,.05).mat(5,0,.7);for(const y of[.5,2.1,3.6]){g.push(-lado*1.55,y,0).box(3.1,.16,.27).pop();for(let i=0;i<6;i++)g.push(-lado*(.35+i*.52),y+.08,.16).blob(.065,1,ruido,{amp:.05}).pop();}g.pop();};
  folha(-1,0);folha(1,-1.15);
  w(g,0x3b281e);g.push(.9,.14,1.7,.35,0,.04).box(4.4,.24,.26,{cy:true}).pop();
  g.push(-.0,4.1,.55);shimenawa(d,-2.6,2.6,0,0,r);g.pop();veio(d,r,3.6,.6,.47,1.2);veio(d,r,-3.6,1.4,.47,.8);}

// o broto: a única coisa verde do castelo, num canteiro de pedras
export function broto(g,d,r){for(let i=0;i<11;i++){const a=i/11*6.283;g.color(r.pick(PEDRA),.1).mat(5,.2);g.push(Math.sin(a)*.85,0,Math.cos(a)*.85,a).box(.42,.24,.26,{bev:.06,jit:.03}).pop();}
  g.color(0x3a2a20,.05).mat(5);g.push(0,.02,0).cyl(.78,.7,.12,12).pop();
  g.color(0x6fae3c,.05).mat(6,0,0,.12);g.tube([[0,.1,0],[.02,.4,.01],[-.02,.74,0]],[.055,.04,.015],6);
  for(const[y,a,s]of[[.3,0,.56],[.4,3.2,.52],[.55,1.6,.44],[.64,4.6,.38]]){g.color(s>.25?0x7cc444:0xa6dc5a,.05).mat(6,0,.2,.2);g.push(0,y,0,a);g.surf((u,v)=>{const l=(u-.5)*2,q=Math.sin(Math.PI*Math.min(1,v*.92+.06));return[l*q*s*.42,v*s*.55-Math.abs(l)*.02,v*s];},4,4);g.pop();}
  for(let i=0;i<12;i++){d.color(0x7ea64a,.15).mat(6,0,0,.25);const a=r.range(0,6.28),q=r.range(.25,.68);d.tube([[Math.sin(a)*q,.1,Math.cos(a)*q],[Math.sin(a)*q+r.range(-.05,.05),.24,Math.cos(a)*q]],[.014,.002],3,{cap:false});}}
export function mastro(g,h=3.1){carvao(g,{pick:a=>a[0]});g.push(0,-.3,0).cyl(.09,.06,h+.5,6).pop();beam(g,.32,h,0,.75,.08,.08);g.color(PEDRA[0],.1).mat(5).push(0,0,0).cyl(.3,.22,.24,7).pop();g.color(VERM,.05).mat(5,0,.5).push(0,h+.22,0).blob(.09,1,ruido,{amp:.1}).pop();}
export function degrau(g,r,larg){g.color(r.pick(PEDRA),.1).mat(5,.15);g.push(r.range(-.04,.04),-.38,0).box(larg+r.range(-.2,.1),.39,.5,{bev:.04}).pop();g.color(CINZA,.05).mat(5);for(const s of[-1,1])g.push(s*(larg/2-.4),.012,0).box(r.range(.4,.9),.025,.38).pop();}

// armadura vazia ajoelhada: joelhos, saia de lâminas, peitoral, ombreiras; o elmo pende, a espada fincada
export function armadura(g,d,r){const LAMA=[0x6c6478,0x7a5458,0x58687a],c=r.pick(LAMA),m=()=>g.color(c,.1).mat(5,0,.45),cordao=()=>d.color(0x8e2e28,.1).mat(6);
  g.color(0x39302e).mat(5);for(const s of[-1,1]){g.push(s*.2,.06,-.12,s*.1).box(.2,.12,.62,{bev:.04}).pop();g.push(s*.23,.09,.3,s*.25).box(.24,.18,.34,{bev:.06}).pop();}
  for(let i=0;i<3;i++){m();g.push(0,.2+i*.11,-.05,0,.08).box(.66-i*.05,.075,.5-i*.04,{bev:.02}).pop();g.color(0xb08a3c,.05).mat(5,0,.6);g.push(0,.165+i*.11,-.05,0,.08).box(.68-i*.05,.022,.52-i*.04).pop();cordao();d.push(0,.255+i*.11,.21-i*.022).box(.5,.018,.01).pop();}
  g.push(0,.5,-.04,0,.3);m();g.box(.5,.46,.34,{bev:.11});g.color(0x171314).mat(5);g.push(0,.45,0).box(.2,.08,.16).pop();for(let i=0;i<3;i++){cordao();d.push(0,.08+i*.11,.18).box(.4,.02,.012).pop();}g.pop();
  for(const s of[-1,1]){for(let i=0;i<3;i++){m();g.push(s*(.36+i*.035),.92-i*.11,.08,0,.3,s*(.35+i*.08)).box(.2,.1,.34,{bev:.03}).pop();}g.color(0x1c1718).mat(5);g.tube([[s*.36,.78,.1],[s*.34,.45,.24],[s*.15,.33,.45]],[.075,.065,.055],6);}
  g.push(r.range(-.06,.06),1.02,.24,r.range(-.3,.3),.5);m();g.lathe([[.21,0],[.2,.1],[.13,.19],[0,.22]],10);g.color(c,.1).mat(5,0,.45);g.push(0,-.01,-.04).lathe([[.3,-.08],[.21,.02]],10).pop();g.color(0x9a7a34,.05).mat(5,0,.7);for(const s of[-1,1])g.tube([[s*.05,.12,.18],[s*.2,.34,.2]],[.028,.006],5);g.pop();
  g.color(0xb9c0c8,.05).mat(5,0,.85);g.push(0,0,.5,0,-.06,.04).box(.07,.86,.018).pop();g.color(0x2a1d18).mat(5);g.push(0,.86,.45).box(.19,.04,.07).pop();g.push(0,.9,.45).cyl(.028,.028,.28,6).pop();}
export function telhas(g,d,r){for(let p=0;p<3;p++){const x=r.range(-.5,.5),z=r.range(-.4,.4),n=2+(r.next()*5|0);for(let i=0;i<n;i++){g.color(TELHA,.18).mat(8,.1,.2);g.push(x+r.range(-.03,.03),.02+i*.055,z,r.range(-.2,.2)+p).box(.34,.05,.42,{cy:true,bev:.02}).pop();}}
  for(let i=0;i<9;i++){d.color(TELHA,.2).mat(8,.1,.2);d.push(r.range(-1.1,1.1),.04,r.range(-.9,.9),r.range(0,6),r.range(-.5,.5),r.range(-.3,.3)).box(r.range(.18,.34),.04,r.range(.2,.34),{cy:true}).pop();}}
const TABUA=[0x7a5a40,0x644732,0x8a6a4a];
export function carroca(g,d,r){const roda=()=>{w(g,r.pick(TABUA),.1);for(let k=0;k<12;k++){const a=k/12*6.283;g.push(Math.sin(a)*.52,Math.cos(a)*.52,0,0,0,-a).box(.29,.09,.1).pop();}for(let k=0;k<4;k++)g.push(0,0,0,0,0,k*.785).box(1.02,.06,.06).pop();g.push(0,0,0,0,Math.PI/2).cyl(.11,.11,.16,7).pop();};
  g.push(.05,.56,.62,0,.04);roda();g.pop();g.push(-.5,.08,-.95,.5,1.45);roda();g.pop();
  g.push(0,.5,0,0,.3,.05);w(g,r.pick(TABUA),.1);for(let i=0;i<5;i++)if(i!==2)g.push(-.1,0,-.44+i*.22).box(1.7-r.range(0,.5),.07,.2).pop();for(const s of[-.54,.54]){w(g,r.pick(TABUA),.1);beam(g,.35,.02,s,2.6,.11,.11);}for(let i=0;i<4;i++){carvao(d,r);d.push(-.8+i*.5,.18,-.54).box(.07,r.range(.2,.5),.07).pop();}g.pop();
  lit(d,.6);for(let i=0;i<5;i++)d.push(r.range(-.7,.7),r.range(.02,.06),r.range(-.5,.5),r.range(0,6)).box(.16,.02,.03).pop();}
export function estandarteCaido(g,d,r){carvao(g,r);g.push(0,.09,0,0,0,.02).box(2.9,.08,.08,{cy:true}).pop();d.color(r.pick([0x8c261f,0x641c28,0x7e6c4c]),.1).mat(6);d.push(-.2,.02,.08);d.surf((u,t)=>[(u-.5)*1.9-t*.1,.03+Math.sin(u*9)*.02+Math.sin(t*7+u*4)*.015,t*(.55+.12*Math.sin(u*23))],9,4,{us:1,vs:1});d.pop();}
// parede de escombros que um golpe pesado derruba
export function escombro(g,d,r,{larg=3}={}){for(let i=0;i<6;i++)for(let k=0;k<3;k++){g.color(r.pick(PEDRA),.14).mat(5,.1);g.push(r.range(-.15,.15),.2+k*.46,(i/5-.5)*larg,r.range(-.5,.5),r.range(-.25,.25),r.range(-.25,.25)).box(r.range(.45,.7),r.range(.36,.5),larg/5.4,{bev:.06,jit:.05}).pop();}
  for(let i=0;i<4;i++){carvao(g,r);g.push(.32,.9,r.range(-.35,.35)*larg,0,r.range(-.9,.9),r.range(-.3,.3)).box(.14,r.range(1.5,2.3),.14).pop();g.push(-.32,.9,r.range(-.35,.35)*larg,0,r.range(-.9,.9),r.range(-.3,.3)).box(.14,r.range(1.5,2.3),.14).pop();}
  lit(d,.7);for(let i=0;i<5;i++)for(const s of[-1,1])d.push(s*.37,r.range(.2,1.2),r.range(-.45,.45)*larg,0,r.range(-.8,.8)).box(.02,r.range(.15,.4),.02).pop();}
