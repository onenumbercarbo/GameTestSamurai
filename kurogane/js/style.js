// Estilo pictórico comum a cenário e personagens: luz macia em degradê com leve pincelada e paleta por cena.
import * as THREE from 'three';
const RAMP=`
#ifndef KURO_RAMP
#define KURO_RAMP
float kBrush=0.;// cada material pode deslocar a borda da luz (-1..1) com sua textura de pincel, antes das luzes
float kuroRamp(float d){d+=kBrush*.055;float w=clamp(d*.84+.16,0.,1.);return mix(w*w*(3.-2.*w),smoothstep(.04,.54,d),.58);}// degradê limpo em planos estilizados (estilo Sifu)
#endif
`;
if(!THREE.ShaderChunk.__kuroStyle){
  THREE.ShaderChunk.__kuroStyle=1;
  for(const k of ['lights_lambert_pars_fragment','lights_physical_pars_fragment']){
    const c=THREE.ShaderChunk[k],a='float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
    THREE.ShaderChunk[k]=RAMP+c.replace(a,'float dotNL = kuroRamp( dot( geometryNormal, directLight.direction ) );');
  }
}
// Paletas: lift = cor das sombras (verde-azulado/oliva frio), gain = cor das luzes (âmbar-dourado quente)
const L=(lift,gain,o={})=>({lift,gain,sat:.88,con:.36,exp:1.06,vig:.36,acc:.65,...o});
export const LOOKS={
  aurora:L([.018,.042,.058],[1.08,1.00,.86]),
  dia:L([.010,.048,.044],[1.08,1.03,.84]),
  entardecer:L([.028,.034,.042],[1.14,.99,.76],{sat:.92}),
  noite:L([.006,.036,.054],[.92,1.04,1.02],{sat:.82,exp:1.18}),
  arena:L([.026,.038,.030],[1.14,.98,.74],{sat:.82,con:.42})};
export const WEATHER_LOOK={nevoa:{sat:.88,con:.88},chuva:{sat:.80,con:.96},limpo:{},vento:{}};
export function lookFor(time,weather,kind){const b=LOOKS[kind==='arena'?'arena':time]||LOOKS.dia,w=WEATHER_LOOK[weather]||{};return{...b,sat:b.sat*(w.sat||1),con:b.con*(w.con||1)};}
