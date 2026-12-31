import {touchTex} from './char_asset.js';
// Material pictórico dos personagens: Lambert em planos largos (rampa de style.js), pincelada larga, luz de recorte e rosto pintado em atlas.
import * as THREE from 'three';
import './style.js';
let det=null,white=null,flat=null;
const solid=(r,g,b)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t;};
// R: pinceladas largas em diagonal  G: manchas grandes  B: cerdas compridas (cabelo, palha, metal escovado)
function brush(){if(det)return det;const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const lay=(n,l0,l1,w0,w1,ang,a)=>{x.fillStyle='#808080';x.fillRect(0,0,N,N);for(let i=0;i<n;i++){const X=r()*N,Y=r()*N,l=l0+r()*(l1-l0),w=w0+r()*(w1-w0),g=ang+(r()-.5)*.5,v=r()<.5?0:255;for(const dx of[-N,0,N])for(const dy of[-N,0,N]){if(X+dx<-l||X+dx>N+l||Y+dy<-l||Y+dy>N+l)continue;x.save();x.translate(X+dx,Y+dy);x.rotate(g);x.globalAlpha=a*(.5+.5*((i*37%10)/10));x.fillStyle=`rgb(${v},${v},${v})`;x.beginPath();x.moveTo(-l/2,-w*.3);x.lineTo(-l*.1,-w/2);x.lineTo(l/2,-w*.22);x.lineTo(l*.42,w*.36);x.lineTo(-l*.2,w/2);x.closePath();x.fill();x.restore();}}return x.getImageData(0,0,N,N).data;};
  const A=lay(150,60,150,14,40,-.7,.34).slice(),B=lay(46,120,220,60,120,-.5,.30).slice(),C=lay(260,120,240,2,7,Math.PI/2,.45).slice();const im=x.createImageData(N,N);for(let i=0;i<N*N;i++){im.data[i*4]=A[i*4];im.data[i*4+1]=B[i*4];im.data[i*4+2]=C[i*4];im.data[i*4+3]=255;}x.putImageData(im,0,0);
  det=new THREE.CanvasTexture(c);det.wrapS=det.wrapT=THREE.RepeatWrapping;det.anisotropy=8;det.colorSpace=THREE.NoColorSpace;return det;}
// tecido pintado, compartilhado: R pinceladas largas e macias, G trama fina
let cloth=null;
function fabric(){if(cloth)return cloth;const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});let s=23;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  x.fillStyle='#808080';x.fillRect(0,0,N,N);x.lineCap='round';for(let i=0;i<150;i++){const X=r()*N,Y=r()*N,l=30+r()*80,a=Math.PI/2+(r()-.5)*.9,w=8+r()*26,v=r()<.5?40:215;for(const dx of[-N,0,N])for(const dy of[-N,0,N]){if(X+dx<-l-w||X+dx>N+l+w||Y+dy<-l-w||Y+dy>N+l+w)continue;x.strokeStyle=`rgba(${v},${v},${v},.13)`;for(let k=0;k<3;k++){x.lineWidth=w*(1-k*.3);x.beginPath();x.moveTo(X+dx,Y+dy);x.quadraticCurveTo(X+dx+Math.cos(a)*l*.5+8,Y+dy+Math.sin(a)*l*.5,X+dx+Math.cos(a)*l,Y+dy+Math.sin(a)*l);x.stroke();}}}
  const im=x.getImageData(0,0,N,N),d=im.data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4;d[k+1]=128+((i&3)<2?14:-14)*((j&3)<2?1:.3)+(r()-.5)*50;}x.putImageData(im,0,0);
  cloth=new THREE.CanvasTexture(c);cloth.wrapS=cloth.wrapT=THREE.RepeatWrapping;cloth.anisotropy=8;cloth.colorSpace=THREE.NoColorSpace;return cloth;}
