// Castelo em Cinzas: pátios em níveis cercados de muralha inclinada, a torre partida ao fundo.
// Mesmas consultas de world.js. Como ligar: LIGAR_CASTELO.md.
import * as THREE from 'three';
import {clamp,makeRng} from './util.js';
import {collision} from './world.js';
import {nav} from './world_layout.js';
import {Geo} from './world_geo.js';
import {getTextures,solidMaterial,U} from './world_mat.js';
import {isoOn,isoRecuo,focoHeroi,naFrente} from './world_vista.js';
import {setCharLight,CL} from './world_charlight.js';
import {outline} from './agua_fx.js';
import {createBandeiras,createHalos} from './neve_fx.js';
import * as P from './cinza_pecas.js';
import {createCeu,createCinza,createBrasas,createChamas,createFaixa,createFacho,texturaChao,createPegadas} from './cinza_fx.js';
const C=h=>new THREE.Color(h),TAU=Math.PI*2,SET=20,suave=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

export const HORAS={
  crepusculo:{zen:0x3a2b52,mid:0xb44a48,hor:0xffab5c,fog:0xa8625a,monte:0x4a2a3c,nuvem:0x6e2f3c,disco:1,chao:1,sol:0xffa066,isol:2.5,solDir:[-.62,.26,-.45],hs:0xd6a0a8,hg:0x5c4440,ih:1.5,n:26,f:88,cinza:0xcfc4bd,brasa:.7,halo:.45,night:false},
  manha:{zen:0x8093a8,mid:0xaab4bc,hor:0xd9d6cc,fog:0xb6b9b8,monte:0x66707c,nuvem:0x8c949e,disco:.35,chao:1,sol:0xfff0da,isol:1.9,solDir:[.55,.45,-.4],hs:0xd4dee8,hg:0x6a625a,ih:1.55,n:22,f:80,cinza:0xeae6e0,brasa:.35,halo:.2,night:false},
  brasas:{zen:0x0c0c1c,mid:0x271a30,hor:0x7a2f24,fog:0x2e1d28,monte:0x130d18,nuvem:0x44202a,disco:0,chao:.62,sol:0xa8b8e8,isol:1.5,solDir:[.4,.55,-.5],hs:0x8890c8,hg:0x6a3424,ih:2.1,n:24,f:80,cinza:0x8c8490,brasa:1,halo:.85,night:true}};
export const horaDe=(time,weather)=>time==='noite'?'brasas':time==='dia'||time==='aurora'||weather==='nevoa'?'manha':'crepusculo';
// a brisa: 2 s de aviso e 4 s de faixas acesas, a cada 18 s
export const BRISA={ciclo:18,aviso:12,acende:14};

const PATIOS=[{id:'portao',x:0,z:-24,R:11,y:0},{id:'broto',x:0,z:3,R:12,y:2.4},{id:'torre',x:0,z:29,R:10,y:5},{id:'arsenal',x:-23,z:3,R:8,y:2.4},{id:'armaria',x:23,z:5,R:6,y:2.4},{id:'porao',x:-36.5,z:3,R:3.3,y:2.4}];
const LIGA=[[0,1,3],[1,2,3],[1,3,2.2],[1,4,1.6],[3,5,1.4]];
// o porão do arsenal: fechado por escombros (um golpe pesado derruba)
export const ESCOMBRO={x:-32,z:3,larg:3.2};
export const FAIXAS=[{x:0,z:-19,w:13,d:1.8,yaw:.12},{x:-4,z:7,w:11,d:1.7,yaw:-.5},{x:5,z:-2,w:8,d:1.6,yaw:.9},{x:0,z:25,w:12,d:1.8,yaw:0},{x:-22,z:1,w:9,d:1.5,yaw:.4}];
// a cortina de fogo fecha a passagem para a armaria; os dois braseiros ao lado a alimentam
export const CORTINA={x:14.4,z:4.1,larg:3.4};
export const BRASEIROS=[{x:11.2,z:8.2},{x:11,z:-.4}];

