// Gêmeos Corvo, vigias da torre. Tobei (naginata, aberto e largo) começa a frase; Yahei (duas lâminas, baixo e rápido)
// completa. Fila de ataque: nunca os dois armam golpe juntos e entre dois golpes há pelo menos 0,7 s. Fase 2 com golpes
// combinados. Caído um, ele fica de joelhos e o outro luta calado, mais lento e mais forte. Libertação dos dois juntos.
import * as THREE from 'three';
import {Foe} from './combat_foe.js';
import {chest,combatState} from './combat.js';
import {angleDelta,clamp,damp,dampAngle} from './util.js';
import {GEMEOS} from './story_montanha.js';
import {RIG} from './char_montanha.js';
import {Shizuku} from './boss_shizuku.js';
const V=new THREE.Vector3(),W=new THREE.Vector3(),PI=Math.PI,TAU=PI*2,GAP=.7;
const COR={tobei:0xffb030,yahei:0x40d0ff},NOME={tobei:'Tobei',yahei:'Yahei'};

// ---------- golpes ----------
const A={
  varre:{id:'varre',na:'atk_a',anim:'sweep',dur:1.6,hit:.64,range:4.0,half:1.6,dmg:20,posture:20,lunge:1,heavy:true,tele:true,lock:.6,rec:1.1,min:0,max:4.4,w:3},
  estoca:{id:'estoca',na:'atk_b',anim:'thrust',dur:1.35,hit:.62,shape:'line',width:1.0,range:4.6,dmg:17,posture:16,lunge:2.6,tele:true,lock:.62,rec:1.0,min:1.6,max:7,w:3},
  roda:{id:'roda',na:'atk_c',anim:'sweep',dur:1.8,hit:.66,shape:'circle',range:3.7,dmg:19,posture:18,heavy:true,unblock:true,tele:true,knock:true,lock:.5,rec:1.4,min:0,max:3.4,w:2,cd:8},
  c1:{id:'c1',na:'atk_a',anim:'light1',dur:1.0,hit:.64,range:2.4,half:.9,dmg:10,posture:9,lunge:2.6,lock:.7,rec:.6,link:.8,tilt:.5,min:0,max:4.4,w:4},
  c2:{id:'c2',na:'atk_b',anim:'light2',dur:.8,hit:.56,range:2.4,half:.9,dmg:10,posture:9,lunge:1.4,rec:.9,tilt:-.5},
  bote:{id:'bote',na:'atk_c',anim:'light3',dur:1.25,hit:.66,shape:'line',width:1.0,range:2.6,dmg:15,posture:14,lunge:5.2,lock:.6,rec:1.1,tilt:1.2,min:2.8,max:8.5,w:3},
  // só usados nos combinados
  lanca:{id:'lanca',anim:'sweep',dur:1.5,hit:.5,range:1,dmg:0,noHit:true,rec:1.6}
};
// a emenda só sai se o irmão não estiver armando
A.c1.next=e=>{const o=e.other;return o.alive&&o.state==='attack'&&!o.hitDone?null:A.c2;};
for(const k in A){const a=A[k];const old=a.onStart;a.onStart=(e,at)=>{old?.(e,at);if(!a.noHit)e.duo.nextHit=Math.max(e.duo.nextHit,e.G.time+a.dur*a.hit/e.haste);};}
// Yahei avisa na própria cor
for(const k of['c1','c2','bote']){const a=A[k];a.onLock=(e,at)=>{const G=e.G,sh=at.shape==='line'?'line':'cone';e.tele=G.fx.telegraph({shape:sh,x:e.pos.x,z:e.pos.z,yaw:e.yaw,r:at.range+(at.lunge||0)*.6,angle:(at.half||.6)*2,width:at.width||1.1,dur:Math.max(.12,at.dur*at.hit/e.haste-e.t),color:COR.yahei});};}

const CFG={
  tobei:{kind:'boss',rig:RIG.tobei,name:'Tobei',hp:7800,posture:220,postureRegen:6,radius:.52,height:2.1,speed:3.1,flinch:99,poise:2,parryStun:.5,stagger:3.4,echo:0,captain:true},
  yahei:{kind:'boss',rig:RIG.yahei,name:'Yahei',hp:6900,posture:190,postureRegen:7,radius:.44,height:1.8,speed:4.4,flinch:99,poise:2,parryStun:.6,stagger:3.2,echo:0,captain:true}
};

