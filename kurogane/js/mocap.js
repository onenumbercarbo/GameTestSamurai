// Captura de movimento (CMU) sobre o rig: camada que mistura rotações locais capturadas com a pose autoral,
// sincroniza a marcha pela fase dos apoios, transições por inércia e planta os pés por IK no fim.
// Sem alocação por quadro.
import * as THREE from 'three';
import {CLIPS} from './assets/anim_cmu.js';
import {B} from './char_parts.js';
import {ATIV} from './assets/anim_acao.js';
import {VIDA} from './assets/anim_vida.js';
import {createAcao} from './mocap_acao.js';
import {clamp,smooth,angleDelta} from './util.js';
const Q=THREE.Quaternion,V=THREE.Vector3,NB=21,PI=Math.PI,TAU=PI*2;
export const PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19];
// ---------- clipes ----------
const cache={};
export function getClip(name){let c=cache[name];if(c)return c;const s=CLIPS[name]||ATIV[name]||VIDA[name];if(!s)return null;
  const bin=atob(s.d),a=new Int16Array(bin.length>>1);for(let i=0;i<a.length;i++){const x=bin.charCodeAt(2*i)|bin.charCodeAt(2*i+1)<<8;a[i]=x>32767?x-65536:x;}
  const n=s.n,q=new Float32Array(n*NB*4),h=new Float32Array(n*3),ct=new Uint8Array(n);let o=0;
  const read=(f,b)=>{const k=(f*NB+b)*4,x=a[o++]/32767,y=a[o++]/32767,z=a[o++]/32767;q[k]=x;q[k+1]=y;q[k+2]=z;q[k+3]=Math.sqrt(Math.max(0,1-x*x-y*y-z*z));};
  for(let b=0;b<NB;b++)if(!(s.m>>b&1))read(0,b);
  for(let f=0;f<n;f++){h[f*3]=a[o++]/8000;h[f*3+1]=a[o++]/8000;h[f*3+2]=a[o++]/8000;for(let b=0;b<NB;b++){if(s.m>>b&1)read(f,b);else if(f){const k=(f*NB+b)*4,j=b*4;q[k]=q[j];q[k+1]=q[j+1];q[k+2]=q[j+2];q[k+3]=q[j+3];}}ct[f]=+s.c[f];}
  c=cache[name]={name,n,r:s.r,dur:s.dur,loop:s.loop,hit:s.hit,v:s.v,spd:Math.hypot(s.v[0],s.v[1]),q,h,ct};return c;}
// pose = Float32Array(87): 21 quats + quadril
const P=()=>new Float32Array(NB*4+3);const H0=NB*4;
function sample(c,u,out){const n=c.n;let f=c.loop?(u-Math.floor(u))*n:clamp(u)*(n-1);let i=Math.floor(f)%n;const j=c.loop?(i+1)%n:Math.min(n-1,i+1),t=f-Math.floor(f),q=c.q,a=i*NB*4,b=j*NB*4;
  for(let k=0;k<NB*4;k+=4){const s=q[a+k]*q[b+k]+q[a+k+1]*q[b+k+1]+q[a+k+2]*q[b+k+2]+q[a+k+3]*q[b+k+3]<0?-t:t;for(let z=0;z<4;z++)out[k+z]=q[a+k+z]*(1-t)+q[b+k+z]*s;}
  for(let z=0;z<3;z++)out[H0+z]=c.h[i*3+z]*(1-t)+c.h[j*3+z]*t;return c.ct[t<.5?i:j];}
