// Aluno que luta ao lado de Ren: segue, escolhe alvos já em alerta, golpeia conforme o treino e pode ser reerguido uma vez por fase.
import * as THREE from 'three';
import {createCharacter} from './characters.js';
import {angleDelta,dampAngle,clamp,damp,dist2} from './util.js';
import {chest,queryArc,queryLine,inArc} from './combat.js';
const V=new THREE.Vector3(),D=new THREE.Vector3(),PI=Math.PI;
const WPN={espada:'katana',lanca:'yari',arco:'yumi'},BACK={espada:'bandido',lanca:'lanceiro',arco:'arqueiro'};
// k = multiplicador do dano do aluno; a cadência (cd) mantém o aluno em ~25-40% do dano de Ren
const M={
  e1:{anim:'light1',dur:.75,hit:.5,range:2.1,half:.9,k:1,posture:7,lunge:2},
  e2:{anim:'light2',dur:.6,hit:.48,range:2.1,half:.9,k:.8,posture:7,lunge:1.2},
  e3:{anim:'light3',dur:.85,hit:.52,range:2.3,half:.9,k:1.2,posture:12,lunge:1.4},
  fim:{anim:'finisher',dur:1.0,hit:.46,range:2.6,half:1.2,k:0,posture:0,lunge:2.4,fin:true},
  l1:{anim:'yari1',alt:'thrust',dur:.85,hit:.52,range:2.9,line:.8,k:1,posture:14,lunge:1.4},
  l2:{anim:'yari2',alt:'thrust',dur:.95,hit:.54,range:4.2,line:.9,k:1.3,posture:17,lunge:2.2},
  l3:{anim:'yari3',alt:'sweep',dur:1.0,hit:.54,range:3.0,half:1.7,k:1.1,posture:15,lunge:.8},
  guarda:{anim:'yari1',alt:'thrust',dur:.45,hit:.5,range:3.6,line:1.3,k:1,posture:24,lunge:4,stop:true},
  tiro:{anim:'bow_draw',dur:1.0,hit:.8,k:1,bow:true}
};
let hooked=null;

