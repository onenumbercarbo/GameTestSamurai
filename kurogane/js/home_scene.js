// Cena viva da casa: Tae, alunos, candidatos, conversas e estações. Tem a mesma forma de uma missão.
import * as THREE from 'three';
import {createCharacter} from './characters.js';
import {makeRng,clamp,angleDelta} from './util.js';
import {ASK} from './story_lore.js';
const ARM={espada:'katana',lanca:'yari',arco:'yumi'};
export function createHomeScene(G,{world:W}){
  const H=G.home,rng=makeRng((H.data.day*977+5)>>>0),npcs=new Map(),V=new THREE.Vector3();let goalT=0,goal=null,prompt=null,busy=false,time=0,off=null;
  const M={type:'casa',title:'Casa do Sino',objective:'',progress:null,markers:[],timer:null,status:'active',start,update,idle,dispose,npcs};
  const S=W.stations,SP=W.spots;
  // ---- quem está em casa e o que está fazendo
  function jobs(){
    const out=[{key:'tae',kind:'monge',name:'Tae',spot:SP.tae[H.level('casa')>0?0:1],anim:H.level('casa')>0?'sit':null,roam:SP.tae,talk:'tae'}];let t=0,c=0,v=1;
    for(const s of H.students){if(H.onTrip?.(s.id))continue;const j={key:'s'+s.id,kind:'aluno',name:s.name,s,variant:s.variant,weapon:ARM[s.train]||'katana',talk:'student'};
      if(s.rest>0){j.spot=H.level('casa')>0?SP.varanda[v++%4]:SP.casa[3];j.anim='sit';}
      else if(s.role==='casa'){const wk=[H.level('horta')>0&&SP.horta,H.level('cozinha')>0&&SP.cozinha].filter(Boolean);j.roam=wk.length?[...wk,SP.casa[1],SP.casa[3]]:SP.casa;j.spot=j.roam[c++%j.roam.length];j.anim='sweep_floor';}
      else if(s.role==='acompanhar'){j.spot={x:-1.9,z:18.3,yaw:Math.PI-.2};j.anim=null;}
      else{j.spot=SP.treino[t++%4];j.anim=s.train==='lanca'?'train2':'train1';j.train=true;}
      out.push(j);}
    H.cands.forEach((s,i)=>out.push({key:'c'+s.id,kind:'aluno',name:s.name,s,variant:s.variant,weapon:'none',spot:SP.portao[i%3],anim:null,talk:'cand'}));
    return out;}
  function sync(first){
    const want=jobs(),keys=new Set(want.map(j=>j.key));for(const[k,n]of npcs)if(!keys.has(k))drop(k,n);
    for(const j of want){let n=npcs.get(j.key);if(n&&(n.job.weapon!==j.weapon||n.job.kind!==j.kind)){drop(j.key,n,true);const p={x:n.pos.x,z:n.pos.z};n=make(j,p);}else if(!n)n=make(j,first?j.spot:{x:rng.range(-1,1),z:18.5});
      const moved=n.job.spot!==j.spot||n.job.anim!==j.anim;n.job=j;if(first)settle(n);else if(moved)go(n,j.spot);}}
  function make(j,p){let rig;try{rig=createCharacter(G,j.kind,{variant:j.variant||0,weapon:j.weapon});}catch(e){console.error('casa',e);rig=createCharacter(G,'aldeao',{variant:j.variant||0});}
    G.scene.add(rig.root);const n={rig,job:j,pos:new THREE.Vector3(p.x,W.heightAt(p.x,p.z),p.z),yaw:p.yaw||0,mode:'idle',goal:null,t:0,roamT:rng.range(14,30),greet:0,look:0};npcs.set(j.key,n);place(n);return n;}
  function drop(k,n){G.scene.remove(n.rig.root);n.rig.dispose();npcs.delete(k);}
  const place=n=>{n.rig.root.position.copy(n.pos);n.rig.root.rotation.y=n.yaw;};
  function act(n){n.rig.locomotion(0,0);const a=n.job.anim;if(a)n.rig.play(a,{dur:a==='sit'?2:a==='sweep_floor'?1.8:2.6,loop:true});
    // na horta planta ou cava, na cozinha carrega (rig.activity, ver characters.js)
    if(a==='sweep_floor'&&n.rig.activity){const near=(q)=>q&&Math.hypot(n.pos.x-q.x,n.pos.z-q.z)<.6;if(near(SP.horta))n.rig.activity((n.job.variant||0)%2?'cavar':'plantar');else if(near(SP.cozinha))n.rig.activity('carregar');}}
  function settle(n){const s=n.job.spot;n.pos.set(s.x,W.heightAt(s.x,s.z),s.z);n.yaw=s.yaw||0;n.mode='act';n.t=0;place(n);act(n);}
  function go(n,s){n.goal=s;n.mode='walk';n.t=0;n.rig.stop?.();}
  // ---- movimento e poses
  function stepNpc(n,dt){
    const p=G.player?.pos,r=n.rig;n.t+=dt;if(n.cheer>0&&(n.cheer-=dt)<=0&&n.mode==='act')act(n);
    if(n.mode==='walk'){const g=n.goal,d=Math.hypot(g.x-n.pos.x,g.z-n.pos.z);if(d<.16||n.t>40){n.pos.x=g.x;n.pos.z=g.z;n.mode='act';n.t=0;n.turn=g.yaw||0;act(n);}
      else{const s=W.steer(n.pos.x,n.pos.z,g.x,g.z,.35),sp=Math.min(n.job.kind==='monge'?1.05:1.5,d*3+.3),q=d<1.2?{x:n.pos.x+s.x*sp*dt,z:n.pos.z+s.z*sp*dt}:W.resolveCircle(n.pos.x+s.x*sp*dt,n.pos.z+s.z*sp*dt,.3);n.pos.x=q.x;n.pos.z=q.z;n.turn=Math.atan2(s.x,s.z);r.locomotion(0,sp);}
      n.pos.y=W.heightAt(n.pos.x,n.pos.z);}
    else{n.roamT-=dt;if(n.job.roam&&n.roamT<0&&n.mode==='act'&&!busy){n.roamT=rng.range(18,36);go(n,rng.pick(n.job.roam));return;}
      n.pos.y=W.heightAt(n.pos.x,n.pos.z);
      if(n.mode==='talk'&&p)n.turn=Math.atan2(p.x-n.pos.x,p.z-n.pos.z);
      else if(!n.job.anim&&p){const near=Math.hypot(p.x-n.pos.x,p.z-n.pos.z)<5;n.turn=near?Math.atan2(p.x-n.pos.x,p.z-n.pos.z):n.job.spot.yaw||0;if(near&&!n.greet&&n.job.talk==='cand'){n.greet=1;r.play('bow_greet',{dur:1.6});}}
      else if(n.mode==='act'&&n.job.spot&&n.goal===null)n.turn=n.job.spot.yaw||0;}
    if(n.turn!==undefined)n.yaw+=angleDelta(n.yaw,n.turn)*Math.min(1,dt*7);place(n);
    if(!p||(p.x-n.pos.x)**2+(p.z-n.pos.z)**2<1600)r.update(dt);}
  function idle(dt){time+=dt;for(const n of npcs.values())stepNpc(n,dt);}
  // ---- conversa
  function lines(n){const T=G.STORY||{},j=n.job;let l=null;try{l=j.talk==='tae'?T.taeHome?.(G):j.talk==='student'?T.studentLine?.(G,j.s):T.candidateLine?.(G,j.s);}catch(e){console.error('fala',e);}
    if(l&&!Array.isArray(l))l=[l];if(!l||!l.length){const d=j.talk==='tae'&&T.pickLine&&T.SANCTUARY_LINES?T.pickLine(G,T.SANCTUARY_LINES):null;l=[d?(typeof d==='string'?{who:'Tae',text:d}:d):{who:j.name,text:j.talk==='cand'?'Disseram que aqui se aprende a ficar de pé. Posso tentar?':j.s?.rest>0?'Estou bem. Só preciso que o chão pare de se mexer.':'Mais uma série e eu varro o pátio.'}];}
    return l;}
  // ---- perguntas a Tae
  const flags=()=>G.meta.flags;
  const topics=()=>ASK.filter(a=>{try{return!a.when||a.when(G.meta.data.stats,H);}catch(e){return false;}});
  // o convite "(perguntas)" vale até o fim da visita em que a lista foi aberta, enquanto sobrar pergunta
  const taeLabel=()=>!flags().ask_visita&&topics().some(a=>!flags()['ask_'+a.id])?'Falar com Tae (perguntas)':'Falar com Tae';
  async function questions(){let last=null;flags().ask_visto=1;G.meta.save?.();
    while(M.status==='active'){const L=topics(),id=await G.ui.ask(L.map(a=>({id:a.id,q:a.q,done:!!flags()['ask_'+a.id]})),{focus:last});const a=L.find(x=>x.id===id);if(!a)break;
      last=id;flags()['ask_'+id]=1;G.meta.save?.();G.input.reset();await G.ui.dialog(a.a);}}
  async function talk(n){if(busy)return;busy=true;const mode=n.mode,sit=n.job.anim==='sit';setP(null);G.state='dialog';G.input.reset();G.input.unlockPointer?.();if(mode==='walk'){n.rig.locomotion(0,0);n.back=n.goal;}if(!sit){n.mode='talk';n.rig.stop?.();n.rig.locomotion(0,0);if(n.job.talk!=='tae')n.rig.play('bow_greet',{dur:1.5});else n.rig.activity?.('conversar');if(n.job.talk!=='tae')n.rig.activity?.('conversar');n.rig.setLook?.(G.player?.pos);}
    try{await G.ui.dialog(lines(n));if(n.job.talk==='tae'&&M.status==='active')await questions();}catch(e){console.error('dialog',e);}
    n.rig.setLook?.(null);if(!sit)n.rig.activity?.(null);G.input.reset();busy=false;if(M.status!=='active')return;G.state='play';if(!sit){n.mode='act';if(n.back){go(n,n.back);n.back=null;}else act(n);}
    if(n.job.talk==='cand'&&H.level('dojo')>0&&npcs.has(n.job.key))G.openStation('dojo');else{if(n.job.talk==='cand')G.ui.toast(`Reerga o dojo para receber ${n.job.name}`);G.input.lockPointer?.();}}
  // ---- laço
  const setP=t=>{if(t!==prompt){prompt=t;G.ui.setPrompt(t);}};
  function refreshGoal(){const g=goal=H.goal();M.objective=g.text;const t=S.find(s=>s.id===g.station);M.markers=t?[{x:t.x,y:W.heightAt(t.x,t.z)+(t.id==='portao'?3.4:2.9),z:t.z,kind:'objetivo',label:t.id==='portao'?'Portal':t.label}]:[];}
  function update(dt){
    idle(dt);if(busy)return;goalT-=dt;if(goalT<=0){goalT=.6;refreshGoal();}
    const p=G.player.pos;
    // Ren contorna as pessoas sem ficar preso nelas
    for(const n of npcs.values()){const dx=p.x-n.pos.x,dz=p.z-n.pos.z,d=Math.hypot(dx,dz);if(d<.62&&d>1e-3){const k=(.62-d)*Math.min(1,dt*12),q=W.resolveCircle(p.x+dx/d*k,p.z+dz/d*k,.4);p.x=q.x;p.z=q.z;}}
    let near=null,bd=1.95;for(const n of npcs.values()){const d=Math.hypot(p.x-n.pos.x,p.z-n.pos.z);if(d<bd){bd=d;near=n;}}
    let st=null,sd=1;for(const s of S){const d=Math.hypot(p.x-s.x,p.z-s.z)/s.r;if(d<sd){sd=d;st=s;}}
    // estação ganha quando Ren está bem na frente dela; pessoa ganha quando está mais perto
    if(near&&st&&bd>1.15&&sd<.5&&near.job.talk!=='cand')near=null;
    setP(near?near.job.talk==='tae'?taeLabel():`Falar com ${near.job.name}`:st?st.label:null);
    if((near||st)&&G.input.pressed('interact')){G.input.consume?.('interact');G.bus.emit('interact');if(near)talk(near);else{setP(null);G.openStation(st.id);}}
  }
  function start(){sync(true);refreshGoal();if(!off)off=G.bus.on('home:change',d=>{if(M.status!=='active')return;sync(false);refreshGoal();prompt=null;
    if(d.what==='build')for(const n of npcs.values())if(n.mode!=='walk'&&n.job.anim!=='sit')n.rig.play('cheer',{dur:1.5}),n.cheer=1.5;});}
  function dispose(){M.status='done';if(flags().ask_visto&&!flags().ask_visita){flags().ask_visita=1;G.meta.save?.();}off?.();G.ui.setPrompt(null);for(const[k,n]of[...npcs])drop(k,n);}
  return M;
}
