// Inimigos comuns: percepção, patrulha, alerta em grupo, fichas de ataque, flanqueio e cinco estilos de luta.
import {angleDelta,clamp,dist2,damp} from './util.js';
import {chest,combatState} from './combat.js';
import {playAlt} from './combat_moves.js';
import {Foe} from './combat_foe.js';
import * as THREE from 'three';
const V=new THREE.Vector3(),D=new THREE.Vector3();
const PI=Math.PI;

// ---------- Ataques (dur em s; hit = fração em que o golpe acerta; lock = fração do preparo em que ele para de mirar) ----------
const A={
  corte2:{id:'corte2',na:'atk_b',anim:'light2',dur:.8,hit:.55,range:2.1,half:.85,dmg:10,posture:9,lunge:1,rec:.75,tilt:-.4},
  corte:{id:'corte',na:'atk_a',anim:'light1',dur:1.0,hit:.6,range:2.1,half:.85,dmg:10,posture:9,lunge:1.4,rec:.7,tilt:.4,min:0,max:3.2,w:3},
  corte3:{id:'corte3',na:'atk_c',anim:'light3',dur:1.0,hit:.6,range:2.2,half:.8,dmg:12,posture:13,lunge:1.6,rec:1.05,tilt:1.2,react:'head'},
  avanco:{id:'avanco',na:'atk_c',anim:'light3',dur:1.25,hit:.62,range:2.3,half:.7,dmg:14,posture:14,lunge:3.4,rec:1.0,tilt:1.2,min:2.6,max:5.8,w:2},
  estocada:{id:'estocada',na:'atk_a',anim:'thrust',dur:1.15,hit:.58,range:3.5,shape:'line',width:.8,dmg:12,posture:11,lunge:1.4,rec:.8,min:1.8,max:4.8,w:3},
  estocada2:{id:'estocada2',na:'yari1b',anim:'thrust',dur:.9,hit:.55,range:3.5,shape:'line',width:.8,dmg:11,posture:10,lunge:1.2,rec:1.0},
  giro:{id:'giro',anim:'sweep',dur:1.15,hit:.58,range:3.0,half:1.9,dmg:11,posture:12,rec:.9,min:0,max:2.6,w:2},
  flecha:{id:'flecha',anim:'bow_draw',dur:1.45,hit:.86,range:16,shape:'line',width:.35,tele:true,dmg:10,posture:8,noHit:true,rec:.7,lock:.72,turn:10,min:4.5,max:22,w:3},
  chute:{id:'chute',na:'atk_b',anim:'light2',dur:.95,hit:.58,range:1.7,half:.6,dmg:5,posture:12,knock:true,rec:1.0,min:0,max:2.2,w:1.4,cd:7,react:'gut'},
  faca:{id:'faca',na:'atk_a',anim:'light1',dur:.85,hit:.58,range:1.9,half:.8,dmg:7,posture:6,rec:.9,min:0,max:2.4,w:2},
  esmaga:{id:'esmaga',na:'atk_b',anim:'slam',dur:1.7,hit:.62,shape:'circle',off:2.0,range:2.0,dmg:26,posture:26,lunge:1.4,heavy:true,tele:true,lock:.55,knock:true,rec:1.35,min:0,max:4,w:3},
  varre:{id:'varre',na:'atk_a',anim:'sweep',dur:1.45,hit:.62,range:3.1,half:1.35,dmg:18,posture:20,lunge:.8,heavy:true,tele:true,lock:.5,rec:1.0,min:0,max:3.4,w:2},
  trombada:{id:'trombada',na:'atk_c',anim:'thrust',dur:1.7,hit:.68,shape:'line',width:1.8,range:2.0,dmg:22,posture:22,lunge:7,heavy:true,tele:true,unblock:true,knock:true,lock:.52,rec:1.5,min:4,max:9,w:2},
  cap1:{id:'cap1',na:'atk_a',anim:'light1',dur:.95,hit:.58,range:2.5,half:.9,dmg:13,posture:12,lunge:1.8,rec:.6,tilt:.5,min:0,max:4.2,w:4},
  cap2:{id:'cap2',na:'atk_b',anim:'light2',dur:.75,hit:.55,range:2.5,half:.9,dmg:13,posture:12,lunge:1.4,rec:.7,tilt:-.5},
  cap3:{id:'cap3',na:'light3',anim:'heavy',dur:1.45,hit:.64,range:2.8,half:.8,dmg:22,posture:24,lunge:2.2,heavy:true,rec:1.2,tilt:1.4},
  capPerf:{id:'capPerf',anim:'thrust',dur:1.45,hit:.64,shape:'line',width:1.0,range:3.2,dmg:24,posture:20,lunge:4.2,unblock:true,tele:true,lock:.52,rec:1.25,min:2.5,max:7,w:2.4,cd:5},
  capGiro:{id:'capGiro',na:'atk_c',anim:'sweep',dur:1.1,hit:.58,range:3,half:PI,shape:'circle',dmg:16,posture:16,rec:.95,min:0,max:2.6,w:1.8},
  contra:{id:'contra',anim:'light3',dur:.85,hit:.6,range:2.6,half:.8,dmg:15,posture:14,lunge:1.4,rec:.9,tilt:1}
};
// sequências de 1 a 3 golpes, para o jogador ler o ritmo e não a contagem
A.corte.next=e=>e.rnd()<.6?A.corte2:null;A.corte2.next=e=>e.level>1&&e.rnd()<.4?A.corte3:null;A.varre.next=e=>e.level>1&&e.rnd()<.35?A.esmaga:null;
A.estocada.next=e=>e.level>1&&e.rnd()<.45?A.estocada2:null;A.estocada2.next=e=>e.level>2&&e.rnd()<.35?A.giro:null;
A.cap1.next=()=>A.cap2;A.cap2.next=e=>e.rnd()<.65?A.cap3:null;
A.flecha.onStart=e=>{e.rig.setAim(true,0);e.sfx('bow_draw');};
A.flecha.onHit=(e,a)=>{ // dispara com pequena antecipação do movimento do alvo
  const G=e.G,f=e.foe;e.rig.setAim(false,0);e.play('shoot',{dur:.4,hit:.1});e.sfx('bow_shoot');if(!f)return;
  chest(e,V,.78);const s=25,d=Math.hypot(f.pos.x-e.pos.x,f.pos.z-e.pos.z),t=d/s;
  const fw=Math.atan2(f.pos.x+(f.vel?.x||0)*t*.35-e.pos.x,f.pos.z+(f.vel?.z||0)*t*.35-e.pos.z),yaw=e.yaw+clamp(angleDelta(e.yaw,fw),-.12,.12);
  D.set(Math.sin(yaw)*d,(f.pos.y+(f.height||1.8)*.6)-V.y+.5*G.projectiles.grav*t*t,Math.cos(yaw)*d).normalize();
  G.projectiles.arrow({from:V,dir:D,speed:s,dmg:Math.round(a.dmg*e.power),owner:e,target:e.objective||null});return false;};

