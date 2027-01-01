// Orquestração: laço principal, câmera e fluxo da partida.
import * as THREE from 'three';
import {Bus,makeRng,clamp,damp,dampAngle,angleDelta} from './util.js';
import {createInput} from './input.js';
import {lookFor} from './style.js';
import {createPost} from './post.js';
import {createWorld} from './world.js';
import {U} from './world_mat.js';
import {createMission,rollPaths} from './missions.js';
import {createPlayer} from './player.js';
import {updateEnemies} from './enemies.js';
import {spawnBoss} from './boss.js';
import {createProjectiles} from './combat.js';
import {rollBlessings,applyBlessing,defaultMods} from './blessings.js';
import {createFX} from './fx.js';
import {createUI} from './ui.js';
import {createAudio} from './audio.js';
import {createMeta} from './meta.js';
import * as STORY from './story.js';
import {createHome} from './home.js';
import {createHomeScene} from './home_scene.js';
import {spawnAlly,updateAllies} from './ally.js';
import {createCloud} from './cloud.js';
import {MAT} from './home_data.js';
import {createCutscene} from './cutscene.js';
import {createPace,storedAuto} from './pace.js';
import {createBench} from './bench.js';
import {openRegion,hearthLevel,isOpen} from './regions.js';
import {CHEGADA,SHIZUKU,YOKAIS_ALAGADA,DICAS_ALAGADA} from './story_alagada.js';
import './enemies_montanha.js';
import {spawnGemeos} from './boss_gemeos.js';
import {CHEGADA as CHEGADA_MO,DICAS_MONTANHA,GEMEOS,YOKAIS_MONTANHA} from './story_montanha.js';
import {MISSOES} from './story_regioes.js';
import './enemies_castelo.js';
import {spawnGeneral} from './boss_general.js';
import {playFinais} from './finais.js';
import {CHEGADA as CHEGADA_CA,DICAS_CASTELO,GENERAL,YOKAIS_CASTELO,FINAIS} from './story_castelo.js';
import {heirOf,heirLines,setFinal,applyFundo,fundoPremio,homeLine,HEIR_BOSS,HEIR_DEATH,HEIR_VICTORY} from './posjogo.js';

const TEST=window.__TEST||null;
const canvas=document.getElementById('game');
const G=window.__G={state:'boot',time:0,bus:new Bus(),enemies:[],allies:[],atHome:false,run:null,world:null,mission:null,player:null,STORY};
G.isTouch=TEST?.touch??(matchMedia('(pointer:coarse)').matches&&navigator.maxTouchPoints>0);
G.meta=createMeta(G);G.settings=G.meta.settings;G.home=createHome(G);G.cloud=createCloud(G);
const auto=()=>G.isTouch?storedAuto()||'media':'alta';
G.quality=TEST?.quality||(['baixa','media','alta'].includes(G.settings.quality)?G.settings.quality:auto());
const renderer=G.renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
G.scene=new THREE.Scene();G.camera=new THREE.PerspectiveCamera(58,1,.1,900);
// no celular a cena sai em menos pontos que a tela (a interface em HTML segue nítida); só a 'alta' muda de tamanho ao ajustar
const ISO_PITCH=38*Math.PI/180,ISO_DIST=16;
const isoOn=()=>G.settings?.cameraMode==='iso30'&&!!G.world&&G.world.kind!=='sanctuary';
const syncIso=()=>{const on=isoOn(),hideOut=on&&G.quality!=='alta';U.uIso.value=on?1:0;G.world?.setIso?.(on);G.scene.traverse(m=>{if(m.isMesh&&m.userData.outline)m.layers.set(hideOut?31:0);});};
let post,testScale=1;
function resize(){
  const cap={baixa:G.isTouch?1.3:1.5,media:G.isTouch?1.5:2,alta:2}[G.quality],dpr=TEST&&!TEST.dpr?1:Math.min(devicePixelRatio||1,cap);
  renderer.setPixelRatio(dpr*(G.quality==='alta'?(G.renderScale||1)*testScale:1));
  renderer.setSize(innerWidth,innerHeight,false);
  G.camera.aspect=innerWidth/innerHeight;G.camera.fov=isoOn()?(innerWidth<innerHeight?42:32):(innerWidth<innerHeight?72:58);G.camera.updateProjectionMatrix();post?.rebuild();
}
resize();post=createPost(G);addEventListener('resize',resize);
// troca de qualidade sem refazer o mapa
const setTier=q=>{G.quality=q;resize();G.world?.setTier(q);syncIso();};
const pace=createPace(G,{quality:q=>{setTier(q);pace.reset();},rescale:()=>{if(G.quality==='alta')resize();},auto:()=>(G.settings.quality||'auto')==='auto'});
G.setQuality=q=>{G.settings.quality=q;pace.reset();setTier(q==='auto'?auto():q);G.meta.save();};
G.setCameraMode=m=>{G.settings.cameraMode=m==='iso30'?'iso30':'tp';G.meta.save();if(G.world?.kind!=='sanctuary'){const on=isoOn();G.cam.pitch=on?ISO_PITCH:.14;camD=on?ISO_DIST:G.cam.dist;resize();syncIso();}};

