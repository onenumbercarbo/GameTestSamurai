// Peças da Montanha Nevada, feitas por código. g = sólido com contorno; d = detalhe sem contorno.
import {K} from './props.js';
import {makeRng} from './util.js';
import {makeNoise} from './world_layout.js';
import {lit} from './agua_pecas.js';
const {w,beam,shimenawa,STONE,STRAW,PLASTER,VERM}=K;
const NEVE=0xe9f0fb,SOMBRA=0xbccbe6,MAD=0x4a3526,ROCHA=0x565c6c,AGULHA=[0x24453f,0x2c5049,0x1f3b3c],GELO=[0x6fb2e4,0x4f97d4,0xa6d8f6],TAU=Math.PI*2;
const ruido=makeNoise(makeRng(4127));
export const neve=(g,k=NEVE)=>g.color(k,.03).mat(5,0,0);

// pinheiro em saias: cada andar é uma saia escura com a capa de neve por cima
export function pinheiro(g,r,{h=4.5,longe=false}={}){
  const n=longe?3:5,seg=longe?6:9,R=h*.24;g.color(MAD,.12).mat(4).push(0,0,0).cyl(h*.035,h*.012,h*.75,5,{cap:false}).pop();
  for(let i=0;i<n;i++){const k=i/n,y=h*(.2+.66*k),rr=R*(1-k*.72),alt=h*.26*(1-k*.3),gira=r.range(0,6),dente=(u,v)=>v>.99?1+.16*Math.sin(u*TAU*(seg>6?4.5:3)+gira):1;
    g.color(r.pick(AGULHA),.08).mat(6,.2);g.surf((u,v)=>{const a=u*TAU+gira,q=rr*v*dente(u,v);return[Math.sin(a)*q,y+alt*(1-v)-.05*v*v,Math.cos(a)*q];},seg,longe?1:2);
    neve(g,i%2?NEVE:SOMBRA);g.surf((u,v)=>{const a=u*TAU+gira,t=v*(.66+.12*Math.sin(u*TAU*3+gira)),q=rr*t*1.04;return[Math.sin(a)*q,y+alt*(1-t)+.05,Math.cos(a)*q];},seg,1);}
  neve(g);g.push(0,h*.95,0).cyl(h*.03,.005,h*.1,5,{cap:false}).pop();}

export function rocha(g,r,{s=1,alto=1}={}){
  g.color(ROCHA,.1).mat(5,.1);g.push(0,s*.35*alto,0,r.range(0,6)).blob(s,1,ruido,{amp:.3,fr:1.2,sq:[1,.75*alto,1],off:r.range(0,9)}).pop();
  neve(g);g.push(0,s*(.35+.62)*alto,0,r.range(0,6)).blob(s*.72,1,ruido,{amp:.18,fr:1.4,sq:[1.05,.34,1.05],off:r.range(0,9),k:()=>1}).pop();}

export function toro(g,d,r,{y=0,aceso=1}={}){
  const st=()=>g.color(STONE,.08).mat(5,.15);st();g.push(0,y-.1,0).box(.62,.22,.62).pop();g.push(0,y+.1,0).cyl(.14,.11,.78,6).pop();g.push(0,y+.86,0).box(.5,.1,.5).pop();
  if(aceso){lit(g,.8);g.push(0,y+.96,0).box(.26,.28,.26).pop();}else{g.color(0x1c222c).mat(5);g.push(0,y+.96,0).box(.26,.28,.26).pop();}
  st();for(const x of[-.15,.15])for(const z of[-.15,.15])g.push(x,y+.96,z).box(.07,.3,.07).pop();
  g.push(0,y+1.25,0,Math.PI/4).cyl(.52,.14,.24,4).pop();neve(g);g.push(0,y+1.37,0,Math.PI/4).cyl(.4,.07,.22,4).pop();g.push(0,y+1.55,0).blob(.11,1,ruido,{amp:.1,k:()=>1}).pop();}

