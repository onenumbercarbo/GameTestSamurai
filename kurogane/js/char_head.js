// Cabeça anime (malha VRoid CC0 adaptada por blender/anime_vhead.py). Entra na MESMA malha e no mesmo atlas do corpo
// (um desenho para o personagem, um para o contorno); as expressões são deslocamentos por vértice no próprio material.
export const HEADS=['ren','aluno0','aluno1','aluno2','aluno3','bandido','tae','aldeao','aldea','idoso','lanceiro','arqueiro','bruto','capitao'];
export const MORPHS=['close','angry','sorrow','a','fun','mangry','joy'];
export const MSCALE=.04;
const raw=new Map();
import {MASKCOL,MASKOVAL,MASKY} from './char_yokai.js';
const b64=(s,T)=>{const u=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return T?new T(u.buffer):u;};
export async function loadHead(n,L){
  const d=(await import(`./assets/head_${n}.js`)).default,map=await L.loadAsync(new URL(`../assets/tex/head_${n}.webp`,import.meta.url).href);
  const p=b64(d.pos,Uint16Array),nr=b64(d.nrm,Int8Array),uv=b64(d.uv,Uint16Array),kind=b64(d.kind),ow=b64(d.ow),nv=kind.length,k=d.ext/65535;
  const P=new Float32Array(nv*3);for(let i=0;i<nv*3;i++)P[i]=d.min[i%3]+p[i]*k;
  const morph=d.morphs.map(m=>{const ix=b64(m.i,Uint16Array),dv=b64(m.d,Int16Array),a=new Int8Array(nv*3);for(let j=0;j<ix.length;j++)for(let c=0;c<3;c++)a[ix[j]*3+c]=Math.max(-127,Math.min(127,Math.round(dv[j*3+c]*1e-5/MSCALE*127)));return a;});
  raw.set(n,{nv,P,nr,uv,kind,ow,morph,si:b64(d.si),sw:b64(d.sw),op:b64(d.op,Uint16Array),tr:b64(d.tr,Uint16Array),ln:b64(d.ln,Uint16Array),parts:d.parts});
  return map.image;
}
// acrescenta a cabeça ao construtor do corpo; uv(u,v) leva ao atlas conjunto
export function appendHead(b,n,shape,tint,uv){
  const a=raw.get(n);if(!a)return;const base=b.p.length/3,ts=tint?tint([.6,0,9,0]):null,th=tint?tint([.5,0,10,0]):null,te=tint?tint([.42,0,11,0]):null;
  const beard=tint?.beard&&n!=='aldea'&&n!=='idoso';
  const M=b.morph||(b.morph=MORPHS.map(()=>[]));b.ow||(b.ow=[]);
  for(let i=0;i<a.nv;i++){
    let x=a.P[i*3];const y=a.P[i*3+1],z=a.P[i*3+2];
    if(shape){const t=Math.min(1,Math.max(0,(1.605-y)/.07));x*=shape[0]+(shape[1]-1)*t;}
    b.p.push(x,y,z);b.n.push(a.nr[i*3]/127,a.nr[i*3+1]/127,a.nr[i*3+2]/127);
    const q=uv(a.uv[i*2]/65535,a.uv[i*2+1]/65535);b.uv.push(q[0],q[1]);
    const k=a.kind[i],t=k===9?ts:k===10?th:k===11?te:null;let bd=0;
    if(beard&&k===9&&z>.01){const dy=(1.552+.5*Math.max(0,Math.abs(x)-.02)-y)/.012;bd=Math.min(1,Math.max(0,dy))*(Math.abs(x)<.02&&y>1.528&&y<1.546?0:1);}
    b.c.push((t?t[0]:1)*(1-.30*bd),(t?t[1]:1)*(1-.36*bd),(t?t[2]:1)*(1-.34*bd));
    b.m.push(1,0,k===11?2:k,0);          // rugosidade 1 = vértice de cabeça; olhos/cílios = tipo 2
    for(let j=0;j<4;j++){b.si.push(a.si[i*4+j]);b.sw.push(a.sw[i*4+j]/255);}
    b.ow[base+i]=a.ow[i]/127;
    for(let m=0;m<MORPHS.length;m++)for(let c=0;c<3;c++)M[m][(base+i)*3+c]=a.morph[m][i*3+c];
  }
  const R=a.parts,mk=b.yk?maskTris(b,a,base,b.yk):null;
  const put=(L,x,y,z)=>{if(!mk){L.push(x+base,y+base,z+base);return;}const t=mk(x,y,z,L===b.lx);if(t)L.push(...t);};
  for(const src of[a.op,a.tr])for(let i=0;i<src.length;i+=3)put(b.ix,src[i],src[i+1],src[i+2]);
  // de longe (e no contorno): sem boca e cílios, cabelo com metade dos anéis, olhos só com esclera e íris
  for(const[src,list]of[[a.op,['skin','white']],[a.tr,['iris']],[a.ln,['hairline']]])for(let i=0;i<src.length;i+=3){
    const v=src[i];if(list.some(k=>R[k]&&v>=R[k][0]&&v<R[k][1])||(list[0]==='hairline'&&a.kind[v]===10))put(b.lx,src[i],src[i+1],src[i+2]);}
}
// máscara de yokai: cópia da pele do rosto em duas camadas (fundo escuro = espessura; frente afastada 13 mm).
// O contorno oval, as lascas e a borda são recortados no material; a pele continua por baixo e aparece em volta.
function maskTris(b,a,base,st){
  const blind=st.mask===3,O=MASKOVAL[st.mask];if(!O&&!blind)return null;
  const R=a.parts,part=v=>{for(const k in R)if(v>=R[k][0]&&v<R[k][1])return k;return'';},col=MASKCOL[st.mask],front=new Map(),back=new Map();
  const q=v=>{const i=(base+v)*3,x=b.p[i],y=b.p[i+1],z=b.p[i+2];if(z<.02)return 9;if(st.mask===1&&x*st.side<-.012)return 9;return Math.hypot(x/O[0],(y-MASKY)/O[1]);};
  const copy=(map,v,off,dz,k)=>{let n=map.get(v);if(n!==undefined)return n;n=b.p.length/3;map.set(v,n);const o=base+v;
    const nx=b.n[o*3],ny=b.n[o*3+1],nz=b.n[o*3+2];b.p.push(b.p[o*3]+nx*off,b.p[o*3+1]+ny*off,b.p[o*3+2]+nz*off+dz);b.n.push(nx,ny,nz);b.uv.push(b.uv[o*2],b.uv[o*2+1]);b.c.push(col[0],col[1],col[2]);b.m.push(1,0,0,0);
    for(let j=0;j<4;j++){b.si.push(b.si[o*4+j]);b.sw.push(b.sw[o*4+j]);}b.ow[n]=k===2||k===5?.8:0;(b.yv||(b.yv=[]))[n]=k;return n;};
  return(x,y,z,far)=>{const k=part(x),same=[x+base,y+base,z+base];
    if(blind)return k==='white'||k==='iris'||k==='lash'||k==='line'||k==='brow'?null:same;
    const Q=[q(x),q(y),q(z)],mid=(Q[0]+Q[1]+Q[2])/3;
    if(k==='brow'||k==='lash'||k==='line'||k==='mouth')return mid<1.02?null:same;
    if(k!=='skin')return same;
    const out=Math.max(...Q)<.84?[]:[...same];
    if(Math.min(...Q)<1.08){{const f=st.mask===5?5:2;out.push(copy(front,x,.007,.006,f),copy(front,y,.007,.006,f),copy(front,z,.007,.006,f));}if(!far)out.push(copy(back,x,.004,.001,4),copy(back,y,.004,.001,4),copy(back,z,.004,.001,4));}
    return out;};
}
// expressões: piscar, atenção em luta, esforço no golpe, dor, sorriso e fala
export function faceControl(mat){
  const inf=mat.userData.U.uM.value,want=new Float32Array(MORPHS.length),seed=Math.random()*5;
  return(s,now,dt)=>{
    const f=window.__face;if(f){s={neutral:{},effort:{strike:1},pain:{pain:1},smile:{smile:1},closed:{closed:1},talk:{talk:1},combat:{combat:1}}[f]||{};dt=0;}
    const q=(now+seed)%(3.4+seed*.4),blink=window.__blink!==undefined?window.__blink:q<.15?(q>.04&&q<.11?1:.5):0;
    want.fill(0);
    if(s.combat)want[1]=.55;
    if(s.smile){want[4]=1;want[6]=.35;}
    if(s.strike){want[1]=1;want[5]=.6;want[3]=.25;}
    if(s.pain){want[2]=1;want[0]=.6;want[3]=.4;want[1]=.3;want[4]=want[5]=0;}
    if(s.talk)want[3]=Math.max(want[3],Math.max(0,Math.sin(now*17)*.55+Math.sin(now*29+1)*.4));
    const k=dt>0?1-Math.exp(-dt*18):1;
    for(let i=0;i<want.length;i++)inf[i]+=(want[i]-inf[i])*k;
    inf[0]=s.closed?1:Math.min(1,Math.max(want[0],blink));if(inf[0]>.5)inf[6]=0;   // piscar é imediato
  };
}
