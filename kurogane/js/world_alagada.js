// Mundo da Vila Alagada: monta a planta (alagada_mapa.js), responde às mesmas consultas de world.js e rege a maré.
import * as THREE from 'three';
import {clamp,makeRng,damp} from './util.js';
import {collision} from './world.js';
import {Geo} from './world_geo.js';
import {getTextures,solidMaterial,U} from './world_mat.js';
import {isoOn,isoRecuo,focoHeroi,naFrente} from './world_vista.js';
import {setCharLight} from './world_charlight.js';
import {layoutAlagada,foraDe,raioIlha,giro,LEITO,DECK,RAMPA,BANCO} from './alagada_mapa.js';
import * as P from './agua_pecas.js';
import {bakeMask,createWater,createSky,createRain,createReeds,createLanterns,outline} from './agua_fx.js';
import {MARE} from './story_alagada.js';
const C=h=>new THREE.Color(h),SET=22;
export const HORAS={
  entardecer:{zen:0x2b5570,mid:0x8e8f8c,hor:0xeec083,fog:0x8d9a94,nuvem:0xe6a577,monte:0x2b4856,raso:0x3f9a8b,fundo:0x0f3f52,espuma:0xdfeee2,refl:0x7fa8a2,reflAlto:0x2f6478,lant:0xffa243,kLant:.85,kPapel:1.35,halo:.35,brilho:1.25,
    sol:0xffcd92,isol:2.45,solDir:[-.55,.28,-.8],hs:0xa6cfd6,hg:0x665240,ih:1.35,n:18,f:43,night:false},
  chuva:{zen:0x4f6b76,mid:0x86a4a6,hor:0xaec2bd,fog:0x93aead,nuvem:0x6d8a90,monte:0x2f4f52,raso:0x4f9486,fundo:0x174550,espuma:0xe2efe8,lant:0xffa94a,kLant:.7,kPapel:1.2,halo:.3,brilho:.25,chuva:true,
    sol:0xd2e4e6,isol:1.25,solDir:[.35,.75,-.5],hs:0xc4dad8,hg:0x4c4a3c,ih:1.55,n:15,f:39,night:false},
  noite:{zen:0x081a2b,mid:0x14384a,hor:0x2d626c,fog:0x1b4250,nuvem:0x24505e,monte:0x0a1e28,raso:0x1f5a62,fundo:0x092536,espuma:0xa8d8d6,lant:0xff9a34,kLant:1.25,kPapel:1.6,halo:.75,brilho:.85,
    sol:0xb4d6f4,isol:2.1,solDir:[.4,.52,-.75],hs:0x86bcd4,hg:0x54463a,ih:2.5,n:17,f:43,night:true}};
export const horaDe=(time,weather)=>time==='noite'?'noite':weather==='chuva'?'chuva':'entardecer';
// ciclo da maré (45 s): baixa, aviso, sobe, alta, desce
export const MARE_T={ciclo:45,aviso:18,sobe:22,alta:26,desce:41,baixo:-.2,cheio:.42};

