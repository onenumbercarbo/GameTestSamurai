// Base comum de inimigos e chefes: dano, postura, fogo, morte, movimento e execução de ataques com aviso.
import * as THREE from 'three';
import {createCharacter} from './characters.js';
import {angleDelta,dampAngle,clamp,damp} from './util.js';
import {playAlt,REACT} from './combat_moves.js';
import {MAT} from './home_data.js';
import {inArc,inLine,chest,stageMod} from './combat.js';
const P=new THREE.Vector3(),P2=new THREE.Vector3();
let lastHitSfx=-1;const LOOT_SFX={madeira:'loot_wood',pedra:'loot_stone',ferro:'loot_metal',seda:'loot_cloth',erva:'loot_herb'};
export class Foe{
  constructor(G,o,c){
    this.G=G;this.cfg=c;this.kind=c.kind||'enemy';this.type=o.type;this.name=c.name;this.elite=!!o.elite;
    const stage=Math.max(1,G.run?.stage||1,this.kind==='boss'?1:(o.level||1));this.level=stage;
    const s=Math.min(stage,6)-1,sc=(c.scale||1)*(this.elite?1.1:1);
    this.rig=createCharacter(G,c.rig||o.type,{variant:o.variant??G.combat.rng.int(0,5),scale:sc,elite:this.elite,weapon:o.weapon});
    G.scene.add(this.rig.root);
    this.pos=new THREE.Vector3(o.x,G.world.heightAt(o.x,o.z),o.z);this.vel=new THREE.Vector3();this.yaw=o.yaw||0;
    this.radius=c.radius*sc/(c.scale||1);this.height=c.height*(this.elite?1.1:1);
    this.maxHp=Math.round(c.hp*(this.kind==='boss'?1:1+.2*s)*(this.elite?1.7:1)*stageMod(G,'enemyHp')*(G.run?.bell?.enemyHp||1));this.hp=this.maxHp;
    this.power=(this.kind==='boss'?1:(stage===1?.85:1+.115*s))*(this.elite?1.15:1)*stageMod(G,'enemyDmg')*(G.run?.bell?.enemyDmg||1);
    this.maxPosture=c.posture*(this.elite?1.35:1);this.posture=0;this.postureT=0;
    this.alive=true;this.state='idle';this.t=0;this.alert=false;this.unaware=false;this.broken=false;
    this.attack=null;this.tele=null;this.token=false;this.haste=1;this.armor=1;
    this.kx=0;this.kz=0;this.airY=0;this.vy=0;this.wallChk=0;this.paired=false;this.burnT=0;this.burnD=0;this.burnTick=0;this.slowT=0;this.flinchN=0;this.flinchT=0;this.poiseT=0;
    this.deadT=0;this.gone=false;this.foe=null;this.locked=false;this.invuln=false;
    // yokai: ainda é névoa até Ren chegar perto
    this.cond=this.rig.yokai&&G.player?1:0;if(this.cond)this.rig.condense(1);this.trailT=0;
    this.sync(0);
  }
  sync(dt){const r=this.rig.root;r.position.set(this.pos.x,this.pos.y+this.airY,this.pos.z);r.rotation.y=this.yaw;if(dt>0){if(this.rig.yokai)this.haunt(dt);this.rig.update(dt);}}
  // condensa da névoa ao primeiro encontro e deixa rastro quando avança
  haunt(dt){
    const G=this.G,p=G.player;if(!p)return;const d=this.distTo(p);
    if(this.cond>0){if(d>32)return;if(this.cond===1){G.fx.condense?.(this.pos,this.rig.flame,this.height/1.75);this.sfx('yk_spawn',{pos:this.pos});}this.cond=Math.max(0,this.cond-dt/(this.kind==='boss'?1.4:.85));this.rig.condense(this.cond);return;}
    if(this.alive&&d<30&&(this.trailT-=dt)<=0){const v=Math.hypot(this.vel.x,this.vel.z),fast=v>2.6||this.state==='attack'&&this.locked,boss=this.kind==='boss';this.trailT=(G.quality==='baixa'?2:1)*(fast?.11:boss?.22:.9);
      if(fast||boss||this.elite)G.fx.wisp?.(this.pos,boss||this.elite?this.rig.flame:null,this.height/1.75);}
  }
  play(a,o){this.rig.play(a,o);}
  set(s){this.state=s;this.t=0;}
  sfx(n,o){this.G.audio.sfx(n,o||{pos:this.pos});}
  distTo(t){return Math.hypot(t.pos.x-this.pos.x,t.pos.z-this.pos.z);}
  yawTo(t){return Math.atan2(t.pos.x-this.pos.x,t.pos.z-this.pos.z);}
  face(t,k,dt){this.yaw=dampAngle(this.yaw,this.yawTo(t),k,dt);}

