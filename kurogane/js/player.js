// Ren: movimento, combo, pesado carregável, aparar/bloquear, esquiva, arco, finalizador, cura e travar mira.
import * as THREE from 'three';
import {createCharacter} from './characters.js';
import {angleDelta,dampAngle,clamp,damp,smooth} from './util.js';
import {BLADE,SPEAR,PIERCE,HEAVY,YHEAVY,COMBO,DASH,BACK,WALL,RIPOSTE,SAIDA,GARCA,SEQ,REACT,playAlt} from './combat_moves.js';
import {resetCombat,queryArc,queryLine,chest,playerStrike} from './combat.js';

const NOW={stats:{dmg:1,speed:1,posture:1,range:1,crit:0,arrows:0},special:{},slot:'lamina',id:'fio_antigo'};
const CHARGE=.8,DODGE_T=.46,DODGE_D=4.3,BUF=.32,QLIFE=1.05,NOEFF={hp:0,stamina:0,flasks:0,crit:0,killHeal:0,parry:0,poise:0,armor:1,dodgeCost:1,blockCost:1,stealth:1,echo:1,loot:1,dmg:1,staminaRegen:1,flaskPower:1};
const V=new THREE.Vector3(),D=new THREE.Vector3(),E=new THREE.Vector3(),T=new THREE.Vector3();
const ACTS=['dodge','guard','heal'];

