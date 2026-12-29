// Capa: grade de ossos (colunas x linhas) presa aos ombros. Pano com peso: gravidade, arrasto do ar proporcional
// à velocidade, ondulação que desce pela capa, ângulo limitado por segmento (nunca sobe acima do ombro) e
// colisão com cabeça, costas, braços, pernas e abas do manto. Sem alocação por quadro.
import * as THREE from 'three';
import {clamp,smooth} from './util.js';
import {B} from './char_parts.js';
const V=THREE.Vector3,Q=THREE.Quaternion;
const X=new V(),Y=new V(),Z=new V(),m1=new THREE.Matrix4();
const basis=(down,lat,out)=>{Y.copy(down).negate().normalize();X.copy(lat).addScaledVector(Y,-Y.dot(lat));if(X.lengthSq()<1e-8)X.set(1,0,0);X.normalize();Z.crossVectors(X,Y);return out.setFromRotationMatrix(m1.makeBasis(X,Y,Z));};
// limite por segmento, em relação à vertical: perto do ombro o pano cai mais; a barra chega a ~58°
const LIM=[0,.66,.84,.98,1.02],COS=LIM.map(Math.cos),SIN=LIM.map(Math.sin);
// cápsulas: osso A, osso B, raio
const CAPS=[[B.hips,B.chest,.150],[B.chest,B.neck,.140],[B.uaL,B.faL,.072],[B.uaR,B.faR,.072],[B.faL,B.haL,.058],[B.faR,B.haR,.058],
  [B.thL,B.shL,.098],[B.thR,B.shR,.098],[B.shL,B.ftL,.075],[B.shR,B.ftR,.075]];