// telhado de duas águas com a neve gorda por cima e pingentes no beiral
export function telhado(g,d,r,W,run,rise,y){
  for(const s of[0,Math.PI]){g.push(0,y,0,s);const Y=t=>rise*Math.pow(1-t,1.15)+.08*t*t;
    g.color(0x3a2a20,.1).mat(4);g.surf((u,t)=>[(.5-u)*W,Y(t),run*t],3,3);g.surf((u,t)=>[(u-.5)*W,Y(t)-.1,run*t],3,2,{k:()=>.55});
    neve(g);g.surf((u,t)=>[(.5-u)*(W+.1),Y(t)+.15+Math.sin(u*11)*.035*t-.06*Math.pow(t,6),run*t*.97],8,4);
    neve(g,SOMBRA);g.surf((u,t)=>[(.5-u)*(W+.1),Y(1)+.09+Math.sin(u*11)*.035-t*(.13+.05*Math.sin(u*31)),run*.97+.012*(1-t)],14,1);
    d.push(0,y,0,s);for(let i=0;i<W*3;i++){const x=-W/2+r.range(0,W),h=r.range(.1,.34);d.color(r.pick(GELO),.05).mat(5,0,.8);d.tube([[x,Y(1)-.04,run*.96],[x,Y(1)-.04-h,run*.96]],[.026,.003],4,{cap:false});}d.pop();g.pop();}
  neve(g);g.tube([[-W/2-.05,y+rise+.2,0],[0,y+rise+.16,0],[W/2+.05,y+rise+.2,0]],.17,6);}
const oitao=(g,x,y,D,rise,s)=>{const a=[x,y,-D/2],b=[x,y,D/2],c=[x,y+rise,0];g.quad(s>0?b:a,s>0?a:b,c,c,2,1,.8);};

export function cabana(g,d,r,{W=3.8,D=3,H=1.9,aceso=1}={}){
  g.color(STONE,.1).mat(5,.2);g.push(0,-.6,0).box(W+.3,.78,D+.3).pop();
  for(let i=0;i<Math.round(H/.24);i++){w(g,[0x6f5238,0x5f4531,0x7a5c3e][i%3]);for(const z of[-D/2,D/2])beam(g,0,.3+i*.24,z,W+.22,.2,.2);for(const x of[-W/2,W/2])beam(g,x,.42+i*.24,0,.2,.2,D+.22);}
  g.color(0x171008).mat(6);g.push(-W*.22,.18,D/2+.11).box(.8,1.4,.04).pop();g.color(0x2d4a63,.08).mat(6);g.push(-W*.22,1.0,D/2+.15).box(.7,.6,.02).pop();
  if(aceso)lit(g,.6);else g.color(0x1d2630).mat(6);g.push(W*.24,.78,D/2+.11).box(.8,.6,.03).pop();w(d,MAD);for(const x of[-.2,0,.2])beam(d,W*.24+x,1.08,D/2+.14,.035,.62,.03);beam(d,W*.24,1.08,D/2+.14,.86,.045,.035);
  const rise=1.25;for(const s of[-1,1]){g.color(PLASTER,.06).mat(5,.2);oitao(g,s*W/2,H+.3,D,rise,s);}
  telhado(g,d,r,W+.8,D/2+.6,rise,H+.26);
  g.color(STONE,.12).mat(5,.2);g.push(W*.3,H+.5,-D*.22).box(.42,1.35,.42).pop();neve(g);g.push(W*.3,H+1.85,-D*.22).box(.52,.12,.52).pop();
  lenha(d,r,-W/2-.45,-.2);}
export function lenha(d,r,x,z){for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){w(d,r.pick([0x8a6a48,0x6f5238,0x93744f]));d.tube([[x-.3,.1+j*.17,z+(i-(3-j)/2)*.19],[x+.25,.1+j*.17,z+(i-(3-j)/2)*.19]],.09,6);}neve(d);d.push(x,.58,z).box(.6,.08,.42).pop();}