export function layoutCastelo({kind='mission',seed=1,yields=[]}){
  const rng=makeRng((seed^0xCA57)>>>0),arena=kind==='arena';
  const L={ok:true,kind,seed,size:104,passos:[],props:[],colliders:[],trees:[],rocks:[],plants:[],fires:[],pois:[],ambient:[],paths:[],loot:[],cages:[],entries:[],bridges:[],pecas:[],estandartes:[],luzes:[],chamas:[],anchorR:8.5};
  L.radius=()=>47;
  const vias=LIGA.map(([i,j,hw])=>{const A=PATIOS[i],B=PATIOS[j],len=Math.hypot(B.x-A.x,B.z-A.z);return{A,B,hw,len,ux:(B.x-A.x)/len,uz:(B.z-A.z)/len,a:A.R-.4,b:len-B.R+.4};});
  const alturaT=(T,s)=>{const n=Math.round((T.B.y-T.A.y)/.2);if(!n)return T.A.y;const t=clamp((s-T.a)/(T.b-T.a),0,.9999),k=Math.floor(t*n);return T.A.y+(T.B.y-T.A.y)*(k+suave(.7,1,t*n-k))/n;};
  const regioes=(x,z,fn)=>{for(const p of PATIOS)fn(Math.hypot(x-p.x,z-p.z)-p.R,p.y,z-p.z);for(const T of vias){const rx=x-T.A.x,rz=z-T.A.z,s=clamp(rx*T.ux+rz*T.uz,T.a,T.b);fn(Math.hypot(rx-T.ux*s,rz-T.uz*s)-T.hw,alturaT(T,s),rz-T.uz*s);}};
  L.desenho=(x,z)=>{let m=1e9;regioes(x,z,d=>{if(d<m)m=d;});return m;};
  // na arena, só o pátio do portão é chão
  L.fora=arena?(x,z)=>Math.hypot(x-PATIOS[0].x,z-PATIOS[0].z)-PATIOS[0].R:L.desenho;
  // atrás da muralha a terra sobe (é arrimo); ao sul desce
  L.heightAt=(x,z)=>{let m=1e9,y=0,soma=0,peso=0;regioes(x,z,(d,h,dz)=>{if(d<m){m=d;y=h;}const o=Math.max(d,0),k=Math.exp(-o*1.6);if(k<1e-6)return;const sobe=suave(-6,-2,dz);soma+=k*(h-suave(.3,1.6,o)*2.2*(1-sobe)+suave(.9,1.7,o)*2.2*sobe);peso+=k;});
    return m<=.3||!peso?y:y+(soma/peso-y)*suave(.3,1,m);};
  L.ground=L.heightAt;L.tallAt=()=>0;L.watD=()=>0;L.vias=vias;L.patios=PATIOS;
  const circ=(x,z,r,m=7,h=2.4)=>{const y=L.heightAt(x,z);L.colliders.push({t:0,x,z,r,y0:y-2,y1:y+h,m,k:'pedra'});};
  const caixa=(x,z,yaw,hw,hd,h,m=7,ex={})=>{const y=L.heightAt(x,z);L.colliders.push({t:1,x,z,hw,hd,c:Math.cos(yaw),s:Math.sin(yaw),y0:y-2,y1:y+h,m,k:'pedra',...ex});};
  const poe=(tipo,x,z,yaw=0,o={},y)=>{L.pecas.push({tipo,x,z,yaw,o,y:y??L.heightAt(x,z)});};
  const [V,B,T,A,S,D]=PATIOS,occ=[];const livre=(x,z,r)=>occ.every(q=>Math.hypot(q.x-x,q.z-z)>q.r+r);
  const boca=(x,z,m)=>vias.some(t=>{const rx=x-t.A.x,rz=z-t.A.z,s=clamp(rx*t.ux+rz*t.uz,0,t.len);return Math.hypot(rx-t.ux*s,rz-t.uz*s)<t.hw+m;});
  // ---- marcos
  const G0={x:0,z:V.z-V.R-.3};poe('portao',G0.x,G0.z,0,{},V.y);caixa(G0.x,G0.z,0,4.3,.6,6);occ.push({...G0,r:4.6});L.portao=G0;
  poe('tenshu',0,T.z+T.R+9.5,Math.PI,{},T.y-1.2);L.luzes.push({x:0,y:T.y+6,z:T.z+T.R+4,grande:1,r:8});
  poe('broto',B.x,B.z+1.5,0,{},B.y);circ(B.x,B.z+1.5,1.5,1,.7);occ.push({x:B.x,z:B.z+1.5,r:3});L.broto={x:B.x,z:B.z+1.5};L.luzes.push({x:B.x,y:B.y+.8,z:B.z+1.5,r:3.6,verde:1});
  BRASEIROS.forEach((q,i)=>{poe('braseiro',q.x,q.z,0,{},2.4);circ(q.x,q.z,.5,7,1.4);occ.push({...q,r:1});L.chamas.push({x:q.x,y:2.4+1.2,z:q.z,r:.3,h:.95,braseiro:i});L.luzes.push({x:q.x,y:3.9,z:q.z,r:3.6});});
  if(!arena){for(let k=0;k<6;k++)L.chamas.push({x:CORTINA.x+((k%2)*.16),y:2.4,z:CORTINA.z+(k/5-.5)*CORTINA.larg,r:.5,h:2.3,n:4,cortina:1});caixa(CORTINA.x,CORTINA.z,0,.35,CORTINA.larg/2+.2,3,5,{cortina:1});}
  if(arena){const z=V.z+V.R-.3;for(let k=0;k<8;k++)L.chamas.push({x:(k/7-.5)*6.4,y:L.heightAt(0,z),z:z+(k%2)*.2,r:.55,h:1.9,n:4,id:14});caixa(0,z+.3,0,3.6,.4,3,5);}
  // braseiros de parada, aos pares nas escadarias
  vias.forEach((t,i)=>{const n=Math.round((t.B.y-t.A.y)/.2),px=t.uz,pz=-t.ux,yaw=Math.atan2(t.ux,t.uz);
    for(let k=0;k<n;k++){const s=t.a+(k+.82)*(t.b-t.a)/n,x=t.A.x+t.ux*s,z=t.A.z+t.uz*s;poe('degrau',x,z,yaw,{larg:t.hw*2-.4},L.heightAt(x+t.ux*.1,z+t.uz*.1));}
    for(let s=t.a+.8;s<t.b;s+=2.4)for(const l of[-1,1]){const x=t.A.x+t.ux*s+px*l*(t.hw+.45),z=t.A.z+t.uz*s+pz*l*(t.hw+.45);if(PATIOS.every(p=>Math.hypot(x-p.x,z-p.z)>p.R+.5))poe('ameia',x,z,yaw+l*Math.PI/2,{len:2.4},alturaT(t,s));}
    if(i<2)for(const l of[-1,1]){const x=t.A.x+t.ux*(t.a+.1)+px*l*(t.hw+.7),z=t.A.z+t.uz*(t.a+.1)+pz*l*(t.hw+.7);poe('lanterna',x,z,yaw,{},t.A.y);circ(x,z,.34,7,1.6);occ.push({x,z,r:.7});L.luzes.push({x,y:t.A.y+1.1,z,r:2.6});}});
  // ---- muralhas em volta dos pátios; ao sul, só a ameia (a câmera fica livre)
  for(const p of PATIOS){const n=Math.round(TAU*(p.R+.4)/2.35);for(let k=0;k<n;k++){const a=(k+.5)/n*TAU,x=p.x+Math.sin(a)*(p.R+.35),z=p.z+Math.cos(a)*(p.R+.35),len=TAU*(p.R+.4)/n+.12;
      if(boca(x,z,.9)||PATIOS.some(q=>q!==p&&Math.hypot(x-q.x,z-q.z)<q.R+.5)||(p===V&&Math.abs(x)<5&&z<V.z))continue;
      if(Math.cos(a)<-.45){poe('ameia',x,z,a,{len},p.y);continue;}
      const h=p===T&&Math.cos(a)>.7?2.3:Math.cos(a)<0?1.7:rng.range(2.4,3);poe('muralha',x,z,a+Math.PI,{len,h},p.y);caixa(x+Math.sin(a)*.6,z+Math.cos(a)*.6,a,len/2,.55,h);}}
  // ---- jogo (antes do enfeite: o que se usa escolhe o lugar primeiro)
  const chao=(x,z,yaw=0)=>({x,z,yaw});
  if(arena){L.spawn=chao(0,V.z+6.5,Math.PI);L.exit=chao(0,V.z+8.5);L.pois.push({type:'shrine',x:V.x,z:V.z,r:V.R,main:true,core:{x:V.x,z:V.z},yaw:0});}
  else{
    L.spawn=chao(V.x,V.z-7.5,0);L.exit=chao(T.x,T.z+5.5,0);
    const guardas=p=>Array.from({length:9},(_,i)=>{const a=i/9*TAU+rng.range(-.3,.3),d=rng.range(2.8,p.R-2.8);return{x:p.x+Math.sin(a)*d,z:p.z+Math.cos(a)*d};});
    const poi=(p,type,main)=>{const yaw=Math.atan2(B.x-p.x,(p===B?V.z:B.z)-p.z),o={type,x:p.x,z:p.z,r:p.R+1,yaw,main,captain:{x:p.x+Math.sin(yaw)*2.5,z:p.z+Math.cos(yaw)*2.5},guards:guardas(p)};if(type==='shrine')o.core={x:p.x,z:p.z-3};L.pois.push(o);return o;};
    const pa=poi(A,'camp',true),pt=poi(T,'camp',true);poi(B,'shrine',true);const pv=poi(V,'camp',false);
    L.entries.push(chao(-9,3,1.57),chao(9,0,-1.57),chao(0,13,Math.PI),chao(-2,-7,0));
    const usado=[{...L.spawn,r:3},{...L.exit,r:3.5},{x:B.x,z:B.z-2.5,r:3}];
    const vaga=(p,d0,d1,r)=>{for(let t=0;t<500;t++){const a=rng.range(0,TAU),d=rng.range(d0,d1),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(Math.hypot(x-p.x,z-p.z)>p.R-.8||boca(x,z,.3)||!livre(x,z,r)||usado.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+r))continue;usado.push({x,z,r});occ.push({x,z,r});return{x,z,yaw:Math.atan2(p.x-x,p.z-z)};}return null;};
    for(const[p,poiJ]of[[V,pv],[A,pa],[T,pt]]){const q=vaga(p,p.R*.35,p.R-2.4,1.3);if(q){L.cages.push({...q,poi:poiJ});circ(q.x,q.z,.85,1,1.8);}}
    const achado=(p,type,ex={})=>{const q=vaga(p,2.5,p.R-1.6,.8);if(!q)return;L.loot.push({type,x:q.x,z:q.z,yaw:q.yaw,...ex});if(type!=='erva')circ(q.x,q.z,.42,1,1);};
    achado(B,'altar');achado(T,'bau');achado(A,'bau');achado(V,'flechas');achado(T,'flechas');achado(B,'erva');achado(A,'erva');achado(V,'erva');
    const NO={madeira:'lenha',pedra:'cantaria',ferro:'veio',seda:'fardo',erva:'erva'};for(let n=0;n<4;n++){const k=NO[yields[n%Math.max(1,yields.length)]];if(k)achado([V,B,A,T][n],k,{node:true});}
    // os dois escondidos: a armaria atrás do fogo e o porão atrás dos escombros
    for(const[x,z,yaw]of[[S.x+2.5,S.z,-1.57],[D.x-1.4,D.z,1.57]]){L.loot.push({type:'bau',x,z,yaw,escondido:1});circ(x,z,.42,1,1);occ.push({x,z,r:1});}
    occ.push({x:ESCOMBRO.x,z:ESCOMBRO.z,r:2.2});caixa(ESCOMBRO.x,ESCOMBRO.z,0,.45,ESCOMBRO.larg/2+.2,3,5,{escombro:1});
    for(const t of vias.slice(0,3))L.paths.push(Array.from({length:Math.max(9,Math.round(t.len))},(_,i)=>{const s=i/(Math.max(9,Math.round(t.len))-1)*t.len;return{x:t.A.x+t.ux*s,z:t.A.z+t.uz*s};}));
  }
  if(arena)L.paths.push(Array.from({length:12},(_,i)=>({x:0,z:V.z-6+i})));
  // pegadas: idas e vindas pelos pátios, de quem passou antes
  for(const t of vias.slice(0,3)){let x,z;const px=t.uz,pz=-t.ux,yaw=Math.atan2(t.ux,t.uz);for(let u=1,n=0;u<t.len-1;u+=.55,n++){if(u>t.a+.3&&u<t.b-.3)continue;const l=(n%2?.13:-.13)+Math.sin(u*.45)*.9;x=t.A.x+t.ux*u+px*l;z=t.A.z+t.uz*u+pz*l;L.passos.push([x,z,yaw+Math.sin(u)*.08]);}}
  PATIOS.slice(0,4).forEach((p,i)=>{let a=i*2.1;const R2=p.R*.55;for(let n=0;n<26;n++){a+=.55/R2;const l=R2+(n%2?.14:-.14)+Math.sin(n*.3);L.passos.push([p.x+Math.sin(a)*l,p.z+Math.cos(a)*l,a+1.57]);}});
  // ---- bordas vestidas (centro livre): vigas, colunas, entulho, árvores mortas, estandartes rasgados
  const RUBRO=0x9c2c24,CARMIM=0x6e1f2a,OSSO=0x8c7a58;
  PATIOS.slice(0,5).forEach((p,i)=>{const grande=i<4,borda=(quer,d0,d1,raio,faz)=>{for(let k=0,t=0;k<quer&&t<quer*60;t++){const a=rng.range(0,TAU),d=p.R-rng.range(d0,d1),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(boca(x,z,raio*.8)||!livre(x,z,raio)||Math.hypot(x-L.spawn.x,z-L.spawn.z)<2.6||(L.exit&&Math.hypot(x-L.exit.x,z-L.exit.z)<3))continue;faz(x,z,a,k);occ.push({x,z,r:raio});k++;}};
    let e=0;for(const a of[.5,-.5,1,-1,1.7,-1.7,2.4,-2.4]){if(e>=(grande?5:2))break;const x=p.x+Math.sin(a)*(p.R-.55),z=p.z+Math.cos(a)*(p.R-.55);if(boca(x,z,.6)||!livre(x,z,.8))continue;poe('mastro',x,z,0,{},p.y);circ(x,z,.2,7,3.6);occ.push({x,z,r:.7});L.estandartes.push({x:x+.06,y:p.y+3.02,z,cor:[RUBRO,CARMIM,OSSO,RUBRO][(e+i)%4],larg:.66,h:2.2});e++;}
    borda(i<2?1:grande?1:0,1.4,2,1.3,(x,z,a)=>{poe('carroca',x,z,a+1.57+rng.range(-.4,.4),{},p.y);caixa(x,z,a,1.2,.7,1.1,1);});
    borda(grande?3:1,.8,1.5,.8,(x,z,a)=>{poe('armadura',x,z,a+Math.PI+rng.range(-.35,.35),{},p.y);circ(x,z,.55,1,1.2);});
    borda(grande?3:1,.9,1.8,1.25,(x,z,a)=>{poe('viga',x,z,a+rng.range(-.5,.5),{len:rng.range(2.2,3.6)},p.y);caixa(x,z,a,1.1,.2,.5,1);});
    borda(grande?3:1,.7,1.6,1,(x,z)=>{poe('telhas',x,z,rng.range(0,6),{},p.y);circ(x,z,.6,1,.5);});
    borda(grande?2:0,.7,1.4,1,(x,z,a)=>{poe('caido',x,z,a+rng.range(-.3,.3),{},p.y);});
    borda(grande?2:1,.8,1.5,1,(x,z)=>{poe('coluna',x,z,rng.range(0,6),{h:rng.range(1.4,3.6)},p.y);circ(x,z,.34,7,2.5);});
    borda(grande?3:2,.6,1.5,.9,(x,z)=>{const s=rng.range(.7,1.1);poe('entulho',x,z,rng.range(0,6),{s},p.y);circ(x,z,.5*s,1,.6);});
    if(i<2)borda(2,1,1.8,.9,(x,z)=>{poe('lanterna',x,z,0,{},p.y);circ(x,z,.34,7,1.6);L.luzes.push({x,y:p.y+1.1,z,r:2.6});});});
  // atrás das muralhas: árvores queimadas e ruínas
  for(let k=0,t=0;k<80&&t<1500;t++){const x=rng.range(-46,46),z=rng.range(-46,42),f=L.desenho(x,z);if(f<2.2||f>13||!livre(x,z,1.6)||(Math.abs(x)<12&&z>36))continue;const tipo=rng.chance(.6)?'arvore':rng.chance(.5)?'coluna':'entulho';poe(tipo,x,z,rng.range(0,6),tipo==='arvore'?{h:rng.range(3,6.5)}:tipo==='coluna'?{h:rng.range(2,5)}:{s:rng.range(1.2,2.4)});occ.push({x,z,r:1.6});k++;}
  nav(L);
  const NN=Math.round(Math.sqrt(L.nav.length)),NH=NN/2;for(let j=0;j<NN;j++)for(let i=0;i<NN;i++)if(L.fora(i-NH+.5,j-NH+.5)>-.3)L.nav[j*NN+i]=1;
  L.revisa=()=>{const N=L.nav,vis=L.vis,Fila=new Int32Array(NN*NN);vis.fill(0);let h=0,t=0;const s0=Math.floor(L.spawn.z+NH)*NN+Math.floor(L.spawn.x+NH);vis[s0]=1;Fila[t++]=s0;
    while(h<t){const k=Fila[h++];for(const d of[1,-1,NN,-NN]){const q=k+d;if(q<0||q>=NN*NN||vis[q]||N[q])continue;vis[q]=1;Fila[t++]=q;}}};
  L.abreCortina=()=>{for(const c of L.colliders)if(c.cortina)c.m=0;for(let j=0;j<NN;j++)for(let i=0;i<NN;i++){const x=i-NH+.5,z=j-NH+.5;if(Math.abs(x-CORTINA.x)<1.6&&Math.abs(z-CORTINA.z)<2&&L.fora(x,z)<=-.3)L.nav[j*NN+i]=0;}L.revisa();};
  L.abreEscombro=()=>{for(const c of L.colliders)if(c.escombro)c.m=0;for(let j=0;j<NN;j++)for(let i=0;i<NN;i++){const x=i-NH+.5,z=j-NH+.5;if(Math.abs(x-ESCOMBRO.x)<1.6&&Math.abs(z-ESCOMBRO.z)<1.9&&L.fora(x,z)<=-.3)L.nav[j*NN+i]=0;}L.revisa();};
  L.revisa();
  // nada obrigatório fica preso atrás de um enfeite: o que o caminho não alcança muda para o ponto livre ao lado
  for(const q of[...L.cages,...L.loot.filter(l=>!l.escondido)]){if(L.reach(q.x,q.z,1.5))continue;let b=null,d=1e9;for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){const x=Math.floor(q.x+u)+.5,z=Math.floor(q.z+v)+.5,h=Math.hypot(x-q.x,z-q.z);if(h<d&&L.vis[Math.floor(z+NH)*NN+Math.floor(x+NH)]){d=h;b={x,z};}}
    if(!b)continue;for(const c of L.colliders)if(c.x===q.x&&c.z===q.z){c.x=b.x;c.z=b.z;}q.x=b.x;q.z=b.z;}
  return L;
}

