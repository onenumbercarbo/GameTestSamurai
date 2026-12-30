// Ajudantes de acerto, cálculo de dano do jogador e projéteis (flechas, lâminas de vento, ondas, brasas, fogo no chão).
import * as THREE from 'three';
import {angleDelta,clamp,makeRng} from './util.js';

// ---------- Consultas de alcance (vetores de resultado reutilizados em anel, para permitir chamadas aninhadas) ----------
const RES=Array.from({length:8},()=>[]);let ri=0;
const next=()=>{const r=RES[ri=(ri+1)&7];r.length=0;return r;};
export function inArc(e,x,z,yaw,range,half){
  const dx=e.pos.x-x,dz=e.pos.z-z,d=Math.hypot(dx,dz),r=e.radius||.5;
  if(d>range+r)return false;
  if(half>=Math.PI||d<r+.35)return true;
  return Math.abs(angleDelta(yaw,Math.atan2(dx,dz)))<=half+Math.asin(clamp(r/d,0,1))*.8;
}
export function inLine(e,x,z,yaw,len,width){
  const dx=e.pos.x-x,dz=e.pos.z-z,s=Math.sin(yaw),c=Math.cos(yaw),f=dx*s+dz*c,l=dx*c-dz*s,r=e.radius||.5;
  return f>-r&&f<len+r&&Math.abs(l)<width*.5+r;
}
export function queryArc(G,x,z,yaw,range,half){const o=next();for(const e of G.enemies)if(e.alive&&inArc(e,x,z,yaw,range,half))o.push(e);return o;}
export function queryLine(G,x,z,yaw,len,width){const o=next();for(const e of G.enemies)if(e.alive&&inLine(e,x,z,yaw,len,width))o.push(e);return o;}
export function queryCircle(G,x,z,r){return queryArc(G,x,z,0,r,Math.PI);}
export const chest=(e,out,k=.62)=>out.set(e.pos.x,e.pos.y+(e.height||1.8)*k,e.pos.z);

// ---------- Estado compartilhado do combate ----------
export function combatState(G){
  return G.combat||(G.combat={rng:makeRng(1),alert:false,calm:0,near:0,intensity:0,serial:0});
}
export function resetCombat(G){
  const c=combatState(G);c.rng=G.run?.rng?.fork?G.run.rng.fork('combate'+G.run.stage):makeRng(1);
  c.alert=false;c.calm=0;c.near=0;c.intensity=0;return c;
}
export const stageMod=(G,k)=>{const v=G.run?.path?.modifier?.[k];return typeof v==='number'&&v>0?v:1;};

// ---------- Golpe do jogador em um inimigo: aplica bênçãos, crítico, fogo ----------
const KIND={light:'light',heavy:'heavy',arrow:'arrow'};
export function playerStrike(G,e,o){
  const p=G.player,m=G.run.mods;if(!p||!e.alive)return'none';
  const kind=o.kind;let d=o.base*p.dmg*m.dmg*(o.mul||1);
  if(KIND[kind])d*=m[kind];
  d*=1+m.fury*(p.hp<p.maxHp*.5?2:1);
  if(e.burnT>0)d*=m.vsBurn;
  const stealth=!!o.stealth||(!o.proc&&e.unaware&&kind!=='burn');
  if(stealth)d*=(kind==='arrow'?1.8:2.2)*m.stealth;
  const crit=kind!=='finisher'&&(o.crit||(!o.proc&&G.combat.rng.next()<m.crit+(p.critBonus?.(kind)||0)));
  if(crit)d*=m.critMul;
  if(o.flat)d=o.flat;
  const x=o.x??p.pos.x,z=o.z??p.pos.z;let dx=e.pos.x-x,dz=e.pos.z-z;const l=Math.hypot(dx,dz)||1;
  const res=e.takeHit({dmg:Math.max(1,Math.round(d)),posture:(o.posture||0)*m.posture,from:p,dir:{x:dx/l,z:dz/l},kind,crit:crit||stealth,stealth,proc:!!o.proc,push:o.push||0,heavy:!!o.heavy,unblockable:!!o.unblockable,react:o.react,stop:o.stop});
  if(res==='hit'){
    if(crit&&m.critStam)p.stamina=Math.min(p.maxStamina,p.stamina+m.critStam);
    if(e.alive){
      const bn=m.burn+(p.burnBonus?.()||0);if(bn&&(kind==='light'||kind==='heavy'))e.ignite?.(bn,3);
      if(kind==='arrow'&&m.fireArrow)e.ignite?.(Math.max(6,m.burn),3);
    }
  }
  return res;
}

