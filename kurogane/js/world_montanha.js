// Mundo da Montanha Nevada: encosta em patamares ligados por escadarias. Mesmas consultas de world.js.
// Ligar: ver LIGAR_MONTANHA.md. Em createWorld, if(o.region==='montanha')return createMontanhaWorld(G,o);
import * as THREE from 'three';
import {clamp,makeRng} from './util.js';
import {collision} from './world.js';
import {nav} from './world_layout.js';
import {Geo} from './world_geo.js';
import {getTextures,solidMaterial,U} from './world_mat.js';
import {isoOn,isoRecuo,focoHeroi,naFrente} from './world_vista.js';
import {setCharLight,CL} from './world_charlight.js';
import {outline} from './agua_fx.js';
import * as P from './neve_pecas.js';
import {createCeu,createNeve,createRasteira,createBandeiras,createFumaca,createHalos,createPegadas} from './neve_fx.js';
const C=h=>new THREE.Color(h),SET=20,TAU=Math.PI*2,suave=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

export const HORAS={
  aurora:{zen:0x3d4a86,mid:0xb98fbd,hor:0xffc2b4,fog:0xc0aac8,monte:0x56608c,cume:0xffd9d8,aurora:1,sol:0xffc3a6,isol:1.9,solDir:[-.6,.3,-.55],hs:0xbcc4f0,hg:0x6f6478,ih:1.3,n:22,f:56,neve:420,halo:.45,fumaca:0xd9c9d6,night:false},
  nevasca:{zen:0x7d8aa3,mid:0x9eabbf,hor:0xbcc6d6,fog:0xa9b5c8,monte:0x6d7a95,cume:0xc3ccdb,nevasca:1,sol:0xdbe4f2,isol:1.05,solDir:[.3,.7,-.4],hs:0xd2dcee,hg:0x5c6070,ih:1.6,n:7,f:27,neve:1500,halo:.55,fumaca:0xc6cedc,night:false},
  lua:{zen:0x070f28,mid:0x16294f,hor:0x3a5480,fog:0x22365c,monte:0x0d1834,cume:0x6c86ba,sol:0xbcd2ff,isol:2.0,solDir:[.45,.5,-.6],hs:0x7f9ee0,hg:0x3a3a58,ih:1.9,n:18,f:48,neve:220,halo:.8,fumaca:0x5c6c94,night:true}};
export const horaDe=(time,weather)=>weather==='nevasca'||weather==='chuva'||weather==='neve'?'nevasca':time==='noite'?'lua':'aurora';
// rajada: ciclo de 35 s; 2 s de aviso e 6 s de empurrão
// e, logo depois dela, 8 s de calmaria (o vento para de todo: só então se atravessa o corredor do vento)
export const VENTO={ciclo:35,calmaria:8,aviso:27,rajada:29,fim:35};

// patamares (R ≥ 8,5 → praças de 17 m ou mais) e as escadarias que os ligam
const PRACAS=[{id:'vila',x:0,z:-27,R:10,y:0},{id:'templo',x:-21,z:-5,R:10,y:2.6},{id:'cascata',x:20,z:-4,R:9,y:2.6},{id:'torre',x:0,z:17,R:12,y:6.2}];
const LIGA=[[0,3,2.2],[0,1,1.9],[0,2,1.9],[1,3,1.9],[2,3,1.9]];
// escondidos: a gruta atrás do gelo (a oeste do templo) e o fim do corredor do vento (a leste da cascata)
const GRUTA={x:-35.5,z:-4,R:3.2,y:2.6},BEIRAL={x:35.5,z:-15,R:2.6,y:2.6};
const ATALHOS=[{A:{x:-27,z:-4.3,y:2.6},B:GRUTA,hw:1.5},{A:{x:23.5,z:-7,y:2.6},B:BEIRAL,hw:1.25}];
export const GELO={x:-31.7,z:-4.2,larg:3.4};
export const CORREDOR={ax:28.4,az:-10.4,bx:33.6,bz:-13.6,hw:1.6};

