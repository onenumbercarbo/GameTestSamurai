// Peças da Vila Alagada, feitas por código: palafitas, telhados afundados, passarelas, ponte de corda, barcos,
// redes, sinos de vento, garças e o santuário na água. g = sólido com contorno; d = detalhe sem contorno.
import * as THREE from 'three';
import {K,PROP} from './props.js';
const {w,beam,post,cloth,shimenawa,STONE,IRON,STRAW,PLASTER,VERM,WHITE}=K;
export const DECK=.62;// altura do tabuado: fica seco na maré cheia
const TABUA=[0x8a6a48,0x7a5c3e,0x93744f,0x6f5238],ESTACA=0x4a3526,VELHA=[0x5f5f4c,0x55503f,0x6b6652],NOVA=[0xb99a6a,0xa98d60],JADE=0x3f6b66,TELHA=0x2f4a52;
export const lit=(g,k=1)=>{g.color(0xffffff,0).mat(5,0,-1);g.col=[2.4*k,1.15*k,.34*k];return g;};

// tabuado com tábuas soltas, vigas e estacas que descem até o fundo; comprimento no eixo z local
export function passarela(g,d,r,W,L,{y=DECK,guarda=0,fundo=-1.7}={}){
  const n=Math.ceil(L/(W>6?.66:.6));for(let i=0;i<n;i++){let x=-W/2;while(x<W/2-.01){let w1=W>6?r.range(4.5,8):W;if(W/2-x-w1<2.5)w1=W/2-x;
    const k=r.next(),velha=k<.2,nova=k>.86;g.color(velha?r.pick(VELHA):nova?r.pick(NOVA):r.pick(TABUA),.14).mat(4,velha?.7:r.chance(.14)?.35:0,.03);
    g.push(x+w1/2+r.range(-.04,.04),y-.07-(velha?.008:0),-L/2+(i+.5)*L/n,r.range(-.012,.012),0,r.range(-.006,.006)).box(w1-(W>6?.05:r.range(-.1,.12)),.07,L/n-.045).pop();x+=w1;}}
  for(const s of[-1,1]){w(d,ESTACA);beam(d,s*(W/2-.2),y-.14,0,.14,.14,L);}
  const m=Math.max(2,Math.round(L/2.1)+1);for(let i=0;i<m;i++){const z=-L/2+.15+i*(L-.3)/(m-1);
    for(const s of[-1,1]){const alto=guarda&&(guarda===2||s>0)?.78:.16;w(g,ESTACA);g.push(s*(W/2+.02),fundo,z,0,r.range(-.02,.02),r.range(-.035,.035)).cyl(.12,.1,y-fundo+alto,7).pop();
      g.color(STRAW,.1).mat(6).push(s*(W/2+.02),y+alto-.14,z).cyl(.13,.13,.08,8,{cap:false}).pop();}}
  if(guarda)for(const s of guarda===2?[-1,1]:[1])for(const h of[.62,.36]){d.color(STRAW,.12).mat(6);const P=[];for(let i=0;i<=10;i++){const t=i/10;P.push([s*(W/2+.02),y+h-Math.abs(Math.sin(t*(m-1)*Math.PI))*.07,-L/2+.15+t*(L-.3)]);}d.tube(P,.022,3);}}

// telhado de colmo ou de telha jade sobre quatro águas simples
export function telhas(g,W,run,rise,{lift=.3,curve=1.4,hex=TELHA}={}){
  const n=Math.max(5,Math.round(W/.55)),p=W/n,Y=(x,t)=>rise*Math.pow(1-t,curve)+lift*Math.pow(Math.abs(x)/(W/2),3)*t;
  for(const s of[0,Math.PI]){g.push(0,0,0,s);
    g.color(hex,.06).mat(8,.3,.35);g.col=g.col.map(v=>v*.95);g.surf((u,t)=>{const x=(.5-u)*W;return[x,Y(x,t),run*t];},6,3,{us:W*.5,vs:-Math.hypot(run,rise)});
    g.color(hex,.1).mat(5,.15,.35);for(let i=0;i<n;i++){const x=-W/2+i*p,a=Y(x,1),b=Y(x+p,1),m=Y(x+p/2,1),z=run+.012;
      g.quad([x,a-.09,z],[x+p,b-.09,z],[x+p,b+.015,z],[x,a+.015,z],.3,.1,.6);g.quad([x+p*.18,m+.012,z+.006],[x+p*.82,m+.012,z+.006],[x+p*.64,m+.1,z+.006],[x+p*.36,m+.1,z+.006],.2,.1,1.15);}
    g.color(0x3a2a1c).mat(4);g.surf((u,t)=>{const x=(u-.5)*W;return[x,Y(x,t)-.09,run*t];},4,2,{k:()=>.5});g.pop();}
  g.color(hex,.05).mat(5,.2,.2);g.push(0,rise-.04,0).box(W+.1,.18,.24).pop();g.tube([[-W/2-.06,rise+.18,0],[0,rise+.14,0],[W/2+.06,rise+.18,0]],.075,4);
  for(const s of[-1,1])g.push(s*(W/2+.05),rise+.14,0).box(.12,.34,.3,{cy:true,taper:.7}).pop();}