class Ally{
  constructor(G,o){
    const s=o.student,t=WPN[s.train]?s.train:'espada',st=G.home.studentStats(s),w=G.world;
    this.G=G;this.kind='ally';this.type='aluno';this.student=s;this.name=s.name;this.train=t;this.level=s.level||1;this.elite=false;
    this.maxHp=st.hp;this.hp=o.hp>0?Math.min(st.hp,o.hp):st.hp;this.dmg=st.dmg*Math.max(1.12,1.4-.032*(s.level||1));this.posture=0;this.maxPosture=100;
    this.radius=.38;this.height=1.7;this.pos=new THREE.Vector3(o.x,w.heightAt(o.x,o.z),o.z);this.vel=new THREE.Vector3();this.yaw=o.yaw||0;
    this.alive=true;this.down=false;this.gone=false;this.state='seguir';this.t=0;this.cd=.3;this.foe=null;this.pickT=0;this.kx=this.kz=0;this.iT=0;this.guardCd=0;this.markCd=0;this.fresh=true;this.revived=false;this.revT=0;this.farT=0;this.stuckT=0;this.combo=0;this.side=1;this.hurtN=0;this.calmT=9;
    try{this.rig=createCharacter(G,'aluno',{variant:s.variant|0,weapon:WPN[t]});}catch(e){this.rig=null;}
    if(!this.rig)this.rig=createCharacter(G,BACK[t],{variant:s.variant|0});
    G.scene.add(this.rig.root);this.sync(0);
  }
  play(a,o){const r=this.rig;r.play(a.anim||a,o);if(a.alt&&r.current!==a.anim)r.play(a.alt,o);}
  set(s){this.state=s;this.t=0;}
  sfx(n,o){this.G.audio.sfx(n,o||{pos:this.pos,vol:.6});}
  distTo(t){return Math.hypot(t.pos.x-this.pos.x,t.pos.z-this.pos.z);}
  yawTo(t){return Math.atan2(t.pos.x-this.pos.x,t.pos.z-this.pos.z);}
  sync(dt){const r=this.rig.root;r.position.copy(this.pos);r.rotation.y=this.yaw;if(dt>0)this.rig.update(dt);}
  move(dt,dx,dz){
    const w=this.G.world;this.vel.x=damp(this.vel.x,dx,10,dt);this.vel.z=damp(this.vel.z,dz,10,dt);const f=Math.exp(-7*dt);
    const r=w.resolveCircle(this.pos.x+(this.vel.x+this.kx)*dt,this.pos.z+(this.vel.z+this.kz)*dt,this.radius);this.kx*=f;this.kz*=f;
    this.moved=Math.hypot(r.x-this.pos.x,r.z-this.pos.z);this.pos.x=r.x;this.pos.z=r.z;this.pos.y=w.heightAt(r.x,r.z);
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw);this.rig.locomotion(this.vel.x*c-this.vel.z*s,this.vel.x*s+this.vel.z*c);
  }
  go(dt,x,z,sp){const v=this.G.world.steer(this.pos.x,this.pos.z,x,z,this.radius),vx=v.x*sp,vz=v.z*sp;this.move(dt,vx,vz);this.stuckT=sp>2&&this.moved<sp*dt*.2?this.stuckT+dt:Math.max(0,this.stuckT-dt*2);}
  heading(k,dt){if(Math.hypot(this.vel.x,this.vel.z)>.3)this.yaw=dampAngle(this.yaw,Math.atan2(this.vel.x,this.vel.z),k,dt);}

  // ---- alvo: só quem já percebeu Ren, perto dele; Gorō sempre ----
  pick(){
    const G=this.G,p=G.player,brave=this.student.trait==='corajoso',R=brave?19:14;let b=null,bs=1e9;
    if(this.student.trait==='cauteloso'&&this.hp<this.maxHp*.35){this.foe=null;return;}
    for(const e of G.enemies){if(!e.alive||e.unaware||e.invuln)continue;const dp=Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z);if(e.kind!=='boss'&&dp>R)continue;
      let s=this.distTo(e)+(brave?0:dp*.4)+(e.foe===this?-3:0)+(e===this.foe?-1.5:0)+(e.broken&&this.level>=9&&this.train==='espada'?-4:0);if(s<bs){bs=s;b=e;}}
    this.foe=b;
  }
  // ---- acerto (corpo a corpo e flechas) ----
  hit(e,dmg,posture,kind,x,z){
    if(!e.alive)return'none';const dx=e.pos.x-(x??this.pos.x),dz=e.pos.z-(z??this.pos.z),l=Math.hypot(dx,dz)||1;
    const r=e.takeHit({dmg:Math.max(1,Math.round(dmg)),posture:posture||0,from:this,dir:{x:dx/l,z:dz/l},kind,crit:false,ally:true,push:.3});
    if(r==='hit'){this.dealt=(this.dealt||0)+dmg;if(kind==='arrow'&&this.level>=9&&this.markCd<=0&&e.alive){this.markCd=9;e.markT=6;this.sfx('telegraph');}}
    return r;
  }
  start(a){this.atk=a;this.hitDone=false;this.set('golpe');this.lv=0;this.play(a,{dur:a.dur,hit:a.hit,fade:.08});if(!a.bow)this.rig.trail(true);else{this.rig.setAim(true,0);this.sfx('bow_draw');}
    if(this.foe&&a.lunge)this.lv=clamp(this.distTo(this.foe)-this.foe.radius-(a.line?1.7:1.1),0,a.lunge)/(a.dur*a.hit);}
  stopAtk(){this.atk=null;this.rig.trail(false);this.rig.setAim(false,0);}
  strike(a){
    const G=this.G;if(a.bow){this.shoot();return;}
    this.sfx('swing');V.set(this.pos.x+Math.sin(this.yaw)*.7,this.pos.y+1.1,this.pos.z+Math.cos(this.yaw)*.7);G.fx.slash(V,this.yaw,{color:0xb8d0e0,strong:false,scale:.8,tilt:a.line?1.4:.3});
    if(a.fin){const e=this.foe;if(e&&e.alive&&e.broken&&inArc(e,this.pos.x,this.pos.z,this.yaw,a.range,a.half)){const boss=e.kind==='boss',tough=boss||e.cfg.captain||e.elite||e.type==='bruto';
      const r=e.takeHit({dmg:Math.round(boss?e.maxHp*.035:tough?e.maxHp*.2:e.maxHp*2),posture:0,from:this,dir:{x:Math.sin(this.yaw),z:Math.cos(this.yaw)},kind:'finisher',crit:false,ally:true});if(r==='hit'&&e.alive&&!boss){e.endStagger();}}return;}
    const L=a.line?queryLine(G,this.pos.x,this.pos.z,this.yaw,a.range,a.line):queryArc(G,this.pos.x,this.pos.z,this.yaw,a.range,a.half);
    for(const e of L){if(e.unaware)continue;this.hit(e,this.dmg*a.k,a.posture,'light');if(a.stop&&e.alive&&e.kind!=='boss'&&e.state==='attack'){e.cancelAttack();e.releaseToken?.();e.play('hurt',{dur:.6});e.set('recover');e.recT=.7;}}
  }
  shoot(){
    const G=this.G,f=this.foe;this.rig.setAim(false,0);this.play('shoot',{dur:.4,hit:.1});this.sfx('bow_shoot');if(!f||!f.alive)return;
    const two=this.level>=6,sp=this.level>=3?42:28,n=two?2:1;chest(this,V,.8);
    const d=Math.hypot(f.pos.x-this.pos.x,f.pos.z-this.pos.z),t=d/sp,x=f.pos.x+(f.vel?.x||0)*t*.8-V.x,z=f.pos.z+(f.vel?.z||0)*t*.8-V.z,y=f.pos.y+f.height*.62-V.y+.5*G.projectiles.grav*t*t;
    for(let i=0;i<n;i++){const a=two?(i?.03:-.03):0;D.set(x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)).normalize();G.projectiles.arrow({from:V,dir:D,speed:sp,dmg:this.dmg*(two?.68:1)*1.15,posture:5,friendly:true,owner:this,ally:this});}
  }
  // ---- receber dano: treino e nível dão chance de se defender ----
  takeHit(h){
    if(!this.alive||this.iT>0)return'none';const G=this.G,r=G.combat.rng.next(),sk=this.train==='espada'?.36:this.train==='lanca'?.3:.26,ch=(sk+this.level*.022)*(h.unblockable?.6:1),dx=h.dir?.x||0,dz=h.dir?.z||0;
    chest(this,V);
    if(this.train==='espada'&&this.level>=3&&this.fresh&&!h.unblockable&&this.state!=='caido'){this.fresh=false;this.stopAtk();this.play('parry',{dur:.3,hit:.2});G.fx.sparks(V,12);this.sfx('parry');this.iT=.4;if(dx||dz)this.yaw=Math.atan2(-dx,-dz);if(h.kind!=='arrow')h.from?.onParried?.(28);this.set('seguir');return'parried';}
    this.fresh=false;
    if(r<ch){this.stopAtk();this.iT=.5;if(h.unblockable||this.train==='arco'||r<ch*.4){const s=G.combat.rng.next()<.5?1:-1;this.kx+=dx*5+dz*s*5;this.kz+=dz*5-dx*s*5;this.play('dodge',{dur:.4});this.sfx('dodge');this.set('esquiva');return'dodged';}
      this.play('parry',{dur:.3,hit:.2});G.fx.sparks(V,6);this.sfx('block');this.set('esquiva');return'blocked';}
    const d=Math.max(1,Math.round(h.dmg*.85));this.hp-=d;this.calmT=0;this.iT=.7;this.kx+=dx*(h.knock?7:3);this.kz+=dz*(h.knock?7:3);G.fx.hit(V,{kind:'blood'});G.ui.dmg(V,d,'ally');this.rig.flash(0x7a1c12);this.sfx('hurt',{pos:this.pos,vol:.5,pitch:1.15});
    if(this.hp<=0){this.fall();return'hit';}
    this.stopAtk();this.set('ferido');this.recT=h.knock?1.1:.4;this.play(h.knock?'knock':'hurt',{dur:this.recT});return'hit';
  }
  fall(){
    const G=this.G,c=G.run.companion;this.hp=0;this.alive=false;this.down=true;this.foe=null;this.stopAtk();this.rig.setGuard(false);this.set('caido');this.play({anim:'down',alt:'kneel'},{dur:1,hit:.5});this.vel.set(0,0,0);this.rig.locomotion(0,0);
    if(c){c.fell=true;c.hp=0;}this.sfx('student_down');G.bus.emit('ally:down',{ally:this});G.ui.toast?.(this.revived?`${this.name} caiu e precisa descansar`:`${this.name} caiu! Chegue perto para reerguer`);
  }
  rise(){
    const G=this.G,c=G.run.companion;this.revived=true;this.down=false;this.alive=true;this.hp=Math.round(this.maxHp*.4);this.iT=2;this.fresh=true;if(c){c.fell=false;c.hp=this.hp;}this.rig.stop();this.set('seguir');this.cd=1;
    chest(this,V);G.fx.burst(V,0x9fe8ff,16);this.sfx('student_up');G.bus.emit('ally:up',{ally:this});
  }
  downAI(dt){
    const G=this.G,p=G.player,I=G.input;this.kx=this.kz=0;
    if(this.fading){this.fadeT+=dt;if(this.fadeT>3)this.gone=true;return;}
    let msg=null;
    if(!this.revived&&p.alive&&G.state==='play'){const d=this.distTo(p);
      if(this.revT>0){if(d>2.4||p.state==='hurt'||p.state==='knock')this.revT=0;else{this.revT+=dt;if(Math.random()<dt*9){chest(this,V,.5);G.fx.burst(V,0x9fe8ff,2);}if(this.revT>=2){this.revT=0;prompt(G,this,null);this.rise();return;}msg=`Reerguendo ${this.name}…`;}}
      else if(d<2.1){msg=`Reerguer ${this.name}`;if(I.pressed('interact')){I.consume('interact');this.revT=.01;this.sfx('cloth');}}}
    prompt(G,this,msg);
  }
  fade(){if(this.fading)return;this.fading=true;this.fadeT=0;prompt(this.G,this,null);this.G.fx.dissolve(this);}
  // ---- laço ----
  update(dt){
    if(this.gone)return;const G=this.G,p=G.player;this.t+=dt;
    if(this.down){this.downAI(dt);this.sync(dt);return;}
    if(!this.alive||!p){this.sync(dt);return;}
    if(this.iT>0)this.iT-=dt;if(this.cd>0)this.cd-=dt;if(this.guardCd>0)this.guardCd-=dt;if(this.markCd>0)this.markCd-=dt;this.calmT+=dt;
    if((this.pickT-=dt)<=0){this.pickT=.3;this.pick();if(!G.combat.alert){this.fresh=true;this.combo=0;}if(this.wantGuard!==!!this.foe){this.wantGuard=!!this.foe;this.rig.setGuard(this.wantGuard&&this.train!=='arco');}}
    if(this.calmT>6&&!G.combat.alert&&this.hp<this.maxHp*.7)this.hp=Math.min(this.maxHp*.7,this.hp+dt*1.5); // respira entre as lutas
    if(this.foe&&!this.foe.alive)this.foe=null;
    // lança 9: corta quem ataca Ren pelas costas
    if(this.train==='lanca'&&this.level>=9&&this.guardCd<=0&&this.state!=='ferido'&&this.state!=='esquiva')for(const e of G.enemies)
      if(e.alive&&e.state==='attack'&&!e.hitDone&&e.foe===p&&e.kind!=='boss'&&this.distTo(e)<8&&Math.abs(angleDelta(p.yaw,Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z)))>1.75){this.guardCd=6;this.foe=e;this.stopAtk();this.yaw=this.yawTo(e);this.start(M.guarda);this.lv=clamp(this.distTo(e)-e.radius-1.8,0,6)/(M.guarda.dur*M.guarda.hit);break;}
    switch(this.state){
      case'golpe':{const a=this.atk;if(!a){this.set('seguir');break;}const H=a.dur*a.hit;
        if(!this.hitDone&&this.foe)this.yaw=dampAngle(this.yaw,this.yawTo(this.foe),a.bow?12:8,dt);
        const v=this.hitDone?0:this.lv;this.move(dt,Math.sin(this.yaw)*v,Math.cos(this.yaw)*v);
        if(!this.hitDone&&this.t>=H){this.hitDone=true;this.strike(a);}
        if(this.t>=a.dur){const n=this.next(a);this.stopAtk();if(n&&this.foe)this.start(n);else{this.set('seguir');this.cd=this.train==='arco'?.85:(this.train==='lanca'?.75:.7)+(a===M.e3?.75:0);}}break;}
      case'ferido':this.move(dt,0,0);if(this.t>=this.recT)this.set('seguir');break;
      case'esquiva':this.move(dt,0,0);if(this.t>=.4)this.set('seguir');break;
      default:if(this.foe){this.rig.vida?.(null);this.rig.gesto?.(null);this.rig.setLook?.(null);this.walk=false;this.alerta=false;this.fight(dt);}else this.follow(dt);
    }
    // cede passagem a Ren
    const dx=this.pos.x-p.pos.x,dz=this.pos.z-p.pos.z,q=dx*dx+dz*dz;if(q<.64&&this.state!=='golpe'){const d=Math.sqrt(q)||.01,k=(.8-d)*Math.min(1,dt*9);const r=G.world.resolveCircle(this.pos.x+(d>.011?dx/d:1)*k,this.pos.z+dz/d*k,this.radius);this.pos.x=r.x;this.pos.z=r.z;}
    this.farCheck(dt);const c=G.run.companion;if(c&&c.ally===this)c.hp=this.hp;this.sync(dt);
  }
  next(a){return this.train==='espada'&&this.level>=6?a===M.e1?M.e2:a===M.e2?M.e3:null:null;}
  follow(dt){ // ao lado esquerdo de Ren em relação à câmera, para não tapar a vista
    const G=this.G,p=G.player,y=G.cam.yaw,s=this.side,tx=p.pos.x+Math.cos(y)*2.1*s-Math.sin(y)*.3,tz=p.pos.z-Math.sin(y)*2.1*s-Math.cos(y)*.3,d=dist2(this.pos.x,this.pos.z,tx,tz),ps=Math.hypot(p.vel.x,p.vel.z);
    if(d>(this.walk?.5:1.4)){if(!this.walk){this.walk=true;this.fv=.4;this.rig.vida?.(null);this.rig.setLook?.(null);}
      const sp=clamp(ps*1.02+(d-1)*1.1,1.4,d>5?8.2:7.4);this.fv=Math.min(sp,this.fv+(d>4?9:3)*dt);this.go(dt,tx,tz,this.fv);this.heading(9,dt);}
    else{this.walk=false;this.move(dt,0,0);if(ps<.5)this.watch(dt,p);else this.rig.vida?.(null);}
  }
  // parado ao lado de Ren: olha em volta, troca o peso e ergue a guarda quando há inimigo por perto
  watch(dt,p){
    let foe=null,bd=16;for(const e of this.G.enemies)if(e.alive){const q=dist2(this.pos.x,this.pos.z,e.pos.x,e.pos.z);if(q<bd){bd=q;foe=e;}}
    const guard=!!foe&&this.train!=='arco';if(guard!==!!this.alerta){this.alerta=guard;this.rig.setGuard(guard);if(guard)this.rig.vida?.(null);}
    if((this.lookT=(this.lookT||0)-dt)<=0){this.lookT=2.5+Math.random()*3.5;this.off=(Math.random()-.5)*1.8;if(!foe){this.rig.vida?.(Math.random()<.6?'pesar':null,{t0:Math.random()*6});if(Math.random()<.2)this.rig.gesto?.('testa',2.2);}}
    this.yaw=dampAngle(this.yaw,foe?this.yawTo(foe):p.yaw+(this.off||0)*.4,2,dt);
    const L=this.lookP||(this.lookP=new THREE.Vector3()),a=this.yaw+(foe?0:this.off||0);if(foe)L.copy(foe.pos);else L.set(this.pos.x+Math.sin(a)*4,this.pos.y,this.pos.z+Math.cos(a)*4);L.y+=1.4;this.rig.setLook?.(L);
  }
  fight(dt){
    const f=this.foe,d=this.distTo(f)-f.radius,p=this.G.player,L=this.level,my=Math.atan2(this.pos.x-f.pos.x,this.pos.z-f.pos.z),sx=Math.sin(my),sz=Math.cos(my);
    // prudência: sai do caminho de golpe largo do chefe
    if(f.kind==='boss'&&f.state==='attack'&&!f.hitDone&&f.attack?.unblock&&d<4.5&&this.G.combat.rng.next()<dt*(1.2+L*.15)){this.kx+=sx*7;this.kz+=sz*7;this.play('dodge',{dur:.4});this.iT=.45;this.set('esquiva');return;}
    this.yaw=dampAngle(this.yaw,this.yawTo(f),9,dt);const face=Math.abs(angleDelta(this.yaw,this.yawTo(f)))<.4;
    if(this.train==='arco'){
      if(this.cd<=0&&face&&d<20&&!this.G.world.segmentBlocked(this.pos.x,this.pos.z,f.pos.x,f.pos.z,this.pos.y+1.4)){this.start(M.tiro);return;}
      if(d<5.5){this.go(dt,this.pos.x+sx*4+sz*this.side*2,this.pos.z+sz*4-sx*this.side*2,3.9);return;}
      if(d>13||this.distTo(p)>13){this.go(dt,d>13?f.pos.x:p.pos.x,d>13?f.pos.z:p.pos.z,5);return;}
      const s=Math.sin(this.t*.7)*1.1;this.move(dt,sz*s,-sx*s);return;}
    if(this.train==='espada'&&L>=9&&f.broken&&f.state==='stagger'&&(f.t>1.7||p.distTo?.(f)>5||Math.hypot(p.pos.x-f.pos.x,p.pos.z-f.pos.z)>5)&&d<4){this.start(M.fim);return;}
    const spear=this.train==='lanca',want=spear?2.6:1.5;
    if(this.cd<=0&&face){
      if(!spear&&d<3.2){this.start(M.e1);return;}
      if(spear){const n=L>=6?queryArc(this.G,this.pos.x,this.pos.z,this.yaw,3,1.7).length:0;if(n>1&&d<3){this.start(M.l3);return;}if(L>=3&&d<5.4){this.start(M.l2);return;}if(d<3.9){this.start(M.l1);return;}}}
    if(this.cd<=.35?d>want+.6:d>want+2.6)this.go(dt,f.pos.x,f.pos.z,5.4);
    else{const back=this.cd>.35?clamp((want+1.4-d)*1.6,-1,2.6):0,s=this.side*.8;this.move(dt,sx*back+sz*s,sz*back-sx*s);}
  }
  farCheck(dt){
    const G=this.G,p=G.player,d=this.distTo(p),c=G.cam,fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
    const cx=this.pos.x-G.camera.position.x,cz=this.pos.z-G.camera.position.z,seen=(cx*fx+cz*fz)>Math.hypot(cx,cz)*.55;
    this.farT=d>15?this.farT+dt:0;if(!(d>24||this.farT>5||this.stuckT>1.6&&d>7)||seen&&d<38)return;
    const back=G.camera.position.distanceTo(p.pos)+2.2,x=p.pos.x-fx*back,z=p.pos.z-fz*back,r=G.world.resolveCircle(x,z,this.radius);
    if(dist2(r.x,r.z,x,z)>3||(r.x-G.camera.position.x)*fx+(r.z-G.camera.position.z)*fz>0)return; // só atrás da câmera
    this.pos.set(r.x,G.world.heightAt(r.x,r.z),r.z);this.vel.set(0,0,0);this.farT=this.stuckT=0;this.stopAtk();this.set('seguir');this.yaw=c.yaw;
  }
  dispose(){if(this.disposed)return;this.disposed=true;prompt(this.G,this,null);this.G.scene.remove(this.rig.root);this.rig.dispose();const i=this.G.allies.indexOf(this);if(i>=0)this.G.allies.splice(i,1);}
}
// dica de interação própria: só limpa o que ela mesma escreveu
let shown=null,owner=null;
function prompt(G,a,t){if(t===shown&&(t===null||owner===a))return;if(t===null&&owner!==a)return;shown=t;owner=t?a:null;G.ui.setPrompt(t);}

export function spawnAlly(G,o){
  if(!o?.student||!G.home)return null;
  if(hooked!==G){hooked=G;G.bus.on('mission:done',()=>{for(const a of G.allies)if(a.down)a.fade();});}
  const a=new Ally(G,o);G.allies.push(a);return a;
}
export function updateAllies(G,dt){
  const L=G.allies;if(!L.length)return;
  for(let i=L.length-1;i>=0;i--){const a=L[i];if(!a){continue;}a.update(dt);if(a.gone){a.rig.root.visible=false;continue;}
    if(!a.alive)continue;for(const e of G.enemies){if(!e.alive||e.airY>1)continue;const dx=a.pos.x-e.pos.x,dz=a.pos.z-e.pos.z,r=a.radius+e.radius,q=dx*dx+dz*dz;if(q<r*r){const d=Math.sqrt(q)||.01,k=Math.min(r-d,dt*7);a.pos.x+=(d>.011?dx/d:1)*k;a.pos.z+=dz/d*k;}}}
}
