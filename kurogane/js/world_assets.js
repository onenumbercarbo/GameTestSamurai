// Assets do cenário feitos no Blender (blender/env_*.py): atlas de folhagem. Se faltar, o jogo usa a pintura em canvas antiga.
async function pixels(url){
  if(typeof document==='undefined'||typeof createImageBitmap==='undefined')return null;
  try{const r=await fetch(url);if(!r.ok)return null;const b=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
    const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);return x.getImageData(0,0,b.width,b.height);}
  catch(e){console.warn('asset',url.href,e);return null;}
}
const atlas=await pixels(new URL('../assets/tex/env_foliage.webp',import.meta.url));
export const FOLIAGE_LAYERS=[0,1,2,3,4,5,6,7];
// copia a célula i (4x4, 256 px) para a camada i do atlas de flora (RGBA, 256x256); pixels vazios recebem a cor média, sem franja
export function foliageInto(out){
  if(!atlas||atlas.width!==1024)return false;const S=256,d=atlas.data;
  for(const L of FOLIAGE_LAYERS){const cx=(L%4)*S,cy=(L/4|0)*S,o=L*S*S*4;let r=0,g=0,b=0,n=0;
    for(let y=0;y<S;y++)out.set(d.subarray(((cy+y)*1024+cx)*4,((cy+y)*1024+cx+S)*4),o+y*S*4);
    for(let i=o;i<o+S*S*4;i+=4)if(out[i+3]>200){r+=out[i];g+=out[i+1];b+=out[i+2];n++;}n||=1;
    for(let i=o;i<o+S*S*4;i+=4)if(out[i+3]<40){out[i]=r/n*.9;out[i+1]=g/n*.9;out[i+2]=b/n*.9;}}
  return true;
}
// chão pintado (blender/env_ground.py): duas texturas em camadas 0 relva, 1 terra, 2 lajes, 3 folhas
const gA=await pixels(new URL('../assets/tex/env_ground.webp',import.meta.url)),gB=await pixels(new URL('../assets/tex/env_ground_n.webp',import.meta.url));
export function groundData(half){const S=half?256:512,cut=im=>{const out=new Uint8Array(S*S*4*4),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=c.height=S*2;
    if(im){const s=document.createElement('canvas');s.width=im.width;s.height=im.height;s.getContext('2d').putImageData(im,0,0);x.drawImage(s,0,0,S*2,S*2);}else{x.fillStyle='rgb(128,128,128)';x.fillRect(0,0,S*2,S*2);}
    for(let i=0;i<4;i++)out.set(x.getImageData((i%2)*S,(i>>1)*S,S,S).data,i*S*S*4);return out;};
  const n=cut(gB);if(!gB)for(let i=2;i<n.length;i+=4)n[i]=100;return{S,a:cut(gA),n};}