// chão: textura de lajes e cinza (8 m por ladrilho), manchas largas por vértice e brasa só em alguns trechos
function terreno(L,p,low){
  const S=108,N=low?72:88,g=new THREE.PlaneGeometry(S,S,N,N).rotateX(-Math.PI/2),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,L.heightAt(pos.getX(i),pos.getZ(i))-.025);
  g.computeVertexNormals();const col=new Float32Array(pos.count*3),br=new Float32Array(pos.count),uv=g.attributes.uv,cinza=C(0xf2e8e0),clara=C(0xffffff),carvao=C(0x857674),terra=C(0x86685a),c=C(0),brasa=C(0xff7a30),verde=C(0x9ccc70),brasas=[],r=makeRng(L.seed^7);
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),f=L.desenho(x,z),m=Math.sin(x*.53+Math.sin(z*.37)*2.1)*Math.sin(z*.47-x*.19);
    uv.setXY(i,x/8+Math.sin(z*.21)*.11,z/8+Math.sin(x*.17)*.13);
    c.copy(f>.3?terra:cinza);if(m>.25)c.lerp(clara,suave(.25,.6,m));if(m<-.3)c.lerp(carvao,suave(-.3,-.65,m));
    br[i]=f<-.2?suave(-.08,-.5,m)+.12:0;if(br[i]>.5&&r.next()<.22)brasas.push(x+r.range(-.4,.4),y+.06,z+r.range(-.4,.4));
    let lu=0,vd=0;for(const l of L.luzes){const d=Math.hypot(x-l.x,z-l.z);if(d<l.r&&Math.abs(l.y-y)<(l.grande?9:3)){const k=(1-d/l.r)**2;if(l.verde)vd=Math.max(vd,k);else lu=Math.max(lu,k);}}
    if(vd)c.lerp(verde,Math.min(1,vd*1.4));if(lu)c.lerp(brasa,lu*p.brasa*.4);c.multiplyScalar(p.chao);col.set([c.r,c.g,c.b],i*3);}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('br',new THREE.BufferAttribute(br,1));
  const t=texturaChao(),mat=new THREE.MeshLambertMaterial({vertexColors:true,map:t.map,emissive:0xffffff,emissiveMap:t.luz,emissiveIntensity:.6+p.brasa*.7});
  mat.onBeforeCompile=sh=>{sh.vertexShader='attribute float br;varying float vBr;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBr=br;');sh.fragmentShader='varying float vBr;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vBr;');};
  mat.customProgramCacheKey=()=>'kuro-cinza-chao';
  return{g,brasas,mat,dispose(){g.dispose();mat.dispose();t.map.dispose();t.luz.dispose();}};
}

