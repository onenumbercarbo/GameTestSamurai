// Utilidades compartilhadas: aleatoriedade com semente, matemática e barramento de eventos.
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export const angleDelta=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
export const dampAngle=(a,b,k,dt)=>a+angleDelta(a,b)*(1-Math.exp(-k*dt));
export const dist2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
export function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
export function makeRng(seed){
  let a=(typeof seed==='string'?hashStr(seed):seed)>>>0;
  const next=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
  const base=a;
  return {seed:base,next,range:(x,y)=>x+(y-x)*next(),int:(x,y)=>Math.floor(x+(y-x+1)*next()),pick:arr=>arr[Math.floor(next()*arr.length)],
    chance:p=>next()<p,shuffle:arr=>{const r=arr.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;},
    fork:label=>makeRng((base^hashStr(String(label)))>>>0)};
}
export class Bus{
  constructor(){this.m=new Map();}
  on(e,f){if(!this.m.has(e))this.m.set(e,new Set());this.m.get(e).add(f);return()=>this.m.get(e).delete(f);}
  emit(e,d){const s=this.m.get(e);if(s)for(const f of [...s]){try{f(d);}catch(err){console.error('bus',e,err);}}}
}
