// Esqueleto das árvores (tronco, galhos, raízes e posição das copas). Usado pelo jogo e por blender/env_trees.py (via tree_dump.mjs).
import {makeRng,lerp} from './util.js';
export const SPEC=[ // 0 retorcido em S, 1 inclinado ao vento, 2 alto de copa em camadas, 3 livre; 4 bordo vermelho (acento da cena)
  {h:7.4,r:.34,bend:1.6,pads:8,R:1.95,H:.74,low:.44,hex:0x5f7d5c},{h:6.4,r:.32,bend:2,lean:2.5,pads:7,R:2.05,H:.68,low:.42,hex:0x6f8558},
  {h:10.6,r:.36,bend:.8,pads:10,R:1.95,H:.74,low:.4,hex:0x4d7060},{h:7.4,r:.34,bend:1.6,pads:8,R:1.95,H:.74,low:.44,hex:0x5f7d5c},{h:6,r:.25,bend:.8,pads:8,R:1.85,H:1.2,low:.4,hex:0x8c5442,leaf:2}];
export function treeSkeleton(v){
  const S=SPEC[v],r=makeRng(400+v*31),dir=r.range(0,6.28),lx=Math.cos(dir),lz=Math.sin(dir),phase=r.range(0,6);
  const at=t=>{const y=t*S.h,b=Math.sin(t*5.2+phase)*S.bend*.56*t*(1.25-t*.5),b2=Math.cos(t*4.1+phase*1.7)*S.bend*.3*t,le=(S.lean||0)*Math.pow(t,1.5);return[lx*(b+le)-lz*b2,y*(1-(S.lean?.12*t:0)),lz*(b+le)+lx*b2];};
  const N=14,trunk={p:[],r:[]};for(let i=0;i<=N;i++){const t=i/N*.97;trunk.p.push(at(t));trunk.r.push(S.r*(1-t*.76)*(t<.06?1.55:1));}trunk.p[0][1]=-.5;
  const roots=[];for(let i=0;i<5;i++){const a=i/5*6.28+r.range(-.35,.35),k=r.range(.85,1.25);roots.push({p:[[Math.cos(a)*S.r*.35,.75,Math.sin(a)*S.r*.35],[Math.cos(a)*S.r*1.5*k,.1,Math.sin(a)*S.r*1.5*k],[Math.cos(a+.25)*S.r*3*k,-.28,Math.sin(a+.25)*S.r*3*k]],r:[S.r*.48,S.r*.34,S.r*.08]});}
  const M=S.pads,pads=[],branches=[];
  for(let i=0;i<M;i++){const t=S.low+(1-S.low)*Math.pow(i/(M-1),.86)*.97,a=i*2.4+phase+r.range(-.35,.35),top=i>=M-2,L=top?r.range(.1,.5):lerp(2.8,.85,(t-S.low)/(1-S.low))*r.range(.75,1.15)*(v===2?.92:1),o=at(t),up=r.range(.1,.55),e=[o[0]+Math.cos(a)*L,o[1]+up+(top?.35:0),o[2]+Math.sin(a)*L];
    if(!top){const br=S.r*(1-t*.72)*.5;branches.push({i,p:[o,[o[0]+Math.cos(a+.35)*L*.5,o[1]+up*.1-.12,o[2]+Math.sin(a+.35)*L*.5],[e[0],e[1]-.1,e[2]]],r:[br,br*.72,br*.32]});}
    pads.push({p:e,R:S.R*lerp(1.15,.76,(t-S.low)/(1-S.low))*r.range(.85,1.15),H:S.H*r.range(.88,1.2)*(top?1.1:1)});}
  return{trunk,roots,branches,pads};
}
