// Junta um modelo gerado no Blender (js/assets/char_*.js) ao Builder, ao lado das peças procedurais (armas, fitas, armadura).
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