function cobertura(g,d,W,D,y,tipo,r,f){
  if(tipo==='telha'){g.push(0,y,0);telhas(g,W+1.1,D/2+.75,1.45,{lift:.3});g.pop();}
  else palha(g,W+.9,D/2+.65,1.75,y);}
// colmo leve: duas águas em camadas com franja e cumeeira
function palha(g,W,run,rise,y){for(const s of[0,Math.PI]){g.push(0,y,0,s);g.color(0x8d7748,.08).mat(6,.42);
    g.surf((u,t)=>{const x=(.5-u)*W;return[x*(1-.12*(1-t)),rise*Math.pow(1-t,1.12)+.16+Math.sin(u*23)*.02,run*t];},7,4,{us:W,vs:4,k:(u,t)=>.82+.22*Math.sin(t*22)});
    g.color(0x5a4a2c).mat(6,.1);g.surf((u,t)=>[(.5-u)*W,.18-t*.3,run-t*.12],7,1,{us:W*2,vs:.4,k:(u,t)=>.62+.18*Math.sin(u*47)});g.pop();}
  g.color(0x6e5a34).mat(6,.5);g.tube([[-W*.45,y+rise+.14,0],[0,y+rise+.1,0],[W*.45,y+rise+.14,0]],.2,5,{us:2,vs:1});w(g,0x3d2a1c);for(let i=0;i<4;i++)beam(g,-W*.33+i*W*.22,y+rise+.16,0,.09,.09,.62);}

export function sinoVento(d,x,y,z,r){
  d.color(IRON,.05).mat(5,0,.7);d.tube([[x,y,z],[x,y-.16,z]],.008,4);d.color(JADE,.1).mat(5,0,.8);d.push(x,y-.3,z).lathe([[.11,0],[.085,.09],[.02,.15]],6).pop();
  d.color(IRON).mat(5,0,.6);d.tube([[x,y-.28,z],[x+.01,y-.48,z]],.005,3);d.color(r.pick([WHITE,0xd9a441]),.05).mat(6,0,0,.6);d.push(x+.01,y-.64,z,r.range(-.5,.5)).box(.075,.26,.008,{cy:true}).pop();}

export function lanternaPendurada(g,d,x,y,z,k=1){
  d.color(IRON).mat(5,0,.4);d.tube([[x,y+.34,z],[x,y+.2,z]],.01,4);
  g.color(0x201812).mat(4);g.push(x,y+.18,z).cyl(.09,.09,.045,6).pop();g.push(x,y-.24,z).cyl(.09,.09,.045,6).pop();
  lit(g,k);g.push(x,y,z).lathe([[.09,-.2],[.18,-.1],[.18,.09],[.09,.18]],7,1).pop();}