// torre de vigia dos Gêmeos: quatro pernas, passarela no alto, telhado e a lanterna grande
export const TORRE={h:6.2,luz:7.05};
export function torre(g,d,r){
  const H=TORRE.h;for(const x of[-1,1])for(const z of[-1,1]){w(g,MAD);g.tube([[x*1.55,-.6,z*1.55],[x*1.02,H,z*1.02]],[.19,.15],8);g.color(STONE,.1).mat(5,.2).push(x*1.55,-.3,z*1.55).box(.6,.5,.6).pop();}
  for(const y of[2.0,4.1]){const e=1.55-.53*y/H;for(const s of[-1,1]){w(g,MAD);beam(g,0,y,s*e,e*2+.2,.14,.12);beam(g,s*e,y,0,.12,.14,e*2+.2);w(d,0x3d2a1c);d.tube([[-e,y-1.7,s*(e+.14)],[e,y-.12,s*e]],.055,4);d.tube([[s*(e+.14),y-1.7,e],[s*e,y-.12,-e]],.055,4);}}
  w(g,0x7a5c3e);beam(g,0,H,0,3.3,.2,3.3);neve(d,SOMBRA);d.push(0,H+.1,0).box(3.0,.05,3.0).pop();
  for(const x of[-1,1])for(const z of[-1,1]){w(g,MAD);g.push(x*1.5,H,z*1.5).box(.13,.85,.13).pop();g.push(x*1.15,H,z*1.15).box(.15,1.9,.15).pop();}
  for(const s of[-1,1]){w(g,0x6f5238);beam(g,0,H+.8,s*1.5,3.1,.1,.1);beam(g,s*1.5,H+.8,0,.1,.1,3.1);neve(d);beam(d,0,H+.88,s*1.5,3.0,.07,.14);beam(d,s*1.5,H+.88,0,.14,.07,3.0);}
  telhado(g,d,r,3.6,2.0,1.15,H+1.9);
  lit(g,1.25);g.push(0,TORRE.luz,1.62).lathe([[.14,-.34],[.3,-.18],[.3,.18],[.14,.34]],8,1).pop();g.color(0x201812).mat(4);g.push(0,TORRE.luz+.33,1.62).cyl(.16,.16,.07,8).pop();g.push(0,TORRE.luz-.4,1.62).cyl(.16,.16,.07,8).pop();g.tube([[0,H+1.9,1.62],[0,TORRE.luz+.34,1.62]],.015,4);
  w(d,0x6f5238);for(const x of[-.28,.28])d.tube([[x,-.2,2.05],[x,H,1.1]],.05,5);for(let i=1;i<18;i++){const t=i/18;d.tube([[-.28,-.2+(H+.2)*t,2.05-.95*t],[.28,-.2+(H+.2)*t,2.05-.95*t]],.028,4);}}

// templo do Monge: plataforma de pedra, pilares vermelhos, telhado em dois andares, altar e sino
export function templo(g,d,r){
  g.color(STONE,.08).mat(5,.15);g.push(0,-.6,0).box(7.2,.95,5.2).pop();for(let i=0;i<2;i++)g.push(0,-.5,2.75+i*.34).box(2.6,.72-i*.17,.36).pop();neve(d);for(const s of[-1,1])d.push(s*2.45,.35,2.3).box(2,.09,.5).pop();
  for(const x of[-2.9,-1.3,1.3,2.9])for(const z of[1.9,-1.9]){g.color(VERM,.06).mat(4).push(x,.35,z).cyl(.17,.15,2.5,8).pop();g.color(0x201812).mat(4).push(x,.35,z).cyl(.2,.2,.14,8).pop();}
  w(g,MAD);for(const z of[1.9,-1.9])beam(g,0,2.92,z,6.5,.22,.24);for(const x of[-2.9,2.9])beam(g,x,2.92,0,.24,.22,4.1);
  g.color(PLASTER,.06).mat(5,.2);g.push(0,.35,-1.85).box(5.8,2.45,.14).pop();for(const s of[-1,1])g.push(s*2.9,.35,-.6).box(.14,2.45,2.4).pop();
  g.color(0x161016).mat(6);g.push(0,.35,-1.76).box(2.4,1.9,.04).pop();g.color(0x6b4a2a).mat(4);g.push(0,.35,-1.35).box(1.5,.6,.6).pop();lit(g,.5);for(const s of[-1,1])g.push(s*.5,.95,-1.3).box(.14,.22,.14).pop();
  g.color(0x8a7a52).mat(5,0,.6).push(0,1.2,-1.45).lathe([[.3,-.25],[.26,.1],[.12,.34],[.02,.4]],8).pop();
  telhado(g,d,r,7.6,3.3,1.15,3.0);g.color(PLASTER,.06).mat(5,.2);g.push(0,3.7,0).box(4,1.05,2).pop();telhado(g,d,r,5.2,2.2,1.25,4.65);
  w(g,MAD);for(const s of[-1,1])g.push(4.35+s*.6,-.2,1.6).box(.18,2.4,.18).pop();beam(g,4.35,2.2,1.6,1.7,.18,.2);g.color(0x3f6b66,.1).mat(5,0,.7).push(4.35,1.1,1.6).lathe([[.46,0],[.4,.55],[.3,.82],[.05,.94]],10).pop();neve(g);g.push(4.35,2.32,1.6).box(1.75,.12,.28).pop();
  shimenawa(d,-1.3,1.3,2.75,2.05,r);}