let stopT=0,slowT=0,slowS=1,hurt=0,shake=0,kick=0;
G.hitstop=s=>{stopT=Math.max(stopT,Math.min(s,.18));};
G.slowmo=(s,t)=>{slowS=s;slowT=t;};
G.cam={yaw:Math.PI,pitch:.16,dist:4.6,target:null,shake(a){if(G.settings.shake!==false)shake=Math.min(1.2,Math.max(shake,a));},kick(a){kick=a;}};
G.input=createInput(G,canvas);G.fx=createFX(G);G.audio=createAudio(G);G.projectiles=createProjectiles(G);G.ui=createUI(G);
G.bus.on('player:hit',()=>{hurt=1;});
G.cutscene=createCutscene(G);
// depois de 'Descansar' quem fala no lugar de Ren é o aluno
{const d=G.ui.dialog;G.ui.dialog=l=>d.call(G.ui,heirLines(G,l));}
G.heir=()=>heirOf(G.meta.data);G.homeLine=job=>homeLine(G,job);

const eye=new THREE.Vector3(),head=new THREE.Vector3(),look=new THREE.Vector3();const shotP=new THREE.Vector3(),shotL=new THREE.Vector3();let camD=4.6,menuT=0,shotW=0;
function camera(dt){
  const c=G.camera,p=G.player,k=G.cam;
  if(G.state==='cut'&&G.cutscene.camera(c))return;
  if(!p||G.state==='title'||G.state==='sanctuary'){
    const a=G.world?.camAnchor;if(a){menuT+=dt;c.position.set(a.pos[0]+Math.sin(menuT*.13)*.7,a.pos[1]+Math.sin(menuT*.21)*.14,a.pos[2]);c.lookAt(a.look[0],a.look[1],a.look[2]);}return;}
  const inp=G.input,s=.0026*(G.settings.sens||1),iso=isoOn();
  if(G.state==='play'){
    const live=inp.look.x||inp.look.y;
    if(k.target&&(!k.target.alive))k.target=null;
    if(k.target){const t=k.target.pos;const d=Math.hypot(t.x-p.pos.x,t.z-p.pos.z);
      k.yaw=dampAngle(k.yaw,Math.atan2(t.x-p.pos.x,t.z-p.pos.z),7,dt);if(!iso)k.pitch=damp(k.pitch,clamp(.34-d*.018,.1,.34),4,dt);}
    else{k.yaw-=inp.look.x*s;if(!iso)k.pitch=clamp(k.pitch+inp.look.y*s*(G.settings.invertY?-1:1),-.5,1.15);
      if(!live&&G.isTouch&&inp.move.y>.3&&!p.aiming&&!iso)k.yaw+=angleDelta(k.yaw,k.yaw-inp.move.x*.9)*dt;}
  }
  if(iso)k.pitch=ISO_PITCH;
  const aim=!iso&&p.aiming?1:0,want=iso?ISO_DIST*(k.target?.kind==='boss'?1.25:1):(aim?2.5:k.dist);
  camD=damp(camD,want,8,dt);
  const fx=Math.sin(k.yaw),fz=Math.cos(k.yaw),cp=Math.cos(k.pitch),side=iso?0:(aim?.55:k.target?.kind==='boss'?1.15:.32);// chefe travado: com o recuo fixo, Ren sai da frente dele
  const tx=p.pos.x-fz*side,tz=p.pos.z+fx*side,ty=p.pos.y+(p.height||1.8)*(iso?.52:.88);
  const f=dt?1-Math.exp(-18*dt):1;head.x+=(tx-head.x)*f;head.y+=(ty-head.y)*(dt?1-Math.exp(-10*dt):1);head.z+=(tz-head.z)*f;
  if(head.distanceToSquared(look.set(tx,ty,tz))>36)head.set(tx,ty,tz);
  eye.set(head.x-fx*cp*camD,head.y+Math.sin(k.pitch)*camD,head.z-fz*cp*camD);
  const w=G.world;if(w)eye.y=Math.max(eye.y,w.heightAt(eye.x,eye.z)+(iso?1.5:.45));
  c.position.copy(eye);if(iso)c.lookAt(head);else{look.set(head.x+fx*8*cp,head.y-Math.sin(k.pitch)*8,head.z+fz*8*cp);c.lookAt(look);}
  // enquadramento especial pedido pelo combate: G.cam.shot={x,y,z,lx,ly,lz,w}
  const sh=k.shot;shotW=damp(shotW,sh?sh.w:0,sh?9:6,dt||.016);if(sh){shotP.set(sh.x,sh.y,sh.z);shotL.set(sh.lx,sh.ly,sh.lz);if(w){const fr=w.cameraClamp?w.cameraClamp(shotL,shotP):1;if(fr<1)shotP.lerpVectors(shotL,shotP,Math.max(.3,fr));shotP.y=Math.max(shotP.y,w.heightAt(shotP.x,shotP.z)+.3);}}
  if(shotW>.002){const e=shotW*shotW*(3-2*shotW);c.position.lerp(shotP,e);look.lerp(shotL,e);c.lookAt(look);}
  shake=Math.max(0,shake-dt*2.6);kick=damp(kick,0,9,dt);
  if(shake>0){const q=shake*shake*.22;c.position.x+=(Math.random()-.5)*q;c.position.y+=(Math.random()-.5)*q;c.rotation.z+=(Math.random()-.5)*q*.12;}
  const tpFov=innerWidth<innerHeight?72:58,base=iso?(innerWidth<innerHeight?42:32):tpFov,se=shotW>.002?shotW*shotW*(3-2*shotW):0;// enquadramentos são desenhados para a lente da terceira pessoa
  const fov=base+(tpFov-base)*se-(aim?10:0)+kick*(iso?3:6);if(Math.abs(c.fov-fov)>.05){c.fov=damp(c.fov,fov,10,dt||.016);c.updateProjectionMatrix();}
}
G.snapCamera=()=>{const p=G.player;if(p){const on=isoOn();G.cam.yaw=p.yaw;G.cam.pitch=on?ISO_PITCH:.14;camD=on?ISO_DIST:G.cam.dist;G.cam.target=null;head.set(1e4,0,0);syncIso();camera(0);}};