class Gemeo extends Foe{
  constructor(G,o,id,duo){
    super(G,Object.assign({type:'gemeos_'+id,variant:0},o),CFG[id]);this.id=id;this.duo=duo;this.alert=true;this.foe=G.player;this.armor=.9;this.power=1.6;this.baseHaste=1;this.cds={};
    this.cond=0;this.rig.condense(0);Shizuku.prototype.lanternLight.call(this); // mesma luz quente de lanterna no rosto
    if(G.player)this.yaw=this.yawTo(G.player);this.want=null;this.wantT=0;this.sync(0);
  }
  get other(){return this.duo[this.id==='tobei'?'yahei':'tobei'];}
  choose(d){
    const L=this.id==='tobei'?[A.varre,A.estoca,A.roda]:[A.c1,A.bote],t=this.G.time,w=a=>d<a.min||d>a.max||this.cds[a.id]>t?0:a.w*(a.id===this.lastId?.35:1);
    let sum=0;for(const a of L)sum+=w(a);if(!sum)return L[d>3.5?1:0];let r=this.duo.rnd()*sum;for(const a of L)if((r-=w(a))<=0)return a;return L[0];
  }
  think(dt){
    const f=this.foe,D=this.duo,G=this.G;if(!f){this.move(dt,0,0);return;}
    const o=this.other,meu=D.turn===this.id||!o.alive||o.broken,d=this.distTo(f)-this.radius-.4;this.face(f,6,dt);
    if(meu&&D.restT<=0&&!D.combo){
      if(!this.want){this.want=this.choose(d);this.wantT=0;}
      const a=this.want,reach=a.range*.75+(a.lunge||0)*.75;this.wantT+=dt;
      if(d<=reach&&Math.abs(angleDelta(this.yaw,this.yawTo(f)))<.5){
        // fila: o outro não pode estar armando e o golpe precisa cair com folga do anterior
        const H=a.dur*a.hit/this.haste,livre=!(o.alive&&o.state==='attack'&&(!o.hitDone||o.attack?.next&&!o.linked))&&G.time+H>=D.nextHit+GAP;
        if(livre){this.want=null;this.lastId=a.id;if(a.cd)this.cds[a.id]=G.time+a.cd;D.announce(this);this.startAttack(a);D.passTurn(this);return;}
        this.move(dt,0,0);return;}
      if(this.wantT>2.6){this.want=null;if(o.alive&&!o.broken)D.passTurn(this);}
      this.go(dt,f.pos.x,f.pos.z,this.cfg.speed*(d>7?1.35:1));return;}
    // espera a vez: de frente para a câmera, do seu lado, para os dois caberem na tela
    const lado=this.id==='tobei'?1:-1,a=G.cam.yaw+lado*.62,R=this.id==='tobei'?4.6:4.2,x=f.pos.x+Math.sin(a)*R,z=f.pos.z+Math.cos(a)*R,dx=x-this.pos.x,dz=z-this.pos.z,l=Math.hypot(dx,dz);
    if(l>.5)this.go(dt,x,z,this.cfg.speed*Math.min(1,l*.45));else this.move(dt,0,0);
  }
  // voo dos combinados: arco (lançamento) ou rasante em linha (mergulho cruzado)
  fly(dt){
    const q=this.q,G=this.G;if(!q){this.set('idle');return;}
    const u=clamp((this.t-q.wait)/q.dur);
    if(this.t<q.wait){this.move(dt,0,0);this.yaw=dampAngle(this.yaw,Math.atan2(q.x1-q.x0,q.z1-q.z0),14,dt);return;}
    if(!q.go){q.go=true;this.rig.play(q.anim,{dur:q.dur+.35,hit:q.dur/(q.dur+.35),fade:.06});this.sfx('swing_heavy',{pos:this.pos,pitch:1.25});this.rig.trail(true);}
    const bx=this.pos.x,bz=this.pos.z;this.pos.x=q.x0+(q.x1-q.x0)*u;this.pos.z=q.z0+(q.z1-q.z0)*u;this.pos.y=G.world.heightAt(this.pos.x,this.pos.z);this.airY=Math.sin(u*PI)*q.h;
    const p=G.player;
    if(q.line&&!q.hit&&p&&p.alive){const vx=this.pos.x-bx,vz=this.pos.z-bz,l2=vx*vx+vz*vz||1e-6,k=clamp(((p.pos.x-bx)*vx+(p.pos.z-bz)*vz)/l2);
      if(Math.hypot(p.pos.x-bx-vx*k,p.pos.z-bz-vz*k)<.85){q.hit=true;this.combo(q.dmg,q.x1-q.x0,q.z1-q.z0);}}
    if(u>=1){this.airY=0;V.set(this.pos.x,this.pos.y+.1,this.pos.z);G.fx.dust(V,12);this.sfx('land',{pos:V});this.rig.trail(false);
      if(!q.line){G.fx.ring(V,{r:q.r,color:0xbfeaff});G.cam.shake(.35);if(p&&p.alive&&Math.hypot(p.pos.x-q.x1,p.pos.z-q.z1)<q.r)this.combo(q.dmg,p.pos.x-q.x1,p.pos.z-q.z1);}
      const r=G.world.resolveCircle(this.pos.x,this.pos.z,this.radius);this.pos.x=r.x;this.pos.z=r.z;this.q=null;this.set('recover');this.recT=1.2;}
  }
  combo(dmg,dx,dz){const p=this.G.player,l=Math.hypot(dx,dz)||1;p.takeHit({dmg:Math.round(dmg*this.power),posture:16,from:this,dir:{x:dx/l,z:dz/l},kind:'heavy',unblockable:true,knock:true});}
  dropFly(){if(this.q){this.q.tele?.cancel?.();this.q=null;this.airY=0;this.rig.trail(false);}}
  breakPosture(){this.dropFly();this.duo.combo=null;super.breakPosture();}
  onHurt(){this.duo.hurt();}
  onRise(){this.duo.restT=Math.max(this.duo.restT,.6);}
  die(){
    if(!this.alive)return;const G=this.G;this.dropFly();this.cancelAttack();this.alive=false;this.broken=false;this.token=false;this.hp=0;this.posture=0;this.burnT=0;this.set('caido');this.kx=this.kz=0;this.airY=0;
    this.rig.setGuard(false);this.rig.setGlow(null);this.rig.locomotion(0,0);this.play('kneel',{dur:1.4,hit:.6});this.sfx('yk_fall');chest(this,V);G.fx.hit(V,{kind:'heavy'});G.bus.emit('foe:freed',{foe:this});
    this.duo.fell(this);
  }
  update(dt){
    if(this.gone)return;const G=this.G,p=G.player,D=this.duo;
    if(!this.alive){this.move(dt,0,0);this.walkTo(dt);this.sync(dt);return;}
    this.foe=p&&p.alive?p:null;dt=this.status(dt);if(!this.alive)return;this.haste=this.baseHaste;this.t+=dt;
    switch(this.state){
      case'attack':this.tickAttack(dt);break;
      case'recover':this.move(dt,0,0);if(this.t>=this.recT){this.set('idle');D.restT=Math.max(D.restT,.25+D.rnd()*.5);}break;
      case'stagger':this.move(dt,0,0);if(this.t>=this.stagT)this.endStagger();break;
      case'finished':this.move(dt,0,0);if(this.t>1.8)this.endStagger();break;
      case'roar':this.move(dt,0,0);if(this.foe)this.face(this.foe,4,dt);if(this.t>=2.2){this.invuln=false;this.set('idle');}break;
      case'voo':this.fly(dt);break;
      case'posto':{const q=this.post;this.go(dt,q.x,q.z,7);if(Math.hypot(q.x-this.pos.x,q.z-this.pos.z)<.5||this.t>1.1){this.set('pronto');}break;}
      case'pronto':this.move(dt,0,0);if(this.foe)this.face(this.foe,8,dt);if(!D.combo||this.t>2.5)this.set('idle');break;
      default:if(D.entering)this.move(dt,0,0);else this.think(dt);
    }
    if(this.alive)this.sync(dt);
  }
  walkTo(dt){const q=this.dest;if(!q)return;const dx=q.x-this.pos.x,dz=q.z-this.pos.z,l=Math.hypot(dx,dz);
    if(l>.15){this.yaw=dampAngle(this.yaw,Math.atan2(dx,dz),6,dt);this.move(dt,dx/l*Math.min(q.v,l*3),dz/l*Math.min(q.v,l*3));}else{this.move(dt,0,0);if(q.look)this.yaw=dampAngle(this.yaw,Math.atan2(q.look.x-this.pos.x,q.look.z-this.pos.z),5,dt);}}
  dispose(){if(this.disposed)return;this.dropFly();super.dispose();this.duo.partGone();}
}