// parede de rocha com a queda d'água parada no gelo e a poça na base
export function cascata(g,d,r,{L=8,H=6.5}={}){
  for(let i=0;i<9;i++){const x=(i/8-.5)*L,alto=H*(1-.35*Math.abs(i/8-.5))*r.range(.85,1.05);g.push(x,0,r.range(-.5,.1)-(Math.abs(x)<1.8?.5:0));g.color(ROCHA,.14).mat(5,.1).push(0,alto*.42,0,r.range(0,6)).blob(1,1,ruido,{amp:.28,fr:1.3,sq:[L/13,alto*.56,.95],off:i}).pop();neve(g);g.push(0,alto*.96,0).blob(.75,1,ruido,{amp:.2,sq:[1,.35,1],off:i+3,k:()=>1}).pop();g.pop();}
  for(let i=0;i<13;i++){const x=(i/12-.5)*2.9+r.range(-.1,.1),h=H*r.range(.62,.86);d.color(r.pick(GELO),.04).mat(5,0,.9);const z=.55-Math.abs(x)*.12;d.tube([[x,h,z-.35],[x,h*.72,z+.1],[x*1.05,h*.32,z+.2],[x*1.15,.05,z+.45]],[.1,.19+r.range(0,.09),.24,.34],6);}
  for(let i=0;i<22;i++){const x=r.range(-2,2),y=r.range(2.4,H*.85),h=r.range(.3,1.1);g.color(r.pick(GELO),.05).mat(5,0,.9);g.tube([[x,y,.75],[x,y-h,.78]],[.07,.004],5,{cap:false});}
  g.color(GELO[1],.04).mat(5,0,.9);g.push(0,.02,1.7).blob(1,2,ruido,{amp:.12,sq:[2.6,.06,1.6],k:()=>1}).pop();}

export function parapeito(g,d,r,len=1.7){g.color(STONE,.14).mat(5,.15);for(const x of[-len/2,len/2])g.push(x,-.5,0).box(.26,1.1,.26).pop();g.push(0,.22,0).box(len,.2,.16).pop();g.push(0,-.12,0).box(len,.14,.12).pop();neve(d);d.push(0,.43,0).box(len,.07,.2).pop();for(const x of[-len/2,len/2])d.push(x,.62,0).blob(.17,1,ruido,{amp:.15,sq:[1,.7,1],k:()=>1}).pop();}
export function degrau(g,r,larg){g.color(STONE,.14).mat(5,.15);g.push(r.range(-.05,.05),-.36,0).box(larg+r.range(-.2,.1),.37,.46).pop();neve(g,SOMBRA);for(const s of[-1,1])g.push(s*(larg/2-.25),.012,0).box(r.range(.35,.6),.035,.4).pop();}
export function mastro(g,h){w(g,MAD);g.push(0,-.3,0).cyl(.09,.06,h+.3,6).pop();g.color(STONE,.1).mat(5).push(0,0,0).cyl(.3,.22,.25,7).pop();neve(g);g.push(0,h,0).blob(.09,1,ruido,{amp:.1,k:()=>1}).pop();}
export function monte(g,r,{s=1}={}){neve(g);g.push(0,-.05,0,r.range(0,6)).blob(s,2,ruido,{amp:.2,fr:1.3,sq:[1.2,.32,1],off:r.range(0,9),k:p=>.86+.14*Math.min(1,p[1]/s+.3)}).pop();}
export function capim(d,r){for(let i=0;i<9;i++){const x=r.range(-.25,.25),z=r.range(-.25,.25),h=r.range(.25,.6);d.color(i%3?0xa89668:0x7d6f4c,.1).mat(6,0,0,.2);d.tube([[x,0,z],[x+r.range(-.15,.15),h,z+r.range(-.15,.15)]],[.014,.002],3,{cap:false});}}
export function barril(g,r){w(g,0x6f5238);g.cyl(.3,.26,.75,9);g.color(0x2a2a30).mat(5,0,.5);for(const y of[.14,.55])g.push(0,y,0).cyl(.315,.315,.05,9,{cap:false}).pop();neve(g);g.push(0,.77,0).blob(.27,1,ruido,{amp:.12,sq:[1,.4,1],k:()=>1}).pop();}

