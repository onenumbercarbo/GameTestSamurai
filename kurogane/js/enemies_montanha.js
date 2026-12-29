// Yokais da Montanha Nevada: o Monge do Gelo (prece eterna, chão congelado) e a Sombra Alada (mergulha do alto).
// A rajada é do mundo: aqui só se lê G.world.wind?.{dir,force,phase}, com valores seguros quando não existir.
import * as THREE from 'three';
import {ENEMY_TYPES,ENEMY_CLASSES,Enemy} from './enemies.js';
import {chest} from './combat.js';
import {clamp,damp} from './util.js';
import {RIG} from './char_montanha.js';
const PEITO=new THREE.Matrix4(),V=new THREE.Vector3(),TAU=Math.PI*2,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),E=new THREE.Euler();

// ---- vento ----
export function wind(G){
  const w=G.world?.wind,d=w?.dir;let x=0,z=0;
  if(Number.isFinite(d)){x=Math.sin(d);z=Math.cos(d);}else if(d){const a=+d.x||0,b=+(d.z??d.y)||0,l=Math.hypot(a,b);if(l>1e-3){x=a/l;z=b/l;}}
  const f=Number.isFinite(w?.force)?clamp(w.force,0,1.5):0;return{x,z,force:f,phase:w?.phase??null};
}

// ---- gelo ----
let geloTex=null;
function iceTexture(){
  if(geloTex)return geloTex;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  const r=g.createRadialGradient(128,128,10,128,128,127);r.addColorStop(0,'rgba(190,232,255,.50)');r.addColorStop(.75,'rgba(120,190,235,.62)');r.addColorStop(.93,'rgba(235,250,255,.95)');r.addColorStop(1,'rgba(235,250,255,0)');g.fillStyle=r;g.fillRect(0,0,256,256);
  let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;g.strokeStyle='rgba(245,253,255,.85)';
  for(let i=0;i<9;i++){let x=128,y=128,a=i/9*TAU+R()*.5;g.lineWidth=2.2;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){a+=(R()-.5)*1.1;x+=Math.cos(a)*(14+R()*10);y+=Math.sin(a)*(14+R()*10);g.lineTo(x,y);if(R()<.45){g.lineTo(x+Math.cos(a+1.2)*14,y+Math.sin(a+1.2)*14);g.moveTo(x,y);}}g.stroke();}
  g.fillStyle='rgba(255,255,255,.45)';for(let i=0;i<3;i++){g.save();g.translate(70+R()*110,60+R()*130);g.rotate(-.7);g.fillRect(-30,-2,60,3+R()*3);g.restore();}
  geloTex=new THREE.CanvasTexture(c);geloTex.colorSpace=THREE.SRGBColorSpace;return geloTex;
}
function makeIce(G,x,z,r){
  const geo=new THREE.PlaneGeometry(r*2,r*2,10,10);geo.rotateX(-Math.PI/2);const p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,G.world.heightAt(x+p.getX(i),z+p.getZ(i))+.045);
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:iceTexture(),transparent:true,depthWrite:false,fog:false}));m.position.set(x,0,z);m.renderOrder=2;G.scene.add(m);
  return{x,z,r,m,t:0,life:11};
}
function breakIce(G,q){
  if(q.dead)return;q.dead=true;V.set(q.x,G.world.heightAt(q.x,q.z)+.15,q.z);G.fx.burst(V,0xcdefff,18);G.fx.ring(V,{r:q.r,color:0xcdefff});G.fx.sparks(V,8);G.audio.sfx('pot_break',{pos:V,vol:.6,pitch:1.5});
}
// golpe pesado, explosão ou fogo quebram o gelo (envolve o mundo e os projéteis uma vez por cena)
function hookIce(G){
  const w=G.world,hit=(x,z,r)=>{for(const q of G.gelo||[])if(Math.hypot(q.x-x,q.z-z)<q.r+r*.5)breakIce(G,q);};
  if(w&&!w._gelo){w._gelo=true;const old=w.breakAt?.bind(w);w.breakAt=(x,z,r)=>{const p=G.player;if(p&&p.state==='attack'&&(p.atkHeavy||p.charge>0||/H$/.test(p.seq||'')))hit(x,z,r||1.2);return old?.(x,z,r);};}
  const P=G.projectiles;if(P&&!P._gelo){P._gelo=true;const b=P.blast.bind(P),f=P.fire?.bind(P);P.blast=o=>{hit(o.x,o.z,o.r||1.5);return b(o);};if(f)P.fire=o=>{hit(o.x,o.z,o.r||1.1);return f(o);};}
}
// escorrega: em cima do gelo o passo de Ren ganha inércia (a esquiva sai inteira)
function slide(G,dt){
  const p=G.player,L=G.gelo;if(!p||!L)return;let s=G.geloS;if(s&&s.t===G.time)return;
  const on=p.alive&&p.state!=='dodge'&&L.some(q=>!q.dead&&q.t>.15&&Math.hypot(p.pos.x-q.x,p.pos.z-q.z)<q.r*.94);
  if(s&&on&&G.time-s.t<.12&&dt>0){const dx=(p.pos.x-s.x)/dt,dz=(p.pos.z-s.z)/dt,k=1-Math.exp(-2.1*dt);
    if(Math.hypot(dx,dz)<14){s.vx+=(dx-s.vx)*k;s.vz+=(dz-s.vz)*k;const r=G.world.resolveCircle(s.x+s.vx*dt,s.z+s.vz*dt,p.radius);p.pos.x=r.x;p.pos.z=r.z;p.pos.y=G.world.heightAt(r.x,r.z);}else{s.vx=s.vz=0;}}
  const keep=s&&G.time-s.t<.12&&dt>0;
  G.geloS={t:G.time,x:p.pos.x,z:p.pos.z,vx:on&&keep?s.vx:keep?(p.pos.x-s.x)/dt:0,vz:on&&keep?s.vz:keep?(p.pos.z-s.z)/dt:0};
}

