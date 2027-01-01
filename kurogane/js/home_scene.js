// Cena viva da casa: Tae, alunos, candidatos, conversas e estações. Tem a mesma forma de uma missão.
import * as THREE from 'three';
import {hearths,hearthLevel} from './regions.js';
import {posTopics,buildObra,createVila,obraNome} from './posjogo.js';
import {createCharacter} from './characters.js';
import {makeRng,clamp,angleDelta} from './util.js';
import {ASK} from './story_lore.js';
import {makeProp} from './mocap_props.js';
import {stepPlan,setPlan,cancelStep,halt,encara,stepWalk} from './npc_life.js';
const ARM={espada:'katana',lanca:'yari',arco:'yumi'};
export function createHomeScene(G,{world:W}){
  const H=G.home,rng=makeRng((H.data.day*977+5)>>>0),npcs=new Map(),V=new THREE.Vector3();let goalT=0,goal=null,prompt=null,busy=false,time=0,off=null;
  const M={type:'casa',title:'Casa do Sino',objective:'',progress:null,markers:[],timer:null,status:'active',start,update,idle,dispose,npcs};
  const S=W.stations,SP=W.spots;
  // ---- quem está em casa e o que está fazendo
  function jobs(){
    const out=[{key:'tae',kind:'monge',name:'Tae',spot:SP.tae[H.level('casa')>0?0:1],anim:H.level('casa')>0?'sit':null,talk:'tae'}];let t=0,c=0,v=1;
    for(const s of H.students){if(H.onTrip?.(s.id)||H.guards?.(s.id))continue;// quem guarda a porta é o jogador
      const j={key:'s'+s.id,kind:'aluno',name:s.name,s,variant:s.variant,weapon:ARM[s.train]||'katana',talk:'student'};
      if(s.rest>0){j.spot=H.level('casa')>0?SP.varanda[v++%4]:SP.casa[3];j.anim='sit';}
      else if(s.role==='casa'){j.weapon='none';j.chore=c++;j.spot=SP.casa[(j.chore+1)%5];j.anim=null;}
      else if(s.role==='acompanhar'){j.spot={x:-1.9,z:18.3,yaw:Math.PI-.2};j.anim=null;}
      else{j.spot=SP.treino[t++%4];j.anim=null;j.train=true;}
      out.push(j);}
    H.cands.forEach((s,i)=>out.push({key:'c'+s.id,kind:'aluno',name:s.name,s,variant:s.variant,weapon:'none',spot:SP.portao[i%3],anim:null,talk:'cand'}));
    return out;}
  function sync(first){
    const want=jobs(),keys=new Set(want.map(j=>j.key));for(const[k,n]of npcs)if(!keys.has(k))drop(k,n);
    for(const j of want){let n=npcs.get(j.key);if(n&&(n.job.weapon!==j.weapon||n.job.kind!==j.kind)){const p={x:n.pos.x,z:n.pos.z};drop(j.key,n);n=make(j,p);}else if(!n)n=make(j,first?j.spot:{x:rng.range(-1,1),z:18.5});
      const moved=n.job.spot!==j.spot||n.job.anim!==j.anim||n.job.train!==j.train||n.job.chore!==j.chore;n.job=j;if(first)settle(n);else if(moved)setPlan(n,plan(n));}}
  function make(j,p){let rig;try{rig=createCharacter(G,j.kind,{variant:j.variant||0,weapon:j.weapon});}catch(e){console.error('casa',e);rig=createCharacter(G,'aldeao',{variant:j.variant||0});}
    const who={speed:j.kind==='monge'?.72:rng.range(.85,1.3),rate:rng.range(.88,1.12),social:rng.range(.2,1),calm:rng.range(.2,1)};
    G.scene.add(rig.root);const n={rig,job:j,who,pos:new THREE.Vector3(p.x,W.heightAt(p.x,p.z),p.z),yaw:p.yaw||0,mode:'idle',greet:0,cool:rng.range(0,8),glance:1,plan:null,i:0};npcs.set(j.key,n);place(n);return n;}
  function drop(k,n){G.scene.remove(n.rig.root);n.rig.dispose();npcs.delete(k);}
  const place=n=>{n.rig.root.position.copy(n.pos);n.rig.root.rotation.y=n.yaw;};
  // ---- planos: cada pessoa alterna tarefa, pausa, caminhada e conversa
  const R=(a,b)=>rng.range(a,b),chance=p=>rng.next()<p;
  const free=(x,z)=>{const q=W.resolveCircle(x,z,.45);return[q.x,q.z];};
  const near=(q,r=.5,face)=>({go:free(q.x+R(-r,r),q.z+R(-r,r)),face:face??q.yaw??0});
  const yard=n=>{let best,bd=-1;for(let k=0;k<6;k++){const q=free(R(-5.5,5.5),R(-3,11.5));let d=9;for(const o of npcs.values())if(o!==n)d=Math.min(d,Math.hypot(o.pos.x-q[0],o.pos.z-q[1]));if(d>bd){bd=d;best=q;}if(d>2.5)break;}return best;};
  const station=id=>S.find(s=>s.id===id);
  const pause=()=>rng.pick([[{act:'pesar',dur:R(3.5,6)}],[{gest:'testa',dur:2.4},{act:'pesar',dur:R(2,4)}],[{act:'alongar',dur:4.4}],[{act:'beber',dur:3.8},{act:'pesar',dur:R(2,3.5)}],[{wait:1,dur:R(2.5,4.5)}],[{act:'olhar',dur:R(2,3)},{act:'pesar',dur:R(2,4)}]]);
  const CHORES=['varrer','horta','cozinha','forja','levar'];
  function chore(n,kind){
    if(kind==='horta'&&H.level('horta')>0){const q=SP.horta,dig=chance(.5);return[near(q,.7,q.yaw),{act:dig?'cavar':'plantar',dur:R(9,15)},{gest:'testa',dur:2.4},near(q,.9,q.yaw),{act:dig?'plantar':'varrer2',dur:R(9,14)}];}
    if(kind==='cozinha'&&H.level('cozinha')>0){const q=SP.cozinha;return[{go:[q.x,q.z],face:q.yaw,arrive:.08},{act:'picar',dur:R(7,11)},{act:'mexer',dur:R(6,10)},{act:'pesar',dur:R(2,4)},{act:'picar',dur:R(5,8)}];}
    if(kind==='forja'&&H.level('forja')>0){const q=FORJA(),f=q.yaw;return[{go:[q.x,q.z],face:f,arrive:.08},{act:'martelar',dur:R(8,12),face:f},{gest:'testa',dur:2.4},{act:'martelar',dur:R(6,10)},{act:'pesar',dur:R(3,5)}];}
    if(kind==='levar'){const from=H.level('cozinha')>0?SP.cozinha:SP.casa[1],to=SP.casa[chance(.5)?0:3],thing=(n.job.variant||0)%2?'saco':'cesto';
      return[near(from,.4,from.yaw),{act:'pegar',dur:2.2},{go:free(to.x+R(-.6,.6),to.z+R(-.6,.6)),face:to.yaw,carry:thing},{act:'pegar',dur:2.2},{gest:'testa',dur:2.4},{act:'pesar',dur:R(2,4)}];}
    const out=[];for(let k=0;k<3;k++){const q=yard(n),f=R(0,6.28);out.push({go:q,face:f,carry:'vassoura'},{act:'varrer',dur:R(9,14)});if(chance(.35))out.push({wait:1,dur:R(2,4),mini:['testa'],carry:'vassoura'});}return out;}
  // Tae (cega): senta e levanta, serve o chá, varre o pátio de ponta a ponta, apoia-se no cajado, escuta o sino, anda devagar
  // tudo perto da varanda dela: trajetos curtos, muito o que fazer em cada parada
  const CHA={x:SP.tae[0].x+1.9,z:SP.tae[0].z+.5,yaw:SP.tae[0].yaw||0};
  function taePlan(n){const j=n.job,L=.55,[bx,bz]=free(SP.tae[0].x+3,SP.tae[0].z+.8),pt=(dx,dz,face)=>({go:free(bx+dx+R(-.3,.3),bz+dz+R(-.3,.3)),face,speed:L});
    const senta=()=>j.anim==='sit'?[{go:[j.spot.x,j.spot.z],face:j.spot.yaw,arrive:.1,speed:L},{sit:1,dur:R(8,10),every:.3,mini:['cha','vira','inclina','testa','ouve']}]:[{act:'apoiar',dur:R(5,7),every:.6,mini:['vira','inclina','ouve']}];
    const cha=()=>[{go:[CHA.x,CHA.z],face:CHA.yaw,arrive:.08,speed:L},{act:'mexer',dur:R(4,5),every:1,mini:['vira','inclina']},{gest:'cha',dur:3.6},{wait:1,dur:2.6,every:.1,mini:['inclina','vira']},{act:'mexer',dur:R(3,4)}];
    const varre=()=>[[1.2,0],[2.6,1.4],[.4,2.2]].flatMap(([dx,dz])=>[{...pt(dx,dz,R(0,6.28)),carry:'vassoura'},{act:'varrer',dur:R(6,8)}]);
    const apoia=()=>[pt(.5,.8,R(2.4,3.9)),{act:'apoiar',dur:R(7,9),every:1,mini:['vira','inclina','testa']}];
    const sino=()=>{const q=pt(1.6,.6,0),f=Math.atan2(SINO.x-q.go[0],SINO.z-q.go[1])+(chance(.5)?1.1:-1.1);q.face=f;return[q,{act:'olhar',dur:1.4,look:()=>SINO},{gest:'ouve',dur:3.4},{act:'apoiar',dur:R(3,4),look:()=>SINO},{gest:'ouve',dur:3}];};
    return[...senta(),...cha(),...varre(),...sino(),...senta(),...apoia(),...varre()];}
  function plan(n){
    const j=n.job,who=n.who;
    if(j.talk==='tae')return taePlan(n);
    if(j.anim==='sit'){const out=[{go:[j.spot.x,j.spot.z],face:j.spot.yaw,arrive:.1}];for(let k=0;k<4;k++)out.push({sit:1,dur:R(5,8),mini:['cha','vira','inclina','testa','vira']});return out;}
    if(j.train){const q=j.spot,dojo=[{go:[q.x,q.z],face:q.yaw,arrive:.1}],moves=j.weapon==='yari'?['train2','yari1','train2']:['train1','train2','light2','light1'];
      for(let k=0;k<3;k++){dojo.push({guard:1,dur:R(1,2.2),face:q.yaw},{guard:1,clip:moves,cd:R(1.2,1.5),dur:R(4,8),face:q.yaw},{guard:1,dur:R(.8,1.6)});
        if(chance(.6))dojo.push({act:'pesar',dur:R(3,5)},chance(.5)?{gest:'testa',dur:2.4}:{act:'alongar',dur:4.4});
        if(chance(.5))dojo.push({go:free(q.x+R(-1,1),q.z+R(-1,1)),face:q.yaw},{go:[q.x,q.z],face:q.yaw,arrive:.1});}return dojo;}
    if(j.chore!==undefined){const k0=(j.chore+H.data.day)%CHORES.length;let out=[];
      for(let k=0;k<CHORES.length;k++){out.push(...chore(n,CHORES[(k0+k*(who.calm>.6?2:1))%CHORES.length]));if(chance(.35+who.calm*.4))out.push(...pause());}return out;}
    // candidatos e quem vai acompanhar: esperam perto do portão, sem ficar plantados
    const q=j.spot,out=[];for(let k=0;k<3;k++){out.push({go:free(q.x+R(-.7,.7),q.z+R(-.7,.7)),face:(q.yaw||0)+R(-.6,.6)},{act:'pesar',dur:R(4,6)},...pause());}return out;}
  const SINO=new THREE.Vector3(),fixos=[];
  // bancadas fixas onde há trabalho de mãos
  function bancada(k,x,z,yaw){const m=makeProp(k);m.position.set(x+Math.sin(yaw)*.5,W.heightAt(x,z),z+Math.cos(yaw)*.5);m.rotation.y=yaw;G.scene.add(m);fixos.push(m);}
  function bancadas(){for(const m of fixos.splice(0))G.scene.remove(m);
    bancada('mesa',CHA.x,CHA.z,CHA.yaw||0);
    if(H.level('cozinha')>0){const q=SP.cozinha;bancada('mesa',q.x,q.z,q.yaw);}
    if(H.level('forja')>0){const q=FORJA();bancada('bigorna',q.x,q.z,q.yaw);}}
  const FORJA=()=>{const t=S.find(s=>s.id==='forja'),[x,z]=free(t.x+.4,t.z+.9);return{x,z,yaw:Math.atan2(-12.8-x,-5-z)};};
  function settle(n){const p=plan(n);setPlan(n,p);const first=p.find(s=>s.go);const s=first?{x:first.go[0],z:first.go[1],yaw:first.face}:n.job.spot;
    n.pos.set(s.x,W.heightAt(s.x,s.z),s.z);n.yaw=s.yaw||0;n.i=first?p.indexOf(first)+1:0;n.in=false;place(n);}
  // conversa a dois: os dois se aproximam, um fala e o outro escuta, depois trocam
  let chatT=rng.range(6,14);
  const livre=n=>{const s=n.plan?.[n.i];return n.mode!=='talk'&&!n.duo&&n.job.talk!=='tae'&&!n.job.anim&&!n.job.train&&!n.chat&&s&&!s.go&&(s.act==='pesar'||s.wait||s.gest||n.st>6);};
  function chats(dt){if((chatT-=dt)>0)return;chatT=1.5;const L=[...npcs.values()].filter(livre);if(L.length<2)return;
    let a=null,b=null,bd=11;for(const x of L)for(const y of L)if(x!==y){const d=x.pos.distanceTo(y.pos);if(d<bd){bd=d;a=x;b=y;}}if(!a||!chance((a.who.social+b.who.social)/2))return;chatT=rng.range(14,26);
    const mx=(a.pos.x+b.pos.x)/2,mz=(a.pos.z+b.pos.z)/2,l=Math.hypot(b.pos.x-a.pos.x,b.pos.z-a.pos.z)||1,ux=(b.pos.x-a.pos.x)/l,uz=(b.pos.z-a.pos.z)/l,pa=free(mx-ux*.55,mz-uz*.55),pb=free(mx+ux*.55,mz+uz*.55);
    const fa=Math.atan2(pb[0]-pa[0],pb[1]-pa[1]),ready={},turns=[R(3.5,6),R(3,5),R(3.5,6),R(2.5,4)];
    for(const[n,o,pt,f,first]of[[a,b,pa,fa,0],[b,a,pb,fa+Math.PI,1]]){n.chat=o;const talk=turns.map((d,i)=>{const fala=(i+first)%2===0,riso=!fala&&i>1&&chance(.35);return{act:fala?'falar':riso?'rir':'ouvir',dur:d,face:f,look:()=>o.pos.clone().setY(o.pos.y+1.45)};});
      setPlan(n,[{go:pt,face:f},{wait:1,dur:14,face:f,until:()=>{ready[first]=1;return ready[0]&&ready[1];}},...talk,{gest:'aceno',dur:1.6,face:f},{fim:1,wait:1,dur:.2},...plan(n)]);}}
  // ---- movimento e poses
  const pts=[];const others=n=>{pts.length=0;for(const o of npcs.values())if(o!==n)pts.push(o.pos);if(G.player)pts.push(G.player.pos);return pts;};
  const env={others};
  const DUO_D=2.15;
  // Tae não vê Ren: vira o rosto ao ouvir os passos (só quando ele se move), com um instante de atraso
  const ouvido={x:0,z:0,t:0,d:0,alvo:new THREE.Vector3()};
  function passos(n,dt,p){const o=ouvido,v=dt?Math.hypot(p.x-o.x,p.z-o.z)/dt:0;o.x=p.x;o.z=p.z;const d=Math.hypot(p.x-n.pos.x,p.z-n.pos.z);
    if(v>.5&&v<20&&d<7){o.d+=dt;if(o.d>.35){o.t=2.2;o.alvo.set(p.x,p.y+1,p.z);}}else o.d=0;
    if(o.t>0){o.t-=dt;n.rig.setLook?.(o.alvo);if(o.t<=0)n.rig.setLook?.(null);}}
  // dojo: a dupla treina em turnos — reverência, guarda, um entra e ataca, o outro apara e recua, pausa, voltam e trocam
  const DUO={f:'vai',t:0,k:0,d:DUO_D,feito:0};
  function passo(n,dt,dist,t,t0,t1){let v=0;if(t>t0&&t<t1)v=dist*Math.PI/2/(t1-t0)*Math.sin(Math.PI*(t-t0)/(t1-t0));
    n.pos.x+=Math.sin(n.yaw)*v*dt;n.pos.z+=Math.cos(n.yaw)*v*dt;n.pos.y=W.heightAt(n.pos.x,n.pos.z);n.rig.locomotion(0,v);}
  function duo(dt){const P=[0,1].map(i=>[...npcs.values()].find(n=>n.job.train&&n.job.spot===SP.treino[i]));
    for(const n of npcs.values())n.duo=false;const[a,b]=P;if(!a||!b)return;
    if([a,b].some(n=>n.mode==='talk'||n.cheer>0)){DUO.f='vai';DUO.t=0;for(const n of P)if(n.mode!=='talk'&&!(n.cheer>0)){n.duo=true;halt(n);place(n);}return;}
    const A=SP.treino[0],B=SP.treino[1],mx=(A.x+B.x)/2,mz=(A.z+B.z)/2,l=Math.hypot(B.x-A.x,B.z-A.z),ux=(B.x-A.x)/l,uz=(B.z-A.z)/l,h=DUO.d/2,
      M0=[free(mx-ux*h,mz-uz*h),free(mx+ux*h,mz+uz*h)],F=[Math.atan2(ux,uz),Math.atan2(-ux,-uz)];
    const vai=f=>{DUO.f=f;DUO.t=0;DUO.feito=0;};DUO.t+=dt;const t=DUO.t,at=P[DUO.k%2],de=P[1-DUO.k%2];
    for(const n of P){n.duo=true;n.plan=null;n.chat=null;n.mode=DUO.f==='vai'?'walk':'act';}
    if(DUO.f==='vai'){let ok=0;P.forEach((n,i)=>{n.rig.setArmed?.(false);if(stepWalk(W,n,dt,M0[i][0],M0[i][1],{speed:n.who.speed,face:F[i],others:env.others(n),arrive:.12}))ok++;});if(ok===2||t>25){vai('sauda');for(const n of P){halt(n);n.rig.vida(null);n.rig.play('bow_greet',{dur:2.2});}}}
    else if(DUO.f==='sauda'){for(const n of P)encara(W,n,dt,F[P.indexOf(n)]);if(t>2.8){vai('guarda');for(const n of P){n.rig.segura(null);n.rig.setArmed?.(true);}}}
    else if(DUO.f==='guarda'){for(const n of P)passo(n,dt,0,0,0,1);if(t>1.5)vai('ataca');}
    else if(DUO.f==='ataca'){passo(at,dt,.34,t,0,.65);passo(de,dt,-.34,t,1.9,2.7);
      if(!DUO.feito&&t>.65){DUO.feito=1;at.rig.play(at.job.weapon==='yari'?'yari1':DUO.k%4<2?'light1':'light2',{dur:1.4});}
      if(DUO.feito===1&&t>.9){DUO.feito=2;de.rig.play('parry',{dur:1.15});}
      if(t>3.5)vai('volta');}
    else if(DUO.f==='volta'){passo(at,dt,-.34,t,0,.9);passo(de,dt,.34,t,.1,1);if(t>1.3){DUO.k++;if(DUO.k%4)vai('guarda');else{vai('fim');for(const n of P){n.rig.setArmed?.(false);n.rig.play('bow_greet',{dur:2.2});}}}}
    else if(DUO.f==='fim'){for(const n of P)n.rig.locomotion(0,0);if(t>2.8){vai('folga');a.rig.gesto('testa',2.4);b.rig.vida('alongar',{t0:0,rate:1});}}
    else{for(const n of P)n.rig.locomotion(0,0);if(t>4.6){vai('sauda');for(const n of P){n.rig.vida(null);n.rig.play('bow_greet',{dur:2.2});}}}
    for(const n of P)place(n);}
  function stepNpc(n,dt){
    const p=G.player?.pos,r=n.rig;if(n.cool>0)n.cool-=dt;
    if(n.mode==='talk'){if(p)encara(W,n,dt,Math.atan2(p.x-n.pos.x,p.z-n.pos.z));else halt(n);place(n);}
    else if(n.cheer>0){n.cheer-=dt;halt(n);if(n.cheer<=0)cancelStep(n);}
    else if(n.duo){}
    else{if(!n.plan||n.i>=n.plan.length){n.chat=null;setPlan(n,plan(n));}
      const st=n.plan[n.i];if(st?.fim)n.chat=null;
      stepPlan(W,n,dt,env);n.mode=st?.go?'walk':'act';place(n);
      // Ren passando: vira o rosto; acena quem está de mãos livres
      if(p&&n.job.talk==='tae')passos(n,dt,p);
      else if(p){const d=Math.hypot(p.x-n.pos.x,p.z-n.pos.z);if(d<3.6&&!n.chat&&!st?.clip){n.lookedRen=true;r.setLook?.(LOOKP.set(p.x,p.y+1.5,p.z));
          if(!n.cool&&!(n.cool>0)||n.cool<=0){n.cool=rng.range(22,40);if(n.job.talk==='cand'&&!n.greet){n.greet=1;r.play('bow_greet',{dur:1.6});}else if(!st?.sit&&!st?.carry&&(!st?.act||st.act==='pesar'||st.act==='olhar'))r.gesto('aceno',1.8);}}else if(n.lookedRen){n.lookedRen=false;if(!n.chat)r.setLook?.(null);}}}
    if(!p||(p.x-n.pos.x)**2+(p.z-n.pos.z)**2<1600)r.update(dt);}
  const LOOKP=new THREE.Vector3();
  function idle(dt){time+=dt;chats(dt);duo(dt);for(const n of npcs.values())stepNpc(n,dt);}
  // ---- conversa
  function lines(n){const pl=G.homeLine?.(n.job);if(pl)return pl;const T=G.STORY||{},j=n.job;let l=null;try{l=j.talk==='tae'?T.taeHome?.(G):j.talk==='student'?T.studentLine?.(G,j.s):T.candidateLine?.(G,j.s);}catch(e){console.error('fala',e);}
    if(l&&!Array.isArray(l))l=[l];if(!l||!l.length){const d=j.talk==='tae'&&T.pickLine&&T.SANCTUARY_LINES?T.pickLine(G,T.SANCTUARY_LINES):null;l=[d?(typeof d==='string'?{who:'Tae',text:d}:d):{who:j.name,text:j.talk==='cand'?'Disseram que aqui se aprende a ficar de pé. Posso tentar?':j.s?.rest>0?'Estou bem. Só preciso que o chão pare de se mexer.':'Mais uma série e eu varro o pátio.'}];}
    return l;}
  // ---- perguntas a Tae
  const flags=()=>G.meta.flags;
  const topics=()=>ASK.filter(a=>{try{return!a.when||a.when(G.meta.data.stats,H);}catch(e){return false;}});
  // o convite "(perguntas)" vale até o fim da visita em que a lista foi aberta, enquanto sobrar pergunta
  const taeLabel=()=>posTopics(G).length?'Falar com Tae (a casa)':!flags().ask_visita&&topics().some(a=>!flags()['ask_'+a.id])?'Falar com Tae (perguntas)':'Falar com Tae';
  async function questions(){let last=null;flags().ask_visto=1;G.meta.save?.();
    while(M.status==='active'){const L=topics(),P=posTopics(G),id=await G.ui.ask([...P,...L.map(a=>({id:a.id,q:a.q,done:!!flags()['ask_'+a.id]}))],{focus:last});
      if(id&&id.startsWith('pos_')){last=id;
        if(id==='pos_obra'){const n=G.meta.data.obras;if(buildObra(G)){G.audio.sfx('bell');G.ui.toast(`Vila: ${obraNome(n)} de pé`);vila.dispose();vila=createVila(G,W);lareiras();}else{G.audio.sfx('ui_back');G.ui.toast('Ainda falta material ou eco para essa obra');}continue;}
        G.replayFinal=id==='pos_escolha'?'escolha':G.meta.data.final==='descansar'?'ficar':'descansar';G.leaveHome=true;break;}
      const a=L.find(x=>x.id===id);if(!a)break;
      last=id;flags()['ask_'+id]=1;G.meta.save?.();G.input.reset();await G.ui.dialog(a.a);}}
  async function talk(n){if(busy)return;busy=true;const st=n.plan?.[n.i],sit=!!st?.sit;setP(null);G.state='dialog';G.input.reset();G.input.unlockPointer?.();
    n.chat=null;halt(n);if(!sit){n.mode='talk';n.rig.stop?.();n.rig.segura(null);n.rig.setGuard(false);n.rig.vida('falar',{t0:Math.random()*10,rate:n.who.rate});if(n.job.talk!=='tae')n.rig.play('bow_greet',{dur:1.5});}
    n.rig.setLook?.(G.player?.pos);
    try{await G.ui.dialog(lines(n));if(n.job.talk==='tae'&&M.status==='active')await questions();}catch(e){console.error('dialog',e);}
    n.rig.setLook?.(null);if(!sit)n.rig.vida(null);G.input.reset();busy=false;if(M.status!=='active')return;G.state='play';if(!sit){n.mode='act';cancelStep(n);}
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
  // janelas acesas ao longe: um ponto por lareira (até 90), um único desenho, por cima da névoa
  let far=null,farN=0;
  function lareiras(){const n=Math.min(90,hearths(G.meta.data));if(n===farN&&far)return;farN=n;if(far){G.scene.remove(far);far.geometry.dispose();far.material.dispose();}
    const P=new Float32Array(n*3),r=makeRng(311),lv=hearthLevel(G.meta.data);for(let i=0;i<n;i++){const casa=Math.floor(i/3),q=makeRng(97+casa),a=q.range(-1.75,1.75),d=q.range(31,35+lv*2.5),x=Math.sin(a)*d+r.range(-1.4,1.4),z=Math.cos(a)*d+r.range(-1,1);P.set([x,W.heightAt(x,z)+q.range(1.2,3.2),z],i*3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
    far=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'void main(){vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(projectionMatrix[1][1]*190./-p.z,3.,22.);}',fragmentShader:'void main(){float d=length(gl_PointCoord-.5)*2.;float c=max(0.,1.-d);gl_FragColor=vec4(vec3(1.,.66,.28)*(c*c*1.1+smoothstep(.35,.1,d)*.7),1.);}'}));
    far.frustumCulled=false;far.renderOrder=9;G.scene.add(far);}
  let offH=null,vila={dispose(){}};
  function start(){lareiras();vila=createVila(G,W);offH=G.bus.on('hearth',()=>{if(M.status==='active')lareiras();});const a=station('altar');if(a)SINO.set(a.x,W.heightAt(a.x,a.z)+2.2,a.z);bancadas();sync(true);refreshGoal();if(!off)off=G.bus.on('home:change',d=>{if(M.status!=='active')return;bancadas();sync(false);refreshGoal();prompt=null;
    if(d.what==='build')for(const n of npcs.values())if(n.mode!=='walk'&&n.job.anim!=='sit'&&!n.chat)n.rig.vida(null),n.rig.segura(null),n.rig.play('cheer',{dur:1.5}),n.cheer=1.5;});}
  function dispose(){M.status='done';offH?.();vila.dispose();if(far){G.scene.remove(far);far.geometry.dispose();far.material.dispose();far=null;farN=0;}if(flags().ask_visto&&!flags().ask_visita){flags().ask_visita=1;G.meta.save?.();}off?.();for(const m of fixos.splice(0))G.scene.remove(m);G.ui.setPrompt(null);for(const[k,n]of[...npcs])drop(k,n);}
  return M;
}