export function layoutMontanha({kind='mission',seed=1,yields=[]}){
  const rng=makeRng((seed^0x5E0)>>>0),arena=kind==='arena';
  const L={anchorR:8.5,estandartes:[],ok:true,kind,seed,size:100,props:[],colliders:[],trees:[],rocks:[],plants:[],fires:[],pois:[],ambient:[],paths:[],loot:[],cages:[],entries:[],bridges:[],pecas:[],bandeiras:[],chamines:[],luzes:[],solidos:[]};
  L.radius=()=>47;
  const via=(A,B,hw,a,b)=>{const dx=B.x-A.x,dz=B.z-A.z,len=Math.hypot(dx,dz);return{A,B,hw,len,ux:dx/len,uz:dz/len,a:a??A.R-.4,b:b??len-B.R+.4};};
  const trilhos=LIGA.map(([i,j,hw])=>via(PRACAS[i],PRACAS[j],hw));
  // a arena do topo fecha as escadarias; no resto, entram os atalhos escondidos
  const zonas=arena?[PRACAS[3]]:[...PRACAS,GRUTA,BEIRAL],vias=arena?[]:trilhos.concat(ATALHOS.map(a=>via(a.A,a.B,a.hw,0,Math.hypot(a.B.x-a.A.x,a.B.z-a.A.z))));
  // degraus da escadaria: altura ao longo do trilho, fora das praças
  const alturaT=(T,s)=>{const n=Math.round((T.B.y-T.A.y)/.2);if(!n)return T.A.y;const t=clamp((s-T.a)/(T.b-T.a),0,.9999),k=Math.floor(t*n),f=t*n-k;return T.A.y+(T.B.y-T.A.y)*(k+suave(.7,1,f))/n;};
  const chao4=(x,z,fn,pz,tr)=>{for(const p of pz){const d=Math.hypot(x-p.x,z-p.z)-p.R;fn(d,p.y,z-p.z);}for(const T of tr){const rx=x-T.A.x,rz=z-T.A.z,s=clamp(rx*T.ux+rz*T.uz,T.a,T.b),d=Math.hypot(rx-T.ux*s,rz-T.uz*s)-T.hw;fn(d,alturaT(T,s),rz-T.uz*s);}};
  const todas=[...PRACAS,GRUTA,BEIRAL],todasV=trilhos.concat(ATALHOS.map(a=>via(a.A,a.B,a.hw,0,Math.hypot(a.B.x-a.A.x,a.B.z-a.A.z))));
  const regioes=(x,z,fn)=>chao4(x,z,fn,todas,todasV);
  // distância até o chão pisável (negativa = dentro)
  L.fora=(x,z)=>{let m=1e9;chao4(x,z,d=>{if(d<m)m=d;},zonas,vias);return m;};
  // o desenho (chão e vestimenta) considera sempre a encosta inteira
  const desenho=(x,z)=>{let m=1e9;regioes(x,z,d=>{if(d<m)m=d;});return m;};L.desenho=desenho;
  L.heightAt=(x,z)=>{let m=1e9,y=0,soma=0,peso=0;regioes(x,z,(d,h,dz)=>{if(d<m){m=d;y=h;}
      const k=Math.exp(-Math.max(d,0)*1.3);if(k<1e-5)return;const sobe=suave(-4,3,dz),o=Math.max(d,0);// barranco sobe ao norte; desce para o sul (a câmera fica livre)
      soma+=k*(h+(-Math.min(o*.9,3.4))*(1-sobe)+Math.min(o*.62,3.6)*sobe);peso+=k;});
    if(m<=0)return y;const v=peso>0?soma/peso:y,ond=Math.sin(x*.41+z*.23)*.32+Math.sin(x*.13-z*.37)*.45;return y+(v+ond-y)*suave(0,.9,m);};
  L.ground=L.heightAt;L.tallAt=()=>0;L.watD=()=>0;L.trilhos=trilhos;L.vias=todasV;L.pracas=PRACAS;L.zonas=todas;
  const circ=(x,z,r,m=7,h=2.4)=>{const y=L.heightAt(x,z);L.colliders.push({t:0,x,z,r,y0:y-2,y1:y+h,m,k:'pedra'});};
  const caixa=(x,z,yaw,hw,hd,h,m=7)=>{const y=L.heightAt(x,z);L.colliders.push({t:1,x,z,hw,hd,c:Math.cos(yaw),s:Math.sin(yaw),y0:y-2,y1:y+h,m,k:'pedra'});};
  const poe=(tipo,x,z,yaw=0,o={},y)=>{L.pecas.push({tipo,x,z,yaw,o,y:y??L.heightAt(x,z)});};
  const [V,T,Q,Tw]=PRACAS,occ=[];const livre=(x,z,r)=>occ.every(q=>Math.hypot(q.x-x,q.z-z)>q.r+r);
  // ---- marcos
  const torre={x:Tw.x-6.2,z:Tw.z+7.2};poe('torre',torre.x,torre.z,2.45,{},Tw.y);for(const a of[0,1,2,3])circ(torre.x+Math.sin(2.45+a*1.571+.785)*2.1,torre.z+Math.cos(2.45+a*1.571+.785)*2.1,.32,7,7);occ.push({...torre,r:3.4});L.torre=torre;
  L.luzes.push({x:torre.x+Math.sin(2.45)*1.62,z:torre.z+Math.cos(2.45)*1.62,y:Tw.y+P.TORRE.luz,grande:1,r:5});
  const tp={x:T.x-3.2,z:T.z+7.4},ty=Math.atan2(T.x-tp.x,T.z-tp.z);poe('templo',tp.x,tp.z,ty,{},T.y);caixa(tp.x,tp.z,ty,3.7,2.7,5);occ.push({...tp,r:5.4});L.luzes.push({x:tp.x+Math.sin(ty)*.4,z:tp.z+Math.cos(ty)*.4,y:T.y+1.2,r:3.5});
  const cp={x:Q.x+6.4,z:Q.z+6.2},cy=Math.atan2(Q.x-cp.x,Q.z-cp.z);poe('cascata',cp.x,cp.z,cy,{},Q.y);caixa(cp.x,cp.z,cy,4.5,1.1,7);occ.push({...cp,r:4.6});
  for(const[a,dist,W,aceso]of[[-1.25,11.8,3.8,1],[1.2,12,3.4,1],[-2.25,12.4,3.2,0],[2.2,12.4,3.6,1],[3.05,13,3,1]]){const x=V.x+Math.sin(a)*dist,z=V.z+Math.cos(a)*dist;if(L.fora(x,z)<1.2)continue;const yaw=Math.atan2(V.x-x,V.z-z),y=V.y-.02;
    poe('cabana',x,z,yaw,{W,D:2.9,aceso},y);caixa(x,z,yaw,W/2+.2,1.7,3.6);occ.push({x,z,r:2.8});const c=Math.cos(yaw),s=Math.sin(yaw),lx=W*.3,lz=-.65;if(aceso){L.chamines.push({x:x+lx*c+lz*s,y:y+3.9,z:z-lx*s+lz*c});L.luzes.push({x:x+W*.24*c+1.6*s,y:y+1.1,z:z-W*.24*s+1.6*c,r:3});}}
  // ---- escadarias: degraus, lanternas de pedra aos pares e bandeirolas
  trilhos.forEach((t,i)=>{const n=Math.round((t.B.y-t.A.y)/.2),passo=(t.b-t.a)/Math.max(n,1),yaw=Math.atan2(t.ux,t.uz),px=t.uz,pz=-t.ux;
    for(let k=0;k<n;k++){const s=t.a+(k+.82)*passo,x=t.A.x+t.ux*s,z=t.A.z+t.uz*s;poe('degrau',x,z,yaw,{larg:t.hw*2-.5},L.heightAt(x+t.ux*.1,z+t.uz*.1));}
    for(let s=t.a+1.2,k=0;s<t.b-.5;s+=i?5.6:3.8,k++)for(const lado of i?[k%2?1:-1]:[-1,1]){const x=t.A.x+t.ux*s+px*lado*(t.hw+.45),z=t.A.z+t.uz*s+pz*lado*(t.hw+.45);if(!livre(x,z,.5))continue;const y=alturaT(t,s),aceso=i===0||k%3!==1?1:0;poe('toro',x,z,yaw,{aceso},y);circ(x,z,.34,7,1.6);occ.push({x,z,r:.6});if(aceso)L.luzes.push({x,y:y+1.1,z,r:2.6});}
    if(i!==0){const s=(t.a+t.b)/2,w=t.hw+1.3,a=[t.A.x+t.ux*(s-1.6)+px*w,0,t.A.z+t.uz*(s-1.6)+pz*w],b=[t.A.x+t.ux*(s+1.6)-px*w,0,t.A.z+t.uz*(s+1.6)-pz*w];const y=alturaT(t,s)+3.5;for(const q of[a,b]){const g=L.heightAt(q[0],q[2]);poe('mastro',q[0],q[2],0,{h:y-g},g);q[1]=y-.05;}L.bandeiras.push([a,b]);}});
  // ---- praças: cordas e estandartes, e as bordas cheias (o centro fica livre para lutar)
  const INDIGO=0x4660c4,RUBRO=0xd0422e;
  const boca=(x,z,m)=>todasV.some(t=>{const rx=x-t.A.x,rz=z-t.A.z,s=clamp(rx*t.ux+rz*t.uz,0,t.len);return Math.hypot(rx-t.ux*s,rz-t.uz*s)<t.hw+m;});
  const flamula=(x,z,y,cor)=>{poe('estandarte',x,z,0,{},y);circ(x,z,.2,7,3.5);occ.push({x,z,r:.7});L.estandartes.push({x,y:y+3.05,z,cor});};
  PRACAS.forEach((p,i)=>{const A=[[1.15,2.55],[-2.3,-1.05]][i%2].map(a=>[p.x+Math.sin(a)*(p.R-.3),p.y+3.3,p.z+Math.cos(a)*(p.R-.3)]);
    for(const q of A){poe('mastro',q[0],q[2],0,{h:3.35},p.y);circ(q[0],q[2],.2,7,3.5);occ.push({x:q[0],z:q[2],r:.5});}L.bandeiras.push([A[0],A[1]]);
    let e=0;for(const a of[.6,-.6,.95,-.95,1.45,-1.45,2.1,-2.1]){if(e>=4)break;const x=p.x+Math.sin(a)*(p.R-.45),z=p.z+Math.cos(a)*(p.R-.45);if(boca(x,z,.7)||!livre(x,z,.8))continue;flamula(x,z,p.y,(e+i)%2?RUBRO:INDIGO);e++;}
    const n=Math.round(TAU*p.R/1.95);for(let k=0;k<n;k++){const a=(k+.5)/n*TAU,x=p.x+Math.sin(a)*(p.R+.12),z=p.z+Math.cos(a)*(p.R+.12);if(boca(x,z,.9)||!livre(x,z,.6))continue;
      if(Math.cos(a)<-.15)poe('parapeito',x,z,a,{len:1.7},p.y);else if(rng.chance(.5))poe('monte',x+Math.sin(a)*.5,z+Math.cos(a)*.5,0,{s:rng.range(.6,1.1)},p.y);}
    // anel de borda: rochas, tocos, lenha, cercas, lanternas, capim
    const borda=(quer,d0,d1,raio,faz)=>{for(let k=0,t=0;k<quer&&t<quer*30;t++){const a=rng.range(0,TAU),d=p.R-rng.range(d0,d1),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(boca(x,z,raio+.25)||!livre(x,z,raio))continue;faz(x,z,a);occ.push({x,z,r:raio});k++;}};
    borda(3,.9,1.6,1.15,(x,z,a)=>{poe('cerca',x,z,a,{len:2.2},p.y);caixa(x,z,a,1.15,.14,1.1,5);});
    borda(3,1,2,1,(x,z)=>{const s=rng.range(.5,.85);poe('rocha',x,z,0,{s},p.y);circ(x,z,s*.95,7,1.5);});
    borda(2,.8,1.3,.8,(x,z,a)=>{poe('toro',x,z,a,{aceso:1},p.y);circ(x,z,.34,7,1.6);L.luzes.push({x,y:p.y+1.1,z,r:2.8});});
    borda(3,.9,2.2,.55,(x,z)=>{const s=rng.range(.75,1.15);poe('toco',x,z,rng.range(0,6),{s},p.y);circ(x,z,.34*s,1,.6);});
    borda(2,.9,1.6,.75,(x,z,a)=>{poe('lenha',x,z,a,{},p.y);caixa(x,z,a,.42,.34,.7,1);});
    if(i===0)borda(3,.6,1.2,.5,(x,z)=>{poe('barril',x,z,0,{},p.y);circ(x,z,.33,1,.8);});
    borda(12,.2,1.4,.35,(x,z)=>poe('capim',x,z,rng.range(0,6),{},p.y));});
  // ---- vestido de perto: pinheiros, pedras e montes em toda a volta, do barranco para fora
  const planta=(tipo,n,d0,d1,r,o,solido)=>{for(let k=0,t=0;k<n&&t<n*14;t++){const x=rng.range(-46,46),z=rng.range(-46,46),f=desenho(x,z);if(f<d0||f>d1||Math.hypot(x,z)>50||!livre(x,z,r))continue;const q=o(f);poe(tipo,x,z,rng.range(0,6),q,L.heightAt(x,z)-.15);occ.push({x,z,r});if(solido&&f<2)circ(x,z,solido,7,4);k++;}};
  planta('pinheiro',130,1,4.5,1.15,()=>({h:rng.range(2.6,5)}),.45);planta('pinheiro',170,4.5,13,1.5,()=>({h:rng.range(4,6.8),longe:true}));
  planta('rocha',44,.9,6,1.2,()=>({s:rng.range(.7,1.7),alto:rng.range(.8,1.5)}),.9);planta('monte',130,.5,5,.7,()=>({s:rng.range(.5,1.5)}));planta('capim',60,.3,3,.4,()=>({}));
  // ---- escondidos: parapeitos no corredor, cordas marcando o vento e a gruta
  for(const t of todasV.slice(trilhos.length))for(let s=1.2;s<t.len-1;s+=1.75)for(const l of[-1,1]){const x=t.A.x+t.ux*s+t.uz*l*(t.hw+.12),z=t.A.z+t.uz*s-t.ux*l*(t.hw+.12);if(L.zonas.every(p=>Math.hypot(x-p.x,z-p.z)>p.R+.3))poe('parapeito',x,z,Math.atan2(t.ux,t.uz)+Math.PI/2,{len:1.6},2.6);}
  for(const[x,z]of[[CORREDOR.ax,CORREDOR.az],[(CORREDOR.ax+CORREDOR.bx)/2,(CORREDOR.az+CORREDOR.bz)/2]]){const a=[x+.79,5.5,z+1.28],b=[x-.79,5.5,z-1.28];for(const q of[a,b])poe('mastro',q[0],q[2],0,{h:2.9},2.6);L.bandeiras.push([a,b]);}
  flamula(GELO.x+.9,GELO.z+2.1,2.6,INDIGO);flamula(23.6,-11.2,2.6,RUBRO);
  // ---- arena: cordas fechando a boca das escadarias
  if(arena)for(const t of trilhos)if(t.B===Tw){const x=t.B.x-t.ux*(t.B.R+.25),z=t.B.z-t.uz*(t.B.R+.25),w=t.hw+.5,a=[x+t.uz*w,Tw.y+1.3,z-t.ux*w],b=[x-t.uz*w,Tw.y+1.3,z+t.ux*w];for(const q of[a,b])poe('mastro',q[0],q[2],0,{h:1.35},Tw.y);L.bandeiras.push([a,b]);}
  // ---- jogo: entradas, chegada, portal, praças com nome, jaulas, achados
  const chao=(x,z,yaw=0)=>({x,z,yaw});
  const beira=(p,a,d)=>chao(p.x+Math.sin(a)*d,p.z+Math.cos(a)*d,a);
  if(arena){L.spawn=chao(Tw.x,Tw.z-8.5);L.exit=chao(Tw.x,Tw.z+8);L.pois.push({type:'shrine',x:Tw.x,z:Tw.z,r:Tw.R,main:true,core:{x:Tw.x,z:Tw.z},yaw:0});}
  else{
    for(const t of trilhos.slice(0,3))for(const l of[-1,1]){const x=t.A.x+t.ux*(t.a+.2)+t.uz*l*(t.hw+.7),z=t.A.z+t.uz*(t.a+.2)-t.ux*l*(t.hw+.7);flamula(x,z,t.A.y,t===trilhos[0]?RUBRO:INDIGO);}
    L.spawn=chao(V.x,V.z-6.5,0);L.exit=chao(Tw.x+1.5,Tw.z+8.6,0);poe('portico',L.exit.x,L.exit.z,0,{},Tw.y);for(const s of[-1,1])circ(L.exit.x+s*2.45,L.exit.z,.3,1,4);
    const guardas=p=>Array.from({length:9},(_,i)=>{const a=i/9*TAU+rng.range(-.3,.3),d=rng.range(2.6,p.R-2.4);return{x:p.x+Math.sin(a)*d,z:p.z+Math.cos(a)*d};});
    const poi=(p,type,main)=>{const yaw=Math.atan2(V.x-p.x,V.z-p.z),o={type,x:p.x,z:p.z,r:p.R+1,yaw,main,captain:{x:p.x+Math.sin(yaw)*2.5,z:p.z+Math.cos(yaw)*2.5},guards:guardas(p)};if(type==='shrine')o.core={x:p.x,z:p.z};L.pois.push(o);return o;};
    const pq=poi(Q,'camp',true),pt=poi(Tw,'camp',true);poi(T,'shrine',true);const pv=poi(V,'camp',false);void pt;
    for(const t of trilhos)if(t.A===T||t.B===T){const k=t.A===T?1:-1,a=Math.atan2(t.ux*k,t.uz*k);L.entries.push({...beira(T,a,T.R-1.2),yaw:a+Math.PI});}
    L.entries.push({...beira(T,-1.9,T.R-1.6),yaw:1.24});
    const usado=[{...L.spawn,r:3},{...L.exit,r:3.5},{x:T.x,z:T.z,r:3.2}];
    const vaga=(p,d0,d1,r)=>{for(let t=0;t<400;t++){const a=rng.range(0,TAU),d=rng.range(d0,d1),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(Math.hypot(x-p.x,z-p.z)>p.R-.8||!livre(x,z,r)||usado.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+r))continue;usado.push({x,z,r});return{x,z,yaw:Math.atan2(p.x-x,p.z-z)};}return null;};
    for(const[p,poiJ]of[[V,pv],[Q,pq],[Tw,pt]]){const q=vaga(p,p.R*.35,p.R-2.6,1.3);if(q){L.cages.push({...q,poi:poiJ});circ(q.x,q.z,.85,1,1.8);}}
    const achado=(p,type,ex={})=>{const q=vaga(p,2.5,p.R-1.6,.8);if(!q)return;L.loot.push({type,x:q.x,z:q.z,yaw:q.yaw,...ex});if(type!=='erva')circ(q.x,q.z,.42,1,1);};
    achado(T,'altar');achado(Tw,'bau');achado(Q,'bau');achado(V,'flechas');achado(Tw,'flechas');achado(T,'erva');achado(Q,'erva');achado(V,'erva');
    const NO={madeira:'lenha',pedra:'cantaria',ferro:'veio',seda:'fardo',erva:'erva'};for(let n=0;n<4;n++){const k=NO[yields[n%Math.max(1,yields.length)]];if(k)achado([V,T,Q,Tw][n],k,{node:true});}
    // os dois escondidos
    for(const[p,type]of[[GRUTA,'bau'],[BEIRAL,'bau']]){L.loot.push({type,x:p.x,z:p.z,yaw:p===GRUTA?1.57:-.9,escondido:1});circ(p.x,p.z,.42,1,1);}
    L.colliders.push({t:1,x:GELO.x,z:GELO.z,hw:.4,hd:GELO.larg/2,c:1,s:0,y0:0,y1:5,m:5,k:'gelo',gelo:1});
  }
  for(const t of vias.slice(0,trilhos.length))L.paths.push(Array.from({length:Math.max(9,Math.round(t.len))},(_,i)=>{const s=i/(Math.max(9,Math.round(t.len))-1)*t.len;return{x:t.A.x+t.ux*s,z:t.A.z+t.uz*s};}));
  if(arena)L.paths.push(Array.from({length:12},(_,i)=>({x:Tw.x,z:Tw.z-8+i})));
  nav(L);
  // fora do chão pisável não há caminho; o que é alcançável se recalcula (também quando o gelo quebra)
  const NN=Math.round(Math.sqrt(L.nav.length)),NH=NN/2;
  for(let j=0;j<NN;j++)for(let i=0;i<NN;i++)if(L.fora(i-NH+.5,j-NH+.5)>-.3)L.nav[j*NN+i]=1;
  L.revisa=()=>{const B=L.nav,vis=L.vis,Fila=new Int32Array(NN*NN);vis.fill(0);let h=0,t=0;const s0=Math.floor(L.spawn.z+NH)*NN+Math.floor(L.spawn.x+NH);vis[s0]=1;Fila[t++]=s0;
    while(h<t){const k=Fila[h++];for(const d of[1,-1,NN,-NN]){const q=k+d;if(q<0||q>=NN*NN||vis[q]||B[q])continue;vis[q]=1;Fila[t++]=q;}}};
  L.abreGelo=()=>{for(const c of L.colliders)if(c.gelo)c.m=0;for(let j=0;j<NN;j++)for(let i=0;i<NN;i++){const x=i-NH+.5,z=j-NH+.5;if(Math.hypot(x-GELO.x,z-GELO.z)<3&&L.fora(x,z)<=-.3&&L.colliders.every(c=>!(c.m&1)||(c.t?Math.abs(x-c.x)>c.hw+.5||Math.abs(z-c.z)>c.hd+.5:Math.hypot(x-c.x,z-c.z)>c.r+.6)))L.nav[j*NN+i]=0;}L.revisa();};
  L.revisa();
  // nada obrigatório fica preso atrás de um enfeite: o que o caminho não alcança muda para o ponto livre ao lado
  for(const q of[...L.cages,...L.loot.filter(l=>!l.escondido)]){if(L.reach(q.x,q.z,1.5))continue;let b=null,d=1e9;for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){const x=Math.floor(q.x+u)+.5,z=Math.floor(q.z+v)+.5,h=Math.hypot(x-q.x,z-q.z);if(h<d&&L.vis[Math.floor(z+NH)*NN+Math.floor(x+NH)]){d=h;b={x,z};}}
    if(!b)continue;for(const c of L.colliders)if(c.x===q.x&&c.z===q.z){c.x=b.x;c.z=b.z;}q.x=b.x;q.z=b.z;}
  return L;
}

