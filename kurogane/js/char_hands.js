// Mãos fechada/relaxada: quatro índices sobre os mesmos vértices (bit 1 = esquerda relaxada, bit 2 = direita).
import * as THREE from 'three';
import {addAsset} from './char_asset.js';
import {getMesh,preload} from './assets.js';
import {B,AD} from './char_parts.js';
await preload(['char_hands']);
// acha a mão fechada já montada (grupo próprio ou pele além do pulso) e acrescenta a relaxada, fora do desenho
export function prepareHands(r){
  const d=getMesh('char_hands'),b=r.b,J=r.J;if(!d||!b.skinTint)return null;
  const side=new Int8Array(b.p.length/3).fill(-1);
  for(const[i,s]of b.skinTint){const x=b.p[i*3],y=b.p[i*3+1],S=x>0?0:1,sg=S?-1:1,u=J[B[S?'uaR':'uaL']];const t=(x-u[0])*sg*AD[0]+(y-u[1])*AD[1];const bone=b.si[i*4];
    if(t>.54*(J.al||1)-.034&&(bone===B[S?'haR':'haL']||bone===B[S?'faR':'faL']||b.si[i*4+1]===B[S?'haR':'haL']))side[i]=S;}
  const pick=(ix,S)=>{const out=[];for(let k=0;k<ix.length;k+=3)if(side[ix[k]]===S&&side[ix[k+1]]===S&&side[ix[k+2]]===S)out.push(ix[k],ix[k+1],ix[k+2]);return out;};
  const closed=[pick(b.ix,0),pick(b.ix,1)],closedL=[pick(b.lx,0),pick(b.lx,1)];if(!closed[0].length||!closed[1].length)return null;
  const rest=(ix)=>{const out=[];for(let k=0;k<ix.length;k+=3){const a=side[ix[k]];if(a<0||side[ix[k+1]]!==a||side[ix[k+2]]!==a)out.push(ix[k],ix[k+1],ix[k+2]);}return out;};
  const body=rest(b.ix),bodyL=rest(b.lx),J0=d.joints,open=[],openL=[],pal=b.skinPal;
  for(const[S,g]of[[0,'handL'],[1,'handR']]){const w0=J0[B[S?'haR':'haL']],w=J[B[S?'haR':'haL']],sc=b.handSc||1,n=b.ix.length,m=b.lx.length;
    addAsset(b,d,pal,[g],(x,y,z)=>[w[0]+(x-w0[0])*sc,w[1]+(y-w0[1])*sc,w[2]+(z-w0[2])*sc]);open[S]=b.ix.splice(n);openL[S]=b.lx.splice(m);}
  const join=(base,c,o,mask)=>base.concat(mask&1?o[0]:c[0],mask&2?o[1]:c[1]);
  b.ix=join(body,closed,open,0);b.lx=join(bodyL,closedL,openL,0);
  return[0,1,2,3].map(k=>[join(body,closed,open,k),join(bodyL,closedL,openL,k)]);
}
export function handVariants(geo,lists){
  if(!lists)return null;
  const make=(src,ix)=>{const g=new THREE.BufferGeometry();for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);g.setIndex(ix);g.userData.tris=ix.length/3;g.boundingSphere=src.boundingSphere;return g;};
  return lists.map((l,k)=>k?{geo:make(geo,l[0]),low:make(geo.userData.low,l[1])}:{geo,low:geo.userData.low});
}