// ---------- tela: barra dupla, falas sobre a cabeça, legendas e a seta do irmão fora de quadro ----------
const CSS=`.gm{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:'Shippori Mincho','Noto Serif CJK JP',serif;color:#fff6e6;text-shadow:0 1px 3px #000d,0 0 8px #000a}
#ui:has(.gm-hud:not([hidden])) .bb{display:none!important}
#ui:has(.gm.cena) .hud,#ui:has(.gm.cena) .touch,#ui:has(.gm.cena) .toasts{opacity:0;visibility:hidden}
.gm-hud{position:absolute;left:50%;top:calc(10px + var(--st,0px));transform:translateX(-50%);width:min(520px,50vw);display:grid;grid-template-columns:1fr 1fr;gap:14px}
.gm-b b{display:block;font-size:17px;line-height:1.25;font-weight:800}.gm-b:first-child b{text-align:right}
.gm-h{height:10px;background:#0009;box-shadow:0 0 0 1px #000c,0 2px 8px #0009;transform:skewX(-24deg);position:relative}
.gm-h i,.gm-h u{position:absolute;inset:0;transform-origin:left}.gm-h u{background:#e8c98a;transition:transform .5s .25s}.gm-h i{background:var(--c)}
.gm-p{height:4px;margin-top:4px;transform:skewX(-24deg);background:#0007}.gm-p i{display:block;height:100%;background:#f0c860;transform-origin:left}
.gm-b:first-child .gm-h i,.gm-b:first-child .gm-h u,.gm-b:first-child .gm-p i{transform-origin:right}
.gm-b.down{opacity:.5}.gm-b.down b::after{content:' · de joelhos';font-weight:500;font-size:13px}
.gm-say{position:absolute;left:0;top:0;padding:4px 14px 6px;background:#0d1615eb;border-bottom:4px solid var(--c);font-weight:800;font-size:19px;line-height:1.2;white-space:nowrap;transition:opacity .2s}
.gm-say small{display:block;font-size:13px;color:var(--c);line-height:1.1}
.gm-off{position:absolute;padding:3px 10px;background:#0d1615d8;border:2px solid var(--c);font-size:14px;font-weight:800;white-space:nowrap;transform:translate(-50%,-50%)}
.gm-sub{position:absolute;left:50%;top:calc(62px + var(--st,0px));transform:translateX(-50%);width:min(520px,calc(100% - 340px));display:grid;gap:4px}
.gm.cena .gm-sub{top:auto;bottom:calc(14px + var(--sb,0px));width:min(620px,88%)}
.gm-sub p{margin:0;padding:6px 16px 7px;background:#0d1615ee;border-left:5px solid var(--c);font-size:18px;line-height:1.3;text-wrap:pretty}
.gm-sub p b{color:var(--c);margin-right:8px;font-size:15px}
@media (orientation:portrait) and (max-width:700px){.gm-hud{width:88vw;top:calc(132px + var(--st,0px))}.gm-sub{top:calc(194px + var(--st,0px));width:92%}.gm-say{font-size:17px}}
@media (max-height:500px){.gm-sub p{font-size:16px;padding:5px 12px 6px}}`;
const VOZ={Tobei:'#ffbe4a',Yahei:'#66dcff',Ren:'#ff8d78',Tae:'#c8e0b0'};
function makeHud(){
  if(!document.getElementById('gm-css')){const s=document.createElement('style');s.id='gm-css';s.textContent=CSS;document.head.append(s);}
  const root=document.createElement('div');root.className='gm';
  const bar=(id)=>`<div class="gm-b" style="--c:${id==='tobei'?'#d98a22':'#2c9cc4'}"><b>${NOME[id]}</b><div class="gm-h"><u></u><i></i></div><div class="gm-p"><i></i></div></div>`;
  root.innerHTML=`<div class="gm-hud">${bar('tobei')}${bar('yahei')}</div><div class="gm-say" hidden></div><div class="gm-say" hidden></div><div class="gm-off" hidden></div><div class="gm-sub"></div>`;
  const ui=document.getElementById('ui')||document.body;ui.prepend(root);
  const q=c=>[...root.querySelectorAll(c)];
  return{root,hud:q('.gm-hud')[0],bars:q('.gm-b'),say:q('.gm-say'),off:q('.gm-off')[0],sub:q('.gm-sub')[0]};
}