export const ENEMY_TYPES={
  bandido:{drop:[['madeira'],['seda']],name:'Ronin Errante',hp:58,posture:42,radius:.42,height:1.75,speed:4.3,walk:1.4,ring:3.9,flinch:6,parryStun:1.0,cd:[1.4,2.6],echo:3,atk:[A.corte,A.avanco]},
  lanceiro:{drop:[['ferro'],['madeira']],name:'Lanceiro Pálido',long:'Lanceiro Afogado em Névoa',hp:68,posture:52,radius:.42,height:1.8,speed:3.7,walk:1.3,ring:4.9,flinch:5,parryStun:1.0,cd:[1.6,2.8],echo:4,block:.4,atk:[A.estocada,A.giro]},
  arqueiro:{drop:[['madeira'],['seda']],name:'Arqueiro sem Olhos',hp:38,posture:30,radius:.4,height:1.75,speed:4.0,walk:1.3,ring:12,flinch:6,parryStun:1.1,cd:[1.6,2.7],echo:4,ranged:true,atk:[A.flecha,A.faca,A.chute]},
  bruto:{drop:[['pedra'],['ferro']],name:'Oni de Carga',hp:175,posture:90,radius:.62,height:2.15,speed:3.1,walk:1.1,ring:4.4,flinch:1,poise:1,parryStun:.7,cd:[1.8,3],echo:9,stagger:3.2,atk:[A.esmaga,A.varre,A.trombada]},
  capitao:{drop:[['ferro',2,3],['seda',2,2]],name:'Capitão Esquecido',hp:340,posture:125,radius:.48,height:1.95,speed:4.4,walk:1.3,ring:4.3,flinch:3,parryStun:.55,cd:[1.0,2.0],echo:22,block:.5,stagger:3.4,captain:true,atk:[A.cap1,A.capPerf,A.capGiro]}
};
const AFFIX=[
  {id:'furioso',m:'Furioso',f:'Furiosa',glow:0x5c3408,apply:e=>{e.baseHaste=1.16;e.cdMul=.65;}},
  {id:'blindado',m:'Blindado',f:'Blindada',glow:0x1c3c5c,apply:e=>{e.armor=.7;e.maxPosture*=1.25;}},
  {id:'ardente',m:'Ardente',f:'Ardente',glow:0x5c1a06,apply:e=>{e.ardent=true;}}
];