export function charMaterial(){
  const U={uDet:{value:brush()},uFlash:{value:new THREE.Vector4(1,1,1,0)},uGlow:{value:new THREE.Vector4(1,.3,.1,0)},uOp:{value:1},uDis:{value:0},uSky:{value:new THREE.Color(.5,.6,.7)},uMap:{value:white||(white=solid(255,255,255))},uNor:{value:flat||(flat=solid(128,128,255))},uBlink:{value:0},uExpr:{value:0},uWarm:{value:new THREE.Color(1,.8,.55)},uEmb:{value:1},uSoft:{value:0},uRim:{value:1},uLegRim:{value:1},uCloth:{value:fabric()}};
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.userData.U=U;m.alphaToCoverage=true;const cut={v:false};
  // o descarte só entra no programa durante dissolução ou transparência
  Object.defineProperty(m,'kuroCut',{get:()=>cut.v,set:b=>{if(cut.v!==b){cut.v=b;m.defines=b?{KCUT:1}:{};m.needsUpdate=true;}}});
  // corpos novos: cada geometria diz qual atlas usar; piscar em ritmo próprio
  const seed=Math.random()*5;
  // expressão de luta: a mão da arma se mexendo depressa em relação ao peito semicerra os olhos e tensiona a boca
  // (obj.userData.expr, de 0 a 1, permite comandar de fora)
  const st={t:0,p:new THREE.Vector3(),e:0},q1=new THREE.Vector3(),q2=new THREE.Vector3();
  const expr=obj=>{const bn=obj?.skeleton?.bones;if(!bn)return 0;const now=performance.now()*.001,dt=now-st.t;
    if(dt>.012){q1.setFromMatrixPosition(bn[12].matrixWorld).sub(q2.setFromMatrixPosition(bn[2].matrixWorld));const sp=dt<.2?q1.distanceTo(st.p)/dt:0;st.p.copy(q1);st.t=now;st.e=Math.max(st.e-dt*2.2,sp>4.2?1:0);}
    return obj.userData.expr??st.e;};
  m.onBeforeRender=(r,sc,cam,geo,obj)=>{const t=geo.userData.tex;if(t)touchTex(t);U.uMap.value=t?t.map:white;U.uNor.value=t?t.nor:flat;
    const q=(performance.now()*.001+seed)%(3.6+seed*.4);const e=t?expr(obj):0;U.uExpr.value=0;/*boca de esforço desligada: sem interior, abria um buraco*/U.uBlink.value=window.__blink??Math.max(t&&q<.16?Math.sin(q/.16*Math.PI):0,e*.34);m.uniformsNeedUpdate=true;};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    // autossombra suave só nos personagens novos: mais afastamento pela normal e sombra atenuada (vale para o chunk do cenário ou o do three)
    s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>',THREE.ShaderChunk.shadowmap_vertex.replace('directionalLightShadows[ i ].shadowNormalBias','( directionalLightShadows[ i ].shadowNormalBias + .05 * uSoft )'));
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\(\s*directionalShadowMap\[[^\]]*\][^()]*\)/g,'mix(1.0,$&,1.0-.42*uSoft)'));
    s.vertexShader='uniform float uSoft,uBlink,uExpr;attribute vec3 ablink,aex;attribute vec4 amat;attribute float aleg;varying vec4 vM;varying vec2 vD;varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=amat;vD=uv;vR=position;transformed+=(ablink*uBlink+aex*uExpr)*(127./4000.);if(amat.x<.08&&amat.w>0.)transformed+=normalize(objectNormal)*.026*smoothstep(5.,15.,length((modelViewMatrix*vec4(position,1.)).xyz));/*brasa dos olhos engrossa de longe*/').replace('#include <project_vertex>',`#include <project_vertex>
// perna sob o tecido: 9 cm mais funda, sem sair do lugar na tela (mãos, faixa e contorno não mudam)
if(aleg>0.){vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.+aleg*.09*length(modelMatrix[0].xyz)/max(.5,length(mvPosition.xyz))),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`);
    s.fragmentShader='varying vec4 vM;varying vec2 vD;varying vec3 vR;uniform sampler2D uDet;uniform vec4 uFlash,uGlow;uniform float uOp,uDis,uEmb,uSoft;uniform sampler2D uCloth,uMap,uNor;uniform vec3 uSky,uWarm;uniform float uRim,uLegRim;float kMetal,kEdge,kK;vec3 kT,kGN;\n'+
    s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
