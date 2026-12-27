// Braço livre em cinemática direta (ombro -> cotovelo -> punho), com atraso entre as juntas, inércia e repouso vivo.
// Referencial do peito: +z frente, +x esquerda. Ângulos em radianos; ombro + = para a frente.
import * as THREE from 'three';
import {clamp,smooth} from './util.js';
const TAU=Math.PI*2,D=Math.PI/180,A35=35*D;
const e=new THREE.Euler(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
const rz0=[1,-1].map(s=>new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-s*A35));
// amplitude do balanço e peso (mola mais lenta) por tipo
const STYLE={goro:{amp:.62,heavy:1.7},bruto:{amp:.78,heavy:1.35},monge:{amp:.5,heavy:1.3},aldeao:{amp:.86,heavy:1},capitao:{amp:.88,heavy:1.15},ren:{amp:1,heavy:1}};
const lerp=(a,b,k)=>a+(b-a)*k;
// mola subamortecida (sobra <= 10%)
const spring=(x=0)=>({x,v:0});
function under(s,to,w,z,dt){const n=dt>.022?3:dt>.011?2:1,h=dt/n;for(let i=0;i<n;i++){s.v+=((to-s.x)*w*w-2*z*w*s.v)*h;s.x+=s.v*h;}return s.x;}
export function createArms(kind,M,opt){
  const st=STYLE[kind]||{amp:.95,heavy:1},wide=M.wideArm?6*D:0;
  let seed=(opt.variant|0)*7919+kind.length*131+Math.floor(Math.random()*9973);const rnd=()=>((seed=(seed*16807+1)%2147483647)/2147483647);
  // esquerda e direita nunca são espelhos (5-10%)
  const asym=(rnd()<.5?-1:1)*(.035+rnd()*.012);const side=[0,1].map(si=>({k:1+(si?asym:-asym),lag:.01+(si?.012:-.006)*(asym<0?-1:1),n:rnd()*9}));
  const spd=spring(),iner=[spring(),spring()],ielb=[spring(),spring()],iwr=[spring(),spring()],ab=spring(),front=spring(),wk=[{x:0,v:0},{x:0,v:0}],sft=spring(),rs=spring(),brk=spring();
  let ph=null,fq=1,shiftT=1+rnd()*4,shiftTo=rnd()<.5?-1:1,frontT=3+rnd()*6,frontTo=0,first=true;
  const sh=[0,0],el=[0,0],wr=[0,0],abd=[0,0],inw=[0,0],clY=[0,0],clZ=[0,0];
  const out={w:[0,0],brake:0,qc:new THREE.Quaternion(),qu:new THREE.Quaternion(),qf:new THREE.Quaternion(),qh:new THREE.Quaternion(),
    shift(dt){shiftT-=dt;if(shiftT<=0){shiftT=4+rnd()*3;shiftTo=-shiftTo*(.7+rnd()*.3);}under(sft,shiftTo,2.6,1,dt);return sft.x;},
    update(dt,t,phase,freq,moving,sp,dir,back,az,turn,mv,noClip,guard,aim,holdR,holdL,clip){
      // fase própria dos braços: segue a das pernas, mas não para nem salta junto com elas
      if(ph===null)ph=phase;if(moving&&az>-2)fq+=(freq-fq)*(1-Math.exp(-10*dt));else fq*=Math.exp(-3.5*dt);ph+=dt*fq;if(moving){let d=phase-ph;d-=Math.round(d);if(az>-2)ph+=clamp(d*(1-Math.exp(-7*dt)),-dt*.9,dt*.9);}
      under(spd,sp,(sp<spd.x?8:11)/Math.sqrt(st.heavy),.66,dt);const v=Math.max(0,spd.x),m=smooth(.12,1.5,v);const rt=smooth(2.05,3.9,v),run=clamp(under(rs,rt,rt<rs.x?14:12,1,dt));
      under(brk,smooth(2,9,-az),az<-2?30:5,1,dt);out.brake=clamp(brk.x);
      const fz=(back?-1:1)*(.45+.55*Math.abs(Math.cos(dir)));
      const a=clamp(az,-30,30),tn=clamp(turn,-5,5);
      frontT-=dt;if(frontT<=0){frontTo=kind==='aldeao'&&!frontTo&&rnd()<.6?1:0;frontT=frontTo?4+rnd()*4:5+rnd()*8;}under(front,frontTo*(1-m),3.2,.9,dt);
      under(ab,clamp(sft.v*.05,-.05,.05),6,.6,dt);
      for(let si=0;si<2;si++){const S=side[si],s=si?-1:1,c=si?1:-1,w=11/Math.sqrt(st.heavy);
        // alvo do peso: livre quando não segura nada e não há golpe, guarda ou mira
        const hold=si?holdR:holdL;const to=(noClip?1:0)*(1-smooth(.04,.5,hold))*(1-clamp(guard))*(1-clamp(aim));
        {const W=wk[si],om=to<W.x?28:11,k=Math.exp(-om*dt),d=W.x-to,q=(W.v+om*d)*dt;W.x=to+(d+q)*k;W.v=(W.v-om*q)*k;if(first){W.x=to;W.v=0;}out.w[si]=smooth(0,1,clamp(W.x));}
        // inércia: ao arrancar os braços ficam para trás; ao frear passam e assentam
        under(iner[si],clamp(-a*.0045*S.k,-.09,.09),w*.8,.68,dt);under(ielb[si],Math.abs(iner[si].x),w*.7,.62,dt);under(iwr[si],iner[si].x,w*.55,.6,dt);
        const lg=S.lag-.11*run,swing=c*Math.cos(TAU*(ph-lg)),swE=c*Math.cos(TAU*(ph-lg-.08)),swW=c*Math.cos(TAU*(ph-lg-.12));
        const amp=st.amp*S.k*fz*(1-.3*out.brake),ready=clamp(si?holdL:holdR)*(1-m*.6),fr=clamp(front.x,0,1);
        const n1=Math.sin(t*.53+S.n)+.5*Math.sin(t*1.31+S.n*3),n2=Math.sin(t*.41+S.n*2)+.4*Math.sin(t*1.07+S.n),still=1-m*.8;
        sh[si]=lerp(2*D,lerp(-3*D,-9*D,run),m)+lerp(21*D,39*D,run)*m*amp*swing+iner[si].x+ready*9*D+fr*13*D+n1*1.1*D*still;
        el[si]=clamp(lerp(12.5*D,lerp(22*D,90*D,run),m)+lerp(10*D,15*D,run)*m*st.amp*S.k*swE+ielb[si].x*.55+ready*18*D+fr*(si?46:38)*D+n2*1.4*D*still+(S.k-1)*26*D*still,0,145*D);
        wr[si]=4*D+m*lerp(9*D,7*D,run)*swW*fz+(iwr[si].x-iner[si].x)*.6+n2*1.6*D*still;
        abd[si]=lerp(6*D,lerp(6.4*D,9.5*D,run),m)+wide+ready*4*D+s*(ab.x+tn*.012)+(1-S.k)*8*D-fr*3*D+n1*.35*D*still;
        inw[si]=run*m*(5*D+13*D*Math.max(0,swing))+(1-run)*m*4*D*Math.max(0,swing)+fr*34*D+ready*8*D;
        clY[si]=-s*(m*lerp(3.6*D,4.6*D,run)*swing*st.amp+fr*2*D);
        clZ[si]=s*((.5+.5*Math.sin(t*1.7+si*.25))*3.8*D*(1-m)+run*m*2*D*Math.max(0,swing)-1.2*D);
      }
      first=false;
    },
    // rotações em espaço do modelo, a partir da orientação do peito
    pose(si,chest){const s=si?-1:1;
      out.qc.copy(chest).multiply(qa.setFromEuler(e.set(0,clY[si],clZ[si],'YZX')));
      qa.setFromEuler(e.set(-sh[si],0,s*abd[si],'XYZ'));out.qu.copy(chest).multiply(qa);
      qb.setFromEuler(e.set(-el[si],-s*inw[si],0,'YXZ'));out.qf.copy(out.qu).multiply(qb);
      qb.setFromEuler(e.set(-wr[si],0,-s*7*D,'XYZ'));out.qh.copy(out.qf).multiply(qb);
      out.qu.multiply(rz0[si]);out.qf.multiply(rz0[si]);out.qh.multiply(rz0[si]);}
  };
  return out;
}
