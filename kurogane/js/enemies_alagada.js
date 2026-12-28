// Yokais da Vila Alagada: a Afogada Que Chama (canto que arrasta, mãos de água) e o Barqueiro do Fundo (remo e rede).
// A maré é do mundo: aqui só se lê G.world.water (level/phase), com valores seguros quando não existir.
import * as THREE from 'three';
import {ENEMY_TYPES,ENEMY_CLASSES,Enemy} from './enemies.js';
import {chest} from './combat.js';
import {clamp} from './util.js';
const V=new THREE.Vector3(),TAU=Math.PI*2;

// ---- água ----
export function tide(G,x,z){
  const w=G.world?.water,h=G.world.heightAt(x,z),lv=w&&typeof w.level==='function'?w.level(x,z):w?.level;
  const level=Number.isFinite(lv)?lv:h-1,ph=w?.phase;
  return{level,depth:level-h,wet:level>h+.05,deep:level-h>.55,phase:Number.isFinite(ph)?ph:0};
}
// superfície onde a água bate (ou o chão, se estiver seco)
export const surfaceY=(G,x,z)=>Math.max(G.world.heightAt(x,z),tide(G,x,z).level)+.05;
// arrasto: tira uma parte do passo dado desde o quadro anterior (a esquiva escapa inteira)
export function dragSlow(G,k){
  const p=G.player;if(!p||!p.alive)return;let s=G.alSlow;
  if(s&&s.t===G.time)return;
  if(s&&G.time-s.t<.12&&p.state!=='dodge'&&p.state!=='knock'){p.pos.x-=(p.pos.x-s.x)*k;p.pos.z-=(p.pos.z-s.z)*k;}
  G.alSlow={x:p.pos.x,z:p.pos.z,t:G.time};
}
// disco de água no chão: mostra até onde vai o canto
export function waterDisc(G,r,color=0x57c8c0){
  const g=new THREE.Group(),mk=(geo,op)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.rotation.x=-Math.PI/2;g.add(m);return m;};
  const fill=mk(new THREE.CircleGeometry(1,40),.16),edge=mk(new THREE.RingGeometry(.955,1,56),.85),a=mk(new THREE.RingGeometry(.975,1,48),.5);
  g.renderOrder=2;G.scene.add(g);let t=0;
  return{set(x,y,z,dt){t+=dt;g.position.set(x,y+.04,z);fill.scale.setScalar(r);edge.scale.setScalar(r);const u=(t*.7)%1;a.scale.setScalar(r*(1-u*.8));a.material.opacity=.55*(1-u);},radius(v){r=v;},
    dispose(){G.scene.remove(g);for(const m of g.children){m.geometry.dispose();m.material.dispose();}}};
}

const A={
  mao:{id:'mao',na:'atk_a',anim:'thrust',dur:1.2,hit:.62,range:2.1,shape:'line',width:1.0,dmg:9,posture:8,lunge:1,rec:1.3,tele:true},
  remada:{id:'remada',anim:'sweep',dur:1.95,hit:.66,range:3.9,half:2.1,dmg:22,posture:24,heavy:true,tele:true,knock:true,lunge:.8,lock:.55,rec:1.4,min:0,max:4.2,w:3},
  pancada:{id:'pancada',anim:'slam',dur:1.9,hit:.64,shape:'circle',off:2.3,range:1.9,dmg:25,posture:24,heavy:true,tele:true,unblock:true,knock:true,lunge:1,lock:.55,rec:1.5,min:0,max:4.2,w:2},
  rede:{id:'rede',anim:'heavy',dur:1.7,hit:.66,shape:'line',width:1.7,range:11,dmg:6,posture:4,tele:true,unblock:true,noHit:true,lock:.62,turn:7,rec:1.3,min:4,max:11,w:3,cd:7}
};
A.pancada.onHit=(e,a,x,z)=>{V.set(x,surfaceY(e.G,x,z),z);e.G.fx.splash?.(V,1.5);e.G.fx.ring(V,{r:2.6,color:0x9fe0e0});e.sfx('al_agua');e.G.cam.shake(.3);};
A.remada.onHit=e=>{e.sfx('al_agua');for(let i=-2;i<=2;i++){const y=e.yaw+i*.6;V.set(e.pos.x+Math.sin(y)*3,0,e.pos.z+Math.cos(y)*3);V.y=surfaceY(e.G,V.x,V.z);if(tide(e.G,V.x,V.z).wet)e.G.fx.splash?.(V,.7);else e.G.fx.dust(V,4);}};
A.rede.onHit=e=>{e.throwNet();return false;};