// acumula out += w*p (com alinhamento de hemisfério)
function acc(out,p,w,first){if(first){for(let k=0;k<out.length;k++)out[k]=p[k]*w;return;}for(let k=0;k<NB*4;k+=4){const s=out[k]*p[k]+out[k+1]*p[k+1]+out[k+2]*p[k+2]+out[k+3]*p[k+3]<0?-w:w;for(let z=0;z<4;z++)out[k+z]+=p[k+z]*s;}for(let z=0;z<3;z++)out[H0+z]+=p[H0+z]*w;}
function norm(p){for(let k=0;k<NB*4;k+=4){const l=Math.hypot(p[k],p[k+1],p[k+2],p[k+3])||1;p[k]/=l;p[k+1]/=l;p[k+2]/=l;p[k+3]/=l;}}
// velocidade de jogo (m/s no tamanho do modelo) em que cada degrau da marcha vale por inteiro
const RUNG={walk:1.4,walkF:1.3,walkO:.55,walkB:1.2,jog:2.8,run:4.7,sprint:7.2};
// ---------- estilos ----------
const BASE={idle:['idle','idle2'],ladder:['walk','jog','run','sprint'],back:'back',left:'sideA',right:'sideB',stance:'stance'};
const STYLES={ren:{...BASE,idle:['idle'],ladder:['walk','jog','run']},
  woman:{...BASE,idle:['idleF'],ladder:['walkF','jog','run']},
  old:{...BASE,idle:['idleO'],ladder:['walkO','walk']},
  bandit:{...BASE,idle:['idleB','idle2'],ladder:['walkB','jog','run'],stance:'idleB'},
  brute:{...BASE,idle:['idleB'],ladder:['walkB','jog','run'],stance:'idleB'},
  calm:{...BASE,idle:['idle'],ladder:['walk','jog','run']},
  soldier:{...BASE,idle:['idle','idle2'],ladder:['walk','jog','run'],guard:true},
  student:{...BASE,idle:['idle','idle2'],ladder:['walk','jog','run','sprint'],guard:true},
  girl:{...BASE,idle:['idle2'],ladder:['walkF','jog','run'],guard:true},
  giant:{...BASE,idle:['idleB'],ladder:['walkB','jog'],stance:'idleB',peso:.55},
  monk:{...BASE,idle:['idle'],ladder:['walkF','jog'],peso:.7}};
export function styleFor(kind,variant,M){if(M.style&&STYLES[M.style])return M.style;if(kind==='ren')return'ren';if(kind==='aldeao')return variant%2?'woman':variant===2?'old':'calm';
  if(kind==='bandido')return'bandit';if(kind==='bruto')return'brute';if(kind==='goro')return'giant';if(kind==='monge')return'monk';
  if(kind==='lanceiro'||kind==='capitao')return'soldier';if(kind==='arqueiro')return'calm';if(kind==='aluno')return variant%2?'girl':'student';return'ren';}
// golpes: captura que dá a camada de tronco; yaw = sentido esperado do giro (+ para a esquerda)
export const SWING={light1:['sw1',1],light1b:['sw2',-1],light2:['sw2',-1],light2b:['sw1',1],light3:['sw3',0],light3b:['sw3',0],light4:['sw1',1],heavy:['swH',1],heavy2:['swH',-1],
  atk_a:['sw1',1],atk_b:['sw2',-1],atk_c:['sw3',0],riposte:['sw3',0],yari1:['sw3',0],yari2:['sw1',1],dodge:['dodge',0]};
const qa=new Q(),qb=new Q(),qc=new Q(),qd=new Q(),v1=new V(),v2=new V(),v3=new V(),v4=new V(),v5=new V(),E=new THREE.Euler();
const getQ=(p,i,o)=>o.set(p[i*4],p[i*4+1],p[i*4+2],p[i*4+3]),setQ=(p,i,q)=>{p[i*4]=q.x;p[i*4+1]=q.y;p[i*4+2]=q.z;p[i*4+3]=q.w;};
// quat -> vetor de rotação
const toVec=(q,o)=>{const s=q.w<0?-1:1,l=Math.hypot(q.x,q.y,q.z);const k=l<1e-6?2*s:2*Math.atan2(l,q.w*s)/l*s;return o.set(q.x*k,q.y*k,q.z*k);};
const fromVec=(x,y,z,o)=>{const a=Math.hypot(x,y,z);if(a<1e-6)return o.set(x/2,y/2,z/2,1).normalize();const s=Math.sin(a/2)/a;return o.set(x*s,y*s,z*s,Math.cos(a/2));};
const swingDir={};function dirOf(c){if(swingDir[c.name]!==undefined)return swingDir[c.name];const t=P(),h=c.hit??.5,yaw=u=>{sample(c,u,t);getQ(t,0,qa);getQ(t,1,qb);getQ(t,2,qc);qa.multiply(qb).multiply(qc);v1.set(0,0,1).applyQuaternion(qa);return Math.atan2(v1.x,v1.z);};
  return swingDir[c.name]=Math.sign(angleDelta(yaw(Math.max(0,h-.22)),yaw(Math.min(1,h+.2))))||1;}