  // ---- movimento: velocidade desejada (dx,dz em m/s) ----
  move(dt,dx,dz){
    const G=this.G,w=G.world;this.vel.x=damp(this.vel.x,dx,9,dt);this.vel.z=damp(this.vel.z,dz,9,dt);
    const f=Math.exp(-7*dt);let nx=this.pos.x+(this.vel.x+this.kx)*dt,nz=this.pos.z+(this.vel.z+this.kz)*dt;this.kx*=f;this.kz*=f;
    const r=w.resolveCircle(nx,nz,Math.min(this.radius,.9));this.blockedBy=Math.hypot(r.x-nx,r.z-nz);const hitW=this.wallChk>0&&((this.wallChk-=dt),this.blockedBy>.02)&&Math.hypot(this.kx,this.kz)>2.6;this.pos.x=r.x;this.pos.z=r.z;this.pos.y=w.heightAt(r.x,r.z);
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw);
    this.rig.locomotion(this.vel.x*c-this.vel.z*s,this.vel.x*s+this.vel.z*c);
    if(hitW)this.wallHit();
  }
  // caminha para um ponto desviando de obstáculos
  go(dt,x,z,speed){const v=this.G.world.steer(this.pos.x,this.pos.z,x,z,Math.min(this.radius,.9));this.move(dt,v.x*speed,v.z*speed);}

  // ---- ataques: a={id,anim,dur,hit,range,half,shape,width,off,dmg,posture,lunge,unblock,tele,lock,rec,next,heavy,onStart,onHit,noHit} ----
  startAttack(a){
    this.attack=a;this.set('attack');this.locked=false;this.hitDone=false;this.lungeV=0;this.glint=false;this.linked=false;
    playAlt(this.rig,a.na||a.anim,a.anim,{dur:a.dur/this.haste,hit:a.hit,fade:.12});this.rig.trail(true);
    if(a.unblock)this.warn();
    if(a.onStart)a.onStart(this,a);
  }
  warn(){this.rig.setGlow(0x9a1508);this.warned=true;this.sfx('telegraph');}
  cancelAttack(){if(this.tele){this.tele.cancel?.();this.tele=null;}this.attack=null;this.rig.trail(false);this.airY=0;if(this.warned){this.warned=false;this.rig.setGlow(this.glow??null);}}
  tickAttack(dt){
    const a=this.attack,G=this.G;if(!a){this.set('idle');return;}
    const T=a.dur/this.haste,H=T*a.hit,L=H*(a.lock??.68),f=this.foe;
    if(!this.locked){
      if(f)this.face(f,a.turn||8,dt);
      if(this.t>=L){this.locked=true;const left=H-this.t;
        if(a.lunge&&f){const d=this.distTo(f)-this.radius-(f.radius||.4)-.75;this.lungeV=clamp(d,0,a.lunge)/Math.max(.12,left);}
        if(a.tele){const sh=a.shape||'arc',off=a.off||0;
          this.tele=G.fx.telegraph({shape:sh==='arc'?'cone':sh,x:this.pos.x+Math.sin(this.yaw)*off,z:this.pos.z+Math.cos(this.yaw)*off,yaw:this.yaw,r:a.range+(sh==='circle'?0:(a.lunge||0)*.6),angle:(a.half||.6)*2,width:a.width||1.2,dur:left,color:a.unblock?0xff2a18:0xffa040})||null;}
        if(a.onLock)a.onLock(this,a);}
    }
    if(!this.glint&&this.t>=H-.32/this.haste){this.glint=true;this.rig.tip(P);G.fx.sparks(P,a.unblock?6:3);if(!a.unblock)this.sfx('telegraph',{pos:this.pos,vol:.4,pitch:1.3});}
    const v=this.locked&&!this.hitDone?this.lungeV:0;
    if(a.drive)a.drive(this,a,dt,T,H);else this.move(dt,Math.sin(this.yaw)*v,Math.cos(this.yaw)*v);
    if(!this.hitDone&&this.t>=H){this.hitDone=true;this.tele=null;this.strike(a);if(!this.alive||this.state!=='attack')return;}
    if(this.hitDone&&a.next&&!this.linked&&this.t>=T*(a.link||.8)){const n=f&&this.distTo(f)>a.range+(a.lunge||0)+2.2?null:typeof a.next==='function'?a.next(this):a.next;this.linked=true;if(n){this.startAttack(n);return;}}
    if(this.t>=T){const rec=(a.rec??.5)/this.haste;this.cancelAttack();this.set('recover');this.recT=rec;}
  }
  strike(a){
    const G=this.G,s=Math.sin(this.yaw),c=Math.cos(this.yaw),ox=this.pos.x+s*(a.off||0),oz=this.pos.z+c*(a.off||0);
    this.sfx(a.heavy?'swing_heavy':'swing');
    if(a.shape!=='circle'&&!a.noHit){P.set(this.pos.x+s*.8,this.pos.y+this.height*.55,this.pos.z+c*.8);G.fx.slash(P,this.yaw,{color:a.unblock?0xff6a4a:0xffe2c0,strong:a.shape!=='line'&&!!a.heavy,scale:a.range/2.4,tilt:a.tilt||0});}
    if(a.heavy)G.world.breakAt?.(a.shape==='circle'?ox:ox+s*a.range*.6,a.shape==='circle'?oz:oz+c*a.range*.6,a.shape==='circle'?a.range:1.4);
    if(a.onHit&&a.onHit(this,a,ox,oz)===false)return;
    if(a.noHit)return;
    const pl=G.player,tg=this.objective;
    if(pl&&pl.alive&&this.covers(a,pl,ox,oz))this.hitFoe(a,pl);
    for(const y of G.allies)if(y.alive&&y!==tg&&this.covers(a,y,ox,oz))this.hitFoe(a,y);
    if(tg&&tg!==pl&&tg.takeHit&&tg.alive!==false&&this.covers(a,tg,ox,oz))tg.takeHit(this.payload(a,tg));
  }
  covers(a,t,ox,oz){return a.shape==='line'?inLine(t,ox,oz,this.yaw,a.range,a.width||1.1):inArc(t,ox,oz,this.yaw,a.range,a.shape==='circle'?Math.PI:(a.half||.7));}
  payload(a,t){const dx=t.pos.x-this.pos.x,dz=t.pos.z-this.pos.z,l=Math.hypot(dx,dz)||1;return{dmg:Math.max(1,Math.round(a.dmg*this.power)),posture:a.posture||10,from:this,dir:{x:dx/l,z:dz/l},kind:a.heavy?'heavy':'light',crit:false,unblockable:!!a.unblock,knock:!!a.knock,attack:a};}
  hitFoe(a,t){const r=t.takeHit(this.payload(a,t));this.lastResult=r;if(a.after)a.after(this,r);return r;}
  // chamado pelo jogador quando apara um golpe deste inimigo
  onParried(posture){
    if(!this.alive)return;this.addPosture(posture);if(this.broken||!this.alive)return;
    if(this.cfg.parryStun&&this.state==='attack'){this.cancelAttack();this.play('hurt',{dur:.7});this.set('recover');this.recT=this.cfg.parryStun;const s=Math.sin(this.yaw),c=Math.cos(this.yaw);this.kx=-s*3;this.kz=-c*3;}
  }
  addPosture(n){
    if(!this.alive||this.broken||this.invuln)return;this.posture=Math.min(this.maxPosture,this.posture+n);this.postureT=1.8;
    if(this.posture>=this.maxPosture)this.breakPosture();
  }
  breakPosture(){
    const G=this.G;this.cancelAttack();this.broken=true;this.set('stagger');this.stagT=this.cfg.stagger||2.8;this.rig.setGuard(false);
    this.airY=0;this.play(this.kind==='boss'?'kneel':'stagger',{dur:this.stagT,hit:.12});this.rig.setGlow(0x6a5220);chest(this,P);G.fx.sparks(P,16);G.fx.burst(P,0xffd070,12);
    this.sfx('posture_break');G.hitstop(.11);G.cam.shake(.4);G.bus.emit('posture:break',{enemy:this});this.releaseToken?.();
  }
  endStagger(keep){this.broken=false;this.posture=0;if(!keep)this.rig.stop();this.rig.setGlow(this.glow??null);this.set('idle');this.onRise?.();}
  beginExec(){this.cancelAttack();this.set('finished');this.rig.setGuard(false);this.airY=0;if(!this.broken)this.play('stagger',{dur:1.6});}

  // ---- receber dano ----
  takeHit(h){
    const G=this.G;if(!this.alive)return'none';
    if(this.invuln||this.state==='finished'&&h.kind!=='finisher'){return'none';}
    if(this.cond>0){this.cond=0;this.rig.condense(0);}
    const was=this.unaware;chest(this,P);P.x-=h.dir.x*this.radius*.7;P.z-=h.dir.z*this.radius*.7;
    if(!was&&!h.proc&&h.kind!=='finisher'&&!this.broken&&this.tryBlock?.(h)){
      this.addPosture((h.posture||0)*.9+2);G.fx.hit(P,{kind:'spark'});G.fx.sparks(P,6);this.sfx('block');if(!h.ally)G.hitstop(.03);G.ui.dmg(P,0,'block');this.onHurt?.(h,'blocked');return'blocked';}
    let d=h.dmg*(h.kind==='finisher'?1:this.armor);if(this.broken&&h.kind!=='finisher')d*=1.25;if(this.markT>0)d*=1.15;if(this.state==='air')d*=1.25;d=Math.max(1,Math.round(d));
    this.hp-=d;h.dmg=d;this.lastHurt=G.time;
    const k=h.kind,big=h.heavy||k==='heavy'||k==='finisher',fire=k==='blast'||k==='burn';
    G.ui.dmg(P,d,h.ally?'ally':h.crit?'crit':k==='finisher'?'crit':fire?'fire':'normal');
    if(!fire)G.fx.hit(P,{kind:big?'heavy':'blood'});if(h.crit)G.fx.sparks(P,8);
    this.rig.flash(h.crit?0x8a6a34:0x4a463e);
    if(G.time-lastHitSfx>.03||big){lastHitSfx=G.time;this.sfx(k==='arrow'?'arrow_hit':big||h.crit?'hit_heavy':'hit');}
    if(h.ally)this.allyHit={a:h.from,t:G.time};
    else if(!h.proc){G.hitstop(k!=='finisher'&&h.stop?h.crit?Math.max(.08,h.stop):h.stop:k==='finisher'?.16:big?.1:h.crit?.08:k==='arrow'?.03:.045);G.cam.shake(k==='finisher'?.6:big?.38:.14);}
    G.bus.emit('enemy:hit',{enemy:this,dmg:d,crit:!!h.crit,kind:k});
    if(h.push&&this.kind!=='boss'){this.kx+=h.dir.x*h.push*3;this.kz+=h.dir.z*h.push*3;}
    if(this.hp<=0){this.hp=0;this.die(h);return'hit';}
    this.onHurt?.(h,'hit');
    if(k!=='finisher'&&!this.broken){this.addPosture(h.posture||0);if(!this.broken&&!h.proc)this.flinch(h,big);}
    return'hit';
  }
  flinch(h,big){
    const c=this.cfg;if(this.state==='finished'||this.state==='knock'||this.state==='roar')return;
    if(this.poiseT>0&&!big&&!h.react?.match?.(/trip|launch|far/))return;
    if(c.poise&&!(big&&c.poise<2))return;                               // armadura: só golpe pesado interrompe; 2 = nunca
    const re=h.react,down=re==='trip'||re==='launch'||re==='far';
    if(this.state==='air'){if(re!=='launch'){if(this.jug++<3)this.loft(3.6);}return;}
    if(this.state==='attack'&&this.locked&&!big&&this.t<this.attack.dur*this.attack.hit)return; // golpe já comprometido
    if(this.flinchT<=0)this.flinchN=0;this.flinchT=1.6;if(++this.flinchN>c.flinch){this.poiseT=1.4;this.flinchN=0;this.wantEscape=true;return;}
    this.cancelAttack();this.releaseToken?.();const common=this.kind!=='boss'&&!c.captain&&!this.elite&&!c.poise;
    if(common&&re==='launch'){this.set('air');this.airY=.02;this.jug=0;this.loft(5.6);this.sfx('launch');return;}
    if(common&&(re==='trip'||re==='far')){this.wallChk=.6;if(re==='far'){this.set('air');this.airY=.02;this.jug=3;this.loft(3.4);this.sfx('launch');return;}this.set('knock');this.recT=1.35;playAlt(this.rig,'trip','knock',{dur:1.35,hit:.3,fade:.04});this.sfx('trip');return;}
    if(re==='wall'){this.wallHit(true);return;}
    if(big&&h.push>=2.5&&common){this.wallChk=.5;this.set('knock');this.recT=1.25;this.play('knock',{dur:1.25});return;}
    if(re==='push'||big)this.wallChk=.35;
    // lado do golpe visto por quem apanha: pelas costas, inverte
    const back=Math.abs(angleDelta(this.yaw,Math.atan2(-h.dir.x,-h.dir.z)))>1.7,a=re==='l'?back?'r':'l':re==='r'?back?'l':'r':REACT[re]?re:down?'low':(this.alt=!this.alt)?'gut':'head';
    this.set('hurt');this.recT=down?.75:big?.55:.4;playAlt(this.rig,REACT[a],'hurt',{dur:this.recT+.06,hit:.22,fade:.03});
  }
  // bateu em parede, árvore ou pedra enquanto era empurrado
  wallHit(strong){
    const G=this.G;this.wallChk=0;this.kx=this.kz=0;if(!this.alive||this.broken)return;chest(this,P,.5);G.fx.dust(P,8);G.fx.debris?.(P,8);G.fx.hit(P,{kind:'heavy'});this.sfx('wallhit');G.cam.shake(.3);G.world.breakAt?.(this.pos.x,this.pos.z,1.2);
    this.cancelAttack();this.airY=0;this.set('hurt');this.recT=.85;playAlt(this.rig,'wallhit','hurt',{dur:.85,hit:.2,fade:.03});if(!strong)this.takeHit({dmg:Math.max(6,Math.round(8*(G.player?.dmg||1))),posture:20,from:G.player,dir:{x:0,z:0},kind:'wall',proc:true});
  }
  // sobe com velocidade vy; a animação toca o chão no mesmo instante que o corpo
  loft(vy){this.vy=vy;const T=(vy+Math.sqrt(vy*vy+30*Math.max(0,this.airY)))/15;playAlt(this.rig,'launch','knock',{dur:T+1.05,hit:T/(T+1.05),fade:.05});}
  tickAir(dt){this.vy-=15*dt;this.airY+=this.vy*dt;this.move(dt,0,0);if(this.airY<=0){this.airY=0;this.vy=0;this.G.fx.dust(this.pos,6);this.sfx('land');this.set('knock');this.recT=1.0;}}
  ignite(dps,dur){if(!this.alive||this.invuln)return;if(this.burnT<=0)this.burnTick=.5;this.burnD=Math.max(this.burnD*(this.burnT>0?1:0),dps);this.burnT=Math.max(this.burnT,dur);}
  slow(t){this.slowT=Math.max(this.slowT,t);}
  // devolve o dt efetivo (lentidão)
  status(dt){
    if(this.burnT>0){this.burnT-=dt;this.burnTick-=dt;if(this.burnTick<=0){this.burnTick+=.5;const G=this.G,q=this.burnD*.5*(G.player?.dmg||1)+(this.burnAcc||0),d=Math.floor(q);this.burnAcc=q-d;chest(this,P2);G.fx.burst(P2,0xff7a2a,4);
      if(d>0&&!this.invuln&&this.state!=='finished'){this.hp-=d;G.ui.dmg(P2,d,'fire');G.bus.emit('enemy:hit',{enemy:this,dmg:d,crit:false,kind:'burn'});if(this.unaware)this.onHurt?.({from:G.player,kind:'burn'},'hit');if(this.hp<=0){this.hp=0;this.die({kind:'burn',dir:{x:0,z:0}});return 0;}}}}
    if(this.postureT>0)this.postureT-=dt;else if(this.posture>0&&!this.broken)this.posture=Math.max(0,this.posture-(this.cfg.postureRegen||9)*dt);
    if(this.flinchT>0)this.flinchT-=dt;if(this.poiseT>0)this.poiseT-=dt;
    if(this.markT>0){this.markT-=dt;if((this.markTick=(this.markTick||0)-dt)<=0){this.markTick=.45;chest(this,P2,1.2);this.G.fx.burst(P2,0xff5a4a,2);}}
    if(this.slowT>0){this.slowT-=dt;return dt*.6;}
    return dt;
  }
  die(h){
    const G=this.G,m=G.run.mods;if(!this.alive)return;const burning=this.burnT>0||h.kind==='burn';
    this.cancelAttack();this.alive=false;this.broken=false;this.token=false;this.hp=0;this.posture=0;this.set('dead');this.deadT=0;this.burnT=0;this.unaware=false;
    if(h.dir){this.kx+=h.dir.x*(h.kind==='heavy'||h.kind==='finisher'?4:2);this.kz+=h.dir.z*(h.kind==='heavy'||h.kind==='finisher'?4:2);}
    this.rig.setGuard(false);this.rig.setAim(false,0);this.rig.setGlow(null);this.rig.locomotion(0,0);if(!this.paired||this.kind==='boss'&&this.rig.yokai){if(this.kind==='boss')this.play(this.rig.yokai?'kneel':'death',{dur:this.rig.yokai?1:2.6});else if(!this.rig.yokai&&(h.kind!=='heavy'&&h.kind!=='finisher'&&(this.alt=!this.alt)||h.stealth)){ /* yokai sempre cai solto: a armadura fica no chão */playAlt(this.rig,'crumple','death',{dur:1.25});this.sfx('crumple');}else this.play('death',{dur:1.2});}
    chest(this,P);G.fx.hit(P,{kind:'heavy'});if(this.rig.yokai){if(this.cond>0){this.cond=0;this.rig.condense(0);}this.sfx('yk_fall');G.bus.emit('foe:freed',{foe:this});}else this.sfx('enemy_death');
    const st=G.meta.stats(),n=this.cfg.echo*(this.elite?2:1)*(st.echo||1)*m.echo*stageMod(G,'echo')*(G.run.bell?.echo||1)*(G.player?.eff?.echo||1),got=Math.max(1,Math.round(n));
    G.run.echoes+=got;this.echoGain=got;P.y+=.5;G.fx.pickup(P,0x9fe8ff);this.sfx('echo');
    this.drop();const co=G.run.companion;if(h.from?.kind==='ally'&&co)co.kills=(co.kills||0)+1;
    const p=G.player;const kh=m.killHeal+(p?.eff?.killHeal||0);if(p?.alive&&kh)p.heal(kh,true);
    if(burning&&m.pyre){chest(this,P);G.projectiles.blast({x:P.x,y:P.y,z:P.z,r:3.5,dmg:m.pyre,burn:Math.max(6,m.burn),delay:.18});}
    this.onDie?.(h);G.bus.emit('enemy:death',{enemy:this});
  }
  // materiais: comuns largam 1 com ~52% de chance; elites sempre e em dobro; capitão larga ferro e seda
  drop(){
    const G=this.G,L=this.cfg.drop;if(!L||!G.loot||G.atHome)return;const r=G.combat.rng,k=this.elite?2:1;
    const give=(id,n)=>{chest(this,P,.7);if(!G.loot(id,n,P.clone()))return;G.fx.pickup(P,MAT[id].color);this.sfx(LOOT_SFX[id]||'pickup',{pos:this.pos,vol:.7});};
    if(this.cfg.captain){for(const [id,a,b] of L)give(id,r.int(a,b)*k);return;}
    if(this.elite||r.next()<.52)give(L[r.next()<.55?0:1][0],k);
  }
  tickDead(dt){
    this.deadT+=dt;const boss=this.kind==='boss';
    if(Math.abs(this.kx)+Math.abs(this.kz)>.05){this.vel.set(0,0,0);this.move(dt,0,0);}
    if(this.airY>0){this.vy-=15*dt;this.airY=Math.max(0,this.airY+Math.min(this.vy,0)*dt);}
    // o corpo vira luz e sobe; a armadura cai vazia (o chefe tem cena própria em boss.js)
    if(this.rig.yokai&&!boss&&this.deadT>.45){if(!this.freed){this.freed=true;chest(this,P,.5);this.G.fx.soul(P,this.rig.flame,this.height/1.75);this.sfx('yk_free',{pos:this.pos});}this.rig.release((this.deadT-.45)/1.5);}
    const at=boss?this.dissolveAt||3.2:1.9;if(!this.dissolved&&this.deadT>at){this.dissolved=true;this.G.fx.dissolve(this);}
    if(this.deadT>at+3)this.gone=true;if(boss)this.haunt(0);
    this.sync(dt);
  }
  dispose(){if(this.disposed)return;this.disposed=true;this.cancelAttack();this.G.scene.remove(this.rig.root);this.rig.dispose();const i=this.G.enemies.indexOf(this);if(i>=0)this.G.enemies.splice(i,1);if(this.G.cam.target===this)this.G.cam.target=null;}
}
export {angleDelta};