const soco={id:'faca',na:'atk_a',anim:'light1',dur:1,hit:.6,range:1.8,half:.8,dmg:8,posture:8,rec:1};
ENEMY_TYPES.monge={drop:[['erva'],['seda']],name:'Monge do Gelo',rig:RIG.monge_gelo,hp:70,posture:46,radius:.46,height:1.95,speed:1.7,walk:.7,ring:8,flinch:4,parryStun:1.2,cd:[2.6,4.0],echo:7,ranged:true,stagger:3.2,atk:[soco]};
ENEMY_TYPES.tengu={drop:[['seda'],['ferro']],name:'Sombra Alada',rig:RIG.tengu,hp:92,posture:54,radius:.45,height:1.9,speed:5.2,walk:1.2,ring:6,flinch:2,parryStun:1.4,cd:[2.0,3.4],echo:9,ranged:true,stagger:3,atk:[soco]};

// =====================================================================
class Monge extends Enemy{
  constructor(G,o){
    super(G,o);G.gelo||(G.gelo=[]);this.ice=[];this.iceT=1+this.rnd()*1.5;this.ringCd=0;this.up=0;this.vt=this.rnd()*9;this.q=null;hookIce(G);
    // roda de contas de gelo atrás da cabeça e dos ombros
    const g=this.wheel=new THREE.Group(),N=16,bead=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.062,1),new THREE.MeshBasicMaterial({color:0xbfeaff}),N);
    for(let i=0;i<N;i++){const a=i/N*TAU,k=i%4===0?1.55:1;M.compose(V.set(Math.cos(a)*.52,Math.sin(a)*.52,0),Q.identity(),S.set(k,k,k));bead.setMatrixAt(i,M);}
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.52,.008,4,48),new THREE.MeshBasicMaterial({color:0x8fd0ff,transparent:true,opacity:.6,depthWrite:false}));
    bead.frustumCulled=false;g.add(bead,ring);G.scene.add(g);this.sit();
  }
  sit(){if(this.rig.current!=='sit'){this.rig.play('sit',{dur:2,loop:true,fade:.3});this.rig.gesto?.('maos',1e9);}}
  sync(dt){
    super.sync(dt);const g=this.wheel;if(!g)return;this.vt+=dt;const s=Math.sin(this.yaw),c=Math.cos(this.yaw),w=wind(this.G);
    g.position.set(this.pos.x-s*.30+w.x*w.force*.08,this.pos.y+this.airY+1.02+Math.sin(this.vt*1.3)*.03,this.pos.z-c*.30+w.z*w.force*.08);g.rotation.set(0,this.yaw,this.vt*(this.state==='prece'||this.state==='anel'?2.6:.5));
    g.visible=this.alive&&this.cond<.4&&this.up>.3;g.scale.setScalar(.5+.5*this.up);
  }
  tickIce(dt){
    const G=this.G,L=G.gelo;
    for(let i=this.ice.length-1;i>=0;i--){const q=this.ice[i];q.t+=dt;const fim=q.dead||q.t>q.life;
      q.m.material.opacity=clamp(q.t/.25)*clamp((q.life-q.t)/1.2);if(fim){G.scene.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();this.ice.splice(i,1);const k=L.indexOf(q);if(k>=0)L.splice(k,1);}}
  }
  freeze(x,z,r){const G=this.G;if(this.ice.length>=3)this.ice[0].t=this.ice[0].life+1;const q=makeIce(G,x,z,r);this.ice.push(q);G.gelo.push(q);V.set(x,G.world.heightAt(x,z)+.2,z);G.fx.burst(V,0xcdefff,14);G.fx.ring(V,{r,color:0xbfe8ff});this.sfx('parry',{pos:V,vol:.5,pitch:.6});}
  area(x,z,r,dmg,knock){
    const p=this.G.player;if(!p||!p.alive||p.state==='dodge'||Math.hypot(p.pos.x-x,p.pos.z-z)>r+p.radius*.5)return;
    const dx=p.pos.x-x,dz=p.pos.z-z,l=Math.hypot(dx,dz)||1;p.takeHit({dmg:Math.round(dmg*this.power),posture:10,from:this,dir:{x:dx/l,z:dz/l},kind:knock?'heavy':'light',unblockable:true,knock});
  }
  stop(){this.q?.tele?.cancel?.();this.q=null;}
  archer(dt,f,d){
    this.face(f,5,dt);this.iceT-=dt;this.sit();
    if(d<2.8&&this.ringCd<=0){this.set('anel');this.q={x:this.pos.x,z:this.pos.z,tele:this.G.fx.telegraph({shape:'circle',x:this.pos.x,z:this.pos.z,yaw:0,r:2.8,dur:1.05,color:0xff2a18})};this.sfx('telegraph');this.releaseToken();return;}
    if(this.token&&this.iceT<=0&&d<14){const x=f.pos.x+(f.vel?.x||0)*.35,z=f.pos.z+(f.vel?.z||0)*.35;this.set('prece');this.q={x,z,tele:this.G.fx.telegraph({shape:'circle',x,z,yaw:0,r:2.3,dur:1.3,color:0x8fd8ff})};this.sfx('telegraph',{pos:this.pos,pitch:.7});return;}
    if(this.token&&this.iceT>0)this.token=false;
    const my=Math.atan2(this.pos.x-f.pos.x,this.pos.z-f.pos.z),sx=Math.sin(my),sz=Math.cos(my),sp=this.cfg.speed;
    if(d>9)this.go(dt,f.pos.x,f.pos.z,sp);else if(d<5.5)this.go(dt,this.pos.x+sx*4,this.pos.z+sz*4,sp*.7);else this.move(dt,sz*this.dir*.45,-sx*this.dir*.45);
    this.rig.locomotion(0,0);
  }
  update(dt){
    if(this.gone)return;const G=this.G;
    this.tickIce(dt);slide(G,dt);this.ringCd-=dt;
    const flying=this.alive&&this.alert&&!this.broken&&this.state!=='finished';
    this.up=damp(this.up,flying?1:0,flying?2.5:7,dt);
    if(this.alive)this.airY=this.up*(.55+.06*Math.sin(this.vt*1.7));
    if(this.alive&&(this.state==='prece'||this.state==='anel')){
      dt=this.status(dt);if(!this.alive)return;this.t+=dt;this.move(dt,0,0);this.rig.locomotion(0,0);this.sit();const q=this.q,dur=this.state==='prece'?1.3:1.05;if(this.state==='prece'&&G.player)this.face(G.player,3,dt);
      if(!q){this.set('idle');}else if(this.t>=dur){const prece=this.state==='prece';this.q=null;
        if(prece){this.freeze(q.x,q.z,2.3);this.area(q.x,q.z,2.3,9,false);this.iceT=4+this.rnd()*2.5;}else{this.freeze(q.x,q.z,2.8);this.area(q.x,q.z,2.8,13,true);this.ringCd=7;}
        this.set('recover');this.recT=1.5;this.releaseToken();}
      this.sync(dt);return;}
    if(this.q)this.stop();
    super.update(dt);
  }
  breakPosture(){this.stop();super.breakPosture();}
  die(h){this.stop();this.rig.gesto?.(null);for(const q of this.ice)if(!q.dead)breakIce(this.G,q);super.die(h);}
  dispose(){if(this.disposed)return;this.stop();for(const q of this.ice)q.t=q.life+1;this.tickIce(0);this.G.scene.remove(this.wheel);this.wheel.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});super.dispose();}
}

