// Material pictórico dos personagens: Lambert em planos largos (rampa de style.js), pincelada larga, luz de recorte e rosto pintado em atlas.
import * as THREE from 'three';
import './style.js';
import {faceAtlas} from './char_face.js';
let det=null;
// R: pinceladas largas em diagonal  G: manchas grandes  B: cerdas compridas (cabelo, palha, metal escovado)
function brush(){if(det)return det;const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const lay=(n,l0,l1,w0,w1,ang,a)=>{x.fillStyle='#808080';x.fillRect(0,0,N,N);for(let i=0;i<n;i++){const X=r()*N,Y=r()*N,l=l0+r()*(l1-l0),w=w0+r()*(w1-w0),g=ang+(r()-.5)*.5,v=r()<.5?0:255;for(const dx of[-N,0,N])for(const dy of[-N,0,N]){if(X+dx<-l||X+dx>N+l||Y+dy<-l||Y+dy>N+l)continue;x.save();x.translate(X+dx,Y+dy);x.rotate(g);x.globalAlpha=a*(.5+.5*((i*37%10)/10));x.fillStyle=`rgb(${v},${v},${v})`;x.beginPath();x.moveTo(-l/2,-w*.3);x.lineTo(-l*.1,-w/2);x.lineTo(l/2,-w*.22);x.lineTo(l*.42,w*.36);x.lineTo(-l*.2,w/2);x.closePath();x.fill();x.restore();}}return x.getImageData(0,0,N,N).data;};
  const A=lay(150,60,150,14,40,-.7,.34).slice(),B=lay(46,120,220,60,120,-.5,.30).slice(),C=lay(260,120,240,2,7,Math.PI/2,.45).slice();const im=x.createImageData(N,N);for(let i=0;i<N*N;i++){im.data[i*4]=A[i*4];im.data[i*4+1]=B[i*4];im.data[i*4+2]=C[i*4];im.data[i*4+3]=255;}x.putImageData(im,0,0);
  det=new THREE.CanvasTexture(c);det.wrapS=det.wrapT=THREE.RepeatWrapping;det.anisotropy=4;det.colorSpace=THREE.NoColorSpace;return det;}
// tecido pintado, compartilhado: R pinceladas largas e macias, G trama fina
let cloth=null;
function fabric(){if(cloth)return cloth;const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});let s=23;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  x.fillStyle='#808080';x.fillRect(0,0,N,N);x.lineCap='round';for(let i=0;i<150;i++){const X=r()*N,Y=r()*N,l=30+r()*80,a=Math.PI/2+(r()-.5)*.9,w=8+r()*26,v=r()<.5?40:215;for(const dx of[-N,0,N])for(const dy of[-N,0,N]){if(X+dx<-l-w||X+dx>N+l+w||Y+dy<-l-w||Y+dy>N+l+w)continue;x.strokeStyle=`rgba(${v},${v},${v},.13)`;for(let k=0;k<3;k++){x.lineWidth=w*(1-k*.3);x.beginPath();x.moveTo(X+dx,Y+dy);x.quadraticCurveTo(X+dx+Math.cos(a)*l*.5+8,Y+dy+Math.sin(a)*l*.5,X+dx+Math.cos(a)*l,Y+dy+Math.sin(a)*l);x.stroke();}}}
  const im=x.getImageData(0,0,N,N),d=im.data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4;d[k+1]=128+((i&3)<2?14:-14)*((j&3)<2?1:.3)+(r()-.5)*50;}x.putImageData(im,0,0);
  cloth=new THREE.CanvasTexture(c);cloth.wrapS=cloth.wrapT=THREE.RepeatWrapping;cloth.anisotropy=4;cloth.colorSpace=THREE.NoColorSpace;return cloth;}
export function charMaterial(){
  const U={uDet:{value:brush()},uFace:{value:faceAtlas()},uFlash:{value:new THREE.Vector4(1,1,1,0)},uGlow:{value:new THREE.Vector4(1,.3,.1,0)},uOp:{value:1},uDis:{value:0},uSky:{value:new THREE.Color(.5,.6,.7)},uWarm:{value:new THREE.Color(1,.8,.55)},uEmb:{value:1},uSoft:{value:0},uRim:{value:1},uLegRim:{value:1},uCloth:{value:fabric()}};
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.userData.U=U;const cut={v:false};
  // o descarte só entra no programa durante dissolução ou transparência
  Object.defineProperty(m,'kuroCut',{get:()=>cut.v,set:b=>{if(cut.v!==b){cut.v=b;m.defines=b?{KCUT:1}:{};m.needsUpdate=true;}}});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    // autossombra suave só nos personagens novos: mais afastamento pela normal e sombra atenuada (vale para o chunk do cenário ou o do three)
    s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>',THREE.ShaderChunk.shadowmap_vertex.replace('directionalLightShadows[ i ].shadowNormalBias','( directionalLightShadows[ i ].shadowNormalBias + .05 * uSoft )'));
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\(\s*directionalShadowMap\[[^\]]*\][^()]*\)/g,'mix(1.0,$&,1.0-.42*uSoft)'));
    s.vertexShader='uniform float uSoft;attribute vec4 amat;attribute float aleg;varying vec4 vM;varying vec2 vD;varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=amat;vD=uv;vR=position;').replace('#include <project_vertex>',`#include <project_vertex>
// perna sob o tecido: 9 cm mais funda, sem sair do lugar na tela (mãos, faixa e contorno não mudam)
if(aleg>0.){vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.+aleg*.09*length(modelMatrix[0].xyz)/max(.5,length(mvPosition.xyz))),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`);
    s.fragmentShader='varying vec4 vM;varying vec2 vD;varying vec3 vR;uniform sampler2D uDet,uFace;uniform vec4 uFlash,uGlow;uniform float uOp,uDis,uEmb,uSoft;uniform sampler2D uCloth;uniform vec3 uSky,uWarm;uniform float uRim,uLegRim;float kMetal,kEdge,kK;vec3 kT;\n'+
    s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