// lanterna da torre: poste com lanterna de papel, acesa a luta inteira
function towerLantern(G,x,z){
  const g=new THREE.Group(),y=G.world.heightAt(x,z),mad=new THREE.MeshLambertMaterial({color:0x2a1e16}),add=(geo,mat,px,py,pz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(px,py,pz);g.add(m);return m;};
  add(new THREE.CylinderGeometry(.07,.10,3.1,8),mad,0,1.55,0);add(new THREE.BoxGeometry(.8,.09,.09),mad,.32,3.02,0);add(new THREE.CylinderGeometry(.008,.008,.28,4),mad,.62,2.86,0);
  const pts=[[0,-.30],[.11,-.30],[.19,-.20],[.23,0],[.19,.20],[.11,.30],[0,.30]].map(q=>new THREE.Vector2(q[0],q[1]));
  const paper=add(new THREE.LatheGeometry(pts,14),new THREE.MeshBasicMaterial({color:0xffc870,fog:false}),.62,2.42,0);
  for(const s of[-.31,.31])add(new THREE.CylinderGeometry(.12,.12,.06,12),mad,.62,2.42+s,0);
  const c=document.createElement('canvas');c.width=c.height=64;const k=c.getContext('2d'),r=k.createRadialGradient(32,32,1,32,32,31);r.addColorStop(0,'rgba(255,214,140,1)');r.addColorStop(.35,'rgba(255,160,70,.45)');r.addColorStop(1,'rgba(255,120,40,0)');k.fillStyle=r;k.fillRect(0,0,64,64);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));halo.position.set(.62,2.42,0);halo.scale.setScalar(2.2);g.add(halo);
  g.position.set(x,y,z);G.scene.add(g);
  return{g,x:x+.62,y:y+2.42,z,set(v){halo.material.opacity=v;paper.material.color.setRGB(.10+.90*v,.09+.69*v,.09+.35*v);},
    dispose(){G.scene.remove(g);g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});halo.material.map.dispose();halo.material.dispose();}};
}