let fail=0;
function guard(name,f){try{f();}catch(e){if(fail++<12)console.error(name,e);}}
function step(raw){
  raw=Math.min(raw,.05);G.input.poll(raw);
  let dt=raw;if(slowT>0){slowT-=raw;dt*=slowS;}if(stopT>0){stopT-=raw;dt*=.04;}
  G.time+=dt;
  if(G.state==='play'){
    G.run.time+=raw;
    guard('player',()=>G.player.update(dt));if(!G.atHome){guard('enemies',()=>updateEnemies(G,dt));guard('allies',()=>updateAllies(G,dt));}
    guard('proj',()=>G.projectiles.update(dt));guard('mission',()=>G.mission?.update(dt));
    if(G.input.pressed('pause'))pauseGame();
  }else if(G.state==='bench'){guard('bench',()=>bench.step(dt));
  }else if(G.state==='cut'){guard('cut',()=>G.cutscene.update(dt));
  }else if(['dialog','dead','victory','choice'].includes(G.state)){
    guard('rigs',()=>{G.player?.rig?.update(dt);for(const e of G.enemies)e.rig?.update(dt);for(const a of G.allies)a.rig?.update(dt);if(G.atHome)G.mission?.idle?.(dt);});
  }
  if(G.state!=='paused'){guard('world',()=>G.world?.update(dt,G.player?G.player.pos:G.camera.position));guard('fx',()=>G.fx.update(dt));}
  guard('cam',()=>camera(raw));guard('ui',()=>G.ui.update(raw));guard('audio',()=>G.audio.update(raw));
  hurt=Math.max(0,hurt-raw*1.8);G.input.endFrame();
}
const render=()=>{const p=G.player,low=p&&G.state==='play'&&p.hp<p.maxHp*.3?.35+.15*Math.sin(G.time*5):0;post.render(Math.max(hurt,low));};
let last=0,sdt=1/60;const perf={n:0,t:0,worst:0,slow:0};G.perf=perf;
// Ritmo de quadros: o passo é suavizado para o movimento não tremer; o ajuste de resolução e qualidade fica em pace.js.
function frame(t){const raw=(t-last)/1000;if(document.hidden||raw<=0){last=t;return;}if(!pace.due(t))return;last=t;
  if(raw<.1){sdt+=(raw-sdt)*.22;if(Math.abs(raw-sdt)>sdt*.6)sdt=raw;}else sdt=raw;
  const t0=performance.now();step(sdt);const t1=performance.now();render();
  if(G.state==='bench'){bench.tick(Math.min(raw,.5),t1-t0,performance.now()-t1);return;}
  pace.sample(raw);
  if(G.state==='play'&&raw<.25){perf.n++;perf.t+=raw;perf.worst=Math.max(perf.worst,raw);if(raw>1/28)perf.slow++;}}