ENEMY_TYPES.afogada={drop:[['erva'],['seda']],name:'Afogada Que Chama',hp:46,posture:28,radius:.4,height:1.72,speed:2.7,walk:1.0,ring:6,flinch:8,parryStun:1.2,cd:[2.2,3.6],echo:5,ranged:true,atk:[A.mao]};
ENEMY_TYPES.barqueiro={drop:[['madeira'],['ferro']],name:'Barqueiro do Fundo',hp:240,posture:110,radius:.7,height:2.62,speed:2.4,walk:.9,ring:4.2,flinch:1,poise:1,parryStun:.7,cd:[2.0,3.2],echo:11,stagger:3.3,atk:[A.remada,A.pancada,A.rede]};

// ---- chegada comum: os dois emergem em vez de se juntar da névoa ----
class Drowned extends Enemy{
  haunt(dt){
    const G=this.G,p=G.player;if(!p)return;
    if(this.cond>0){
      this.airY=-this.height*1.02*this.cond;if(this.distTo(p)>26)return;
      if(this.cond===1){this.sfx('al_agua');this.sfx('yk_spawn',{pos:this.pos});}
      this.cond=Math.max(0,this.cond-dt/this.riseT);this.airY=-this.height*1.02*this.cond*this.cond;
      if((this.splT=(this.splT||0)-dt)<=0){this.splT=.16;V.set(this.pos.x,surfaceY(G,this.pos.x,this.pos.z),this.pos.z);G.fx.splash?.(V,this.radius*1.6);}
      return;}
    if(this.alive&&this.airY<0)this.airY=0;
    if(this.alive&&this.distTo(p)<30&&(this.trailT-=dt)<=0){const t=tide(G,this.pos.x,this.pos.z),v=Math.hypot(this.vel.x,this.vel.z);this.trailT=G.quality==='baixa'?.6:.32;
      V.set(this.pos.x,surfaceY(G,this.pos.x,this.pos.z),this.pos.z);if(t.wet&&v>.6)G.fx.splash?.(V,.35);else G.fx.wisp?.(V,null,.8);}
  }
  constructor(G,o){super(G,o);this.riseT=this.type==='barqueiro'?1.9:1.3;if(G.player){this.cond=1;this.rig.condense(0);this.airY=-this.height;this.sync(0);}}
  takeHit(h){if(this.cond>0){this.cond=0;this.airY=0;}return super.takeHit(h);}
}