export function createPlayer(G,o){
  resetCombat(G);
  const run=G.run,st=Object.assign({hp:0,stamina:0,dmg:1,flasks:0,arrows:0,echo:1,parry:0},G.meta.stats()),m=()=>run.mods;
  let wpn=G.home?.weapon?.('main')||NOW,bow=G.home?.weapon?.('arco')||NOW;const home=()=>!!G.atHome,knows=id=>!!G.home?.knows?.(id);
  const armorOf=()=>{const g=G.home?.armorItem?.();return g?{id:g.id,...g.look,look:g.look}:null;};
  const heir=G.heir?.();const rig=createCharacter(G,'ren',{weapon:wpn,armor:armorOf(),...(heir?{skin:'aluno',variant:heir.variant}:{})});rig.setBow?.(bow);G.scene.add(rig.root);
  const p={kind:'player',type:'ren',name:heir?.name||'Ren',pos:new THREE.Vector3(o.x,G.world.heightAt(o.x,o.z),o.z),vel:new THREE.Vector3(),yaw:o.yaw||0,radius:.4,height:1.8,
    posture:0,maxPosture:100,alive:true,state:'move',t:0,rig,elite:false,level:1,aiming:false,draw:0,lock:null,combo:0,dmg:st.dmg||1,hidden:false,noise:0,busy:false,guarding:false,charge:0,
    hp:0,maxHp:0,stamina:0,maxStamina:0,flasks:0,maxFlasks:0,arrows:0,maxArrows:0,execTarget:null,parries:0};
  let ironSeen=false;
  p.eff=NOEFF;p.critBonus=k=>p.eff.crit+(k==='arrow'?bow.stats.crit||0:k==='light'||k==='heavy'?wpn.stats.crit||0:0);
  p.burnBonus=()=>wpn.special.burn||0;
  const rearm=()=>{wpn=G.home?.weapon?.('main')||NOW;bow=G.home?.weapon?.('arco')||NOW;p.weapon=wpn;p.bow=bow;p.lance=wpn.slot==='lanca';};rearm();
  const offHome=G.bus.on('home:change',d=>{if(!['equip','upgrade','build','wear','gear'].includes(d.what))return;rearm();if(d.what==='wear'||d.what==='gear')rig.setArmor?.(armorOf());if(d.what==='equip'){rig.setWeapon?.(wpn);rig.setBow?.(bow);}const s2=G.meta.stats();st.hp=s2.hp;st.arrows=s2.arrows;p.refresh();if(home())p.hp=p.maxHp;});
  p.refresh=()=>{const q=m(),f=p.eff=Object.assign({},NOEFF,G.home?.effects?.());p.maxHp=Math.round(100+st.hp+q.hp+f.hp);p.maxStamina=Math.round(100+st.stamina+q.stamina+f.stamina);p.maxFlasks=3+st.flasks+q.flasks+f.flasks;p.maxArrows=10+st.arrows+q.arrows;p.dmg=(st.dmg||1)*f.dmg;if(q.ironWill&&!ironSeen){ironSeen=true;p.ironWill=1;}};
  p.ironWill=0;p.refresh();
  p.stamina=p.maxStamina;p.hp=run.hp!=null&&!home()?clamp(run.hp,1,p.maxHp):p.maxHp;
  // entre fases Ren recebe um respiro: +1 frasco e +4 flechas, até o limite
  p.flasks=run.flasks!=null?Math.min(p.maxFlasks,run.flasks+1):p.maxFlasks;p.arrows=run.arrows!=null?Math.min(p.maxArrows,run.arrows+4):p.maxArrows;
  let hitI=0,comboSent=false,lastAnim='',moved=0,reach=0,atkE=null,atkT=0,qn=0,finN=(G.combat.rng.next()*3)|0,ripT=0,altR=0,focus=0,braced=0;const QA=['','','',''],QT=[0,0,0,0],shot={x:0,y:0,z:0,lx:0,ly:0,lz:0,w:0};p.seq='';p.hits=0;p.hitsT=0;p.stuck=0;
  let buf=null,bufT=0,regenT=0,parryT=0,lastGuard=-9,guardHeld=false,iT=0,atk=null,hitDone=false,slashed=false,lungeV=0,mul=1,comboT=0,resT=0,kx=0,kz=0,ddx=0,ddz=0,dodged=false,windT=0,riposteT=0,respT=0,saidaT=0,sx0=0,sz0=0,
    stepD=0,grassT=0,execT=0,exec=null,healed=false,swapT=0,flick=0,autoLock=false,sprintT=0,sprinting=false,chargeFull=false,fireBuf=false,burnT=0,burnD=0,burnTick=0,recT=0,knockT=0,emptyT=0,fireT=0,lastEnemyHit=0,healGain=0;
  const inp=G.input,sfx=(n,x)=>G.audio.sfx(n,x);

  const set=s=>{p.state=s;p.t=0;p.busy=s==='finisher';p.atkHeavy=false;};// atkHeavy: golpe pesado ou final pesado de combo em andamento
  const moveYaw=()=>{const mv=inp.move;return Math.hypot(mv.x,mv.y)>.2?Math.atan2(Math.sin(G.cam.yaw)*mv.y-Math.cos(G.cam.yaw)*mv.x,Math.cos(G.cam.yaw)*mv.y+Math.sin(G.cam.yaw)*mv.x):null;};
  const spend=n=>{p.stamina=Math.max(0,p.stamina-n);regenT=p.stamina<=0?.75:.42;};
  const targetOK=e=>e&&e.alive&&!e.gone;

  // alvo mais plausível para o golpe, pela direção desejada
  function findTarget(yaw,range,cone){
    if(targetOK(G.cam.target)&&Math.hypot(G.cam.target.pos.x-p.pos.x,G.cam.target.pos.z-p.pos.z)<range+3+G.cam.target.radius&&moveYaw()===null)return G.cam.target;
    let best=null,bs=1e9;
    for(const e of G.enemies){if(!e.alive)continue;const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z,d=Math.hypot(dx,dz)-e.radius;if(d>range)continue;
      const a=Math.abs(angleDelta(yaw,Math.atan2(dx,dz)));if(a>cone&&d>1.2)continue;const s=d+a*2+(e===G.cam.target?-1.2:0);if(s<bs){bs=s;best=e;}}
    return best;
  }
  // inimigo que pode ser finalizado (postura quebrada) ou surpreendido
  function findExec(){
    let best=null,bs=1e9;
    for(const e of G.enemies){if(!e.alive||e.invuln)continue;const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z,d=Math.hypot(dx,dz)-e.radius;if(d>2.9)continue;
      const a=Math.abs(angleDelta(p.yaw,Math.atan2(dx,dz)));if(a>1.5&&d>1.2)continue;
      let ok=e.state==='stagger';
      if(!ok&&e.unaware&&e.kind!=='boss'&&d<2.4)ok=Math.abs(angleDelta(e.yaw,Math.atan2(-dx,-dz)))>1.7||p.hidden;
      if(ok&&d<bs){bs=d;best=e;}}
    return best;
  }
  function clearAct(){p.ghost=false;p.airY=0;rig.trail(false);rig.setGuard(false);if(p.aiming)endAim();p.guarding=false;p.charge=0;atk=null;}
  function endAim(){p.aiming=false;p.draw=0;fireBuf=false;rig.setAim(false,0);}

  function startAttack(a,charge=0){
    clearAct();p.rush=!a.heavy&&qn>=3?1.14:1;const as=m().atkSpeed*(wpn.stats.speed||1)*p.rush,mv=moveYaw(),want=mv??p.yaw,touch=G.isTouch||inp.device==='touch',away=a.mo==='away';
    atk=a;hitI=0;hitDone=slashed=comboSent=false;p.dur=a.dur/as;p.hitT=p.dur*a.hit;p.charge=charge;set('attack');p.atkHeavy=!!a.heavy;p.ghost=a.mo==='through';lastAnim=a.anim;moved=0;
    const rg=a.range*wpn.stats.range*(a.far2?2:1);p.rg=rg;sx0=p.pos.x;sz0=p.pos.z;
    const e=findTarget(away&&atkT?atkT:want,a.look||(touch?5.2:3.9)+(a.heavy?.5:0)+(rg-a.range),a.dash?.7:away||saidaT>0&&mv===null?Math.PI:touch?2.2:1.35);atkE=e;
    if(e){p.aimYaw=yawOf(e);const d=Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z)-e.radius-(1.15+(p.lance&&!a.dash&&!a.look?.75:0));
      reach=a.mo==='through'?Math.min(a.reach,d+1.15+e.radius*2+1.5):a.mo==='retreat'?-1.7:clamp(d,0,a.dash||a.look?a.reach:a.reach*(touch?1.3:1));}
    else{p.aimYaw=want;reach=a.mo==='retreat'?-1.7:a.mo==='through'?3:a.dash||a.look?a.reach*(a.look&&!a.dash?.7:1):mv!==null?.9:.45;}
    // bônus consumidos pelo golpe
    mul=1;if(windT>0&&m().dodgeBuff){mul+=m().dodgeBuff;windT=0;}if(riposteT>0&&m().parryBuff){mul+=m().parryBuff;riposteT=0;}
    if(respT>0){mul+=.8;respT=0;}if(a.saida)mul+=.6;
    if(mul>1){rig.tip(V);G.fx.burst(V,0xc8f0ff,8);}
    if(a.cost>0)spend(a.cost);playAlt(rig,a.anim,a.alt,{dur:p.dur,hit:a.hit,fade:.05});rig.trail(true);if(a.heavy)sfx('cloth',{vol:.4});
  }
  const yawOf=e=>Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z);
  // deslocamento do golpe: antecipa parado, explode junto com o corte e assenta; devolve a posição (m) no tempo t
  function path(a,t){
    if(a.mo==='through')return reach*smooth(.12,1,t/(p.dur*.66));
    if(a.mo==='retreat')return reach*smooth(0,1,t/(p.hitT*.62));
    const f=reach*smooth(.08,.96,t/p.hitT);
    return a.mo==='away'?f-2.5*smooth(0,1,(t-p.hitT)/(p.dur-p.hitT)*1.25):f+(t>p.hitT?.22*smooth(0,1,(t-p.hitT)/.22):0);
  }
  function doHit(){
    const a=atk,q=m(),W=wpn.stats,full=p.charge>=1,c=p.charge,charged=a.id[0]==='h'||a.id==='yh',spin=full&&charged&&knows('redemoinho');
    const base=(charged?a.base*(1+1.1*c):a.base)*W.dmg*(spin?1.25:1)*(a.pierce?wpn.special.pierce3||1:1),post=(charged?a.posture*(1+.9*c):a.posture)*W.posture;
    let list;
    if(a.dash||a.mo==='through')list=queryLine(G,sx0,sz0,p.aimYaw,a.dash?Math.hypot(p.pos.x-sx0,p.pos.z-sz0)+p.rg:reach+.6,a.line);
    else list=a.line?queryLine(G,p.pos.x,p.pos.z,p.yaw,p.rg,a.line):queryArc(G,p.pos.x,p.pos.z,p.yaw,p.rg+(full?.4:0),spin?Math.PI:a.half);
    if(spin||a.ring){V.set(p.pos.x,p.pos.y+.08,p.pos.z);if(spin)G.fx.ring(V,{r:p.rg+.4,color:0xe8f4ff});for(let i=1;i<4;i++){V.set(p.pos.x,p.pos.y+1.1,p.pos.z);G.fx.slash(V,p.yaw+i*1.57,{color:0xe8f4ff,scale:spin?1.3:p.rg/2.35,tilt:.05,strong:true});}}
    let n=0;
    for(const e of list){const r=playerStrike(G,e,{kind:a.heavy?'heavy':'light',base,posture:post,mul,heavy:a.heavy&&!a.hits,push:a.push*(1+c*.6),react:a.react,stop:a.stop,wall:a.react==='wall',air:a.combo==='garra'});if(r!=='none')n++;}
    breakAt(p.pos.x+Math.sin(p.yaw)*(a.half>=3?0:p.rg*.6),p.pos.z+Math.cos(p.yaw)*(a.half>=3?0:p.rg*.6),a.half>=3?p.rg:a.line?.9:1.35);
    if(n){G.cam.kick(a.heavy?.5:a.combo?.4:a.third?.26:.1);lastEnemyHit=G.time;p.hits=(p.hitsT>0?p.hits:0)+n;p.hitsT=2.2;if(a.sweep&&wpn.special.sweepHeal)p.heal(wpn.special.sweepHeal,true);
      if(a.combo&&!comboSent){comboSent=true;const k=G.home?.combos?.(wpn.slot)?.find(x=>x.id===a.combo);p.lastCombo=a.combo;G.bus.emit('combo',{id:a.combo,name:k?.name||a.combo});}}
    if(a.third&&q.windBlade){G.projectiles.blade({x:p.pos.x+Math.sin(p.yaw)*.8,z:p.pos.z+Math.cos(p.yaw)*.8,yaw:p.yaw,dmg:a.base*W.dmg*q.windBlade*q.light});sfx('swing_heavy',{vol:.5,pitch:1.4});}
    if(charged&&full){const x=p.pos.x+Math.sin(p.yaw)*1.4,z=p.pos.z+Math.cos(p.yaw)*1.4;V.set(x,G.world.heightAt(x,z)+.05,z);G.fx.dust(V,10);
      if(q.quake){G.projectiles.blast({x,z,r:4.5,dmg:base*q.quake*q.heavy,posture:25,color:0xd8b070});G.cam.shake(.5);}else G.cam.shake(.25);}
  }
  const breakAt=(x,z,r)=>{G.world.breakAt?.(x,z,r);};
  // há obstáculo logo atrás do inimigo?
  function wallBehind(e){const y=yawOf(e),dx=Math.sin(y),dz=Math.cos(y),w=G.world,x=e.pos.x+dx*(e.radius+.75),z=e.pos.z+dz*(e.radius+.75),r=w.resolveCircle(x,z,.3);return Math.hypot(r.x-x,r.z-z)>.12||w.segmentBlocked(e.pos.x,e.pos.z,x,z,e.pos.y+.7);}
  // variação do golpe: sorteia a forma e nunca repete a última animação
  const pickVar=L=>{if(L.length<2)return L[0];const a=L[Math.random()<.5?0:1];return a.anim===lastAnim?L[a===L[0]?1:0]:a;};
  function startCharge(){clearAct();chargeFull=false;set('charge');rig.play('charge',{dur:CHARGE,hit:.9,loop:false});}
  function startDodge(){
    clearAct();const mv=moveYaw(),tg=targetOK(G.cam.target)?G.cam.target:null;let y;
    if(mv!==null)y=mv;else y=(tg?Math.atan2(tg.pos.x-p.pos.x,tg.pos.z-p.pos.z):p.yaw)+Math.PI;
    ddx=Math.sin(y);ddz=Math.cos(y);dodged=false;set('dodge');p.seq='';qn=0;spend(20*m().dodgeCost*p.eff.dodgeCost);if(mv!==null)p.yaw=y;
    iT=Math.max(iT,.3);rig.play('dodge',{dur:DODGE_T,hit:.4,fade:.04});sfx('dodge');G.fx.dust(p.pos,5);fireT=0;p.kb=mv===null;
  }
  function startGuard(){
    if(p.state!=='guard')clearAct();
    const fresh=G.time-lastGuard;qn=0;parryT=(.18+st.parry+m().parry+p.eff.parry)*(fresh<.4?.55:1)+(G.isTouch?.03:0);lastGuard=G.time;
    set('guard');p.guarding=true;guardHeld=true;rig.play('parry',{dur:.26,hit:.35,fade:.03});rig.setGuard(true);sfx('cloth',{vol:.5,pitch:1.3});
    const e=findTarget(p.yaw,5,2.4);if(e)p.yaw=dampAngle(p.yaw,Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z),1,.6);
  }
  function startHeal(){
    if(p.flasks<=0){if(emptyT<=0){emptyT=1.5;G.ui.toast('Os frascos acabaram');sfx('ui_back');}return false;}
    if(p.hp>=p.maxHp)return false;clearAct();healed=false;set('heal');rig.play('heal',{dur:.95,hit:.5});return true;
  }
  function startExec(e){
    clearAct();qn=0;exec=e;hitDone=false;set('finisher');p.stealthKill=e.state!=='stagger';const boss=e.kind==='boss',pair=!boss&&!p.stealthKill;
    let others=0;for(const x of G.enemies)if(x!==e&&x.alive&&x.alert)others++;
    p.big=boss||e.elite||e.cfg?.captain||!others;finN=finN%3+1;p.pairD=pair?1.1+Math.max(0,e.radius-.45)*1.2:e.radius+1.05;
    p.dur=pair?1.65:1.05;p.hitT=p.dur*(pair?.62:.46);p.mark=0;iT=Math.max(iT,p.dur+.3);e.beginExec();p.aimYaw=yawOf(e);
    const o={dur:p.dur,hit:pair?.62:.46,fade:.08};p.paired=false;
    if(pair){playAlt(rig,'fin'+finN,'finisher',o);p.paired=playAlt(e.rig,'fin'+finN+'_v',null,o);e.paired=p.paired;}
    else{rig.play('finisher',o);}
    rig.trail(true);sfx(pair?'fin_grab':'finisher');G.slowmo(.5,.25);
    // câmera ao lado da dupla, do lado que já está mais perto da câmera atual
    const mx=(p.pos.x+e.pos.x)*.5,mz=(p.pos.z+e.pos.z)*.5,rx=-Math.cos(p.aimYaw),rz=Math.sin(p.aimYaw),cx=G.camera.position.x-mx,cz=G.camera.position.z-mz,w=G.world;let sd=cx*rx+cz*rz>=0?1:-1;
    const D2=boss?5.2:2.7+e.radius;if(w.segmentBlocked(mx,mz,mx+rx*sd*D2,mz+rz*sd*D2,p.pos.y+1.3)&&!w.segmentBlocked(mx,mz,mx-rx*sd*D2,mz-rz*sd*D2,p.pos.y+1.3))sd=-sd;
    p.shotS=sd;p.shotD=D2;
  }
  function execCam(){
    const e=exec,s=shot,b=e.kind==='boss',fx=Math.sin(p.aimYaw),fz=Math.cos(p.aimYaw),rx=-fz*p.shotS,rz=fx*p.shotS,mx=(p.pos.x+e.pos.x)*.5,mz=(p.pos.z+e.pos.z)*.5,k=p.t/p.dur,D2=p.shotD*(1-.14*k);
    s.x=mx+rx*D2-fx*(1.15-.5*k);s.z=mz+rz*D2-fz*(1.15-.5*k);s.y=p.pos.y+(b?1.5:1.2)+.15*k;s.lx=mx+fx*.1;s.lz=mz+fz*.1;s.ly=p.pos.y+(b?1.75:1.02);s.w=p.big?1:.5;G.cam.shot=s;
  }
  function doExec(){
    const e=exec;if(!e||!e.alive)return;const q=m(),boss=e.kind==='boss',tough=boss||e.cfg?.captain||e.elite||e.type==='bruto';
    const wd=wpn.stats.dmg,base=boss?e.maxHp*Math.max(.07,.13-.015*Math.max(0,(e.breaks||1)-1)):tough?Math.max(90*p.dmg*q.dmg*wd,e.maxHp*.45):e.maxHp*2;
    const was=e.broken;playerStrike(G,e,{kind:'finisher',base,flat:base*(boss?clamp(p.dmg*q.dmg*wd,1,1.15):1),posture:0,heavy:true,push:p.paired?0:1.5,stealth:false,unblockable:true});
    G.cam.kick(1);G.cam.shake(.6);G.slowmo(.3,.3);chest(e,V);G.fx.burst(V,p.stealthKill?0x9fb8ff:0xffd070,18);if(was)G.bus.emit('finisher',{enemy:e});
    if(knows('brado')){V.copy(p.pos);V.y+=.06;G.fx.ring(V,{r:6,color:0xffe0a0});sfx('bell',{vol:.7});for(const x of G.enemies)if(x!==e&&x.alive&&!x.unaware&&Math.hypot(x.pos.x-p.pos.x,x.pos.z-p.pos.z)<6+x.radius)x.addPosture(45*q.posture);}
    if(q.finisherHeal)p.heal(q.finisherHeal);
    if(q.eclipse){V.copy(p.pos);V.y+=.05;G.fx.ring(V,{r:10,color:0x8fa8ff});for(const x of G.enemies)if(x.alive&&Math.hypot(x.pos.x-p.pos.x,x.pos.z-p.pos.z)<10)x.slow(q.eclipse);}
    if(e.alive){const pr=e.paired;e.paired=false;if(was)e.endStagger(pr);e.set('recover');e.recT=pr?1.35:1.1;if(!pr)e.play('hurt',{dur:.9});if(e.wake&&!e.alert)e.wake();}
    p.stamina=Math.min(p.maxStamina,p.stamina+35);
  }

  // ---- arco ----
  function startBow(){
    if(p.arrows<=0){if(emptyT<=0){emptyT=1.5;G.ui.toast('Sem flechas');sfx('ui_back');}return;}
    clearAct();set('bow');p.aiming=true;p.draw=0;fireBuf=false;p.shot=0;rig.play('bow_draw',{dur:.55/bow.stats.speed,hit:1});rig.setAim(true,0);sfx('bow_draw');
  }
  function aimPoint(out){ // ponto do mundo sob a mira, com ajuda leve
    const c=G.camera,touch=G.isTouch||inp.device==='touch',assist=touch?.17:inp.device==="pad"?.11:.04;
    c.getWorldDirection(D);p.assist=null;let best=null,bs=1e9;const lk=targetOK(G.cam.target)?G.cam.target:null;
    if(lk)best=lk;
    else for(const e of G.enemies){if(!e.alive)continue;chest(e,E,.68);E.sub(c.position);const d=E.length();if(d>60||E.dot(D)<=0)continue;
      const an=Math.acos(clamp(E.dot(D)/d,-1,1)),tol=assist+e.radius*.55/d;if(an<tol&&an*30+d*.05<bs){const w=G.world;if(w.segmentBlocked(p.pos.x,p.pos.z,e.pos.x,e.pos.z,p.pos.y+1.4))continue;bs=an*30+d*.05;best=e;}}
    if(best){p.assist=best;chest(best,out,.7);
      // no mouse, respeita a altura da mira (permite acertar a cabeça)
      if(!lk&&!touch&&inp.device!=='pad'){const d=c.position.distanceTo(out),y=c.position.y+D.y*d;out.y=clamp(y,best.pos.y+best.height*.25,best.pos.y+best.height*.95);}
      const d=Math.hypot(out.x-p.pos.x,out.z-p.pos.z)/46;out.x+=(best.vel?.x||0)*d*.8;out.z+=(best.vel?.z||0)*d*.8;return out;}
    const w=G.world;let k=4;for(;k<70;k+=2){out.copy(c.position).addScaledVector(D,k);if(out.y<w.heightAt(out.x,out.z))break;}
    return out.copy(c.position).addScaledVector(D,k);
  }
  function shoot(){
    const q=m(),k=clamp(p.draw),pow=.55+.45*k,sp=46;p.arrows--;aimPoint(T);
    V.set(p.pos.x-Math.cos(p.yaw)*.12+Math.sin(p.yaw)*.45,p.pos.y+1.42,p.pos.z+Math.sin(p.yaw)*.12+Math.cos(p.yaw)*.45);
    D.copy(T).sub(V);const dist=D.length(),t=dist/sp;D.y+=.5*G.projectiles.grav*t*t;D.normalize();
    let mu=1;if(windT>0&&q.dodgeBuff){mu+=q.dodgeBuff;windT=0;}if(riposteT>0&&q.parryBuff){mu+=q.parryBuff;riposteT=0;}if(respT>0){mu+=.8;respT=0;}const bd=28*bow.stats.dmg;
    const a={from:V,dir:D,speed:sp,dmg:bd*pow,posture:9*bow.stats.posture,bell:k>=1?bow.special.bell||0:0,friendly:true,owner:p,fire:!!q.fireArrow,mul:mu};G.projectiles.arrow(a);
    if(q.twin){const x=D.x,z=D.z;for(const s of [-.055,.055]){D.x=x*Math.cos(s)+z*Math.sin(s);D.z=z*Math.cos(s)-x*Math.sin(s);a.dmg=bd*pow*q.twin;a.sub=true;a.bell=0;a.posture=4;G.projectiles.arrow(a);}}
    sfx('bow_shoot');rig.play('shoot',{dur:.38,hit:.12});G.cam.kick(.18);spend(6);p.draw=0;fireBuf=false;p.shot=.38;p.noise=Math.max(p.noise,5);
  }

  // ---- cura, dano, morte ----
  p.heal=(n,quiet)=>{if(!p.alive||n<=0)return 0;const g=Math.min(n,p.maxHp-p.hp);if(g<=0)return 0;p.hp+=g;chest(p,V);G.fx.burst(V,0x8fe0a0,quiet?4:12);G.ui.dmg(V,Math.round(g),'heal');G.bus.emit('player:heal',{n:g});return g;};
  p.burn=(dps,dur)=>{if(burnT<=0)burnTick=.5;burnD=dps;burnT=Math.max(burnT,dur);};
  function lose(n,h){
    p.hp-=n;if(p.hp>0)return false;
    if(p.ironWill){p.ironWill=0;p.hp=Math.round(p.maxHp*.3);iT=1.6;chest(p,V);G.fx.burst(V,0xffd070,24);G.fx.ring(p.pos,{r:4,color:0xffd070});sfx('bell');G.slowmo(.3,.5);G.ui.toast('Vontade de Ferro: você se recusa a cair');return false;}
    if(run.revive>0){run.revive--;p.hp=Math.round(p.maxHp*.5);p.stamina=p.maxStamina;iT=2.2;chest(p,V);G.fx.burst(V,0x9fe8ff,30);G.fx.ring(p.pos,{r:7,color:0x9fe8ff});sfx('bell');G.slowmo(.25,.7);G.cam.shake(.6);G.ui.toast('O sino toca uma vez mais: você se levanta');
      for(const e of G.enemies)if(e.alive&&Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z)<7){e.addPosture(40);const d=Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z)||1;if(e.kind!=='boss'){e.kx+=(e.pos.x-p.pos.x)/d*9;e.kz+=(e.pos.z-p.pos.z)/d*9;}}return false;}
    p.hp=0;p.alive=false;clearAct();G.cam.shot=null;burnT=0;set('dead');rig.play('death',{dur:1.6});rig.locomotion(0,0);sfx('death');G.slowmo(.3,1.1);G.cam.shake(.7);G.cam.target=null;p.lock=null;G.bus.emit('player:death',{from:h?.from||null});return true;
  }
  p.takeHit=h=>{
    if(!p.alive||home()||p.state==='finisher')return'none';
    if(iT>0){
      if(p.state==='dodge'&&!dodged&&h.kind!=='burn'){dodged=true;p.stamina=Math.min(p.maxStamina,p.stamina+12);if(p.t<.24){windT=3;G.slowmo(.45,.22);chest(p,V);G.fx.burst(V,0xc8f0ff,8);sfx('cloth',{vol:.8,pitch:1.5});}}
      return p.state==='dodge'?'dodged':'none';}
    const from=h.from,q=m(),dx=h.dir?.x||0,dz=h.dir?.z||0;
    const facing=(dx||dz)?Math.abs(angleDelta(p.yaw,Math.atan2(-dx,-dz))):0;
    rig.tip(V);
    if(p.state==='guard'&&parryT>0&&!h.unblockable&&!h.noParry&&facing<2.1){
      parryT=Math.max(parryT,.12);iT=.14;riposteT=3;ripT=1.1;if(knows('resposta'))respT=2;p.parries++;regenT=0;p.stamina=Math.min(p.maxStamina,p.stamina+22);
      chest(p,E,.7);E.x-=dx*.6;E.z-=dz*.6;G.fx.sparks(E,18);G.fx.hit(E,{kind:'spark'});sfx('parry');G.hitstop(.1);G.cam.shake(.3);G.cam.kick(.3);rig.play('parry',{dur:.3,hit:.2,fade:.02});rig.flash(0x6a6048);
      if(dx||dz)p.yaw=Math.atan2(-dx,-dz);if(q.parryHeal)p.heal(q.parryHeal);
      if(from&&h.kind!=='arrow'&&from.onParried)from.onParried((h.kind==='heavy'?42:30)*q.posture);
      G.bus.emit('player:parry',{enemy:from});return'parried';}
    if(p.state==='guard'&&!h.unblockable&&facing<1.9){
      const cost=(6+h.dmg*1.05)*q.blockCost*(knows('mao_firme')?.7:1)*p.eff.blockCost;chest(p,E,.7);E.x-=dx*.6;E.z-=dz*.6;G.fx.sparks(E,8);
      if(p.stamina>=cost*.5){spend(cost);kx+=dx*(h.kind==='heavy'?7:3.5);kz+=dz*(h.kind==='heavy'?7:3.5);sfx('block');G.hitstop(.04);G.cam.shake(.2);playAlt(rig,'block_hit','parry',{dur:.26,hit:.25,fade:.03});
        if(q.blockPosture&&from?.addPosture&&h.kind!=='arrow')from.addPosture(q.blockPosture*q.posture);
        const chip=h.kind==='heavy'?Math.round(h.dmg*.12*q.armor*p.eff.armor):0;if(chip){G.ui.dmg(E,chip,'player');lose(Math.min(chip,p.hp-1),h);}
        return'blocked';}
      p.stamina=0;regenT=.9;sfx('posture_break');h=Object.assign({},h,{dmg:h.dmg*.55,knock:false,guardBreak:true});}
    const d=Math.max(1,Math.round(h.dmg*q.armor*p.eff.armor));chest(p,V);G.fx.hit(V,{kind:h.kind==='heavy'?'heavy':'blood'});G.ui.dmg(V,d,'player');rig.flash(0x7a1c12);
    G.bus.emit('player:hit',{dmg:d,from});sfx('hurt');G.hitstop(h.kind==='heavy'?.1:.06);G.cam.shake(clamp(.25+d*.018,0,.9));
    iT=.5;kx+=dx*(h.knock?9:4);kz+=dz*(h.knock?9:4);
    if(lose(d,h))return'hit';
    const armored=p.eff.poise>0&&(p.state==='attack'&&atk?.heavy||p.state==='charge')&&!h.knock&&h.kind!=='heavy';
    if(!armored){clearAct();buf=null;qn=0;p.seq='';
      if(h.knock&&!h.small){set('knock');p.dur=1.2;iT=1.3;p.fly=h.from?.kind==='boss'?.5:0;if(p.fly)playAlt(rig,'launch','knock',{dur:1.2,hit:.42,fade:.04});else rig.play('knock',{dur:1.2});}
      else{set('hurt');p.dur=h.guardBreak?.75:.36;if(h.guardBreak)playAlt(rig,'guard_break','stagger',{dur:p.dur});else{const a=angleDelta(p.yaw,Math.atan2(-dx,-dz)),k=Math.abs(a)>.9?(a>0?'l':'r'):h.attack?.react||['l','head','r','gut'][altR=(altR+1)&3];playAlt(rig,REACT[k]||'hurt_gut','hurt',{dur:p.dur,fade:.03});}if(h.guardBreak)iT=.7;}}
    return'hit';
  };

  // ---- cancelamentos ----
  function can(a){
    const t=p.t;
    switch(p.state){
      case'move':return true;
      case'guard':return a==='guard'?t>.12:true;
      case'attack':{if(a==='light'||a==='heavy')return t>=(atk.hits?p.dur*atk.hits[atk.hits.length-1]:p.hitT)+atk.link*(qn>=2?.6:1)/(m().atkSpeed*wpn.stats.speed);if(a==='heal')return t>=p.dur*.85;return t<p.hitT*.55||t>=p.hitT+.03;}
      case'charge':return a!=='heavy'&&a!=='light';
      case'dodge':return a==='dodge'?t>.38:a==='guard'?t>.26:t>.3;
      case'hurt':return(a==='dodge'||a==='guard')&&t>p.dur*.55;
      case'knock':return a==='dodge'&&t>p.dur*.62;
      case'heal':return a==='dodge'||a==='guard'||t>.7;
      case'bow':return a!=='heavy';
      default:return false;}
  }
  function act(a){
    if(a==='dodge'){if(p.stamina<4)return false;startDodge();}
    else if(a==='guard')startGuard();
    else if(a==='heal')startHeal();
    else if(a==='heavy'){
      if(p.stamina<4)return false;const K=wpn.slot==='lanca'?'lanca':'lamina';
      if(sprinting&&p.state==='move'&&knows('investida')){sprinting=false;startAttack(GARCA[K]);endSeq();sfx('dodge',{vol:.8,pitch:.8});return true;}
      const id=p.seq&&comboT>0?SEQ[K][p.seq+'H']:null;
      if(id&&kc(id)){startAttack(COMBO[id]);endSeq();return true;}
      if(kc('parede')){const e=findTarget(moveYaw()??p.yaw,2.6,1.3);if(e&&!e.unaware&&wallBehind(e)){startAttack(WALL[K]);endSeq();return true;}}
      startCharge();}
    else{
      const K=wpn.slot==='lanca'?'lanca':'lamina';
      if(p.state!=='bow'){const e=findExec();if(e){startExec(e);return true;}}
      const my=moveYaw();
      if(saidaT>0&&knows('corte_saida')){startAttack(SAIDA[K]);saidaT=0;p.seq='L';comboT=p.dur+.45;return true;}
      if(ripT>0){ripT=0;startAttack(RIPOSTE[K]);p.seq='L';comboT=p.dur+.45;return true;}
      if(sprinting&&p.state==='move'&&kc('arranque')){sprinting=false;startAttack(DASH[K]);p.seq='L';comboT=p.dur+.45;return true;}
      if(comboT<=0)p.seq='';
      if(!p.seq&&my!==null&&kc('passo_atras')){const e=findTarget(my+Math.PI,3.4,.95);if(e&&!e.unaware){atkT=yawOf(e);startAttack(BACK[K]);endSeq();return true;}}
      if(p.seq==='H'&&kc(SEQ[K].HL)){startAttack(COMBO[SEQ[K].HL]);endSeq();return true;}
      if(p.seq==='H'||p.seq.length>=5)p.seq='';
      const n=p.seq.length;startAttack(n===2&&p.lance&&wpn.special.pierce3?PIERCE:pickVar((p.lance?SPEAR:BLADE)[n]));p.seq+='L';comboT=p.dur+.45;p.combo=n+1;}
    return true;
  }
  const kc=id=>!G.home?.knowsCombo||G.home.knowsCombo(id);
  function endSeq(){p.seq='';p.combo=0;comboT=0;}
  const ctl=()=>pickVar(p.lance?YHEAVY:HEAVY);
  function push(a){if(qn<4){QA[qn]=a;QT[qn]=QLIFE;qn++;}else if(a==='heavy'){QA[3]=a;QT[3]=QLIFE;}}
  function shift(){for(let i=1;i<qn;i++){QA[i-1]=QA[i];QT[i-1]=QT[i];}qn--;}
  let lightH=0,wasGo=false,fastT=0;
  function free(){p.ghost=false;set('move');atk=null;rig.trail(false);}

  function lockLogic(dt){
    const c=G.cam;swapT-=dt;
    if(!autoLock){autoLock=true;const b=G.enemies.find(e=>e.kind==='boss'&&e.alive);if(b)c.target=b;}
    const cur=c.target;
    if(cur&&!cur.alive){c.target=pickLock(null,0,14);}
    if(cur&&cur.alive&&Math.hypot(cur.pos.x-p.pos.x,cur.pos.z-p.pos.z)>(cur.kind==='boss'?60:26))c.target=null;
    if(inp.pressed('lock')){if(c.target){const o=c.target;c.target=null;p.lastLock=o;}else c.target=pickLock(null,0,24);if(c.target)sfx('ui_move',{vol:.6});}
    if(c.target&&!p.aiming){flick=flick*Math.exp(-6*dt)+inp.look.x;if(Math.abs(flick)>90&&swapT<=0){const n=pickLock(c.target,Math.sign(flick),24);if(n){c.target=n;sfx('ui_move',{vol:.6});}flick=0;swapT=.35;}}else flick=0;
    p.lock=c.target;
  }
  function pickLock(cur,side,range){
    let best=null,bs=1e9;const cy=cur?Math.atan2(cur.pos.x-p.pos.x,cur.pos.z-p.pos.z):G.cam.yaw;
    for(const e of G.enemies){if(!e.alive||e===cur)continue;const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z,d=Math.hypot(dx,dz);if(d>range)continue;
      const a=angleDelta(cy,Math.atan2(dx,dz));if(side){if(-a*side<=.02)continue;const s=Math.abs(a)*12+d*.3;if(s<bs){bs=s;best=e;}continue;} // olhar à direita = yaw menor
      if(Math.abs(a)>1.5&&d>7)continue;if(G.world.segmentBlocked(p.pos.x,p.pos.z,e.pos.x,e.pos.z,p.pos.y+1.5)&&d>8)continue;
      const s=d+Math.abs(a)*7+(e.alert?0:4);if(s<bs){bs=s;best=e;}}
    return best;
  }

  function physics(dt,vx,vz,k){
    p.vel.x=damp(p.vel.x,vx,k,dt);p.vel.z=damp(p.vel.z,vz,k,dt);const f=Math.exp(-8*dt),w=G.world;
    const sx=(p.vel.x+kx)*dt,sz=(p.vel.z+kz)*dt;kx*=f;kz*=f;
    const n=Math.max(1,Math.ceil(Math.hypot(sx,sz)/.35));for(let i=0;i<n;i++){const r=w.resolveCircle(p.pos.x+sx/n,p.pos.z+sz/n,p.radius);p.pos.x=r.x;p.pos.z=r.z;}
    p.pos.y=w.heightAt(p.pos.x,p.pos.z);
  }

  p.update=dt=>{
    if(!p.alive){physics(dt,0,0,8);p.t+=dt;sync(dt);return;}
    if(home()){homeUpdate(dt);return;}
    const q=m(),w=G.world,mv=inp.move,mag=Math.min(1,Math.hypot(mv.x,mv.y));
    p.t+=dt;if(iT>0)iT-=dt;if(parryT>0)parryT-=dt;if(comboT>0&&(comboT-=dt)<=0)p.seq='';if(ripT>0)ripT-=dt;if(p.hitsT>0)p.hitsT-=dt;if(windT>0)windT-=dt;if(riposteT>0)riposteT-=dt;if(respT>0)respT-=dt;if(p.state==='dodge')saidaT=.35;else if(saidaT>0)saidaT-=dt;if(emptyT>0)emptyT-=dt;p.noise=Math.max(0,p.noise-dt*8);
    if(burnT>0){burnT-=dt;burnTick-=dt;if(burnTick<=0){burnTick+=.5;const d=Math.max(1,Math.round(burnD*.5));if(iT<=0&&p.hp>d){chest(p,V);G.fx.burst(V,0xff7a2a,4);G.ui.dmg(V,d,'player');lose(d,null);}}}
    grassT-=dt;if(grassT<=0){grassT=.12;p.inGrass=!!w.inTallGrass(p.pos.x,p.pos.z);execT=0;p.execTarget=p.state==='finisher'?null:findExec();}
    p.hidden=p.inGrass&&!sprinting&&p.state!=='attack'&&p.state!=='charge';
    lockLogic(dt);
    // memória de comandos
    for(const a of ACTS)if(inp.pressed(a)){buf=a;bufT=BUF;qn=0;break;}
    // fila de golpes: guarda até 4 toques, para o ritmo da mão não precisar ser o da espada
    if(inp.pressed('heavy'))push('heavy');if(inp.pressed('light')&&p.state!=='bow')push('light');
    lightH=inp.held('light')?lightH+dt:0;if(!qn&&!buf&&G.isTouch&&lightH>.35&&p.state==='attack'&&!atk.heavy)push('light');
    for(let i=0;i<qn;i++)QT[i]-=dt;while(qn&&QT[0]<=0)shift();
    if(p.state==='bow'&&inp.pressed('light'))fireBuf=true;
    if(bufT>0){bufT-=dt;if(buf&&can(buf)&&act(buf))buf=null;}else buf=null;
    if(!buf&&qn&&can(QA[0])){const a=QA[0];if(act(a)){if(qn)shift();}}
    if(p.state==='move'&&inp.held('bow')&&(inp.pressed('bow')||p.arrows>0))startBow();
    else if(inp.pressed('bow')&&(p.state==='guard'||p.state==='attack'&&p.t>p.hitT+.1||p.state==='dodge'&&p.t>.3))startBow();
    if(p.state==='move'&&inp.held('guard'))startGuard0();
    if(!p.alive)return;

    let vx=0,vz=0,k=11.5,turn=0;const tg=targetOK(G.cam.target)?G.cam.target:null,my=moveYaw();
    switch(p.state){
      case'move':case'guard':case'heal':case'bow':case'charge':{
        const s=p.state;let sp=5.1;
        // corrida: botão, ou direcional no fim por mais de 0,9 s (toque e controle)
        const auto=(inp.device!=='kbm'||G.isTouch)&&mag>.94&&!tg;sprintT=auto?sprintT+dt:0;
        const danger=G.combat.alert,wants=s==='move'&&mag>.5&&(inp.held('sprint')||sprintT>.9);
        if(!wants||p.stamina<=0&&danger)sprinting=false;else if(p.stamina>12||!danger)sprinting=true;
        if(sprinting){sp=7.4;if(danger)spend(9*dt);p.noise=Math.max(p.noise,7);}
        if(s==='guard')sp=2.2;else if(s==='heal')sp=1.7;else if(s==='bow')sp=2.3;else if(s==='charge')sp=1.9;
        if(my!==null){vx=Math.sin(my)*sp*mag;vz=Math.cos(my)*sp*mag;k=sprinting?9.5:10.5;}else k=12.5;
        if(s==='bow')p.yaw=dampAngle(p.yaw,G.cam.yaw,20,dt);
        else if(tg&&!sprinting)p.yaw=dampAngle(p.yaw,Math.atan2(tg.pos.x-p.pos.x,tg.pos.z-p.pos.z),14,dt);
        else if(s==='guard'||s==='charge'){const e=findTarget(my??p.yaw,6,2.2);if(e)p.yaw=dampAngle(p.yaw,Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z),10,dt);else if(my!==null)p.yaw=dampAngle(p.yaw,my,9,dt);}
        else if(my!==null)p.yaw=dampAngle(p.yaw,my,15,dt);
        if(s==='guard'){p.guarding=true;if(!inp.held('guard')&&p.t>.24){p.guarding=false;rig.setGuard(false);free();}}
        else if(s==='heal'){if(!healed&&p.t>.95*.5){healed=true;p.flasks--;p.heal(Math.round((45*q.flaskPower+p.maxHp*.05)*p.eff.flaskPower*(run.bell?.flask||1)));sfx('heal');}if(p.t>=.95)free();}
        else if(s==='charge'){
          p.charge=clamp((p.t-.1)/(CHARGE-.1));
          if(p.charge>=1&&!chargeFull){chargeFull=true;rig.tip(V);G.fx.sparks(V,10);G.fx.burst(V,0xffd070,6);rig.flash(0x6a5430);sfx('telegraph',{vol:.7,pitch:1.5});}
          if(p.t>.08&&!inp.held('heavy')||p.t>1.9){const c=p.charge;startAttack(ctl(),c);p.seq='H';p.combo=0;comboT=p.dur+.45;}}
        else if(s==='bow'){
          if(p.shot>0){p.shot-=dt;if(p.shot<=0){if(p.arrows<=0||!inp.held('bow')){endAim();free();}else{rig.play('bow_draw',{dur:.55/bow.stats.speed,hit:1});sfx('bow_draw',{vol:.7});}}}
          else{p.draw=Math.min(1,p.draw+dt*bow.stats.speed/.55);if(!inp.held('bow'))fireBuf=true;if(fireBuf&&p.draw>=.45)shoot();}
          rig.setAim(p.state==='bow',clamp(-G.cam.pitch,-.9,.7));}
        break;}
      case'attack':{
        const a=atk,u=path(a,p.t),st=u-moved;moved=u;if(dt>1e-5){vx=Math.sin(p.aimYaw)*st/dt;vz=Math.cos(p.aimYaw)*st/dt;}k=400;
        if(p.t<p.hitT*.75&&atkE?.alive&&a.mo!=='through'){p.aimYaw=dampAngle(p.aimYaw,yawOf(atkE),10,dt);}
        if(p.ghost&&p.t>p.hitT+.05){if(atkE?.alive)p.yaw=dampAngle(p.yaw,yawOf(atkE),16,dt);if(p.t>p.dur*.7)p.ghost=false;}else p.yaw=dampAngle(p.yaw,p.aimYaw,p.t<p.hitT?26:9,dt);
        if(!slashed&&p.t>=(a.hits?p.dur*a.hits[hitI]:p.hitT)-.06){slashed=true;sfx(atk.heavy?'swing_heavy':'swing',{pitch:1+.045*p.seq.length});V.set(p.pos.x+Math.sin(p.yaw)*.7,p.pos.y+(a.low?.45:1.15),p.pos.z+Math.cos(p.yaw)*.7);if(atk.line&&atk.mo!=='through'){V.x+=Math.sin(p.yaw)*(p.rg-1.1);V.z+=Math.cos(p.yaw)*(p.rg-1.1);G.fx.sparks(V,mul>1?6:2);}else if(atk.combo!=='salto')G.fx.slash(V,p.yaw,{color:mul>1?0xc8f0ff:q.burn?0xffb070:0xffffff,strong:!!(atk.heavy||atk.combo),scale:(atk.heavy||atk.combo?p.rg/2.35*.86:Math.min(1.05,p.rg/2.35*.86))*(p.charge>=1?1.3:1),tilt:atk.tilt});}
        if(!hitDone&&p.t>=(a.hits?p.dur*a.hits[hitI]:p.hitT)){doHit();p.noise=Math.max(p.noise,6);if(a.hits&&++hitI<a.hits.length)slashed=false;else hitDone=true;}
        if(p.state==='attack'&&(p.t>=p.dur||hitDone&&p.t>p.hitT+atk.link+.08&&(!a.hits||p.t>p.dur*.8)&&a.mo!=='away'&&mag>.3&&!buf&&!qn))free();
        break;}
      case'dodge':{
        const u=clamp(p.t/DODGE_T),spD=DODGE_D*q.dodgeDist/DODGE_T*(1.55*Math.pow(1-u,1.25)+.32);vx=ddx*spD*.9;vz=ddz*spD*.9;
        if(u>.70&&my!==null){const bl=smooth(.70,1,u);vx=vx*(1-bl)+Math.sin(my)*5.1*mag*bl;vz=vz*(1-bl)+Math.cos(my)*5.1*mag*bl;p.yaw=dampAngle(p.yaw,my,10*bl,dt);}
        k=32;iT=Math.max(iT,p.t<.3?.02:0);
        if(q.dodgeFire){fireT-=dt;if(fireT<=0){fireT=.14;G.projectiles.fire({x:p.pos.x,z:p.pos.z,r:1.1,dur:2.5,dps:q.dodgeFire});}}
        if(p.t>=DODGE_T)free();break;}
      case'finisher':{
        const e=exec;p.yaw=dampAngle(p.yaw,p.aimYaw,25,dt);
        if(e&&p.t<p.hitT){const wd=p.pairD,dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z,d=Math.hypot(dx,dz)||1,g=(d-wd)*12;vx=dx/d*g;vz=dz/d*g;k=60;}
        // golpes de preparo e de remate da dupla (30% e 85%): só impacto, o dano é do golpe central
        if(p.paired&&e&&(p.mark===0&&p.t>=p.dur*.3||p.mark===1&&p.t>=p.dur*.85)){p.mark++;chest(e,V,.55);G.fx.hit(V,{kind:'blood'});sfx(p.mark===1?'hit':'hit_heavy',{vol:.8});G.cam.shake(.22);G.hitstop(.05);}
        if(!hitDone&&p.t>=p.hitT){hitDone=true;if(p.paired)sfx('finisher');doExec();}
        if(e){if(p.paired||e.alive)e.yaw=dampAngle(e.yaw,Math.atan2(p.pos.x-e.pos.x,p.pos.z-e.pos.z),p.t<p.hitT&&!p.stealthKill?18:0,dt);if(p.t<p.dur*.86)execCam();else G.cam.shot=null;}
        if(p.t>=p.dur*(p.paired?.94:.85)){exec=null;G.cam.shot=null;free();sfx('sheath',{vol:.6});}break;}
      case'hurt':case'knock':if(p.state==='knock'&&p.fly&&p.t<.5){const u=p.t/.5;p.airY=4*.75*u*(1-u);}else p.airY=0;if(p.t>=p.dur)free();break;
    }
    G.focus=focus=damp(focus,p.state==='finisher'&&p.t<p.dur*.8?(p.big?1:.6):0,p.state==='finisher'?9:5,dt);if(focus<.004)G.focus=focus=0;
    p.stuck=can('dodge')||p.state==='finisher'?0:p.stuck+dt; // tempo sem poder reagir (medido nos testes)
    physics(dt,vx,vz,k);
    // fôlego
    if(regenT>0)regenT-=dt;else if(p.stamina<p.maxStamina)p.stamina=Math.min(p.maxStamina,p.stamina+(p.state==='guard'?16:G.combat.alert?38:60)*q.stamRegen*p.eff.staminaRegen*dt);
    // passos
    const v=Math.hypot(p.vel.x,p.vel.z);if((p.state==='move'||p.state==='guard')&&v>.8){stepD+=v*dt;if(stepD>(sprinting?2.3:v>3?1.7:1.1)){stepD=0;sfx('step',{vol:sprinting?.8:.5,pos:p.pos});if(sprinting)G.fx.dust(p.pos,3);if(v>4)p.noise=Math.max(p.noise,p.inGrass?2.5:3.6);}}
    // poeira de pé ao arrancar e ao frear
    const go=sprinting||p.state==='attack'&&p.t<p.hitT&&!!atk?.look,quick=v>4.4;if(go&&!wasGo)G.fx.step?.(p.pos,1.5);if(quick)fastT=.12;else if(fastT>0&&(fastT-=dt)<=0&&v<2.6)G.fx.step?.(p.pos,1.2);wasGo=go;
    p.sprinting=sprinting;sync(dt);
  };
  // Na casa: só andar, correr e (se quiser) rolar; nada de luta nem de cansaço
  function homeUpdate(dt){
    const mv=inp.move,mag=Math.min(1,Math.hypot(mv.x,mv.y)),my=moveYaw();p.t+=dt;p.hp=p.maxHp;p.stamina=p.maxStamina;p.hidden=false;p.noise=0;p.lock=G.cam.target=null;p.execTarget=null;iT=0;buf=null;qn=0;G.focus=0;
    if(!['move','dodge'].includes(p.state)){clearAct();set('move');}
    let vx=0,vz=0,k=11.5;sprintT=(inp.device!=='kbm'||G.isTouch)&&mag>.94?sprintT+dt:0;sprinting=mag>.5&&(inp.held('sprint')||sprintT>1.2);
    if(p.state==='dodge'){const u=clamp(p.t/DODGE_T),spD=DODGE_D/DODGE_T*(1.55*Math.pow(1-u,1.25)+.32)*.9;vx=ddx*spD;vz=ddz*spD;
      if(u>.70&&my!==null){const bl=smooth(.70,1,u);vx=vx*(1-bl)+Math.sin(my)*3.9*mag*bl;vz=vz*(1-bl)+Math.cos(my)*3.9*mag*bl;p.yaw=dampAngle(p.yaw,my,10*bl,dt);}
      k=32;if(p.t>=DODGE_T)set('move');}
    else{const sp=sprinting?6.5:3.8;if(my!==null){vx=Math.sin(my)*sp*mag;vz=Math.cos(my)*sp*mag;k=sprinting?9.5:10.5;p.yaw=dampAngle(p.yaw,my,13,dt);if(inp.pressed('dodge')){startDodge();iT=0;p.stamina=p.maxStamina;}}else k=12.5;}
    physics(dt,vx,vz,k);const v=Math.hypot(p.vel.x,p.vel.z);if(p.state==='move'&&v>.8){stepD+=v*dt;if(stepD>(sprinting?2.2:1.4)){stepD=0;sfx('step',{vol:.45,pos:p.pos});}}
    p.sprinting=sprinting;sync(dt);
  }
  function startGuard0(){ // segurar o botão ao sair de outra ação: bloqueio sem janela de aparar
    clearAct();set('guard');p.guarding=true;rig.setGuard(true);
  }
  function sync(dt){
    const r=rig.root;r.position.copy(p.pos);r.position.y+=p.airY||0;r.rotation.y=p.yaw;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);if((p.state==='dodge'&&p.t<DODGE_T*.72)||p.state==='finisher'||p.state==='attack')rig.locomotion(0,0);else rig.locomotion(p.vel.x*c-p.vel.z*s,p.vel.x*s+p.vel.z*c);
    rig.update(dt);
  }
  p.invulnerable=()=>iT>0;
  p.dispose=()=>{offHome();G.scene.remove(rig.root);rig.dispose();};
  sync(0);
  return p;
}