// ---------- os dois como um chefe só ----------
class Duo{
  constructor(G,o){
    this.G=G;this.kind='boss';this.type='gemeos';this.name='Gêmeos Corvo';this.height=2.1;this.radius=.6;this.outroMs=2600;this.cena=false;this.disposed=false;
    const r=G.combat.rng;this.rnd=()=>r.next();this.home={x:o.x,z:o.z};this.phase=1;this.turn='tobei';this.restT=.6;this.nextHit=0;this.combo=null;this.comboT=5;this.call=-1;this.parts=2;
    this.entering=true;this.t=0;this.says=[null,null];this.subs=[];this.camYaw=G.cam.yaw;this.camD=6;this.camP=.3;this.lookT=0;this.shot=null;this.dist0=G.cam.dist;
    const p=G.player,a=p?Math.atan2(o.x-p.pos.x,o.z-p.pos.z):0,sx=Math.cos(a),sz=-Math.sin(a);
    this.tobei=new Gemeo(G,{x:o.x+sx*2,z:o.z+sz*2},'tobei',this);this.yahei=new Gemeo(G,{x:o.x-sx*2,z:o.z-sz*2},'yahei',this);
    for(const e of this.both){e.invuln=true;if(p)e.yaw=e.yawTo(p);G.enemies.push(e);e.sync(0);}
    const L=G.world.boss?.lantern;this.lantern=towerLantern(G,L?.x??o.x+Math.sin(a)*5.5-.62,L?.z??o.z+Math.cos(a)*5.5);
    this.ui=makeHud();this.paint();
    G.fx.tick(dt=>{if(this.disposed)return false;this.tick(dt);return!this.disposed;});
  }
  get both(){return[this.tobei,this.yahei];}
  get pos(){const a=this.tobei.alive?this.tobei:this.yahei;return a.pos;}
  get hp(){return this.tobei.hp+this.yahei.hp;}
  get maxHp(){return this.tobei.maxHp+this.yahei.maxHp;}
  get posture(){return Math.max(this.tobei.posture,this.yahei.posture);}
  get maxPosture(){return this.tobei.maxPosture;}
  get alive(){return this.tobei.alive||this.yahei.alive;}
  passTurn(e){const o=e.other;this.turn=o.alive&&!o.broken?o.id:e.id;}
  // pergunta de Tobei, resposta de Yahei: a fala anuncia de quem vem o golpe
  announce(e){
    if(!this.tobei.alive||!this.yahei.alive)return; // quem sobra luta calado
    const i=e.id==='tobei'?0:1;if(i===0||this.call<0)this.call=(this.call+1)%GEMEOS.chamados.length;
    this.speak(e,GEMEOS.chamados[this.call][i].text,1.5);
  }
  speak(e,text,dur){const i=e.id==='tobei'?0:1;this.says[i]={e,t:dur};const n=this.ui.say[i];n.style.setProperty('--c',VOZ[NOME[e.id]]);n.innerHTML='';const s=document.createElement('small');s.textContent=NOME[e.id];n.append(s,text);n.hidden=false;n.style.opacity=1;}
  line(l,dur){const p=document.createElement('p');p.style.setProperty('--c',VOZ[l.who]||'#efe6d2');const b=document.createElement('b');b.textContent=l.who;p.append(b,l.text);
    // meia frase fica na tela enquanto o irmão completa
    if(!(l.text.startsWith('...')&&this.subs.length))this.ui.sub.textContent='';while(this.ui.sub.children.length>1)this.ui.sub.firstChild.remove();this.ui.sub.append(p);this.subs.push({p,t:dur});}
  hurt(){if(this.phase===1&&this.tobei.alive&&this.yahei.alive&&this.hp<=this.maxHp*.58)this.wantPhase=true;}
  nextPhase(){
    const G=this.G;this.wantPhase=false;this.phase=2;this.restT=2.4;this.comboT=1.2;this.combo=null;
    for(const e of this.both){e.dropFly();e.cancelAttack();e.broken=false;e.posture=0;e.invuln=true;e.set('roar');e.play('roar',{dur:2.2});e.baseHaste=1.08;e.sfx('yk_lament',{pos:e.pos});chest(e,V);G.fx.burst(V,COR[e.id],20);}
    this.says=[null,null];for(const n of this.ui.say)n.hidden=true;
    this.line(GEMEOS.fase2[0],2.4);this.line(GEMEOS.fase2[1],2.4);this.later={t:2.4,f:()=>this.line(GEMEOS.fase2[2],3.6)};G.cam.shake(.6);G.audio.music('boss2');G.bus.emit('boss:phase',{boss:this,phase:2});
  }
  fell(e){
    const o=e.other;this.combo=null;this.says=[null,null];for(const n of this.ui.say)n.hidden=true;this.ui.sub.textContent='';this.subs.length=0;
    if(o.alive){o.dropFly();if(['voo','posto','pronto'].includes(o.state))o.set('idle');o.invuln=false;o.baseHaste=.85;o.power*=1.3;o.rig.setGlow(o.glow=0x5a1208);this.turn=o.id;this.restT=1.4;
      const u=GEMEOS.umCaiu[this.rnd()*GEMEOS.umCaiu.length|0];this.later=null;this.line(u[0],3.8);this.G.slowmo(.35,.6);}
    else this.free();
  }
  // ---- combinados (fase 2) ----
  startCombo(){
    const G=this.G,p=G.player,T=this.tobei,Y=this.yahei;this.comboN=(this.comboN||0)+1;const kind=this.comboN%2?'lanca':'cruz';
    const c=GEMEOS.chamados[this.call=(this.call+1)%GEMEOS.chamados.length];this.speak(T,c[0].text,1.6);this.speak(Y,c[1].text,2.2);
    if(kind==='lanca'){const a=Math.atan2(p.pos.x-T.pos.x,p.pos.z-T.pos.z);const q=G.world.resolveCircle(T.pos.x+Math.sin(a)*.9,T.pos.z+Math.cos(a)*.9,.5);
      T.set('pronto');Y.post={x:q.x,z:q.z};Y.set('posto');this.combo={kind,t:0};}
    else{ // mergulho cruzado: duas linhas em X, com 0,8 s entre os golpes
      const base=G.cam.yaw;this.combo={kind,t:0};
      [[T,.85,1.15],[Y,-.85,1.95]].forEach(([e,ang,quando])=>{const a=base+ang,dx=Math.sin(a),dz=Math.cos(a),ponto=d=>{const r=G.world.resolveCircle(p.pos.x+dx*d,p.pos.z+dz*d,e.radius);return{x:r.x,z:r.z};},ini=ponto(5.5),fim=ponto(-4.5);
        const yaw=Math.atan2(fim.x-ini.x,fim.z-ini.z),dur=.42,wait=quando-dur/2;
        e.cancelAttack();e.set('voo');e.pos.set(e.pos.x,e.pos.y,e.pos.z);
        e.q={x0:e.pos.x,z0:e.pos.z,x1:fim.x,z1:fim.z,ini,wait,dur,h:1.1,anim:e.id==='tobei'?'thrust':'light3',line:true,dmg:18,tele:G.fx.telegraph({shape:'line',x:ini.x,z:ini.z,yaw,r:Math.hypot(fim.x-ini.x,fim.z-ini.z),width:1.5,dur:quando,color:COR[e.id]})};
        e.q.salto={x0:e.pos.x,z0:e.pos.z};this.nextHit=G.time+quando;});}
  }
  tickCombo(dt){
    const c=this.combo,G=this.G,p=G.player,T=this.tobei,Y=this.yahei;c.t+=dt;
    if(c.kind==='cruz'){
      // primeiro cada um salta para a ponta da sua linha; depois rasga
      for(const e of this.both){const q=e.q;if(e.state!=='voo'||!q||q.go)continue;const k=clamp(c.t/.55),u=k*k*(3-2*k);e.pos.x=q.salto.x0+(q.ini.x-q.salto.x0)*u;e.pos.z=q.salto.z0+(q.ini.z-q.salto.z0)*u;e.pos.y=G.world.heightAt(e.pos.x,e.pos.z);e.airY=Math.sin(k*PI)*1.6;q.x0=e.pos.x;q.z0=e.pos.z;}
      if(c.t>.5&&T.state!=='voo'&&Y.state!=='voo'){this.combo=null;this.restT=.9;}
      return;}
    if(!c.thrown){ // Yahei sobe na haste, Tobei arremessa
      if(Y.state==='pronto'&&c.t>.6){c.thrown=true;const x=p.pos.x+(p.vel?.x||0)*.3,z=p.pos.z+(p.vel?.z||0)*.3,r=G.world.resolveCircle(x,z,.5);
        T.startAttack(A.lanca);T.face(p,100,1);
        Y.set('voo');Y.q={x0:Y.pos.x,z0:Y.pos.z,x1:r.x,z1:r.z,wait:.65,dur:.6,h:3.2,r:2.2,anim:'slam',dmg:22,tele:G.fx.telegraph({shape:'circle',x:r.x,z:r.z,yaw:0,r:2.2,dur:1.25,color:0xff2a18})};
        this.nextHit=G.time+1.25;Y.sfx('telegraph');}
      else if(c.t>2.5){this.combo=null;}}
    else if(Y.state!=='voo'){this.combo=null;this.restT=.3;this.turn='tobei';}
  }
  // ---- quadro a quadro ----
  tick(dt){
    const G=this.G,p=G.player;this.t+=dt;
    const show=(G.state==='play'||G.state==='dialog'||this.cena)&&!!p?.alive;this.ui.root.style.display=show?'':'none';this.ui.root.classList.toggle('cena',this.cena);
    if(this.entering){if(G.state==='play'&&(this.enterT=(this.enterT||0)+dt)>1.6){this.entering=false;for(const e of this.both)e.invuln=false;}}
    if(this.alive&&G.state==='play'&&p?.alive){
      this.restT-=dt;if(this.wantPhase&&!this.both.some(e=>e.state==='finished'))this.nextPhase();
      const T=this.tobei,Y=this.yahei;
      if(this.phase===2&&T.alive&&Y.alive){if(this.combo)this.tickCombo(dt);else if((this.comboT-=dt)<=0&&this.both.every(e=>(e.state==='idle'||e.state==='recover')&&!e.broken)&&G.time>this.nextHit+GAP){this.startCombo();this.comboT=9+this.rnd()*4;}}
      // vez presa em quem não pode: passa
      const cur=this[this.turn];if(!cur.alive||cur.broken)this.turn=cur.other.id;
      this.frame(dt);
    }else if(!this.cena&&this.shot){if(G.cam.shot===this.shot)G.cam.shot=null;this.shot=null;}
    if(this.later&&(this.later.t-=dt)<=0){const f=this.later.f;this.later=null;f();}
    for(let i=this.subs.length-1;i>=0;i--){const s=this.subs[i];if((s.t-=dt)<=0){s.p.remove();this.subs.splice(i,1);}}
    this.paint();this.overlay(dt);
  }
  // câmera: os dois sempre em quadro. Mexer a câmera devolve o controle por alguns segundos.
  frame(dt){
    const G=this.G,p=G.player,inp=G.input,k=G.cam;
    if(inp.look.x||inp.look.y)this.lookT=2.5;else this.lookT-=dt;
    const L=[this.tobei,this.yahei].filter(e=>e.alive);
    if(this.lookT>0||k.shot&&k.shot!==this.shot){if(k.shot===this.shot&&k.shot)k.shot=null;this.camYaw=k.yaw;return;}
    let sx=0,sz=0;for(const e of L){const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z,l=Math.hypot(dx,dz)||1;sx+=dx/l;sz+=dz/l;}
    let want=Math.atan2(sx,sz);
    if(L.length===2&&Math.hypot(sx,sz)<1.0){ // um de cada lado: olha de través
      const ax=L[1].pos.x-L[0].pos.x,az=L[1].pos.z-L[0].pos.z,a=Math.atan2(az,-ax);want=Math.abs(angleDelta(this.camYaw,a))<PI/2?a:a+PI;}
    this.camYaw=dampAngle(this.camYaw,want,2.6,dt);
    const fx=Math.sin(this.camYaw),fz=Math.cos(this.camYaw),ht=Math.tan(G.camera.fov*PI/360)*G.camera.aspect*.78;let D=5.4;
    for(const e of L){const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z,f=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx);D=Math.max(D,(l+.5)/ht-f,2.6-f);}
    this.camD=damp(this.camD,clamp(D,5.4,11),3,dt);this.camP=damp(this.camP,.26+clamp((this.camD-5.4)*.035,0,.2),3,dt);
    const cp=Math.cos(this.camP),y=p.pos.y+1.55,s=this.shot||(this.shot={w:1});
    s.x=p.pos.x-fx*cp*this.camD;s.y=y+Math.sin(this.camP)*this.camD;s.z=p.pos.z-fz*cp*this.camD;s.lx=p.pos.x+fx*2.2;s.ly=y-.35;s.lz=p.pos.z+fz*2.2;k.shot=s;k.yaw=this.camYaw;
  }
  paint(){
    const u=this.ui;u.hud.hidden=this.cena||!this.alive;
    this.both.forEach((e,i)=>{const b=u.bars[i],h=clamp(e.hp/e.maxHp);b.classList.toggle('down',!e.alive);b.querySelector('.gm-h i').style.transform=b.querySelector('.gm-h u').style.transform=`scaleX(${h})`;b.querySelector('.gm-p i').style.transform=`scaleX(${clamp(e.posture/e.maxPosture)})`;});
  }
  overlay(dt){
    const G=this.G,c=G.camera,u=this.ui,w=innerWidth,h=innerHeight;c.updateMatrixWorld();
    const proj=(e,up)=>{V.set(e.pos.x,e.pos.y+e.airY+up,e.pos.z);W.copy(V).applyMatrix4(c.matrixWorldInverse);const atras=W.z>-.2;V.project(c);return{x:(V.x*.5+.5)*w,y:(.5-V.y*.5)*h,atras,cx:W.x};};
    let prev=null;
    for(let i=0;i<2;i++){const s=this.says[i],n=u.say[i];if(!s){n.hidden=true;continue;}s.t-=dt;if(s.t<=0){this.says[i]=null;n.hidden=true;continue;}n.hidden=false;
      const q=proj(s.e,s.e.height+.25),bw=n.offsetWidth||90,bh=n.offsetHeight||44;let x=clamp(q.atras?(q.cx>0?w:0):q.x-bw/2,8,w-bw-8),y=clamp(q.atras?h*.4:q.y-bh,this.subs.length?this.ui.sub.offsetTop+this.ui.sub.offsetHeight+4:64,h*.68);
      if(prev&&Math.abs(prev.x-x)<Math.max(prev.bw,bw)&&Math.abs(prev.y-y)<bh+4)y=prev.y+bh+6;
      n.style.transform=`translate(${x|0}px,${y|0}px)`;n.style.opacity=Math.min(1,s.t*4);prev={x,y,bw};}
    // irmão fora de quadro: seta na borda
    let off=null;if(!this.cena)for(const e of this.both)if(e.alive){const q=proj(e,1.1);if(q.atras||q.x<0||q.x>w)off={e,dir:q.atras?(q.cx>0?1:-1):(q.x<0?-1:1),y:q.atras?h*.55:clamp(q.y,90,h*.7)};}
    u.off.hidden=!off;if(off){u.off.style.setProperty('--c',VOZ[NOME[off.e.id]]);u.off.textContent=off.dir<0?'◀ '+NOME[off.e.id]:NOME[off.e.id]+' ▶';u.off.style.left=(off.dir<0?52:w-52)+'px';u.off.style.top=off.y+'px';}
  }
  // ---- libertação: máscaras caem, os dois terminam a última frase, apagam a lanterna e descem ----
  free(){
    const G=this.G,T=this.tobei,Y=this.yahei;this.cena=true;this.combo=null;this.later=null;this.ui.sub.textContent='';this.subs.length=0;G.projectiles.clear();G.slowmo(.25,1.2);G.cam.shake(.6);
    G.run.echoes+=110;G.bus.emit('boss:death',{boss:this});
    const Ln=this.lantern,p=G.player;
    // lugar: os dois lado a lado diante da lanterna, de frente para Ren
    let dx=(p?p.pos.x:this.home.x)-Ln.x,dz=(p?p.pos.z:this.home.z+4)-Ln.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const sx=dz,sz=-dx,cx=Ln.x+dx*1.7,cz=Ln.z+dz*1.7;
    const lugar=s=>{const r=G.world.resolveCircle(cx+sx*s,cz+sz*s,.4);return{x:r.x,z:r.z};};
    // falas em ordem, com tempo de leitura
    const falas=[];let at=5.4;for(const f of GEMEOS.libertacao){const d=.66+f.text.length*.025;falas.push({f,at,d});at+=d;}
    const fim=at+.3;let t=0,i=0,shot=null,masks=[],out=false,gone=false,walked=false,ren=null;
    const end=()=>{if(!this.cena)return false;this.cena=false;if(G.cam.shot===shot)G.cam.shot=null;for(const q of masks){G.scene.remove(q);q.geometry.dispose();q.material.dispose();}masks=[];this.ui.sub.textContent='';this.subs.length=0;
      for(const e of[T,Y])e.rig.root.visible=false;return false;};
    this.endScene=end;const H=new THREE.Vector3(),F=new THREE.Vector3();
    G.fx.tick(dt=>{
      if(!this.cena||this.disposed||G.state==='victory'||G.state==='title')return end();
      t+=dt;const gy=G.world.heightAt(cx,cz);
      if(t>.5&&!this.stood){this.stood=true;for(const e of[T,Y]){e.rig.stop();if(p)e.yaw=e.yawTo(p);}}
      if(t>.4&&!this.cracked){this.cracked=true;T.sfx('yk_crack');}
      // uma máscara por vez, cada uma no seu plano de rosto
      for(const[e,quando]of[[T,1.9],[Y,3.6]]){if(e.solta)continue;e.rig.crack(clamp((t-quando+1)/.8));
        if(t>quando){e.solta=true;e.rig.bonePos('head',V);const L=e.rig.maskPieces();e.rig.crack(2);e.sfx('yk_crack');
          L.forEach((q,j)=>{const s=j?1:-1;q.material.map=null;q.material.color.setHex(0xffffff);q.material.emissive.setHex(0x1c1c28);q.material.needsUpdate=true;
            q.userData={s,v:new THREE.Vector3(Math.sin(e.yaw)*.5+Math.cos(e.yaw)*s*.55,1.1,Math.cos(e.yaw)*.5-Math.sin(e.yaw)*s*.55)};G.scene.add(q);masks.push(q);});
          G.fx.burst(V,0xffffff,10);}}
      for(const q of masks){const u=q.userData;if(u.rest)continue;const floor=G.world.heightAt(q.position.x,q.position.z)+.06;u.v.y-=9*dt;q.position.addScaledVector(u.v,dt);q.rotation.x+=dt*3;q.rotation.z+=dt*2*u.s;
        if(q.position.y<floor&&u.v.y<0){u.rest=true;q.position.y=floor;q.rotation.set(-1.45,0,u.s*.5);G.audio.sfx('arrow_hit',{pos:q.position,vol:.4});}}
      for(const e of[T,Y]){if(!e.solta)continue;const U=e.rig.mesh.material.userData.U;if(!U)continue;if(U.uDis&&U.uDis.value<.0015)U.uDis.value=.0015;
        const m=U.uM?.value;if(m){const k=clamp((t-(e===T?1.9:3.6))*2.2);m[0]=Math.max(t%3.1<.13?1:0,(1-k)*m[0]);m[1]=0;m[2]=.5*k;m[4]=t>fim-6?.35*clamp((t-fim+6)*.5):0;}}
      // corte: os dois já a caminho da lanterna, terminam os últimos passos lado a lado
      if(t>5.1&&!walked){walked=true;for(const[e,s]of[[T,.66],[Y,-.66]]){const q=lugar(s);e.pos.set(q.x+dx*.9,G.world.heightAt(q.x+dx*.9,q.z+dz*.9),q.z+dz*.9);e.yaw=Math.atan2(-dx,-dz);e.vel.set(0,0,0);
          e.dest=Object.assign(q,{v:1.3,look:{x:cx+dx*6+sx*s,z:cz+dz*6+sz*s}});e.rig.flame.setRGB(1,.72,.30);}shot=null;}
      for(const e of[T,Y])if(walked&&!gone&&e.dest&&!e.resting&&Math.hypot(e.dest.x-e.pos.x,e.dest.z-e.pos.z)<.2){e.resting=true;e.rig.play('apoio',{dur:1,hit:.5,fade:.25});}
      // câmera
      let alvo,corte=false;
      if(t<1.0||!walked&&t<.9){const mx=(T.pos.x+Y.pos.x)/2,mz=(T.pos.z+Y.pos.z)/2,sep=Math.hypot(T.pos.x-Y.pos.x,T.pos.z-Y.pos.z),my=G.world.heightAt(mx,mz);
        let ax=Y.pos.z-T.pos.z,az=T.pos.x-Y.pos.x;const al=Math.hypot(ax,az)||1;ax/=al;az/=al;if(ax*dx+az*dz<0){ax=-ax;az=-az;}
        const bx=ax+dx*.6,bz=az+dz*.6,bl=Math.hypot(bx,bz)||1,d=clamp(2.0+sep*.6,3.4,7.5);alvo={x:mx+bx/bl*d,y:my+1.55,z:mz+bz/bl*d,lx:mx,ly:my+.95,lz:mz};}
      else if(!walked){ // plano do rosto: perto, um pouco abaixo dos olhos para o chapéu não cobrir
        const e=t<2.95?T:Y,quem=e===T?1:2;corte=this.plano!==quem;this.plano=quem;
        e.rig.bonePos('head',H);F.setFromMatrixColumn(e.rig.mesh.skeleton.bones[4].matrixWorld,2).transformDirection(e.rig.mesh.matrixWorld);F.y=0;F.normalize();
        const sc=e.rig.scale||1,k=quem===1?.22:-.22,c=Math.cos(k),sn=Math.sin(k),fx=F.x*c+F.z*sn,fz=F.z*c-F.x*sn,d=(.95-(t-(quem===1?1:2.95))*.05)*sc,ey=H.y+.06*sc;
        alvo={x:H.x+fx*d,y:ey-.07*sc,z:H.z+fz*d,lx:H.x,ly:ey-.015,lz:H.z};}
      else{const perto=t>6&&t<fim-.4,d=perto?2.75:4.6,h=perto?1.55:2.2;alvo={x:cx+dx*d+sx*.3,y:gy+h,z:cz+dz*d+sz*.3,lx:cx,ly:gy+(t>fim-.4?1.9:1.22),lz:cz};}
      if(!shot||corte){shot=Object.assign({w:1},alvo);G.cam.shot=shot;}else{const k=1-Math.exp(-dt*3);for(const key in alvo)shot[key]+=(alvo[key]-shot[key])*k;}
      if(t>.1)G.cam.shot=shot;
      for(const e of[T,Y])if(e.uLant)e.uLant.value=1*clamp((t-1.0)/.8)*(1-clamp(t-fim))*(.96+.04*Math.sin(t*9));
      if(t>.2&&p&&p.rig&&!ren){ren=p.rig.root;ren.visible=false;} // o plano é dos dois
      // naginata em pé, o conto apoiado no chão, ao lado da mão direita
      if(!gone){const bones=T.rig.mesh.skeleton.bones,H0=W.setFromMatrixPosition(bones[12].matrixWorld);bones[21].matrixWorld.makeTranslation(H0.x-.13,.86,H0.z-.02);}
      while(i<falas.length&&t>=falas[i].at){const q=falas[i++];this.line(q.f,q.d+(falas[i]?.f.text.startsWith('...')?falas[i].d:0));const e=q.f.who==='Tobei'?T:q.f.who==='Yahei'?Y:null;if(e&&!e.resting)e.rig.play('parry',{dur:.5,hit:.35});}
      // apagam a lanterna juntos
      if(t>fim-.6&&!this.reach){this.reach=true;for(const e of[T,Y])e.dest.look={x:Ln.x,z:Ln.z};}
      if(t>fim)Ln.set(clamp(1-(t-fim)/.7));
      if(t>fim+.4&&!out){out=true;G.audio.sfx('yk_crack',{pos:{x:Ln.x,y:Ln.y,z:Ln.z},vol:.35,pitch:1.8});V.set(Ln.x,Ln.y,Ln.z);G.fx.burst(V,0xffd8a0,14);}
      // descem: viram as costas para a torre e somem escada abaixo, desfazendo-se em luz
      if(t>fim+1.1&&!gone){gone=true;if(ren){ren.visible=true;ren=null;}for(const[e,s]of[[T,1.9],[Y,-1.9]]){e.rig.stop();const q=lugar(s);e.dest={x:q.x-dx*2.6,z:q.z-dz*2.6,v:1.1};e.sfx('yk_free',{pos:e.pos});chest(e,V,1);G.fx.soul(V,e.rig.flame,1.6);}}
      if(gone)for(const e of[T,Y])e.rig.release(clamp((t-fim-1.8)/2.8));
      if(t>fim+4.6){if(ren)ren.visible=true;return end();}
      return true;
    });
  }
  endScene(){}
  partGone(){if(--this.parts<=0)this.dispose();}
  dispose(){
    if(this.disposed)return;this.cena&&this.endScene();this.disposed=true;if(this.shot&&this.G.cam.shot===this.shot)this.G.cam.shot=null;
    for(const e of this.both)e.dispose();this.lantern.dispose();this.ui.root.remove();
  }
}
export function spawnGemeos(G,o){combatState(G);return new Duo(G,o);}
export const GEMEOS_ATTACKS=A;