class Afogada extends Drowned{
  constructor(G,o){
    super(G,o);this.songT=1.5+this.rnd()*2;this.still=0;this.grabT=0;this.hold=0;this.disc=null;
    // véu d'água sobre a cabeça e os ombros
    const pts=[[.001,.19],[.10,.17],[.17,.09],[.22,-.08],[.30,-.34],[.36,-.55]].map(q=>new THREE.Vector2(...q));
    this.veil=new THREE.Mesh(new THREE.LatheGeometry(pts,18),new THREE.MeshBasicMaterial({color:0x9fe4e0,transparent:true,opacity:.17,depthWrite:false,side:THREE.DoubleSide}));
    this.rig.root.add(this.veil);this.vt=this.rnd()*9;
  }
  sync(dt){
    super.sync(dt);if(!this.veil)return;this.vt+=dt;this.rig.bonePos?.('head',V);this.rig.root.worldToLocal(V);
    this.veil.position.set(V.x,V.y+.04,V.z-.02);const s=1+.035*Math.sin(this.vt*2.3);this.veil.scale.set(s,1+.05*Math.sin(this.vt*3.1),s);this.veil.visible=this.alive&&this.cond<.5;
  }
  endSong(){if(this.disc){this.disc.dispose();this.disc=null;}this.grab?.tele?.cancel?.();this.grab=null;this.rig.gesto?.(null);}
  archer(dt,f,d){
    const G=this.G;this.face(f,6,dt);this.songT-=dt;
    if(d<2.3&&this.token){this.begin(A.mao);return;}
    if(this.token&&this.songT<=0&&d<4.6){this.set('canto');this.sfx('al_canto',{pos:this.pos});this.rig.gesto?.('maos',4.2);this.move(dt,0,0);return;}
    const my=Math.atan2(this.pos.x-f.pos.x,this.pos.z-f.pos.z),sx=Math.sin(my),sz=Math.cos(my),sp=this.cfg.speed*(tide(G,this.pos.x,this.pos.z).wet?1.25:1);
    if(d>(this.token&&this.songT<=0?4.2:6))this.go(dt,f.pos.x,f.pos.z,sp);else if(d<3)this.go(dt,this.pos.x+sx*4,this.pos.z+sz*4,sp*.6);else this.move(dt,sz*this.dir*.7,-sx*this.dir*.7);
    if(this.token&&this.songT>0)this.token=false;
  }
  canto(dt){
    const G=this.G,p=G.player,t=tide(G,this.pos.x,this.pos.z),R=4.3+(t.deep?1.2:0);
    this.move(dt,0,0);if(p)this.face(p,3,dt);
    if(!this.disc)this.disc=waterDisc(G,R);this.disc.radius(R*clamp(this.t/.7));this.disc.set(this.pos.x,surfaceY(G,this.pos.x,this.pos.z),this.pos.z,dt);
    const inside=p&&p.alive&&this.t>.7&&this.distTo(p)<R;
    if(inside){dragSlow(G,.45);
      const v=Math.hypot(p.vel.x,p.vel.z);this.still=v<1.1&&p.state!=='dodge'?this.still+dt:Math.max(0,this.still-dt*2);
      // parado demais no canto: as mãos de água sobem, com aviso no chão
      if(this.still>.8&&!this.grab&&!this.hold){this.grab={x:p.pos.x,z:p.pos.z,t:0,tele:G.fx.telegraph({shape:'circle',x:p.pos.x,z:p.pos.z,yaw:0,r:1.25,dur:.85,color:0x35d8d0})};this.sfx('telegraph',{pos:p.pos});this.still=0;}}
    if(this.grab){const q=this.grab;q.t+=dt;if(q.t>=.85){this.grab=null;V.set(q.x,surfaceY(G,q.x,q.z),q.z);G.fx.splash?.(V,1.2);this.sfx('al_agua',{pos:V});
      if(p&&p.alive&&p.state!=='dodge'&&Math.hypot(p.pos.x-q.x,p.pos.z-q.z)<1.35){const r=p.takeHit({dmg:Math.round(8*this.power),posture:6,from:this,dir:{x:0,z:0},kind:'light',unblockable:true,small:true});if(r==='hit'){this.hold=1.2;this.hx=p.pos.x;this.hz=p.pos.z;this.hands=this.makeHands(q.x,q.z);}}}}
    if(this.hold>0){this.hold-=dt;if(!p||!p.alive||p.state==='dodge')this.hold=0;else{p.pos.x=this.hx;p.pos.z=this.hz;p.vel.set(0,0,0);G.alSlow=null;}if(this.hold<=0)this.dropHands();}
    if(this.t>4&&this.hold<=0){this.endSong();this.set('recover');this.recT=1.4;this.songT=5+this.rnd()*3;this.releaseToken();}
  }
  makeHands(x,z){
    const G=this.G,g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0x8fe6e0,transparent:true,opacity:.6,depthWrite:false});
    for(let i=0;i<5;i++){const a=i/5*TAU,h=new THREE.Group(),arm=new THREE.Mesh(new THREE.CylinderGeometry(.035,.075,.62,6),m);arm.position.y=.31;h.add(arm);
      for(let k=-1;k<=1;k++){const f=new THREE.Mesh(new THREE.CylinderGeometry(.008,.022,.2,4),m);f.position.set(k*.05,.69,0);f.rotation.z=-k*.45;h.add(f);}
      h.position.set(Math.cos(a)*.48,0,Math.sin(a)*.48);h.rotation.set(Math.sin(a)*-.35,0,Math.cos(a)*.35);g.add(h);}
    g.position.set(x,surfaceY(G,x,z),z);G.scene.add(g);return g;
  }
  dropHands(){const g=this.hands;if(!g)return;this.hands=null;this.G.scene.remove(g);g.traverse(o=>o.geometry?.dispose());g.children[0]?.children[0]?.material.dispose();}
  update(dt){
    if(!this.gone&&this.alive&&this.state==='canto'){dt=this.status(dt);if(!this.alive)return;this.t+=dt;this.canto(dt);if(this.alive)this.sync(dt);return;}
    if(this.disc||this.hold>0){this.endSong();this.hold=0;this.dropHands();this.songT=Math.max(this.songT,3);}
    super.update(dt);
  }
  die(h){this.endSong();this.hold=0;this.dropHands();super.die(h);}
  dispose(){if(this.disposed)return;this.endSong();this.dropHands();this.veil.geometry.dispose();this.veil.material.dispose();super.dispose();}
}

