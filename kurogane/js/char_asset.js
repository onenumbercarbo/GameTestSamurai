// Junta um modelo gerado no Blender (js/assets/char_*.js) ao Builder, ao lado das peças procedurais (armas, fitas, armadura).
import * as THREE from 'three';
import {b64} from './assets.js';
import {B} from './char_parts.js';
const CLOTH=/^(jacket|lining)/,TAIL=/^tail/;const S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const cache=new WeakMap();
function decode(d){let r=cache.get(d);if(r)return r;
  r={pos:b64(d.pos,Uint16Array),nrm:b64(d.nrm,Int8Array),uv:b64(d.uv,Uint16Array),reg:b64(d.reg),shd:b64(d.shd),si:b64(d.si),sw:b64(d.sw),ix:b64(d.ix,Uint16Array),lx:b64(d.lx,Uint16Array)};cache.set(d,r);return r;}
// pal[região] = [cor linear [r,g,b], [rugosidade, metal, tipo, emissivo], uv?(x,y,z)->[u,v]]
// tf(x,y,z,grupo do vértice)->[x,y,z]: ajuste opcional de tamanho/posição (peças do corpo comum)
export function addAsset(b,d,pal,groups=['base'],tf=null){
  const a=decode(d),k=d.ext/65535,n=a.reg.length;let base=b.p.length/3;const R=d.regions.map(name=>pal[name]||pal._||[[.5,.5,.5],[.9,0,1]]);
  // só entram os vértices usados pelos grupos pedidos (variantes não pagam pelas outras)
  const used=new Int32Array(n).fill(-1),use=[];for(const g of groups){const q=d.groups[g];if(!q)continue;const[s,c,ls,lc]=q;for(let i=s;i<s+c;i++)if(used[a.ix[i]]<0){used[a.ix[i]]=0;use.push(a.ix[i]);}for(let i=ls;i<ls+lc;i++)if(used[a.lx[i]]<0){used[a.lx[i]]=0;use.push(a.lx[i]);}}
  use.sort((x,y)=>x-y);use.forEach((v,j)=>used[v]=base+j);
  const grp=new Map();if(tf)for(const g of groups){const q=d.groups[g];if(q)for(let i=q[0];i<q[0]+q[1];i++)grp.set(a.ix[i],g);}
  for(const i of use){const x=d.min[0]+a.pos[i*3]*k,y=d.min[1]+a.pos[i*3+1]*k,z=d.min[2]+a.pos[i*3+2]*k,[c,m,uvf]=R[a.reg[i]],s=a.shd[i]/170;
    // abas do manto um pouco mais largas que a calça (senão a coxa aparece como mancha)
    if(TAIL.test(d.regions[a.reg[i]])){const k=S(1.02,.90,y);b.p.push(x*(1+.07*k),y,z+(z+.008)*.07*k);}else
    if(tf){const q=tf(x,y,z,grp.get(i));b.p.push(q[0],q[1],q[2]);}else b.p.push(x,y,z);const nx=a.nrm[i*3]/127,ny=a.nrm[i*3+1]/127,nz=a.nrm[i*3+2]/127;b.n.push(nx,ny,nz);
    if(uvf){const t=uvf(x,y,z);b.uv.push(t[0],t[1]);}else if(i*2<a.uv.length)b.uv.push(a.uv[i*2]/16000,a.uv[i*2+1]/16000);else b.uv.push(x,y);
    b.c.push(c[0]*s,c[1]*s,c[2]*s);b.m.push(m[0],m[1],m[2],m[3]||0);
    for(let j=0;j<4;j++){b.si.push(a.si[i*4+j]);b.sw.push(a.sw[i*4+j]/255);}
    // manga: acompanha só parte da dobra do cotovelo (senão o tecido estufa como balão)
    if(CLOTH.test(d.regions[a.reg[i]])){const n4=b.si.length-4;for(let j=0;j<4;j++){const bi=b.si[n4+j];if((bi!==B.faL&&bi!==B.faR)||!b.sw[n4+j])continue;const mv=b.sw[n4+j]*.45,ua=bi===B.faL?B.uaL:B.uaR;let k=0;for(;k<4;k++)if(b.si[n4+k]===ua)break;if(k===4)for(k=0;k<4;k++)if(!b.sw[n4+k]){b.si[n4+k]=ua;break;}if(k<4){b.sw[n4+k]+=mv;b.sw[n4+j]-=mv;}}}
    // guarda onde está a pele (e a cor dela) para as mãos relaxadas (char_hands.js)
    if(d.regions[a.reg[i]]==='skin'){(b.skinTint||(b.skinTint=new Map())).set(used[i],s);b.skinPal||(b.skinPal={skin:[c,m]});}}
  for(const g of groups){const q=d.groups[g];if(!q)continue;const[s,c,ls,lc]=q;for(let i=s;i<s+c;i++)b.ix.push(used[a.ix[i]]);for(let i=ls;i<ls+lc;i++)b.lx.push(used[a.lx[i]]);}
}

