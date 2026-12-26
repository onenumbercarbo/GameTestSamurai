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