export const ENEMY_CLASSES={}; // tipos com comportamento próprio (enemies_alagada.js)
export class Enemy extends Foe{
  constructor(G,o){
    super(G,o,ENEMY_TYPES[o.type]);const c=this.cfg,r=G.combat.rng;this.rnd=()=>r.next();
    this.baseHaste=1;this.cdMul=1;this.glow=null;
    if(c.captain)r.next(); // mantém a sequência de sorteio das partidas
    if(this.elite){const a=r.pick(AFFIX);this.affix=a.id;this.name+=' '+a.m;this.glow=a.glow;a.apply(this);
      if(G.run?.bell?.elite2){let b=a;while(b===a)b=r.pick(AFFIX);this.affix2=b.id;this.name+=' e '+b.m;b.apply(this);}this.rig.setGlow(a.glow);}
    this.ringK=r.range(-.5,1.1);this.ringT=r.range(1,3);this.tauntT=r.range(3,9);
    if(this.level>=3)this.baseHaste*=1.05;
    const bn=G.run?.bell?.n||0;if(bn){this.baseHaste*=1+.012*bn;this.cdMul*=1-.045*bn;this.maxPosture*=1+.05*bn;} // Badaladas: também mais rápidos e mais firmes
    this.home={x:o.x,z:o.z,yaw:this.yaw};this.patrol=normPatrol(o.patrol);this.pi=0;this.waitT=r.range(.5,3);this.wander=typeof o.patrol==='number'?o.patrol:o.patrol?.r||0;this.goal={x:o.x,z:o.z};
    this.objective=o.target||null;this.aggro=!!o.aggro;this.sus=0;this.unaware=true;this.see=false;this.senseT=r.next()*.2;this.lostT=0;this.alarmT=0;this.last={x:o.x,z:o.z};
    this.cdT=r.range(.6,2);this.dir=r.next()<.5?-1:1;this.dirT=r.range(1,3);this.want=null;this.wantT=0;this.cds={};this.guardT=0;this.escT=0;this.lookYaw=this.yaw;this.lod=0;this.tick=0;this.rally=false;
    if(this.aggro)this.wake(false,true);
  }
  // ---- consciência ----
  wake(group=true,silent=false){
    if(this.alert||!this.alive)return;const G=this.G;this.alert=true;this.unaware=false;this.sus=1;this.lostT=0;this.alarmT=0;this.pickFoe();
    this.rig.setGuard(this.type!=='arqueiro');this.rig.vida?.(null);this.rig.gesto?.(null);this.rig.setLook?.(null);this.quirk=null;
    if(!silent&&this.state==='idle')this.rig.moc?.react([-1,0,0],1);
    if(!silent){this.sfx('alert');this.sfx('yk_lament',{pos:this.pos});chest(this,V,1.15);G.fx.burst(V,0x8fe4ff,5);}
    if(this.state==='idle'||this.state==='search'||this.state==='return')this.set('idle');
    this.cdT=Math.max(this.cdT,silent?.4:.7);
    if(group)for(const e of G.enemies)if(e!==this&&e.alive&&!e.alert&&e.alarmT!==undefined&&dist2(e.pos.x,e.pos.z,this.pos.x,this.pos.z)<15)e.alarmT=.35+this.rnd()*.7;
  }
  calm(){this.alert=false;this.unaware=true;this.sus=0;this.releaseToken();this.rig.setGuard(false);this.foe=null;this.set('return');}
  pickFoe(){
    const G=this.G,p=G.player,t=this.objective&&this.objective.alive!==false?this.objective:null;
    if(!t){this.foe=p&&p.alive?this.orAlly(p):null;return;}
    const dp=p&&p.alive?this.distTo(p):99,ang=this.foe===p?9:6.5;
    this.foe=dp<ang||(this.lastHurt&&G.time-this.lastHurt<5&&dp<16)?p:t;
  }
  // aliados viram alvo quando estão bem mais perto que Ren, ou quando acabaram de ferir este inimigo
  orAlly(p){
    const L=this.G.allies;if(!L.length||!this.alert)return p;const dp=this.distTo(p);
    for(const y of L){if(!y.alive)continue;const d=this.distTo(y),h=this.allyHit&&this.allyHit.a===y&&this.G.time-this.allyHit.t<3;if(d<16&&dp>d+(h?1:3.5)+(this.foe===y?-1:0))return y;}
    return p;
  }
  sense(dt){
    const G=this.G,p=G.player,w=G.world;this.senseT-=dt;if(this.senseT>0)return;const el=.18;this.senseT=el;
    this.pickFoe();this.see=false;
    if(!p||!p.alive){return;}
    const d=this.distTo(p),o=G.run.path||{},det=G.run.mods.detect/(p.eff?.stealth||1);
    let R=17*(o.time==='noite'?.7:1)*(o.weather==='nevoa'?.75:o.weather==='chuva'?.85:1);
    const hid=p.hidden;if(hid)R=this.alert?6:3.2;if(this.alert&&!hid)R=30;
    const cone=this.alert||d<1.6?PI:1.05,front=Math.abs(angleDelta(this.yaw,this.yawTo(p)))<cone;
    if(d<R&&front&&!w.segmentBlocked(this.pos.x,this.pos.z,p.pos.x,p.pos.z,this.pos.y+1.5))this.see=true;
    if(this.alert){
      if(this.see||d<3.5){this.lostT=0;this.last.x=p.pos.x;this.last.z=p.pos.z;}else this.lostT+=el;
      return;}
    const noise=p.noise||0;
    if(this.see){const k=1.5-1.15*clamp(d/R);this.sus+=el*k*1.5*det;this.last.x=p.pos.x;this.last.z=p.pos.z;}
    else if(d<noise){this.sus+=el*1.1*det;this.last.x=p.pos.x;this.last.z=p.pos.z;}
    else this.sus=Math.max(0,this.sus-el*.25);
    if(this.sus>=1)this.wake();
  }
  // ---- reações ----
  tryBlock(h){
    const c=this.cfg;if(!c.block||!this.alert||h.unblockable||h.kind==='fire'||h.kind==='burn')return false;
    if(!['idle','guard','recover'].includes(this.state)||this.state==='recover')return false;
    const back=Math.abs(angleDelta(this.yaw,Math.atan2(-h.dir.x,-h.dir.z)));if(back>1.1)return false;
    if(h.kind==='heavy'&&!c.captain)return false;
    if(this.guardT<=0&&this.rnd()>c.block)return false;
    this.guardT=.9;this.play('parry',{dur:.3});this.blocks=(this.blocks||0)+1;
    if(c.captain&&this.blocks>=2&&h.kind!=='arrow'){this.blocks=0;this.wantCounter=true;}
    return true;
  }
  onHurt(h,res){
    if(!this.alert)this.wake();this.lostT=0;const p=this.G.player;if(p){this.last.x=p.pos.x;this.last.z=p.pos.z;}
    if(this.cfg.captain&&!this.rally&&this.hp<this.maxHp*.5&&res==='hit'&&this.alive)this.wantRoar=true;
  }
  releaseToken(){this.token=false;this.want=null;}
  onRise(){this.wantEscape=true;this.cdT=1;}
  onDie(){ // companheiros por perto percebem a queda, se puderem ver
    for(const e of this.G.enemies)if(e!==this&&e.alive&&!e.alert&&e.alarmT!==undefined&&this.distTo(e)<7&&Math.abs(angleDelta(e.yaw,e.yawTo(this)))<1.2)e.alarmT=.6+this.rnd()*.6;
  }
  hitFoe(a,t){const r=super.hitFoe(a,t);if(this.ardent&&r==='hit'&&t.burn)t.burn(3,3);return r;}
  choose(d){
    let sum=0;const l=this.cfg.atk;for(const a of l)if(d>=a.min&&d<=a.max+1.2&&!(this.cds[a.id]>this.G.time))sum+=a.w;
    if(!sum)return l[0];let r=this.rnd()*sum;for(const a of l)if(d>=a.min&&d<=a.max+1.2&&!(this.cds[a.id]>this.G.time)&&(r-=a.w)<=0)return a;return l[0];
  }
  begin(a){if(a.cd)this.cds[a.id]=this.G.time+a.cd;this.startAttack(a);}
  // ---- laço ----
  update(dt){
    if(this.gone)return;
    if(!this.alive){this.tickDead(dt);return;}
    const G=this.G,p=G.player,dp=p?this.distTo(p):0;
    this.rig.root.visible=dp<85;
    if(!this.alert&&dp>50){this.lod+=dt;if((++this.tick&3)!==0)return;dt=Math.min(this.lod,.12);this.lod=0;}
    dt=this.status(dt);if(!this.alive)return;
    this.haste=this.baseHaste;this.t+=dt;this.sense(dt);
    if(this.alarmT>0&&!this.alert){this.alarmT-=dt;if(this.alarmT<=0){if(p){this.last.x=p.pos.x;this.last.z=p.pos.z;}this.wake(false);}}
    if(this.cdT>0)this.cdT-=dt;if(this.guardT>0)this.guardT-=dt;
    switch(this.state){
      case'attack':this.tickAttack(dt);if(this.state==='recover'&&this.type==='arqueiro')this.rig.setAim(false,0);break;
      case'recover':this.move(dt,0,0);if(this.t>=this.recT){this.set('idle');this.afterAttack();}break;
      case'hurt':case'knock':this.move(dt,0,0);if(this.t>=this.recT){this.set('idle');this.cdT=Math.min(this.cdT,.5+this.rnd()*.6);}break;
      case'air':this.tickAir(dt);break;
      case'taunt':this.move(dt,0,0);if(this.foe)this.face(this.foe,5,dt);if(this.t>=this.recT)this.set('idle');break;
      case'feint':{const f=this.foe;if(!f){this.set('idle');break;}const k=this.t<.32?4.2:-3.4,y=this.yawTo(f);this.face(f,9,dt);this.move(dt,Math.sin(y)*(this.distTo(f)<2.3&&k>0?0:k),Math.cos(y)*(this.distTo(f)<2.3&&k>0?0:k));if(this.t>.78)this.set('idle');break;}
      case'stagger':this.move(dt,0,0);if(this.t>=this.stagT)this.endStagger();break;
      case'finished':this.move(dt,0,0);if(this.t>1.8){if(this.broken)this.endStagger();else this.set('idle');}break;
      case'roar':this.move(dt,0,0);if(this.t>=1.3)this.set('idle');break;
      case'escape':this.move(dt,this.ex*6.5,this.ez*6.5);if(this.foe)this.face(this.foe,12,dt);if(this.t>.32)this.set('idle');break;
      case'search':this.search(dt);break;
      default:if(this.alert)this.combat(dt);else this.calmAI(dt);
    }
    if(this.alive)this.sync(dt);
  }
  afterAttack(){const c=this.cfg.cd,st=this.level;this.releaseToken();this.cdT=(c[0]+(c[1]-c[0])*this.rnd())*this.cdMul*(st===1?1.25:st===2?1.05:.9);this.retreatT=this.rnd()<.6?.9:0;this.dir=this.rnd()<.5?-1:1;this.dirT=1+this.rnd();}
  calmAI(dt){
    const w=this.G.world;
    if(this.sus>.35){ // desconfiado: vira para o ruído
      this.rig.vida?.(null);this.rig.gesto?.(null);const y=Math.atan2(this.last.x-this.pos.x,this.last.z-this.pos.z);this.yaw+=angleDelta(this.yaw,y)*(1-Math.exp(-3*dt));this.move(dt,0,0);this.waitT=1.5;return;}
    const s=this.cfg.walk;
    if(this.state==='return'){if(dist2(this.pos.x,this.pos.z,this.home.x,this.home.z)<1.2||this.t>30){this.set('idle');this.waitT=1;}else{this.heading(dt);this.go(dt,this.home.x,this.home.z,s*1.4);return;}}
    if(this.waitT>0){this.waitT-=dt;this.calmV=0;this.move(dt,0,0);this.idleLife(dt);
      this.yaw+=angleDelta(this.yaw,this.lookYaw)*(1-Math.exp(-1.6*dt));
      if(this.waitT<=0){this.waitT=0;this.quirk=null;this.rig.vida?.(null);this.rig.setLook?.(null);
        if(this.patrol){const q=this.patrol[this.pi=(this.pi+1)%this.patrol.length];this.goal.x=q.x;this.goal.z=q.z;this.walkT=0;}
        else{const R=this.wander||2.2,a=this.rnd()*PI*2,d=Math.sqrt(this.rnd())*R;this.goal.x=this.home.x+Math.sin(a)*d;this.goal.z=this.home.z+Math.cos(a)*d;this.walkT=0;}}
      return;}
    this.walkT=(this.walkT||0)+dt;
    if(dist2(this.pos.x,this.pos.z,this.goal.x,this.goal.z)<.7||this.walkT>18){this.waitT=2.2+this.rnd()*3.6;this.lookYaw=this.patrol?this.yaw+(this.rnd()-.5)*1.6:this.home.yaw+(this.rnd()-.5)*1.8;this.startQuirk();this.move(dt,0,0);return;}
    // passo de quem não tem pressa: arranca e freia aos poucos
    this.calmV=Math.min((this.calmV||0)+1.1*dt,s,Math.sqrt(2.2*Math.max(0,dist2(this.pos.x,this.pos.z,this.goal.x,this.goal.z)-.7))+.25);
    this.heading(dt);this.go(dt,this.goal.x,this.goal.z,this.calmV);
  }
  // paradas com vida: escuta, olha em volta, coça a testa, troca o peso, puxa conversa
  startQuirk(){
    const q=this.rnd(),r=this.rig;this.qT=0;r.setLook?.(null);
    const m=this.G.enemies.find(e=>e!==this&&e.alive&&!e.alert&&e.waitT>0&&e.quirk!=='papo'&&dist2(e.pos.x,e.pos.z,this.pos.x,this.pos.z)<4);
    if(m&&q<.5){this.waitT=m.waitT=5+this.rnd()*3;this.quirk=m.quirk='papo';this.lookYaw=this.yawTo(m);m.lookYaw=m.yawTo(this);this.mate=m;m.mate=this;m.qT=0;r.vida?.('pesar',{t0:this.rnd()*5});m.rig.vida?.('ouvir',{t0:this.rnd()*8});this.turnT=m.turnT=1.8;return;}
    this.quirk=q<.45?'olha':q<.65?'escuta':q<.82?'coca':'peso';
    if(this.quirk==='peso')r.vida?.('pesar',{t0:this.rnd()*5,rate:.85+this.rnd()*.3});
  }
  idleLife(dt){
    const r=this.rig,k=this.quirk;if(!k)return;this.qT+=dt;const V3=this.lookP||(this.lookP=this.pos.clone());
    const olha=(a,h)=>{V3.set(this.pos.x+Math.sin(this.yaw+a)*4,this.pos.y+h,this.pos.z+Math.cos(this.yaw+a)*4);r.setLook?.(V3);};
    if(k==='olha')olha(Math.sin(this.qT*1.4)*1.3,1.4);
    else if(k==='escuta'){if(this.qT>.6)olha(1.1,2.2);}
    else if(k==='coca'){if(this.qT>.7&&!this.cocou){this.cocou=true;r.gesto?.('testa',2.3);}if(this.qT>3)this.cocou=false;}
    else if(k==='papo'){const m=this.mate;if(!m||!m.alive||m.alert||m.quirk!=='papo'){this.quirk=null;r.vida?.(null);return;}
      V3.copy(m.pos);V3.y+=1.45;r.setLook?.(V3);if((this.turnT-=dt)<=0){this.turnT=2+this.rnd()*2;this.falando=!this.falando;r.vida?.(this.falando?'falar':'ouvir',{t0:this.rnd()*9});}}
  }
  heading(dt){if(Math.hypot(this.vel.x,this.vel.z)>.2)this.yaw+=angleDelta(this.yaw,Math.atan2(this.vel.x,this.vel.z))*(1-Math.exp(-6*dt));}
  search(dt){
    if(this.see||this.G.player&&this.lostT===0){this.set('idle');return;}
    if(dist2(this.pos.x,this.pos.z,this.last.x,this.last.z)>1.6&&this.t<6){this.heading(dt);this.go(dt,this.last.x,this.last.z,this.cfg.speed*.7);this.lookBase=this.yaw;}
    else{this.move(dt,0,0);this.lookT=(this.lookT||0)+dt;this.yaw=(this.lookBase??this.yaw)+Math.sin(this.lookT*1.7)*1.1;if(this.lookT>4){this.lookT=0;this.calm();}}
  }
  uncircle(){if(this.circ){this.circ=false;if(this.rig.current==='circle')this.rig.stop();}}
  combat(dt){
    const G=this.G,f=this.foe,c=this.cfg;if(this.token||!f)this.uncircle();
    if(!f){this.calm();return;}
    if(!this.aggro&&f===G.player&&this.lostT>4){this.releaseToken();this.lookT=0;this.set('search');return;}
    const d=this.distTo(f)-((f.radius||.4)-.4);
    if(this.wantRoar){this.wantRoar=false;this.rally=true;this.releaseToken();this.set('roar');this.play('roar',{dur:1.3});this.sfx('roar');this.baseHaste*=1.12;this.rig.setGlow(this.glow=0x4a1c08);
      for(const e of G.enemies)if(e.alive&&e!==this&&e.wake&&this.distTo(e)<30&&!e.alert)e.wake(false);return;}
    if(this.wantCounter){this.wantCounter=false;if(d<3.6){this.token=true;this.begin(A.contra);return;}}
    if(this.wantEscape){this.wantEscape=false;const s=this.rnd()<.5?-1:1,y=this.yawTo(f)+PI+s*.6;this.ex=Math.sin(y);this.ez=Math.cos(y);this.releaseToken();this.set('escape');this.play('dodge',{dur:.35});this.sfx('dodge',{pos:this.pos,vol:.5});this.cdT=Math.min(this.cdT,.7);return;}
    if(c.ranged)return this.archer(dt,f,d);
    if(this.token){
      if(!this.want){this.want=this.choose(d);this.wantT=0;}
      if(d<2.1&&this.want.id==='estocada'&&this.rnd()<dt*4)this.want=this.choose(d-.4);else if(d<this.want.min-.4)this.want=this.choose(d);
      this.wantT+=dt;const a=this.want,reach=(a.off||0)+a.range*.78+(a.lunge||0)*.8;
      this.face(f,9,dt);
      if(d<=Math.min(a.max,reach)&&Math.abs(angleDelta(this.yaw,this.yawTo(f)))<.5){this.begin(a);return;}
      if(this.wantT>3.5){this.releaseToken();this.cdT=.6;return;}
      this.go(dt,f.pos.x,f.pos.z,c.speed);return;}
    // sem ficha: cercar, procurando ângulos livres
    this.dirT-=dt;if(this.dirT<=0){this.dirT=1.4+this.rnd()*2.4;this.dir=this.rnd()<.3?0:this.rnd()<.5?-1:1;}
    // cada um tem sua distância, que respira; provoca e finge para nunca virar fila parada
    if((this.ringT-=dt)<=0){this.ringT=1.6+this.rnd()*2.6;this.ringK=this.rnd()*1.9-.6;}
    if((this.tauntT-=dt)<=0){this.tauntT=5+this.rnd()*8;const nearRing=d<c.ring+2.4;if(nearRing&&d>3){if(this.rnd()<.55){this.set('feint');return;}this.set('taunt');this.recT=1.15;playAlt(this.rig,'taunt','roar',{dur:1.15});this.sfx('alert',{pos:this.pos,vol:.35,pitch:.8});return;}}
    let R=c.ring+this.ringK;if(this.retreatT>0){this.retreatT-=dt;R+=1.5;}
    const far=d>R+5;
    if(far){this.uncircle();this.heading(dt);this.go(dt,f.pos.x,f.pos.z,c.speed);return;}
    const my=Math.atan2(this.pos.x-f.pos.x,this.pos.z-f.pos.z);let tang=this.dir*.9,bd=9;
    for(const e of G.enemies){if(e===this||!e.alive||!e.alert||e.foe!==f)continue;const q=angleDelta(Math.atan2(e.pos.x-f.pos.x,e.pos.z-f.pos.z),my);if(Math.abs(q)<Math.abs(bd))bd=q;}
    if(Math.abs(bd)<.75)tang=bd>=0?1.5:-1.5;
    const rad=clamp((R-d)*1.4,-c.speed*.8,2.2),sx=Math.sin(my),sz=Math.cos(my);
    if(!this.circ||this.rig.current!=='circle'){this.circ=true;this.rig.play('circle',{dur:1.5+this.rnd()*.5,loop:true,fade:.25});}
    this.face(f,8,dt);this.move(dt,sx*rad+sz*tang,sz*rad-sx*tang);if(this.blockedBy>.01)this.dir=-this.dir||1;
  }
  archer(dt,f,d){
    const c=this.cfg;this.face(f,8,dt);
    if(this.token){this.token&&(this.wantT+=dt);
      if(d<2.4){this.begin(this.choose(d));return;}
      const clear=f===this.G.player?this.see:true;
      if(clear&&d<22&&d>3){this.begin(A.flecha);return;}
      this.releaseToken();this.cdT=.5;return;}
    if(d<2.2&&this.cdT<=0){this.token=true;this.begin(this.choose(d));return;}
    this.dirT-=dt;if(this.dirT<=0){this.dirT=1.6+this.rnd()*2;this.dir=this.rnd()<.5?-1:1;}
    const my=Math.atan2(this.pos.x-f.pos.x,this.pos.z-f.pos.z),sx=Math.sin(my),sz=Math.cos(my);
    if(d<7){ // recua, mas cansa: abre janela para o jogador alcançar
      this.runT=(this.runT||0)+dt;const sp=this.runT<2.2?c.speed*.85:c.speed*.3;if(this.runT>4.5)this.runT=0;
      this.go(dt,this.pos.x+sx*5+sz*this.dir*2,this.pos.z+sz*5-sx*this.dir*2,sp);return;}
    this.runT=0;
    if(d>17||!this.see&&f===this.G.player){this.go(dt,f.pos.x,f.pos.z,c.speed*.9);return;}
    this.move(dt,sz*this.dir*.9,-sx*this.dir*.9);
  }
}
function normPatrol(p){if(!Array.isArray(p)||p.length<2)return null;return p.map(q=>Array.isArray(q)?{x:q[0],z:q[q.length-1]}:{x:q.x,z:q.z});}