export function createAlagadaWorld(G,o){
  const q=G.quality,scene=G.scene,kind=o.kind==='arena'?'arena':'mission';
  getTextures(G.renderer);
  let L=null;for(let k=0;k<8;k++){L=layoutAlagada({kind,seed:((o.seed>>>0)+k*7919)>>>0,yields:G.run?.path?.yields||[]});if(L.ok)break;}
  const hora=horaDe(o.time,o.weather),p={...HORAS[hora]};p.solDir=new THREE.Vector3(...p.solDir).normalize();
  if(kind==='arena'){p.n+=8;p.f+=18;}
  const low=q==='baixa';if(low){p.n-=3;p.f-=8;}
  const rng=makeRng((L.seed^0x77)>>>0),group=new THREE.Group();group.name='mundo';
  // ---- malhas juntadas por setor (fora da vista ou além da névoa não se desenha)
  const hq0=Geo.hq;Geo.hq=false;
  const cells=new Map(),at=(x,z,boia)=>{const k=Math.floor((x+96)/SET)+','+Math.floor((z+96)/SET)+(boia?'b':'');let c=cells.get(k);if(!c){c={g:new Geo(()=>rng.next()),d:new Geo(()=>rng.next()),boia,chao:[]};c.g.baseY=c.d.baseY=null;cells.set(k,c);}return c;};
  const put=(x,z,yaw,fn,boia,y=0,s=1,chao)=>{const{g,d,chao:C0}=at(x,z,boia),a=g.i.length;g.push(x,y,z,yaw,0,0,s);d.push(x,y,z,yaw,0,0,s);fn(g,d);g.pop();d.pop();if(chao)C0.push([a,g.i.length]);};
  const piso=(x,z,yaw,fn)=>put(x,z,yaw,fn,false,0,1,true);// chão: sem contorno (rente à água, quase não aparece)
  const bases=L.solidos.slice(),terra=[];
  for(const k of L.decks){
    if(k.tipo==='terra'){terra.push(k);piso(k.x,k.z,0,(g,d)=>P.ilha(g,d,rng,t=>raioIlha(k,t),RAMPA));}
    else if(k.tipo==='passarela'){const n=Math.max(1,Math.round(k.hd*2/14));for(let i=0;i<n;i++){const l=2*k.hd/n,c=giro(k.x,k.z,k.yaw,0,-k.hd+(i+.5)*l);piso(c.x,c.z,k.yaw,(g,d)=>P.passadica(g,d,rng,2*k.hw,l));}bases.push({x:k.x,z:k.z,yaw:k.yaw,hw:k.hw+.5,hd:k.hd,leve:1});}
    else{const anel=k.tipo==='madeira'&&kind==='arena';piso(k.x,k.z,k.yaw,(g,d)=>{P.passarela(g,d,rng,2*k.hw,2*k.hd);P.borda(g,k.hw,k.hd,DECK+.012);P.degraus(g,rng,k.hw,k.hd);if(k.tipo==='altar'&&kind==='arena')P.altar(g,d,rng);void anel;});bases.push({x:k.x,z:k.z,yaw:k.yaw,hw:k.hw+.55,hd:k.hd+.55,leve:1});}}
  if(L.santuario&&kind==='mission')put(0,0,0,(g,d)=>P.altar(g,d,rng));
  for(const c of L.casas)put(c.x,c.z,c.yaw,(g,d)=>P.palafita(g,d,rng,c.o));
  for(const c of L.telhados)put(c.x,c.z,c.yaw,(g,d)=>P.telhadoAfundado(g,d,rng,c.o));
  for(const c of L.barcos)put(c.x,c.z,c.yaw,(g,d)=>P.barco(g,d,rng,c.o),true);
  for(const c of L.garcas)put(c.x,c.z,c.yaw,(g,d)=>P.garca(g,d,rng,{y:.12,baixa:c.baixa}),true,.02,1.3);
  for(const c of L.estacas)put(c.x,c.z,rng.range(0,3),g=>P.estacaCais(g,rng));
  for(const c of L.enfeites)put(c.x,c.z,c.yaw,(g,d)=>{const T=c.type;if(T==='caixotes')P.caixotes(g,rng);else if(T==='cesto')P.cesto(g,d,rng);else if(T==='sinos')P.postesino(g,d,rng);else if(T==='lanterna')P.posteLanterna(g,d,rng);else if(T==='varal')P.varal(g,d,rng);else if(T==='poste')P.posteAgua(g,d,rng);else if(T==='degrau')P.degrau(g,rng);else P.redeLeve(g,d,rng);});
  for(const b of L.bancos)put(b.x,b.z,0,g=>{P.bancoLodo(g,rng,b.r);if(b.tipo==='sino'){g.push(0,BANCO,0);P.sinoFundo(g,rng);g.pop();}});
  for(const c of L.torii)put(c.x,c.z,c.yaw,(g,d)=>P.torii(g,d,rng,null,c.s),false,c.porta?DECK+.7:0);
  const solid=solidMaterial(false,q),perto=solidMaterial(false,q,true),geos=[],chunks=[],linhas=[];
  for(const{g,d,boia,chao}of cells.values())for(const[o2,borda]of[[g,true],[d,false]]){if(!o2.i.length)continue;const geo=o2.build();geo.computeBoundingSphere();geos.push(geo);
    const m=new THREE.Mesh(geo,solid);m.castShadow=borda;m.receiveShadow=true;const par=[m];group.add(m);chunks.push({par,boia,s:geo.boundingSphere,ate:borda?1e4:20,sombra:borda});// detalhe miúdo some antes da névoa
    if(borda){const l=outline(geo,undefined,chao);linhas.push(l);group.add(l);chunks.push({par:[l],boia,s:geo.boundingSphere,ate:10});}}
  Geo.hq=hq0;
  // ---- água, céu, juncos, lanternas, chuva
  const area=kind==='arena'?96:160,fundo=(x,z)=>{let h=L.banco(x,z,L.ground(x,z));for(const d of terra){const m=foraDe(d,x,z);if(m<RAMPA){const y=m<=0?DECK:h+(DECK-h)*(1-m/RAMPA);if(y>h)h=y;}}return h;};
  const flut=L.lanternas.filter(l=>!l.fixa),mask=bakeMask(fundo,bases,L.lanternas,area),water=createWater(mask,p,area);water.level=MARE_T.baixo;group.add(water.mesh);
  const sky=createSky(p);if(G.settings?.cameraMode==='iso30')sky.mesh.visible=false;group.add(sky.mesh);
  const setores=new Map();for(const j of L.juncos){const k=Math.floor((j.x+96)/32)+','+Math.floor((j.z+96)/32);(setores.get(k)||setores.set(k,[]).get(k)).push({...j,y:LEITO-.1});}
  const juncos=createReeds([...setores.values()],p);group.add(...juncos.meshes);
  const lanterns=createLanterns(flut.length?flut:[{x:0,z:0}],p);group.add(...lanterns.objs);lanterns.update(0,water.level);
  const rain=p.chuva?createRain(low?350:700):null;if(rain)group.add(rain.mesh);
  const hemi=new THREE.HemisphereLight(p.hs,p.hg,p.ih),sun=new THREE.DirectionalLight(p.sol,p.isol);sun.castShadow=!low;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:70});group.add(hemi,sun,sun.target);
  // ---- cena
  const oldFog=scene.fog,oldBg=scene.background,oldFar=G.camera.far,FAR=p.f*1.38+10,CUT=p.f+1;
  scene.fog=new THREE.Fog(p.fog,p.n,p.f);scene.background=C(p.fog);G.camera.far=FAR;G.camera.updateProjectionMatrix();
  U.uRim.value.copy(C(p.night?0x8fd0e8:p.sol)).multiplyScalar(p.night?.75:.4);U.uWet.value=p.chuva?.8:0;U.uFire.value=0;
  setCharLight({...p,time:p.night?'entardecer':'dia',night:false,sun:C(p.sol),hs:C(p.hs)});// de noite, o luar recorta os personagens
  const viewCut=kind==='arena'?1e4:CUT;G.lodFar=Math.min(low?15:18,p.n+1);G.viewCut=viewCut;
  scene.add(group);
  const col=collision(L);
  // ---- maré: {level, phase (0..1), state}
  const maré={t:0,level:MARE_T.baixo,phase:0,state:'baixa',depthAt:(x,z)=>maré.level-L.heightAt(x,z),deepAt:(x,z)=>maré.level-L.heightAt(x,z)>.55};
  let avisou=false,passo=0,cullT=0,tom=0;const last=new WeakMap(),tint=new THREE.Color();
  const nivel=t=>{const T=MARE_T,k=(a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};return T.baixo+(T.cheio-T.baixo)*(k(T.sobe,T.alta)-k(T.desce,T.ciclo));};
  const diz=(t,som)=>{if(G.state!=='play')return;G.ui?.toast?.(t);try{G.audio.sfx(som||'al_agua',{vol:.7});}catch(e){console.error(e);}};
  function tide(dt){
    if(kind==='arena'){// a dama puxa a maré: água até a canela, refletindo, da segunda fase em diante
      const b=G.enemies.find(e=>e.alive&&e.kind==='boss'),alta=b&&b.phase>1;maré.level=damp(maré.level,alta?.1:MARE_T.baixo,1.2,dt);maré.state=alta?'alta':'baixa';maré.phase=alta?.7:0;return;}
    const T=MARE_T,antes=maré.state;maré.t=(maré.t+dt)%T.ciclo;const t=maré.t;maré.phase=t/T.ciclo;maré.level=nivel(t);
    maré.state=t<T.aviso?'baixa':t<T.sobe?'aviso':t<T.alta?'subindo':t<T.desce?'alta':'baixando';
    if(antes!==maré.state){if(maré.state==='aviso')diz(MARE.subindo,'bell');else if(maré.state==='baixando')diz(MARE.baixando);else if(maré.state==='baixa'&&antes==='baixando')diz(MARE.baixa);}}
  // água funda segura as pernas (esquiva curta e fôlego gasto); yokais do fundo não sentem
  function arrasto(e,k){const s=last.get(e);if(s){const dx=e.pos.x-s.x,dz=e.pos.z-s.z;if(dx*dx+dz*dz<1){e.pos.x-=dx*k;e.pos.z-=dz*k;}}last.set(e,{x:e.pos.x,z:e.pos.z});}
  function pernas(dt){
    const pl=G.player;if(!pl?.alive)return;const fundo=maré.deepAt(pl.pos.x,pl.pos.z),molhado=maré.depthAt(pl.pos.x,pl.pos.z)>.04;
    if(fundo){arrasto(pl,.38);if(pl.stamina>0)pl.stamina=Math.max(0,pl.stamina-7*dt);if(!avisou){avisou=true;diz(MARE.funda);}}else{last.set(pl,{x:pl.pos.x,z:pl.pos.z});}
    for(const e of G.enemies){if(!e.alive||e.kind==='boss'||e.type==='afogada'||e.type==='barqueiro')continue;if(maré.deepAt(e.pos.x,e.pos.z))arrasto(e,.3);else last.set(e,{x:e.pos.x,z:e.pos.z});}
    passo-=dt;if(passo<=0){passo=.28;const anda=a=>a&&maré.depthAt(a.pos.x,a.pos.z)>.04&&Math.hypot(a.pos.x-(a._wx??a.pos.x),a.pos.z-(a._wz??a.pos.z))>.12;
      if(molhado&&anda(pl))water.ripple(pl.pos.x,pl.pos.z,.9);pl._wx=pl.pos.x;pl._wz=pl.pos.z;
      let n=0;for(const e of G.enemies){if(!e.alive)continue;if(n<3&&anda(e)){water.ripple(e.pos.x,e.pos.z,.6);n++;}e._wx=e.pos.x;e._wz=e.pos.z;}}}
  const w={kind,seed:o.seed,size:L.size,group,layout:L,spawn:L.spawn,exit:L.exit,pois:L.pois,boss:kind==='arena'?{x:0,z:8,yaw:Math.PI}:null,sunDir:p.solDir,time:o.time||'entardecer',weather:o.weather||'limpo',regiao:'alagada',
    heightAt:L.heightAt,...col,water:maré,breakAt:()=>0,breakables:[],inTallGrass:()=>false,minimap:mapa(L),
    update(dt,focus){U.uT.value+=dt;if(G.camera.far!==FAR){G.camera.far=FAR;G.camera.updateProjectionMatrix();}col.tick(dt);if(G.state==='play'){tide(dt);pernas(dt);}
      const f=focus||G.camera.position,c=G.camera.position,d=p.solDir,heroi=focoHeroi(G,f),off=isoRecuo(G),lo_=G.quality==='baixa'&&!low;scene.fog.near=p.n+off-(lo_?3:0);scene.fog.far=p.f+off-(lo_?8:0);water.level=maré.level;water.update(dt);
      // as lanternas avisam: esverdeadas quando a água vai subir ou está alta
      const alvo=maré.state==='baixa'||maré.state==='baixando'?0:1;tom=damp(tom,alvo,3,dt);lanterns.tom(tint.setRGB(1-.65*tom,1,1+.5*tom));
      lanterns.update(dt,water.level);juncos.u.value+=dt;sky.u.uT.value+=dt;if(rain)rain.u.uT.value+=dt;
      sun.target.position.set(f.x,0,f.z);sun.position.set(f.x+d.x*30,Math.max(.45,d.y)*30,f.z+d.z*30);
      cullT-=dt;if(cullT<=0){cullT=.2;for(const k of chunks){const dc=Math.hypot(k.s.center.x-c.x,k.s.center.z-c.z)-k.s.radius,v=dc<Math.min(CUT,k.ate)+off,h=Math.hypot(k.s.center.x-f.x,k.s.center.z-f.z)-k.s.radius;for(const m of k.par){m.visible=v;if(m.material===solid||m.material===perto){const w_=naFrente(k.s,c,heroi)?perto:solid;if(m.material!==w_)m.material=w_;}if(k.sombra)m.castShadow=h<1.5;}}/* sombra só do que está junto de Ren */for(const m of juncos.meshes){const s=m.boundingSphere;m.visible=Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius<p.f*.46;}}
      for(const k of chunks)if(k.boia)for(const m of k.par)m.position.y=water.level-.02+Math.sin(U.uT.value*1.1)*.012;},
    ground(){},setIso(on){sky.mesh.visible=!on;},setTier(t){const lo=t==='baixa';scene.fog.near=p.n-(lo&&!low?3:0);scene.fog.far=p.f-(lo&&!low?8:0);G.lodFar=Math.min(lo?15:18,p.n+1);sun.castShadow=!lo;for(const l of linhas)l.material.visible=true;},
    dispose(){G.lodFar=G.viewCut=undefined;G.camera.far=oldFar;G.camera.updateProjectionMatrix();scene.remove(group);for(const g of geos)g.dispose();for(const l of linhas){l.userData.geo?.dispose();l.material.dispose();}water.dispose();sky.dispose();juncos.dispose();lanterns.dispose();rain?.dispose();sun.shadow.map?.dispose();group.clear();scene.fog=oldFog;scene.background=oldBg;}};
  w.update(0,new THREE.Vector3(L.spawn.x,0,L.spawn.z));
  return w;
}

