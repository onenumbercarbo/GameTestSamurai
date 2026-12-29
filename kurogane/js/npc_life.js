// Vida dos moradores: andar como gente (curva, aceleração, freada, giro no lugar, desvio) e uma fila de passos por plano.
import * as THREE from 'three';
import {clamp,angleDelta} from './util.js';
import {VIDA} from './assets/anim_vida.js';

const PI=Math.PI,LOOK=new THREE.Vector3();

// altura do chão sem degrau (o piso da jaula fica um palmo acima do terreno)
function chao(W,n,dt){const d=W.heightAt(n.pos.x,n.pos.z)-n.pos.y,m=Math.abs(d)>.6?1:.7*dt+Math.hypot(n.vx||0,n.vz||0)*dt*.8;n.pos.y+=clamp(d,-m,m);}
// partida, parada e giro capturados: a raiz percorre a curva da própria captura (o pé apoiado não desliza)
const R=(c,u,k)=>{const n=c.r.length/3,f=clamp(u)*(n-1),i=Math.min(n-2,f|0),t=f-i;return c.r[i*3+k]*(1-t)+c.r[i*3+3+k]*t;};
function comeca(n,name,o={}){const c=VIDA[name];n.tr={name,c,t:0,u:0,rate:o.rate||1,k:o.k||1,ky:o.ky||1,yaw0:n.yaw,giro:name.startsWith('vira')};n.wy=0;n.rig.passo(name,0);}
export function solta(n){if(!n.tr)return;n.tr=null;n.rig.passo(null);}
function transita(W,n,dt,tx,tz,o){
  const tr=n.tr,c=tr.c,u0=tr.u;tr.t+=dt*tr.rate;const u=tr.u=Math.min(1,tr.t/c.dur),esc=n.rig.escala;
  const lx=(R(c,u,0)-R(c,u0,0))*esc*tr.k,lz=(R(c,u,1)-R(c,u0,1))*esc*tr.k;
  if(tr.giro)n.yaw=angleDelta(0,tr.yaw0+R(c,u,2)*tr.ky);
  else{const dx=tx-n.pos.x,dz=tz-n.pos.z;if(Math.hypot(dx,dz)>.35){const e=angleDelta(n.yaw,Math.atan2(dx,dz));if(Math.abs(e)<1)n.yaw=angleDelta(0,n.yaw+clamp(e,-1.2*dt,1.2*dt));}}
  const a=tr.giro?tr.yaw0:n.yaw,s=Math.sin(a),co=Math.cos(a);let x=n.pos.x+lx*co+lz*s,z=n.pos.z-lx*s+lz*co;
  if(!o.ghost&&Math.hypot(tx-x,tz-z)>.9){const q=W.resolveCircle(x,z,.3);x=q.x;z=q.z;}
  const vx=dt?(x-n.pos.x)/dt:0,vz=dt?(z-n.pos.z)/dt:0;n.pos.x=x;n.pos.z=z;chao(W,n,dt);
  if(!tr.giro){n.vx=vx;n.vz=vz;}
  n.rig.root.position.copy(n.pos);n.rig.root.rotation.y=n.yaw;const sy=Math.sin(n.yaw),cy=Math.cos(n.yaw);n.rig.locomotion(vx*cy-vz*sy,vx*sy+vz*cy);n.rig.passo(tr.name,u);
  if(u>=1){if(tr.giro){n.vx=n.vz=0;n.viraCd=1.2;n.rig.locomotion(0,0);}else if(tr.name.startsWith('chega')){n.vx=n.vz=0;n.rig.locomotion(0,0);}else{const v=Math.min(Math.hypot(n.vx,n.vz)||.9,o.speed||1.1);n.vx=Math.sin(n.yaw)*v;n.vz=Math.cos(n.yaw)*v;}solta(n);}
}
function vira(n,e){const a=Math.abs(e),lado=e>0?'E':'D',g=a>2.5?'180':'90',full=-VIDA['vira'+g+'D'].r.at(-1);comeca(n,'vira'+g+lado,{ky:clamp(a/full,.55,1.45),rate:g==='90'?1.15:1.25});}