export function createCape(J,c,S){
  const {cols,rows,first}=c,n=cols*rows,id=(i,k)=>i*rows+k;
  const P=[],O=[],M=[],rest=[],len=new Float32Array(n),wid=new Float32Array(n),inv=[];
  for(let i=0;i<n;i++){P.push(new V());O.push(new V());M.push(new V());const j=J[first+i];rest.push(new V(j[0],j[1],j[2]));inv.push(new Q());}
  const lat=new V(),down=new V();
  const tangents=(A,i,k)=>{down.subVectors(A[id(i,Math.min(rows-1,k+1))],A[id(i,Math.max(0,k-1))]);lat.subVectors(A[id(Math.min(cols-1,i+1),k)],A[id(Math.max(0,i-1),k)]);};
  for(let i=0;i<cols;i++)for(let k=0;k<rows;k++){const q=id(i,k);if(k)len[q]=rest[q].distanceTo(rest[q-1]);if(i)wid[q]=rest[q].distanceTo(rest[id(i-1,k)]);tangents(rest,i,k);basis(down,lat,inv[q]).invert();}
  const cb=new V(J[B.chest][0],J[B.chest][1],J[B.chest][2]);
  const anchor=new V(),lastAnchor=new V(),va=new V(),fwd=new V(),right=new V(),v=new V(),w=new V(),wind=new V(),d=new V(),ab=new V(),head=new V(),mid=new V(),qi=new Q(),hi=new Q(),q=new Q(),prevPos=rest.map(()=>new V());
  let init=false,hp=1/60;
  let ctx=null,backY=-.6,backZ=-.24;
  // empurra o ponto p (espaço do modelo) para fora da cápsula ab, de preferência para as costas
  function push(p,a,b,r){
    ab.subVectors(b,a);const l=ab.lengthSq();const t=l>1e-8?clamp(d.subVectors(p,a).dot(ab)/l):0;d.copy(a).addScaledVector(ab,t);d.subVectors(p,d);const q2=d.lengthSq();if(q2>=r*r)return false;
    const back=-d.dot(fwd);
    if(!ctx.lying&&back<Math.sqrt(q2)*.55){const s=-back+Math.sqrt(Math.max(0,back*back+r*r-q2));p.addScaledVector(fwd,-s);}
    else{const L=Math.sqrt(q2)||1e-4;p.addScaledVector(d,(r-L)/L);}
    return true;
  }
  function collide(p){
    const {jp}=ctx;let hit=push(p,head,head,.140);
    for(let c2=0;c2<CAPS.length;c2++){const C=CAPS[c2];if(push(p,jp[C[0]],jp[C[1]],C[2]+.018))hit=true;}
    if(ctx.lying){if(p.y<.04){p.y=.04;hit=true;}return hit;}// deitado: só o corpo e o chão
    // costas do tronco (referencial do peito)
    v.copy(p).sub(jp[B.chest]).applyQuaternion(qi);
    if(v.y>-.30&&v.y<.30&&Math.abs(v.x)<.34){const lim=-(.190-v.x*v.x*.55)-cb.z;if(v.z>lim){v.z=lim;p.copy(v).applyQuaternion(ctx.jq[B.chest]).add(jp[B.chest]);hit=true;}}
    // abaixo da cintura: por fora das abas do manto
    v.copy(p).sub(jp[B.hips]).applyQuaternion(hi);
    if(v.y<.06&&Math.abs(v.x)<.36){const k=clamp((.06-v.y)/(.06-backY)),lim=-.19+(backZ+.19)*k+v.x*v.x*.5;if(v.z>lim){v.z=lim;p.copy(v).applyQuaternion(ctx.jq[B.hips]).add(jp[B.hips]);hit=true;}}
    if(p.y<.03){p.y=.03;hit=true;}
    return hit;
  }
  function solve(dt,c2){
    ctx=c2;const {jp,jq,wM,iM,t,speed,storm,lying,skirt}=c2;const chq=jq[B.chest];
    qi.copy(chq).invert();hi.copy(jq[B.hips]).invert();
    fwd.set(0,0,1).applyQuaternion(chq);fwd.y*=.3;fwd.normalize();
    head.set(0,.135,.004).applyQuaternion(jq[B.head]).add(jp[B.head]);
    // parte de trás das abas do manto (ossos da saia, no referencial do quadril)
    backY=-.55;backZ=-.25;if(skirt){let z=0,y=0;const P2=skirt.p,N=skirt.n;for(let r=0;r<skirt.rows;r++)for(let i=0;i<N;i++){if(Math.cos(i/N*Math.PI*2)>-.6)continue;const s=P2[r*N+i];if(s.z<z){z=s.z;y=s.y;}}if(z<0){backY=Math.min(-.2,y);backZ=Math.max(-.46,z-.035);}}
    anchor.copy(jp[B.chest]).applyMatrix4(wM);
    if(!init||anchor.distanceToSquared(lastAnchor)>4){init=true;lastAnchor.copy(anchor);
      for(let i=0;i<n;i++){P[i].copy(rest[i]).sub(cb).applyQuaternion(chq).add(jp[B.chest]).applyMatrix4(wM);O[i].copy(P[i]);}}
    dt=Math.max(dt,0);
    if(dt>0){
      va.subVectors(anchor,lastAnchor).divideScalar(dt);if(va.lengthSq()>144)va.setLength(12);
      const air=storm?2.6:.22;wind.set((Math.sin(t*.7)*.5+.8)*air,0,Math.sin(t*.47+2)*.6*air);
      const fs=smooth(.3,6,speed),ns=dt>.024?2:1,h=dt/ns;
      for(let s=1;s<=ns;s++){
        // ombros: interpolados dentro do quadro
        for(let i=0;i<cols;i++){const a=id(i,0);w.copy(rest[a]).sub(cb).applyQuaternion(chq).add(jp[B.chest]).applyMatrix4(wM);O[a].copy(P[a]);P[a].copy(w);if(s<ns)P[a].addScaledVector(va,-dt*(1-s/ns));}
        const damp=Math.exp(-(lying?14:3.6)*h),drag=1-Math.exp(-1.35*h);
        for(let i=0;i<cols;i++)for(let k=1;k<rows;k++){const a=id(i,k),p=P[a],o=O[a],f=k/(rows-1);
          v.subVectors(p,o).divideScalar(hp);v.sub(va).multiplyScalar(damp).add(va);
          v.x+=(wind.x-v.x)*drag;v.y+=(wind.y-v.y)*drag*.4;v.z+=(wind.z-v.z)*drag;
          // ondulação que desce pelo pano, proporcional à corrida
          const rip=(Math.sin(t*8.2-k*1.45+i*.85)+.4*Math.sin(t*12.7-k*2.2+i*2.3))*f*((storm?.85:.06)+3.6*fs)*S;
          v.addScaledVector(d.set(0,.35,1).applyQuaternion(chq).applyQuaternion(c2.rootQ),-rip*h);
          v.y-=9.8*S*h;
          o.copy(p);p.addScaledVector(v,h);
          // memória da forma: a largura do pano volta aos poucos ao lugar
          w.copy(p).applyMatrix4(iM).sub(jp[B.chest]).applyQuaternion(qi);const e=(rest[a].x-cb.x-w.x)*(1-Math.exp(-5*h));
          p.addScaledVector(d.set(e*S,0,0).applyQuaternion(chq).applyQuaternion(c2.rootQ),1);
        }
        for(let i=0;i<n;i++)M[i].copy(P[i]).applyMatrix4(iM);
        for(let it=0;it<1;it++){
          for(let k=1;k<rows;k++){
            // largura: colunas vizinhas não se juntam nem abrem em leque
            for(let i=1;i<cols;i++){const a=id(i,k),b=id(i-1,k);d.subVectors(M[a],M[b]);const L=d.length()||1e-4,to=clamp(L,wid[a]*.82,wid[a]*1.12);if(to!==L){d.multiplyScalar((to-L)/L*.5);M[a].add(d);M[b].sub(d);}}
            for(let i=0;i<cols;i++){const a=id(i,k),p=M[a],par=M[a-1];
              collide(p);
              // meio do segmento também não atravessa braço nem perna
              if(!it){w.addVectors(p,par).multiplyScalar(.5);mid.copy(w);if(collide(w))p.addScaledVector(mid.subVectors(w,mid),1.3);}
              // comprimento fixo e no máximo ~60° da vertical (nunca acima do ombro)
              d.subVectors(p,par);const L=len[a];d.setLength(L);
              const C=COS[k],N=SIN[k];if(!lying&&d.y>-C*L){const hx=Math.hypot(d.x,d.z);if(hx>1e-5){d.x*=N*L/hx;d.z*=N*L/hx;}else{d.x=-fwd.x*N*L;d.z=-fwd.z*N*L;}d.y=-C*L;}
              p.copy(par).add(d);
              if(p.y<.03)p.y=.03;
            }
          }
        }
        for(let i=0;i<cols;i++)for(let k=1;k<rows;k++){const a=id(i,k);P[a].copy(M[a]).applyMatrix4(wM);}
        hp=h;
      }
    }else for(let i=0;i<n;i++)M[i].copy(P[i]).applyMatrix4(iM);
    lastAnchor.copy(anchor);
    for(let i=0;i<cols;i++)for(let k=0;k<rows;k++){const a=id(i,k),bi=first+a;jp[bi].copy(M[a]);
      if(!k)jq[bi].copy(chq);else{tangents(M,i,k);basis(down,lat,q);jq[bi].copy(q).multiply(inv[a]);}
      c2.setBone(bi);}
  }
  return{solve,reset(){init=false;},points:M,cols,rows};
}
