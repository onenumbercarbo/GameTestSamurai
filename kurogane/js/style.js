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
// Paletas por hora: shade = tom das sombras (frio), light = tom das luzes (quente), lift = piso das sombras
const L=(shade,light,o={})=>({shade,light,lift:[.004,.008,.022],sat:1.04,con:.22,exp:1.12,vig:.24,acc:.3,...o});
export const LOOKS={
  aurora:L([.95,.96,1.08],[1.05,.99,.97],{lift:[.014,.010,.028]}),
  dia:L([.93,.99,1.08],[1.03,1.0,.955],{exp:1.1}),
  entardecer:L([.93,.98,1.09],[1.06,1.0,.91],{lift:[.008,.012,.022],exp:1.34,con:.2,sat:1.1,vig:.2}),
  noite:L([.86,.97,1.16],[.95,1.0,1.08],{lift:[.012,.022,.048],sat:.92,exp:1.58,con:.14}),
  arena:L([.95,.92,1.06],[1.09,.97,.88],{sat:.95,con:.3})};
export const WEATHER_LOOK={nevoa:{sat:.84,con:.9},chuva:{sat:.78,con:.96},limpo:{},vento:{}};
export function lookFor(time,weather,kind){const b=LOOKS[kind==='arena'?'arena':time]||LOOKS.dia,w=WEATHER_LOOK[weather]||{};return{...b,sat:b.sat*(w.sat||1),con:b.con*(w.con||1)};}