export function createCasteloWorld(G,o){
  const q=G.quality,scene=G.scene,low=q==='baixa',kind=o.kind==='arena'?'arena':'mission';
  getTextures(G.renderer);
  const L=layoutCastelo({kind,seed:o.seed>>>0,yields:G.run?.path?.yields||[]});
  const hora=horaDe(o.time,o.weather),p={...HORAS[hora]};p.solDir=new THREE.Vector3(...p.solDir).normalize();if(low){p.f-=14;p.n-=4;}
  const rng=makeRng((L.seed^0x51)>>>0),group=new THREE.Group();group.name='mundo';
  const hq0=Geo.hq;Geo.hq=false;
  const cells=new Map(),at=(x,z,longe)=>{const k=longe?'torre':Math.floor((x+100)/SET)+','+Math.floor((z+100)/SET);let c=cells.get(k);if(!c){c={g:new Geo(()=>rng.next()),d:new Geo(()=>rng.next()),longe};c.g.baseY=c.d.baseY=null;cells.set(k,c);}return c;};
  for(const e of L.pecas){const{g,d}=at(e.x,e.z,e.tipo==='tenshu'),T=e.tipo;for(const t of[g,d])t.push(e.x,e.y,e.z,e.yaw);
    if(T==='muralha')P.muralha(g,d,rng,e.o);else if(T==='ameia')P.ameia(g,d,rng,e.o);else if(T==='tenshu')P.tenshu(g,d,rng);else if(T==='viga')P.viga(g,d,rng,e.o);else if(T==='coluna')P.coluna(g,d,rng,e.o);else if(T==='entulho')P.entulho(g,d,rng,e.o);else if(T==='arvore')P.arvoreMorta(d,rng,e.o);else if(T==='braseiro')P.braseiro(g,d,rng);else if(T==='lanterna')P.lanterna(g,d,rng);else if(T==='portao')P.portao(g,d,rng);else if(T==='broto'){g.push(0,0,0,0,0,0,1.85);d.push(0,0,0,0,0,0,1.85);P.broto(g,d,rng);g.pop();d.pop();}else if(T==='mastro')P.mastro(g);else if(T==='degrau')P.degrau(g,rng,e.o.larg);else if(T==='armadura'){g.push(0,0,0,0,0,0,1.18);d.push(0,0,0,0,0,0,1.18);P.armadura(g,d,rng);g.pop();d.pop();}else if(T==='telhas')P.telhas(g,d,rng);else if(T==='carroca')P.carroca(g,d,rng);else if(T==='caido')P.estandarteCaido(g,d,rng);
    for(const t of[g,d])t.pop();}
  const solid=solidMaterial(false,q),perto=solidMaterial(false,q,true),geos=[],chunks=[],linhas=[];
  for(const{g,d,longe}of cells.values())for(const[o2,borda]of[[g,true],[d,false]]){if(!o2.i.length)continue;const geo=o2.build();geo.computeBoundingSphere();geos.push(geo);
    const m=new THREE.Mesh(geo,solid);m.castShadow=borda&&!longe;m.receiveShadow=true;group.add(m);chunks.push({m,s:geo.boundingSphere,sombra:borda&&!longe,ate:1e4,longe});
    if(borda&&!longe){const l=outline(geo,0x1c1216);linhas.push(l);group.add(l);chunks.push({m:l,s:geo.boundingSphere,ate:8});}}
  // a parede de escombros é uma peça à parte: some quando cai
  let parede=null;
  if(kind!=='arena'){const g=new Geo(()=>rng.next()),d=new Geo(()=>rng.next());g.baseY=d.baseY=null;for(const t of[g,d])t.push(ESCOMBRO.x,2.4,ESCOMBRO.z,0);P.escombro(g,d,rng,{larg:ESCOMBRO.larg});const ms=[];
    for(const t of[g,d]){t.pop();const geo=t.build();geo.computeBoundingSphere();geos.push(geo);const m=new THREE.Mesh(geo,solid);m.castShadow=m.receiveShadow=true;ms.push(m);group.add(m);}const l=outline(ms[0].geometry,0x1c1216);linhas.push(l);group.add(l);ms.push(l);parede={ms,inteira:true};}
  Geo.hq=hq0;
  const tr=terreno(L,p,low),pts=tr.brasas,chao=new THREE.Mesh(tr.g,tr.mat);chao.receiveShadow=true;group.add(chao);
  const pegadas=createPegadas(L.passos,L.heightAt),facho=createFacho(PATIOS[1].x,PATIOS[1].y,PATIOS[1].z+1.5);group.add(pegadas.mesh);if(kind!=='arena')group.add(facho.mesh);
  const ceu=createCeu(p),cinza=createCinza(low?250:520,p.cinza),brasas=createBrasas(pts,p.brasa),chamas=createChamas(L.chamas),linguas=createChamas((kind==='arena'?[]:FAIXAS).flatMap((f,i)=>Array.from({length:Math.round(f.w)},(_,k)=>{const u=(k+.5)/Math.round(f.w)*f.w-f.w/2,v=Math.sin(k*4.1+i)*f.d*.28,c=Math.cos(f.yaw),s=Math.sin(f.yaw),x=f.x+u*c+v*s,z=f.z-u*s+v*c;return{x,y:L.heightAt(x,z),z,r:.2,h:.42+.18*((k*5)%3)/2,n:2,id:0};}))),flags=createBandeiras([],L.estandartes,{rasgo:.16}),
    halos=createHalos(L.luzes.filter(l=>!l.verde),p.halo),faixas=(kind==='arena'?[]:FAIXAS).map(f=>({f,...createFaixa(f,L.heightAt)}));
  ceu.mesh.visible=!isoOn(G);group.add(ceu.mesh,cinza.mesh,brasas.mesh,chamas.mesh,linguas.mesh,...flags.objs,...halos.objs,...faixas.map(x=>x.mesh));
  const hemi=new THREE.HemisphereLight(p.hs,p.hg,p.ih),sun=new THREE.DirectionalLight(p.sol,p.isol);sun.castShadow=!low;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:70});group.add(hemi,sun,sun.target);
  const oldFog=scene.fog,oldBg=scene.background,oldFar=G.camera.far,FAR=p.f*1.3+10;
  scene.fog=new THREE.Fog(p.fog,p.n,p.f);scene.background=C(p.fog);G.camera.far=FAR;G.camera.updateProjectionMatrix();
  U.uRim.value.copy(C(p.night?0xffa070:p.sol)).multiplyScalar(p.night?.6:.45);U.uWet.value=0;U.uFire.value=0;
  setCharLight({...p,time:p.night?'entardecer':'dia',night:false,sun:C(p.sol),hs:C(p.hs)});if(p.night){CL.kFillC.value.multiplyScalar(1.3);CL.kRimC.value.multiplyScalar(1.3);CL.kFloor.value=.075;}
  G.lodFar=low?16:22;G.viewCut=kind==='arena'?1e4:p.f*.7;
  scene.add(group);
  const col=collision(L),out={x:0,z:0},V=new THREE.Vector3();
  function resolveCircle(x,z,r=.4){const a=col.resolveCircle(x,z,r);let px=a.x,pz=a.z;for(let k=0;k<3;k++){const f=L.fora(px,pz)+r*.5;if(f<=0)break;const e=.05,gx=L.fora(px+e,pz)-L.fora(px-e,pz),gz=L.fora(px,pz+e)-L.fora(px,pz-e),l=Math.hypot(gx,gz)||1;px-=gx/l*f;pz-=gz/l*f;}out.x=px;out.z=pz;return out;}
  const freeSpot=(x,z,max=6)=>{const serve=k=>{const N=Math.round(Math.sqrt(L.nav.length)),i=Math.floor(k.z+N/2)*N+Math.floor(k.x+N/2);return!!L.vis[i]&&!L.nav[i];};const k=col.freeSpot(x,z,max);return serve(k)?k:col.freeSpot(x,z,48);};
  // ---- braseiros: um golpe apaga; apagados os dois, a cortina cai
  const acesos=BRASEIROS.map(()=>true);let cortina=kind!=='arena';
  const diz=t=>{if(G.state==='play')G.ui?.toast?.(t);};
  function apaga(x,z,r){let n=0;BRASEIROS.forEach((b,i)=>{if(!acesos[i]||Math.hypot(x-b.x,z-b.z)>r+.8)return;acesos[i]=false;n++;L.chamas.forEach((f,j)=>{if(f.braseiro===i)chamas.liga(j,0);});V.set(b.x,3.6,b.z);G.fx.burst(V,0xb0a8a8,24);G.fx.dust(V,10);G.audio.sfx('pot_break',{pos:V,vol:.6,pitch:.6});});
    if(n&&cortina){if(acesos.every(a=>!a)){cortina=false;L.chamas.forEach((f,j)=>{if(f.cortina)chamas.liga(j,0);});L.abreCortina();diz('A cortina de fogo cedeu.');}else diz('Um braseiro apagado. Falta outro.');}return n;}
  // ---- a brisa acende as faixas
  const brisa={t:6,phase:'calma',acesa:0};let dano=0;
  const quebraEscombro=(x,z,r)=>{if(!parede?.inteira||Math.abs(x-ESCOMBRO.x)>r+.8||Math.abs(z-ESCOMBRO.z)>r+ESCOMBRO.larg/2)return false;parede.inteira=false;for(const m of parede.ms)m.visible=false;L.abreEscombro();V.set(ESCOMBRO.x,3.4,ESCOMBRO.z);G.fx.burst(V,0x9a9088,40);G.fx.dust(V,18);G.audio.sfx('pot_break',{pos:V,vol:.9,pitch:.5});diz('Os escombros cederam.');return true;};
  const Pr=G.projectiles;if(Pr&&!Pr._cinza){Pr._cinza=true;for(const k of['blast','fire']){const f=Pr[k]?.bind(Pr);if(f)Pr[k]=a=>{G.world?.quebraEscombro?.(a.x,a.z,a.r||1.3);return f(a);};}}
  function sopra(dt){brisa.t=(brisa.t+dt)%BRISA.ciclo;const antes=brisa.phase;brisa.phase=brisa.t<BRISA.aviso?'calma':brisa.t<BRISA.acende?'aviso':'acesa';
    if(antes!==brisa.phase&&brisa.phase==='aviso'){diz('A brisa atiça a cinza.');try{G.audio.sfx('yk_rise',{vol:.3,pitch:1.4});}catch(e){console.error(e);}}
    dano-=dt;if(brisa.phase!=='acesa'||dano>0)return;const pl=G.player;if(!pl?.alive||kind==='arena')return;
    for(const{f}of faixas){const dx=pl.pos.x-f.x,dz=pl.pos.z-f.z,c=Math.cos(f.yaw),s=Math.sin(f.yaw);if(Math.abs(dx*c-dz*s)<f.w/2&&Math.abs(dx*s+dz*c)<f.d/2){dano=.8;pl.takeHit({dmg:9,posture:6,from:null,dir:{x:0,z:0},kind:'fire',unblockable:true,small:true});break;}}}
  let cullT=0,tempo=0,av=0,fg=0;
  const w={kind,seed:o.seed,size:L.size,group,layout:L,spawn:L.spawn,exit:L.exit,pois:L.pois,sunDir:p.solDir,time:o.time||'entardecer',weather:o.weather||'limpo',regiao:'castelo',hora,
    boss:kind==='arena'?{x:PATIOS[0].x,z:PATIOS[0].z-4.5,yaw:0}:null,quebraEscombro,brisa,braseiros:acesos,apagaBraseiro:apaga,
    heightAt:L.heightAt,...col,resolveCircle,freeSpot,breakAt:(x,z,r)=>{const pl=G.player;if(pl?.state!=='attack'&&!pl?.atkHeavy)return 0;return apaga(x,z,r||1.2)+(pl.atkHeavy&&quebraEscombro(x,z,r||1.2)?1:0);},breakables:[],inTallGrass:()=>false,minimap:mapa(L),
    update(dt,focus){U.uT.value+=dt;tempo+=dt;if(G.camera.far!==FAR){G.camera.far=FAR;G.camera.updateProjectionMatrix();}col.tick(dt);if(G.state==='play')sopra(dt);
      const f=focus||G.camera.position,c=G.camera.position,d=p.solDir,h=G.renderer.domElement.height,heroi=focoHeroi(G,f),off=isoRecuo(G);scene.fog.near=p.n+off;scene.fog.far=p.f+off;
      ceu.u.uT.value=tempo;cinza.u.uT.value=tempo;cinza.u.uH.value=h;brasas.u.uT.value=tempo;brasas.u.uH.value=h;chamas.u.uT.value=tempo;linguas.u.uT.value=tempo;facho.u.uT.value=tempo;linguas.liga(0,fg);linguas.mesh.visible=fg>.02;flags.u.uT.value=tempo;flags.u.uW.value.set(1,.2,brisa.phase==='calma'?.16:.8);
      av+=((brisa.phase==='aviso'?1:0)-av)*Math.min(1,dt*8);fg+=((brisa.phase==='acesa'?1:0)-fg)*Math.min(1,dt*7);for(const x of faixas){x.u.uT.value=tempo;x.u.uAviso.value=av;x.u.uFogo.value=fg;x.mesh.visible=av>.02||fg>.02;}
      sun.target.position.set(f.x,f.y||0,f.z);sun.position.set(f.x+d.x*30,(f.y||0)+Math.max(.45,d.y)*30,f.z+d.z*30);
      cullT-=dt;if(cullT<=0){cullT=.2;for(const k of chunks){const s=k.s,dc=Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius;k.m.visible=k.longe||dc<Math.min(p.f,k.ate)+off;if(k.m.material===solid||k.m.material===perto){const w_=naFrente(s,c,heroi)?perto:solid;if(k.m.material!==w_)k.m.material=w_;}if(k.sombra)k.m.castShadow=Math.hypot(s.center.x-f.x,s.center.z-f.z)-s.radius<-3;}}},
    ground(){},setIso(on){ceu.mesh.visible=!on;},setTier(t){sun.castShadow=t!=='baixa';},
    dispose(){G.lodFar=G.viewCut=undefined;G.camera.far=oldFar;G.camera.updateProjectionMatrix();scene.remove(group);for(const g of geos)g.dispose();tr.dispose();pegadas.dispose();facho.dispose();for(const l of linhas){l.userData.geo?.dispose();l.material.dispose();}
      for(const x of[ceu,cinza,brasas,chamas,linguas,flags,halos,...faixas])x.dispose();sun.shadow.map?.dispose();group.clear();scene.fog=oldFog;scene.background=oldBg;}};
  w.update(0,new THREE.Vector3(L.spawn.x,L.heightAt(L.spawn.x,L.spawn.z),L.spawn.z));
  return w;
}

function mapa(L){
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),k=S/L.size,X=a=>(a+L.size/2)*k;
  x.fillStyle='#3a2c2e';x.fillRect(0,0,S,S);x.lineCap='round';
  for(const[cor,m]of[['#201618',1.6],['#b4a89c',0]]){x.fillStyle=x.strokeStyle=cor;for(const t of L.vias){x.lineWidth=(t.hw*2+m)*k;x.beginPath();x.moveTo(X(t.A.x),X(t.A.z));x.lineTo(X(t.B.x),X(t.B.z));x.stroke();}for(const p of L.patios){x.beginPath();x.arc(X(p.x),X(p.z),(p.R+m/2)*k,0,TAU);x.fill();}}
  x.fillStyle='#7cc444';x.beginPath();x.arc(X(L.broto.x),X(L.broto.z),3,0,TAU);x.fill();
  return c;
}
