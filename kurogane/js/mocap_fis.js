// Queda física (morte): boneco de partículas (Verlet) a partir da pose em curso; volta para rotações de osso.
// Própria e leve (sem download); no máximo 4 acordadas ao mesmo tempo.
import * as THREE from 'three';
import {PAR} from './mocap.js';
const V=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4;
// partículas: 0 bacia 1 peito 2 pescoço 3 topo da cabeça 4-6 braço E 7-9 braço D 10-12 perna E 13-15 perna D
const JT=[0,2,3,4,6,7,8,10,11,12,13,14,15,17,18,19],N=16;
const RAD=[.13,.14,.07,.11,.09,.06,.05,.09,.06,.05,.11,.08,.06,.11,.08,.06];
const MASS_I=[.6,.6,1,1.4,1,1.6,2,1,1.6,2,.8,1,1.3,.8,1,1.3];
export const live=new Set();export const MAX=4;
const a=new V(),b=new V(),c=new V(),d=new V(),X=new V(),Y=new V(),Z=new V(),m=new M4(),qa=new Q(),qb=new Q();
const basis=(x,y,o)=>{Y.copy(y).normalize();X.copy(x).addScaledVector(Y,-Y.dot(x)).normalize();Z.crossVectors(X,Y);return o.setFromRotationMatrix(m.makeBasis(X,Y,Z));};
export function createRagdoll(J,S){
  const p=[],o=[],last=[];for(let i=0;i<N;i++){p.push(new V());o.push(new V());last.push(new V());}
  const w=[new V(),new V()],wo=[new V(),new V()],wQ=new Q(),wq0=new Q(),wd=new V();let wlen=.7;
  const links=[],mins=[];const loc=[],q0=[];for(let i=0;i<21;i++){loc.push(new Q());q0.push(new Q());}
  const dv=[];for(let i=0;i<21;i++)dv.push(new V());
  const bh=new Q(),bc=new Q(),OFF=[];for(let i=0;i<21;i++)OFF.push(i?new V(J[i][0]-J[PAR[i]][0],J[i][1]-J[PAR[i]][1],J[i][2]-J[PAR[i]][2]):new V());
  let on=false,calm=0,hasLast=false,lastDt=1/60,age=0;
  const link=(i,j,k=1)=>links.push([i,j,p[i].distanceTo(p[j]),k]),min=(i,j,f)=>mins.push([i,j,Math.min(f,p[i].distanceTo(p[j]))]);
  const headPt=(jp,jq,out)=>out.set(0,.14*1,0).applyQuaternion(jq[4]).add(jp[4]);
  const api={get on(){return on;},get asleep(){return calm>.6;},p,
    // guarda a posição do quadro (para a velocidade inicial)
    track(dt,jp,jq,wM){if(on)return;for(let i=0;i<N;i++){if(i===3)headPt(jp,jq,last[i]);else last[i].copy(jp[JT[i]]);last[i].applyMatrix4(wM);}hasLast=true;lastDt=Math.max(dt,1/120);},
    stop(){on=false;live.delete(api);},
    // jp/jq: pose atual (modelo); dir: empurrão no mundo (m/s)
    start(jp,jq,wM,dir,wpP,wpQ,tip){
      let awake=0;for(const r of live)if(!r.asleep)awake++;if(awake>=MAX)return false;
      for(let i=0;i<N;i++){if(i===3)headPt(jp,jq,p[i]);else p[i].copy(jp[JT[i]]);p[i].applyMatrix4(wM);
        const h=1/60;a.set(0,0,0);if(hasLast){a.subVectors(p[i],last[i]).multiplyScalar(1/lastDt);if(a.length()>6)a.setLength(6);}
        const k=[.55,1,1.1,1.25,.7,.45,.25,.7,.45,.25,.45,.2,0,.45,.2,0][i];a.addScaledVector(dir,k*.8);o[i].copy(p[i]).addScaledVector(a,-h);}
      links.length=0;mins.length=0;
      const T=[0,1,2,4,7,10,13];for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const u=T[i],v=T[j],low=x=>x===0||x>=10,soft=low(u)!==low(v);link(u,v,soft?.35:1);}
      link(2,3);link(1,3,.25);link(4,3,.04);link(7,3,.04);
      for(const[i,j]of[[4,5],[5,6],[7,8],[8,9],[10,11],[11,12],[13,14],[14,15]])link(i,j);
      for(const[i,j]of[[4,6],[7,9],[10,12],[13,15]])min(i,j,(i<10?.22:.36)*S);
      min(11,14,.16*S);min(12,15,.16*S);min(6,0,.2*S);min(9,0,.2*S);min(3,0,.45*S);
      for(let i=0;i<21;i++)q0[i].copy(jq[i]);for(let i=1;i<21;i++)loc[i].copy(jq[PAR[i]]).invert().multiply(jq[i]);
      // direção de cada osso mirado, no referencial dele, como está agora (sem degrau no primeiro quadro)
      const inv=new Q(),dirv=(i,from,to)=>dv[i].copy(to).sub(from).normalize().applyQuaternion(inv.copy(jq[i]).invert());
      {const h=headPt(jp,jq,new V());dirv(3,jp[3],h);}for(const k of[6,7,10,11,13,14,17,18])dirv(k,jp[k],jp[k+1]);
      // bases iniciais (modelo)
      basis(a.subVectors(jp[13],jp[17]),b.subVectors(jp[2],jp[0]),bh);basis(a.subVectors(jp[6],jp[10]),b.subVectors(jp[3],jp[2]),bc);
      // arma solta da mão
      wlen=Math.max(.3,tip)*S;wq0.copy(wpQ);w[0].copy(wpP).applyMatrix4(wM);w[1].set(0,Math.max(.3,tip),0).applyQuaternion(wpQ).add(wpP).applyMatrix4(wM);wd.subVectors(w[1],w[0]).normalize();
      for(let k=0;k<2;k++){a.subVectors(p[9],o[9]).multiplyScalar(k?1.4:1);wo[k].copy(w[k]).sub(a);}
      on=true;calm=0;age=0;live.add(api);return true;},
    // avança e escreve jp/jq (modelo). G.world dá o chão e as paredes
    step(dt,G,wM,iM,jp,jq){
      if(calm<=.6&&dt>0){age+=dt;const n=dt>.02?3:2,h=dt/n,W=G.world,ground=(x,z)=>W?.heightAt?W.heightAt(x,z):0;let vmax=0;
        for(let s=0;s<n;s++){
          for(let i=0;i<N;i++){a.subVectors(p[i],o[i]).multiplyScalar(.992);o[i].copy(p[i]);p[i].add(a);p[i].y-=9.8*h*h;}
          for(let k=0;k<2;k++){a.subVectors(w[k],wo[k]).multiplyScalar(.99);wo[k].copy(w[k]);w[k].add(a);w[k].y-=9.8*h*h;}
          for(let it=0;it<5;it++){
            for(const[i,j,L,k]of links){a.subVectors(p[j],p[i]);const l=a.length()||1e-5,f=(l-L)/l*k/(MASS_I[i]+MASS_I[j]);p[i].addScaledVector(a,f*MASS_I[i]);p[j].addScaledVector(a,-f*MASS_I[j]);}
            for(const[i,j,L]of mins){a.subVectors(p[j],p[i]);const l=a.length()||1e-5;if(l<L){const f=(l-L)/l*.5;p[i].addScaledVector(a,f);p[j].addScaledVector(a,-f);}}
            // joelho só dobra para a frente, cotovelo para trás (em relação à bacia e ao peito)
            X.subVectors(p[10],p[13]).normalize();Y.subVectors(p[1],p[0]).normalize();Z.crossVectors(X,Y).normalize();
            for(const[u,v,x]of[[10,11,12],[13,14,15]]){a.addVectors(p[u],p[x]).multiplyScalar(.5);const s=b.subVectors(p[v],a).dot(Z);if(s<.02*S){const f=(.02*S-s)*.3*Math.min(1,age*3);p[v].addScaledVector(Z,f);p[u].addScaledVector(Z,-f*.5);p[x].addScaledVector(Z,-f*.5);}}
            X.subVectors(p[4],p[7]).normalize();Y.subVectors(p[2],p[1]).normalize();Z.crossVectors(X,Y).normalize();
            for(const[u,v,x]of[[4,5,6],[7,8,9]]){a.addVectors(p[u],p[x]).multiplyScalar(.5);const s=b.subVectors(p[v],a).dot(Z);if(s>.04*S)p[v].addScaledVector(Z,(.04*S-s)*.15*Math.min(1,age*3));}
            a.subVectors(w[1],w[0]);{const l=a.length()||1e-5,f=(l-wlen)/l*.5;w[0].addScaledVector(a,f);w[1].addScaledVector(a,-f);}
            for(let i=0;i<N;i++){const y=ground(p[i].x,p[i].z)+RAD[i]*S;if(p[i].y<y){p[i].y=y;if(it===4){o[i].x+=(p[i].x-o[i].x)*.22;o[i].z+=(p[i].z-o[i].z)*.22;o[i].y=p[i].y-(p[i].y-o[i].y)*.1;}}}
            for(let k=0;k<2;k++){const y=ground(w[k].x,w[k].z)+.02;if(w[k].y<y){w[k].y=y;wo[k].x+=(w[k].x-wo[k].x)*.12;wo[k].z+=(w[k].z-wo[k].z)*.12;wo[k].y=y;}}
          }
          if(W?.resolveCircle)for(const i of[0,1,3]){const r=W.resolveCircle(p[i].x,p[i].z,RAD[i]*S);if(r){p[i].x=r.x;p[i].z=r.z;}}
        }
        for(let i=0;i<N;i++)vmax=Math.max(vmax,p[i].distanceTo(o[i])/h);calm=vmax<.12&&age>.8?calm+dt:age>5?calm+dt:0;}
      // partículas -> ossos
      const P=i=>p[i];const M=(i,o)=>o.copy(p[i]).applyMatrix4(iM);
      const hipL=M(10,new V()),hipR=M(13,new V()),pel=M(0,new V()),che=M(1,new V()),nk=M(2,new V()),sl=M(4,new V()),sr=M(7,new V());
      basis(a.subVectors(hipL,hipR),b.subVectors(che,pel),qa);jq[0].copy(qa).multiply(qb.copy(bh).invert()).multiply(q0[0]);
      basis(a.subVectors(sl,sr),b.subVectors(nk,che),qa);jq[2].copy(qa).multiply(qb.copy(bc).invert()).multiply(q0[2]);
      jq[1].copy(jq[0]).multiply(loc[1]);qa.copy(jq[2]).multiply(qb.copy(loc[2]).invert());jq[1].slerp(qa,.5);
      // membro: parte da rotação "herdada" e gira o mínimo até apontar para a partícula
      const aim=(i,child,from,to)=>{const q=jq[i].copy(jq[PAR[i]]).multiply(loc[i]);a.copy(dv[i]).applyQuaternion(q);M(from,c);M(to,d);b.subVectors(d,c).normalize();qa.setFromUnitVectors(a,b);q.premultiply(qa);};
      {const q=jq[3].copy(jq[2]).multiply(loc[3]);a.copy(dv[3]).applyQuaternion(q);M(2,c);M(3,d);b.subVectors(d,c).normalize();q.premultiply(qa.setFromUnitVectors(a,b).slerp(qb.identity(),.35));}
      jq[4].copy(jq[3]).multiply(loc[4]);
      for(const[cl,u]of[[5,4],[9,7]]){jq[cl].copy(jq[2]).multiply(loc[cl]);aim(cl+1,cl+2,u,u+1);aim(cl+2,cl+3,u+1,u+2);jq[cl+3].copy(jq[cl+2]).multiply(loc[cl+3]);}
      for(const[th,u]of[[13,10],[17,13]]){aim(th,th+1,u,u+1);aim(th+1,th+2,u+1,u+2);jq[th+2].copy(jq[th+1]).multiply(loc[th+2]);jq[th+3].copy(jq[th+2]).multiply(loc[th+3]);}
      jp[0].copy(pel);for(let i=1;i<21;i++)jp[i].copy(OFF[i]).applyQuaternion(jq[PAR[i]]).add(jp[PAR[i]]);},
    // arma no chão: posição e orientação no espaço do modelo
    weapon(iM,rootQinv,outP,outQ){outP.copy(w[0]).applyMatrix4(iM);a.subVectors(w[1],w[0]).normalize();qa.setFromUnitVectors(wd,a);outQ.copy(rootQinv).multiply(qa).multiply(qb.copy(rootQinv).invert()).multiply(wq0);
      // alinha o eixo exatamente com a direção atual
      b.set(0,1,0).applyQuaternion(outQ);c.copy(w[1]).applyMatrix4(iM).sub(outP).normalize();outQ.premultiply(qa.setFromUnitVectors(b,c));}
  };
  return api;
}
