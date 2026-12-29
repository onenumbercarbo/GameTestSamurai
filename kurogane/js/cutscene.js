// Abertura narrada por Tae: a invasão dos yokais, em 3D, com o mundo, os bonecos e os efeitos do próprio jogo.
import * as THREE from 'three';
import {createWorld} from './world.js';
import {createCharacter} from './characters.js';
import {propMesh} from './props.js';
import {Geo} from './world_geo.js';
import {solidMaterial} from './world_mat.js';
import {lookFor} from './style.js';
import {clamp,angleDelta,makeRng} from './util.js';
import {CUT} from './story_lore.js';
import {LIBERTOS,RESGATADOS} from './story_regioes.js';
import {AFOGADOS} from './story_alagada.js';
import {GELADOS} from './story_montanha.js';

const ABORT=Symbol('pular'),LINE=Object.fromEntries(CUT.map(c=>[c.id,c.lines])),WHO=Object.fromEntries(CUT.map(c=>[c.id,c.who||'Tae']));
const PI=Math.PI,ss=k=>k*k*(3-2*k),sss=k=>k*k*k*(k*(k*6-15)+10);
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

export function createCutscene(G){
  // falas de libertação e resgate, de vez em quando; o primeiro de cada tipo fica para o sussurro que ensina
  const ear=(ev,lines,gap)=>{let last=null,n=0;G.bus?.on(ev,()=>{if(last===null){last=G.time;return;}if(G.time-last<gap)return;last=G.time;G.ui?.whisper?.(lines[n++%lines.length]);});};
  ear('foe:freed',LIBERTOS,40);{let last=null,n=0;G.bus?.on('villager:saved',()=>{const L=G.run?.region==='alagada'?AFOGADOS.map(a=>a.text):G.run?.region==='montanha'?GELADOS.map(a=>a.text):RESGATADOS;if(last===null){last=G.time;return;}if(G.time-last<45)return;last=G.time;G.ui?.whisper?.(L[n++%L.length]);});}
  let on=false,dead=false,ui=null,shot=null,t=0,ct=0,lineT=0,advance=false,shake=0,fadeV=1,floor=null,focusTo=0,focusV=0;
  const waits=new Set(),actors=[],extras=[],events=[];
  const h=(x,z)=>G.world?G.world.heightAt(x,z):0;
  const sfx=(n,o)=>{try{G.audio.sfx(n,o);}catch(e){console.error(e);}},music=n=>{try{G.audio.music(n);}catch(e){console.error(e);}};
  const portrait=()=>innerWidth<innerHeight;
  const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- tempo: tudo avança por update(dt), então pular ou esconder a aba nunca deixa relógio solto
  const until=test=>new Promise((res,rej)=>{if(dead)return rej(ABORT);waits.add({test,res,rej});});
  const wait=s=>{let left=s;return until(dt=>(left-=dt)<=0);};
  const fade=(to,dur=.45)=>{const from=fadeV;let k=0;return until(dt=>{k=Math.min(1,k+dt/dur);fadeV=from+(to-from)*ss(k);ui.black.style.opacity=fadeV;return k>=1;});};
  const frames=n=>until(()=>--n<=0);
  async function say(text,big,who='Tae'){
    const c=big?ui.big:ui.cap;c.querySelector('small').textContent=who;(big?ui.cap:ui.big).hidden=true;c.hidden=false;c.querySelector('p').textContent=text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');
    let left=1.45+.042*text.length;lineT=0;advance=false;
    await until(dt=>{lineT+=dt;left-=dt;return left<=0||advance;});advance=false;
  }
  const hush=()=>{ui.cap.hidden=true;ui.big.hidden=true;};

  // ---- figurantes e adereços
  function actor(kind,x,z,yaw,opt={}){
    let rig;try{rig=createCharacter(G,kind,opt);}catch(e){console.error('cena',e);return null;}
    const a={rig,x,z,y:opt.lift||0,yaw,face:yaw,to:null,speed:1.2,v:0,acc:opt.acc||2.4,dec:opt.dec||2.6,turnRate:opt.turnRate||6.5,tip:0,life:null,lookT:0};
    G.scene.add(rig.root);actors.push(a);place(a);rig.update(.001);return a;
  }
  const place=a=>{a.rig.root.position.set(a.x,h(a.x,a.z)+a.y+(floor?floor(a.x,a.z):0),a.z);a.rig.root.rotation.y=a.yaw;a.rig.root.rotation.z=a.tip||0;};
  const play=(a,name,o)=>a?.rig.play(name,o);
  const walk=(a,x,z,speed,arrive)=>{if(!a)return;a.to={x,z};a.speed=speed;if(arrive)a.arrive=arrive;};
  // patrulha ida e volta para ninguém congelar ao chegar
  const patrol=(a,pts,speed)=>{if(!a||!pts.length)return;let i=0;const go=()=>{const[px,pz]=pts[i++%pts.length];a.to={x:px,z:pz};a.speed=speed;a.arrive=()=>{if(a.life?.patrol)go();};};a.life={...(a.life||{}),patrol:1};go();};
  // vida sutil enquanto espera (evita efeito estátua): atividade, olhares e micro-gestos espaçados
  function alive(a,{act=null,gests=null,every=[2.6,4.8],lookAt=null,rate=1,yawSpread=.55,t0}={}){
    if(!a)return;const rng=makeRng(Math.floor(Math.abs(a.x*131+a.z*97+17)));
    if(act)a.rig.vida?.(act,{t0:t0??rng.range(0,18),rate});
    a.life={act,gests,every,lookAt,yawSpread,gT:rng.range(.8,every[1]),lT:rng.range(.4,2.2),g0:null,baseYaw:a.face,rng,lookVec:new THREE.Vector3(),patrol:a.life?.patrol};
  }
  function stepLife(a,dt){
    const L=a.life;if(!L||a.to)return;
    if(L.lookAt){const p=typeof L.lookAt==='function'?L.lookAt():L.lookAt;if(p)a.rig.setLook?.(p);}
    else if((L.lT-=dt)<=0){L.lT=L.rng.range(1.6,3.4);const ang=a.yaw+L.rng.range(-L.yawSpread,L.yawSpread);
      L.lookVec.set(a.x+Math.sin(ang)*4,h(a.x,a.z)+1.45+L.rng.range(-.2,.25),a.z+Math.cos(ang)*4);a.rig.setLook?.(L.lookVec);}
    if(L.gests?.length&&(L.gT-=dt)<=0){L.gT=L.rng.range(L.every[0],L.every[1]);let g;do g=L.gests[Math.floor(L.rng.next()*L.gests.length)];while(g===L.g0&&L.gests.length>1);L.g0=g;a.rig.gesto?.(g,L.rng.range(1.8,2.8));}
  }
  function stepActor(a,dt){
    let want=0;
    if(a.to){const dx=a.to.x-a.x,dz=a.to.z-a.z,d=Math.hypot(dx,dz);
      if(d<.10){a.to=null;const cb=a.arrive;a.arrive=null;cb?.();}
      else{a.face=Math.atan2(dx,dz);want=Math.min(a.speed,Math.sqrt(2*a.dec*Math.max(0,d-.04)));}}
    const r=want>a.v?a.acc:a.dec;a.v+=clamp(want-a.v,-r*dt,r*dt);if(!a.to&&a.v<.03)a.v=0;
    if(a.v>0&&a.to){const dx=a.to.x-a.x,dz=a.to.z-a.z,d=Math.hypot(dx,dz)||1,step=Math.min(d,a.v*dt);a.x+=dx/d*step;a.z+=dz/d*step;}
    const dy=angleDelta(a.yaw,a.face),maxTurn=a.turnRate*dt;a.yaw=angleDelta(0,a.yaw+clamp(dy,-maxTurn,maxTurn));
    stepLife(a,dt);
    a.rig.locomotion(0,a.v);place(a);a.rig.update(dt);
    if(a.hands)hands(a);
    if(a.eyes!==undefined&&a.rig.U?.uM)a.rig.U.uM.value[0]=a.eyes;// pálpebras comandadas pela cena
  }
  const ARM={L:[6,7,8],R:[10,11,12]},mA=new THREE.Matrix4(),mB=new THREE.Matrix4(),qR=new THREE.Quaternion(),qI=new THREE.Quaternion(),vS=new THREE.Vector3(),vH=new THREE.Vector3(),vT=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1);
  function hands(a){
    const rig=a.rig,bones=rig.mesh.skeleton.bones;rig.root.updateMatrixWorld(true);mB.copy(rig.mesh.matrixWorld).invert();
    for(const side in a.hands){const o=a.hands[side],k=typeof o.k==='function'?o.k():o.k??1;if(!(k>.001))continue;const ids=ARM[side];
      vS.setFromMatrixPosition(bones[ids[0]].matrixWorld);vH.setFromMatrixPosition(bones[ids[2]].matrixWorld).sub(vS);
      if(vH.lengthSq()<1e-5)continue;vH.normalize();vT.copy(o.at()).applyMatrix4(mB).sub(vS);if(vT.lengthSq()<1e-5)continue;vT.normalize();
      qR.setFromUnitVectors(vH,vT);qR.slerp(qI,1-clamp(k));mA.compose(vS,qR,ONE).multiply(new THREE.Matrix4().makeTranslation(-vS.x,-vS.y,-vS.z));
      for(const i of ids)bones[i].matrixWorld.premultiply(mA);}
  }
  // ponto relativo ao boneco: x = esquerda dele, y = altura, z = frente
  const rel=(a,x,y,z,out=new THREE.Vector3())=>{const c=Math.cos(a.yaw),s_=Math.sin(a.yaw),r=a.rig.root.position;return out.set(r.x+x*c+z*s_,r.y+y,r.z-x*s_+z*c);};
  const hold=(a,side,at,k=1)=>{if(a){a.hands=a.hands||{};a.hands[side]={at,k};}};
  function add(obj,dispose){G.scene.add(obj);extras.push({obj,dispose});return obj;}
  function glow(x,y,z,size,color,opacity){
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
    const tex=new THREE.CanvasTexture(c),m=new THREE.SpriteMaterial({map:tex,color,opacity,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),s=new THREE.Sprite(m);s.position.set(x,h(x,z)+y,z);s.scale.setScalar(size);s.renderOrder=6;s.userData={base:opacity,size};
    return add(s,()=>{m.dispose();tex.dispose();});
  }
  function arrow(from,to,dur,hit){
    const g=new THREE.Group(),sg=new THREE.CylinderGeometry(.014,.014,.85,5).rotateX(PI/2),hg=new THREE.ConeGeometry(.04,.14,4).rotateX(PI/2).translate(0,0,.47),sm=new THREE.MeshBasicMaterial({color:0xe8dcc0});
    g.add(new THREE.Mesh(sg,sm),new THREE.Mesh(hg,sm));add(g,()=>{sg.dispose();hg.dispose();sm.dispose();});g.position.copy(from);g.lookAt(to);let k=0;
    events.push(dt=>{k+=dt/dur;g.position.lerpVectors(from,to,Math.min(1,k));if(k>=1){g.visible=false;hit?.();return true;}return false;});
  }
  const V=(x,y,z)=>new THREE.Vector3(x,h(x,z)+(floor?floor(x,z):0)+y,z);
  const at=(sec,f)=>{let left=sec;events.push(dt=>{if((left-=dt)>0)return false;f();return true;});};
  const ignite=(a,c=0xffd58a,n=10,y=1.15)=>{if(!a)return;const p=V(a.x,y,a.z);G.fx.sparks?.(p,n);G.fx.burst?.(p,c,6);};

  function clearCast(){
    for(const a of actors){G.scene.remove(a.rig.root);a.rig.dispose();}actors.length=0;floor=null;
    for(const e of extras){G.scene.remove(e.obj);e.dispose?.();}extras.length=0;events.length=0;G.fx.clear();focusTo=0;
  }
  function dropWorld(){clearCast();G.world?.dispose();G.world=null;}
  async function load(o,fake){
    dropWorld();await frames(2);
    const host=fake?Object.create(G,{home:{value:{level:()=>3,working:()=>0,placedAt:()=>null,plots:[]}}}):G;
    G.look=lookFor(o.time,o.weather||'limpo',o.kind);
    G.world=createWorld(host,{seed:7,stage:1,weather:'limpo',...o,...(o.kind==='home'?{home:host.home}:{})});
    try{G.audio.ambience({time:o.time,weather:o.weather||'limpo',kind:o.kind});}catch(e){console.error(e);}
    await frames(1);
  }
  // câmera cinematográfica: ease-in-out suave (sem arranco), respiração sutil, roll opcional e foco
  function move(a,b,dur,fov=[46,66],{breathe=.018,roll=0,focus=0,ease=sss}={}){
    const P=k=>{const[x,y,z,lx,ly,lz]=k;return[x,h(x,z)+y,z,lx,h(lx,lz)+ly,lz];};const A=P(a),B=P(b),O=new Array(6);
    t=0;focusTo=focus;
    shot.cam=()=>{const cm=calm(),e=cm?.7:clamp(t/dur),s=ease(e);
      for(let i=0;i<6;i++)O[i]=A[i]+(B[i]-A[i])*s;
      if(!cm&&breathe>0){O[0]+=Math.sin(ct*.55)*breathe;O[1]+=Math.sin(ct*.38+1.1)*breathe*.6;O[3]+=Math.sin(ct*.42+.4)*breathe*.35;}
      return O;};
    shot.fov=fov;shot.roll=calm()?0:roll;
  }

  // ---- cenários montados pela cena: névoa, portas, escada e tochas azuis
  const fixed=(g,q=G.quality)=>new THREE.Mesh(g.build(),solidMaterial(false,q));
  const geo=()=>{const g=new Geo();g.rnd=makeRng(9).next;g.baseY=0;return g;};
  const beam=(g,x,y,z,w,h_,d,c=0x54391f,m=4)=>{g.color(c,.12).mat(m,m===5?.6:0,.03).push(x,y,z).box(w,h_,d,{cy:true}).pop();};
  function doors(x,z,lift=0){
    const root=new THREE.Group();root.position.set(x,h(x,z)+lift,z);const f=geo();
    for(const s of[-1,1]){beam(f,s*1.9,1.6,0,.34,3.4,.4,0x3d2a1c);beam(f,s*1.9,.15,0,.6,.34,.6,0x8c8a80,5);}
    beam(f,0,3.12,0,4.7,.34,.34,0x3d2a1c);beam(f,0,2.9,0,3.6,.14,.22,0xa8371f);f.push(0,3.3,0);f.roof(5.3,1.3,.75,{lift:.25,moss:.5,curve:1.3});f.pop();
    const frame=fixed(f);root.add(frame);const geos=[frame.geometry],leaves=[];
    for(const s of[-1,1]){const g=geo(),p=new THREE.Group();p.position.x=s*1.72;
      for(let i=0;i<4;i++)beam(g,-s*(.215+i*.43),1.42,0,.42,2.76,.12,i%2?0x5f4024:0x50341c);
      for(const y of[.35,1.4,2.45]){beam(g,-s*.86,y,.08,1.72,.17,.06,0x34363a,3);beam(g,-s*.86,y,-.08,1.72,.17,.06,0x34363a,3);}
      const m=fixed(g);p.add(m);root.add(p);geos.push(m.geometry);leaves.push([p,s]);}
    add(root,()=>geos.forEach(g=>g.dispose()));
    return{open(k){for(const[p,s]of leaves)p.rotation.y=-s*1.75*k;}};
  }
  const prop=(type,x,z,yaw=0,p={},lift=0)=>{const m=propMesh(type,G.quality,5,p);m.position.set(x,h(x,z)+lift,z);m.rotation.y=yaw;return add(m);};
  const gateAndWalls=()=>{for(const x of[-5.9,-3.4,3.4,5.9])prop('wall',x,25.4);return doors(0,25.4);};
  // degraus de pedra diante da porta interna (z cresce para o portão)
  const STEP=z=>z>10.5?0:z>8?.2*Math.ceil((10.5-z)/.5):1;
  function stairs(){
    const g=geo();for(let i=0;i<5;i++)beam(g,0,.1*(i+1),10.25-.5*i,5.4,.2*(i+1),.5,0x8c8a80,5);beam(g,0,.5,6.75,5.4,1,2.5,0x7d7c72,5);
    for(const s of[-1,1])for(const z of[10.2,8.4,6.6])beam(g,s*2.85,.2+STEP(z)/2,z,.34,.4+STEP(z),.34,0x6f6d66,5);
    const m=fixed(g);m.position.y=h(0,8);add(m,()=>m.geometry.dispose());
    for(const x of[-3.6,3.6])prop('lantern',x,9.6,0,{lit:true});
    const d=doors(0,6,1);floor=(x,z)=>Math.abs(x)<2.8&&z>5.4?STEP(z):0;return d;
  }
  // névoa: bolas de pano macio que andam juntas
  function mist(list,{color=0x9db6c8,opacity=.34,size=7}={}){
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(.55,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
    const tex=new THREE.CanvasTexture(c),rnd=makeRng(31),grp=new THREE.Group(),mats=[];
    const puffs=list.map(([x,y,z,k=1])=>{const m=new THREE.SpriteMaterial({map:tex,color,opacity:opacity*(.75+rnd.next()*.4),transparent:true,depthWrite:false});mats.push(m);const s=new THREE.Sprite(m);s.scale.set(size*k*1.5,size*k*.75,1);s.userData={x,y,z,p:rnd.next()*6.28};s.renderOrder=7;grp.add(s);return s;});
    add(grp,()=>{for(const m of mats)m.dispose();tex.dispose();});
    const o={dz:0,dy:0};let time=0;events.push(dt=>{time+=dt;for(const s of puffs){const u=s.userData,z=u.z+o.dz;s.position.set(u.x+Math.sin(time*.35+u.p)*.7,h(u.x,z)+u.y+o.dy+Math.sin(time*.5+u.p)*.2,z);}return false;});return o;
  }
  const band=(n,z0,z1,w,y=1,k=1,seed=4)=>{const r=makeRng(seed);return Array.from({length:n},(_,i)=>[(((i+.5)/n)*2-1)*w+r.range(-1,1),y+r.range(-.4,.8),r.range(z0,z1),k*r.range(.75,1.2)]);};
  // chama fria: gota azul com miolo claro
  const drop=(r,hh)=>new THREE.LatheGeometry([[0,0],[r*.75,hh*.12],[r,hh*.28],[r*.6,hh*.55],[r*.22,hh*.8],[0,hh]].map(([x,y])=>new THREE.Vector2(x,y)),7);
  const fireMat=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  // tocha presa na mão esquerda (ou direita) do personagem, com chama oscilante
  function torch(a,side='L'){
    if(!a)return;const g=new THREE.Group(),sg=new THREE.CylinderGeometry(.022,.03,.95,5).translate(0,.12,0),sm=new THREE.MeshBasicMaterial({color:0x2a1c14}),og=drop(.075,.34).translate(0,.58,0),ig=drop(.038,.18).translate(0,.6,0),om=fireMat(0x2f7dff,.85),im=fireMat(0xcff4ff,.9);
    const outer=new THREE.Mesh(og,om),inner=new THREE.Mesh(ig,im);g.add(new THREE.Mesh(sg,sm),outer,inner);add(g,()=>{for(const o of[sg,sm,og,ig,om,im])o.dispose();});
    const isL=side!=='R',hx=isL?.34:-.34,halo=glow(a.x,2,a.z,.95,0x3f8cff,.36),tg=new THREE.Vector3();
    hold(a,isL?'L':'R',()=>rel(a,hx,1.28,.40,tg),.78);let k=a.x*3;
    events.push(dt=>{k+=dt*11;a.rig.bonePos(isL?'haL':'haR',g.position);const f=1+.16*Math.sin(k)*Math.sin(k*.43);outer.scale.set(1,f,1);inner.scale.set(1,2-f,1);outer.position.y=.58*(1-f);inner.position.y=.6*(f-1);halo.position.set(g.position.x,g.position.y+.78,g.position.z);return false;});
  }
  // esconde pedras/rochas do paredão atrás do portão durante os planos que enquadram a encosta
  function hideSlopeRocks(zMin=26,zMax=48,xMax=15){
    for(const r_ of G.world?.layout?.rocks||[])if(r_.m&&r_.z>zMin&&r_.z<zMax&&Math.abs(r_.x)<xMax)r_.m[13]-=80;
  }
  // multidão ao longe: silhuetas instanciadas (um desenho por tipo) com a tocha erguida
  function silhouette(kind){
    const pos=[],col=[],c=new THREE.Color(),m=new THREE.Matrix4(),e=new THREE.Euler();
    const part=(geo,hex,x,y,z,rz=0)=>{const g=geo.index?geo.toNonIndexed():geo;g.applyMatrix4(m.makeRotationFromEuler(e.set(0,0,rz)).setPosition(x,y,z));const a=g.attributes.position;c.set(hex);for(let i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));col.push(c.r,c.g,c.b);}g.dispose();if(g!==geo)geo.dispose();};
    const box=(w,hh,d,hex,x,y,z,rz)=>part(new THREE.BoxGeometry(w,hh,d),hex,x,y,z,rz),cyl=(a,b,hh,n,hex,x,y,z,rz)=>part(new THREE.CylinderGeometry(a,b,hh,n),hex,x,y,z,rz),cone=(r,hh,n,hex,x,y,z,rz)=>part(new THREE.ConeGeometry(r,hh,n),hex,x,y,z,rz);
    const DARK=0x0c1322,BODY=0x16213a,TRIM=0x26395c,wide=kind===2?1.3:1;
    for(const s of[-1,1]){cyl(.1,.08,.8,5,DARK,s*.14,.4,s*.07,s*.08);box(.15,.08,.26,DARK,s*.17,.03,s*.07-.04);}
    cyl(.2*wide,.36*wide,.5,7,BODY,0,.82,0);cyl(.29*wide,.19,.55,7,BODY,0,1.26,0);
    for(const s of[-1,1]){box(.24*wide,.11,.3,TRIM,s*.31*wide,1.49,0,-s*.35);box(.1,.52,.1,DARK,s*.36*wide,1.2,-.02,s*(s>0?1.05:.16));}
    part(new THREE.SphereGeometry(.14,7,5),BODY,0,1.67,0);
    for(const s of[-1,1])box(.05,.03,.02,0xbff6ff,s*.055,1.68,-.14);
    if(kind===0){cone(.3,.2,9,DARK,0,1.83,0);cyl(.022,.022,2.5,4,DARK,.62,1.35,0);cone(.07,.42,4,0x3b5478,.62,2.81,0);}
    else if(kind===1){cyl(.1,.52,.13,10,DARK,0,1.82,0);box(.05,1.05,.05,DARK,-.3,.85,.1,-1);cyl(.022,.022,.8,4,DARK,.6,1.45,0);}
    else if(kind===2){part(new THREE.SphereGeometry(.19,8,4,0,PI*2,0,PI/2),DARK,0,1.71,0);for(const s of[-1,1]){cone(.055,.42,4,TRIM,s*.2,1.98,0,-s*.75);box(.14,.2,.1,DARK,s*.17,1.64,0,s*.3);}cyl(.03,.03,1.2,4,DARK,.68,1.4,0);cyl(.13,.05,.45,6,DARK,.68,2.15,0);}
    else{cyl(.022,.022,3,4,DARK,-.42,1.5,.1);box(.55,.05,.04,DARK,-.17,2.98,.1);
      for(const[x,len,dy]of[[-.33,.95,0],[-.19,.6,0],[-.05,.8,0],[.07,.38,0]])box(.13,len,.02,TRIM,x,2.95-len/2+dy,.1);cone(.2,.16,7,DARK,0,1.83,0);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
  }
  // material das silhuetas: dissolve bem os pés na névoa e funde com a distância; os olhos ficam acesos
  function ghostMat(near,far){
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    mat.onBeforeCompile=sh=>{sh.uniforms.uMist={value:new THREE.Color(0x526487)};sh.uniforms.uNF={value:new THREE.Vector2(near,far)};
      sh.vertexShader='varying vec2 vGh;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvGh=vec2((modelMatrix*instanceMatrix*vec4(transformed,1.0)).z,position.y);');
      sh.fragmentShader='varying vec2 vGh;uniform vec3 uMist;uniform vec2 uNF;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(diffuseColor.g<0.6){float gf=smoothstep(uNF.x,uNF.y,vGh.x)*0.9;float gb=(1.0-smoothstep(0.0,1.25,vGh.y))*0.95;diffuseColor.rgb=mix(diffuseColor.rgb,uMist,max(gf,gb));}');};
    mat.customProgramCacheKey=()=>'ghost2';return mat;
  }
  function crowd(n,{x=15,z0=34,z1=50,seed=17,gap=0,fade=[31.2,37]}={}){
    const r=makeRng(seed),list=[],cols=Math.ceil(Math.sqrt(n*2.2)),rows=Math.ceil(n/cols);
    for(let i=0;i<n;i++){const cx=((i%cols+.5+(Math.floor(i/cols)%2)*.5)/cols*2-1)*x+r.range(-.9,.9),cz=z0+(Math.floor(i/cols)+.5)/rows*(z1-z0)+r.range(-1,1);if(Math.abs(cx)<gap&&cz<z0+5)continue;list.push({x:cx,z:cz,s:r.range(.9,1.12),sy:r.range(.84,1.2),p:r.next()*6.28,w:r.range(1.6,3.1),lean:r.range(-.08,.08),yaw:r.range(-.38,.38),v:(i*7+Math.floor(r.next()*2))%4});}
    const mat=ghostMat(...fade),geos=[0,1,2,3].map(silhouette),og=drop(.11,.42),ig=drop(.055,.22),om=fireMat(0x2f7dff,.82),im=fireMat(0xd4f6ff,.88);
    const bodies=geos.map((g,v)=>new THREE.InstancedMesh(g,mat,Math.max(1,list.filter(o=>o.v===v).length))),torches=list.filter(o=>o.v===1||o.v===2),outer=new THREE.InstancedMesh(og,om,torches.length),inner=new THREE.InstancedMesh(ig,im,torches.length),grp=new THREE.Group();
    for(const m of[...bodies,outer,inner]){m.frustumCulled=false;grp.add(m);}
    add(grp,()=>{for(const o of[mat,...geos,og,ig,om,im])o.dispose();for(const m of[...bodies,outer,inner])m.dispose();});
    const feet=mist(list.filter((_,i)=>i%3===1).map(u=>[u.x,.35,u.z-.6,r.range(.9,1.35)]),{size:3.2,opacity:.44,color:0x788eb2});
    const o={dz:0,cull:false},mx=new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler(),p=new THREE.Vector3(),sc=new THREE.Vector3(),top=new THREE.Vector3(),ZERO=new THREE.Matrix4().makeScale(0,0,0);let time=0;
    const tick=dt=>{time+=dt;feet.dz=o.dz;const at_=[0,0,0,0];let i=0;for(const u of list){
        const z=u.z+o.dz,step=Math.sin(time*u.w+u.p),y=h(u.x,z)-.28+Math.abs(step)*.06;
        const out=o.cull&&top.set(u.x,y+(u.v%3===0?3:2.3)*u.sy,z).project(G.camera).y>.76;
        mx.compose(p.set(u.x,y,z),q.setFromEuler(eu.set(0,u.yaw,u.lean+step*.03)),sc.set(u.s,u.sy,u.s));bodies[u.v].setMatrixAt(at_[u.v]++,out?ZERO:mx);
        if(u.v===1||u.v===2){const f=1+.22*Math.sin(time*9+u.p*3)*Math.sin(time*4.1+u.p);p.set(u.x+(u.v===1?.6:.68)*u.s,y+(u.v===1?1.82:2.3)*u.sy,z);mx.compose(p,q.identity(),sc.set(u.s,u.s*f,u.s));outer.setMatrixAt(i,out?ZERO:mx);inner.setMatrixAt(i,out?ZERO:mx);i++;}}
      bodies.forEach((m,v)=>{m.count=at_[v];});for(const m of[...bodies,outer,inner])m.instanceMatrix.needsUpdate=true;return false;};
    tick(0);events.push(tick);return o;
  }
  function chill(to,near,far,dur){const f=G.scene.fog;if(!f)return;const c0=f.color.clone(),c1=new THREE.Color(to),n0=f.near,f0=f.far;let k=0;events.push(dt=>{k=Math.min(1,k+dt/dur);f.color.lerpColors(c0,c1,ss(k));f.near=n0+(near-n0)*ss(k);f.far=f0+(far-f0)*ss(k);return k>=1;});}
  const tween=(dur,f)=>{let k=0;events.push(dt=>{k=Math.min(1,k+dt/dur);f(ss(k));return k>=1;});};
  const run=(a,x,z,sp,then)=>{if(!a)return;walk(a,x,z,sp,()=>{then?.(a);});};
  const turn=(x,o)=>{if(x&&o)x.face=Math.atan2(o.x-x.x,o.z-x.z);};
  const amb=o=>{try{G.audio.ambience(o);}catch(e){console.error(e);}};
  const HOST=['bandido','lanceiro','bandido','arqueiro','lanceiro','capitao','bandido','lanceiro','bruto','bandido'];

  // ---- os quadros
  let gate=null,host=[];
  async function paz(){
    await load({kind:'home',time:'entardecer',stage:3},true);gate=gateAndWalls();gate.open(1);
    // Tae em destaque próximo à escada varrendo; aldeões circulando e conversando com vida real
    const tae=actor('monge',2.9,14.2,1.25);play(tae,'sweep_floor',{dur:2.0,loop:true});
    const a=actor('aldeao',-.9,19.2,PI,{variant:0}),b=actor('aldeao',.4,10.6,0,{variant:1});
    patrol(a,[[-1.1,10.2],[.7,19.2]],.85);patrol(b,[[.7,19.8],[-.8,10.8]],.78);
    const c=actor('aldeao',-3.3,13.4,.95,{variant:2}),d=actor('aldeao',-2.3,14.0,-2.15,{variant:3});
    alive(c,{act:'falar',gests:['aceno','inclina','vira'],every:[2.2,3.8],lookAt:()=>d?.rig.root.position.clone().setY(h(d.x,d.z)+1.45)});
    alive(d,{act:'ouvir',gests:['inclina','ouve','vira'],every:[2.6,4.2],lookAt:()=>c?.rig.root.position.clone().setY(h(c.x,c.z)+1.45)});
    for(const[x,z]of[[-4,11],[4,18],[-4,20]])glow(x,1.7,z,1.6,0xffb45a,.52);
    music('casa');const L=LINE.paz;
    if(portrait())move([1.2,3.4,2.8,0,1.9,16.5],[.5,2.6,6.4,0,1.7,18.5],12,[62,64]);
    else move([3.6,3.7,4.2,.1,1.65,16.8],[1.8,2.5,7.4,.1,1.55,19.2],12,[44,62]);
    await fade(0,.7);await say(L[0]);await say(L[1]);await fade(1,.45);hush();
  }
  async function sinos(){
    clearCast();gate=gateAndWalls();gate.open(1);
    const tae=actor('monge',3.8,13.4,.55);play(tae,'sweep_floor',{dur:2.0,loop:true});
    const c=actor('aldeao',2.2,17.2,.4,{variant:1}),d=actor('aldeao',3.3,17.9,-2.5,{variant:0});
    alive(c,{act:'falar',gests:['vira','inclina'],every:[2.2,3.6],lookAt:()=>d?.rig.root.position.clone().setY(h(d.x,d.z)+1.45)});
    alive(d,{act:'ouvir',gests:['inclina','ouve'],every:[2.4,4.0],lookAt:()=>c?.rig.root.position.clone().setY(h(c.x,c.z)+1.45)});
    music(null);
    if(portrait())move([1.2,1.65,9.0,3.8,1.5,14.2],[1.7,1.55,9.8,3.8,1.55,14.4],7,[52,56],{focus:.35});
    else move([.2,1.75,9.6,3.8,1.48,14.6],[1.1,1.55,10.3,3.7,1.52,14.6],7,[42,58],{focus:.35});
    sfx('bell',{pitch:1.25});at(1.1,()=>sfx('bell',{pitch:1.1,vol:.6}));at(2.1,()=>sfx('bell',{pitch:.95,vol:.3}));
    at(2.6,()=>{amb(null);
      if(tae){tae.rig.stop();tae.face=-.25;alive(tae,{act:'pesar',gests:['ouve','vira'],every:[1.8,3.0],yawSpread:.7});tae.rig.gesto?.('ouve',2.4);}
      for(const v of[c,d])if(v){v.face=.05;alive(v,{act:'pesar',gests:['vira','inclina','testa'],every:[1.8,2.9],yawSpread:.95});v.rig.gesto?.('vira',2.2);}
      chill(0x526585,14,50,4);});
    await fade(0,.4);const line=say(LINE.sinos[0]);line.catch(()=>{});await wait(4.8);await line;await fade(1,.45);hush();
  }
  async function nevoa(){
    clearCast();hideSlopeRocks(26,49,15);chill(0x374c6e,18,58,.1);
    const horde=crowd(40,{x:11,z0:33.5,z1:37.5}),mid=crowd(32,{x:9,z0:31.5,z1:33.8,seed:41}),back=crowd(28,{x:16,z0:42,z1:50,seed:23});
    horde.dz=1.2;mid.dz=2.2;tween(12,k=>{mid.dz=2.2-2.0*k;horde.dz=1.2-1.6*k;back.dz=-2*k;});
    // cortina espessa na base da encosta (esconde o corte do relevo atrás do portão)
    const fog=mist([...band(18,30,35,14,.6,1.1,8),...band(12,28,31,10,.25,.95,14)],{size:6.8,opacity:.42,color:0x6d82a8});fog.dz=3.5;tween(12,k=>{fog.dz=3.5-7*k;});
    // 8 yokais da frente no CHÃO PLANO real (z = 27.2..28.8), marchando devagar e contínuo até o fim do plano
    host=[];const r=makeRng(12),FRONT=[['bruto',0,27.8],['bandido',-1.6,27.4],['lanceiro',1.5,27.5],['capitao',-.8,28.5],['arqueiro',.9,28.7],['bandido',2.7,28.2],['lanceiro',-2.7,28.2],['bandido',.1,29.1]];
    for(const[i,[k,x,z]]of FRONT.entries()){const a=actor(k,x,z,PI,{variant:i,acc:1.5,dec:1.5});if(!a)continue;a.rig.setArmed?.(true);host.push(a);walk(a,x,z-6.5,.46+r.range(-.03,.04));if(k!=='lanceiro'&&k!=='arqueiro')torch(a);}
    music('boss');const L=LINE.nevoa;
    if(portrait())move([.7,3.4,24.4,0,1.2,33],[.35,2.9,25.0,0,1.1,33],7,[64,66],{breathe:.02});
    else move([2.4,3.2,24.4,-.2,.8,33.5],[1.3,2.7,25.2,-.1,.7,33.5],7,[50,64],{breathe:.02});
    await fade(0,.5);await say(L[0]);
    // corte dramático rente ao chão com eles avançando em cima da lente
    for(const c_ of[horde,mid,back])c_.cull=true;
    const rear=crowd(18,{x:7.5,z0:31.2,z1:33,seed:57,fade:[30,36]});rear.cull=true;tween(6,k=>{rear.dz=-.7*k;});
    mist([...band(10,29,31.5,10,.2,1.0,21),...band(10,32.5,36,12,.7,1.1,27)],{size:5.6,opacity:.48,color:0x6d82a8});
    if(portrait())move([.2,1.35,23.5,0,1.2,29],[.1,1.25,24.2,0,1.15,28],6.5,[58,60],{breathe:.025});
    else move([.85,1.32,23.8,-.1,1.18,29],[.3,1.2,24.6,0,1.12,28],6.5,[46,60],{breathe:.025});
    const wave=mist(band(12,27.5,30,6,.15,.8,5),{size:4.0,opacity:.36,color:0x9ebcd8});tween(6.5,k=>{wave.dz=-5.5*k;});
    await say(L[1]);await fade(1,.4);hush();
  }
  async function familias(){
    await load({kind:'home',time:'noite',stage:3},true);gate=gateAndWalls();hideSlopeRocks(26,48,15);chill(0x283a5d,16,52,.1);
    const fog=mist([...band(14,29.5,34,9,.9,1.1,6),...band(10,27.5,29.5,6,.35,.78,16)],{size:5.2,opacity:.46,color:0x769fd4});tween(9,k=>{fog.dz=-4.0*k;});
    glow(0,2.8,26.8,2.8,0x9fc4ff,.24);for(const x of[-2.6,2.6])glow(x,2.3,25.9,1.8,0xffa850,.55);
    // todos no chão plano (z <= 28.6) fora do barranco vertical; mãe e filho correm lado a lado sem braço esticado
    const mom=actor('aldeao',.15,28.5,PI,{variant:1}),kid=actor('aldeao',.72,28.7,PI,{variant:3,scale:.64}),
      man=actor('aldeao',-1.25,27.9,PI,{variant:0}),old=actor('aldeao',.55,27.7,PI,{variant:2}),gal=actor('aldeao',-1.7,28.5,PI,{variant:3});
    run(man,-.85,26.15,1.45,a=>{a.face=PI;alive(a,{act:'falar',gests:['maos','vira','inclina'],every:[1.4,2.2],yawSpread:1.1});a.rig.gesto?.('maos',2.2);});
    run(mom,-.05,26.45,1.15,a=>{a.face=PI;alive(a,{act:'pesar',gests:['maos','vira','inclina'],every:[1.8,2.8],lookAt:()=>kid?.rig.root.position.clone().setY(h(kid.x,kid.z)+1.0)});});
    run(kid,.52,26.75,1.12,a=>{a.face=PI;alive(a,{act:'pesar',gests:['vira','inclina'],every:[1.6,2.6],lookAt:()=>mom?.rig.root.position.clone().setY(h(mom.x,mom.z)+1.3)});});
    run(old,1.15,26.25,1.35,a=>{a.face=PI;alive(a,{act:'falar',gests:['aceno','vira','testa'],every:[1.6,2.4],yawSpread:1.0});});
    run(gal,-1.7,26.35,1.4,a=>{a.face=PI;alive(a,{act:'pesar',gests:['vira','maos'],every:[1.5,2.5],yawSpread:1.2});});
    sfx('alert');for(const t_ of[2.9,3.5,4.2,4.9])at(t_,()=>sfx('hit',{vol:.48,pitch:.62}));
    // câmera fora do barranco em 3/4 lateral baixa (mostra a porta fechada, as famílias e a névoa chegando atrás)
    if(portrait())move([-2.6,1.65,28.6,0,1.1,26.0],[-2.1,1.5,27.8,0,1.12,25.9],3.4,[60,62],{breathe:.022});
    else move([-3.6,1.55,28.2,.1,1.1,26.0],[-2.7,1.42,27.4,.1,1.15,25.8],3.4,[46,60],{breathe:.022});
    await fade(0,.35);const line=say(LINE.familias[0]);line.catch(()=>{});await wait(portrait()?1.9:2.8);
    if(portrait())move([2.8,1.55,28.2,-.1,1.15,26.1],[2.1,1.45,27.5,-.1,1.18,25.9],4.5,[58,60],{breathe:.022});
    else move([3.5,1.48,27.9,-.2,1.12,26.2],[2.7,1.38,27.2,-.2,1.16,26.0],4.5,[44,58],{breathe:.022,focus:.25});
    await line;await wait(.5);await fade(1,.35);hush();
  }
  async function voz(){
    clearCast();gate=gateAndWalls();hideSlopeRocks(26,48,15);chill(0x18253e,12,38,.1);
    glow(0,1.5,25.9,3.2,0x4f86d8,.48);glow(0,.28,25.1,1.9,0x8fc8ff,.38);
    // figura misteriosa de costas para a câmera diante da porta (não revela quem é)
    const guard=actor('aluno',.35,23.6,0,{variant:0,weapon:'none'});
    alive(guard,{act:'pesar',gests:['inclina','vira'],every:[2.4,3.8],yawSpread:.28});
    at(.9,()=>{if(guard)guard.rig.gesto?.('inclina',2.6);});
    music(null);amb(null);
    if(portrait())move([-.7,1.65,20.2,.1,1.55,25.4],[-.25,1.55,21.6,.1,1.55,25.4],6,[54,56],{focus:.35,breathe:.014});
    else move([-1.15,1.62,20.4,.15,1.5,25.4],[-.35,1.52,22.0,.1,1.52,25.4],6,[40,56],{focus:.35,breathe:.014});
    await fade(0,.45);await wait(.85);await say(LINE.voz[0],false,WHO.voz);await wait(.45);hush();
  }
  async function portao(){
    // corte contínuo do plano anterior: o portão escancara e os invasores entram pelo chão plano (nunca voando!)
    hideSlopeRocks(26,48,15);
    at(.08,()=>{sfx('cage');tween(1.4,k=>gate.open(k));shake=.28;});
    const fog=mist([...band(12,26.8,31,6.5,.9,.9,3),...band(8,29,33,9,1.2,1.1,9)],{size:5.4,opacity:.4,color:0x7690b8});fog.dz=3.2;tween(6.5,k=>{fog.dz=3.2-10*k;});
    for(const[i,[x,z,tx,tz]]of[[-.55,26.6,-2.9,11.5],[.75,26.9,2.8,12.5],[-1.1,27.8,-1.5,10],[1.05,28.1,1.4,10.5]].entries()){
      const a=actor('aldeao',x*.8,z,PI,{variant:i,acc:3.6});
      run(a,x*.65,23.2,2.85,v=>{v.rig.gesto?.('vira',1.2);run(v,tx,tz,2.6);});}
    // yokais posicionados em z = 27.0..28.6 (chão real <= 0.25m, NUNCA em z=32..36 flutuando)
    for(const[i,[x,z]]of[[0,27.1],[-1.15,27.8],[1.2,28.1],[-.2,28.7]].entries()){
      const a=actor(HOST[i],x,z,PI,{variant:i,acc:2.4});if(!a)continue;a.rig.setArmed?.(true);a.rig.setGuard?.(i%2===0);
      run(a,x,21.5-i*.4,1.95,v=>run(v,x*2.1,16.5-i*.9,1.45));if(i<2)torch(a);}
    move(portrait()?[1.1,2.4,13.6,0,1.2,25]:[2.3,2.7,15.8,-.2,1.05,25.2],portrait()?[.45,2.05,15.2,0,1.2,25]:[1.15,2.2,17.8,-.15,1.05,25.2],7,portrait()?[60,62]:[46,60],{breathe:.025});
    music('boss');sfx('alert');const line=say(LINE.portao[0]);line.catch(()=>{});await wait(3.8);await line;await fade(1,.35);hush();
  }
  async function escada(){
    clearCast();const door=stairs();door.open(0);chill(0x1b2946,16,52,.1);
    const ren=actor('ren',0,8.7,0),a=actor('bandido',.15,12.2,PI,{variant:1}),b=actor('bandido',2.0,11.4,-2.3,{variant:2}),c=actor('lanceiro',-2.0,12.4,2.3,{variant:0}),d=actor('arqueiro',-1.2,16.2,PI,{variant:1});
    const e=actor('bandido',2.6,14.6,-2.7,{variant:4}),f=actor('capitao',-2.7,14.9,2.7,{variant:5});
    torch(e,'L');torch(f,'L');
    // todos vivos e armados desde o quadro 0 (nenhuma estátua esperando a deixa!)
    ren?.rig.setArmed?.(true);ren?.rig.setCombat?.(true);
    for(const v of[a,b,c,e,f])if(v){v.rig.setArmed?.(true);v.rig.setGuard?.(true);v.rig.setLook?.(ren?.rig.root.position);}
    if(d){d.rig.setArmed?.(true);d.rig.setLook?.(ren?.rig.root.position);}
    // leve circulação de cerco antes da vez de cada um
    walk(b,1.75,10.6,.65);walk(c,-1.7,11.2,.6);walk(e,2.05,13.1,.55);walk(f,-2.15,13.3,.55);
    const fog=mist(band(10,18,23,9,1,.95,11),{size:6.2,opacity:.28});tween(14,k=>{fog.dz=-5*k;});
    const hitAt=(x,c_=0xbfe4ff,n=12)=>ignite(x,c_,n,1.2);
    // lança fincada ao LADO (x = 1.02), nunca cortando o rosto do Ren!
    const lg=geo();beam(lg,0,.95,0,.05,1.9,.05,0x4a3020);beam(lg,0,1.72,0,.09,.14,.09,0x8e2018,6);
    const spear=fixed(lg),tg_=new THREE.ConeGeometry(.055,.32,4),tm_=new THREE.MeshBasicMaterial({color:0xc8d4dc}),tip=new THREE.Mesh(tg_,tm_);tip.position.y=2.05;spear.add(tip);
    const SX=1.02,SZ=8.96;spear.position.set(SX,h(SX,SZ)+STEP(SZ),SZ);add(spear,()=>{spear.geometry.dispose();tg_.dispose();tm_.dispose();});
    const Y=STEP(8.7);
    // câmeras cinematográficas com margem acima da legenda para nunca cortar Ren na cintura
    const close=(sx,sideFocus=.3)=>{if(portrait())move([sx*1.85,Y+1.45,11.8,0,Y+1.05,8.85],[sx*1.55,Y+1.38,11.35,0,Y+1.02,8.85],1.6,[50,52],{breathe:.025,roll:sx*.035,focus:sideFocus});
      else move([sx*2.05,Y+1.38,11.45,0,Y+1.08,8.85],[sx*1.72,Y+1.32,11.0,0,Y+1.05,8.85],1.6,[40,50],{breathe:.025,roll:sx*.035,focus:sideFocus});};
    const wide=(k=0)=>{if(portrait())move([.8,2.65,14.6,0,1.25,9.0],[.5,2.4,13.4,0,1.2,8.7],4.5,[58,60],{breathe:.02});
      else move([4.9-k*.8,1.55,13.6,-.1,1.35,9.2],[3.1-k*.5,2.15,12.6,-.1,1.22,8.85],4.5,[46,62],{breathe:.02,roll:.015});};
    at(.1,()=>{run(a,.08,9.9,1.95);});
    at(.75,()=>close(1,.3));
    at(.9,()=>{turn(ren,a);play(ren,'light1',{dur:.6});play(a,'light1',{dur:.8});sfx('swing');});
    at(1.35,()=>{hitAt(a);play(a,'hurt_head',{dur:.7});sfx('hit');shake=.18;run(b,1.2,9.65,2.2);});
    // a não congela depois de levar o golpe: cambaleia até ser atingido pelo k_spin
    at(2.0,()=>{if(a)play(a,'stagger',{dur:1.5,loop:true,fade:.12});});
    at(2.15,()=>wide(0));
    at(2.4,()=>{turn(ren,b);play(b,'light2',{dur:.8});play(ren,'light3',{dur:.75});sfx('swing_heavy');});
    at(2.9,()=>{hitAt(b,0xbfe4ff,18);play(b,'death',{dur:1.2});sfx('hit_heavy');shake=.26;run(c,-.95,9.85,2.25);});
    at(3.9,()=>close(-1,.28));
    at(4.1,()=>{turn(ren,c);play(c,'thrust',{dur:.9});play(ren,'k_spin',{dur:.95});sfx('swing_heavy');});
    at(4.65,()=>{hitAt(c);hitAt(a);play(c,'death',{dur:1.2});play(a,'death',{dur:1.3});sfx('hit_heavy');shake=.34;run(e,1.55,10.75,1.25);run(f,-1.65,10.85,1.25);});
    // arqueiro puxa o arco antes de atirar (nada de flecha saindo do nada!)
    at(4.95,()=>{if(d){turn(d,ren);play(d,'bow_draw',{dur:.55});}});
    at(5.35,()=>wide(1));
    at(5.6,()=>{turn(ren,d);play(d,'shoot',{dur:.7});sfx('bow_shoot');arrow(V(-1.2,1.5,16),V(-.05,1.3,8.85),.45,()=>{hitAt(ren,0xff7a40,8);play(ren,'hurt_gut',{dur:.8});sfx('arrow_hit');shake=.28;});});
    at(6.5,()=>{run(e,.72,10.05,1.5);});
    at(7.0,()=>{turn(ren,e);play(e,'light1',{dur:.85});sfx('swing');});
    at(7.45,()=>{hitAt(ren,0xff7a40,10);play(ren,'hurt_head',{dur:.8});sfx('hit_heavy');shake=.32;if(d){turn(d,ren);play(d,'bow_draw',{dur:.55});}});
    // sem teleporte de e/f: eles simplesmente param e recuam um passo com tochas erguidas observando Ren cair
    at(8.3,()=>{play(d,'shoot',{dur:.7});arrow(V(-1.2,1.65,15.8),V(.05,1.15,8.8),.4,()=>{hitAt(ren,0xff7a40,8);sfx('arrow_hit');if(ren)ren.face=0;play(ren,'kneel',{dur:1.2,fade:.25});shake=.24;});});
    at(9.1,()=>{music(null);for(const[v,x,z]of[[e,2.6,11.6],[f,-2.7,11.4]])if(v){v.rig.setGuard?.(true);walk(v,x,z,.75);}
      if(portrait())move([-1.95,Y+1.4,12.1,0,Y+.82,8.85],[-1.55,Y+1.15,11.5,0,Y+.62,8.85],4.4,[54,56],{breathe:.02,focus:.35});
      else move([-2.2,1.95,12.25,0,Y+.85,8.85],[-1.65,1.55,11.55,0,Y+.58,8.85],4.4,[42,56],{breathe:.02,focus:.35});});
    // final dramático sobre os degraus: Ren permanece ajoelhado, cabeça caída e olhos fechados, sem atravessar a pedra
    at(10.8,()=>{sfx('cloth');if(ren){tween(.5,k=>{ren.eyes=.5+.5*k;});play(ren,'kneel',{dur:2.2,fade:.45});}});
    at(12.2,()=>{if(ren){ren.eyes=1;G.fx.dust?.(V(-.1,.12,8.75),8);}});
    wide(0);
    await fade(0,.3);let dur=0;events.push(dt=>{dur+=dt;return false;});const L=LINE.escada;
    await say(L[0]);if(!advance&&dur<8.4)await wait(8.4-dur);await say(L[1]);if(dur<13.8&&!advance)await wait(13.8-dur);await fade(1,.45);hush();
  }
  async function jaulas(){
    clearCast();chill(0x4c6682,8,34,.1);let front=null;
    for(const[i,[x,z,yaw]]of[[-1.7,14.5,.15],[1.7,15.8,-.2],[-.2,19,0]].entries()){
      const g=new THREE.Group();g.position.set(x,h(x,z),z);g.rotation.y=yaw+PI;g.add(propMesh('cagebase',G.quality));const door=propMesh('cagedoor',G.quality);door.position.set(-.76,0,.86);g.add(door);add(g);
      if(i===0){
        // sem hold rígido que deixava os braços em T/mãos flutuando: atuação viva de desespero e súplica
        const c=Math.cos(yaw+PI),sn=Math.sin(yaw+PI),v=actor('aldeao',x+sn*.42,z+c*.42,yaw+PI,{variant:1,lift:.17});
        if(v){alive(v,{act:'pesar',gests:['maos','inclina','testa'],every:[2.0,3.2],lookAt:()=>G.camera.position});v.rig.gesto?.('maos',2.6);front=v;}
      }else{
        const v=actor('aldeao',x,z,yaw+PI,{variant:i+1,lift:.17});
        if(i===1&&v)v.rig.activity?.('preso');else play(v,'kneel',{dur:1.8});
      }
      glow(x,2.3,z,1.6,0x4f8cff,.55);
    }
    for(const[i,[x,z]]of[[-3.9,18],[3.6,16]].entries()){
      const a=actor(HOST[i+1],x,z,x<0?PI*.7:-PI*.7,{variant:i+3});
      if(a){a.rig.setArmed?.(true);alive(a,{act:'pesar',gests:['vira'],every:[3.0,4.5],yawSpread:.7});torch(a,'L');}
    }
    const fog=mist([...band(10,17,24,9,.9,.95,21),...band(6,9,13,7,.3,.75,22)],{size:6.2,opacity:.32,color:0xa8c0d4});tween(8,k=>{fog.dz=-3*k;});
    const p=new THREE.Vector3(-1.7,1.5,13.9);if(front){for(let i=0;i<20;i++)stepActor(front,1/30);front.rig.bonePos('head',p);p.y-=h(p.x,p.z);}
    // câmera deslocada lateralmente (0.34m) em relação ao rosto -> linha de visão atravessa o vão livre entre duas barras!
    const fy=p.y+.02,ox=-Math.sin(.15)*2.0,oz=-Math.cos(.15)*2.0,sx=.34;
    if(portrait())move([p.x+ox+sx,fy+.06,p.z+oz,p.x,fy-.12,p.z],[p.x+ox*.72+sx*.8,fy+.03,p.z+oz*.72,p.x,fy-.08,p.z],6.5,[42,42],{focus:.45,breathe:.012});
    else move([p.x+ox+sx,fy+.05,p.z+oz,p.x,fy-.1,p.z],[p.x+ox*.68+sx*.8,fy+.02,p.z+oz*.68,p.x,fy-.05,p.z],6.5,[36,44],{focus:.45,breathe:.012});
    sfx('cage');await fade(0,.5);await say(LINE.jaulas[0]);await fade(1,.5);hush();
  }
  async function sino(){
    dropWorld();shot.cam=null;music(null);amb(null);focusTo=0;
    await wait(1.3);sfx('bell');await wait(.65);
    const first=say(LINE.sino[0],true);first.catch(()=>{});await frames(3);await load({kind:'home',time:'aurora',stage:3},true);amb(null);await first;hush();
  }
  let renW=null;
  async function olhos(){
    gate=gateAndWalls();
    renW=actor('ren',0,12,0);const tae=actor('monge',2.4,12.8,-1.85);
    if(renW){renW.eyes=1;play(renW,'kneel',{dur:1.4,instant:true});for(let i=0;i<45;i++)stepActor(renW,1/30);}
    if(renW&&tae)alive(tae,{act:'pesar',gests:['ouve','inclina'],every:[2.4,3.8],lookAt:()=>renW.rig.root.position.clone().setY(h(renW.x,renW.z)+.95)});
    const p=new THREE.Vector3();renW?.rig.bonePos('head',p);const hy=p.y-h(p.x,p.z)+.09;
    const near=portrait()?1.25:1.05;
    move([p.x+.26,hy-.02,p.z+near+.32,p.x,hy,p.z],[p.x+.06,hy+.01,p.z+near-.04,p.x,hy,p.z],6,[34,30],{focus:.55,breathe:.012});
    glow(p.x-1.2,hy+.5,p.z-1.4,2.2,0xffc27a,.36);
    sfx('bell',{pitch:.84});music('titulo');
    at(1.6,()=>tween(.6,k=>{if(renW)renW.eyes=1-k;}));
    await fade(0,.8);await wait(.85);await say(LINE.olhos[0]);await wait(.5);await fade(1,.6);hush();if(renW)delete renW.eyes;
  }
  async function tae(){
    clearCast();if(G.world){G.world.weather='vento';}chill(0x8884a8,20,62,.1);
    const ren=actor('ren',-.55,15.6,.12),t_=actor('monge',.78,16.15,-.18);ren?.rig.setArmed?.(false);
    // névoa suave na boca do torii esconde o paredão/pedras flutuantes ao fundo e dá profundidade épica
    const fog=mist([...band(12,24.5,29,6,.9,1.25,17),...band(12,28,36,11,1.6,1.4,19)],{size:6.4,opacity:.48,color:0xbac9df});tween(14,k=>{fog.dz=-3*k;});
    // atuação viva no plano final: Ren dá um passo à frente, troca um olhar com Tae e volta ao torii
    at(.9,()=>{walk(ren,-.38,16.65,.62,()=>{if(ren)ren.face=0;});});
    alive(t_,{act:'pesar',gests:['ouve','inclina'],every:[2.8,4.2],yawSpread:.35});
    at(2.4,()=>{if(t_&&ren)t_.rig.setLook?.(ren.rig.root.position.clone().setY(h(ren.x,ren.z)+1.5));if(ren&&t_)ren.rig.setLook?.(t_.rig.root.position.clone().setY(h(t_.x,t_.z)+1.45));});
    at(5.0,()=>{if(t_)t_.rig.setLook?.(null);if(ren)ren.rig.setLook?.(null);});
    for(const x of[-3,3]){glow(x,2.2,22.8,2.2,0xffa850,.62);glow(x,4.6,22.8,1.8,0xffc070,.5);}glow(0,5.7,22.8,5,0xffb060,.24);
    for(const[x,z]of[[-4,11],[4,18],[-4,20]])glow(x,1.7,z,1.5,0xffb45a,.45);
    music('titulo');
    if(portrait())move([.35,1.75,11.6,0,2.75,23],[.12,2.05,13.0,0,3.15,23],12,[64,64],{breathe:.016});
    else move([1.05,1.55,11.4,0,2.65,23],[.35,1.78,12.85,0,3.05,23],12,[48,60],{breathe:.016});
    await fade(0,.85);await say(LINE.tae[0]);
    const title=make('div','cut-title');title.append(make('span',null,'Névoa de'),make('b',null,'Kurogane'),make('i'));ui.el.append(title);
    sfx('bell');await say(LINE.tae[1]);hush();await wait(2.2);await fade(1,.75);title.remove();
  }
  const SHOTS=[paz,sinos,nevoa,familias,voz,portao,escada,jaulas,sino,olhos,tae];

  // ---- tela
  function mount(){
    const el=make('div','cut'),black=make('div','cut-black'),cap=make('div','cut-cap'),big=make('div','cut-big'),skip=make('button','cut-skip','Pular');
    for(const c of[cap,big]){c.append(make('small',null,'Tae'),make('p'));c.hidden=true;c.setAttribute('aria-live','polite');}
    skip.type='button';skip.addEventListener('pointerdown',e=>e.stopPropagation());skip.addEventListener('click',e=>{e.stopPropagation();abort();});
    el.append(black,make('i','cut-bar top'),make('i','cut-bar bot'),cap,big,skip);
    const next=()=>{if(lineT>.25)advance=true;};
    el.addEventListener('pointerdown',e=>{e.preventDefault();next();});
    const key=e=>{if(e.code==='Tab'||(e.target===skip&&(e.code==='Enter'||e.code==='Space')))return;e.preventDefault();e.stopPropagation();if(!e.repeat)next();};
    addEventListener('keydown',key,true);document.body.append(el);black.style.opacity=fadeV=1;
    ui={el,black,cap,big,next,remove(){removeEventListener('keydown',key,true);el.remove();}};
  }
  function abort(){if(!on||dead)return;dead=true;for(const w of waits)w.rej(ABORT);waits.clear();}

  return{
    get active(){return on;},
    get shot(){return on&&shot?shot.id:null;},
    skip:abort,
    async play({first=false}={}){
      if(on)return;on=true;dead=false;shake=0;ct=0;focusTo=focusV=0;G.state='cut';G.ui.hud(false);G.ui.setPrompt(null);G.input.reset();G.input.unlockPointer();mount();
      try{for(const f of SHOTS){shot={id:f.name,cam:shot?.cam||null,fov:shot?.fov||[46,66],roll:0,scale:1};events.length=0;t=0;await f();}}
      catch(e){if(e!==ABORT)console.error('abertura',e);}
      finally{
        waits.clear();G.focus=0;
        try{await G.ui.fade(true,0);}catch(e){console.error(e);}
        try{dropWorld();}catch(e){console.error(e);}
        ui.remove();ui=null;shot=null;on=false;G.input.reset();G.state='choice';
        const c=G.camera;c.rotation.z=0;c.fov=portrait()?72:58;c.updateProjectionMatrix();
      }
    },
    update(dt){
      if(!on||dead)return;
      const I=G.input;if(I.device==='pad'){if(['dodge','light','heavy','interact'].some(n=>I.pressed(n)))ui.next();}
      t+=dt;ct+=dt;shake=Math.max(0,shake-dt*.85);
      focusV+=(focusTo-focusV)*Math.min(1,dt*3.5);G.focus=focusV;
      try{
        for(let i=0;i<events.length;i++){const e=events[i];if(e(dt)){const j=events.indexOf(e);if(j>=0){events.splice(j,1);i--;}}}
        const rdt=dt*(shot?.scale||1);for(const a of actors)stepActor(a,rdt);
      }catch(e){console.error('cena',e);}
      for(const w of [...waits]){if(!waits.has(w))continue;if(w.test(dt)){waits.delete(w);w.res();}}
    },
    camera(c){
      if(!on||!shot?.cam||!G.world)return false;
      const o=shot.cam(),cm=calm();
      c.position.set(o[0],o[1],o[2]);c.lookAt(o[3],o[4],o[5]);
      if(!cm&&shot.roll)c.rotateZ(shot.roll);
      if(shake>0&&!cm&&G.settings.shake!==false){const q=shake*shake*.32;c.position.x+=(Math.sin(ct*61)*.6+(Math.random()-.5)*.4)*q;c.position.y+=(Math.cos(ct*47)*.6+(Math.random()-.5)*.4)*q;}
      const fov=shot.fov[portrait()?1:0];if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix();}
      return true;
    }
  };
}