// chão: neve com sombra azul nos barrancos, pedra onde é íngreme, trilha pisada e o âmbar das lanternas pintado
function terreno(L,low){
  const S=104,N=low?100:140,g=new THREE.PlaneGeometry(S,S,N,N).rotateX(-Math.PI/2),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,L.heightAt(pos.getX(i),pos.getZ(i))-.025);
  g.computeVertexNormals();const nor=g.attributes.normal,col=new Float32Array(pos.count*3),branco=C(0xeef3fd),sombra=C(0xaab9da),pisado=C(0xcfdaf0),trilha=C(0x97a0bc),pedra=C(0x6a7084),c=C(0),ambar=C(0xffa04a);
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),f=L.desenho(x,z),ny=nor.getY(i),r=Math.sin(x*1.3+Math.sin(z*.9)*1.7)*Math.sin(z*1.1-x*.4);
    c.copy(branco);if(r>.35)c.lerp(sombra,.35);if(f>.2)c.lerp(sombra,clamp((1-ny)*2.2));if(f<-.3){const p=Math.sin(x*2.1+z*.7)+Math.sin(z*2.7-x*1.3);c.lerp(pisado,clamp(.3+p*.4));
      // trilha batida: pelo meio das escadarias e em anel junto à borda das praças
      let t=9;for(const v of L.vias){const rx=x-v.A.x,rz=z-v.A.z,u=clamp(rx*v.ux+rz*v.uz,0,v.len);t=Math.min(t,Math.hypot(rx-v.ux*u,rz-v.uz*u));}for(const q of L.pracas)t=Math.min(t,Math.abs(Math.hypot(x-q.x,z-q.z)-(q.R-2.7)));
      if(t<1.1)c.lerp(trilha,(1-suave(.5,1.1,t))*(.55+.3*clamp(p)));}
    if(f>.3&&ny<.74)c.lerp(pedra,suave(.74,.6,ny));
    let q=0;for(const l of L.luzes){const d=Math.hypot(x-l.x,z-l.z);if(d<l.r&&Math.abs(l.y-pos.getY(i))<(l.grande?9:2.4))q=Math.max(q,(1-d/l.r)**2);}if(q)c.lerp(ambar,q*.5);
    col.set([c.r,c.g,c.b],i*3);}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));return g;
}