// ---------- Projéteis ----------
const NA=48,NE=20,NW=3,NS=44,GRAV=6;
const V=new THREE.Vector3(),V2=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),M=new THREE.Matrix4(),UP=new THREE.Vector3(0,0,1),ZERO=new THREE.Matrix4().makeScale(0,0,0),EU=new THREE.Euler();
function merge(parts){
  const pos=[],nor=[],col=[],c=new THREE.Color();
  for(const [g0,hex] of parts){const g=g0.index?g0.toNonIndexed():g0;c.set(hex);const a=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b);}if(g!==g0)g.dispose();g0.dispose();}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
}
function arrowGeos(){
  // haste de bambu afinada (8 lados) com leve nó escuro, amarras de seda e encaixe traseiro (hazu)
  const sh=new THREE.CylinderGeometry(.0092,.0070,.84,8,1).rotateX(Math.PI/2).translate(0,0,-.42);
  const wFront=new THREE.CylinderGeometry(.0096,.0092,.034,8).rotateX(Math.PI/2).translate(0,0,-.612);
  const wBack=new THREE.CylinderGeometry(.0082,.0078,.032,8).rotateX(Math.PI/2).translate(0,0,-.805);
  const nock=new THREE.CylinderGeometry(.0076,.0052,.030,8).rotateX(Math.PI/2).translate(0,0,-.848);
  const bodyParts=[[sh,0x9a7848],[wFront,0x2a1f19],[wBack,0x7c241d],[nock,0xe2dac6]];
  // nós sutis de bambu
  for(const z of[-.22,-.44]){bodyParts.push([new THREE.CylinderGeometry(.0093,.0091,.014,8).rotateX(Math.PI/2).translate(0,0,z),0x6f532f]);}
  // penas curvas japonesas (perfil afilado, duas faces para iluminação natural)
  const fPos=[],fNor=[],fCol=[],c0=new THREE.Color(),c1=new THREE.Color();
  const pushTri=(ax,ay,az,bx,by,bz,cx,cy,cz,colA,colB,colC)=>{
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
    fPos.push(ax,ay,az,bx,by,bz,cx,cy,cz);
    fNor.push(nx,ny,nz,nx,ny,nz,nx,ny,nz);
    fCol.push(colA.r,colA.g,colA.b,colB.r,colB.g,colB.b,colC.r,colC.g,colC.b);
  };
  const segs=7,z0=-.625,z1=-.792,hMax=.026;
  for(let k=0;k<3;k++){
    const ang=k*2.0944,ca=Math.cos(ang),sa=Math.sin(ang);
    const accent=k===1;
    c0.set(accent?0x9c352a:0xe7e0cf);c1.set(accent?0x4c1914:0x4b3f35);
    const cm=new THREE.Color(),cb=new THREE.Color();
    for(let s=0;s<segs;s++){
      const t0=s/segs,t1=(s+1)/segs;
      const prof=t=>hMax*Math.pow(Math.sin(Math.min(1,t)*Math.PI),.72)*(t>.78?1-(t-.78)/.22*.25:1);
      const za=z0+(z1-z0)*t0,zb=z0+(z1-z0)*t1,ha=.0068+prof(t0),hb=.0068+prof(t1),rb=.0068;
      cm.copy(c0).lerp(c1,t0*.85);cb.copy(c0).lerp(c1,t1*.85);
      const ct0=c0.clone().lerp(c1,Math.min(1,t0*.9+.18)),ct1=c0.clone().lerp(c1,Math.min(1,t1*.9+.18));
      const p0x=sa*rb,p0y=ca*rb,p1x=sa*ha,p1y=ca*ha,p2x=sa*hb,p2y=ca*hb;
      // pequena espessura para não sumir de quina
      const ox=ca*.0012,oy=-sa*.0012;
      pushTri(p0x+ox,p0y+oy,za,p1x+ox,p1y+oy,za,p2x+ox,p2y+oy,zb,cm,ct0,ct1);
      pushTri(p0x+ox,p0y+oy,za,p2x+ox,p2y+oy,zb,p0x+ox,p0y+oy,zb,cm,ct1,cb);
      pushTri(p0x-ox,p0y-oy,za,p2x-ox,p2y-oy,zb,p1x-ox,p1y-oy,za,cm,ct1,ct0);
      pushTri(p0x-ox,p0y-oy,za,p0x-ox,p0y-oy,zb,p2x-ox,p2y-oy,zb,cm,cb,ct1);
    }
  }
  const fGeo=new THREE.BufferGeometry();
  fGeo.setAttribute('position',new THREE.Float32BufferAttribute(fPos,3));
  fGeo.setAttribute('normal',new THREE.Float32BufferAttribute(fNor,3));
  fGeo.setAttribute('color',new THREE.Float32BufferAttribute(fCol,3));
  // junta corpo + penas
  const bPos=[],bNor=[],bCol=[],cc=new THREE.Color();
  for(const [g0,hex] of bodyParts){const g=g0.index?g0.toNonIndexed():g0;cc.set(hex);const a=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<a.count;i++){bPos.push(a.getX(i),a.getY(i),a.getZ(i));bNor.push(n.getX(i),n.getY(i),n.getZ(i));bCol.push(cc.r,cc.g,cc.b);}if(g!==g0)g.dispose();g0.dispose();}
  for(let i=0;i<fPos.length;i++){bPos.push(fPos[i]);bNor.push(fNor[i]);bCol.push(fCol[i]);}fGeo.dispose();
  const body=new THREE.BufferGeometry();
  body.setAttribute('position',new THREE.Float32BufferAttribute(bPos,3));
  body.setAttribute('normal',new THREE.Float32BufferAttribute(bNor,3));
  body.setAttribute('color',new THREE.Float32BufferAttribute(bCol,3));
  // metal: colarinho de latão (fukurin) + ponta folha de salgueiro (yanagiba) com nervura central
  const col=new THREE.CylinderGeometry(.0098,.0108,.042,8).rotateX(Math.PI/2).translate(0,0,.008);
  const hPos=[],hNor=[],hCol=[],cE=new THREE.Color(0xdde6ed),cR=new THREE.Color(0x6d7984);
  const pTri=(ax,ay,az,bx,by,bz,cx,cy,cz,ca,cb,cc2)=>{
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
    hPos.push(ax,ay,az,bx,by,bz,cx,cy,cz);hNor.push(nx,ny,nz,nx,ny,nz,nx,ny,nz);
    hCol.push(ca.r,ca.g,ca.b,cb.r,cb.g,cb.b,cc2.r,cc2.g,cc2.b);
  };
  const zB=.020,zW=.056,zT=.136,wx=.023,ry=.0088;
  // 4 faces dianteiras (ombro → ponta) + 4 faces traseiras (colarinho → ombro)
  const addQ=(s,sx)=>{
    pTri(0,s*ry,zB,sx*wx,0,zW,0,s*ry*.78,zW,cR,cE,cR);
    pTri(0,s*ry*.78,zW,sx*wx,0,zW,0,0,zT,cR,cE,cE);
  };
  for(const s of[1,-1])for(const sx of[1,-1]){
    if(s*sx>0)addQ(s,sx);
    else{
      pTri(0,s*ry,zB,0,s*ry*.78,zW,sx*wx,0,zW,cR,cR,cE);
      pTri(0,s*ry*.78,zW,0,0,zT,sx*wx,0,zW,cR,cE,cE);
    }
  }
  const cG=col.index?col.toNonIndexed():col,cB=new THREE.Color(0xae8946),ca2=cG.attributes.position,cn2=cG.attributes.normal;
  for(let i=0;i<ca2.count;i++){hPos.push(ca2.getX(i),ca2.getY(i),ca2.getZ(i));hNor.push(cn2.getX(i),cn2.getY(i),cn2.getZ(i));hCol.push(cB.r,cB.g,cB.b);}
  if(cG!==col)cG.dispose();col.dispose();
  const metal=new THREE.BufferGeometry();
  metal.setAttribute('position',new THREE.Float32BufferAttribute(hPos,3));
  metal.setAttribute('normal',new THREE.Float32BufferAttribute(hNor,3));
  metal.setAttribute('color',new THREE.Float32BufferAttribute(hCol,3));
  return[body,metal];
}
// brasa: núcleo claro e cauda que apaga (degradê por vértice, soma de luz)
function emberGeo(){
  const g=new THREE.SphereGeometry(.24,10,8).toNonIndexed(),t=new THREE.ConeGeometry(.21,2.1,9,3,true).translate(0,1.1,0).toNonIndexed(),pos=[],col=[];
  for(const [q,tail] of [[g,0],[t,1]]){const a=q.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i);pos.push(a.getX(i),y,a.getZ(i));const k=tail?Math.pow(1-clamp(y/2.15),1.6)*.8:1;col.push(2.2*k,.75*k*k,.2*k*k);}q.dispose();}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return o;
}
const YUP=new THREE.Vector3(0,1,0);
export function createProjectiles(G){
  combatState(G);
  const inst=(g,m,n)=>{const i=new THREE.InstancedMesh(g,m,n);i.frustumCulled=false;i.visible=false;for(let k=0;k<n;k++)i.setMatrixAt(k,ZERO);G.scene.add(i);return i;};
  const [arBody,arMetal]=arrowGeos();
  const mArrow=inst(arBody,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.04}),NA);
  const mArrowM=inst(arMetal,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.88}),NA);
  const mEmber=inst(emberGeo(),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),NE);
  const mShard=inst(new THREE.ConeGeometry(.24,1.15,4).translate(0,.35,0),new THREE.MeshStandardMaterial({color:0x7a6a58,roughness:.95,flatShading:true,emissive:0x2a0e04,emissiveIntensity:.8}),NW*NS);
  const bladeG=new THREE.RingGeometry(1.0,1.5,20,1,Math.PI*.12,Math.PI*.76).translate(0,-1.1,0).rotateX(-Math.PI/2).rotateY(Math.PI);
  const bladeM=new THREE.MeshBasicMaterial({color:0xc8f0ff,transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
  const blades=Array.from({length:5},()=>{const mesh=new THREE.Mesh(bladeG,bladeM);mesh.visible=false;G.scene.add(mesh);return{on:false,mesh,x:0,z:0,yaw:0,left:0,dmg:0,id:0};});
  const arrows=Array.from({length:NA},()=>({on:false,stuck:0,p:new THREE.Vector3(),v:new THREE.Vector3(),dmg:0,posture:0,friendly:false,owner:null,target:null,fire:false,life:0,reflected:false,mul:1,sub:false,bell:0,ally:null}));
  const embers=Array.from({length:NE},()=>({on:false,x:0,z:0,y:0,t:0,dur:1,delay:0,dmg:0,r:1.6,from:null,h:null,spin:0}));
  const waves=Array.from({length:NW},()=>({on:false,x:0,z:0,r:0,max:0,speed:0,dmg:0,from:null,hit:false,color:0}));
  const blasts=Array.from({length:12},()=>({on:false,x:0,y:0,z:0,r:0,dmg:0,t:0,posture:0,burn:0,color:0}));
  const fires=Array.from({length:12},()=>({on:false,x:0,z:0,r:1,t:0,tick:0,dps:0}));
  const free=a=>{for(const q of a)if(!q.on)return q;return null;};
  const freeArrow=()=>{let b=null;for(const a of arrows){if(!a.on)return a;if(a.stuck>0&&(!b||a.stuck<b.stuck))b=a;}return b;};
  let shown=0;

  function stick(a){a.stuck=7;a.v.normalize();}
  function kill(a){a.on=false;a.owner=a.target=a.ally=null;}
  function hitFriendly(a,ax,ay,az,bx,by,bz){
    let best=null,bt=2;const dx=bx-ax,dy=by-ay,dz=bz-az,l2=dx*dx+dy*dy+dz*dz||1e-6;
    for(const e of G.enemies){if(!e.alive||a.ally&&e.unaware)continue;
      const t=clamp(((e.pos.x-ax)*dx+(e.pos.z-az)*dz)/(dx*dx+dz*dz||1e-6)),x=ax+dx*t,y=ay+dy*t,z=az+dz*t;
      const h=e.height,rr=e.radius+.14;
      if(Math.hypot(e.pos.x-x,e.pos.z-z)<rr&&y>e.pos.y-.1&&y<e.pos.y+h+.15&&t<bt){bt=t;best=e;}}
    if(!best)return false;
    const y=ay+dy*bt,head=y>best.pos.y+best.height*.8,x=ax+dx*bt,z=az+dz*bt;
    if(a.ally){a.ally.hit(best,a.dmg,a.posture,'arrow',ax,az);return true;}
    if(a.bell)bell(x,y,z,a.bell);
    playerStrike(G,best,{kind:'arrow',base:a.dmg,posture:a.posture,crit:head&&!a.sub,mul:a.mul,x:ax,z:az,proc:a.reflected,push:1.2});
    if(a.fire)P.blast({x,y,z,r:2.5,dmg:a.dmg*.5*a.mul,burn:6,skip:best});
    return true;
  }
  // Corda do Sino: a flecha carregada ecoa e abala a postura de quem está a até 3 m
  function bell(x,y,z,n){V2.set(x,G.world.heightAt(x,z)+.06,z);G.fx.ring(V2,{r:3,color:0xffe0a0});G.audio.sfx('bell',{pos:V2,vol:.55,pitch:1.5});for(const e of queryCircle(G,x,z,3))e.addPosture(n*G.run.mods.posture);}
  const near=(t,ax,ay,az,bx,by,bz,r,h)=>{const dx=bx-ax,dz=bz-az,k=clamp(((t.pos.x-ax)*dx+(t.pos.z-az)*dz)/(dx*dx+dz*dz||1e-6)),y=ay+(by-ay)*k;
    return Math.hypot(t.pos.x-ax-dx*k,t.pos.z-az-dz*k)<r+.12&&y>t.pos.y-.2&&y<t.pos.y+h+.1;};
  function hitAlly(a,ax,ay,az,bx,by,bz){for(const y of G.allies){if(!y.alive||!near(y,ax,ay,az,bx,by,bz,y.radius,y.height))continue;const l=Math.hypot(a.v.x,a.v.z)||1;y.takeHit({dmg:a.dmg,posture:8,from:a.owner,dir:{x:a.v.x/l,z:a.v.z/l},kind:'arrow'});return true;}return false;}
  const P={
    arrows,
    // o:{from:Vector3,dir:Vector3 (unitário),speed,dmg,posture,friendly,owner,target,fire,mul,sub}
    arrow(o){
      const a=freeArrow();if(!a)return null;a.on=true;a.stuck=0;a.p.copy(o.from);a.v.copy(o.dir).multiplyScalar(o.speed);a.dmg=o.dmg;a.posture=o.posture||6;
      a.friendly=!!o.friendly;a.owner=o.owner||null;a.target=o.target||null;a.fire=!!o.fire;a.mul=o.mul||1;a.sub=!!o.sub;a.bell=o.bell||0;a.ally=o.ally||null;a.life=3.5;a.reflected=false;return a;
    },
    grav:GRAV,
    blade(o){const b=free(blades);if(!b)return;b.on=true;b.x=o.x;b.z=o.z;b.yaw=o.yaw;b.left=o.dist||11;b.dmg=o.dmg;b.id=++G.combat.serial;b.mesh.visible=true;},
    // explosão que fere inimigos (com atraso opcional, evita cadeias recursivas)
    blast(o){const b=free(blasts);if(!b)return;b.on=true;b.x=o.x;b.z=o.z;b.y=o.y??G.world.heightAt(o.x,o.z)+.6;b.r=o.r;b.dmg=o.dmg;b.t=o.delay??.02;b.posture=o.posture||0;b.burn=o.burn||0;b.color=o.color||0xff7a2a;b.skip=o.skip||null;},
    fire(o){const f=free(fires);if(!f)return;f.on=true;f.x=o.x;f.z=o.z;f.r=o.r||1.1;f.t=o.dur||2.5;f.tick=0;f.dps=o.dps||6;},
    wave(o){const w=free(waves);if(!w)return;w.on=true;w.x=o.x;w.z=o.z;w.r=o.r0||1.5;w.max=o.max||12;w.speed=o.speed||9;w.dmg=o.dmg;w.from=o.from;w.hit=false;w.delay=o.delay||0;w.snd=false;},
    ember(o){const b=free(embers);if(!b)return;b.on=true;b.x=o.x;b.z=o.z;b.dur=o.dur||1.2;b.delay=o.delay||0;b.t=0;b.dmg=o.dmg;b.r=o.r||1.7;b.from=o.from;b.h=null;b.spin=Math.random()*6;},
    active(){return arrows.some(a=>a.on&&!a.stuck)||embers.some(a=>a.on)||waves.some(a=>a.on);},
    update(dt){
      const w=G.world,pl=G.player;if(!w||!pl)return;let any=false;
      for(let i=0;i<NA;i++){const a=arrows[i];if(!a.on){mArrow.setMatrixAt(i,ZERO);mArrowM.setMatrixAt(i,ZERO);continue;}any=true;
        if(a.stuck>0){a.stuck-=dt;if(a.stuck<=0){kill(a);mArrow.setMatrixAt(i,ZERO);mArrowM.setMatrixAt(i,ZERO);}continue;}
        const ax=a.p.x,ay=a.p.y,az=a.p.z;a.v.y-=GRAV*dt;a.p.addScaledVector(a.v,dt);a.life-=dt;
        const bx=a.p.x,by=a.p.y,bz=a.p.z;let gone=false;
        if(a.friendly){if(hitFriendly(a,ax,ay,az,bx,by,bz)){kill(a);gone=true;}}
        else{
          const t=a.target;
          if(pl.alive&&near(pl,ax,ay,az,bx,by,bz,pl.radius,pl.height)){
            const l=Math.hypot(a.v.x,a.v.z)||1,r=pl.takeHit({dmg:a.dmg,posture:8,from:a.owner,dir:{x:a.v.x/l,z:a.v.z/l},kind:'arrow',crit:false});
            if(r==='parried'){ // devolve a flecha ao dono
              a.friendly=true;a.reflected=true;a.life=2.5;a.dmg=Math.max(a.dmg,26);a.target=null;const o=a.owner;
              if(o&&o.alive){chest(o,V);V.sub(a.p);const d=V.length();V.normalize();a.v.copy(V).multiplyScalar(40);a.v.y+=.5*GRAV*d/40;}else a.v.multiplyScalar(-1);
            }else if(r!=='dodged'){kill(a);gone=true;}
          }else if(hitAlly(a,ax,ay,az,bx,by,bz)){kill(a);gone=true;
          }else if(t&&t.kind!=='ally'&&t.takeHit&&t.alive!==false&&near(t,ax,ay,az,bx,by,bz,(t.radius||1),(t.height||2.5))){
            t.takeHit({dmg:a.dmg,posture:0,from:a.owner,dir:{x:0,z:0},kind:'arrow'});G.audio.sfx('arrow_hit',{pos:a.p,vol:.7});kill(a);gone=true;}
        }
        if(gone){mArrow.setMatrixAt(i,ZERO);mArrowM.setMatrixAt(i,ZERO);continue;}
        if(by<=w.heightAt(bx,bz)+.03||w.segmentBlocked(ax,az,bx,bz,by)){
          if(a.bell)bell(ax,ay,az,a.bell);
          if(a.fire&&a.friendly)P.blast({x:ax,y:ay,z:az,r:2.5,dmg:a.dmg*.5*a.mul,burn:6});
          if(by<=w.heightAt(bx,bz)+.03)a.p.y=w.heightAt(bx,bz)+.03;else a.p.set(ax,ay,az);
          V.copy(a.v).normalize();S.set(1,1,1);Q.setFromUnitVectors(UP,V);M.compose(a.p,Q,S);mArrow.setMatrixAt(i,M);mArrowM.setMatrixAt(i,M);stick(a);G.audio.sfx('arrow_hit',{pos:a.p,vol:.35});continue;}
        if(a.life<=0){kill(a);mArrow.setMatrixAt(i,ZERO);mArrowM.setMatrixAt(i,ZERO);continue;}
        V.copy(a.v).normalize();S.set(1.06,1.06,1.06);Q.setFromUnitVectors(UP,V);M.compose(a.p,Q,S);mArrow.setMatrixAt(i,M);mArrowM.setMatrixAt(i,M);
      }
      if(any||shown&1){mArrow.visible=mArrowM.visible=any;mArrow.instanceMatrix.needsUpdate=mArrowM.instanceMatrix.needsUpdate=true;}
      const a0=any?1:0;
      for(const b of blades){if(!b.on)continue;const s=22*dt,ox=b.x,oz=b.z;b.x+=Math.sin(b.yaw)*s;b.z+=Math.cos(b.yaw)*s;b.left-=s;
        for(const e of G.enemies){if(!e.alive||e._blade===b.id||Math.hypot(e.pos.x-b.x,e.pos.z-b.z)>1.35+e.radius)continue;e._blade=b.id;
          playerStrike(G,e,{kind:'blade',base:b.dmg,posture:8,x:ox,z:oz,proc:true,push:1});}
        b.mesh.position.set(b.x,w.heightAt(b.x,b.z)+1.05,b.z);b.mesh.rotation.y=b.yaw;
        if(b.left<=0||w.segmentBlocked(ox,oz,b.x,b.z,b.mesh.position.y)){b.on=false;b.mesh.visible=false;}}
      any=false;
      for(let i=0;i<NE;i++){const b=embers[i];if(!b.on){mEmber.setMatrixAt(i,ZERO);continue;}any=true;
        if(b.delay>0){b.delay-=dt;mEmber.setMatrixAt(i,ZERO);continue;}
        if(!b.h&&b.t===0)b.h=G.fx.telegraph({shape:'circle',x:b.x,z:b.z,yaw:0,r:b.r,dur:b.dur,color:0xff5a1e})||1;
        b.t+=dt;const k=b.t/b.dur,gy=w.heightAt(b.x,b.z);
        if(k>=1){b.on=false;b.h=null;mEmber.setMatrixAt(i,ZERO);V.set(b.x,gy+.2,b.z);G.fx.burst(V,0xff7a2a,14);G.audio.sfx('slam',{pos:V,vol:.35,pitch:1.5});
          if(pl.alive&&Math.hypot(pl.pos.x-b.x,pl.pos.z-b.z)<b.r+pl.radius*.5){const d=Math.hypot(pl.pos.x-b.x,pl.pos.z-b.z)||1;pl.takeHit({dmg:b.dmg,posture:10,from:b.from,dir:{x:(pl.pos.x-b.x)/d,z:(pl.pos.z-b.z)/d},kind:'fire',unblockable:true,small:true});}
          continue;}
        V.set(b.x+(1-k)*3,gy+(1-k*k)*16,b.z+(1-k)*2);V2.set(3,8+24*k,2).normalize();Q.setFromUnitVectors(YUP,V2);S.setScalar(1+.12*Math.sin(b.spin+b.t*30));mEmber.setMatrixAt(i,M.compose(V,Q,S));}
      if(any||shown&2){mEmber.visible=any;mEmber.instanceMatrix.needsUpdate=true;}
      const a1=any?2:0;any=false;
      for(let i=0;i<NW;i++){const q=waves[i];
        if(q.on&&q.delay>0)q.delay-=dt;
        else if(q.on){any=true;if(!q.snd){q.snd=true;G.audio.sfx('wave',{pos:q.from?.pos});}const r0=q.r;q.r+=q.speed*dt;if((q.puff=(q.puff||0)-dt)<=0){q.puff=.09;for(let j=0;j<4;j++){const an=Math.random()*6.283;V2.set(q.x+Math.sin(an)*q.r,0,q.z+Math.cos(an)*q.r);V2.y=w.heightAt(V2.x,V2.z)+.1;G.fx.dust(V2,2);}}
          if(!q.hit&&pl.alive){const d=Math.hypot(pl.pos.x-q.x,pl.pos.z-q.z);
            if(d>r0-.45&&d<q.r+.45){const r=pl.takeHit({dmg:q.dmg,posture:14,from:q.from,dir:{x:(pl.pos.x-q.x)/(d||1),z:(pl.pos.z-q.z)/(d||1)},kind:'wave',noParry:true});if(r!=='dodged')q.hit=true;}
            else if(d<r0-.45)q.hit=true;}
          if(q.r>=q.max)q.on=false;}
        const fade=q.on?clamp((q.max-q.r)/3)*clamp(q.r/2.5,.35,1):0;
        for(let j=0;j<NS;j++){const id=i*NS+j;if(!q.on||q.delay>0){mShard.setMatrixAt(id,ZERO);continue;}
          const an=j/NS*Math.PI*2+((j*7)%5)*.02,rr=q.r+((j*13)%7)*.06-.2,x=q.x+Math.sin(an)*rr,z=q.z+Math.cos(an)*rr;
          V.set(x,w.heightAt(x,z)-.15,z);Q.setFromEuler(EU.set(.45*Math.cos(an),0,-.45*Math.sin(an)));S.setScalar((.7+((j*5)%4)*.16)*fade);mShard.setMatrixAt(id,M.compose(V,Q,S));}}
      if(any||shown&4){mShard.visible=any;mShard.instanceMatrix.needsUpdate=true;}
      shown=a0|a1|(any?4:0);
      for(const b of blasts){if(!b.on)continue;b.t-=dt;if(b.t>0)continue;b.on=false;V2.set(b.x,b.y,b.z);
        G.fx.burst(V2,b.color,16);V2.y=w.heightAt(b.x,b.z)+.05;G.fx.ring(V2,{r:b.r,color:b.color});G.audio.sfx('slam',{pos:V2,vol:.45,pitch:1.35});
        for(const e of queryCircle(G,b.x,b.z,b.r)){if(e===b.skip)continue;playerStrike(G,e,{kind:'blast',base:b.dmg,posture:b.posture,x:b.x,z:b.z,proc:true,push:2.5});if(b.burn&&e.alive)e.ignite?.(b.burn,3);}
        b.skip=null;}
      for(const f of fires){if(!f.on)continue;f.t-=dt;f.tick-=dt;if(f.t<=0){f.on=false;continue;}
        if(f.tick<=0){f.tick=.25;V2.set(f.x,w.heightAt(f.x,f.z)+.15,f.z);G.fx.burst(V2,0xff7a2a,3);
          for(const e of G.enemies)if(e.alive&&Math.hypot(e.pos.x-f.x,e.pos.z-f.z)<f.r+e.radius)e.ignite?.(f.dps,2);}}
    },
    clear(){for(const a of arrows)kill(a);for(const b of blades){b.on=false;b.mesh.visible=false;}for(const q of [embers,waves,blasts,fires])for(const b of q){b.on=false;if('from' in b)b.from=null;if('h' in b){b.h?.cancel?.();b.h=null;}if('skip' in b)b.skip=null;}
      for(const m of [mArrow,mEmber,mShard])m.visible=false;shown=0;}
  };
  return P;
}
