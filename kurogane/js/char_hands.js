// Mãos fechada/relaxada: quatro índices sobre os mesmos vértices (bit 1 = esquerda relaxada, bit 2 = direita).
import * as THREE from 'three';
// os corpos trazem as próprias mãos (grupos fist/open): bit 1 = esquerda relaxada, bit 2 = direita
export function prepareHands(r){
  const b=r.b;if(!b.corpoHands)return null;
  const[fl,fr,ol,or]=b.corpoHands,body=b.ix,bodyL=b.lx;const L=[0,1,2,3].map(k=>[body.concat(k&1?ol[0]:fl[0],k&2?or[0]:fr[0]),bodyL.concat(k&1?ol[1]:fl[1],k&2?or[1]:fr[1])]);b.ix=L[0][0];b.lx=L[0][1];return L;
}
export function handVariants(geo,lists){
  if(!lists)return null;
  const make=(src,ix)=>{const g=new THREE.BufferGeometry();for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);g.setIndex(ix);g.userData.tris=ix.length/3;if(src.userData.tex)g.userData.tex=src.userData.tex;g.boundingSphere=src.boundingSphere;return g;};
  return lists.map((l,k)=>k?{geo:make(geo,l[0]),low:make(geo.userData.low,l[1])}:{geo,low:geo.userData.low});
}