// casa de palafita: tabuado, paredes de madeira e reboco, janelas de papel aceso, varanda e sinos
export function palafita(g,d,r,{W=3.8,D=3,H=2.1,y=DECK+.12,tipo='colmo',aceso=1}={}){
  for(const x of[-W/2,0,W/2])for(const z of[-D/2,D/2,D/2+.9]){w(g,ESTACA);g.push(x,-1.7,z,0,r.range(-.02,.02),r.range(-.03,.03)).cyl(.14,.12,y+1.62,5,{cap:false}).pop();}
  for(const s of[-1,1]){w(d,ESTACA);d.tube([[-W/2,-.5,s*D/2],[0,y-.2,s*D/2]],.055,3);d.tube([[W/2,-.5,s*D/2],[0,y-.2,s*D/2]],.055,3);}
  w(g,0x6f5238);beam(g,0,y-.09,.45,W+.35,.16,D+1.2,0,0,0,.03);
  w(g,0x7d5f42,.12);const n=Math.round(W/.6);for(let i=0;i<n;i++){const x=-W/2+(i+.5)*W/n;w(g,r.pick(TABUA),.14);g.push(x,y,-D/2).box(W/n-.03,H,.09).pop();}
  for(const s of[-1,1]){g.color(PLASTER,.07).mat(5,.25);g.push(s*W/2,y,0).box(.1,H,D-.1).pop();w(g,ESTACA);for(const z of[-D/2,0,D/2])g.push(s*(W/2+.01),y,z).box(.17,H+.05,.17).pop();beam(g,s*(W/2+.02),y+H*.5,0,.11,.11,D);}
  // frente: porta escura, duas janelas de papel com treliça
  g.color(PLASTER,.07).mat(5,.25);for(const s of[-1,1])g.push(s*(W*.29),y,D/2).box(W*.42,H,.09).pop();
  g.color(0x140f0c).mat(6);g.push(0,y,D/2-.08).box(W*.17,H*.86,.03).pop();g.color(0x26424c,.08).mat(6);g.push(0,y+H*.86,D/2+.07);cloth(d,W*.2,.55,0x2d5560,{sway:.55});g.pop();
  for(const s of[-1,1]){const x=s*W*.29;if(aceso){lit(g,.55*aceso);}else g.color(0x1d2a2c).mat(6);g.push(x,y+.78,D/2+.055).box(.74,.66,.02).pop();
    w(d,ESTACA);for(let i=-1;i<=1;i++)beam(d,x+i*.19,y+1.11,D/2+.085,.035,.68,.03);for(const h of[.78,1.11,1.44])beam(d,x,y+h,D/2+.085,.82,.05,.035);}
  w(g,ESTACA);beam(g,0,y+H+.04,D/2,W+.25,.15,.17);beam(g,0,y+H+.04,-D/2,W+.25,.15,.17);for(const s of[-1,1]){post(g,s*(W/2+.06),D/2+.92,.075,H+.02,5,y);
    w(d,ESTACA);beam(d,s*(W/4+.3),y+.5,D/2+.95,W/2-.55,.08,.08);for(let i=0;i<4;i++)beam(d,s*(.75+i*(W/2-.75)/3.3),y+.25,D/2+.95,.05,.52,.05);}
  cobertura(g,d,W,D+.5,y+H+.08,tipo,r);
  for(const s of[-1,1]){g.color(PLASTER,.06).mat(5,.2);const a=[s*W/2,y+H,-D/2],b=[s*W/2,y+H,D/2],c=[s*W/2,y+H+(tipo==='telha'?1.3:1.55),0];g.quad(s>0?b:a,s>0?a:b,c,c,2,1,.75);}
  lanternaPendurada(g,d,-W/2+.3,y+H-.45,D/2+1.02,aceso||.001);sinoVento(d,W/2-.35,y+H+.02,D/2+.98,r);sinoVento(d,W/2-.7,y+H+.02,D/2+1,r);}

// casa que a água levou: só o telhado e o alto das paredes, torto
export function telhadoAfundado(g,d,r,{W=3.6,D=2.8,tipo='colmo',y=-.42}={}){
  g.push(0,y,0,0,r.range(-.07,.07),r.range(-.11,.11));
  g.color(PLASTER,.1).mat(5,.55);g.push(0,-.6,0).box(W,.9,D).pop();w(g,ESTACA);for(const x of[-W/2,W/2])for(const z of[-D/2,D/2])g.push(x,-.6,z).box(.18,1,.18).pop();
  cobertura(g,d,W,D,.28,tipo,r);
  for(const s of[-1,1]){g.color(0x2a211a,.1).mat(4);const a=[s*W/2,.28,-D/2],b=[s*W/2,.28,D/2],c=[s*W/2,1.6,0];g.quad(s>0?b:a,s>0?a:b,c,c,2,1,.6);}
  g.pop();}

