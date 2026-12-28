// Gorō, o Portão de Ferro: chefe de duas fases. A armadura absorve parte do dano até se partir na metade da vida.
import * as THREE from 'three';
import {angleDelta,clamp} from './util.js';
import {chest,combatState} from './combat.js';
import {playAlt} from './combat_moves.js';
import {Foe} from './combat_foe.js';
import {createCharacter} from './characters.js';
import {Shizuku} from './boss_shizuku.js';
import './enemies_alagada.js';
const V=new THREE.Vector3(),PI=Math.PI;

const ground=(e,x,z)=>V.set(x,e.G.world.heightAt(x,z)+.05,z);
function impact(e,x,z,r,big){const G=e.G;ground(e,x,z);G.fx.dust(V,big?22:12);G.fx.ring(V,{r,color:e.hot?0xff6a2a:0xd8c0a0});e.sfx('slam');const d=G.player?Math.hypot(G.player.pos.x-x,G.player.pos.z-z):20;G.cam.shake(clamp((big?1:.7)-d*.03,.15,1));}

const S={
  varrida:{id:'varrida',anim:'sweep',dur:1.7,hit:.6,range:4.7,half:1.75,dmg:21,posture:22,heavy:true,lunge:1.6,lock:.7,rec:1.05,min:0,max:6,w:3,tilt:.1},
  esmaga:{id:'esmaga',anim:'slam',dur:1.9,hit:.62,shape:'circle',off:3.3,range:2.5,dmg:29,posture:32,heavy:true,tele:true,knock:true,lunge:1.4,lock:.6,rec:1.35,min:0,max:6.5,w:3},
  pisao:{id:'pisao',anim:'slam',dur:1.35,hit:.58,shape:'circle',off:.6,range:3.2,dmg:17,posture:18,heavy:true,tele:true,unblock:true,knock:true,lock:.25,rec:1.0,min:0,max:2.6,w:2.2,cd:7},
  salto:{id:'salto',anim:'jumpslam',dur:2.1,hit:.66,shape:'circle',off:0,range:3.4,dmg:30,posture:30,heavy:true,unblock:true,knock:true,lock:.38,turn:9,rec:1.35,min:2.2,max:20,w:3.4,cd:8},
  investida:{id:'investida',anim:'charge',dur:2.6,hit:.42,noHit:true,shape:'line',range:15,width:2.6,dmg:25,posture:26,heavy:true,unblock:true,knock:true,tele:true,lock:.62,rec:1.2,min:2.8,max:20,w:3,cd:9},
  seq1:{id:'seq1',anim:'light1',dur:1.15,hit:.6,range:4.2,half:1.2,dmg:15,posture:15,lunge:2.2,lock:.75,rec:.7,min:0,max:6,w:3.2,link:.78,tilt:.4},
  seq2:{id:'seq2',anim:'light2',dur:.95,hit:.56,range:4.2,half:1.2,dmg:15,posture:15,lunge:1.8,lock:.72,rec:.8,link:.8,tilt:-.4},
  seq3:{id:'seq3',anim:'heavy',dur:1.6,hit:.64,range:4.6,half:.9,dmg:25,posture:28,heavy:true,lunge:2,lock:.72,rec:1.45,tilt:1.4},
  agarrao:{id:'agarrao',na:'atk_c',anim:'thrust',dur:1.6,hit:.62,shape:'line',width:1.8,range:3.6,dmg:32,posture:20,heavy:true,unblock:true,knock:true,tele:true,lunge:3,lock:.58,rec:1.6,min:1.5,max:6,w:1.8,cd:11},
  brasas:{id:'brasas',anim:'roar',dur:2.0,hit:.5,noHit:true,rec:1.3,min:0,max:40,w:3,cd:14}
};
S.seq1.next=()=>S.seq2;S.seq2.next=()=>S.seq3;
S.esmaga.onHit=(e,a,x,z)=>{impact(e,x,z,3);if(e.hot)e.G.projectiles.wave({x,z,r0:1.4,delay:.28,max:9,speed:7.5,dmg:Math.round(12*e.power),from:e});};
S.pisao.onHit=(e,a,x,z)=>impact(e,x,z,3.6);
S.seq3.onHit=e=>{const x=e.pos.x+Math.sin(e.yaw)*3,z=e.pos.z+Math.cos(e.yaw)*3;impact(e,x,z,2.2);};
// salto: escolhe o ponto de queda ao travar a mira e voa em arco até lá
S.salto.onLock=(e,a)=>{const f=e.foe,H=a.dur/e.haste*a.hit;e.jx=e.pos.x;e.jz=e.pos.z;let tx=e.pos.x,tz=e.pos.z;
  if(f){tx=f.pos.x+(f.vel?.x||0)*.18;tz=f.pos.z+(f.vel?.z||0)*.18;const d=Math.hypot(tx-e.pos.x,tz-e.pos.z)||1,k=clamp(d-1,0,17)/d;tx=e.pos.x+(tx-e.pos.x)*k;tz=e.pos.z+(tz-e.pos.z)*k;}
  const r=e.G.world.resolveCircle(tx,tz,.9);e.tx=r.x;e.tz=r.z;e.j0=e.t;e.tele=e.G.fx.telegraph({shape:'circle',x:e.tx,z:e.tz,yaw:0,r:a.range+.4,dur:H-e.t,color:0xff2a18})||null;e.sfx('swing_heavy');};