kEdge=0.;kT=texture2D(uDet,vec2(vR.x+vR.z*.8,vR.y)*.95).rgb;
#ifdef KCUT
if(uOp<.995){float b=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(b>uOp)discard;}
if(uDis>.001){float g=kT.g*.7+texture2D(uDet,vR.zy*2.3).r*.35;float q=uDis*1.25-.1+(vR.y-.9)*.12;if(g<q)discard;kEdge=smoothstep(.09,.0,g-q);}
#endif
kK=floor(vM.z*255./25.+.5);kMetal=vM.y;float br=kT.r-.5;
if(kK>7.5){vec4 kA=texture2D(uMap,vD);// cabelo: recorte limpo; a borda suaviza com alphaToCoverage (sempre há MSAA: tela ou alvo do pós)
float ka=clamp((kA.a-(kK>9.5?.5:.42))/max(fwidth(kA.a),.001)+.5,0.,1.);if(ka<.1)discard;diffuseColor.a*=ka;diffuseColor.rgb*=kA.rgb;br=0.;kT.g=.5;}
else if(kK>3.5&&kK<5.5){br=(texture2D(uDet,vec2(vD.x*2.2,vD.y*.55)).b-.5)*1.5;}
else if(kK>2.5&&kK<3.5)br=(texture2D(uDet,vec2(vD.y*.9,vD.x*.6)).b-.5)*.9;
else if(kK<.5)br*=.45;
diffuseColor.rgb*=1.+br*.34*(1.-.45*uSoft)+(kT.g-.5)*.22*(1.-.4*uSoft);
if(uSoft>.5&&kK>.5&&kK<1.5){vec2 q=vec2(vR.x+vR.z*.75,vR.y+vR.z*.2);vec3 f=texture2D(uCloth,q*1.9).rgb;diffuseColor.rgb*=1.+(f.r-.5)*.55+(f.g-.5)*.10;}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
kGN=normal;
{vec3 fx=dFdx(vViewPosition),fy=dFdy(vViewPosition),fn=cross(fx,fy);float fl=dot(fn,fn);if(fl>1e-20){fn*=inversesqrt(fl);if(dot(fn,normal)<0.)fn=-fn;normal=normalize(mix(normal,fn,(kK>6.5?.25:kK<.5?.42:.62)*(1.-uSoft)));}}
br*=1.-.55*uSoft;
if(kK>7.5){vec3 nm=texture2D(uNor,vD).xyz*2.-1.;nm.xy*=faceDirection*.7;vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vD),s1=dFdy(vD);vec3 q1p=cross(q1,normal),q0p=cross(normal,q0);vec3 tt=q1p*s0.x+q0p*s1.x,bt=q1p*s0.y+q0p*s1.y;float dt=max(dot(tt,tt),dot(bt,bt));float sc=dt==0.?0.:inversesqrt(dt);normal=normalize(tt*(nm.x*sc)+bt*(nm.y*sc)+normal*nm.z);}
if(uSoft>.5){if(kK<.5||(kK>6.5&&kK<7.5))normal=normalize(mix(normal,normalize(vViewPosition),.22));}
kBrush=br*1.5+(kT.g-.5)*.8;`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vM.w*6.*uEmb;')
    .replace('#include <opaque_fragment>',`vec3 vv=normalize(vViewPosition);if(kK<7.5)kGN=normal;float nv=saturate(dot(kGN,vv));vec3 wn=inverseTransformDirection(kGN,viewMatrix);
if(kMetal>.05){vec3 wr=inverseTransformDirection(reflect(-vv,normal),viewMatrix);float h=smoothstep(.06,.20,wr.y+kBrush*.10)*.62+smoothstep(.54,.68,wr.y+kBrush*.10)*1.28;float spm=0.;
#if NUM_DIR_LIGHTS > 0
spm=pow(max(0.,dot(normal,normalize(vv+directionalLights[0].direction))),28.)*1.35;
#endif
outgoingLight=outgoingLight*(1.-.38*kMetal)+(uSky*.70+uWarm*.58)*diffuseColor.rgb*h*kMetal*1.75+(uWarm*.85+.25)*spm*kMetal;}
float ed=1.-nv+(kK>7.5?0.:kBrush*.05),sd=.5;
#if NUM_DIR_LIGHTS > 0
sd=smoothstep(-.30,.40,dot(kGN,directionalLights[0].direction));
#endif
float rm=smoothstep(mix(.54,.40,uSoft),mix(.70,.84,uSoft),ed)*(.38+.62*smoothstep(-.40,.35,wn.y));outgoingLight+=mix(uSky*.46,uWarm*1.32,sd)*rm*uRim*mix(uLegRim,1.,smoothstep(.55,1.05,vR.y))*(.36+.64*diffuseColor.rgb)*(kK>8.5&&kK<9.5?.28:(kK>9.5?.22:(kK>7.5?.40:(kK>6.5&&kK<7.5?.42:(kK>3.5&&kK<4.5?.32:1.)))));
if(kK>.5&&kK<2.5&&kMetal<.1){outgoingLight+=pow(1.-nv,3.)*(.04+.06*sd)*diffuseColor.rgb;}
outgoingLight+=uGlow.rgb*uGlow.a*(smoothstep(.50,.72,ed)*1.3+.05);outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a*(.12+.80*smoothstep(.35,.7,1.-nv)));
if(uSoft>.5){
if(kK>3.5&&kK<4.5){float st=texture2D(uDet,vec2(vD.x*3.1,vD.y*.35)).b;float h=exp(-pow((wn.y-.42+(st-.5)*.22)/.24,2.));outgoingLight+=(uSky*.08+uWarm*.05)*h*(.55+.8*st);}
else outgoingLight*=mix(kK>.5&&kK<1.5?vec3(.88,1.00,1.08):vec3(.94,1.00,1.02),vec3(1.04,1.01,.94),sd);}
// pele: tira o amarelo-limão da luz quente; olho: não apaga na sombra
if(kK>8.5&&kK<9.5){outgoingLight*=vec3(.90,.95,1.08);outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.3,.55,.15))),.17);if(vM.x<.42)outgoingLight=max(outgoingLight,diffuseColor.rgb*.55);}
outgoingLight+=vec3(1.6,.42,.12)*kEdge*1.6;
#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'kuro-char9'+(cut.v?'c':'');return m;
}