// ponte de corda entre (0,0,0) e (0,0,L): tábuas com flecha, corrimão e amarras
export function ponteCorda(g,d,r,L,{y=DECK,W=1.3,flecha=.28}={}){
  const Y=t=>y-Math.sin(t*Math.PI)*flecha,n=Math.round(L/.36);
  for(let i=0;i<n;i++){const t=(i+.5)/n;w(g,r.pick(TABUA),.16);g.push(0,Y(t)-.06,t*L,r.range(-.05,.05),Math.atan(Math.cos(t*Math.PI)*flecha*Math.PI/L),r.range(-.04,.04)).box(W+r.range(-.1,.08),.06,.26).pop();}
  for(const s of[-1,1]){for(const z of[0,L]){w(g,ESTACA);g.push(s*(W/2+.14),-1.7,z).cyl(.15,.12,y+2.95,8).pop();g.color(STRAW).mat(6);for(const h of[1.02,.9])g.push(s*(W/2+.14),y+h,z).cyl(.165,.165,.07,9,{cap:false}).pop();}
    for(const[h,rad]of[[1.0,.045],[.0,.038]]){const P=[];for(let i=0;i<=16;i++){const t=i/16;P.push([s*(W/2+.1),Y(t)+h-(h?Math.sin(t*Math.PI)*.08:0),t*L]);}g.color(0xb59a62,.1).mat(6);g.tube(P,rad,5);}
    d.color(0x9c8252,.12).mat(6);for(let i=1;i<14;i++){const t=i/14;d.tube([[s*(W/2+.1),Y(t),t*L],[s*(W/2+.1),Y(t)+1-Math.sin(t*Math.PI)*.08,t*L]],.014,4);}}}

// barco estreito de fundo chato (proa em +z)
export function barco(g,d,r,{L=3.2,W=1.05,lanterna=0}={}){
  const half=t=>W/2*Math.pow(Math.sin(Math.PI*(.06+t*.88)),.7),sheer=t=>.3+.3*Math.pow(Math.abs(t*2-1),3);
  for(const s of[-1,1]){w(g,0x6b4630,.1);g.surf((u,t)=>{const a=s>0?u:1-u,h=half(a);return[s*h*(.62+.38*t),-.14+t*(sheer(a)+.14),(a-.5)*L];},8,2,{us:L,vs:.6});
    w(g,0x9a7a52);const P=[];for(let i=0;i<=8;i++){const t=i/8;P.push([s*half(t),sheer(t),(t-.5)*L]);}g.tube(P,.045,4);}
  w(g,0x4a3222);g.surf((u,t)=>[(.5-u)*half(t)*1.3,-.02,(t-.5)*L],2,6,{us:1,vs:L});
  for(const t of[.3,.68]){w(g,0x7a5a3a);beam(g,0,sheer(t)-.1,(t-.5)*L,half(t)*1.9,.05,.2);}
  w(d,0x8a6a44);d.tube([[.2,.28,-L*.34],[-.12,.34,L*.3]],.028,5);d.push(-.14,.34,L*.34,-.2).box(.17,.03,.42,{cy:true}).pop();
  if(lanterna){w(d,0x3d2a1c);d.tube([[0,0,L*.36],[0,1.05,L*.39],[0,1.15,L*.47]],.028,5);lanternaPendurada(g,d,0,.76,L*.47,lanterna);}}

// redes secando: dois cavaletes, vara e a malha com barriga e boias
export function rede(g,d,r,{L=2.6,H=1.6,y=DECK}={}){
  for(const s of[-1,1]){w(g,0x5a4128);g.push(s*L/2,y,0,0,0,s*.04).cyl(.075,.06,H+.12,7).pop();}
  w(g,0x6b4e30);g.tube([[-L/2-.12,y+H,0],[L/2+.12,y+H+.03,0]],.042,6);
  const P=(u,v)=>[-L/2+.12+u*(L-.24)+Math.sin(v*7+u*3)*.025,y+H-.04-v*(H*.62+.3*Math.sin(u*Math.PI)),Math.sin(u*Math.PI*3)*.1*v+.02];
  d.color(0x46635e,.08).mat(6,0,0,0);for(let i=0;i<=11;i++){const u=i/11,A=[],B=[];for(let k=0;k<=7;k++)A.push(P(u,k/7));d.tube(A,.009,3,{cap:false});}
  for(let k=1;k<=6;k++){const B=[];for(let i=0;i<=11;i++)B.push(P(i/11,k/6));d.tube(B,.009,3,{cap:false});}
  for(let i=0;i<6;i++){const p=P((i+.5)/6,1);g.color(r.pick([0xb8572f,0xc9973f]),.1).mat(5,0,.3).push(...p).lathe([[0,-.09],[.075,-.04],[.075,.03],[0,.08]],8).pop();}}