S.salto.drive=(e,a,dt,T,H)=>{if(e.locked&&!e.hitDone){const u=clamp((e.t-e.j0)/(H-e.j0));e.pos.x=e.jx+(e.tx-e.jx)*u;e.pos.z=e.jz+(e.tz-e.jz)*u;e.pos.y=e.G.world.heightAt(e.pos.x,e.pos.z);e.airY=Math.sin(u*PI)*e.jumpH;e.vel.set(0,0,0);e.rig.locomotion(0,0);}
  else{e.airY=0;e.move(dt,0,0);}};
S.salto.onHit=(e,a,x,z)=>{e.airY=0;impact(e,x,z,4,true);e.G.projectiles.wave({x,z,r0:2.2,delay:.32,max:e.hot?14:11,speed:8.5,dmg:Math.round(14*e.power),from:e});};
// investida: corre em linha reta; bater em pedra ou parede o deixa tonto
S.investida.onHit=e=>{e.sfx('roar',{pos:e.pos,vol:.5});e.hitOnce=false;e.ran=0;e.runId=(e.runId||0)+1;e.dustT=0;e.rig.play('charge',{dur:1.6,hit:.2,loop:false});};
S.investida.drive=(e,a,dt)=>{if(!e.hitDone){e.move(dt,0,0);return;}
  if(e.ran>=a.range||e.crash){e.move(dt,0,0);return;}
  const sp=12.5,s=Math.sin(e.yaw),c=Math.cos(e.yaw);e.vel.x=s*sp;e.vel.z=c*sp;const x0=e.pos.x,z0=e.pos.z;e.move(dt,s*sp,c*sp);const adv=(e.pos.x-x0)*s+(e.pos.z-z0)*c;e.ran+=sp*dt;
  e.dustT-=dt;if(e.dustT<=0){e.dustT=.12;e.G.fx.dust(e.pos,6);e.G.world.breakAt?.(e.pos.x,e.pos.z,1.6);e.sfx('step');e.G.cam.shake(.18);}
  const p=e.G.player;if(!e.hitOnce&&p&&p.alive&&Math.hypot(p.pos.x-e.pos.x-s*.8,p.pos.z-e.pos.z-c*.8)<1.75+p.radius){if(e.hitFoe(a,p)!=='none')e.hitOnce=true;}
  for(const y of e.G.allies)if(y.alive&&y._run!==e.runId&&Math.hypot(y.pos.x-e.pos.x-s*.8,y.pos.z-e.pos.z-c*.8)<1.6+y.radius){y._run=e.runId;e.hitFoe(a,y);}
  if(e.ran>2&&dt>0&&adv<sp*dt*.35){e.crash=true;impact(e,e.pos.x+s,e.pos.z+c,2.5,true);e.addPosture(45);if(!e.broken&&e.alive){e.cancelAttack();e.set('recover');e.recT=2.2;e.play('stagger',{dur:2.2});}}};
