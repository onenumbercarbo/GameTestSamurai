// Junta um modelo gerado no Blender (js/assets/char_*.js) ao Builder, ao lado das peças procedurais (armas, fitas, armadura).
import {b64} from './assets.js';
const cache=new WeakMap();
function decode(d){let r=cache.get(d);if(r)return r;
  r={pos:b64(d.pos,Uint16Array),nrm:b64(d.nrm,Int8Array),uv:b64(d.uv,Uint16Array),reg:b64(d.reg),shd:b64(d.shd),si:b64(d.si),sw:b64(d.sw),ix:b64(d.ix,Uint16Array),lx:b64(d.lx,Uint16Array)};cache.set(d,r);return r;}
// pal[região] = [cor linear [r,g,b], [rugosidade, metal, tipo, emissivo], uv?(x,y,z)->[u,v]]
export function addAsset(b,d,pal,groups=['base']){
  const a=decode(d),k=d.ext/65535,n=a.reg.length,base=b.p.length/3,R=d.regions.map(name=>pal[name]||pal._||[[.5,.5,.5],[.9,0,1]]);
  for(let i=0;i<n;i++){const x=d.min[0]+a.pos[i*3]*k,y=d.min[1]+a.pos[i*3+1]*k,z=d.min[2]+a.pos[i*3+2]*k,[c,m,uvf]=R[a.reg[i]],s=a.shd[i]/170;
    b.p.push(x,y,z);const nx=a.nrm[i*3]/127,ny=a.nrm[i*3+1]/127,nz=a.nrm[i*3+2]/127;b.n.push(nx,ny,nz);
    if(uvf){const t=uvf(x,y,z);b.uv.push(t[0],t[1]);}else b.uv.push(a.uv[i*2]/16000,a.uv[i*2+1]/16000);
    b.c.push(c[0]*s,c[1]*s,c[2]*s);b.m.push(m[0],m[1],m[2],m[3]||0);
    for(let j=0;j<4;j++){b.si.push(a.si[i*4+j]);b.sw.push(a.sw[i*4+j]/255);}}
  for(const g of groups){const q=d.groups[g];if(!q)continue;const[s,c,ls,lc]=q;for(let i=s;i<s+c;i++)b.ix.push(base+a.ix[i]);for(let i=ls;i<ls+lc;i++)b.lx.push(base+a.lx[i]);}
}
