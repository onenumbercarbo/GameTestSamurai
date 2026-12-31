// Camada de ações sobre a pose já resolvida (espaço do modelo): postura, passada própria (guarda e idoso),
// quadril/passada dos golpes (perfis CMU), reação a golpe, braço livre, atraso do giro e amortecimento de cortes.
// Sem alocação por quadro.
import * as THREE from 'three';
import {GOLPES} from './assets/anim_acao.js';
import {clamp,smooth,angleDelta} from './util.js';
const Q=THREE.Quaternion,V=THREE.Vector3,NB=21,PI=Math.PI;
const PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19];
// descendentes de cada osso (inclui o próprio)
const SUB=[];for(let i=0;i<NB;i++){SUB[i]=[];for(let j=i;j<NB;j++){let k=j;while(k>i)k=PAR[k];if(k===i)SUB[i].push(j);}}
const qa=new Q(),qb=new Q(),qc=new Q(),v1=new V(),v2=new V(),v3=new V(),v4=new V(),v5=new V(),E=new THREE.Euler(),UP=new V(0,1,0);
const eu=(x,y,z,o)=>o.setFromEuler(E.set(x,y,z,'YXZ'));
// gira o osso i e tudo abaixo dele em torno da sua junta (rotação no espaço do modelo)
export function rotSub(i,q,jp,jq){const c=jp[i];for(const j of SUB[i]){jq[j].premultiply(q);if(j!==i)jp[j].sub(c).applyQuaternion(q).add(c);}}
function moveAll(d,jp){for(let i=0;i<NB;i++)jp[i].add(d);}
// braço por duas peças: leva o punho a t, com o cotovelo apontando para `pole`
function armIK(ua,jp,jq,t,pole,w){if(w<.01)return;const fa=ua+1,ha=ua+2,a=jp[ua],L1=v4.subVectors(jp[fa],a).length(),L2=v4.subVectors(jp[ha],jp[fa]).length();
  v1.subVectors(t,a);const d=clamp(v1.length(),Math.abs(L1-L2)+.01,(L1+L2)*.995);v1.normalize();const c=(L1*L1+d*d-L2*L2)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-c*c));
  v2.copy(pole).addScaledVector(v1,-pole.dot(v1)).normalize();v3.copy(a).addScaledVector(v1,c).addScaledVector(v2,h);
  v4.subVectors(jp[fa],a).normalize();v5.subVectors(v3,a).normalize();qa.setFromUnitVectors(v4,v5);qb.identity().slerp(qa,w);rotSub(ua,qb,jp,jq);
  v5.copy(a).addScaledVector(v1,d);v4.subVectors(jp[ha],jp[fa]).normalize();v5.sub(jp[fa]).normalize();qa.setFromUnitVectors(v4,v5);qb.identity().slerp(qa,w);rotSub(fa,qb,jp,jq);}
const at=(a,u)=>{const f=clamp(u,0,2)/2*(a.length-1),i=Math.min(a.length-2,Math.floor(f)),t=f-i;return a[i]*(1-t)+a[i+1]*t;};
// quais golpes têm perfil, e a amplitude em jogo: [quadril (m), passada (m), giro (fração), antecipação (m), mão do golpe]
const PERFIL={light1:['light1',.13,.30,.55,.07],light1b:['light1',.13,.30,.5,.07],light2:['light2',.12,.26,.4,.06],light2b:['light2',.12,.26,.4,.06],light3:['light3',.17,.38,.55,.08],light3b:['light3',.17,.38,.55,.08],
  light4:['light1',.14,.3,.5,.07],heavy:['heavy',.22,.46,.55,.13],heavy2:['heavy',.22,.46,.55,.13],atk_a:['light1',.16,.34,.55,.1],atk_b:['light2',.14,.3,.45,.09],atk_c:['light3',.2,.42,.55,.11],
  train1:['light3',.14,.3,.5,.08],train2:['light1',.12,.26,.5,.07],riposte:['light3',.14,.3,.5,.05],thrust:['light3',.14,.3,.3,.06],yari3:['light3',.14,.3,.4,.06],yari4:['light3',.18,.38,.3,.09],yari1b:['light1',.13,.28,.35,.06],yari2b:['light2',.13,.28,.35,.06],
  yari_heavy:['heavy',.2,.4,.35,.12],slam:['heavy',.14,.3,.3,.1],sweep:['heavy',.14,.3,.25,.1],yari1:['light3',.18,.36,.45,.08],yari2:['light1',.16,.32,.45,.08]};