function loop(t){requestAnimationFrame(loop);frame(t);}
G.perfInfo=()=>{const T=post.target,s=G.quality==='alta'?1:G.renderScale||1;return{fps:Math.round(perf.n/Math.max(.001,perf.t)),lentos:+(100*perf.slow/Math.max(1,perf.n)).toFixed(1),pior:Math.round(perf.worst*1000),w:Math.round((T?.width||renderer.domElement.width)*s),h:Math.round((T?.height||renderer.domElement.height)*s),dpr:+(devicePixelRatio||1).toFixed(2),escala:+(G.renderScale||1).toFixed(2),trava:pace.locked?30:60,q:G.quality};};
const bench=createBench(G,{post:()=>post,resize,setTier,
  build:async()=>{pace.reset();clearStage();G.atHome=false;newRun(99);G.ui.hud(false);buildStage({kind:'mission',type:'caca',seed:5,time:'entardecer',weather:'limpo',modifier:null});G.mission.update=()=>{};await tick();},
  restore:async()=>{await enterHome();G.ui.loading(null);G.ui.hud(true);G.state='play';G.mission.start();pace.reset();},
  scaleTest:k=>{const s=G.renderScale;if(G.quality==='alta'){testScale=k;resize();return()=>{testScale=1;resize();};}G.renderScale=s*k;return()=>{G.renderScale=s;};}});
G.runBench=()=>bench.run().catch(e=>console.error('bench',e));
window.__frame=frame;