export function createMontanhaWorld(G,o){
  const q=G.quality,scene=G.scene,low=q==='baixa',kind=o.kind==='arena'?'arena':'mission';
  getTextures(G.renderer);
  const L=layoutMontanha({kind,seed:o.seed>>>0,yields:G.run?.path?.yields||[]});
  const hora=horaDe(o.time,o.weather),p={...HORAS[hora]};p.solDir=new THREE.Vector3(...p.solDir).normalize();if(low){p.f-=p.nevasca?3:8;p.neve>>=1;}
  const rng=makeRng((L.seed^0x91)>>>0),group=new THREE.Group();group.name='mundo';
  const hq0=Geo.hq;Geo.hq=false;
  const cells=new Map(),at=(x,z)=>{const k=Math.floor((x+100)/SET)+','+Math.floor((z+100)/SET);let c=cells.get(k);if(!c){c={g:new Geo(()=>rng.next()),d:new Geo(()=>rng.next())};c.g.baseY=c.d.baseY=null;cells.set(k,c);}return c;};
  for(const e of L.pecas){const{g,d}=at(e.x,e.z);
    // o que está longe do caminho vai sem contorno; baixa qualidade pula o enfeite miúdo
    if(low&&e.tipo==='capim')continue;const longe=e.o.longe,a=longe?d:g;
    for(const t of[g,d])t.push(e.x,e.y,e.z,e.yaw);
    if(e.tipo==='pinheiro')P.pinheiro(a,rng,e.o);else if(e.tipo==='rocha')P.rocha(g,rng,e.o);else if(e.tipo==='toro')P.toro(g,d,rng,e.o);else if(e.tipo==='cabana')P.cabana(g,d,rng,e.o);else if(e.tipo==='torre')P.torre(g,d,rng);else if(e.tipo==='templo')P.templo(g,d,rng);else if(e.tipo==='cascata')P.cascata(g,d,rng);else if(e.tipo==='parapeito')P.parapeito(g,d,rng,e.o.len);else if(e.tipo==='degrau')P.degrau(g,rng,e.o.larg);else if(e.tipo==='mastro')P.mastro(g,e.o.h);else if(e.tipo==='monte')P.monte(d,rng,e.o);else if(e.tipo==='capim')P.capim(d,rng);else if(e.tipo==='barril')P.barril(g,rng);else if(e.tipo==='toco')P.toco(g,d,rng,e.o);else if(e.tipo==='cerca')P.cerca(g,d,rng,e.o);else if(e.tipo==='lenha')P.lenha(d,rng,0,0);else if(e.tipo==='estandarte')P.estandarte(g);else if(e.tipo==='portico')P.portico(g,d,rng);
    for(const t of[g,d])t.pop();}
  const solid=solidMaterial(false,q),perto=solidMaterial(false,q,true),geos=[],chunks=[],linhas=[];
  for(const{g,d}of cells.values())for(const[o2,borda]of[[g,true],[d,false]]){if(!o2.i.length)continue;const geo=o2.build();geo.computeBoundingSphere();geos.push(geo);
    const m=new THREE.Mesh(geo,solid);m.castShadow=borda;m.receiveShadow=true;group.add(m);chunks.push({m,s:geo.boundingSphere,ate:1e4,sombra:borda});
    if(borda){const l=outline(geo,0x16203a);linhas.push(l);group.add(l);chunks.push({m:l,s:geo.boundingSphere,ate:13});}}
  Geo.hq=hq0;
  const tg=terreno(L,low),tm=new THREE.MeshLambertMaterial({vertexColors:true}),chao=new THREE.Mesh(tg,tm);chao.receiveShadow=true;group.add(chao);
  const ceu=createCeu(p),flocos=createNeve(p.neve),rasteira=createRasteira(low?50:110,L.heightAt),flags=createBandeiras(L.bandeiras,L.estandartes,o.kind==='arena'?{perto:5.5}:{}),fumo=createFumaca(L.chamines,p.fumaca),
    halos=createHalos(L.luzes,p.halo),pegadas=low?null:createPegadas(80);
  if(G.settings?.cameraMode==='iso30')ceu.mesh.visible=false;
  group.add(ceu.mesh,flocos.mesh,rasteira.mesh,...flags.objs,fumo.mesh,...halos.objs);if(pegadas)group.add(pegadas.mesh);
  const hemi=new THREE.HemisphereLight(p.hs,p.hg,p.ih),sun=new THREE.DirectionalLight(p.sol,p.isol);sun.castShadow=!low;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:70});group.add(hemi,sun,sun.target);
  const oldFog=scene.fog,oldBg=scene.background,oldFar=G.camera.far,FAR=p.f*1.38+10,CUT=p.f+1;
  scene.fog=new THREE.Fog(p.fog,p.n,p.f);scene.background=C(p.fog);G.camera.far=FAR;G.camera.updateProjectionMatrix();
  U.uRim.value.copy(C(p.night?0xa8c8ff:p.sol)).multiplyScalar(p.night?.75:.42);U.uWet.value=0;U.uFire.value=0;
  setCharLight({...p,time:p.night?'entardecer':'dia',night:false,sun:C(p.sol),hs:C(p.hs)});
  if(p.night){CL.kFillC.value.multiplyScalar(1.3);CL.kRimC.value.multiplyScalar(1.45);CL.kFloor.value=.075;}// o luar recorta Ren
  G.lodFar=Math.min(low?15:18,p.n+8);G.viewCut=kind==='arena'?1e4:CUT;
  scene.add(group);
  // ---- consultas: além dos colisores, ninguém sai do chão pisável (nem com o vento)
  const col=collision(L),out={x:0,z:0};
  function resolveCircle(x,z,r=.4){let a=col.resolveCircle(x,z,r),px=a.x,pz=a.z;
    for(let k=0;k<3;k++){const f=L.fora(px,pz)+r*.5;if(f<=0)break;const e=.05,gx=L.fora(px+e,pz)-L.fora(px-e,pz),gz=L.fora(px,pz+e)-L.fora(px,pz-e),l=Math.hypot(gx,gz)||1;px-=gx/l*f;pz-=gz/l*f;}
    out.x=px;out.z=pz;return out;}
  // ---- gelo que fecha a gruta: golpe pesado (p.atkHeavy), explosão ou fogo
  let gelo=null;
  if(kind!=='arena'){const g=new Geo(()=>rng.next());g.baseY=null;g.push(GELO.x,2.6,GELO.z,Math.PI/2);P.paredeGelo(g,rng,GELO.larg);g.pop();const geo=g.build();geo.computeBoundingSphere();geos.push(geo);
    const m=new THREE.Mesh(geo,solid);m.castShadow=m.receiveShadow=true;const l=outline(geo,0x2a4a70);linhas.push(l);group.add(m,l);gelo={m,l,inteiro:true};}
  const quebraGelo=(x,z,r)=>{if(!gelo?.inteiro||Math.abs(x-GELO.x)>r+.7||Math.abs(z-GELO.z)>r+GELO.larg/2)return false;gelo.inteiro=false;gelo.m.visible=gelo.l.visible=false;L.abreGelo();
    V.set(GELO.x,3.4,GELO.z);G.fx.burst(V,0xcdefff,40);G.fx.sparks(V,12);G.audio.sfx('pot_break',{pos:V,vol:.9,pitch:.8});return true;};
  const V=new THREE.Vector3();
  const Pr=G.projectiles;if(Pr&&!Pr._neve){Pr._neve=true;for(const k of['blast','fire']){const f=Pr[k]?.bind(Pr);if(f)Pr[k]=a=>{G.world?.quebraGelo?.(a.x,a.z,a.r||1.3);return f(a);};}}
  // ---- vento
  const vento={t:p.nevasca?20:9,dir:{x:1,z:.25},force:0,phase:'calmo'};
  const abrigos=L.colliders.filter(c=>(c.k==='pedra')&&(c.t?Math.min(c.hw,c.hd):c.r)>=.3);
  const abrigado=(x,z)=>abrigos.some(c=>{const dx=x-c.x,dz=z-c.z,r=c.t?Math.min(c.hw,c.hd)+.4:c.r,s=dx*vento.dir.x+dz*vento.dir.z;return s>0&&s<r+2.2&&Math.abs(dx*vento.dir.z-dz*vento.dir.x)<r+.35;});
  // sinal de abrigo: meia-lua clara no chão, a sotavento das pedras próximas, só no aviso e na rajada
  const meia=new THREE.InstancedMesh(new THREE.RingGeometry(.5,.72,18,1,-1.25,2.5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffd58a,transparent:true,opacity:0,depthWrite:false}),14);meia.frustumCulled=false;meia.visible=false;meia.renderOrder=3;group.add(meia);
  const M4=new THREE.Matrix4(),Qt=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),Um=new THREE.Vector3(1,1,1);
  function sinais(f,op){meia.material.opacity=op;meia.visible=op>.02;if(!meia.visible)return;let n=0;Qt.setFromAxisAngle(Y,Math.atan2(-vento.dir.z,vento.dir.x));
    for(const c of abrigos){if(n>=14)break;if((c.x-f.x)**2+(c.z-f.z)**2>196)continue;const r=(c.t?Math.min(c.hw,c.hd)+.4:c.r)+.55,x=c.x+vento.dir.x*r,z=c.z+vento.dir.z*r;if(L.fora(x,z)>-.3)continue;meia.setMatrixAt(n++,M4.compose(V.set(x,L.heightAt(x,z)+.06,z),Qt,Um));}
    meia.count=n;meia.instanceMatrix.needsUpdate=true;}
  const diz=(t,som)=>{if(G.state!=='play')return;G.ui?.toast?.(t);if(som)try{G.audio.sfx('yk_rise',{vol:.35,pitch:1.8});}catch(e){console.error(e);}};
  // corredor do vento: sopra sempre de volta; só para na calmaria
  const C0=CORREDOR,cl=Math.hypot(C0.bx-C0.ax,C0.bz-C0.az),cux=(C0.bx-C0.ax)/cl,cuz=(C0.bz-C0.az)/cl;let dito=0;
  function corredor(dt){dito-=dt;const pl=G.player;if(kind==='arena'||!pl?.alive||vento.phase==='calmaria')return;const rx=pl.pos.x-C0.ax,rz=pl.pos.z-C0.az,s=rx*cux+rz*cuz;
    if(s<0||s>cl||Math.abs(rx*cuz-rz*cux)>C0.hw)return;const k=resolveCircle(pl.pos.x-cux*7*dt,pl.pos.z-cuz*7*dt,.4);pl.pos.x=k.x;pl.pos.z=k.z;if(dito<=0){dito=6;diz('O vento não deixa passar. Espere parar.');}}
  function sopra(dt){
    vento.t=(vento.t+dt)%VENTO.ciclo;const t=vento.t,antes=vento.phase;vento.phase=t<VENTO.calmaria?'calmaria':t<VENTO.aviso?'calmo':t<VENTO.rajada?'aviso':'rajada';
    if(antes!==vento.phase){if(vento.phase==='aviso'){const a=rng.range(0,TAU);vento.dir.x=Math.sin(a);vento.dir.z=Math.cos(a);diz('O vento assobia.',true);}else if(vento.phase==='calmaria'&&antes==='rajada')diz('O vento parou.');}
    const alvo=vento.phase==='rajada'?1:vento.phase==='aviso'?.55:vento.phase==='calmaria'?0:p.nevasca?.3:.14;vento.force+=(alvo-vento.force)*Math.min(1,dt*3);
    corredor(dt);
    if(vento.phase!=='rajada')return;
    for(const e of[G.player,...G.enemies]){if(!e?.alive||e.kind==='boss'||abrigado(e.pos.x,e.pos.z))continue;const k=resolveCircle(e.pos.x+vento.dir.x*1.3*dt,e.pos.z+vento.dir.z*1.3*dt,.4);e.pos.x=k.x;e.pos.z=k.z;}
    // a rajada leva as flechas (de Ren e dos yokais) que não estão atrás de abrigo
    for(const a of G.projectiles?.arrows||[])if(a.on&&!a.stuck&&!abrigado(a.p.x,a.p.z)){a.v.x+=vento.dir.x*14*dt;a.v.z+=vento.dir.z*14*dt;}}
  // ponto livre: as missões pedem pontos a mais de 20 m do santuário, que podem cair fora da encosta
  const freeSpot=(x,z,max=6)=>{const serve=k=>{const N=Math.round(Math.sqrt(L.nav.length)),i=Math.floor(k.z+N/2)*N+Math.floor(k.x+N/2);return!!L.vis[i]&&!L.nav[i];};let k=col.freeSpot(x,z,max);return serve(k)?k:col.freeSpot(x,z,48);};
  let cullT=0,tempo=0,vx=0,vz=0;
  const w={kind,seed:o.seed,size:L.size,group,layout:L,spawn:L.spawn,exit:L.exit,pois:L.pois,sunDir:p.solDir,time:o.time||'entardecer',weather:o.weather||'limpo',regiao:'montanha',hora,
    quebraGelo,abrigado,boss:kind==='arena'?{x:PRACAS[3].x,z:PRACAS[3].z+2,yaw:Math.PI,lantern:{x:L.torre.x,z:L.torre.z}}:null,wind:vento,
    heightAt:L.heightAt,...col,resolveCircle,freeSpot,breakAt:(x,z,r)=>{const pl=G.player;return pl?.atkHeavy&&quebraGelo(x,z,r||1.2)?1:0;},breakables:[],inTallGrass:()=>false,minimap:mapa(L),
    update(dt,focus){U.uT.value+=dt;tempo+=dt;if(G.camera.far!==FAR){G.camera.far=FAR;G.camera.updateProjectionMatrix();}col.tick(dt);if(G.state==='play')sopra(dt);
      const f=focus||G.camera.position,c=G.camera.position,d=p.solDir,k=vento.force,h=G.renderer.domElement.height,heroi=focoHeroi(G,f),off=isoRecuo(G);scene.fog.near=p.n+off;scene.fog.far=p.f+off;
      vx+=vento.dir.x*k*7*dt;vz+=vento.dir.z*k*7*dt;ceu.u.uT.value=tempo;flocos.u.uT.value=tempo;flocos.u.uV.value.set(vx,vz);flocos.u.uH.value=h;fumo.u.uT.value=tempo;fumo.u.uH.value=h;fumo.u.uW.value.set(vento.dir.x,vento.dir.z,k);
      flags.u.uT.value=tempo;flags.u.uW.value.set(vento.dir.x,vento.dir.z,k);sinais(f,vento.phase==='aviso'||vento.phase==='rajada'?.55+.3*Math.sin(tempo*9):0);rasteira.update(dt,f,vento.dir.x,vento.dir.z,clamp((k-.3)*1.6));
      if(p.nevasca){const a=clamp((k-.45)*2);scene.fog.near=p.n+off-3.5*a;scene.fog.far=p.f+off-7*a;}
      const pl=G.player;if(pegadas&&pl?.alive)pegadas.anda(pl.pos.x,pl.pos.z,L.heightAt);
      sun.target.position.set(f.x,f.y||0,f.z);sun.position.set(f.x+d.x*30,(f.y||0)+Math.max(.45,d.y)*30,f.z+d.z*30);
      cullT-=dt;if(cullT<=0){cullT=.2;for(const k2 of chunks){const s=k2.s,dc=Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius;k2.m.visible=dc<Math.min(CUT,k2.ate)+off;if(k2.m.material===solid||k2.m.material===perto){const w_=naFrente(s,c,heroi)?perto:solid;if(k2.m.material!==w_)k2.m.material=w_;}if(k2.sombra)k2.m.castShadow=Math.hypot(s.center.x-f.x,s.center.z-f.z)-s.radius<1.5;}}},
    ground(){},setIso(on){ceu.mesh.visible=!on;},setTier(t){sun.castShadow=t!=='baixa';if(pegadas)pegadas.mesh.visible=t!=='baixa';},
    dispose(){G.lodFar=G.viewCut=undefined;G.camera.far=oldFar;G.camera.updateProjectionMatrix();scene.remove(group);for(const g of geos)g.dispose();tg.dispose();tm.dispose();for(const l of linhas){l.userData.geo?.dispose();l.material.dispose();}
      for(const x of[ceu,flocos,rasteira,flags,fumo,halos,pegadas])x?.dispose();meia.geometry.dispose();meia.material.dispose();meia.dispose();sun.shadow.map?.dispose();group.clear();scene.fog=oldFog;scene.background=oldBg;}};
  w.update(0,new THREE.Vector3(L.spawn.x,L.heightAt(L.spawn.x,L.spawn.z),L.spawn.z));
  return w;
}

function mapa(L){
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),k=S/L.size,X=a=>(a+L.size/2)*k;
  x.fillStyle='#5b6786';x.fillRect(0,0,S,S);x.lineCap='round';
  for(const[cor,m]of[['#3a4464',1.2],['#dfe7f6',0]]){x.fillStyle=x.strokeStyle=cor;for(const t of L.vias){x.lineWidth=(t.hw*2+m)*k;x.beginPath();x.moveTo(X(t.A.x),X(t.A.z));x.lineTo(X(t.B.x),X(t.B.z));x.stroke();}for(const p of L.zonas){x.beginPath();x.arc(X(p.x),X(p.z),(p.R+m/2)*k,0,TAU);x.fill();}}
  x.fillStyle='#8a5a3a';for(const e of L.pecas)if(e.tipo==='cabana'||e.tipo==='templo'||e.tipo==='torre'){x.beginPath();x.arc(X(e.x),X(e.z),(e.tipo==='cabana'?1.8:3)*k,0,TAU);x.fill();}
  return c;
}