// =====================================================================
// asa: penas em leque (primárias longas, secundárias e coberteiras), uma malha só por lado
function wingGeo(s){
  const pos=[],col=[],C=[new THREE.Color(0x221c28),new THREE.Color(0x3a2e2a),new THREE.Color(0x16131c),new THREE.Color(0x5a4636)];
  const tri=(a,b,c,k)=>{for(const p of[a,b,c]){pos.push(p[0]*s,p[1],p[2]);col.push(k.r,k.g,k.b);}};
  const pena=(rx,ry,ang,len,w,z,k)=>{const dx=Math.cos(ang),dy=Math.sin(ang),nx=-dy,ny=dx,P=(t,side)=>[rx+dx*len*t+nx*w*side,ry+dy*len*t+ny*w*side,z-.05*t*t];
    tri(P(0,.4),P(.55,1),P(.55,-1),k);tri(P(0,.4),P(.55,-1),P(0,-.4),k);tri(P(.55,1),P(1,0),P(.55,-1),C[3]);};
  // braço da asa: sobe e sai até o punho
  const arm=t=>[.10+1.0*t,.06+.34*Math.sin(t*2.2)];
  for(let i=0;i<9;i++){const k=i/8,[x,y]=arm(.62+.38*k);pena(x,y,-1.35+1.75*k*k,.62+.34*Math.sin(k*2.2),.055,-.004*i,C[i%3]);}
  for(let i=0;i<10;i++){const k=i/9,[x,y]=arm(.05+.60*k);pena(x,y,-1.62+.28*k,.46+.14*k,.062,-.01-.003*i,C[(i+1)%3]);}
  for(let i=0;i<13;i++){const k=i/12,[x,y]=arm(k);pena(x,y+.03,-1.45+.55*k*k,.24,.055,.012+.001*i,C[i%2]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
}
const DIVE=.42;
class Tengu extends Enemy{
  constructor(G,o){
    super(G,o);this.baseH=this.height;this.diveT=1.6+this.rnd()*2;this.vt=this.rnd()*9;this.open=0;this.cruise=2.5;this.q=null;this.rig.root.rotation.order='YXZ';
    // asas presas ao tronco: seguem o osso do peito (inclinam, ajoelham e dobram junto com o corpo)
    const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true});this.wings=[1,-1].map(s=>{const w=new THREE.Mesh(wingGeo(s),m);w.matrixAutoUpdate=false;w.frustumCulled=false;this.rig.mesh.add(w);return{w,s,z:-s*1.2,y:s*1.2};});
    this.shadow=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:0x05040a,transparent:true,opacity:0,depthWrite:false,fog:false}));this.shadow.rotation.x=-Math.PI/2;this.shadow.renderOrder=6;G.scene.add(this.shadow);
  }
  sync(dt){
    super.sync(dt);if(!this.wings)return;this.vt+=dt;const fly=this.airY>.3,st=this.state;
    this.open=damp(this.open,this.alive&&this.alert?1:0,5,dt);
    // bate devagar no alto, recolhe no mergulho, dobra ao pousar
    const dobrada=st==='pouso'||this.broken||!fly,mergulho=st==='mergulho',flap=mergulho?.55:dobrada?-1.22+.03*Math.sin(this.vt*7):.30+.55*Math.sin(this.vt*(st==='sombra'?9:6));
    const sk=this.rig.mesh.skeleton;PEITO.multiplyMatrices(sk.bones[2].matrixWorld,sk.boneInverses[2]);
    for(const o of this.wings){const{w,s}=o;o.z=damp(o.z,s*flap,mergulho?20:11,dt||0);o.y=damp(o.y,s*(mergulho?1.15:dobrada?1.25:.20),9,dt||0);
      E.set(0,o.y,o.z,'YZX');S.setScalar(dobrada?.66:mergulho?.85:.55+.45*this.open);M.compose(V.set(s*.05,1.36,-.13),Q.setFromEuler(E),S);w.matrix.multiplyMatrices(PEITO,M);w.matrixWorldNeedsUpdate=true;w.visible=this.alive&&this.cond<.4;}
    this.rig.root.rotation.x=damp(this.rig.root.rotation.x,st==='mergulho'?.95:fly?.22:0,12,dt);
    const h=this.shadow,x=this.q?this.q.x:this.pos.x,z=this.q?this.q.z:this.pos.z,u=this.q?clamp(this.q.t/this.q.dur):0;
    h.visible=this.alive&&this.cond<.4&&this.airY>.2;h.position.set(x,this.G.world.heightAt(x,z)+.05,z);h.scale.setScalar(this.q?.45+1.25*u:.55);h.material.opacity=this.q?.4+.45*u:.34;
    this.height=this.baseH+Math.max(0,this.airY); // flechas e mira acompanham a altura
  }
  takeHit(h){
    if(this.alive&&this.airY>1.3&&h.kind!=='arrow'&&h.kind!=='blast'&&h.kind!=='burn')return'none';
    return super.takeHit(h);
  }
  cancelDive(){this.q?.tele?.cancel?.();this.q=null;}
  archer(dt,f,d){
    this.face(f,6,dt);this.diveT-=dt;
    if(this.token&&this.diveT<=0&&d<16&&this.airY>1.8){
      const x=f.pos.x+(f.vel?.x||0)*.3,z=f.pos.z+(f.vel?.z||0)*.3,r=this.G.world.resolveCircle(x,z,.5);this.set('sombra');
      this.q={x:r.x,z:r.z,t:0,dur:1.25,x0:this.pos.x,z0:this.pos.z,tele:this.G.fx.telegraph({shape:'circle',x:r.x,z:r.z,yaw:0,r:1.7,dur:1.25+DIVE,color:0xff2a18})};this.sfx('telegraph',{pos:this.pos,pitch:1.2});this.sfx('yk_lament',{pos:this.pos,pitch:1.5,vol:.6});return;}
    if(this.token&&this.diveT>0)this.token=false;
    // voa em círculo em volta de Ren
    const my=Math.atan2(this.pos.x-f.pos.x,this.pos.z-f.pos.z),a=my+this.dir*.5,R=this.cfg.ring,w=wind(this.G);
    this.go(dt,f.pos.x+Math.sin(a)*R+w.x*w.force*2.5,f.pos.z+Math.cos(a)*R+w.z*w.force*2.5,this.cfg.speed*(d>10?1:.55));this.rig.locomotion(0,0);
  }
  update(dt){
    if(this.gone)return;const G=this.G,p=G.player,st=this.state;
    if(this.alive&&this.alert&&(st==='sombra'||st==='mergulho'||st==='pouso')){
      dt=this.status(dt);if(!this.alive)return;this.t+=dt;const q=this.q;
      if(st==='sombra'){if(!q){this.set('idle');}else{q.t+=dt;const u=clamp(this.t/q.dur),k=u*u*(3-2*u);
          // passa por cima do alvo enquanto a sombra cresce, ficando um passo atrás para descer em diagonal
          const bx=q.x-Math.sin(this.yaw)*1.8,bz=q.z-Math.cos(this.yaw)*1.8;this.pos.x=q.x0+(bx-q.x0)*k;this.pos.z=q.z0+(bz-q.z0)*k;this.pos.y=G.world.heightAt(this.pos.x,this.pos.z);this.airY=damp(this.airY,3.3,4,dt);
          if(u>=1){this.set('mergulho');q.x0=this.pos.x;q.z0=this.pos.z;q.y0=this.airY;this.yaw=Math.atan2(q.x-this.pos.x,q.z-this.pos.z);this.rig.play('slam',{dur:DIVE+.5,hit:DIVE/(DIVE+.5),fade:.08});this.sfx('swing_heavy',{pos:this.pos,pitch:1.3});}}}
      else if(st==='mergulho'){const u=clamp(this.t/DIVE),k=u*u;this.pos.x=q.x0+(q.x-q.x0)*u;this.pos.z=q.z0+(q.z-q.z0)*u;this.pos.y=G.world.heightAt(this.pos.x,this.pos.z);this.airY=q.y0*(1-k);
        if(u>=1){this.airY=0;V.set(q.x,this.pos.y+.1,q.z);G.fx.dust(V,14);G.fx.ring(V,{r:1.9,color:0xe8f4ff});G.cam.shake(.35);this.sfx('land',{pos:V});
          if(p&&p.alive&&p.state!=='dodge'&&Math.hypot(p.pos.x-q.x,p.pos.z-q.z)<1.7+p.radius*.4){const dx=p.pos.x-q.x,dz=p.pos.z-q.z,l=Math.hypot(dx,dz)||1;p.takeHit({dmg:Math.round(17*this.power),posture:16,from:this,dir:{x:dx/l,z:dz/l},kind:'heavy',unblockable:true,knock:true});}
          this.q=null;this.set('pouso');this.rig.play('kneel',{dur:2.3,hit:.15,fade:.1});this.diveT=3.5+this.rnd()*2;}}
      else{this.airY=0;if(this.t>=2.3){this.rig.stop();this.set('recover');this.recT=.5;this.releaseToken();this.sfx('cloth',{pos:this.pos,vol:.8,pitch:.7});}else this.move(dt,0,0);}
      this.sync(dt);return;}
    if(this.q)this.cancelDive();
    if(this.alive){const down=!this.alert||this.broken||st==='finished'||st==='stagger';this.airY=damp(this.airY,down?0:this.cruise+.18*Math.sin(this.vt*2.1),down?9:st==='recover'?1.8:2.4,dt);}
    super.update(dt);
  }
  breakPosture(){this.cancelDive();super.breakPosture();}
  die(h){this.cancelDive();super.die(h);}
  dispose(){if(this.disposed)return;this.cancelDive();this.G.scene.remove(this.shadow);this.shadow.geometry.dispose();this.shadow.material.dispose();this.wings[0].w.material.dispose();for(const{w}of this.wings){w.geometry.dispose();this.rig.mesh.remove(w);}super.dispose();}
}
ENEMY_CLASSES.monge=Monge;ENEMY_CLASSES.tengu=Tengu;