// garça parada numa perna (olha para +z)
export function garca(g,d,r,{y=0,baixa=0}={}){
  const C=0xeef0ea,CINZA=0x8fa3ad;
  d.color(0x8a7446).mat(5);d.tube([[.07,y-.5,0],[.075,y+.22,-.06],[.07,y+.52,.01]],.018,5);d.tube([[-.07,y+.52,.01],[-.09,y+.3,.1],[-.07,y+.33,-.1]],.016,5);
  g.color(C,.03).mat(6);g.push(0,y+.68,-.02,0,-.28).tube([[0,0,-.34],[0,.01,-.2],[0,.02,.02],[0,.04,.18]],[.035,.13,.17,.07],10).pop();
  for(const s of[-1,1]){g.color(CINZA,.05).mat(6);g.push(s*.125,y+.7,-.06,s*.12,-.34).tube([[0,0,.16],[0,0,-.1],[s*-.04,-.04,-.46]],[.035,.095,.008],7).pop();}
  g.color(C,.03).mat(6);const N=baixa?[[0,y+.72,.12],[0,y+.8,.34],[0,y+.66,.46],[0,y+.46,.52]]:[[0,y+.72,.12],[0,y+.96,.27],[0,y+1.05,.13],[0,y+1.22,.14],[0,y+1.32,.25]];
  g.tube(N,baixa?[.065,.042,.035,.04]:[.068,.042,.035,.035,.052],8);const h=N[N.length-1];
  g.color(0xd99a2b).mat(5,0,.4);g.tube([[0,h[1],h[2]+.03],[0,h[1]-(baixa?.14:.045),h[2]+(baixa?.14:.27)]],[.025,.004],6);
  d.color(0x1a2226).mat(5);for(const s of[-1,1])d.push(s*.043,h[1]+.012,h[2]+.02).lathe([[0,-.011],[.011,0],[0,.011]],6).pop();
  d.tube([[0,h[1]+.04,h[2]-.02],[0,h[1]+.07,h[2]-.22]],[.012,.003],4);}

// santuário na água: ilha de pedra, torii dentro da água, altar com o registro dos nomes
export function santuario(g,d,r,f,n){
  for(let i=0;i<3;i++){g.color(0x6f7f7c,.12).mat(5,.55);g.push(0,-1.5+i*.02,0).lathe([[0,0],[3.1-i*.35,0],[3.05-i*.35,1.82+i*.2],[2.85-i*.35,1.9+i*.2],[0,1.92+i*.2]],16).pop();}
  const y=.82;w(g,ESTACA);for(const x of[-1.25,1.25])for(const z of[-.8,.8])post(g,x,z,.11,2,10,y);
  g.push(0,y+1.95,0);telhas(g,3.5,1.5,1.05,{lift:.42,curve:1.5});g.pop();
  w(g,VERM);beam(g,0,y+1.9,.8,2.85,.17,.18);beam(g,0,y+1.9,-.8,2.85,.17,.18);
  w(g,0x5a3d27);beam(g,0,y+.3,-.25,1.5,.6,.7,0,0,0,.04);w(g,0x8a6a3a);beam(g,0,y+.64,-.25,1.72,.09,.86);
  g.color(0xe8dcc0,.04).mat(6);for(const s of[-1,1])g.push(s*.2,y+.74,-.22,0,0,s*.13).box(.38,.055,.52,{cy:true}).pop();d.color(0x1c2428).mat(6);for(let i=0;i<10;i++)d.push((i<5?-.34:.07)+(i%5)*.065,y+.79,-.22).box(.014,.006,r.range(.2,.4),{cy:true}).pop();
  shimenawa(g,-1.25,1.25,y+1.72,.22,r);
  for(const s of[-1,1]){lanternaPendurada(g,d,s*.98,y+1.35,.86,1);sinoVento(d,s*1.55,y+1.95,1.05,r);}
  d.color(VERM,.1).mat(6);for(const s of[-1,1]){d.push(s*1.9,y+2.2,-.5);cloth(d,.42,1.7,0xa8432a,{sway:.9});d.pop();w(g,ESTACA);post(g,s*2.12,-.5,.055,2.3,7,y);beam(g,s*1.9,y+2.22,-.5,.5,.045,.045);}}

export function torii(g,d,r,n,esc=1){g.push(0,-.75,0,0,0,0,esc);PROP.torii(g,d,{},r,n);g.pop();}
export function estacaCais(g,r){w(g,ESTACA);const h=r.range(.5,1.3);g.push(0,-1.6,0,0,r.range(-.09,.09),r.range(-.09,.09)).cyl(.13,.1,1.6+h,8).pop();g.color(STRAW,.1).mat(6);if(r.chance(.5))g.push(0,h-.25,0).cyl(.145,.145,.09,8,{cap:false}).pop();}