// parado, virar para alguém: giro capturado quando é muito, giro amortecido quando é pouco (com pausa para não encadear giros)
export function encara(W,n,dt,aim){
  if(n.tr&&!n.tr.giro)solta(n);n.vx=n.vz=0;if(n.viraCd>0)n.viraCd-=dt;
  if(!n.tr){const e=angleDelta(n.yaw,aim);if(Math.abs(e)>1.05&&!(n.viraCd>0)&&n.rig.passo&&n.rig.current!=='sit')vira(n,e);else{turnBody(n,aim,dt,2.2);n.rig.locomotion(0,0);return;}}
  transita(W,n,dt,n.pos.x,n.pos.z,{ghost:1});
}

// n: {rig,pos,yaw} + estado do andar. o: {speed,acc,dec,face,others,carry}
export function stepWalk(W,n,dt,tx,tz,o={}){
  if(n.vx===undefined){n.vx=n.vz=n.wy=0;}if(n.semParte>0)n.semParte-=dt;if(n.viraCd>0)n.viraCd-=dt;if(n.avoidT>0)n.avoidT-=dt;
  const acc=o.acc||1.1,dec=o.dec||1.0,top=o.speed||1.1;
  let dx=tx-n.pos.x,dz=tz-n.pos.z;const d=Math.hypot(dx,dz);let v=Math.hypot(n.vx,n.vz),wx=0,wz=0;
  const there=d<(o.arrive||.14),cap=!!n.rig.passo&&!o.semCaptura;
  const closeOther=(o.others||[]).some(q=>q&&q!==n.pos&&Math.hypot(q.x-n.pos.x,q.z-n.pos.z)<1.2);
  const targetBlocked=d<1.35&&(o.others||[]).some(q=>q&&q!==n.pos&&Math.hypot(q.x-tx,q.z-tz)<.95);
  if(n.tr){// alguém entrou na frente: volta para a passada normal
    const hx=Math.sin(n.yaw),hz=Math.cos(n.yaw);if(!n.tr.giro&&(o.others||[]).some(q=>{if(!q||q===n.pos)return false;const ax=q.x-n.pos.x,az=q.z-n.pos.z,r=Math.hypot(ax,az);return r<.7&&ax*hx+az*hz>.5*r;})){solta(n);n.semParte=3;}
    else{transita(W,n,dt,tx,tz,o);return false;}}
  if(cap&&v<.15&&!targetBlocked){
    const h=there?o.face:Math.atan2(dx,dz),e=h===undefined?0:angleDelta(n.yaw,h);
    if(Math.abs(e)>(there?.95:1.15)&&!(n.viraCd>0)&&!closeOther){vira(n,e);n.vx=n.vz=0;transita(W,n,dt,tx,tz,o);return false;}
    if(!there&&d>1.5&&v<.04&&!(n.semParte>0)&&!closeOther){comeca(n,'parte',{rate:clamp((o.speed||1.1)/.95,.85,1.15)});transita(W,n,dt,tx,tz,o);return false;}
  }else if(cap&&!there&&v>.45){
    // chegada: no apoio do pé certo, a parada capturada cobre o que falta
    const f=n.rig.fase,p=n.ph??f;n.ph=f;const esq=f<p-.5,dir=p<.5&&f>=.5,D=R(VIDA.chega,1,1)*n.rig.escala;
    if((esq||dir)&&d>D*.62&&d<D*1.4&&Math.abs(angleDelta(n.yaw,Math.atan2(dx,dz)))<.5){comeca(n,esq?'chega':'chegaE',{k:clamp(d/D,.7,1.35),rate:clamp(v/.95,.8,1.2)});transita(W,n,dt,tx,tz,o);return false;}
  }
  if(!there&&!targetBlocked){
    const s=W.steer(n.pos.x,n.pos.z,tx,tz,.35);let ux=s.x,uz=s.z;
    // desvia de quem está no caminho mantendo o mesmo lado escolhido (sem oscilar)
    let slow=1,blocked=false;
    for(const q of o.others||[]){if(!q||q===n.pos)continue;const ax=q.x-n.pos.x,az=q.z-n.pos.z,r=Math.hypot(ax,az);if(r>1.6||r<1e-3)continue;
      const front=(ax*ux+az*uz)/r;if(front<.25||r>d+.4)continue;
      blocked=true;
      if(!(n.avoidT>0)){const cr=ax*uz-az*ux;n.avoidSide=cr>.08*r?-1:cr<-.08*r?1:(n.avoidSide||-1);n.avoidT=1.2;}
      const side=n.avoidSide||-1,k=front*clamp((1.6-r)/.9);
      const px=uz*side,pz=-ux*side;ux+=px*k*1.1;uz+=pz*k*1.1;if(r<.85)slow=Math.min(slow,clamp((r-.5)/.35,.08,1));}
    if(!blocked&&!(n.avoidT>0))n.avoidSide=0;
    const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;
    const want=Math.min(top*slow,Math.sqrt(2*dec*Math.max(0,d-.08))+.12);
    wx=ux*want;wz=uz*want;
  }
  // parado e de costas para o destino: primeiro gira suavemente, depois sai (evita girar se alguém bloqueia bem perto)
  const head=there||targetBlocked?null:Math.atan2(wx,wz);
  if(!there&&!targetBlocked&&!closeOther&&v<.25&&Math.abs(angleDelta(n.yaw,head))>1.15){wx=wz=0;n.spin=true;}else n.spin=false;
  // aceleração separada: ao longo do rumo (humana) e de lado (curva)
  let ax=wx-n.vx,az=wz-n.vz;
  if(v>.12){const hx=n.vx/v,hz=n.vz/v;let al=ax*hx+az*hz,lx=ax-hx*al,lz=az-hz*al;const ll=Math.hypot(lx,lz),la=2.2*dt;
    al=clamp(al,-dec*1.5*dt,acc*dt);if(ll>la){lx*=la/ll;lz*=la/ll;}n.vx+=hx*al+lx;n.vz+=hz*al+lz;}
  else{const l=Math.hypot(ax,az),m=acc*dt;if(l>m){ax*=m/l;az*=m/l;}n.vx+=ax;n.vz+=az;}
  v=Math.hypot(n.vx,n.vz);if((there||targetBlocked)&&v<.08){n.vx=n.vz=0;v=0;}
  if(v>0){let x=n.pos.x+n.vx*dt,z=n.pos.z+n.vz*dt;if(d>.9&&!o.ghost){const q=W.resolveCircle(x,z,.3);x=q.x;z=q.z;}n.pos.x=x;n.pos.z=z;}
  chao(W,n,dt);
  // corpo: acompanha o rumo com giro amortecido (chega a olhar antes de virar o quadril)
  const aim=targetBlocked?Math.atan2(dx,dz):n.spin?head:v>.22?Math.atan2(n.vx,n.vz):there&&o.face!==undefined?o.face:head??n.yaw;
  turnBody(n,aim,dt,n.spin||there||targetBlocked?2.2:3.0);
  const s=Math.sin(n.yaw),c=Math.cos(n.yaw);
  n.rig.root.position.copy(n.pos);n.rig.root.rotation.y=n.yaw;
  n.rig.locomotion(n.vx*c-n.vz*s,n.vx*s+n.vz*c);
  if(!there&&!targetBlocked){const a=head??n.yaw;LOOK.set(n.pos.x+Math.sin(a)*3,n.pos.y+1.4,n.pos.z+Math.cos(a)*3);n.rig.setLook?.(LOOK);}
  return there&&v===0&&(o.face===undefined||Math.abs(angleDelta(n.yaw,o.face))<.12);
}
// giro com aceleração limitada (nunca salta de 0 à velocidade máxima)
export function turnBody(n,aim,dt,max=3){
  const e=angleDelta(n.yaw,aim),want=clamp(e*3.5,-max,max);n.wy=(n.wy||0)+clamp(want-(n.wy||0),-8*dt,8*dt);
  n.yaw=angleDelta(0,n.yaw+(Math.abs(n.wy*dt)>Math.abs(e)&&n.wy*e>0?e:n.wy*dt));
}
export function halt(n){solta(n);n.vx=n.vz=0;n.rig.locomotion(0,0);}

