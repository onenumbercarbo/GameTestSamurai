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

const ABORT=Symbol('pular'),FADE=.35,LINE=Object.fromEntries(CUT.map(c=>[c.id,c.lines])),WHO=Object.fromEntries(CUT.map(c=>[c.id,c.who||'Tae']));
const PI=Math.PI;
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

export function createCutscene(G){
  // falas de libertação e resgate, de vez em quando; o primeiro de cada tipo fica para o sussurro que ensina
  const ear=(ev,lines,gap)=>{let last=null,n=0;G.bus?.on(ev,()=>{if(last===null){last=G.time;return;}if(G.time-last<gap)return;last=G.time;G.ui?.whisper?.(lines[n++%lines.length]);});};
  ear('foe:freed',LIBERTOS,40);{let last=null,n=0;G.bus?.on('villager:saved',()=>{const L=G.run?.region==='alagada'?AFOGADOS.map(a=>a.text):G.run?.region==='montanha'?GELADOS.map(a=>a.text):RESGATADOS;if(last===null){last=G.time;return;}if(G.time-last<45)return;last=G.time;G.ui?.whisper?.(L[n++%L.length]);});}
  let on=false,dead=false,ui=null,shot=null,t=0,lineT=0,advance=false,shake=0,fadeV=1,floor=null;
  const waits=new Set(),actors=[],extras=[],events=[];
  const h=(x,z)=>G.world?G.world.heightAt(x,z):0;
  const sfx=(n,o)=>{try{G.audio.sfx(n,o);}catch(e){console.error(e);}},music=n=>{try{G.audio.music(n);}catch(e){console.error(e);}};
  const portrait=()=>innerWidth<innerHeight;

  // ---- tempo: tudo avança por update(dt), então pular ou esconder a aba nunca deixa relógio solto
  const until=test=>new Promise((res,rej)=>{if(dead)return rej(ABORT);waits.add({test,res,rej});});
  const wait=s=>{let left=s;return until(dt=>(left-=dt)<=0);};
  const fade=to=>{const from=fadeV;let k=0;return until(dt=>{k=Math.min(1,k+dt/FADE);fadeV=from+(to-from)*k;ui.black.style.opacity=fadeV;return k>=1;});};
  const frames=n=>until(()=>--n<=0);
  async function say(text,big,who='Tae'){
    const c=big?ui.big:ui.cap;c.querySelector('small').textContent=who;(big?ui.cap:ui.big).hidden=true;c.hidden=false;c.querySelector('p').textContent=text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');
    let left=1.35+.04*text.length;lineT=0;advance=false;
    await until(dt=>{lineT+=dt;left-=dt;return left<=0||advance;});advance=false;
  }
  const hush=()=>{ui.cap.hidden=true;ui.big.hidden=true;};

  // ---- figurantes e adereços
  function actor(kind,x,z,yaw,opt={}){
    let rig;try{rig=createCharacter(G,kind,opt);}catch(e){console.error('cena',e);return null;}
    const a={rig,x,z,y:opt.lift||0,yaw,face:yaw,to:null,speed:1.2};G.scene.add(rig.root);actors.push(a);place(a);rig.update(.001);return a;
  }
  const place=a=>{a.rig.root.position.set(a.x,h(a.x,a.z)+a.y+(floor?floor(a.x,a.z):0),a.z);a.rig.root.rotation.y=a.yaw;a.rig.root.rotation.z=a.tip||0;};
  const play=(a,name,o)=>a?.rig.play(name,o);
  const walk=(a,x,z,speed)=>{if(!a)return;a.to={x,z};a.speed=speed;};
  function stepActor(a,dt){
    let v=0;if(a.to){const dx=a.to.x-a.x,dz=a.to.z-a.z,d=Math.hypot(dx,dz);if(d<.08){a.to=null;a.arrive?.();}else{v=Math.min(a.speed,d*3+.3);a.x+=dx/d*v*dt;a.z+=dz/d*v*dt;a.face=Math.atan2(dx,dz);}}
    a.yaw+=angleDelta(a.yaw,a.face)*Math.min(1,dt*11);a.rig.locomotion(0,v);place(a);a.rig.update(dt);
    if(a.hands)hands(a);
    if(a.eyes!==undefined&&a.rig.U?.uM)a.rig.U.uM.value[0]=a.eyes;// pálpebras comandadas pela cena
  }
  const ARM={L:[6,7,8],R:[10,11,12]},mA=new THREE.Matrix4(),mB=new THREE.Matrix4(),qR=new THREE.Quaternion(),qI=new THREE.Quaternion(),vS=new THREE.Vector3(),vH=new THREE.Vector3(),vT=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),ZERO=new THREE.Vector3();
  function hands(a){
    const rig=a.rig,bones=rig.mesh.skeleton.bones;rig.root.updateMatrixWorld(true);mB.copy(rig.mesh.matrixWorld).invert();
    for(const side in a.hands){const o=a.hands[side],k=typeof o.k==='function'?o.k():o.k??1;if(!(k>0))continue;const ids=ARM[side];
      vS.setFromMatrixPosition(bones[ids[0]].matrixWorld);vH.setFromMatrixPosition(bones[ids[2]].matrixWorld).sub(vS).normalize();vT.copy(o.at()).applyMatrix4(mB).sub(vS).normalize();
      qR.setFromUnitVectors(vH,vT);qR.slerp(qI,1-k);mA.compose(vS,qR,ONE).multiply(new THREE.Matrix4().makeTranslation(-vS.x,-vS.y,-vS.z));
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
  // ações marcadas no relógio do quadro
  const at=(sec,f)=>{let left=sec;events.push(dt=>{if((left-=dt)>0)return false;f();return true;});};
  const ignite=(a,c=0xffd58a,n=10,y=1.15)=>{if(!a)return;const p=V(a.x,y,a.z);G.fx.sparks?.(p,n);G.fx.burst?.(p,c,6);};

  function clearCast(){
    for(const a of actors){G.scene.remove(a.rig.root);a.rig.dispose();}actors.length=0;floor=null;
    for(const e of extras){G.scene.remove(e.obj);e.dispose?.();}extras.length=0;events.length=0;G.fx.clear();
  }
  function dropWorld(){clearCast();G.world?.dispose();G.world=null;}
  // carrega o mundo com a tela preta; home fictício só para a noite do cerco (G.home não é tocado)
  async function load(o,fake){
    dropWorld();await frames(2);
    const host=fake?Object.create(G,{home:{value:{level:()=>3,working:()=>0,placedAt:()=>null,plots:[]}}}):G;
    G.look=lookFor(o.time,o.weather||'limpo',o.kind);
    G.world=createWorld(host,{seed:7,stage:1,weather:'limpo',...o,...(o.kind==='home'?{home:host.home}:{})});
    try{G.audio.ambience({time:o.time,weather:o.weather||'limpo',kind:o.kind});}catch(e){console.error(e);}
    await frames(1);
  }
  // câmera: de um enquadramento ao outro em 'dur' segundos; alturas relativas ao chão
  function move(a,b,dur,fov=[46,66]){
    const P=k=>{const[x,y,z,lx,ly,lz]=k;return[x,h(x,z)+y,z,lx,h(lx,lz)+ly,lz];};const A=P(a),B=P(b),O=new Array(6);
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    t=0;shot.cam=()=>{const e=calm?.75:clamp(t/dur),s=e*.4+e*e*(3-2*e)*.6;// movimento reduzido: câmera parada
      for(let i=0;i<6;i++)O[i]=A[i]+(B[i]-A[i])*s;return O;};shot.fov=fov;
  }

  // ---- cenários montados pela cena: névoa, portas, escada e tochas azuis
  const fixed=(g,q=G.quality)=>new THREE.Mesh(g.build(),solidMaterial(false,q));
  const geo=()=>{const g=new Geo();g.rnd=makeRng(9).next;g.baseY=0;return g;};
  const beam=(g,x,y,z,w,h_,d,c=0x54391f,m=4)=>{g.color(c,.12).mat(m,m===5?.6:0,.03).push(x,y,z).box(w,h_,d,{cy:true}).pop();};
  // porta de duas folhas com telhado; open(0..1) abre para dentro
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
    const puffs=list.map(([x,y,z,k=1],i)=>{const m=new THREE.SpriteMaterial({map:tex,color,opacity:opacity*(.75+rnd.next()*.4),transparent:true,depthWrite:false});mats.push(m);const s=new THREE.Sprite(m);s.scale.set(size*k*1.5,size*k*.75,1);s.userData={x,y,z,p:rnd.next()*6.28};s.renderOrder=7;grp.add(s);return s;});
    add(grp,()=>{for(const m of mats)m.dispose();tex.dispose();});
    const o={dz:0,dy:0};let time=0;events.push(dt=>{time+=dt;for(const s of puffs){const u=s.userData,z=u.z+o.dz;s.position.set(u.x+Math.sin(time*.35+u.p)*.7,h(u.x,z)+u.y+o.dy+Math.sin(time*.5+u.p)*.2,z);}return false;});return o;
  }
  const band=(n,z0,z1,w,y=1,k=1,seed=4)=>{const r=makeRng(seed);return Array.from({length:n},(_,i)=>[(((i+.5)/n)*2-1)*w+r.range(-1,1),y+r.range(-.4,.8),r.range(z0,z1),k*r.range(.75,1.2)]);};
  // chama fria: gota azul com miolo claro
  const drop=(r,hh)=>new THREE.LatheGeometry([[0,0],[r*.75,hh*.12],[r,hh*.28],[r*.6,hh*.55],[r*.22,hh*.8],[0,hh]].map(([x,y])=>new THREE.Vector2(x,y)),7);
  const fireMat=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
  // tocha na mão esquerda de um fantasma
  function torch(a){
    if(!a)return;const g=new THREE.Group(),sg=new THREE.CylinderGeometry(.022,.03,.95,5).translate(0,.12,0),sm=new THREE.MeshBasicMaterial({color:0x2a1c14}),og=drop(.075,.34).translate(0,.58,0),ig=drop(.038,.18).translate(0,.6,0),om=fireMat(0x2f7dff,.85),im=fireMat(0xcff4ff,.9);
    const outer=new THREE.Mesh(og,om),inner=new THREE.Mesh(ig,im);g.add(new THREE.Mesh(sg,sm),outer,inner);add(g,()=>{for(const o of[sg,sm,og,ig,om,im])o.dispose();});
    const halo=glow(a.x,2,a.z,.9,0x3f8cff,.34),tg=new THREE.Vector3();hold(a,'L',()=>rel(a,.34,1.22,.42,tg),.9);let k=a.x*3;
    events.push(dt=>{k+=dt*11;a.rig.bonePos('haL',g.position);const f=1+.16*Math.sin(k)*Math.sin(k*.43);outer.scale.set(1,f,1);inner.scale.set(1,2-f,1);outer.position.y=.58*(1-f);inner.position.y=.6*(f-1);halo.position.set(g.position.x,g.position.y+.78,g.position.z);return false;});
  }
  // multidão ao longe: silhuetas instanciadas (um desenho por tipo) com a tocha erguida
  // quatro figuras: lança, chapéu largo, elmo de chifres e estandarte rasgado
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
  // material das silhuetas: os pés somem na névoa e o contraste cai com a distância; os olhos ficam
  function ghostMat(near,far){
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    mat.onBeforeCompile=sh=>{sh.uniforms.uMist={value:new THREE.Color(0x67799d)};sh.uniforms.uNF={value:new THREE.Vector2(near,far)};
      sh.vertexShader='varying vec2 vGh;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvGh=vec2((modelMatrix*instanceMatrix*vec4(transformed,1.0)).z,position.y);');
      sh.fragmentShader='varying vec2 vGh;uniform vec3 uMist;uniform vec2 uNF;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(diffuseColor.g<0.6){float gf=smoothstep(uNF.x,uNF.y,vGh.x)*0.9;float gb=(1.0-smoothstep(0.0,1.0,vGh.y))*0.85;diffuseColor.rgb=mix(diffuseColor.rgb,uMist,max(gf,gb));}');};
    mat.customProgramCacheKey=()=>'ghost';return mat;
  }
  function crowd(n,{x=15,z0=34,z1=50,seed=17,gap=0,fade=[31.2,36.5]}={}){
    const r=makeRng(seed),list=[],cols=Math.ceil(Math.sqrt(n*2.2)),rows=Math.ceil(n/cols);
    for(let i=0;i<n;i++){const cx=((i%cols+.5+(Math.floor(i/cols)%2)*.5)/cols*2-1)*x+r.range(-.9,.9),cz=z0+(Math.floor(i/cols)+.5)/rows*(z1-z0)+r.range(-1,1);if(Math.abs(cx)<gap&&cz<z0+5)continue;list.push({x:cx,z:cz,s:r.range(.9,1.12),sy:r.range(.82,1.22),p:r.next()*6.28,w:r.range(1.7,3.4),lean:r.range(-.09,.09),yaw:r.range(-.45,.45),v:(i*7+Math.floor(r.next()*2))%4});}
    const mat=ghostMat(...fade),geos=[0,1,2,3].map(silhouette),og=drop(.11,.42),ig=drop(.055,.22),om=fireMat(0x2f7dff,.8),im=fireMat(0xd4f6ff,.85);
    const bodies=geos.map((g,v)=>new THREE.InstancedMesh(g,mat,Math.max(1,list.filter(o=>o.v===v).length))),torches=list.filter(o=>o.v===1||o.v===2),outer=new THREE.InstancedMesh(og,om,torches.length),inner=new THREE.InstancedMesh(ig,im,torches.length),grp=new THREE.Group();
    for(const m of[...bodies,outer,inner]){m.frustumCulled=false;grp.add(m);}
    add(grp,()=>{for(const o of[mat,...geos,og,ig,om,im])o.dispose();for(const m of[...bodies,outer,inner])m.dispose();});
    // banco de névoa nos pés, descendo junto
    const feet=mist(list.filter((_,i)=>i%4===1).map(u=>[u.x,.3,u.z-.5,r.range(.8,1.2)]),{size:2.6,opacity:.34,color:0x8a9cbe});
    const o={dz:0,cull:false},mx=new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler(),p=new THREE.Vector3(),sc=new THREE.Vector3(),top=new THREE.Vector3(),ZERO=new THREE.Matrix4().makeScale(0,0,0);let time=0;
    const tick=dt=>{time+=dt;feet.dz=o.dz;const at_=[0,0,0,0];let i=0;for(const u of list){
        const z=u.z+o.dz,step=Math.sin(time*u.w+u.p),y=h(u.x,z)-.12+Math.abs(step)*.07;
        // no plano de perto, quem ficaria cortado pela borda de cima some dentro da névoa
        const out=o.cull&&top.set(u.x,y+(u.v%3===0?3:2.3)*u.sy,z).project(G.camera).y>.76;
        mx.compose(p.set(u.x,y,z),q.setFromEuler(eu.set(0,u.yaw,u.lean+step*.035)),sc.set(u.s,u.sy,u.s));bodies[u.v].setMatrixAt(at_[u.v]++,out?ZERO:mx);
        if(u.v===1||u.v===2){const f=1+.22*Math.sin(time*9+u.p*3)*Math.sin(time*4.1+u.p);p.set(u.x+(u.v===1?.6:.68)*u.s,y+(u.v===1?1.82:2.3)*u.sy,z);mx.compose(p,q.identity(),sc.set(u.s,u.s*f,u.s));outer.setMatrixAt(i,out?ZERO:mx);inner.setMatrixAt(i,out?ZERO:mx);i++;}}
      bodies.forEach((m,v)=>{m.count=at_[v];});for(const m of[...bodies,outer,inner])m.instanceMatrix.needsUpdate=true;return false;};
    tick(0);events.push(tick);return o;
  }
  // o céu do mapa esfria e a neblina chega mais perto, aos poucos
  function chill(to,near,far,dur){const f=G.scene.fog;if(!f)return;const c0=f.color.clone(),c1=new THREE.Color(to),n0=f.near,f0=f.far;let k=0;events.push(dt=>{k=Math.min(1,k+dt/dur);f.color.lerpColors(c0,c1,k);f.near=n0+(near-n0)*k;f.far=f0+(far-f0)*k;return k>=1;});}
  const tween=(dur,f)=>{let k=0;events.push(dt=>{k=Math.min(1,k+dt/dur);f(k*k*(3-2*k));return k>=1;});};
  const run=(a,x,z,sp,then)=>{if(!a)return;walk(a,x,z,sp);a.arrive=()=>{a.arrive=null;then?.(a);};};
  const turn=(x,o)=>{if(x&&o)x.face=Math.atan2(o.x-x.x,o.z-x.z);};
  const amb=o=>{try{G.audio.ambience(o);}catch(e){console.error(e);}};
  const HOST=['bandido','lanceiro','bandido','arqueiro','lanceiro','capitao','bandido','lanceiro','bruto','bandido'];

  // ---- os quadros
  let gate=null,host=[];
  async function paz(){
    await load({kind:'home',time:'entardecer',stage:3},true);gate=gateAndWalls();gate.open(1);
    const tae=actor('monge',4.1,14.8,PI/2);play(tae,'sweep_floor',{dur:1.8,loop:true});
    const a=actor('aldeao',-1,19,PI,{variant:0}),b=actor('aldeao',.2,10,0,{variant:1});walk(a,-1.4,9,.8);walk(b,.8,20,.75);
    const c=actor('aldeao',-3.4,13.2,.9,{variant:2}),d=actor('aldeao',-2.4,14,-2.3,{variant:3});c?.rig.activity?.('conversar');d?.rig.activity?.('conversar');
    for(const[x,z]of[[-4,11],[4,18],[-4,20]])glow(x,1.7,z,1.6,0xffb45a,.5);
    music('casa');const L=LINE.paz;
    if(portrait())move([1,3.6,1,0,2.2,18],[.4,2.8,5,0,2,20],12,[62,64]);
    else move([3.6,3.9,2.5,0,1.8,18],[2,2.7,6,0,1.7,21],12,[46,64]);
    await fade(0);await say(L[0]);await say(L[1]);await fade(1);hush();
  }
  async function sinos(){
    clearCast();gate=gateAndWalls();gate.open(1);
    const tae=actor('monge',4,13.4,.5);play(tae,'sweep_floor',{dur:1.8,loop:true});
    const c=actor('aldeao',2.2,17,0,{variant:1}),d=actor('aldeao',3.3,17.8,0,{variant:0});c?.rig.activity?.('conversar');d?.rig.activity?.('conversar');
    music(null);
    if(portrait())move([1.2,1.7,8.6,4.2,1.5,14.6],[1.8,1.6,9.6,4.2,1.5,14.6],7,[56,58]);
    else move([0,1.8,9.4,4.4,1.5,15],[.9,1.6,10.2,4.3,1.5,15],7,[44,60]);
    sfx('bell',{pitch:1.25});at(1.1,()=>sfx('bell',{pitch:1.1,vol:.6}));at(2.1,()=>sfx('bell',{pitch:.95,vol:.3}));
    at(2.6,()=>{amb(null);tae?.rig.stop();if(tae)tae.face=-.1;for(const v of[c,d]){v?.rig.stop();if(v)v.face=0;}chill(0x5c6f8c,14,52,4);});
    await fade(0);const line=say(LINE.sinos[0]);line.catch(()=>{});await wait(4.6);await line;await fade(1);hush();
  }
  async function nevoa(){
    clearCast();chill(0x3d5273,20,62,.1);
    // as pedras da encosta saem deste plano: a horda precisa do chão limpo
    for(const r_ of G.world?.layout.rocks||[])if(r_.m&&r_.z>27&&r_.z<47&&Math.abs(r_.x)<12)r_.m[13]-=80;
    const horde=crowd(42,{x:11,z0:33.4,z1:37.5}),mid=crowd(36,{x:9,z0:30.8,z1:33.6,seed:41}),back=crowd(30,{x:16,z0:43,z1:51,seed:23});horde.dz=.9;mid.dz=2;tween(9,k=>{mid.dz=2-2.4*k;horde.dz=.9-1.7*k;back.dz=-2*k;});
    const fog=mist(band(16,35,39,13,.7,1,8),{size:6.5,opacity:.3});fog.dz=4;tween(10,k=>{fog.dz=4-8*k;});
    host=[];const r=makeRng(12),FRONT=[['bruto',0,31.2],['bandido',-1.7,30.4],['lanceiro',1.6,30.6],['capitao',-.8,32],['arqueiro',.9,32.4],['bandido',2.9,31.6],['lanceiro',-3,31.4],['bandido',.1,33.4]];
    for(const[i,[k,x,z]]of FRONT.entries()){const a=actor(k,x,z,PI,{variant:i});if(!a)continue;host.push(a);walk(a,x,z-4.6,.62+r.range(-.03,.05));if(k!=='lanceiro'&&k!=='arqueiro')torch(a);}
    music('boss');const L=LINE.nevoa;
    if(portrait())move([.8,4.6,23.6,0,-.6,36],[.4,4,24,0,-.8,36],6,[66,66]);
    else move([3,4.4,23,-.3,-2.2,36],[1.8,3.8,24,-.2,-2.4,36],6,[54,66]);
    await fade(0);await say(L[0]);
    // corte: rente ao chão, eles vêm em cima de quem olha; lá no alto, só névoa
    for(const c_ of[horde,mid,back])c_.cull=true;
    const rear=crowd(20,{x:7.5,z0:30.4,z1:32,seed:57,fade:[29,34.5]});rear.cull=true;tween(6,k=>{rear.dz=-.9*k;});
    mist([...band(9,33.2,35,9,.1,.9,21),...band(8,35.5,37,12,.6,1,27)],{size:5,opacity:.42,color:0x7d90b4});
    if(portrait())move([.2,1.5,21,0,1.35,30],[.1,1.4,22,0,1.3,29],6,[60,62]);
    else move([.8,1.5,22.2,-.1,1.25,30],[.3,1.35,23.1,0,1.2,29],6,[48,62]);
    const wave=mist(band(12,29.5,32,6,.1,.75,5),{size:3.6,opacity:.34,color:0xb4d0e4});tween(6,k=>{wave.dz=-6*k;});
    await say(L[1]);await fade(1);hush();
  }
  async function familias(){
    await load({kind:'home',time:'noite',stage:3},true);gate=gateAndWalls();chill(0x2c4064,18,58,.1);
    const fog=mist([...band(12,33,36,8,.7,.9,6),...band(6,31.5,33,5,.2,.6,16)],{size:4.5,opacity:.34,color:0x7fb0e8});tween(8,k=>{fog.dz=-4.5*k;});
    glow(1.2,3.2,27.5,2.6,0x9fc4ff,.22);for(const x of[-2.6,2.6])glow(x,2.4,26.2,1.8,0xffa850,.55);
    const mom=actor('aldeao',.15,30.2,PI,{variant:1}),kid=actor('aldeao',.75,30.8,PI,{variant:3,scale:.64}),
      man=actor('aldeao',-1.3,28.8,PI,{variant:0}),old=actor('aldeao',.4,29,PI,{variant:2}),gal=actor('aldeao',-1.6,30,PI,{variant:3});
    // mãe e filho de mãos dadas
    const mid=new THREE.Vector3(),meet=()=>mom.rig.root.position.clone().add(kid.rig.root.position).multiplyScalar(.5).setY(h(mom.x,mom.z)+.86);
    if(mom&&kid){hold(mom,'L',meet,1);hold(kid,'R',meet,1);}
    run(man,-.9,26.15,1.5);run(mom,-.05,26.6,1.15);run(kid,.55,26.9,1.15);run(old,1.15,26.2,1.6);run(gal,-1.9,26.2,1.6);
    // bater na porta
    const knock=(a,side,ph)=>{if(!a)return;const v=new THREE.Vector3();let k=0,c=ph;events.push(dt=>{c+=dt*9;if(!a.to){k=Math.min(1,k+dt*3);a.face=PI;}return false;});hold(a,side,()=>v.set(a.rig.root.position.x+(side==='L'?-.22:.22),a.rig.root.position.y+1.45+.22*Math.sin(c),25.55+.12*Math.cos(c)),()=>k);};
    knock(man,'L',0);knock(man,'R',PI);knock(old,'R',1.7);knock(gal,'L',3);knock(gal,'R',4.4);
    sfx('alert');for(const t_ of[3.9,4.5,5.2,6])at(t_,()=>sfx('hit',{vol:.5,pitch:.6}));
    if(portrait())move([1.7,1.45,25.9,0,1.05,29.6],[1.6,1.4,26,0,1.05,29],3,[62,64]);
    else move([2.5,1.4,25.9,-.2,1,29.4],[2.3,1.35,26,-.2,1,28.8],3,[46,62]);
    await fade(0);const line=say(LINE.familias[0]);line.catch(()=>{});await wait(portrait()?1.7:2.7);
    // de lado: a porta de um lado, a névoa chegando do outro
    if(portrait())move([2.9,1.55,28.9,-.2,1.15,26.4],[2.4,1.5,28.3,-.2,1.15,26.3],5,[62,62]);
    else move([3.3,1.5,27.7,-.4,1.1,26.6],[2.8,1.45,27.5,-.4,1.15,26.4],5,[46,60]);
    if(kid)hold(kid,'R',meet,1);
    await line;await wait(.8);await fade(1);hush();
  }
  async function voz(){
    clearCast();gate=gateAndWalls();chill(0x1a2740,12,40,.1);
    glow(0,1.5,25.9,3.2,0x4f86d8,.45);glow(0,.25,25.1,1.8,0x8fc8ff,.35);
    // quem guarda a porta está de costas para a câmera: não se vê quem fala
    music(null);amb(null);
    if(portrait())move([.7,1.7,19.6,0,1.7,25.4],[.25,1.6,21.8,0,1.6,25.4],6,[56,58]);
    else move([1.4,1.7,19.8,0,1.6,25.4],[.4,1.55,22,0,1.55,25.4],6,[42,60]);
    await fade(0);await wait(.9);await say(LINE.voz[0],false,WHO.voz);await wait(.5);hush();
  }
  async function portao(){
    // mesmo plano de dentro, agora aberto para quem olha
    at(.1,()=>{sfx('cage');tween(1.5,k=>gate.open(k));shake=.2;});
    const fog=mist(band(10,28,34,6,1,.75,3),{size:5,opacity:.3});fog.dz=4;tween(6,k=>{fog.dz=4-10*k;});
    for(const[i,[x,z,tx,tz]]of[[-.5,27.2,-2.6,13],[.8,27.6,2.8,14],[-1,29.5,-1.4,11],[1,30.5,1.3,12]].entries()){const a=actor('aldeao',x*.8,z,PI,{variant:i});run(a,x*.7,23.5,2.9,v=>run(v,tx,tz,2.6));}
    for(const[i,[x,z]]of[[0,32],[-1.2,33.5],[1.3,34.5],[0,36]].entries()){const a=actor(HOST[i],x,z,PI,{variant:i});run(a,x,22-i*.3,2.1,v=>run(v,x*2.4,18-i*.8,1.5));if(i<2)torch(a);}
    move(portrait()?[1,2.6,13,0,1.3,25]:[2.2,3.1,15.6,-.3,1,25.4],portrait()?[.4,2.2,14.6,0,1.3,25]:[1.2,2.5,17.4,-.2,1,25.4],7,portrait()?[62,62]:[46,62]);
    music('boss');sfx('alert');const line=say(LINE.portao[0]);line.catch(()=>{});await wait(3.6);await line;await fade(1);hush();
  }
  async function escada(){
    clearCast();const door=stairs();door.open(0);chill(0x1d2c4a,16,50,.1);
    const ren=actor('ren',0,8.7,0),a=actor('bandido',.15,12.2,PI,{variant:1}),b=actor('bandido',2,11.4,-2.3,{variant:2}),c=actor('lanceiro',-2,12.4,2.3,{variant:0}),d=actor('arqueiro',-1.2,16.5,PI,{variant:1});
    const e=actor('bandido',2.6,15,-2.7,{variant:4}),f=actor('capitao',-2.8,15.4,2.7,{variant:5});torch(e);torch(f,-.45);
    ren?.rig.setArmed?.(true);ren?.rig.setCombat?.(true);
    const fog=mist(band(9,18,23,9,1,.9,11),{size:6,opacity:.26});tween(12,k=>{fog.dz=-5*k;});
    const hitAt=(x,c_=0xbfe4ff,n=12)=>ignite(x,c_,n,1.2);
    at(.1,()=>{run(a,.05,9.9,2);});
    // a lança do guarda, fincada no degrau ao lado dele
    const lg=geo();beam(lg,0,.95,0,.05,1.9,.05,0x4a3020);beam(lg,0,1.72,0,.09,.14,.09,0x8e2018,6);const spear=fixed(lg),tg_=new THREE.ConeGeometry(.055,.32,4),tm_=new THREE.MeshBasicMaterial({color:0xc8d4dc}),tip=new THREE.Mesh(tg_,tm_);tip.position.y=2.05;spear.add(tip);
    const SX=.36,SZ=8.96;spear.position.set(SX,h(SX,SZ)+STEP(SZ),SZ);add(spear,()=>{spear.geometry.dispose();tg_.dispose();tm_.dispose();});
    // câmera perto do rosto nos dois golpes
    const close=(sx)=>{const y=STEP(8.7);if(portrait())move([sx*1.5,y+1.75,11.1,0,y+1.3,8.75],[sx*1.25,y+1.7,10.8,0,y+1.3,8.75],1.6,[48,50]);else move([sx*1.55,y+1.7,10.7,-sx*.05,y+1.35,8.75],[sx*1.3,y+1.62,10.4,-sx*.05,y+1.35,8.75],1.6,[36,48]);};
    const wide=()=>{if(portrait())move([.6,2.7,14.2,0,1.3,9],[.5,2.5,13,0,1.3,8.6],9,[60,62]);else move([4.8,1.3,13.2,-.2,1.45,9.4],[2.8,2.2,12.2,-.1,1.25,8.7],9,[46,66]);};
    at(.75,()=>close(1));at(2.15,wide);at(3.9,()=>close(-1));at(5.4,wide);
    at(.9,()=>{turn(ren,a);play(ren,'light1',{dur:.6});play(a,'light1',{dur:.8});sfx('swing');});
    at(1.35,()=>{hitAt(a);play(a,'hurt_head',{dur:.7});sfx('hit');run(b,1.2,9.6,2.4);});
    at(2.4,()=>{turn(ren,b);play(b,'light2',{dur:.8});play(ren,'light3',{dur:.75});sfx('swing_heavy');});
    at(2.9,()=>{hitAt(b,0xbfe4ff,18);play(b,'death',{dur:1.2});sfx('hit_heavy');shake=.25;run(c,-.9,9.8,2.4);});
    at(4.1,()=>{turn(ren,c);play(c,'thrust',{dur:.9});play(ren,'k_spin',{dur:.95});sfx('swing_heavy');});
    at(4.65,()=>{hitAt(c);hitAt(a);play(c,'death',{dur:1.2});play(a,'death',{dur:1.3});sfx('hit_heavy');shake=.35;run(e,.7,10,1.3);run(f,-.9,10.2,1.3);});
    at(5.6,()=>{turn(ren,d);play(d,'shoot',{dur:.7});sfx('bow_shoot');arrow(V(-1.2,1.5,16),V(-.1,1.35,8.85),.45,()=>{hitAt(ren,0xff7a40,8);play(ren,'hurt_gut',{dur:.8});sfx('arrow_hit');shake=.3;});});
    at(7,()=>{turn(ren,e);play(e,'light1',{dur:.85});sfx('swing');});
    at(7.45,()=>{hitAt(ren,0xff7a40,10);play(ren,'hurt_head',{dur:.8});sfx('hit_heavy');shake=.35;});
    at(8.3,()=>{play(d,'shoot',{dur:.7});arrow(V(-1.5,1.7,15.6),V(.05,1.15,8.8),.4,()=>{hitAt(ren,0xff7a40,8);sfx('arrow_hit');if(ren)ren.face=0;play(ren,'kneel',{dur:1.4,loop:true,fade:.3});shake=.25;});});
    at(9.3,()=>{for(const[v,x,z]of[[e,3.4,11],[f,-3.6,10]])if(v){v.to=null;v.x=x;v.z=z;}const y=STEP(8.7);if(portrait())move([-1.5,y+1.8,11.6,.1,y+1.05,8.8],[-1.3,y+1.6,11.2,0,y+.75,8.8],4,[56,60]);else move([-1.6,y+1.6,11.7,.1,y+1.05,8.8],[-1.3,y+1.4,11.2,-.1,y+.7,8.8],4,[42,62]);});
    // apoia-se na lança, quase se levanta, e tomba
    const grip=new THREE.Vector3();let kg=0;at(9.4,()=>{if(!ren)return;hold(ren,'L',()=>grip.set(SX,h(SX,SZ)+STEP(SZ)+1.02,SZ),()=>kg);tween(.6,k=>{kg=k;});});
    at(10.3,()=>{ren?.rig.stop();sfx('cloth');if(ren){const x0=ren.x,z0=ren.z;tween(.9,k=>{ren.x=x0+(.34-x0)*k;ren.z=z0+(8.92-z0)*k;});}});at(11.3,()=>{sfx('hit_heavy');play(ren,'kneel',{dur:1.1,loop:true,fade:.35});});
    at(12,()=>{if(!ren)return;ren.eyes=1;tween(.4,k=>{kg=1-k;});tween(1,k=>{const q=k*k;ren.tip=1.42*q;ren.y=.14*q;});});at(13,()=>{G.fx.dust?.(V(-.7,.1,8.7),8);shake=.2;});
    at(10.2,()=>{music(null);for(const v of[e,f,d])if(v){v.to=null;}});
    wide();
    await fade(0);let dur=0;events.push(dt=>{dur+=dt;return false;});const L=LINE.escada;
    await say(L[0]);if(!advance&&dur<8.4)await wait(8.4-dur);await say(L[1]);if(dur<13.6&&!advance)await wait(13.6-dur);await fade(1);hush();
  }
  async function jaulas(){
    clearCast();chill(0x56708a,8,34,.1);let front=null;
    for(const[i,[x,z,yaw]]of[[-1.7,14.5,.15],[1.7,15.8,-.2],[-.2,19,0]].entries()){
      const g=new THREE.Group();g.position.set(x,h(x,z),z);g.rotation.y=yaw+PI;g.add(propMesh('cagebase',G.quality));const door=propMesh('cagedoor',G.quality);door.position.set(-.76,0,.86);g.add(door);add(g);
      if(i===0){// de pé, rente à grade, as mãos nas barras
        const c=Math.cos(yaw+PI),sn=Math.sin(yaw+PI),v=actor('aldeao',x+sn*.55,z+c*.55,yaw+PI,{variant:1,lift:.17});
        if(v){const l=new THREE.Vector3(),r_=new THREE.Vector3();hold(v,'L',()=>rel(v,.27,1.2,.33,l));hold(v,'R',()=>rel(v,-.27,1.12,.33,r_));front=v;}
      }else{const v=actor('aldeao',x,z,yaw+PI,{variant:i+1,lift:.17});if(i===1&&v)v.rig.activity?.('preso');else play(v,'kneel',{dur:1.8,loop:true});}
      glow(x,2.3,z,1.6,0x4f8cff,.55);
    }
    for(const[i,[x,z]]of[[-3.9,18],[3.6,16]].entries()){const a=actor(HOST[i+1],x,z,x<0?PI*.7:-PI*.7,{variant:i+3});torch(a);}
    const fog=mist([...band(10,17,24,9,.9,.9,21),...band(6,9,13,7,.3,.7,22)],{size:6,opacity:.3,color:0xb4c9d8});tween(8,k=>{fog.dz=-3*k;});
    const p=new THREE.Vector3(-1.7,1.5,13.9);if(front){for(let i=0;i<20;i++)stepActor(front,1/30);front.rig.bonePos('head',p);p.y-=h(p.x,p.z);front.rig.setLook?.(G.camera.position);}
    const fy=p.y+.02;
    if(portrait())move([p.x+.3,fy+.1,p.z-2,p.x,fy-.2,p.z],[p.x-.14,fy+.02,p.z-1.4,p.x,fy-.1,p.z],6.5,[44,44]);
    else move([p.x+.35,fy+.1,p.z-2,p.x,fy-.15,p.z],[p.x-.2,fy,p.z-1.2,p.x,fy-.05,p.z],6.5,[36,48]);
    sfx('cage');await fade(0);await say(LINE.jaulas[0]);await fade(1);hush();
  }
  async function sino(){
    dropWorld();shot.cam=null;music(null);amb(null);
    await wait(1.2);sfx('bell');await wait(.6);
    const first=say(LINE.sino[0],true);first.catch(()=>{});await frames(3);await load({kind:'home',time:'aurora',stage:3},true);amb(null);await first;hush();
  }
  let renW=null;
  async function olhos(){
    gate=gateAndWalls();
    renW=actor('ren',0,12,0);const tae=actor('monge',2.6,12.9,-1.9);if(renW){renW.eyes=1;play(renW,'kneel',{dur:1.4,loop:true,instant:true});for(let i=0;i<45;i++)stepActor(renW,1/30);}
    if(renW&&tae)tae.rig.setLook?.(renW.rig.root.position);
    // primeiro plano no rosto, de frente
    const p=new THREE.Vector3();renW?.rig.bonePos('head',p);const hy=p.y-h(p.x,p.z)+.09;
    const near=portrait()?1.25:1.05;
    move([p.x+.22,hy-.02,p.z+near+.25,p.x,hy,p.z],[p.x+.08,hy,p.z+near,p.x,hy,p.z],6,[34,30]);
    glow(p.x-1.2,hy+.5,p.z-1.4,2.2,0xffc27a,.35);
    sfx('bell',{pitch:.84});music('titulo');
    at(1.7,()=>tween(.35,k=>{if(renW)renW.eyes=1-k;}));
    await fade(0);await wait(.8);await say(LINE.olhos[0]);await wait(.4);await fade(1);hush();if(renW)delete renW.eyes;
  }
  async function tae(){
    clearCast();if(G.world){G.world.weather='vento';}chill(0x8a86a8,22,66,.1);
    const ren=actor('ren',-.4,16.4,0),t_=actor('monge',.75,16.15,-.12);ren?.rig.setArmed?.(false);
    const fog=mist([...band(10,27,31,5,.5,.9,17),...band(9,32,40,10,1,1.1,19)],{size:5.5,opacity:.34,color:0xc0d0e4});tween(14,k=>{fog.dz=-3*k;});
    // torii aceso
    for(const x of[-3,3]){glow(x,2.2,22.8,2.2,0xffa850,.62);glow(x,4.6,22.8,1.8,0xffc070,.5);}glow(0,5.7,22.8,5,0xffb060,.24);
    for(const[x,z]of[[-4,11],[4,18],[-4,20]])glow(x,1.7,z,1.5,0xffb45a,.45);
    music('titulo');
    if(portrait())move([.35,1.75,11.6,0,2.8,23],[.15,1.85,12.6,0,2.95,23],11,[64,64]);
    else move([1,1.5,11.6,0,2.75,23],[.45,1.55,12.6,0,2.85,23],11,[50,62]);
    await fade(0);await say(LINE.tae[0]);
    const title=make('div','cut-title');title.append(make('span',null,'Névoa de'),make('b',null,'Kurogane'),make('i'));ui.el.append(title);
    sfx('bell');await say(LINE.tae[1]);hush();await wait(2);await fade(1);title.remove();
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
      if(on)return;on=true;dead=false;shake=0;G.state='cut';G.ui.hud(false);G.ui.setPrompt(null);G.input.reset();G.input.unlockPointer();mount();
      try{for(const f of SHOTS){shot={id:f.name,cam:shot?.cam||null,fov:shot?.fov||[46,66],scale:1};events.length=0;t=0;await f();}}
      catch(e){if(e!==ABORT)console.error('abertura',e);}
      finally{
        waits.clear();
        try{await G.ui.fade(true,0);}catch(e){console.error(e);}
        try{dropWorld();}catch(e){console.error(e);}
        ui.remove();ui=null;shot=null;on=false;G.input.reset();G.state='choice';
        const c=G.camera;c.fov=portrait()?72:58;c.updateProjectionMatrix();
      }
    },
    update(dt){
      if(!on||dead)return;
      const I=G.input;if(I.device==='pad'){if(['dodge','light','heavy','interact'].some(n=>I.pressed(n)))ui.next();}
      t+=dt;shake=Math.max(0,shake-dt*.7);
      try{
        for(let i=0;i<events.length;i++){const e=events[i];if(e(dt)){const j=events.indexOf(e);if(j>=0){events.splice(j,1);i--;}}}
        const rdt=dt*(shot?.scale||1);for(const a of actors)stepActor(a,rdt);
      }catch(e){console.error('cena',e);}
      for(const w of [...waits]){if(!waits.has(w))continue;if(w.test(dt)){waits.delete(w);w.res();}}
    },
    camera(c){
      if(!on||!shot?.cam||!G.world)return false;
      const o=shot.cam(),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
      c.position.set(o[0],o[1],o[2]);c.lookAt(o[3],o[4],o[5]);
      if(shake>0&&!calm&&G.settings.shake!==false){const q=shake*shake*.3;c.position.x+=(Math.random()-.5)*q;c.position.y+=(Math.random()-.5)*q;}
      const fov=shot.fov[portrait()?1:0];if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix();}
      return true;
    }
  };
}