export function toco(g,d,r,{s=1}={}){g.color(0x4f3a28,.12).mat(4);g.cyl(.34*s,.26*s,.42*s,8);g.color(0xa8845a,.08).mat(4);g.push(0,.42*s,0).cyl(.25*s,.25*s,.02,8).pop();w(d,0x3d2a1c);for(let i=0;i<4;i++){const a=i*1.7+r.range(0,1);d.tube([[Math.sin(a)*.2*s,.16*s,Math.cos(a)*.2*s],[Math.sin(a)*.55*s,.01,Math.cos(a)*.55*s]],[.08*s,.02],5);}neve(d);d.push(.06,.45*s,-.04).blob(.2*s,1,ruido,{amp:.2,sq:[1,.4,1],k:()=>1}).pop();}
export function cerca(g,d,r,{len=2.4}={}){for(const x of[-len/2,0,len/2]){w(g,0x5a4230,.14);g.push(x,-.35,0,0,r.range(-.05,.05),r.range(-.07,.07)).box(.13,1.3+r.range(-.1,.1),.13).pop();neve(d);d.push(x,.95,0).box(.18,.07,.18).pop();}
  for(const y of[.35,.68]){w(g,0x6f5238,.14);beam(g,0,y,0,len+.15,.09,.07,0,0,r.range(-.03,.03));neve(d,SOMBRA);beam(d,0,y+.065,0,len,.04,.09);}}
// cruzeta no alto do mastro: o estandarte (pano animado) pende dela
export function estandarte(g,h=3.1){w(g,MAD);g.push(0,-.3,0).cyl(.08,.06,h+.45,6).pop();g.color(STONE,.1).mat(5).push(0,0,0).cyl(.28,.2,.22,7).pop();g.color(0x201812).mat(4);g.push(0,h,0).blob(.1,1,ruido,{amp:.1}).pop();}
export function portico(g,d,r,{s=1}={}){for(const x of[-2.45,2.45]){g.color(VERM,.06).mat(4).push(x*s,-.3,0).cyl(.24,.19,4.6,8).pop();g.color(STONE,.1).mat(5).push(x*s,0,0).cyl(.4,.34,.3,8).pop();}
  g.color(VERM,.06).mat(4);beam(g,0,3.55,0,5.5*s,.24,.2);beam(g,0,4.35,0,6.3*s,.34,.34);neve(g);g.push(0,4.52,0).box(6.5*s,.17,.46).pop();}
// parede de gelo que fecha uma passagem (quebra com golpe pesado ou fogo)
export function paredeGelo(g,r,larg){for(let i=0;i<7;i++){const x=(i/6-.5)*larg,h=1.5+r.range(-.25,.5)+(i%2)*.35;g.color(r.pick(GELO),.05).mat(5,0,.9);g.push(x,-.2,r.range(-.12,.12),r.range(0,6),r.range(-.12,.12),r.range(-.14,.14)).cyl(.34,.05,h,5).pop();}
  g.color(GELO[2],.03).mat(5,0,.9);g.push(0,.25,0).box(larg,.6,.42,{taper:.75,jit:.07}).pop();}
