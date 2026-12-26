// Estilo pictórico comum a cenário e personagens: luz macia em degradê com leve pincelada e paleta por cena.
import * as THREE from 'three';
const RAMP=`
#ifndef KURO_RAMP
#define KURO_RAMP
float kBrush=0.;// cada material pode deslocar a borda da luz (-1..1) com sua textura de pincel, antes das luzes
float kuroRamp(float d){d+=kBrush*.07;float w=clamp(d*.80+.20,0.,1.);return mix(w*w*(3.-2.*w),smoothstep(.02,.62,d),.45);}// degradê macio, com pouca pincelada na borda
#endif
`;
if(!THREE.ShaderChunk.__kuroStyle){
  THREE.ShaderChunk.__kuroStyle=1;
  for(const k of ['lights_lambert_pars_fragment','lights_physical_pars_fragment']){
    const c=THREE.ShaderChunk[k],a='float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
    THREE.ShaderChunk[k]=RAMP+c.replace(a,'float dotNL = kuroRamp( dot( geometryNormal, directLight.direction ) );');
  }
}
// Paletas: lift = cor das sombras, gain = cor das luzes, sat, con = contraste, exp = exposição, vig = vinheta, acc = quanto o vermelho/laranja resiste à dessaturação
const L=(lift,gain,o={})=>({lift,gain,sat:.86,con:.3,exp:1.05,vig:.34,acc:.6,...o});
export const LOOKS={
  aurora:L([.030,.040,.075],[1.06,.98,.93]),
  dia:L([.012,.042,.046],[1.05,1.02,.90]),
  entardecer:L([.050,.018,.052],[1.12,.97,.80],{sat:.9}),
  noite:L([.008,.028,.062],[.94,1.0,1.08],{sat:.8,exp:1.15}),
  arena:L([.050,.026,.020],[1.10,.95,.80],{sat:.78,con:.38})};
export const WEATHER_LOOK={nevoa:{sat:.88,con:.85},chuva:{sat:.78,con:.95},limpo:{},vento:{}};
export function lookFor(time,weather,kind){const b=LOOKS[kind==='arena'?'arena':time]||LOOKS.dia,w=WEATHER_LOOK[weather]||{};return{...b,sat:b.sat*(w.sat||1),con:b.con*(w.con||1)};}