// degraus: fileiras em volta de um tabuado (hw x hd), descendo de DECK até a água
export function degraus(g,r,hw,hd){for(let k=1;k<=2;k++){const e=(k-.5)*.42,y=DECK-k*.27;w(g,r.pick(TABUA),.12);
  for(const s of[-1,1]){g.push(0,y,s*(hd+e)).box(2*(hw+e+.2),.09,.42).pop();g.push(s*(hw+e),y-.004,0).box(.42,.09,2*(hd+e-.21)).pop();}}}
// borda clara do tabuado: desenha o limite em qualquer luz
export function borda(g,hw,hd,y=DECK,pontas=true){g.color(0xc9b388,.08).mat(4,0,.3);for(const s of[-1,1]){g.push(s*(hw-.04),y-.06,0).box(.13,.09,2*hd).pop();if(pontas)g.push(0,y-.064,s*(hd-.04)).box(2*hw-.2,.09,.13).pop();}}
export function passadica(g,d,r,W,L){
  passarela(g,d,r,W,L);borda(g,W/2+.03,L/2,DECK+.012,false);
  for(const s of[-1,1]){w(g,r.pick(TABUA),.1);g.push(s*(W/2+.34),DECK-.33,0).box(.46,.08,L).pop();}
  // um lance de escada visível a cada ~12 m
  const n=Math.max(1,Math.round(L/12));for(let i=0;i<n;i++){const z=-L/2+(i+.5)*L/n;for(const s of[-1,1]){for(let k=1;k<=3;k++){w(g,r.pick(TABUA),.1);g.push(s*(W/2+.16+k*.27),DECK-k*.24,z).box(.3,.08,1.7).pop();}
      w(g,ESTACA);for(const q of[-.88,.88])g.push(s*(W/2+.95),-1,z+q).cyl(.085,.075,1.55,6).pop();}}}
// praça de terra batida: topo seco e talude suave, igual à altura que se pisa
export function terreiro(g,r,hw,ramp){
  const N=Math.max(4,Math.round(hw/1.6)),face=(fn,c,k)=>{g.color(c,.1).mat(5,k,0);g.surf(fn,N,2,{us:hw,vs:2});};
  g.color(0x8d7656,.06).mat(5,.12,0);g.surf((u,t)=>[(.5-u)*2*hw,DECK,(t-.5)*2*hw],N*2,N*2,{us:hw,vs:hw,k:(u,t)=>.92+.16*Math.sin(u*17+t*5)*Math.sin(t*13)});
  for(let s=0;s<4;s++){g.push(0,0,0,s*Math.PI/2);face((u,t)=>{const e=t*ramp*1.15,x=(u-.5)*2*(hw+e);return[x,DECK-t*1.12,hw+e];},0x6d6a44,.75);g.pop();}
  g.color(0x777a6c,.14).mat(5,.5);for(let i=0;i<hw*4;i++){const s=i%4,a=r.range(-hw,hw);g.push(0,0,0,s*Math.PI/2);g.push(a,DECK-.03,hw-.1,r.range(0,3)).box(r.range(.35,.7),.09,r.range(.25,.4)).pop();g.pop();}}
export function altar(g,d,r){
  g.color(0x78837e,.1).mat(5,.5);g.push(0,DECK-.04,0).lathe([[0,0],[1.45,0],[1.4,.14],[1.1,.18],[0,.18]],14).pop();
  w(g,0x5a3d27);beam(g,0,DECK+.5,0,1.3,.62,.8,0,0,0,.04);w(g,0x8a6a3a);beam(g,0,DECK+.85,0,1.55,.09,.98);
  g.color(0xe8dcc0,.04).mat(6);for(const s of[-1,1])g.push(s*.2,DECK+.95,0,0,0,s*.13).box(.38,.055,.55,{cy:true}).pop();d.color(0x1c2428).mat(6);for(let i=0;i<10;i++)d.push((i<5?-.34:.07)+(i%5)*.065,DECK+1,0).box(.014,.006,r.range(.2,.42),{cy:true}).pop();
  for(const s of[-1,1]){w(g,ESTACA);post(g,s*1.05,-.55,.055,1.9,7,DECK);beam(g,s*.9,DECK+1.9,-.55,.4,.05,.05);lanternaPendurada(g,d,s*.74,DECK+1.45,-.55,1);}}