const until=f=>new Promise(r=>{const off=setInterval(()=>{if(f()){clearInterval(off);r();}},TEST?.fast?4:50);});
const tick=()=>TEST?Promise.resolve():new Promise(r=>setTimeout(r,30));
function clearStage(){
  G.ui.clearToasts?.();
  G.cam.target=null;G.cam.shot=null;G.focus=0;shotW=0;G.ui.boss(null);G.ui.setPrompt(null);G.mission?.dispose();G.mission=null;
  for(const e of G.enemies.slice())guard('dispose',()=>e.dispose());G.enemies.length=0;
  for(const a of G.allies.slice())guard('ally',()=>a.dispose());G.allies.length=0;
  G.projectiles.clear();G.fx.clear();G.player?.dispose();G.player=null;G.world?.dispose();G.world=null;slowT=stopT=0;
}
async function enterHome(){
  clearStage();G.atHome=true;G.leaveHome=false;newRun(G.home.data.day);G.run.stage=0;
  const T=['aurora','dia','entardecer','noite'][G.home.data.day%4];
  G.look=lookFor(T,'limpo','home');G.world=createWorld(G,{kind:'home',seed:7,stage:0,time:T,weather:'limpo',home:G.home});const s=G.world.spawn;
  G.player=createPlayer(G,{x:s.x,z:s.z,yaw:s.yaw});G.mission=createHomeScene(G,{world:G.world});
  G.audio.ambience({time:T,weather:'limpo',kind:'home'});await tick();G.snapCamera();
}
G.bus.on('home:change',d=>{if(G.atHome)guard('home',()=>G.world?.refreshHome?.(d));G.cloud.push();});
async function sanctuaryScene(){clearStage();G.look=lookFor('entardecer','limpo','sanctuary');G.world=createWorld(G,{kind:'sanctuary',seed:7,stage:0,time:'entardecer',weather:'limpo'});G.audio.ambience({time:'entardecer',weather:'limpo',kind:'sanctuary'});await tick();}
function newRun(seed){
  seed=seed??((Date.now()^(Math.random()*1e9))>>>0);const st=G.meta.stats();
  G.run={seed,rng:makeRng(seed),region:'pinheiros',freed:0,saved:0,stage:0,kills:0,echoes:0,time:0,blessings:[],mods:defaultMods(),hp:null,flasks:null,arrows:null,revive:st.revive||0,path:null,mats:{},companion:null};
}
function buildStage(o){
  clearStage();const boss=o.kind==='arena';G.run.path=o;
  G.world=createWorld(G,{region:G.run.region,kind:o.kind||'mission',seed:o.seed,stage:G.run.stage,missionType:o.type,time:o.time,weather:o.weather});
  const s=G.world.spawn;G.player=createPlayer(G,{x:s.x,z:s.z,yaw:s.yaw});
  G.audio.ambience({time:o.time,weather:o.weather,kind:o.kind||'mission'});
  if(!boss)G.mission=createMission(G,{type:o.type,stage:G.run.stage,seed:o.seed,world:G.world,modifier:o.modifier});
  // aluno que acompanha: entra ao lado, com a vida que sobrou da fase anterior
  const c=G.run.companion;if(c&&!c.fell){const f=[Math.cos(s.yaw),-Math.sin(s.yaw)],q=G.world.resolveCircle(s.x+f[0]*1.6,s.z+f[1]*1.6,.4);guard('ally',()=>{c.ally=spawnAlly(G,{student:c.student,x:q.x,z:q.z,yaw:s.yaw,hp:c.hp});});}
  G.look=lookFor(o.time,o.weather,o.kind);G.snapCamera();
}
// materiais recolhidos na jornada (trilhas rendem mais do que prometem; aluno curioso rende mais)
G.loot=(id,n,pos)=>{if(!G.run||!MAT[id]||!(n>0))return 0;const y=G.run.path?.yields?.includes(id)?1.6:1,c=G.run.companion&&!G.run.companion.fell&&G.run.companion.student.trait==='curioso'?1.1:1;
  const v=n*(MAT[id].boss?1:y*c*(G.run.bell?.loot||1)*(G.home.effects().loot||1)),w=Math.max(1,Math.floor(v)+(G.run.rng.next()<v%1?1:0));G.run.mats[id]=(G.run.mats[id]||0)+w;G.bus.emit('loot',{id,n:w,pos});return w;};
let atStation=false;
G.openStation=async id=>{if(atStation||G.state!=='play')return;atStation=true;G.state='choice';G.input.reset();G.input.unlockPointer();G.ui.setPrompt(null);
  let r=null;try{r=await G.ui.station(id);}catch(e){console.error('station',e);}
  G.input.reset();G.state='play';atStation=false;if(r&&r.action==='run'){G.leaveHome=true;G.region=r.region;}else G.input.lockPointer();};
const talk=async lines=>{if(!lines||!lines.length)return;const s=G.state;G.state='dialog';G.input.reset();await G.ui.dialog(lines);G.input.reset();G.state=s;};
async function pauseGame(){
  if(G.state!=='play')return;G.state='paused';G.input.unlockPointer();G.audio.suspend(true);
  const r=await G.ui.pause();G.audio.suspend(false);G.input.reset();
  if(r==='quit'){G.quit=true;}G.state='play';if(G.benchAsk){G.benchAsk=false;if(G.atHome){await G.runBench();return;}}if(r!=='quit')G.input.lockPointer();
}
// ao sair do jogo no meio de uma partida, a medição de fluidez também fica guardada
document.addEventListener('visibilitychange',()=>{if(!document.hidden||TEST)return;pauseGame();if(perf.n>300)guard('perf',()=>{G.meta.data.perf=G.perfInfo();G.meta.save();G.cloud.push(true);});});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!G.isTouch&&!TEST&&G.state==='play'&&G.input.device==='kbm')pauseGame();});
G.bus.on('enemy:death',()=>{if(G.run)G.run.kills++;});
G.bus.on('foe:freed',d=>{if(G.run)G.run.freed++;const y=YOKAIS_ALAGADA[d?.foe?.type]||YOKAIS_MONTANHA[d?.foe?.type]||YOKAIS_CASTELO[d?.foe?.type];if(y&&Math.random()<.5)G.ui?.whisper?.(y.liberta[Math.random()*y.liberta.length|0]);});
G.bus.on('mission:start',()=>setTimeout(()=>{for(const e of G.enemies){const y=YOKAIS_ALAGADA[e.type]||YOKAIS_MONTANHA[e.type]||YOKAIS_CASTELO[e.type];if(y&&!G.meta.flags['yk_'+e.type]){G.meta.flags['yk_'+e.type]=1;G.meta.save();G.ui.whisper?.(y.sussurro);break;}}},2500));G.bus.on('villager:saved',()=>{if(G.run)G.run.saved++;});
const summary=(boss,text)=>({kills:G.run.kills,time:G.run.time,echoes:G.run.echoes,stage:G.run.stage,blessings:G.run.blessings.slice(),boss,text});