// mapa do canto: água, tabuados, telhados
function mapa(L){
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),k=S/L.size,X=a=>(a+L.size/2)*k;
  x.fillStyle='#3f6f72';x.fillRect(0,0,S,S);x.strokeStyle='rgba(210,230,220,.18)';x.lineWidth=1;for(let j=6;j<S;j+=9){x.beginPath();for(let i=0;i<=S;i+=8)x.lineTo(i,j+Math.sin(i*.11+j)*1.6);x.stroke();}
  const ret=(d,hw,hd,fill)=>{x.save();x.translate(X(d.x),X(d.z));x.rotate(-d.yaw);x.fillStyle=fill;x.fillRect(-hw*k,-hd*k,2*hw*k,2*hd*k);x.strokeStyle='rgba(30,18,8,.75)';x.lineWidth=1.2;x.strokeRect(-hw*k,-hd*k,2*hw*k,2*hd*k);x.restore();};
  for(const d of L.decks)if(d.tipo!=='terra')ret(d,d.hw,d.hd,'#e0c690');
  for(const d of L.decks)if(d.tipo==='terra'){x.beginPath();for(let i=0;i<40;i++){const t=i/40*Math.PI*2,r=raioIlha(d,t);x[i?'lineTo':'moveTo'](X(d.x+Math.sin(t)*r),X(d.z+Math.cos(t)*r));}x.closePath();x.fillStyle='#a9b377';x.fill();x.strokeStyle='rgba(30,18,8,.75)';x.lineWidth=1.2;x.stroke();}
  for(const q of L.casas)ret(q,(q.o.W||3.8)/2+.4,(q.o.D||3)/2+.7,'#4d4238');for(const q of L.telhados)ret(q,(q.o.W||3.6)/2,(q.o.D||2.8)/2,'#63685a');
  const g=x.createRadialGradient(S/2,S/2,S*.36,S/2,S/2,S*.72);g.addColorStop(0,'rgba(6,26,34,0)');g.addColorStop(1,'rgba(4,20,28,.6)');x.fillStyle=g;x.fillRect(0,0,S,S);
  return c;
}