// Badalada 4: moinho de clava, três voltas avançando; cada volta pode ser aparada
S.moinho1={id:'moinho',na:'atk_a',anim:'sweep',dur:1.55,hit:.66,shape:'circle',range:4.5,dmg:15,posture:15,heavy:true,lunge:2.4,lock:.8,rec:1.2,min:0,max:7,w:2.6,cd:10,link:.82};
S.moinho2={...S.moinho1,id:'moinho2',dur:.8,hit:.55,lunge:2.6,lock:.5};S.moinho3={...S.moinho2,id:'moinho3',dur:.95,hit:.58,dmg:20,knock:true,rec:1.9};
S.moinho1.next=()=>S.moinho2;S.moinho2.next=()=>S.moinho3;S.moinho3.next=null;
// Badalada 10: o Sino Partido bate três vezes no chão e solta três ondas
S.sino={id:'sino',anim:'slam',dur:2.0,hit:.6,shape:'circle',off:1.6,range:3,dmg:24,posture:28,heavy:true,tele:true,knock:true,lock:.55,rec:1.9,min:0,max:40,w:3.4,cd:9};
S.sino.onHit=(e,a,x,z)=>{impact(e,x,z,4,true);e.sfx('bell');for(let i=0;i<3;i++)e.G.projectiles.wave({x,z,r0:2,delay:.3+i*.75,max:16,speed:8.5,dmg:Math.round(13*e.power),from:e});};
S.brasas.onHit=e=>{const G=e.G,p=G.player,r=G.combat.rng;e.sfx('roar');G.cam.shake(.5);if(!p)return false;const n=9;
  for(let i=0;i<n;i++){const near=i%3===0,a=r.next()*PI*2,d=near?r.next()*1.2:2+r.next()*6.5,lead=i*.16;const q=G.world.resolveCircle(p.pos.x+Math.sin(a)*d+p.vel.x*lead*.3,p.pos.z+Math.cos(a)*d+p.vel.z*lead*.3,.3);
    G.projectiles.ember({x:q.x,z:q.z,delay:i*.24,dur:1.25,r:1.8,dmg:Math.round(13*e.power),from:e});}
  return false;};
export const GORO_ATTACKS=S;
const P1=[S.varrida,S.esmaga,S.seq1,S.salto,S.investida,S.pisao],P2=[...P1,S.brasas,S.agarrao];

