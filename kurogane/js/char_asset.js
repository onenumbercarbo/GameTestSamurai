// Junta um modelo gerado no Blender (js/assets/char_*.js) ao Builder, ao lado das peças procedurais (armas, fitas, armadura).
import * as THREE from 'three';
import {b64} from './assets.js';
import {B} from './char_parts.js';
import {outlineAttr} from './char_anime.js';
import {HEADS,loadHead,appendHead,MSCALE} from './char_head.js';
const S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const cache=new WeakMap();
function decode(d){let r=cache.get(d);if(r)return r;
  r={pos:b64(d.pos,Uint16Array),nrm:b64(d.nrm,Int8Array),uv:b64(d.uv,Uint16Array),reg:b64(d.reg),shd:b64(d.shd),si:b64(d.si),sw:b64(d.sw),ix:b64(d.ix,Uint16Array),lx:b64(d.lx,Uint16Array)};cache.set(d,r);return r;}
// ================= corpos novos (blender/corpo_build.py): atlas de cor + normal, piscar e mãos fechada/relaxada
export const CORPOS=['ren','aldea','idoso','bandido','tae','aluno0','aluno1','aluno2','aluno3','aldeao','lanceiro','arqueiro','bruto','capitao','goro'];
const corpo=new Map(),TEXS=[];let swept=0;
// memória: a textura só vai para a GPU quando o tipo é desenhado; sem uso por 40 s, é liberada (volta sozinha se precisar)
export function touchTex(t){const now=performance.now();t.used=now;if(now-swept<5000)return;swept=now;for(const q of TEXS)if(q.used&&now-q.used>40000){q.map.dispose();q.nor?.dispose();q.used=0;}}
export const getCorpo=n=>corpo.get(n)||null;
export async function loadCorpos(){
  const L=new THREE.TextureLoader(),url=f=>new URL('../assets/tex/'+f,import.meta.url).href;
  await Promise.all(CORPOS.map(async n=>{try{
    const m=await import(`./assets/char_c_${n}.js`),anime=m.default.anime;
    let[map,nor,head]=await Promise.all([L.loadAsync(url(`char_${n}.webp`)),anime?null:L.loadAsync(url(`char_${n}_n.webp`)),anime&&HEADS.includes(n)?loadHead(n,L):null]);
    let atlas=null;
    if(head){// um atlas só: corpo à esquerda, cabeça à direita
      const bw=map.image.width,bh=n==='ren'?640:map.image.height,hs=n==='ren'?448:320,W=bw+hs,H=Math.max(bh,hs),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
      x.drawImage(map.image,0,0,bw,bh);x.drawImage(head,bw,0,hs,hs);map=new THREE.CanvasTexture(c);
      atlas={body:(u,v)=>[u*bw/W,1-(1-v)*bh/H],head:(u,v)=>[(bw+u*hs)/W,1-v*hs/H],sx:bw/W,sy:bh/H};}
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;if(nor){nor.anisotropy=4;nor.colorSpace=THREE.NoColorSpace;}
    // qualidade baixa: metade da resolução já no carregamento
    if(window.__G?.quality==='baixa')for(const t of nor?[map,nor]:[map]){const i=t.image,c=document.createElement('canvas');c.width=i.width>>1;c.height=i.height>>1;c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.image=c;}
    const d=atlas&&m.default.capeRect?{...m.default,capeRect:(([u,v,w,h])=>[...atlas.body(u,v),w*atlas.sx,h*atlas.sy])(m.default.capeRect)}:m.default;
    corpo.set(n,{name:n,d,atlas,tex:{map,nor,used:0}});TEXS.push(corpo.get(n).tex);
  }catch(e){console.warn('corpo novo ausente: '+n,e?.message||e);}}));
}
// tint(mt)->[r,g,b]: variação de cor por material (mt = [rugosidade, metal, tipo, emissivo])
export function addCorpo(b,c,tint,shape,extra){
  const d=c.d,a={pos:b64(d.pos,Uint16Array),nrm:b64(d.nrm,Int8Array),uv:b64(d.uv,Uint16Array),mt:b64(d.mt),si:b64(d.si),sw:b64(d.sw),ix:b64(d.ix,Uint16Array),lx:b64(d.lx,Uint16Array),bl:b64(d.bl,Int8Array),ex:d.ex?b64(d.ex,Int8Array):null,ow:d.ow?b64(d.ow):null};
  const n=a.mt.length,k=d.ext/65535,base=b.p.length/3;const bl=b.blink||(b.blink=[]),ex=b.expr||(b.expr=[]);
  for(let i=0;i<n;i++){const m=d.mats[a.mt[i]],t=tint?tint(m):null;
    b.p.push(d.min[0]+a.pos[i*3]*k,d.min[1]+a.pos[i*3+1]*k,d.min[2]+a.pos[i*3+2]*k);b.n.push(a.nrm[i*3]/127,a.nrm[i*3+1]/127,a.nrm[i*3+2]/127);
    {let u=a.uv[i*2]/65535,v=a.uv[i*2+1]/65535;if(c.atlas)[u,v]=c.atlas.body(u,v);b.uv.push(u,v);}if(t)b.c.push(t[0],t[1],t[2]);else b.c.push(1,1,1);b.m.push(m[0],m[1],m[2],m[3]||0);
    bl[(base+i)*3]=a.bl[i*3];bl[(base+i)*3+1]=a.bl[i*3+1];bl[(base+i)*3+2]=a.bl[i*3+2];if(a.ex){ex[(base+i)*3]=a.ex[i*3];ex[(base+i)*3+1]=a.ex[i*3+1];ex[(base+i)*3+2]=a.ex[i*3+2];}
    if(a.ow){(b.ow||(b.ow=[]))[base+i]=a.ow[i]/255;}
    for(let j=0;j<4;j++){b.si.push(a.si[i*4+j]);b.sw.push(a.sw[i*4+j]/255);}}
  const cut=(src,s,c)=>{const o=new Array(c);for(let i=0;i<c;i++)o[i]=src[s+i]+base;return o;};
  const G=g=>{const[s,c,ls,lc]=d.groups[g];return[cut(a.ix,s,c),cut(a.lx,ls,lc)];};
  for(const g of['base',...(extra&&d.groups[extra]?[extra]:[])]){const[ix,lx]=G(g);for(const v of ix)b.ix.push(v);for(const v of lx)b.lx.push(v);}
  b.corpoHands=['fistL','fistR','openL','openR'].map(G);
  if(shape){const[sx,jaw]=shape,y0=d.J[B.head][1]+.05;for(let i=0;i<n;i++){const v=base+i;let w=0;for(let j=0;j<4;j++)if(b.si[v*4+j]===B.head)w+=b.sw[v*4+j];if(w<=0)continue;const y=b.p[v*3+1],t=Math.min(1,Math.max(0,(y0-y)/.07));b.p[v*3]*=1+w*(sx-1+(jaw-1)*t);}}
  b.tex=c.tex;if(d.anime)b.anime=1;if(c.atlas)appendHead(b,c.name,shape,tint,c.atlas.head);
}
// depois de Builder.build(): atributo de piscar e texturas (o material lê de geometry.userData.tex)
export function finishCorpo(geo,b){
  if(!b.tex)return;const n=geo.attributes.position.count,q=new Int8Array(n*3);
  if(b.yk){const y=new Uint8Array(n);for(const i in b.yv||[])y[i]=b.yv[i];const at=new THREE.BufferAttribute(y,1,false);geo.setAttribute('ayk',at);geo.userData.low.setAttribute('ayk',at);}
  if(b.anime){// expressões (deslocamentos) e contorno; nada de piscar antigo
    for(let m=0;m<7;m++){const a=new Int8Array(n*3),src=b.morph?.[m]||[];for(let i=0;i<src.length;i++)a[i]=src[i]||0;const at=new THREE.BufferAttribute(a,3,true);geo.setAttribute('m'+m,at);geo.userData.low.setAttribute('m'+m,at);}
    geo.userData.tex=geo.userData.low.userData.tex=b.tex;outlineAttr(geo,b.ow||[]);geo.userData.anime=geo.userData.low.userData.anime=1;return;}for(let i=0;i<b.blink.length;i++)q[i]=b.blink[i]||0;
  const at=new THREE.BufferAttribute(q,3,true);geo.setAttribute('ablink',at);geo.userData.low.setAttribute('ablink',at);
  const e=new Int8Array(n*3);for(let i=0;i<b.expr.length;i++)e[i]=b.expr[i]||0;const ae=new THREE.BufferAttribute(e,3,true);geo.setAttribute('aex',ae);geo.userData.low.setAttribute('aex',ae);geo.userData.tex=geo.userData.low.userData.tex=b.tex;
}