// ================= corpos novos (blender/corpo_build.py): atlas de cor + normal, piscar e mãos fechada/relaxada
export const CORPOS=['ren','aldea','idoso','bandido','tae','aluno0','aluno1','aluno2','aluno3','aldeao','lanceiro','arqueiro','bruto','capitao','goro'];
const corpo=new Map(),TEXS=[];let swept=0;
// memória: a textura só vai para a GPU quando o tipo é desenhado; sem uso por 40 s, é liberada (volta sozinha se precisar)
export function touchTex(t){const now=performance.now();t.used=now;if(now-swept<5000)return;swept=now;for(const q of TEXS)if(q.used&&now-q.used>40000){q.map.dispose();q.nor.dispose();q.used=0;}}
export const getCorpo=n=>corpo.get(n)||null;
export async function loadCorpos(){
  const L=new THREE.TextureLoader(),url=f=>new URL('../assets/tex/'+f,import.meta.url).href;
  await Promise.all(CORPOS.map(async n=>{try{
    const[m,map,nor]=await Promise.all([import(`./assets/char_c_${n}.js`),L.loadAsync(url(`char_${n}.webp`)),L.loadAsync(url(`char_${n}_n.webp`))]);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=nor.anisotropy=4;nor.colorSpace=THREE.NoColorSpace;
    // qualidade baixa: metade da resolução já no carregamento
    if(window.__G?.quality==='baixa')for(const t of[map,nor]){const i=t.image,c=document.createElement('canvas');c.width=i.width>>1;c.height=i.height>>1;c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.image=c;}
    corpo.set(n,{d:m.default,tex:{map,nor,used:0}});TEXS.push(corpo.get(n).tex);
  }catch(e){console.warn('corpo novo ausente: '+n,e?.message||e);}}));
}
// tint(mt)->[r,g,b]: variação de cor por material (mt = [rugosidade, metal, tipo, emissivo])
export function addCorpo(b,c,tint,shape,extra){
  const d=c.d,a={pos:b64(d.pos,Uint16Array),nrm:b64(d.nrm,Int8Array),uv:b64(d.uv,Uint16Array),mt:b64(d.mt),si:b64(d.si),sw:b64(d.sw),ix:b64(d.ix,Uint16Array),lx:b64(d.lx,Uint16Array),bl:b64(d.bl,Int8Array),ex:d.ex?b64(d.ex,Int8Array):null};
  const n=a.mt.length,k=d.ext/65535,base=b.p.length/3;const bl=b.blink||(b.blink=[]),ex=b.expr||(b.expr=[]);
  for(let i=0;i<n;i++){const m=d.mats[a.mt[i]],t=tint?tint(m):null;
    b.p.push(d.min[0]+a.pos[i*3]*k,d.min[1]+a.pos[i*3+1]*k,d.min[2]+a.pos[i*3+2]*k);b.n.push(a.nrm[i*3]/127,a.nrm[i*3+1]/127,a.nrm[i*3+2]/127);
    b.uv.push(a.uv[i*2]/65535,a.uv[i*2+1]/65535);if(t)b.c.push(t[0],t[1],t[2]);else b.c.push(1,1,1);b.m.push(m[0],m[1],m[2],m[3]||0);
    bl[(base+i)*3]=a.bl[i*3];bl[(base+i)*3+1]=a.bl[i*3+1];bl[(base+i)*3+2]=a.bl[i*3+2];if(a.ex){ex[(base+i)*3]=a.ex[i*3];ex[(base+i)*3+1]=a.ex[i*3+1];ex[(base+i)*3+2]=a.ex[i*3+2];}
    for(let j=0;j<4;j++){b.si.push(a.si[i*4+j]);b.sw.push(a.sw[i*4+j]/255);}}
  const cut=(src,s,c)=>{const o=new Array(c);for(let i=0;i<c;i++)o[i]=src[s+i]+base;return o;};
  const G=g=>{const[s,c,ls,lc]=d.groups[g];return[cut(a.ix,s,c),cut(a.lx,ls,lc)];};
  for(const g of['base',...(extra&&d.groups[extra]?[extra]:[])]){const[ix,lx]=G(g);for(const v of ix)b.ix.push(v);for(const v of lx)b.lx.push(v);}
  b.corpoHands=['fistL','fistR','openL','openR'].map(G);
  if(shape){const[sx,jaw]=shape,y0=d.J[B.head][1]+.05;for(let i=0;i<n;i++){const v=base+i;let w=0;for(let j=0;j<4;j++)if(b.si[v*4+j]===B.head)w+=b.sw[v*4+j];if(w<=0)continue;const y=b.p[v*3+1],t=Math.min(1,Math.max(0,(y0-y)/.07));b.p[v*3]*=1+w*(sx-1+(jaw-1)*t);}}
  b.tex=c.tex;
}
// depois de Builder.build(): atributo de piscar e texturas (o material lê de geometry.userData.tex)
export function finishCorpo(geo,b){
  if(!b.tex)return;const n=geo.attributes.position.count,q=new Int8Array(n*3);for(let i=0;i<b.blink.length;i++)q[i]=b.blink[i]||0;
  const at=new THREE.BufferAttribute(q,3,true);geo.setAttribute('ablink',at);geo.userData.low.setAttribute('ablink',at);
  const e=new Int8Array(n*3);for(let i=0;i<b.expr.length;i++)e[i]=b.expr[i]||0;const ae=new THREE.BufferAttribute(e,3,true);geo.setAttribute('aex',ae);geo.userData.low.setAttribute('aex',ae);geo.userData.tex=geo.userData.low.userData.tex=b.tex;
}