const CFG={kind:'boss',rig:'goro',name:'Gorō, o Portão de Ferro',hp:4600,posture:220,postureRegen:5,radius:1.05,height:3.3,speed:3.1,flinch:99,poise:2,parryStun:0,stagger:5,echo:90,captain:true};
class Boss extends Foe{
  constructor(G,o){
    super(G,Object.assign({type:o.id||'goro',variant:0},o),CFG);const r=G.combat.rng;this.rnd=()=>r.next();
    const B=G.run?.bell||{};this.bell=B;this.ember=!!B.goroEmber;this.hot=this.ember;this.cut=B.goroP3?[.62,.3]:[.5];
    this.phase=1;this.alert=true;this.foe=G.player;this.glow=this.ember?0x4a1606:0x2a1f0c;if(this.ember)this.baseHaste=1.06;this.rig.setGlow(this.glow);this.armor=.8;this.power=.62;this.gapT=1.6;this.cds={};this.lastId='';this.breaks=0;this.maxPosture*=1+.05*(B.n||0);this.bellHaste=1+.012*(B.n||0);this.jumpH=o.jumpH??3.2;this.home={x:o.x,z:o.z};
    if(G.player)this.yaw=this.yawTo(G.player);this.sync(0);
  }
  onHurt(){const c=this.cut[this.phase-1];if(c&&this.hp<=this.maxHp*c&&this.alive)this.wantPhase=true;}
  breakPosture(){this.crash=false;super.breakPosture();this.breaks++;this.G.cam.shake(.7);
    if(this.phase===1&&!this.ember){this.glow=this.breaks>1?0x050402:0x140f06;}}
  onRise(){this.maxPosture=Math.min(620,this.maxPosture*1.22);this.gapT=.9;
    // ao se levantar, afasta quem estiver colado
    const p=this.G.player;if(p&&this.distTo(p)<3.2&&!this.wantPhase)this.cds.pisao=0;}
  enterPhase2(){
    const G=this.G;this.wantPhase=false;this.cancelAttack();this.broken=false;this.posture=0;this.phase++;this.hot=true;this.invuln=true;this.roared=false;this.set('roar');this.play('roar',{dur:2.6});this.sfx('roar');
    this.armor=1;this.baseHaste=this.phase===3?1.24:1.14;this.burnT=0;G.projectiles.wave({x:this.pos.x,z:this.pos.z,r0:2,max:9,speed:9,dmg:6,from:this});
    chest(this,V);G.fx.burst(V,0x8a8f98,30);G.fx.burst(V,0xff6a2a,24);G.fx.sparks(V,24);this.sfx('posture_break');G.cam.shake(1);G.slowmo(.35,.6);
    this.glow=this.phase===3?0x8a2c08:0x5e1a06;this.rig.setGlow(this.glow);G.audio.music('boss2');G.bus.emit('boss:phase',{boss:this,phase:this.phase});
  }
  choose(d){
    const l=this.list(),t=this.G.time;let sum=0;const ang=Math.abs(angleDelta(this.yaw,this.yawTo(this.foe)));
    const w=a=>d<a.min||d>a.max||this.cds[a.id]>t?0:a.w*(a.id===this.lastId?.25:1)*(a.id==='pisao'&&ang>1.2?3:1)*(a.id==='brasas'?1.4:1);
    for(const a of l)sum+=w(a);if(!sum)return null;let r=this.rnd()*sum;for(const a of l)if((r-=w(a))<=0)return a;return null;
  }
  // golpes disponíveis agora: fase, brasa e Badaladas
  list(){const k=this.phase+(this.ember?10:0);if(this.lk!==k){this.lk=k;this.L=[...(this.phase>=2?P2:this.ember?[...P1,S.brasas]:P1)];if(this.bell.goroMove)this.L.push(S.moinho1);if(this.phase===3)this.L.push(S.sino);}return this.L;}
  update(dt){
    if(this.gone)return;if(!this.alive){this.tickDead(dt);return;}
    const G=this.G,p=G.player;this.foe=p&&p.alive?(this.tgt&&this.tgt.alive?this.tgt:p):null;dt=this.status(dt);if(!this.alive)return;
    this.haste=(this.baseHaste||1)*this.bellHaste;this.t+=dt;
    if(this.wantPhase&&!['finished','roar'].includes(this.state)&&!(this.state==='attack'&&this.airY>0))this.enterPhase2();
    switch(this.state){
      case'attack':this.tickAttack(dt);break;
      case'recover':this.move(dt,0,0);if(this.t>=this.recT){this.set('idle');this.gapT=((this.phase>=2?.45:.75)+this.rnd()*.6)*(1-.04*(this.bell.n||0));}break;
      case'stagger':this.move(dt,0,0);if(this.t>=this.stagT)this.endStagger();break;
      case'finished':this.move(dt,0,0);if(this.t>1.8)this.endStagger();break;
      case'roar':this.move(dt,0,0);if(this.foe)this.face(this.foe,3,dt);if(this.t>1&&!this.roared){this.roared=true;G.cam.shake(.6);}if(this.t>=2.6){this.invuln=false;this.set('idle');this.gapT=.3;this.cds={};this.first=this.phase===3?S.sino:S.brasas;}break;
      default:this.think(dt);
    }
    if(this.alive)this.sync(dt);
  }
  // escolhe em quem bater: quase sempre Ren; o aliado só quando está bem mais perto, ou de vez em quando
  aimAt(){const p=this.G.player;this.tgt=null;for(const y of this.G.allies)if(y.alive&&(this.distTo(p)>this.distTo(y)+2.5?this.rnd()<.6:this.rnd()<.14))this.tgt=y;}
  think(dt){
    const f=this.foe;this.crash=false;if(!f){this.move(dt,0,0);return;}
    const d=this.distTo(f)-this.radius-.4;this.gapT-=dt;this.face(f,this.gapT>0?3.2:5,dt);
    if(this.gapT<=0){
      if(!this.pick){this.pick=this.first||this.choose(d);this.aimAt();}this.first=null;const a=this.pick;
      if(a){
        const face=Math.abs(angleDelta(this.yaw,this.yawTo(f)))<.45||a.id==='pisao'||a.id==='brasas'||a.id==='sino';
        const reach=a.id==='salto'||a.id==='investida'||a.id==='brasas'||a.id==='sino'?99:(a.off||0)+a.range*.6+(a.lunge||0)-this.radius*.5;
        if(face&&d<=reach){this.pick=null;this.lastId=a.id;if(a.cd)this.cds[a.id]=this.G.time+a.cd*(this.phase>=2?.85:1);this.startAttack(a);return;}
        this.chaseT=(this.chaseT||0)+dt;if(this.chaseT>2.2){this.chaseT=0;this.pick=null;}
      }
      this.go(dt,f.pos.x,f.pos.z,this.cfg.speed*(this.phase>=2?1.25:1)*(d>7?1.3:1));return;}
    if(d>2.4)this.go(dt,f.pos.x,f.pos.z,this.cfg.speed*.75);else this.move(dt,0,0);
  }
  // fim: a armadura ajoelha, a máscara racha e cai, e o porteiro se ergue de dentro dela, olha as mãos, olha Ren,
  // faz a reverência e sobe. Roda por fx.tick para não congelar quando o diálogo abre. this.cena = ainda tocando.
  freeing(){
    const G=this.G;this.cena=true;this.dissolveAt=9.2;let t=0,pieces=null,man=null,soul=false,shot=null,bowed=false,looked=false,hands=false;
    const M=new THREE.Vector3(),A=new THREE.Vector3(),H=new THREE.Vector3(),from=new THREE.Vector3(),gy=(x,z)=>G.world.heightAt(x,z);
    const end=()=>{if(!this.cena)return false;this.cena=false;if(G.cam.shot===shot)G.cam.shot=null;for(const q of pieces||[]){G.scene.remove(q);q.geometry.dispose();q.material.dispose();}if(man){G.scene.remove(man.root);man.dispose();man=null;}return false;};
    this.endScene=end;
    G.fx.tick(dt=>{
      if(!this.cena||this.disposed||G.state==='victory'||G.state==='title')return end();
      t+=dt;const p=G.player;
      if(t<1.25&&!pieces)this.rig.crack(Math.max(0,(t-.45)/.75));
      if(t>.45&&!this.cracked){this.cracked=true;this.sfx('yk_crack');}
      // enquadramento: entre Ren e a armadura, um pouco de lado
      if(!shot){const a=p?this.yawTo(p):this.yaw;from.set(Math.sin(a),0,Math.cos(a));M.set(this.pos.x+from.x*1.25,0,this.pos.z+from.z*1.25);M.y=gy(M.x,M.z);
        const c=a+.62,d=4.3;shot={x:M.x+Math.sin(c)*d,y:M.y+2.3,z:M.z+Math.cos(c)*d,lx:M.x,ly:M.y+1.7,lz:M.z,w:1};}
      if(t>.3)G.cam.shot=shot;
      if(t>1.25&&!pieces){this.rig.bonePos('head',H);pieces=this.rig.maskPieces();this.rig.crack(2);
        pieces.forEach((q,i)=>{const s=i?1:-1;q.userData.v=new THREE.Vector3(from.x*1.1-from.z*s*1.1,2.2,from.z*1.1+from.x*s*1.1);q.userData.s=s;G.scene.add(q);});
        G.fx.burst(H,0xffe2b0,30);G.fx.sparks(H,14);G.fx.soul(H,this.rig.flame,1.6);this.sfx('posture_break');}
      for(const q of pieces||[]){const u=q.userData,floor=gy(q.position.x,q.position.z)+.07;if(u.rest)continue;u.v.y-=9*dt;q.position.addScaledVector(u.v,dt);q.rotation.x+=dt*3.2;q.rotation.z+=dt*2.4*u.s;if(q.position.y<floor&&u.v.y<0){q.position.y=floor;u.rest=true;q.rotation.set(-1.45,0,u.s*.5);G.fx.dust(q.position,5);this.sfx('arrow_hit',{pos:q.position,vol:.5});}}
      if(t>2.1&&!man){man=createCharacter(G,'aldeao',{variant:0,alma:true,scale:1.38});const q=man.mesh.scale;q.set(q.x*1.38,q.y,q.z*1.22);/* 1,35x um homem comum, ombros largos */man.appear(0);G.scene.add(man.root);this.sfx('yk_free',{pos:M});}
      if(!man)return true;
      const k=t-2.1,rise=Math.min(1,k/1.5),e=rise*rise*(3-2*rise);
      // nasce dentro da armadura e avança um passo enquanto sobe
      A.set(this.pos.x+from.x*.55,gy(this.pos.x,this.pos.z)-.35,this.pos.z+from.z*.55).lerp(M,e);man.root.position.copy(A);man.root.position.y+=Math.sin(rise*Math.PI)*.25;
      man.root.rotation.y=Math.atan2(from.x,from.z);man.appear(k/1.5);
      if((this.haloT=(this.haloT||0)-dt)<=0&&k<7.6){this.haloT=.14;H.copy(man.root.position);H.y+=1.35+Math.max(0,k-6.6)*.3;G.fx.halo(H,man.flame,1.2);}
      shot.ly=man.root.position.y+1.8;
      if(k>1.5&&!hands){hands=true;man.gesto('maos',2.2);}
      if(k>3.7&&!looked){looked=true;this.sfx('yk_lament',{pos:M,vol:.6});}
      if(looked&&!bowed&&p)man.setLook(H.set(p.pos.x,p.pos.y+1.55,p.pos.z));
      if(k>4.7&&!bowed){bowed=true;man.setLook(null);man.play('bow_greet',{dur:2.2});}
      if(k>6.6){if(!soul){soul=true;H.copy(man.root.position);H.y+=1.7;G.fx.soul(H,man.flame,2);this.sfx('yk_free',{pos:man.root.position});}man.release((k-6.6)/1.6);man.root.position.y+=Math.max(0,k-6.6)*.55;}
      man.update(dt);
      return k>8.3?end():true;
    });
  }
  tickDead(dt){super.tickDead(dt);if(this.cena&&this.deadT>12)this.endScene();}
  dispose(){this.endScene?.();super.dispose();}
  onDie(){const G=this.G;if(this.rig.yokai)this.freeing();this.airY=0;G.projectiles.clear();G.slowmo(.22,1.5);G.cam.shake(1);chest(this,V);G.fx.burst(V,0xffa040,40);G.bus.emit('boss:death',{boss:this});}
}
export function spawnBoss(G,o){combatState(G);const b=o.id==='shizuku'?new Shizuku(G,o):new Boss(G,o);G.enemies.push(b);return b;}
