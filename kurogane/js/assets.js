// Leitor comum dos modelos gerados (blender/*.py -> js/assets/<nome>.js, um `export default {…}`).
// loadMesh(nome) -> Promise<dados|null>; preload(lista,onProgress); getMesh(nome) -> dados já carregados ou null (usa o modelo antigo).
const cache=new Map(),pending=new Map();
export const CHAR_ASSETS=['char_ren','char_bandido','char_base',...['lanceiro','arqueiro','bruto','capitao','goro','aldeao','aluno','monge'].map(k=>'char_'+k)];
export function loadMesh(nome){
  if(cache.has(nome))return Promise.resolve(cache.get(nome));
  let p=pending.get(nome);
  if(!p){p=import(`./assets/${nome}.js`).then(m=>{cache.set(nome,m.default);return m.default;},e=>{console.warn('modelo ausente: '+nome,e?.message||e);return null;});pending.set(nome,p);}
  return p;
}
export const getMesh=nome=>cache.get(nome)||null;
export async function preload(lista,onProgress){let n=0;await Promise.all(lista.map(async nome=>{await loadMesh(nome);onProgress?.(++n/lista.length,nome);}));}
export const preloadAll=onProgress=>preload(CHAR_ASSETS,onProgress);
// base64 -> array tipado
export function b64(s,T=Uint8Array){const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return T===Uint8Array?u:new T(u.buffer,0,u.length/T.BYTES_PER_ELEMENT);}