// rede redonda de malha: cada quadro a forma é recalculada (abre como uma tarrafa, embarriga e cai em curva)
const NK=8,NS=12;
function makeNet(){const uv=[],p=v=>-1+2*v;for(let i=0;i<=NK;i++)for(let k=0;k<NS;k++){const a=p(i/NK),b=p(k/NS),c=p((k+1)/NS);uv.push([a,b],[a,c],[b,a],[c,a]);}
  const disco=([u,v])=>[u*Math.sqrt(1-v*v/2),v*Math.sqrt(1-u*u/2)],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(uv.length*3),3));
  const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xe8d8a8,transparent:true,opacity:.95}));m.frustumCulled=false;
  const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.BufferAttribute(new Float32Array(16*3),3));const chumbo=new THREE.Points(w,new THREE.PointsMaterial({color:0x6a747a,size:.11,transparent:true}));chumbo.frustumCulled=false;m.add(chumbo);
  return{m,uv:uv.map(disco),chumbo};}
// S = raio aberto · deita: 0 de pé (voando), 1 deitada · cai: quanto a borda pende · chao: altura mínima local
function shapeNet(n,S,deita,cai,chao,t){
  const f=(u,v,P,i)=>{const r2=Math.min(1,u*u+v*v),onda=Math.sin(u*5+t*11)*Math.cos(v*4+t*8)*.05*(1-deita),x=u*S+onda*.5;
    const y=v*S*(1-deita)-r2*S*(.28*cai*(1-deita)+cai*deita)+onda,z=v*S*deita-r2*S*.55*(1-deita)+onda;P.setXYZ(i,x,Math.max(chao,y),z);};
  const P=n.m.geometry.attributes.position;n.uv.forEach(([u,v],i)=>f(u,v,P,i));P.needsUpdate=true;
  const W=n.chumbo.geometry.attributes.position;for(let i=0;i<16;i++){const a=i/16*TAU;f(Math.cos(a),Math.sin(a),W,i);}W.needsUpdate=true;
}
class Barqueiro extends Drowned{
  throwNet(){
    const G=this.G;this.clearNet();const n=Object.assign(makeNet(),{d:.8,yaw:this.yaw,x:this.pos.x,z:this.pos.z,hit:false,pull:0,t:0,caiu:-1});
    this.net=n;G.scene.add(n.m);this.tickNet(0);this.sfx('al_rede',{pos:this.pos});
  }
  clearNet(){const n=this.net;if(!n)return;this.net=null;this.G.scene.remove(n.m);for(const o of[n.m,n.chumbo]){o.geometry.dispose();o.material.dispose();}}
  tickNet(dt){
    const n=this.net;if(!n)return;const G=this.G,p=G.player,m=n.m;n.t+=dt;
    if(n.hit){n.pull-=dt;if(!p||!p.alive||n.pull<=0||p.state==='dodge'){this.clearNet();return;}
      const tx=this.pos.x+Math.sin(this.yaw)*2.3,tz=this.pos.z+Math.cos(this.yaw)*2.3,k=Math.min(1,dt/Math.max(dt,n.pull)),r=G.world.resolveCircle(p.pos.x+(tx-p.pos.x)*k,p.pos.z+(tz-p.pos.z)*k,p.radius);p.pos.x=r.x;p.pos.z=r.z;p.vel.set(0,0,0);G.alSlow=null;
      // caiu por cima de Ren: a malha veste os ombros e a borda arrasta atrás
      m.position.set(p.pos.x,p.pos.y+1.75,p.pos.z);m.rotation.set(-.12,n.yaw,0);shapeNet(n,.95,1,1.5,-1.65,n.t);return;}
    // errou: assenta no chão e some (já não pega ninguém)
    if(n.caiu>=0){n.caiu+=dt;const k=clamp(n.caiu/.25);shapeNet(n,1.25+.25*k,1,.45*(1-k),.0,n.t);m.position.y+=(n.chao+.06-m.position.y)*Math.min(1,dt*14);m.material.opacity=n.chumbo.material.opacity=.95*clamp((.9-n.caiu)/.4);if(n.caiu>.9)this.clearNet();return;}
    n.d+=14*dt;const x=n.x+Math.sin(n.yaw)*n.d,z=n.z+Math.cos(n.yaw)*n.d,abre=clamp(n.d/5.5),ab=abre*abre*(3-2*abre),u=clamp(n.d/12.5),desce=clamp((u-.55)/.45),gy=G.world.heightAt(x,z);
    // trajetória em arco: sai alta da mão, sobe um pouco abrindo e desce deitando
    const y=gy+1.6+Math.sin(Math.PI*Math.min(1,u*1.15))*.55-desce*desce*1.5;m.position.set(x,y,z);m.rotation.set(0,n.yaw,Math.sin(n.d*.5)*.25);
    shapeNet(n,.22+ab*1.15,desce,.35+desce*.5,gy+.06-y,n.t);
    if(p&&p.alive&&Math.hypot(p.pos.x-x,p.pos.z-z)<1.15){const r=p.takeHit({dmg:Math.round(6*this.power),posture:4,from:this,dir:{x:0,z:0},kind:'light',unblockable:true,small:true});
      if(r==='hit'){n.hit=true;n.pull=.55;this.sfx('al_rede',{pos:p.pos});this.cdT=0;return;}}
    if(n.d>12.5||G.world.segmentBlocked(n.x,n.z,x,z,gy+1.1)){V.set(x,surfaceY(G,x,z),z);if(tide(G,x,z).wet)G.fx.splash?.(V,.8);else G.fx.dust(V,6);n.caiu=0;n.chao=gy;}
  }
  update(dt){if(!this.gone)this.tickNet(dt);super.update(dt);}
  die(h){this.clearNet();super.die(h);}
  dispose(){if(this.disposed)return;this.clearNet();super.dispose();}
}
ENEMY_CLASSES.afogada=Afogada;ENEMY_CLASSES.barqueiro=Barqueiro;