function spawnChefe(id){const at={x:G.world.boss?.x??0,z:G.world.boss?.z??0,level:1};return id==='gemeos'?spawnGemeos(G,at):id==='general'?spawnGeneral(G,at):spawnBoss(G,{id,...at});}
async function playRun(){
  G.state='choice';G.quit=false;G.atHome=false;newRun();
  if(isOpen('alagada',G.meta.data)&&!STORY.LOADING_TIPS.includes(DICAS_ALAGADA[0]))STORY.LOADING_TIPS.push(...DICAS_ALAGADA);
  if(isOpen('montanha',G.meta.data)&&!STORY.LOADING_TIPS.includes(DICAS_MONTANHA[0]))STORY.LOADING_TIPS.push(...DICAS_MONTANHA);
  if(isOpen('castelo',G.meta.data)&&!STORY.LOADING_TIPS.includes(DICAS_CASTELO[0]))STORY.LOADING_TIPS.push(...DICAS_CASTELO);
  const R=openRegion(isOpen(G.region,G.meta.data)?G.region:'pinheiros');G.run.region=R.id;G.meta.data.region=R.id;
  G.home.startRun();{const b=G.run.bell,n=R.nivel;if(b)G.run.bell={...b,enemyHp:b.enemyHp*n.hp,enemyDmg:b.enemyDmg*n.dmg,echo:b.echo*n.echo};}applyFundo(G);const st0=G.home.companion();if(st0)G.run.companion={student:st0,id:st0.id,kills:0,fell:false,hp:null,ally:null};
  for(let stage=1;stage<=4;stage++){
    G.run.stage=stage;let o;
    if(stage<4){
      const ps=rollPaths(G.run.rng.fork('p'+stage),stage,2,R.id);
      if(stage===1&&!G.home.students.length&&!G.home.cands.length&&ps[0].type!=='resgate'){ps[0].type='resgate';ps[0].name='Vale da Lanterna Fria';}
      if(stage===1)o=ps[0];else{G.state='choice';o=ps[await G.ui.choosePath(ps)];}
    }else o={kind:'arena',seed:(G.run.seed^R.arena.salt)>>>0,time:R.arena.time,weather:R.arena.weather,name:R.arena.nome};
    await G.ui.fade(true,.4);G.ui.loading(.3,'A névoa redesenha a província…');await tick();
    buildStage(o);G.ui.loading(1);await tick();G.ui.loading(null);
    G.ui.hud(true);await G.ui.fade(false,.7);
    if(R.id==='alagada'&&!G.meta.flags.al_chegada){G.meta.flags.al_chegada=1;G.meta.save();G.state='play';await talk(CHEGADA);}
    if(R.id==='montanha'&&!G.meta.flags.mo_chegada){G.meta.flags.mo_chegada=1;G.meta.save();G.state='play';await talk(CHEGADA_MO);}
    if(R.id==='castelo'&&!G.meta.flags.ca_chegada){G.meta.flags.ca_chegada=1;G.meta.save();G.state='play';await talk(CHEGADA_CA);}
    if(stage<4){
      G.state='play';G.audio.music('exploracao');G.ui.banner(o.name,G.run.fundo?`${G.mission.title} · Névoa funda ${G.run.fundo}`:G.mission.title,3.2);G.mission.start();
      if(!G.meta.flags['m_'+o.type]){G.meta.flags['m_'+o.type]=1;G.meta.save();await talk(STORY.MISSION_LINES[o.type]||MISSOES[o.type]?.intro);}
      G.input.lockPointer();
      await until(()=>G.quit||!G.player.alive||G.mission.status!=='active');
      if(G.quit||!G.player.alive||G.mission.status==='failed')return endRun(false);
      const p=G.player,co=G.run.companion;if(co&&!co.fell){if(co.ally)co.hp=co.ally.hp;if(co.student.trait==='gentil')p.heal(10);}
      if(o.type==='resgate'){const c=G.home.makeCandidate(G.run.rng.fork('c'+stage),G.mission.candidate?.variant);G.home.addCandidate(c);G.run.newCand=c;}
      G.run.hp=p.hp;G.run.flasks=p.flasks;G.run.arrows=p.arrows;
      G.state='choice';G.input.unlockPointer();G.input.reset();G.audio.sfx('portal');
      const id=await G.ui.chooseBlessing(rollBlessings(G.run.rng.fork('b'+stage),G.run,3));
      applyBlessing(G,id);G.bus.emit('blessing',{id});
    }else{
      const boss=spawnChefe(R.chefe);
      G.state='play';await talk(G.heir()?HEIR_BOSS[R.chefe]:STORY.BOSS_INTRO[R.chefe]);
      G.bus.emit('boss:start',{boss});G.ui.boss(boss);G.audio.music('boss');G.ui.banner(R.chefeNome,G.run.fundo?`Névoa funda ${G.run.fundo}`:R.arena.sub||'O Portão de Ferro',3);G.input.lockPointer();
      await until(()=>G.quit||!G.player.alive||!boss.alive);
      if(G.quit||!G.player.alive)return endRun(false);
      G.ui.boss(null);G.audio.music(null);
      // a despedida do chefe: espera o tempo dele (boss.outroMs) e a cena terminar (boss.cena); G.cam.shot aproxima a câmera nesse meio
      {const t0=performance.now(),ms=boss.outroMs??G.bossOutroMs??2600;await until(()=>G.quit||(performance.now()-t0>=ms&&(!boss.cena||performance.now()-t0>40000)));boss.endScene?.();G.cam.shot=null;}
      G.input.unlockPointer();G.bus.emit('region:cleared',{id:R.id});await talk(STORY.BOSS_OUTRO[R.chefe]);return endRun(true);
    }
  }
}
async function endRun(win){
  G.state=win?'victory':'dead';G.input.unlockPointer();G.audio.music(win?'vitoria':'morte');
  if(!win&&!G.quit)await new Promise(r=>setTimeout(r,1800));
  if(win){G.run.echoes+=60;G.loot({alagada:'tinta',montanha:'pena'}[G.run.region]||'portao',2+(G.run.bell?.trophy||0)+(G.run.companion&&!G.run.companion.fell?1:0));
    // névoa funda: prêmio do nível e o próximo se abre
    const n=G.run.fundo||0,p=fundoPremio(n),fd=G.meta.data.fundo;if(n){G.run.echoes+=p.echo;G.loot({alagada:'tinta',montanha:'pena'}[G.run.region]||'portao',p.boss);if(n>fd.max){fd.max=n;fd.cur=Math.min(99,n+1);}}}
  const gain=Math.round(G.run.echoes);const s=summary(win?openRegion(G.run.region).chefe:null,STORY.pickLine(G,G.heir()?(win?HEIR_VICTORY:HEIR_DEATH):win?STORY.VICTORY_LINES:(G.run.stage>=4&&{alagada:SHIZUKU.renVencido,montanha:GEMEOS.renVencido,castelo:GENERAL.renVencido}[G.run.region])||STORY.DEATH_LINES));s.echoes=gain;s.region=G.run.region;s.freed=Math.max(G.run.freed,G.run.kills);s.saved=G.run.saved;
  s.home=G.home.endRun({win,mats:G.run.mats,stage:G.run.stage,kills:G.run.kills,companion:G.run.companion});s.newCand=G.run.newCand||null;if(s.home){s.home.region=G.run.region;s.home.fundo=G.run.fundo||0;}s.perf=G.perfInfo();G.meta.data.perf=s.perf;G.lastReport=s.home;
  G.meta.add(gain);G.meta.recordRun(s);
  // as lareiras acesas mandam um pouco do que têm a cada volta: nunca seca
  {const lv=hearthLevel(G.meta.data),KIND=['madeira','pedra','ferro','seda','erva','semente'],gift={};for(let i=0;i<lv;i++){const id=KIND[(G.meta.data.stats.runs+i)%KIND.length];gift[id]=(gift[id]||0)+1;G.meta.data.home.mats[id]=(G.meta.data.home.mats[id]||0)+1;}if(lv)G.meta.save();if(s.home){s.home.hearths=s.hearths;s.home.newHearths=s.newHearths;s.home.village=gift;}}G.cloud.push(true);G.ui.hud(false);
  // o Castelo vencido: a escolha e o final (a jornada já está guardada; fechar o jogo aqui não perde a vitória)
  if(win&&G.run.region==='castelo'&&!G.meta.data.final){U.uIso.value=0;const{final}=await playFinais(G);setFinal(G,final);G.meta.save();G.cloud.push(true);}
  if(!G.quit||win)await(win?G.ui.victory(s):G.ui.death(s));
}
async function main(){
  await G.ui.splash(async()=>{await tick();await sanctuaryScene();G.state='title';step(.016);render();});
  const cloud=G.cloud.sync().catch(()=>false);
  await G.ui.title();G.audio.unlock();G.audio.music('titulo');
  await Promise.race([cloud,new Promise(r=>setTimeout(r,TEST?0:4000))]);
  {const m=await G.ui.chooseCamera();G.setCameraMode(m);}
  // abertura: uma vez para cada save (também para quem já joga); a conversa ao acordar, só para quem começa agora
  let wake=false;
  if(!G.meta.flags.abertura){wake=!G.meta.data.stats.runs;G.meta.flags.abertura=1;G.meta.flags.intro=1;G.meta.save();await G.cutscene.play({first:true});}
  for(;;){
    G.state='choice';await G.ui.fade(true,.4);G.ui.loading(.4,'O sino chama de volta…');await tick();
    await enterHome();G.ui.loading(1);await tick();G.ui.loading(null);G.audio.music('casa');G.ui.hud(true);
    await G.ui.fade(false,.7);G.state='play';G.mission.start();
    if(G.lastReport){const r=G.lastReport;G.lastReport=null;G.state='choice';await G.ui.homeReport(r);G.input.reset();G.state='play';}
    if(wake){wake=false;await talk(STORY.WAKE);}
    if(!G.meta.flags.casa){G.meta.flags.casa=1;G.meta.save();await talk(STORY.HOME_INTRO);}
    G.quit=false;G.input.lockPointer();await until(()=>G.leaveHome||G.quit);
    G.input.unlockPointer();
    // rever o outro final (ou responder ao sino, se a escolha ficou para trás): a cena monta a própria casa
    if(G.replayFinal){const v=G.replayFinal;G.replayFinal=null;G.quit=false;G.ui.hud(false);await G.ui.fade(true,.4);G.ui.fade(false,.1);
      U.uIso.value=0;const{final}=await playFinais(G,FINAIS[v]?{final:v}:{});setFinal(G,final);G.meta.save();G.cloud.push(true);continue;}
    if(G.replayIntro){G.replayIntro=false;G.quit=false;await G.ui.fade(true,.4);clearStage();await G.cutscene.play({first:false});continue;}
    if(G.quit){G.quit=false;continue;}
    G.ui.hud(false);
    try{await playRun();}catch(e){console.error('run',e);}
  }
}
window.__step=(dt=1/60,n=1)=>{for(let i=0;i<n;i++)step(dt);};window.__render=render;
window.__home=async()=>{await enterHome();G.ui.loading(null);G.state='play';G.ui.hud(true);G.mission.start();return true;};
window.__start=(o={})=>{G.atHome=false;newRun(o.seed??1234);if(o.bell!=null)G.home.data.bell={max:10,cur:o.bell};G.home.startRun();G.run.stage=o.stage||1;if(o.student)G.run.companion={student:o.student,id:o.student.id,kills:0,fell:false,hp:null,ally:null};G.ui.loading(null);
  const q=Object.assign({kind:'mission',type:'caca',time:'dia',weather:'limpo',seed:o.seed??1234,modifier:null},o);G.run.region=openRegion(o.region).id;buildStage(q);
  if(q.kind==='arena'){const b=spawnChefe(openRegion(o.region).chefe);G.ui.boss(b);G.bus.emit('boss:start',{boss:b});}
  G.state='play';G.ui.hud(true);G.mission?.start();return true;};
if(TEST?.manual){G.ui.loading(null);window.__ready=true;}
else{if(TEST?.fast)setInterval(()=>{for(let i=0;i<TEST.fast;i++){TEST.bot?.(G);step(1/60);}},4);else requestAnimationFrame(t=>{last=t;loop(t);});if(!TEST||TEST.flow!==false)main();window.__ready=true;}