// ---------- planos ----------
// passos: {go:[x,z],face,carry} {act,dur,rate,face} {gest,dur} {wait,look} {clip,dur,every} {guard,dur} {chat,dur}
export function stepPlan(W,n,dt,env){
  const st=n.plan?.[n.i];if(!st)return false;const r=n.rig;
  if(n.sobe>0){n.sobe-=dt;r.locomotion(0,0);if(n.sobe<=0){r.stop();enter(n,st,env);}return true;}
  if(!n.in){n.in=true;n.st=0;
    // sentado e o próximo passo é de pé: levanta antes (sem salto)
    if((r.current==='sit'||r.current==='senta')&&!st.sit&&!st.keep&&st.once!=='levanta'){r.vida(null);r.stop();r.play('levanta',{dur:SOBE,hit:.98});n.sobe=SOBE;n.walked=true;return true;}
    enter(n,st,env);}
  if(st.sit&&r.current==='senta'&&n.st>SOBE+.2)r.play('sit',{dur:.01,loop:true});
  n.st+=dt;let done=false;
  if(st.go){done=stepWalk(W,n,dt,st.go[0],st.go[1],{speed:st.speed||n.who.speed,face:st.face,others:env.others(n),arrive:st.arrive,ghost:st.ghost,acc:st.acc,dec:st.dec})||n.st>30;}
  else{
    solta(n);if(n.vx||n.vz){stepWalk(W,n,dt,n.pos.x,n.pos.z,{semCaptura:1});}else{r.locomotion(0,0);if(st.face!==undefined)turnBody(n,st.face,dt,2.4);}
    if(st.look){const p=st.look();if(p)r.setLook?.(p);}
    else if((!st.act||st.act==='pesar'||st.act==='olhar')&&!st.clip&&(n.glance-=dt)<0){n.glance=1.6+Math.random()*3.4;if(Math.random()<.45)r.setLook?.(null);else{const a=n.yaw+(Math.random()-.5)*2.2;LOOK.set(n.pos.x+Math.sin(a)*4,n.pos.y+1.1+Math.random()*.8,n.pos.z+Math.cos(a)*4);r.setLook?.(LOOK.clone());}}
    if(st.clip&&(n.next-=dt)<0){const c=st.clip[n.k++%st.clip.length];r.play(c,{dur:st.cd||1.25});n.next=(st.cd||1.25)+.1+Math.random()*.7;}
    if(st.mini&&(n.mini-=dt)<0){const d=2.2+Math.random();n.mini=st.every!==undefined?d+st.every*(.5+Math.random()):2.8+Math.random()*2.4;/* sem repetir o gesto anterior */let g;do g=st.mini[Math.random()*st.mini.length|0];while(g===n.g0&&st.mini.length>1);n.g0=g;r.gesto(g,d);}
    done=st.until?st.until()||n.st>st.dur:n.st>=st.dur;
  }
  if(done){leave(n,st);n.i++;n.in=false;}
  return true;
}
const SOBE=2.3;
function enter(n,st){const r=n.rig;n.glance=.4+Math.random();n.next=.6+Math.random()*.8;n.mini=st.every!==undefined?.3+st.every:2+Math.random()*3;n.k=Math.random()*3|0;
  r.segura(st.carry||null);r.setLook?.(null);
  if(st.keep)return;/* continua como está (refém ainda sentado) */
  if(st.go){n.walked=true;r.vida(null);r.stop?.();r.setGuard(false);return;}
  if(st.once){r.vida(null);r.stop?.();r.play(st.once,{dur:st.dur,hit:st.once==='levanta'?.98:undefined});}
  else if(st.sit){if(r.current!=='sit'&&r.current!=='senta'){r.stop?.();r.vida(null);if(n.walked)r.play('senta',{dur:SOBE,hit:.98});else r.play('sit',{dur:.01,loop:true});}}else{r.stop?.();r.vida(st.act||null,{t0:Math.random()*20,rate:(st.rate||1)*n.who.rate});}
  if(st.act==='beber'||st.act==='alongar'||st.act==='pegar')r.vida(st.act,{t0:0,rate:1});
  if(st.guard)r.setArmed?.(true);
  if(st.gest)r.gesto(st.gest,st.dur);
}
function leave(n,st){if(st.guard)n.rig.setGuard(false);if(st.clip&&n.plan[n.i+1]?.clip===undefined)n.rig.setArmed?.(false);}
export function setPlan(n,plan){solta(n);const s=n.plan?.[n.i];if(s&&n.in)leave(n,s);n.plan=plan;n.i=0;n.in=false;}
export function cancelStep(n){solta(n);n.in=false;}
