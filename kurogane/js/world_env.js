// Malhas do cenário feitas no Blender (js/assets/env_props.js): decodifica e mescla num construtor Geo (cor por vértice = cor atual x brilho assado).
import {b64} from './assets.js';
let DATA=null;
try{DATA=(await import('./assets/env_props.js')).default;}catch(e){console.warn('modelos do cenário ausentes',e?.message||e);}
const cache=new Map();
function decode(name){
  let d=cache.get(name);if(d!==undefined)return d;const a=DATA?.[name];
  d=a?{p:b64(a.p,Int16Array),n:b64(a.n,Int8Array),u:b64(a.u,Int16Array),k:b64(a.k,Uint8Array),i:b64(a.i,Uint16Array),s:a.s}:null;cache.set(name,d);return d;
}
// acrescenta a malha a g (respeita a matriz e a cor atuais); false se o modelo não existir
export function addMesh(g,name,{k=1,us=1,vs=1}={}){
  const d=decode(name);if(!d)return false;const f=g.p.length/3,{p,n,u,s}=d,N=p.length/3;
  for(let v=0;v<N;v++){const j=v*3;g.vert(p[j]*s,p[j+1]*s,p[j+2]*s,n[j]/127,n[j+1]/127,n[j+2]/127,u[v*2]/1024*us,u[v*2+1]/1024*vs,d.k[v]/255*1.28*k);}
  for(let q=0;q<d.i.length;q++)g.i.push(f+d.i[q]);return true;
}