export const stats={lock:0};
export function createMocap(kind,variant,M,J){
  const st=STYLES[styleFor(kind,variant,M)],L1=Math.hypot(...[0,1,2].map(i=>J[B.shL][i]-J[B.thL][i])),L2=Math.hypot(...[0,1,2].map(i=>J[B.ftL][i]-J[B.shL][i])),LEG=L1+L2,footY=J[B.ftL][1]-.088;
  const tgt=P(),out=P(),tmp=P(),prev=P(),off=new Float32Array(NB*3),offV=new Float32Array(NB*3),offH=new Float32Array(3),offHV=new Float32Array(3),delta=P();
  const OFF=J.map((j,i)=>i<NB&&i?new V(j[0]-J[PAR[i]][0],j[1]-J[PAR[i]][1],j[2]-J[PAR[i]][2]):new V());
  const W=new Float32Array(NB),loc=[];for(let i=0;i<NB;i++)loc.push(new Q());
  const style=styleFor(kind,variant,M);let cw=0,oa=null,ow=0,tw=0,sig='',actT=0,act=null,aG=0,pivo=-1;
  let phase=Math.random(),tIdle=Math.random()*9,idleI=0,idleNext=7+Math.random()*7,key='',has=false,mvw=0,warp=1,dirX=0,dirZ=1,wLeg=0,wTor=0,wHead=0,wAL=0,wAR=0,lastSp=0,stopT=9,sw=null,swU=0,swW=0,ctL=1,ctR=1,lastDrop=0,lean=0,leanV=0,roll=0,rollV=0,csp=0;
  const sx=new Float32Array(8),sv=new Float32Array(8);const spr=(i,to,w,dt)=>{const e=Math.exp(-w*dt),d=sx[i]-to,q=(sv[i]+w*d)*dt;sx[i]=to+(d+q)*e;sv[i]=(sv[i]-w*q)*e;return clamp(sx[i]);};
    const feet=[0,1].map(s=>({s,on:false,done:false,toe:false,lx:0,lz:0,yaw:0,ox:0,oz:0,oy:0,vx:0,vz:0,vy:0,step:9,fx:0,fz:0,fyaw:0,w:0}));
  const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
  // locomoção: pose capturada para a velocidade (no referencial do personagem) em `tgt`
  function locomotion(dt,vx,vz,armed,turn,tr,tu){
    const sp=Math.hypot(vx,vz);
    if(tr){// partida, parada e giro: a captura inteira no tempo dela; a raiz anda junto (npc_life)
      const f=sample(getClip(tr),tu,tgt);norm(tgt);ctL=f&1;ctR=f&2?1:0;mvw=1;warp=1;dirX=0;dirZ=1;csp=sp;phase=0;return;}mvw=damp(mvw,smooth(.1,.75,sp),14,dt);if(sp>.12&&Math.abs(turn)<3.5){/* em meia-volta a direção relativa gira sozinha: mantém */dirX=damp(dirX,vx/sp,12,dt);dirZ=damp(dirZ,vz/sp,12,dt);}
    csp=damp(csp,sp,16,dt);const m=Math.hypot(dirX,dirZ)||1,dx=dirX/m,dz=dirZ/m;
    let wf=Math.max(0,dz),wb=Math.max(0,-dz),wl=Math.max(0,dx),wr=Math.max(0,-dx);wf*=wf;wb*=wb;wl*=wl;wr*=wr;
    // degrau da escada para frente
    const lad=st.ladder;let i=0;while(i<lad.length-1&&csp>RUNG[lad[i+1]])i++;const A=getClip(lad[i]),C=getClip(lad[Math.min(lad.length-1,i+1)]);
    const sa=RUNG[A.name],sc=RUNG[C.name];let k=C===A?0:smooth(0,1,clamp((csp-sa*1.1)/(sc*.95-sa*1.1+1e-3)));
    // distância por ciclo e frequência natural da mistura
    let dist=0,fr=0,sum=0;const add=(c,w)=>{if(w<.01)return;dist+=c.spd*LEG*c.dur*w;fr+=w/c.dur;sum+=w;};
    add(A,wf*(1-k));add(C,wf*k);const Bk=getClip(st.back),Lf=getClip(st.left),Rt=getClip(st.right);add(Bk,wb);add(Lf,wl);add(Rt,wr);dist/=sum;fr/=sum;
    const nat=dist*fr;let freq=fr*Math.pow(clamp(csp/nat,.25,3),.48);freq=clamp(freq,.55,kind==='ren'?2.05:1.75);
    warp=damp(warp,clamp(csp/(freq*dist),.35,kind==='ren'?1.35:1.55),18,dt);if(sp>.1)phase=(phase+dt*freq)%1;
    // parado
    tIdle+=dt;if((idleNext-=dt)<=0&&st.idle.length>1&&mvw<.05){idleNext=9+Math.random()*9;idleI=(idleI+1)%st.idle.length;swapKey();}
    let first=true;const ic=getClip(act==='preso'?'sentar':act==='olhar'||act==='apoiar'?'pesar':act&&act!=='carregar'?act:armed>.5?st.stance:st.idle[idleI]);let cl=3,cr=3;
    if(mvw<.999){const idDur=kind==='ren'&&!act?ic.dur*(armed>.5?1.6:1.25):ic.dur;sample(ic,(act?actT:tIdle)/idDur,tmp);if(kind==='ren'&&!act){tmp[H0]*=.22;tmp[H0+2]*=.22;const my=armed>.5?1.088:1.123;tmp[H0+1]=my+(tmp[H0+1]-my)*.3;}acc(tgt,tmp,1-mvw,true);first=false;}
    if(mvw>.001){let top=0,ct=3;const put=(c,w)=>{if(w<.005)return;const f=sample(c,phase,tmp);acc(tgt,tmp,w*mvw/sum,first);first=false;if(w>top){top=w;ct=f;}};
      put(A,wf*(1-k));put(C,wf*k);put(Bk,wb);put(Lf,wl);put(Rt,wr);if(mvw>.5){cl=ct&1;cr=ct&2;}}
    norm(tgt);ctL=cl&1;ctR=cr&3?1:0;
  }
  function swapKey(){key='!';}
  // inércia: guarda a diferença (rotação) entre o que estava na tela e o alvo novo e a dissolve
  function inertia(dt,k){
    if(k!==key&&has){for(let i=0;i<NB;i++){getQ(prev,i,qa);getQ(tgt,i,qb).invert();qa.multiply(qb);toVec(qa,v1);off[i*3]=v1.x;off[i*3+1]=v1.y;off[i*3+2]=v1.z;offV[i*3]=offV[i*3+1]=offV[i*3+2]=0;}for(let z=0;z<3;z++){offH[z]=prev[H0+z]-tgt[H0+z];offHV[z]=0;}}
    key=k;const w=13,e=Math.exp(-w*dt);
    for(let j=0;j<NB*3;j++){const q=(offV[j]+w*off[j])*dt;off[j]=(off[j]+q)*e;offV[j]=(offV[j]-w*q)*e;}
    for(let z=0;z<3;z++){const q=(offHV[z]+w*offH[z])*dt;offH[z]=(offH[z]+q)*e;offHV[z]=(offHV[z]-w*q)*e;}
    for(let i=0;i<NB;i++){getQ(tgt,i,qb);fromVec(off[i*3],off[i*3+1],off[i*3+2],qa).multiply(qb);setQ(out,i,qa);}
    for(let z=0;z<3;z++)out[H0+z]=tgt[H0+z]+offH[z];prev.set(out);has=true;
  }
  const api={get phase(){return phase;},perna:LEG,feet,get dbg(){return{warp,drop:lastDrop,mvw};},
    // golpe levado: h = [frente, lado, rolagem] do impacto, k = intensidade 1..3
    react(h,k){ac.react(h,k);ac.corta(.14,true);},
    reset(){has=false;pivo=-1;aG=0;ac.reset();off.fill(0);offV.fill(0);offH.fill(0);offHV.fill(0);for(const f of feet){f.on=false;f.ox=f.oz=f.oy=0;f.step=9;}},
    // C: estado vindo do rig. jp/jq: pose autoral já resolvida (espaço do modelo); é alterada no lugar.
    apply(dt,C,jp,jq){
      if(api.off)return false;const{clip,name,u,armed,holdL,holdR,aim}=C;
      act=C.act;actT=C.actT||0;const gaitClip=clip&&clip.legs==='gait'&&clip.cycle,free=!clip||gaitClip||!!act,s=clip&&u>=0&&!act&&SWING[name];
      const esq=name==='dodge'&&!!clip;if(esq&&!api.esq)ac.corta(.34);api.esq=esq;
      aG=ac.giro(dt,C.yaw,(free||esq)&&!C.tr,jp,jq,st.peso||1);if(C.tr)aG=0;if(Math.abs(aG)>.35)ac.corta(.2);
      {const c=Math.cos(aG),sn=Math.sin(aG);locomotion(dt,C.vx*c-C.vz*sn,C.vx*sn+C.vz*c,armed,C.turn,free?C.tr:null,C.trU);}
      const atk=!!clip&&!!clip.trail&&!act;if(!atk&&api.atk)ac.corta(.22,true);api.atk=atk;
      {const k=(act||'')+(C.carry||0);if(k!==sig){sig=k;ac.corta(.35);}}
      inertia(dt,idleI+(C.tr||'')+(act||'')+(armed>.5?'a':'r'));
      // parada: o tronco assenta com o fim de uma captura de corrida que freia
      const sp=Math.hypot(C.vx,C.vz);if(lastSp>2.2&&sp<2.2&&free)stopT=0;lastSp=sp;
      // pesos por região
      const ok=free&&aim<.05&&C.grounded?1:0;
      const marcial=style==='ren'||!!st.guard,wOld=spr(5,style==='old'&&ok&&!act?1:0,12,dt),wGu=spr(6,marcial&&C.guard&&ok&&!act?1:0,14,dt),wIdle=spr(7,marcial&&ok&&!act&&sp0(C)<.15&&!C.guard&&armed<.5?1:0,sp0(C)<.15?5:14,dt),wPas=Math.max(wOld,wGu);
      const sen=act==='sentar'||act==='preso';
      wLeg=spr(0,ok&&!sen?1:0,ok?14:17,dt);wTor=spr(1,ok*(1-(act?0:.35*armed)),ok?12:18,dt);wHead=spr(2,ok*(1-(act?0:.5*armed)),12,dt);
      wAL=spr(3,ok*(act?1:(1-clamp(holdL*1.4))*(armed>.5&&kind==='ren'?0:1)*(gaitClip?.4:1)),ok?11:18,dt);wAR=spr(4,ok*(act?1:(1-clamp(holdR*1.4))*(gaitClip?0:1)),ok?11:18,dt);
      const golpeia=!!clip&&u>=0&&!act&&(!!clip.trail||name==='dodge'),quieto=wLeg<.002&&wAL<.002&&wAR<.002&&wTor<.002&&!(s||swW>.002)&&wPas<.002&&!golpeia&&!ac.reagindo&&!C.gest&&!C.carry&&cw<=0&&ow<=0&&tw<=0&&Math.abs(aG)<.003&&!sen;
      if(quieto){ac.amortece(dt,jp,jq);wLeg=wTor=wHead=wAL=wAR=0;sx.fill(0);sv.fill(0);ac.solta();for(const f of feet){f.on=false;f.ox=f.oz=f.oy=0;f.step=9;}return false;}
      for(let i=0;i<NB;i++)W[i]=(i===0?wLeg:i<3?wTor:i<5?wHead:i<9?wAL:i<13?wAR:wLeg)*(i===0||i>=13?1-wPas:i<5?1-wGu:1);
      // local autoral
      for(let i=NB-1;i>0;i--)loc[i].copy(jq[PAR[i]]).invert().multiply(jq[i]);loc[0].copy(jq[0]);
      for(let i=0;i<NB;i++){const w=W[i];if(w>.001){getQ(out,i,qa);loc[i].slerp(qa,w);}}
      // golpe: camada de tronco da captura (diferença para o primeiro quadro), no tempo do clipe autoral
      if(s){const c=getClip(s[0]);if(sw!==c){sw=c;}const h=c.hit??.5;swU=u<1?u*h:h+(u-1)*(1-h);swW=smooth(0,.35,u)*(1-smooth(1.45,2,u));}else swW=damp(swW,0,14,dt);
      if(sw&&swW>.002){const mir=s&&s[1]&&dirOf(sw)!==s[1];sample(sw,swU,delta);sample(sw,0,tmp);
        for(const[i,g]of[[1,.45],[2,.5],[3,-.2]]){getQ(tmp,i,qa).invert();getQ(delta,i,qb);qa.multiply(qb);if(mir){qa.y=-qa.y;qa.z=-qa.z;}const k=Math.abs(g)*swW*(sw.name==='dodge'?.55:1);qc.identity().slerp(qa,k);if(g<0)qc.invert();loc[i].multiply(qc);}}
      // ajuste natural para o Ren: corrige o idle torto/inclinado para trás e suaviza o sprint
      if(kind==='ren'&&!act){
        const idW=(1-mvw)*(1-clamp(armed))*wTor;
        if(idW>.01){
          // idle CMU vem inclinado -2.8° para trás e torcido +10.4° para a esquerda
          E.set(.055*idW,-.09*idW,0,'YXZ');qa.setFromEuler(E);loc[1].multiply(qa);
          E.set(.045*idW,-.07*idW,0,'YXZ');qa.setFromEuler(E);loc[2].multiply(qa);
          // relaxa levemente braço direito (que ficava dobrado sobre a barriga) mantendo as mãos livres da capa
          E.set(.10*idW,0,-.02*idW,'XYZ');qa.setFromEuler(E);loc[10].multiply(qa);
          E.set(.16*idW,0,0,'XYZ');qa.setFromEuler(E);loc[11].multiply(qa);
          E.set(.02*idW,0,.02*idW,'XYZ');qa.setFromEuler(E);loc[6].multiply(qa);
        }
        const spW=mvw*smooth(4.0,7.0,csp)*wTor;
        if(spW>.01){
          // inclinação atlética suave ao acelerar (run 18° -> ~24°, nunca 47°)
          E.set(.055*spW,0,0,'XYZ');qa.setFromEuler(E);loc[1].premultiply(qa);loc[2].premultiply(qa);
        }
      }
      // inclinação: freada/arrancada e curva
      {const az=clamp(C.az,-28,28),r=-C.ax*.004-clamp(C.turn*sp*.012,-.16,.16),p=act||wPas>.5?0:clamp(az*(kind==='ren'?.0075:.012),-.22,.22),w=70,d=15;leanV+=((p-lean)*w-leanV*d)*dt;lean+=leanV*dt;rollV+=((r-roll)*w-rollV*d)*dt;roll+=rollV*dt;
        const kk=wTor*(kind==='ren'?.75:1);E.set(lean*.75,0,roll*.6,'XYZ');qa.setFromEuler(E);loc[1].premultiply(qc.identity().slerp(qa,kk*.6));loc[2].premultiply(qc.identity().slerp(qa,kk*.6));if(kind!=='ren')loc[0].premultiply(qc.identity().slerp(qa,wLeg*.35));}
      if(stopT<.75&&kind!=='ren'){stopT+=dt;const c=getClip('stop');sample(c,.55+stopT/c.dur,delta);sample(c,1,tmp);const e=Math.sin(PI*clamp(stopT/.75))**2*.6*wTor;
        for(let i=1;i<NB;i++){if(i>=13)break;const k=i<5?e:e*(i<9?wAL:wAR);getQ(tmp,i,qa).invert();getQ(delta,i,qb);qa.multiply(qb);loc[i].multiply(qc.identity().slerp(qa,k));}}
      // olhar (só onde a captura manda)
      if(wHead>.01){E.set(C.pit*wHead,C.look*wHead,0,'YXZ');qa.setFromEuler(E);qb.identity().slerp(qa,.5);loc[3].premultiply(qb);loc[4].premultiply(qb);}
      // quadril e FK
      const hp=jp[0],wl=wLeg*(1-wPas);hp.x+=(out[H0]*LEG+J[0][0]-hp.x)*wl;hp.y+=(out[H0+1]*LEG+footY+C.ground-hp.y)*wl;hp.z+=(out[H0+2]*LEG+J[0][2]-hp.z)*wl;
      ac.postura(dt,C,loc,hp,wOld,wGu,wIdle);
      const legs=wl>.002||wPas>.002||wIdle>.002,end=legs?NB:13;if(legs)jq[0].copy(loc[0]);for(let i=1;i<end;i++){const p=PAR[i];jq[i].multiplyQuaternions(jq[p],loc[i]);jp[i].copy(OFF[i]).applyQuaternion(jq[p]).add(jp[p]);}
      ac.cabeca(C,jp,jq,wIdle);
      // giro atrasado do corpo inteiro (os pés travados no mundo servem de pivô)
      if(Math.abs(aG)>.003){qa.setFromAxisAngle(v1.set(0,1,0),aG);for(let i=0;i<21;i++){jp[i].applyQuaternion(qa);jq[i].premultiply(qa);}ac.giroCima(jp,jq);}
      if(wl>.02&&!C.far)plant(dt,C,jp,jq,wl);else{pivo=-1;for(const f of feet){f.on=false;f.ox=f.oz=f.oy=0;f.step=9;}}
      if(wPas>.02)ac.passada(dt,C,jp,jq,wOld>wGu?ac.IDOSO:ac.GUARDA,wPas);else ac.solta();
      ac.bracosIdoso(C,jp,jq,wOld);if(act==='carregar')ac.carregar(jp,jq,wAL);if(C.carry||cw>0){cw=clamp(cw+dt*(C.carry?1.8:-2.5));if(act!=='carregar')ac.carregar(jp,jq,smooth(0,1,cw));}
      // ofício e ferramenta entram e saem aos poucos
      if(act&&act!==oa){oa=act;ow=0;}if(oa){ow=clamp(ow+dt*(act===oa?1.7:-3));ac.oficio(oa,actT,jp,jq,smooth(0,1,ow));if(!act&&ow<=0)oa=null;}
      tw=clamp(tw+dt*(C.tool?1.7:-3));if(tw>0)ac.ferramenta(dt,C.grip,jp,jq,smooth(0,1,tw));if(C.gest)ac.gesto(C,jp,jq);if(act==='preso')ac.amarrado(jp,jq);
      ac.zero();ac.reacao(dt,jp,jq,holdL);ac.golpe(dt,golpeia?name:null,u,jp,jq,holdL);ac.aplica(jp,jq);
      ac.amortece(dt,jp,jq);
      return true;}};
  // IK de duas peças: leva o tornozelo a `t`, dobrando para onde o joelho já aponta
  const sp0=C=>Math.hypot(C.vx,C.vz);
  const ac=createAcao(J,style,legIK);
  function legIK(th,jp,jq,t,fq,dura){const sh=th+1,ft=th+2,a=jp[th];v1.subVectors(t,a);let d=v1.length();const mx=(L1+L2)*.9995,da=Math.min(mx-1e-4,Math.max(mx*.975,dura||0));/* dura: extensão que a perna já tinha; não dobra no primeiro quadro da camada */if(d>da){const e=da+(mx-da)*(1-Math.exp(-(d-da)/(mx-da)));v1.multiplyScalar(e/d);d=e;t.copy(a).add(v1);}/* sem tranco no joelho quando a perna estica */if(d<.12)return;v1.divideScalar(d);
    const c=(L1*L1+d*d-L2*L2)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-c*c));v2.subVectors(jp[sh],a);v2.addScaledVector(v1,-v2.dot(v1));if(v2.lengthSq()<1e-6)v2.set(0,0,1).applyQuaternion(jq[0]).addScaledVector(v1,-v2.dot(v1));v2.normalize();
    // o joelho nunca dobra para trás: se a pose apontar para longe da frente do pé, puxa para a frente
    v3.set(0,0,1).applyQuaternion(fq);v3.y=0;v3.addScaledVector(v1,-v3.dot(v1)).normalize();if(mvw<.99){const k=v2.dot(v3);if(k<.6){v2.addScaledVector(v3,(.6-k)*1.6*(1-mvw)*(1-mvw)).normalize();}}/* só parado: na passada o joelho já vem certo da captura */
    v3.copy(a).addScaledVector(v1,c).addScaledVector(v2,h);// joelho novo
    v4.subVectors(jp[sh],a).normalize();v5.subVectors(v3,a).normalize();qa.setFromUnitVectors(v4,v5);jq[th].premultiply(qa);
    v4.subVectors(jp[ft],jp[sh]).normalize().applyQuaternion(qa);v5.subVectors(t,v3).normalize();qb.setFromUnitVectors(v4,v5);jq[sh].premultiply(qa).premultiply(qb);
    jp[sh].copy(v3);jp[ft].copy(t);jq[ft].copy(fq);jp[ft+1].copy(OFF[ft+1]).applyQuaternion(fq).add(t);}
  const tg=[new V(),new V()],fq=[new Q(),new Q()],tq=[new Q(),new Q()],w0=new V();
  function plant(dt,C,jp,jq,wl){
    const{wM,iM,yaw,S}=C;const sy=Math.sin(yaw),cy=Math.cos(yaw);
    for(const f of feet){const th=f.s?17:13,ft=th+2,t=tg[f.s],q=fq[f.s];t.copy(jp[ft]);q.copy(jq[ft]);tq[f.s].copy(jq[ft+1]);
      // passada ajustada à velocidade real
      if(mvw>.01){const k=1+(warp-1)*mvw*wl,m=Math.hypot(dirX,dirZ)||1,dx=dirX/m,dz=dirZ/m,along=(t.x-jp[0].x)*dx+(t.z-jp[0].z)*dz;t.x+=dx*along*(k-1);t.z+=dz*along*(k-1);}
      // chão
      t.y+=(f.s?C.gr:C.gl)-C.ground;
      // ponta: se o calcanhar subiu, o apoio passa para ela
      v1.copy(OFF[ft+1]).applyQuaternion(q);const heel=-v1.y>.088;/* calcanhar no ar: o apoio passa para a ponta */
      const gira=Math.abs(aG)>.12&&(kind==='ren'||mvw<.5);/* morador andando em curva: valem os apoios da marcha, senão um pé nunca trava */if(gira&&pivo<0)pivo=jp[16].y<jp[20].y?0:1;if(!gira)pivo=-1;
      let ct=gira?f.s===pivo&&wl>.6:(f.s?ctR:ctL)&&wl>.6&&(f.on||t.y<.13||(kind!=='ren'&&heel&&t.y+v1.y<.08/* calcanhar já erguido: trava pela ponta */))&&Math.abs(C.turn)<3.5;if(!ct)f.done=false;
      // a perna não alcança mais o ponto travado (pique): o pé sai do chão antes
      if(f.on){const a=jp[th],ex=(f.lx-w0.set(heel?t.x+v1.x:t.x,0,heel?t.z+v1.z:t.z).applyMatrix4(wM).x)/S,ez=(f.lz-w0.z)/S,c=Math.cos(yaw),s=Math.sin(yaw),ax=t.x+ex*c-ez*s,az=t.z+ex*s+ez*c,cap=mvw>.5&&csp>2?.05:.15;if(Math.hypot(a.x-ax,a.y-cap-t.y,a.z-az)>(L1+L2)*.993)f.done=true;}
      if(f.done)ct=false;const px=heel?t.x+v1.x:t.x,pz=heel?t.z+v1.z:t.z;w0.set(px,0,pz).applyMatrix4(wM);
      const fyaw=Math.atan2(v1.x,v1.z)+yaw;if(gira&&f.on)f.yaw=fyaw;
      if(ct&&f.step>=1){
        if(!f.on){f.on=true;f.toe=heel;const c=Math.cos(yaw),s=Math.sin(yaw);v2.set(px+f.ox,0,pz+f.oz).applyMatrix4(wM);f.lx=v2.x;f.lz=v2.z;f.yaw=fyaw+f.oy;f.ox=f.oz=f.oy=0;f.vx=f.vz=f.vy=0;stats.lock++;}
        else if(f.toe!==heel){// troca de pivô sem degrau
          const hx=v1.x,hz=v1.z,a=f.yaw-fyaw,ca=Math.cos(a),sa=Math.sin(a),rx=(hx*ca+hz*sa)*S,rz=(-hx*sa+hz*ca)*S,wx=rx*cy+rz*sy,wz=-rx*sy+rz*cy;if(heel){f.lx+=wx;f.lz+=wz;}else{f.lx-=wx;f.lz-=wz;}f.toe=heel;}
        const ex=f.lx-w0.x,ez=f.lz-w0.z,ey=angleDelta(fyaw,f.yaw);
        const other=feet[1-f.s];if((Math.hypot(ex,ez)>(mvw>.5?.42:.2)*S||Math.abs(ey)>.75)&&(other.step>=1||mvw>.5)){// longe demais: levanta e dá um passo
          f.on=false;f.ox=ex/S*cy-ez/S*sy;f.oz=ex/S*sy+ez/S*cy;f.oy=ey;f.step=0;}
      }else if(f.on){// solta: vira desvio que se dissolve
        f.on=false;const ex=(f.lx-w0.x)/S,ez=(f.lz-w0.z)/S;f.ox=ex*cy-ez*sy;f.oz=ex*sy+ez*cy;f.oy=angleDelta(fyaw,f.yaw);f.vx=f.vz=f.vy=0;}
      let ox=0,oz=0,oy=0;
      if(f.on){const ex=(f.lx-w0.x)/S,ez=(f.lz-w0.z)/S;ox=ex*cy-ez*sy;oz=ex*sy+ez*cy;oy=angleDelta(fyaw,f.yaw);}
      else{const w=f.step<1?12:15,e=Math.exp(-w*dt);let a=(f.vx+w*f.ox)*dt;f.ox=(f.ox+a)*e;f.vx=(f.vx-w*a)*e;a=(f.vz+w*f.oz)*dt;f.oz=(f.oz+a)*e;f.vz=(f.vz-w*a)*e;a=(f.vy+w*f.oy)*dt;f.oy=(f.oy+a)*e;f.vy=(f.vy-w*a)*e;ox=f.ox;oz=f.oz;oy=f.oy;
        if(f.step<1){f.step+=dt/.24;t.y+=Math.sin(PI*clamp(f.step))*.07;}}
      if(oy){qa.set(0,Math.sin(oy/2),0,Math.cos(oy/2));q.premultiply(qa);tq[f.s].premultiply(qa);
        // gira o pé em torno do pivô travado
        if(heel){v2.copy(v1).applyQuaternion(qa);t.x+=v1.x-v2.x;t.z+=v1.z-v2.z;}}
      t.x+=ox;t.z+=oz;
    }
    // quadril desce se alguma perna não alcança
    let drop=0;for(const f of feet){if(!f.on)continue;const th=f.s?17:13,t=tg[f.s],a=jp[th],h=Math.hypot(a.x-t.x,a.z-t.z),mx=(L1+L2)*.995;if(h<mx){const need=t.y+Math.sqrt(mx*mx-h*h);if(a.y>need)drop=Math.max(drop,a.y-need);}}
    lastDrop=damp(lastDrop,Math.min(drop,mvw>.5&&csp>2?.06:.16),drop>lastDrop?30:10,dt);drop=lastDrop;if(drop>.0005)for(let i=0;i<NB;i++)jp[i].y-=drop;
    for(const f of feet){const th=f.s?17:13;legIK(th,jp,jq,tg[f.s],fq[f.s]);jq[th+3].copy(tq[f.s]);}
  }
  return api;
}