export function caixotes(g,r){w(g,0x7a5735,.1);g.push(-.12,DECK,0,r.range(-.3,.3)).box(.66,.62,.66).pop();g.push(.36,DECK,.2,r.range(-.6,.6)).box(.44,.42,.44).pop();w(g,0x3d2a1c);g.push(-.12,DECK+.62,0).box(.7,.06,.14).pop();}
export function posteLanterna(g,d,r){w(g,ESTACA);post(g,0,0,.085,1.95,8,DECK);beam(g,.25,DECK+1.9,0,.62,.07,.07);lanternaPendurada(g,d,.46,DECK+1.45,0,1);sinoVento(d,-.02,DECK+1.9,.12,r);}

// ---- enfeites das bordas e da água
export function cesto(g,d,r){for(const[x,z,k]of[[0,0,1],[r.range(.28,.36),r.range(-.2,.2),.7]]){g.color(r.pick([0xb08a4e,0x9a7440,0xc29d5c]),.1).mat(6);g.push(x,DECK,z).lathe([[0,0],[.19*k,0],[.29*k,.24*k],[.24*k,.42*k],[.27*k,.45*k],[.2*k,.43*k]],9).pop();
  d.color(r.pick([0x7f9d5a,0xb8572f,0x8fa3ad]),.12).mat(5);d.push(x,DECK+.36*k,z).lathe([[.2*k,0],[.12*k,.1*k],[0,.13*k]],7).pop();}}
export function postesino(g,d,r){w(g,ESTACA);post(g,0,0,.07,2.05,5,DECK);beam(g,0,DECK+2,0,1,.07,.07);for(const x of[-.36,0,.38])sinoVento(d,x,DECK+1.98,0,r);
  g.color(VERM,.08).mat(5);beam(g,0,DECK+2.07,0,1.12,.06,.12);}
// varal entre duas estacas, na água: panos que balançam
export function varal(g,d,r){const L=2.6;for(const s of[-1,1]){w(g,ESTACA);g.push(s*L/2,-1.2,0,0,0,s*.03).cyl(.08,.065,3.35,5,{cap:false}).pop();}
  d.color(STRAW,.1).mat(6);d.tube([[-L/2,2.05,0],[0,1.93,0],[L/2,2.05,0]],.014,3);
  let x=-L/2+.2;while(x<L/2-.5){const wd=r.range(.35,.65),h=r.range(.55,1.05),y=1.93+Math.abs(x+wd/2)/(L/2)*.11;g.push(x+wd/2,y,0);cloth(d,wd,h,r.pick([0x2d5560,0xe8dcc0,0xa8432a,0x3f6b66,0xd9a441]),{sway:.8});g.pop();x+=wd+r.range(.08,.2);}}
export function redeLeve(g,d,r){const L=2.4,H=1.5,y=DECK;for(const s of[-1,1]){w(g,0x5a4128);g.push(s*L/2,-1.2,0,0,0,s*.04).cyl(.075,.06,H+1.9,5,{cap:false}).pop();}
  w(g,0x6b4e30);g.tube([[-L/2-.12,y+H,0],[L/2+.12,y+H+.03,0]],.04,4);
  const P=(u,v)=>[-L/2+.12+u*(L-.24),y+H-.04-v*(H*.62+.3*Math.sin(u*Math.PI)),Math.sin(u*Math.PI*3)*.1*v+.02];
  d.color(0x46635e,.08).mat(6);for(let i=0;i<=7;i++)d.tube([P(i/7,0),P(i/7,.5),P(i/7,1)],.01,3,{cap:false});for(let k=1;k<=4;k++)d.tube([0,.25,.5,.75,1].map(u=>P(u,k/4)),.01,3,{cap:false});
  for(let i=0;i<5;i++){const p=P((i+.5)/5,1);g.color(r.pick([0xb8572f,0xc9973f]),.1).mat(5,0,.3).push(...p).lathe([[0,-.09],[.075,0],[0,.08]],6).pop();}}
