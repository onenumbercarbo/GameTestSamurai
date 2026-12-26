// Objetos que quebram durante a luta: caixotes, barris, vasos e biombos em instâncias, com destroços em física simples.
import * as THREE from 'three';
import {Geo} from './world_geo.js';
import {PROP} from './props.js';
import {solidMaterial} from './world_mat.js';
import {makeRng} from './util.js';
const geos=new Map(),geo=t=>{if(!geos.has(t)){const g=new Geo(makeRng(12).next);g.baseY=0;if(t==='lasca'){g.color(0xffffff,0).mat(4,0,0);g.box(.34,.055,.1,{cy:true,taper:.6});}else PROP[t](g,g,{v:.3,brk:1},makeRng(5),()=>0);geos.set(t,g.build());}return geos.get(t);};
const HUE={crate:[.30,.22,.13],barrel:[.28,.17,.09],vaso:[.42,.2,.12],biombo:[.62,.55,.42]},BIG=new THREE.Sphere(new THREE.Vector3(),260);
export function createBreakables(G,L,group,hooks={}){
  const list=L.props.filter(p=>p.brk),mat=solidMaterial(false,G.quality),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),sets=[];
  for(const t of['crate','barrel','vaso','biombo']){const it=list.filter(p=>p.type===t);if(!it.length)continue;const im=new THREE.InstancedMesh(geo(t),mat,it.length);im.boundingSphere=BIG;im.castShadow=false;im.receiveShadow=true;im.userData.caster=1;im.matrixAutoUpdate=false;
    for(const p of it)p.m=new Float32Array(M.compose(P.set(p.x,p.y,p.z),q.setFromEuler(e.set(0,p.yaw,0)),S.set(p.s,p.s,p.s)).elements);group.add(im);sets.push({t,im,it});}
  const N=G.quality==='baixa'?24:48,D=new THREE.InstancedMesh(geo('lasca'),mat,N),B=Array.from({length:N},()=>({t:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0,b:0,wa:0,wb:0,s:1,g:0}));D.boundingSphere=BIG;D.castShadow=false;D.receiveShadow=true;D.matrixAutoUpdate=false;D.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3);D.count=0;D.visible=false;group.add(D);
  let live=0,k=0,cull=0;const V=new THREE.Vector3();
  function fill(x,z){for(const s of sets){let n=0;for(const p of s.it)if(!p.off&&(p.x-x)**2+(p.z-z)**2<2200){s.im.instanceMatrix.array.set(p.m,n*16);n++;}s.im.count=n;s.im.visible=n>0;s.im.instanceMatrix.needsUpdate=true;}}
  function smash(p,fx,fz){p.off=true;for(const c of p.cols)c.m=0;const C=HUE[p.type],n=p.type==='biombo'?11:9;
    for(let i=0;i<n;i++){const b=B[k%N],a=i*2.4;b.t=2.6;b.x=p.x+Math.sin(a)*.25;b.z=p.z+Math.cos(a)*.25;b.y=p.y+.2+.8*(i/n);b.vx=Math.sin(a)*1.7+fx*2.6;b.vz=Math.cos(a)*1.7+fz*2.6;b.vy=2.2+1.9*((i*7)%5)/5;b.a=a;b.b=i;b.wa=6+i;b.wb=9-i;b.s=.65+.5*((i*3)%4)/4;b.g=L.heightAt(p.x,p.z)+.03;const h=.8+.45*((i*5)%3)/3;D.instanceColor.setXYZ(k%N,C[0]*h,C[1]*h,C[2]*h);k++;}
    D.instanceColor.needsUpdate=true;live=1;V.set(p.x,p.y+.5,p.z);G.fx?.dust?.(V,7);G.audio?.sfx?.(p.type==='vaso'?'pot_break':'wood_break',{pos:V,vol:.8});hooks.onBreak?.(p,V);}
  return{list,breakAt(x,z,r){let n=0;for(const p of list){if(p.off)continue;const dx=p.x-x,dz=p.z-z,R=r+(p.type==='biombo'?.7:.42);if(dx*dx+dz*dz>R*R)continue;const l=Math.hypot(dx,dz)||1;smash(p,dx/l,dz/l);n++;}if(n){cull=0;hooks.touch?.();}return n;},
    update(dt,cam){cull-=dt;if(cull<=0){cull=.4;fill(cam.position.x,cam.position.z);}
      if(!live)return;live=0;let n=0;for(let i=0;i<N;i++){const b=B[i];if(b.t<=0){S.set(0,0,0);}else{b.t-=dt;live=1;b.vy-=13*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<b.g){b.y=b.g;b.vy*=-.28;const f=Math.exp(-9*dt);b.vx*=f;b.vz*=f;b.wa*=f;b.wb*=f;}b.a+=b.wa*dt;b.b+=b.wb*dt;const s=b.s*Math.min(1,b.t*2);S.set(s,s,s);}
        D.setMatrixAt(i,M.compose(P.set(b.x,b.y,b.z),q.setFromEuler(e.set(b.a*.6,b.a,b.b)),S));n=N;}
      D.count=n;D.visible=!!live;D.instanceMatrix.needsUpdate=true;},
    dispose(){for(const s of sets)s.im.dispose();D.dispose();}};
}
