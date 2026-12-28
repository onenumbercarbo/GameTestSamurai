// Luz só dos personagens (preenchimento, recorte e valor mínimo), ligada por fora do char_mat:
// envolve o onBeforeCompile de cada personagem da cena com uniformes da luz do mundo.
import * as THREE from 'three';
export const CL={kFillC:{value:new THREE.Color(.6,.65,.8)},kRimC:{value:new THREE.Color(1,.8,.55)},kFloor:{value:.05}};
export function setCharLight(p){
  const n=p.night,s=p.time==='entardecer'||p.time==='aurora';
  CL.kFillC.value.copy(p.hs).lerp(new THREE.Color(1,.97,.93),.45).multiplyScalar(n?.75:s?1.15:.95);
  CL.kRimC.value.copy(n?p.hs:p.sun).lerp(new THREE.Color(1,1,1),.2).multiplyScalar(n?.7:s?1.5:.9);
  CL.kFloor.value=n?.05:.078;
}
const CODE=`{vec3 kv=normalize(vViewPosition);float knv=clamp(dot(normal,kv),0.,1.);
  float kf=clamp(dot(normal,normalize(vec3(-.45,.55,.7))),0.,1.);// preenchimento vindo de trás da câmera: desenha capa e dobras
  vec3 kalb=diffuseColor.rgb;float kl=dot(kalb,vec3(.25,.6,.15));
  vec3 klift=kalb+vec3(.55,.68,1.)*max(0.,kFloor-kl)*.8;// tecido escuro nunca vira buraco preto
  outgoingLight+=klift*kFillC*(.18+.8*kf*kf);
  vec3 kup=inverseTransformDirection(normal,viewMatrix);
  outgoingLight+=kRimC*(klift*.8+.022)*pow(1.-knv,2.2)*smoothstep(-.35,.45,kup.y)*1.5;}
#include <opaque_fragment>`;
const done=new WeakSet();
export function lightCharacter(mesh){
  const m=mesh.material;if(!m||m.userData.anime||done.has(m))return;done.add(m);
  const before=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.onBeforeCompile=(s,r)=>{before.call(m,s,r);Object.assign(s.uniforms,CL);const f=s.fragmentShader,i=f.lastIndexOf('#include <opaque_fragment>');if(i<0)return;
    s.fragmentShader='uniform vec3 kFillC,kRimC;uniform float kFloor;\n'+f.slice(0,i)+CODE+f.slice(i+'#include <opaque_fragment>'.length);};
  m.customProgramCacheKey=()=>key.call(m)+'+luz';m.needsUpdate=true;
}