// lanterna de passarela: estaca na água, braço para o lado do caminho (+x aponta para o centro quando yaw é o da passarela e lado<0)
export function posteAgua(g,d,r){w(g,ESTACA);g.push(0,-1.5,0,0,0,r.range(-.02,.02)).cyl(.11,.085,3.95,5).pop();beam(g,.27,2.35,0,.68,.07,.07);lanternaPendurada(g,d,.5,1.92,0,1);if(r.chance(.35))sinoVento(d,.18,2.33,.02,r);}
// degraus curtos descendo da borda até a água (+z = para fora)
export function degrau(g,r){for(let k=1;k<=3;k++){w(g,r.pick(TABUA),.14);g.push(0,DECK-k*.23,.05+k*.29).box(1.7,.09,.32).pop();}w(g,ESTACA);for(const x of[-.92,.92])g.push(x,-1,.9).cyl(.085,.075,1.85,5).pop();}
// ilha de pedra e grama com a borda irregular; R(t) é o raio na direção t
export function ilha(g,d,r,R,ramp){
  const N=28,anel=(u,m)=>{const t=-u*Math.PI*2,q=m(t);return[Math.sin(t)*q,Math.cos(t)*q];};
  const faixa=(r0,r1,y0,y1,cor,musgo,k,nv=1)=>{g.color(cor,.08).mat(5,musgo,0);g.surf((u,v)=>{const[x,z]=anel(u,t=>r0(t)+(r1(t)-r0(t))*v);return[x,y0+(y1-y0)*v,z];},N,nv,{us:14,vs:3,k});};
  const tom=(u,t)=>.9+.2*Math.sin(u*37+t*9)*Math.sin(u*13-t*5);
  faixa(()=>.01,t=>R(t)*.6,DECK,DECK,0x97805c,.1,tom,2);faixa(t=>R(t)*.6,t=>R(t)*(.72+.05*Math.sin(t*9)),DECK,DECK,0x8a8258,.45,tom);
  faixa(t=>R(t)*(.72+.05*Math.sin(t*9)),t=>R(t)-.12,DECK,DECK,0x66854a,.6,tom,2);faixa(t=>R(t)-.12,t=>R(t)+.1,DECK,DECK-.13,0x8b918a,.55,tom);faixa(t=>R(t)+.1,t=>R(t)+ramp*1.2,DECK-.13,-.55,0x5d6a55,.8,tom);
  for(let i=0;i<34;i++){const t=(i+r.range(-.3,.3))/34*Math.PI*2,q=R(t)+r.range(-.08,.12),s=r.range(.6,1.45);g.color(r.pick([0x858c86,0x6f7a75,0x9a998c]),.1).mat(5,.55);g.push(Math.sin(t)*q,DECK-.17,Math.cos(t)*q,t+r.range(-.4,.4)).box(.55*s,.22*s,.36*s,{taper:.7}).pop();}
  const tufo=(x,z,y,s)=>{d.color(r.pick([0x6f9148,0x86a552,0x597a3c]),.1).mat(6,0,0,.5);for(let k=0;k<5;k++){const a=k*1.3+r.range(0,1),h=r.range(.16,.34)*s,dx=Math.cos(a)*.05,dz=Math.sin(a)*.05;d.quad([x-dz*.5,y,z+dx*.5],[x+dz*.5,y,z-dx*.5],[x+dx*2.2,y+h,z+dz*2.2],[x+dx*2.2,y+h,z+dz*2.2],.2,.3,1.15);}};
  for(let i=0;i<44;i++){const t=r.range(0,6.283),q=R(t)*r.range(.74,.98);tufo(Math.sin(t)*q,Math.cos(t)*q,DECK,i%7?1:1.6);}
  for(let i=0;i<14;i++){const t=r.range(0,6.283),q=R(t)*r.range(.2,.75);g.color(0x8b918a,.14).mat(5,.35);g.push(Math.sin(t)*q,DECK-.02,Math.cos(t)*q,r.range(0,3)).box(r.range(.3,.75),.045,r.range(.25,.55),{taper:.8}).pop();}}
// banco de lodo que só aparece na maré baixa
export function bancoLodo(g,r,rad){g.color(0x8a7a5a,.1).mat(5,.55);g.push(0,-.6,0).lathe([[0,0],[rad+.75,0],[rad,.42],[rad*.6,.437],[0,.437]],14).pop();
  for(let i=0;i<9;i++){const a=r.range(0,6.28),q=rad*r.range(.75,1.05);g.color(0x6f7a75,.14).mat(5,.6);g.push(Math.sin(a)*q,-.22,Math.cos(a)*q,r.range(0,3)).box(r.range(.2,.5),r.range(.1,.2),r.range(.2,.4),{taper:.7}).pop();}}
// sino de templo afundado, meio enterrado no lodo
export function sinoFundo(g,r){g.push(0,-.24,0,0,0,.2);g.color(0x4f7f72,.1).mat(5,.5,.7);g.lathe([[.5,0],[.47,.08],[.4,.14],[.36,.55],[.3,.72],[.12,.84],[0,.86]],12);
  g.color(0xb08d4f,.08).mat(5,.2,.8);for(const y of[.2,.56])g.push(0,y,0).cyl(.4,.39,.045,12,{cap:false}).pop();g.push(0,.86,0).box(.1,.18,.22).pop();g.pop();}