kEdge=0.;kT=texture2D(uDet,vec2(vR.x+vR.z*.8,vR.y)*.95).rgb;
#ifdef KCUT
if(uOp<.995){float b=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(b>uOp)discard;}
if(uDis>.001){float g=kT.g*.7+texture2D(uDet,vR.zy*2.3).r*.35;float q=uDis*1.25-.1+(vR.y-.9)*.12;if(g<q)discard;kEdge=smoothstep(.09,.0,g-q);}
#endif
kK=floor(vM.z*255./25.+.5);kMetal=vM.y;float br=kT.r-.5;
if(kK>6.5){vec4 f=texture2D(uFace,vD);diffuseColor.rgb=mix(diffuseColor.rgb,f.rgb*f.rgb,f.a);br*=.4;}
else if(kK>3.5&&kK<5.5){br=(texture2D(uDet,vec2(vD.x*2.2,vD.y*.55)).b-.5)*1.5;}
else if(kK>2.5&&kK<3.5)br=(texture2D(uDet,vec2(vD.y*.9,vD.x*.6)).b-.5)*.9;
else if(kK<.5)br*=.45;
diffuseColor.rgb*=1.+br*.34*(1.-.45*uSoft)+(kT.g-.5)*.22*(1.-.4*uSoft);
if(uSoft>.5&&kK>.5&&kK<1.5){vec2 q=vec2(vR.x+vR.z*.75,vR.y+vR.z*.2);vec3 f=texture2D(uCloth,q*1.9).rgb;diffuseColor.rgb*=1.+(f.r-.5)*.55+(f.g-.5)*.10;}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 fx=dFdx(vViewPosition),fy=dFdy(vViewPosition),fn=cross(fx,fy);float fl=dot(fn,fn);if(fl>1e-20){fn*=inversesqrt(fl);if(dot(fn,normal)<0.)fn=-fn;normal=normalize(mix(normal,fn,(kK>6.5?.25:kK<.5?.42:.62)*(1.-uSoft)));}}
br*=1.-.55*uSoft;
if(uSoft>.5){if(kK<.5||kK>6.5)normal=normalize(mix(normal,normalize(vViewPosition),.22));}
kBrush=br*1.5+(kT.g-.5)*.8;`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vM.w*6.*uEmb;')
    .replace('#include <opaque_fragment>',`vec3 vv=normalize(vViewPosition);float nv=saturate(dot(normal,vv));vec3 wn=inverseTransformDirection(normal,viewMatrix);
if(kMetal>.05){vec3 wr=inverseTransformDirection(reflect(-vv,normal),viewMatrix);float h=smoothstep(.08,.20,wr.y+kBrush*.10)*.65+smoothstep(.58,.70,wr.y+kBrush*.10)*1.25;outgoingLight=outgoingLight*(1.-.38*kMetal)+(uSky*.70+uWarm*.55)*diffuseColor.rgb*h*kMetal*1.75;}
float ed=1.-nv+kBrush*.05,sd=.5;
#if NUM_DIR_LIGHTS > 0
sd=smoothstep(-.30,.40,dot(normal,directionalLights[0].direction));
#endif
float rm=smoothstep(mix(.54,.40,uSoft),mix(.70,.84,uSoft),ed)*(.38+.62*smoothstep(-.40,.35,wn.y));outgoingLight+=mix(uSky*.46,uWarm*1.32,sd)*rm*uRim*mix(uLegRim,1.,smoothstep(.55,1.05,vR.y))*(.36+.64*diffuseColor.rgb)*(kK>6.5?.42:(kK>3.5&&kK<4.5?.32:1.));
outgoingLight+=uGlow.rgb*uGlow.a*(smoothstep(.50,.72,ed)*1.3+.05);outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a*(.12+.80*smoothstep(.35,.7,1.-nv)));
if(uSoft>.5){
if(kK>3.5&&kK<4.5){float st=texture2D(uDet,vec2(vD.x*3.1,vD.y*.35)).b;float h=exp(-pow((wn.y-.42+(st-.5)*.22)/.24,2.));outgoingLight+=(uSky*.08+uWarm*.05)*h*(.55+.8*st);}
else outgoingLight*=mix(kK>.5&&kK<1.5?vec3(.88,1.00,1.08):vec3(.94,1.00,1.02),vec3(1.04,1.01,.94),sd);}
outgoingLight+=vec3(1.6,.42,.12)*kEdge*1.6;
#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'kuro-char6'+(cut.v?'c':'');return m;
}