export function spawnEnemy(G,o){
  combatState(G);if(!ENEMY_TYPES[o.type])o=Object.assign({},o,{type:'bandido'});
  const e=new (ENEMY_CLASSES[o.type]||Enemy)(G,o);G.enemies.push(e);return e;
}

// ---------- Coordenação do grupo ----------
export function updateEnemies(G,dt){
  const L=G.enemies,c=combatState(G),p=G.player;let melee=0,rang=0,any=false,near=0;
  for(const e of L){if(!e.alive)continue;if(e.token){if(e.cfg.ranged)rang++;else melee++;}
    if(e.alert||e.kind==='boss'){any=true;if(p&&dist2(e.pos.x,e.pos.z,p.pos.x,p.pos.z)<20)near+=e.kind==='boss'?3:e.cfg.captain||e.type==='bruto'?1.6:1;}}
  // fichas: no máximo 2 atacando ao mesmo tempo (na primeira fase, 1 corpo a corpo + 1 arqueiro)
  const st=G.run?.stage||1,ex=G.run?.bell?.attackers||0;
  if(p&&p.alive&&melee+rang<2+ex&&p.state!=='knock'&&!p.busy){let best=null,bs=1e9;
    for(const e of L){if(!e.alive||!e.alert||e.kind==='boss'||e.token||e.cdT>0||e.state!=='idle'&&e.state!=='taunt'||!e.foe)continue;
      if(e.cfg.ranged?rang>=1:melee>=(st===1&&e.foe===p?1:2)+ex)continue;
      const d=e.distTo(e.foe);if(d>(e.cfg.ranged?21:10))continue;
      const off=e.foe===p?Math.abs(angleDelta(G.cam.yaw,Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z)))>1.3?4:0:0,s=d+off+(G.cam.target===e?-2:0);
      if(s<bs){bs=s;best=e;}}
    if(best){if(best.state==='taunt'){best.set('idle');best.rig.stop();}best.token=true;best.want=null;best.wantT=0;}}
  for(let i=L.length-1;i>=0;i--){const e=L[i];if(!e)continue;e.update(dt);}
  // separação entre inimigos e com o jogador (corpos não bloqueiam)
  for(let i=0;i<L.length;i++){const a=L[i];if(!a.alive)continue;
    for(let j=i+1;j<L.length;j++){const b=L[j];if(!b.alive)continue;const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,r=a.radius+b.radius+.25,q=dx*dx+dz*dz;
      if(q<r*r){const d=Math.sqrt(q)||.01,k=(r-d)*Math.min(1,dt*10)*.5,ux=d>.011?dx/d:1,uz=dz/d;if(a.kind!=='boss'){a.pos.x-=ux*k;a.pos.z-=uz*k;}if(b.kind!=='boss'){b.pos.x+=ux*k;b.pos.z+=uz*k;}}}
    if(p&&p.alive&&p.state!=='dodge'&&!p.ghost&&a.state!=='finished'&&!(a.airY>.6)){const dx=p.pos.x-a.pos.x,dz=p.pos.z-a.pos.z,r=a.radius+p.radius,q=dx*dx+dz*dz;
      if(q<r*r){const d=Math.sqrt(q)||.01,k=Math.min(r-d,dt*7),ux=d>.011?dx/d:1,uz=dz/d,s=a.kind==='boss'?1:.5;p.pos.x+=ux*k*s;p.pos.z+=uz*k*s;a.pos.x-=ux*k*(1-s);a.pos.z-=uz*k*(1-s);
        const w=G.world.resolveCircle(p.pos.x,p.pos.z,p.radius);p.pos.x=w.x;p.pos.z=w.z;}}}
  for(let i=L.length-1;i>=0;i--)if(L[i].gone)L[i].dispose();
  // música e aviso de alerta
  if(any){c.calm=0;if(!c.alert){c.alert=true;G.bus.emit('alert',{on:true});}}
  else if(c.alert){c.calm+=dt;if(c.calm>2.5){c.alert=false;G.bus.emit('alert',{on:false});}}
  c.near=near;c.intensity=damp(c.intensity,clamp(near/3.2),1.2,dt);G.audio.intensity(c.intensity);
}