export function createAcao(J,style,legIK){
  const L=Math.hypot(J[14][0]-J[13][0],J[14][1]-J[13][1],J[14][2]-J[13][2])+Math.hypot(J[15][0]-J[14][0],J[15][1]-J[14][1],J[15][2]-J[14][2]);
  const seg=[new V(J[14][0]-J[13][0],J[14][1]-J[13][1],J[14][2]-J[13][2]),new V(J[15][0]-J[14][0],J[15][1]-J[14][1],J[15][2]-J[14][2])];
  const len=[0,0],ank=[new V(),new V()],fq=[new Q(),new Q()],d=new V(),tmp=new V(),pole=new V(),tg=new V();
  // corpo: desloca o quadril, gira-o, mexe nos pés e devolve os tornozelos por IK
  const corpo={x:0,y:0,z:0,yaw:0,fl:new V(),fr:new V(),on:false};
  const zero=()=>{corpo.x=corpo.y=corpo.z=corpo.yaw=0;corpo.fl.set(0,0,0);corpo.fr.set(0,0,0);corpo.on=false;};
  function aplica(jp,jq){if(!corpo.on)return;for(let s=0;s<2;s++){const ft=s?19:15;len[s]=jp[ft].distanceTo(jp[ft-2]);ank[s].copy(jp[ft]).add(s?corpo.fr:corpo.fl);if(ank[s].y<.088)ank[s].y=.088;fq[s].copy(jq[ft]);}
    d.set(corpo.x,corpo.y,corpo.z);moveAll(d,jp);if(corpo.yaw){eu(0,corpo.yaw,0,qc);rotSub(0,qc,jp,jq);qc.invert();qb.identity().slerp(qc,.6);rotSub(1,qb,jp,jq);}
    for(let s=0;s<2;s++)legIK(s?17:13,jp,jq,tg.copy(ank[s]),fq[s],len[s]);}
  // ---- golpes
  let gn=null,gu=0,gw=0;
  function golpe(dt,name,u,jp,jq,holdL){
    // esquiva: afunda e mergulha o tronco, pernas abrem
    if(name==='dodge'&&u>=0){const e=Math.sin(PI*clamp(u/1.8))**2;if(e>.001){corpo.on=true;corpo.y-=.15*e;corpo.fl.z+=.16*e;corpo.fr.z-=.14*e;eu(.30*e,0,0,qa);rotSub(1,qa,jp,jq);eu(.16*e,0,0,qa);rotSub(2,qa,jp,jq);eu(-.3*e,0,0,qa);rotSub(3,qa,jp,jq);}}
    const p=name&&PERFIL[name];if(p&&u>=0){gn=p;gu=Math.min(u,2);gw=Math.min(1,gw+dt*14);}else gw=Math.max(0,gw-dt*7);
    if(!gn||gw<=.001){gn=null;return;}
    const[k,A,F,Y,B]=gn,c=GOLPES[k],ret=smooth(1.1,2,gu),env=gw*(1-ret),ant=Math.sin(PI*clamp(gu/.85))**2,hit=smooth(.3,1.45,gu);
    const prog=clamp(at(c.p,gu),0,1),foot=clamp(at(c.f,gu),0,1),adv=Math.max(prog,hit*.9);
    corpo.on=true;corpo.z+=(A*adv-B*ant*.9)*env;corpo.y+=(Math.min(0,at(c.h,gu))*.6-.07*hit-.035*ant)*env;corpo.x+=.02*(hit-ant)*env;
    corpo.yaw+=clamp((at(c.y,gu)-at(c.y,1))*Y*.6,-.35,.35)*gw*(1-ret);
    // o pé da frente (esquerdo) sai do chão na antecipação e chega no golpe
    const ft=Math.max(foot,hit);corpo.fl.z+=F*ft*env;corpo.fl.x+=.05*ft*env;corpo.fl.y+=(.09*Math.sin(PI*clamp((gu-.45)/.6))+.03*Math.sin(PI*clamp((gu-1.2)/.8)))*gw;
    corpo.fr.z+=-.05*hit*env;
    // mão livre: abre e acompanha o quadril em contrapeso (nunca presa à cintura)
    const fw=gw*(1-clamp(holdL*2.5))*(1-smooth(1.6,2,gu))*smooth(0,.45,gu);if(fw>.01){const sh=jp[6];tg.set(sh.x+.22+.18*hit,sh.y-.24-.04*hit,sh.z+.30-.48*hit);pole.set(.6,-.6,-.5);armIK(6,jp,jq,tg,pole,fw);}
  }
  // ---- reação: três intensidades, do lado do golpe
  const r={t:9,px:0,py:0,pz:0,k:1,dur:.6,side:1};
  function react(h,k){r.t=0;r.k=k;r.px=Math.sign(h[0])*(Math.abs(h[0])>.2?1:.4);r.py=Math.abs(h[1])>.3?Math.sign(h[1]):0;r.pz=h[2];r.side=r.py>0?0:r.py<0?1:(Math.random()<.5?0:1);r.dur=[.42,.55,.75][k-1];}
  function reacao(dt,jp,jq,holdL){if(r.t>=r.dur)return;r.t+=dt;const s=r.t/r.dur,e=smooth(0,.16,s)*(1-smooth(.3,1,s)),lag=smooth(.05,.28,s)*(1-smooth(.42,1,s)),a=[.55,.8,1.1][r.k-1];
    // golpe pela frente/lado: tronco recua (pitch negativo) e torce para longe do lado atingido
    const pit=r.px<0?-1:1,yaw=r.py||(r.side?-.5:.5);
    eu(pit*.20*a*e,yaw*.28*a*e,r.pz*.2*a*e,qa);rotSub(1,qa,jp,jq);eu(pit*.26*a*e,yaw*.34*a*e,0,qa);rotSub(2,qa,jp,jq);
    eu(pit*.16*a*lag,yaw*.34*a*lag,yaw*.12*a*lag,qa);rotSub(3,qa,jp,jq);
    const fl=e*a*(1-.7*clamp(holdL*2));if(fl>.01){eu(-.5*fl,0,.85*fl,qa);rotSub(6,qa,jp,jq);eu(-.35*fl,0,.3*fl,qa);rotSub(7,qa,jp,jq);}
    eu(-.25*e*a,0,-.3*e*a,qa);rotSub(10,qa,jp,jq);
    const st=smooth(0,.3,s)*(1-smooth(.62,1,s)),len=[.14,.28,.44][r.k-1],f=r.side?corpo.fr:corpo.fl;corpo.on=true;
    f.z+=-len*st*(pit<0?1:-.6);f.x+=(r.side?-1:1)*.05*st*r.k;f.y+=(.04+.02*r.k)*(Math.sin(PI*clamp(s/.3))+Math.sin(PI*clamp((s-.62)/.38)));
    corpo.z+=-len*.45*st*(pit<0?1:-.6);corpo.y+=-.025*r.k*st;corpo.x+=yaw*-.025*r.k*st;}
  // ---- passada própria (guarda e idoso): pés no mundo, um de cada vez
  const F=[0,1].map(s=>({s,x:0,z:0,y:0,fx:0,fz:0,fy:0,tx:0,tz:0,ty:0,t:1}));let sOn=false,sw=0,last=1;
  function passada(dt,C,jp,jq,cfg,w){
    const{wM,iM,yaw,S}=C,sy=Math.sin(yaw),cy=Math.cos(yaw),vx=C.vx*cy+C.vz*sy,vz=-C.vx*sy+C.vz*cy,sp=Math.hypot(C.vx,C.vz);
    const home=(s,o)=>{const h=cfg.home[s];o.set(h[0],0,h[1]).applyMatrix4(wM);o.ry=yaw+h[2];return o;};
    if(!sOn){sOn=true;for(const f of F){const ft=f.s?19:15;v5.copy(jp[ft]).applyMatrix4(wM);f.x=v5.x;f.z=v5.z;f.y=yaw+cfg.home[f.s][2];f.t=1;}}
    const T=sp>.1?clamp(cfg.step*Math.pow(cfg.ref/Math.max(cfg.ref,sp),.5),.13,.5):cfg.step*.8;
    // escolhe o pé mais atrasado; na guarda, quem está do lado do movimento sai primeiro
    if(F[0].t>=1&&F[1].t>=1){let best=-1,bd=cfg.thr*S;for(const f of F){home(f.s,v5);const lead=(C.vx*(f.s?-1:1)+C.vz*(f.s?-1:1)*.7)>0?1:.6;
        const err=Math.hypot(v5.x-f.x,v5.z-f.z)*(sp>.1?(f.s===last?.45:1):1)+Math.abs(angleDelta(f.y,yaw+cfg.home[f.s][2]))*.12*S+(sp>.1?lead*.001:0);if(err>bd){bd=err;best=f.s;}}
      if(best>=0){const f=F[best];f.t=0;f.fx=f.x;f.fz=f.z;f.fy=f.y;last=best;}}
    for(const f of F){if(f.t<1){f.t=Math.min(1,f.t+dt/T);home(f.s,v5);const rest=(1-f.t)*T,k=sp>.1?rest+T*cfg.alc:0;f.tx=v5.x+vx*S*k;f.tz=v5.z+vz*S*k;
          const e=f.t*f.t*(3-2*f.t);f.x=f.fx+(f.tx-f.fx)*e;f.z=f.fz+(f.tz-f.fz)*e;f.y=f.fy+angleDelta(f.fy,v5.ry)*e;}}
    for(const f of F){const th=f.s?17:13,ft=th+2,lift=f.t<1?Math.sin(PI*f.t)*cfg.lift*(sp>.1?1:.7):0;
      v5.set(f.x,wM.elements[13],f.z).applyMatrix4(iM);v5.y=.088+lift+(f.s?C.gr:C.gl)-C.ground;
      // alvo longe demais (empurrão, teleporte curto): o pé acompanha
      const h=Math.hypot(v5.x-jp[th].x,v5.z-jp[th].z);if(h>L*.72){const k=L*.72/h;v5.x=jp[th].x+(v5.x-jp[th].x)*k;v5.z=jp[th].z+(v5.z-jp[th].z)*k;tmp.set(v5.x,0,v5.z).applyMatrix4(wM);f.x=tmp.x;f.z=tmp.z;}
      // joelho sempre para a frente: parte de uma perna dobrada canônica antes do IK
      if(w>.5){const fy=angleDelta(yaw,f.y)*.7,sh=th+1;eu(-.55,fy,0,qc);jq[th].copy(qc);jp[sh].copy(seg[0]).applyQuaternion(qc).add(jp[th]);eu(.25,fy,0,qc);jq[sh].copy(qc);jp[ft].copy(seg[1]).applyQuaternion(qc).add(jp[sh]);}
      eu(f.t<1?Math.sin(PI*2*f.t)*.18:0,angleDelta(yaw,f.y),0,qa);tg.copy(jp[ft]).lerp(v5,w);qb.copy(jq[ft]).slerp(qa,w);legIK(th,jp,jq,tg,qb);}
    return F;
  }
  const GUARDA={home:[[.15,.19,.12],[-.15,-.21,-.62]],thr:.085,step:.2,ref:1.6,lift:.075,alc:.62};
  const IDOSO={home:[[.12,.05,.16],[-.12,-.05,-.16]],thr:.05,step:.34,ref:.55,lift:.07,alc:.55};
  // ---- postura (antes da cinemática direta: rotações locais e quadril)
  let tm=Math.random()*20;
  function postura(dt,C,loc,hp,wOld,wGu,wIdle){tm+=dt;
    if(wOld>.01){const br=Math.sin(tm*1.5)*.015,sp=clamp(Math.hypot(C.vx,C.vz)*2),sw=Math.sin(tm*PI/.34)*sp;
      const set=(i,x,y,z)=>{eu(x,y,z,qa);loc[i].slerp(qa,wOld);};set(0,.07,sw*.04,sw*.035);set(1,.10,-sw*.02,-sw*.02);set(2,.34+br,-sw*.03,0);set(3,.10,0,0);set(4,-.50-br,Math.sin(tm*.31)*.14,0);
      hp.x+=(J[0][0]+sw*.022-hp.x)*wOld;hp.y+=(J[0][1]-.06-Math.abs(sw)*.008+C.ground-hp.y)*wOld;hp.z+=(J[0][2]-.035-hp.z)*wOld;}
    if(wGu>.01){const br=Math.sin(tm*1.9)*.004,set=(i,x,y,z)=>{eu(x,y,z,qa);loc[i].slerp(qa,wGu);};set(0,.04,-.32,0);
      hp.x+=(J[0][0]-hp.x)*wGu;hp.y+=(J[0][1]-.115+br+C.ground-hp.y)*wGu;hp.z+=(J[0][2]-.01-hp.z)*wGu;}
    if(wIdle>.01){const ren=style==='ren',a=Math.sin(tm*(ren?.65:.9)),b=Math.sin(tm*(ren?1.25:1.75));hp.x+=a*(ren?.003:.034)*wIdle;hp.y-=(ren?.0025:.012+.008*a*a)*wIdle;
      eu(0,0,-a*(ren?.003:.035)*wIdle,qa);loc[0].multiply(qa);qb.copy(qa).invert();loc[1].multiply(qb);
      eu(-b*(ren?.006:.030)*wIdle,0,0,qa);loc[2].multiply(qa);if(!ren){eu(0,0,b*.035*wIdle,qa);loc[5].multiply(qa);qa.invert();loc[9].multiply(qa);}}
  }
  // cabeça erguida olhando o horizonte (depois da cinemática direta)
  function cabeca(C,jp,jq,w){if(w<.01)return;eu(0,0,1,qc);v1.set(0,0,1).applyQuaternion(jq[2]);const ren=style==='ren',yaw=Math.atan2(v1.x,v1.z)*(ren?.2:.4)+Math.sin(tm*.23)*(ren?.035:.28)+Math.sin(tm*.57)*(ren?.012:.07)+(C.look||0)*.6;
    for(const[i,k]of[[3,.5],[4,1]]){eu(i===3?.025:-.015,yaw*k,0,qa);qb.copy(jq[i]).slerp(qa,w*(i===4?1:.6));qc.copy(jq[i]).invert().premultiply(qb);rotSub(i,qc,jp,jq);}}
  function bracosIdoso(C,jp,jq,w){if(w<.01)return;const h=jp[0],sp=clamp(Math.hypot(C.vx,C.vz)*2),sw=Math.sin(tm*PI/.34)*sp;
    tg.set(.02,.10,-.108).applyQuaternion(jq[0]).add(h);/* punho a ~3 cm da lombar da malha */pole.set(-1,-.1,-.45);armIK(10,jp,jq,tg,pole,w);
    tg.set(jp[6].x+.05,jp[6].y-.50,jp[6].z+.02+sw*.09);pole.set(.4,0,-1);armIK(6,jp,jq,tg,pole,w);}
  // prisioneiro: punhos juntos atrás das costas, cabeça baixa
  function amarrado(jp,jq){for(let s=0;s<2;s++){const k=s?-1:1;tg.set(k*.035,.10,-.15).applyQuaternion(jq[0]).add(jp[0]);pole.set(k,.1,-.6);armIK(s?10:6,jp,jq,tg,pole,1);}
    eu(.22,0,0,qa);rotSub(3,qa,jp,jq);eu(.16,0,0,qa);rotSub(4,qa,jp,jq);}
  function carregar(jp,jq,w){if(w<.004)return;for(let s=0;s<2;s++){const k=s?-1:1,h=s?12:8;tg.set(k*.15,-.12,.30).applyQuaternion(jq[2]).add(jp[2]);tg.lerpVectors(jp[h],tg,w);pole.set(k,-.7,-.5);armIK(s?10:6,jp,jq,tg,pole,smooth(0,.35,w));}}
  // ---- gestos curtos dos moradores (aceno, enxugar a testa, levar a cuia à boca)
  // o alvo sai da mão que já está na pose e volta a ela: sem cotovelo virando de repente
  const mao=(w,pole)=>{tg.lerpVectors(jp12,tg,w);armIK(10,JP,JQ,tg,pole,smooth(0,.35,w));};let jp12=null,JP=null,JQ=null;
  function gesto(C,jp,jq){const t=C.gT,w=smooth(0,.6,t)*(1-smooth(C.gD-.65,C.gD,t));if(w<.004)return;JP=jp;JQ=jq;jp12=g0.copy(jp[12]);
    if(C.gest==='ouve'){tg.set(-.125,.03,-.005).applyQuaternion(jq[4]).add(jp[4]);pole.set(-1,-.5,.3);mao(w,pole);eu(.03*w,.28*w,-.09*w,qa);rotSub(4,qa,jp,jq);}
    else if(C.gest==='vira'){eu(0,.3*w*C.gS,0,qa);rotSub(1,qa,jp,jq);eu(0,.22*w*C.gS,.05*w*C.gS,qa);rotSub(3,qa,jp,jq);}
    else if(C.gest==='inclina'){eu(.17*w,0,0,qa);rotSub(1,qa,jp,jq);eu(.1*w,.1*w*C.gS,0,qa);rotSub(4,qa,jp,jq);}
    else if(C.gest==='aceno'){tg.set(-.30+Math.sin(t*8.5)*.07,.30,.16).applyQuaternion(jq[2]).add(jp[2]);pole.set(-.8,-.8,0);mao(w,pole);}
    else if(C.gest==='testa'){tg.set(-.09+.13*smooth(.5,C.gD-.6,t),.11,.13).applyQuaternion(jq[4]).add(jp[4]);pole.set(-.7,-1,0);mao(w,pole);eu(-.14*w,0,0,qa);rotSub(4,qa,jp,jq);}
    else if(C.gest==='maos'){for(let s=0;s<2;s++){const k=s?-1:1,h=s?12:8,b=smooth(.7,1.5,t);tg.set(k*(.13-.03*b),.08+.07*b+Math.sin(t*2.1+s)*.012,.31).applyQuaternion(jq[2]).add(jp[2]);tg.lerpVectors(jp[h],tg,w);pole.set(k,-1,-.35);armIK(s?10:6,jp,jq,tg,pole,smooth(0,.35,w));}eu(.34*w,.16*Math.sin(t*1.7)*w,0,qa);rotSub(4,qa,jp,jq);eu(.12*w,0,0,qa);rotSub(3,qa,jp,jq);}
    else if(C.gest==='cha'){const g=smooth(.3,.9,t)*(1-smooth(C.gD-.9,C.gD-.3,t));tg.set(-.02,.03,.15).applyQuaternion(jq[4]).add(jp[4]);v5.set(-.10,.02,.24).applyQuaternion(jq[2]).add(jp[1]);tg.lerp(v5,1-g);pole.set(-.8,-1,0);mao(w,pole);eu(-.16*g*w,0,0,qa);rotSub(4,qa,jp,jq);}}
  // ---- ferramenta de cabo longo: a mão de baixo vai para o cabo (nunca flutua ao lado dele)
  const g0=new V(),g1=new V(),co=[new V(),new V()];let th=12;
  function ferramenta(dt,grip,jp,jq,w){const dh=jp[12].y-jp[8].y;if(Math.abs(dh)>.1)th=dh>0?12:8;const hi=th,lo=hi===12?8:12,e=1-Math.exp(-11*dt);
    g0.copy(grip[hi===12?1:0]).applyQuaternion(jq[hi]).add(jp[hi]);g1.copy(grip[lo===12?1:0]).applyQuaternion(jq[lo]).add(jp[lo]);
    v5.subVectors(g1,g0);const l=clamp(v5.length(),.2,.46),h=Math.hypot(v5.x,v5.z),min=-v5.length()*.8;
    if(v5.y>min){v5.y=min;}if(h<.05)v5.z+=.08;v5.normalize();
    tg.copy(g0).addScaledVector(v5,l).sub(g1);co[lo===12?1:0].lerp(tg,e);co[hi===12?1:0].multiplyScalar(1-e);
    for(const h of[8,12]){const c=co[h===12?1:0];if(c.lengthSq()<4e-5)continue;tg.copy(jp[h]).addScaledVector(c,w);pole.set(h===12?-.8:.8,-.5,-.4);armIK(h-2,jp,jq,tg,pole,1);}}
  // ---- ofícios de movimento curto (a captura quase não mexe as mãos): martelo, faca, colher; e o aceno de cabeça de quem escuta
  function oficio(a,t,jp,jq,w){const c=jp[2],q=jq[2];JP=jp;JQ=jq;jp12=g0.copy(jp[12]);
    if(a==='martelar'){const f=(t/1.35)%1,up=smooth(0,.5,f)*(1-smooth(.55,.9,f));/* descida sem tranco */tg.set(-.10-.14*up,0,.36-.16*up).applyQuaternion(q);tg.x+=c.x;tg.z+=c.z;tg.y=.84+.36*up;pole.set(-1,-.4,-.3);mao(w,pole);eu(.07*(1-up),.05*up,0,qa);rotSub(2,qa,jp,jq);}
    else if(a==='picar'){const s=Math.abs(Math.sin(t*8.4)),g=.5+.5*Math.sin(t*.9);tg.set(-.10+.07*g,0,.38).applyQuaternion(q);tg.x+=c.x;tg.z+=c.z;tg.y=1.01+.075*s;pole.set(-1,-.5,-.3);mao(w,pole);}
    else if(a==='mexer'){tg.set(-.08+.085*Math.sin(t*4.6),0,.37+.075*Math.cos(t*4.6)).applyQuaternion(q);tg.x+=c.x;tg.z+=c.z;tg.y=1.04+.012*Math.sin(t*9.2);pole.set(-1,-.5,-.3);mao(w,pole);}
    else if(a==='apoiar'){const s=Math.sin(t*.55),r=Math.sin(t*.23+1);// as duas mãos sobre o cajado, o peso passando de uma perna à outra
      eu(.10+.04*r,.07*s,.035*s,qa);rotSub(2,qa,jp,jq);eu(.02,.12*r,0,qa);rotSub(4,qa,jp,jq);for(const[h,y,x]of[[12,1.20,-.025],[8,1.09,.025]]){tg.set(x,y,.31);tg.lerp(jp[h],1-w);pole.set(h===12?-1:1,-1,-.2);armIK(h-2,jp,jq,tg,pole,1);}}
    else if(a==='ouvir'){const f=(t%3.7)/3.7,n=f<.3?Math.sin(f/.3*PI*2)*Math.sin(f/.3*PI):0;if(n){eu(.13*n,0,0,qa);rotSub(4,qa,jp,jq);}}}
  // ---- giro: o corpo segue a guinada da raiz com atraso; a cabeça sai na frente, o quadril chega por último
  const G=[{a:0,v:0,w:12},{a:0,v:0,w:16},{a:0,v:0,w:23}];let gy=null;
  function giro(dt,yaw,livre,jp,jq,peso=1){const dy=gy===null?0:angleDelta(gy,yaw);gy=yaw;
    if(dy&&have){eu(0,-dy,0,qa);cur[0].premultiply(qa);hc.applyQuaternion(qa);hv.applyQuaternion(qa);vel[0].applyQuaternion(qa);}
    for(const g of G){g.a=clamp(g.a-dy,-PI,PI);if(!livre)g.w=34;const w=g.w*(livre?peso:1),e=Math.exp(-w*dt),t=(g.v+w*g.a)*dt;g.a=(g.a+t)*e;g.v=(g.v-w*t)*e;}
    G[0].w=12;G[1].w=16;G[2].w=23;
    if(Math.abs(G[0].a)<.002&&Math.abs(G[2].a)<.002)return 0;
    return G[0].a;}
  function giroCima(jp,jq){const a=G[1].a-G[0].a,b=G[2].a-G[1].a;if(Math.abs(a)>.003){eu(0,clamp(a,-1.1,1.1),0,qa);rotSub(2,qa,jp,jq);}if(Math.abs(b)>.003){eu(0,clamp(b,-.8,.8),0,qa);rotSub(3,qa,jp,jq);}}
  // ---- amortecimento de cortes: mola nas rotações locais mostradas (velocidade contínua)
  const cur=[],vel=[],loc=new Q();for(let i=0;i<NB;i++){cur.push(new Q());vel.push(new V());}const hc=new V(),hv=new V();let have=false,win=0,pernas=false;
  function amortece(dt,jp,jq){
    const act=win>0&&have;if(act)win-=dt;const k=act?(win>.12?24:24+(1-win/.12)*46):0,e=Math.exp(-k*dt),id=dt>1e-4?1/dt:0;
    for(let i=0;i<NB;i++){const on=act&&(!pernas||i===0||i>=13);loc.copy(jq[i]);if(i)loc.premultiply(qc.copy(jq[PAR[i]]).invert());if(!have){cur[i].copy(loc);vel[i].set(0,0,0);continue;}
      if(!on){qa.copy(cur[i]).invert().premultiply(loc);const s=qa.w<0?-2:2;vel[i].set(qa.x*s,qa.y*s,qa.z*s).multiplyScalar(id);cur[i].copy(loc);continue;}
      qa.copy(cur[i]).invert().premultiply(loc);const s=qa.w<0?-2:2;v1.set(qa.x*s,qa.y*s,qa.z*s);// erro
      v2.copy(vel[i]).addScaledVector(v1,-k).multiplyScalar(dt);v3.copy(v1).multiplyScalar(-1);// x = -erro
      v3.add(v2).multiplyScalar(e);vel[i].addScaledVector(v2,-k).multiplyScalar(e);
      qa.set((v1.x+v3.x)/2,(v1.y+v3.y)/2,(v1.z+v3.z)/2,1).normalize();cur[i].premultiply(qa).normalize();}
    if(!have){hc.copy(jp[0]);hv.set(0,0,0);have=true;return;}
    if(!act){hv.subVectors(jp[0],hc).multiplyScalar(id);hc.copy(jp[0]);return;}
    v1.subVectors(hc,jp[0]);v2.copy(hv).addScaledVector(v1,k).multiplyScalar(dt);v1.add(v2).multiplyScalar(e);hv.addScaledVector(v2,-k).multiplyScalar(e);hc.copy(jp[0]).add(v1);
    for(let i=1;i<NB;i++){const p=PAR[i];off[i].subVectors(jp[i],jp[p]).applyQuaternion(qc.copy(jq[p]).invert());}
    jp[0].copy(hc);jq[0].copy(cur[0]);for(let i=1;i<NB;i++){const p=PAR[i];jq[i].multiplyQuaternions(jq[p],cur[i]);jp[i].copy(off[i]).applyQuaternion(jq[p]).add(jp[p]);}
  }
  const off=[];for(let i=0;i<NB;i++)off.push(new V());
  return {oficio,ferramenta,gesto,corpo,zero,aplica,golpe,react,reacao,passada,GUARDA,IDOSO,postura,cabeca,bracosIdoso,carregar,amarrado,giro,giroCima,amortece,
    get reagindo(){return r.t<r.dur;},corta(t,p){pernas=!!p&&(pernas||win<=0);win=Math.max(win,t);},solta(){sOn=false;},reset(){sOn=false;r.t=9;gw=0;gn=null;have=false;win=0;gy=null;for(const g of G)g.a=g.v=0;}};
}
