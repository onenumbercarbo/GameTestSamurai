// Personagens em estilo anime: dois tons com corte nítido, sombra de matiz deslocado, luz de recorte fina,
// rosto em atlas próprio (expressões e olhar) e contorno em casco invertido no mesmo esqueleto.
import * as THREE from 'three';
import {CL} from './world_charlight.js';
import {YK_VERT,YK_SKIN,YK_FRAG,YK_MASK} from './char_yokai.js';
let white=null;
const solid=()=>{if(!white){white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;}return white;};

// yk: estilo yokai (char_yokai.js) ou null; yk.alma = o homem que aparece por um instante (névoa nas pernas, sem pele cinza)
export function animeMaterial(touch,yk){
  const U={uMap:{value:solid()},uFlash:{value:new THREE.Vector4(1,1,1,0)},uGlow:{value:new THREE.Vector4(1,.3,.1,0)},uOp:{value:1},uDis:{value:0},uSky:{value:new THREE.Color(.5,.6,.7)},uWarm:{value:new THREE.Color(1,.8,.55)},uEmb:{value:1},
    uRim:{value:1},uSoft:{value:1},uLegRim:{value:1},uHead:{value:new THREE.Vector3(0,1.6,0)},uM:{value:new Float32Array(7)},...CL};
  if(yk){U.uYk={value:new THREE.Vector4(0,0,0,0)};U.uYkC={value:new THREE.Vector4(yk.knee??.5,yk.hem??.62,yk.mask||0,yk.side||1)};U.uYkF={value:new THREE.Color(.1,.72,.92)};U.uGh={value:new THREE.Vector2(1,yk.alma?.90:1)};U.uRobe={value:new THREE.Vector4(...(yk.robe||[0,0,0,0]))};}
  const yd=yk?{YOKAI:yk.alma?2:1}:{},seed=Math.random()*40;
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.userData.U=U;m.userData.anime=1;m.alphaToCoverage=true;
  const cut={v:false};
  Object.defineProperty(m,'kuroCut',{get:()=>cut.v,set:b=>{if(cut.v!==b){cut.v=b;m.defines=b?{KCUT:1,...yd}:{...yd};m.needsUpdate=true;}}});
  m.defines={...yd};
  m.onBeforeRender=(r,sc,cam,geo,obj)=>{const t=geo.userData.tex;if(t)touch(t);U.uMap.value=t?t.map:solid();
    if(yk)U.uYk.value.x=performance.now()*.001%600+seed;const b=obj.skeleton?.bones[4];if(b)U.uHead.value.setFromMatrixPosition(b.matrixWorld);m.uniformsNeedUpdate=true;};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    const pre=MORPHGLSL+(yk?YK_VERT:'')+`attribute vec4 amat;attribute float aleg;uniform vec3 uHead;varying vec4 vM;varying vec2 vD;varying vec3 vR;
`;
    s.vertexShader=pre+s.vertexShader
      // a pele e o rosto amostram a sombra mais longe (sem manchas do próprio cabelo); o cenário continua sombreando
      // rosto e cabelo: a sombra do cenário é amostrada num ponto só acima da cabeça (valor médio, sem granulado)
      .replace('#include <shadowmap_vertex>',THREE.ShaderChunk.shadowmap_vertex.replace('shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );',
        'shadowWorldPosition = amat.x>.98 ? vec4( uHead + vec3(0.,.30,0.), 1. ) : worldPosition + vec4( shadowWorldNormal * ( directionalLightShadows[ i ].shadowNormalBias + (amat.z*10.2>8.5?.26:.07) ), 0 );'))
      .replace('#include <begin_vertex>',`#include <begin_vertex>
vM=amat;vD=uv;vR=position;
${MORPHADD}
#ifdef YOKAI
${YK_SKIN}#endif
`)
      .replace('#include <project_vertex>',`#include <project_vertex>
if(aleg>0.){vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.+aleg*.09*length(modelMatrix[0].xyz)/max(.5,length(mvPosition.xyz))),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`);
    s.fragmentShader=`varying vec4 vM;varying vec2 vD;varying vec3 vR;uniform sampler2D uMap;uniform vec4 uFlash,uGlow;uniform float uOp,uDis,uEmb,uRim,kFloor;uniform vec3 uSky,uWarm,kFillC,kRimC;
`+(yk?YK_FRAG:'')+s.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
    .replace('#include <color_fragment>',`#include <color_fragment>
float kK=floor(vM.z*255./25.+.5),kEdge=0.;
#ifdef KCUT
if(uOp<.995){float b=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(b>uOp)discard;}
#ifndef YOKAI
if(uDis>.001){vec3 h=floor(vR*38.);float g=fract(sin(dot(h,vec3(12.9898,78.233,37.719)))*43758.5453)*.55+vR.y*.25;float q=uDis*1.2-.1;if(g<q)discard;kEdge=smoothstep(.07,0.,g-q);}
#endif
#endif
bool hd=vM.x>.98;
float ykM=0.,ykE=0.,ykI=0.;
#ifdef YOKAI
ykM=ykCut(vR,YOKAI==2||hd||kK==9.||kK==10.,kK==10.||kK==4.,uDis,ykE,ykI);
if(vYk>.5&&vYk<1.5){float n=ykN(vec3(vD.x*4.+vR.x*9.,vD.y*5.-uYk.x*5.,vR.z*9.));if(n<vD.y*.92-.08||max(uYk.y,uDis)>.45)discard;}
#endif
if(kK>7.5||(hd&&kK==2.)){vec4 t=texture2D(uMap,vD);
  float a=clamp((t.a-.5)/max(fwidth(t.a),.001)+.5,0.,1.);if(a<.1)discard;diffuseColor.a*=a;
  diffuseColor.rgb*=t.rgb;}`)
    .replace('#include <opaque_fragment>',`{
vec3 alb=diffuseColor.rgb,V=normalize(vViewPosition),N=normal;
if(hd&&!gl_FrontFacing)N=-N;   // fitas de cabelo vistas por trás mantêm a normal da cabeça
bool skin=kK==9.||(kK<.5),hair=kK==10.||kK==4.,fc=false,metal=vM.y>.2;
vec3 sun=vec3(0.),amb=ambientLightColor;float lit=1.;
#if NUM_HEMI_LIGHTS > 0
amb+=getHemisphereLightIrradiance(hemisphereLights[0],normalize(mix(hemisphereLights[0].direction,N,.25)));
#endif
#if NUM_DIR_LIGHTS > 0
sun=directionalLights[0].color;
{float d=dot(N,directionalLights[0].direction)-(skin||fc?-.06:.04),w=max(fwidth(d),.012);lit=smoothstep(-w,w,d);

lit*=hd?mix(.2,1.,smoothstep(.2,.8,getShadowMask())):smoothstep(.35,.65,getShadowMask());}
#endif
vec3 glow=vec3(0.);
#if defined(YOKAI) && YOKAI==1
{float lu=dot(alb,vec3(.30,.55,.15));
bool eye=hd&&kK==2.;
if(vYk>1.5&&vYk<4.5){skin=false;}
else if(skin||(hd&&!eye&&!hair))alb=vec3(lu)*vec3(.56,.76,.98)+vec3(.010,.020,.034);
else if(hair)alb=mix(alb,vec3(lu),.55)*vec3(.88,1.0,1.2)+vec3(.006,.012,.020);
else if(!eye){// pano e ferro de séculos: desbotados, manchados, com azinhavre; frestas que deixam a chama aparecer
  alb=mix(alb,vec3(lu),.26)*vec3(.86,.94,1.02);float bl=ykN(vR*vec3(18.,9.,18.));alb*=1.-.22*smoothstep(.58,.80,bl);
  if(metal)alb=mix(alb,vec3(.050,.125,.105),smoothstep(.60,.82,ykN(vR*vec3(34.,15.,34.)+7.))*.42);
  float fr=abs(ykN(vR*vec3(11.,19.,11.))-.5),mk=smoothstep(.66,.74,ykN(vR*4.3+3.));
  if(kK!=4.&&vR.y>.8&&vR.y<1.45){alb*=1.-.55*step(fr,.035)*mk;glow+=uYkF*step(fr,.011)*mk*1.25;}}
if(uRobe.w>0.&&kK==8.){float l2=dot(alb,vec3(.30,.55,.15));alb=mix(alb,uRobe.rgb*(.72+l2*1.5),uRobe.w);
  if(uYkC.z>4.5&&vR.y<1.40){// a escrita que escorre como tinta molhada
    vec2 g=vec2(atan(vR.x,vR.z)*13.,vR.y*30.+uYk.x*.55);vec2 c=floor(g),f=fract(g)-.5;float on=step(.45,ykH(vec3(c.x,3.,1.)))*step(.25,ykH(vec3(c,2.)));
    float tr=max(step(abs(f.y-.18*sin(f.x*7.+c.y)),.09)*step(abs(f.x),.34),step(abs(f.x-.2*(ykH(vec3(c,5.))-.5)),.075)*step(abs(f.y),.36));
    float drip=step(abs(f.x+.06),.04)*step(.80,ykH(vec3(c.x,floor(vR.y*5.+uYk.x*.3),7.)));
    alb=mix(alb,vec3(.46,.66,.66),max(tr*on,drip)*.85);glow+=uYkF*max(tr*on,drip)*.10;}}
${YK_MASK}}
#endif
vec3 tint=skin?vec3(.66,.44,.46):hair?vec3(.46,.38,.60):fc?vec3(.82,.70,.74):vec3(.40,.36,.60);
if(hd){fc=kK==2.;if(fc){tint=vec3(.82,.70,.74);skin=false;}if(skin)tint=vec3(.78,.55,.56);if(hair&&dot(alb,vec3(.3,.55,.15))>.4)tint=vec3(.70,.70,.80);}
vec3 E=(amb+sun*.74)*RECIPROCAL_PI+kFillC*.10;
E=max(E,vec3(.30,.33,.46)+kFloor);E=min(E,vec3(1.10));
vec3 col=alb*E*mix(tint*(skin||fc?1.:1.08),vec3(1.),lit);
if(dot(alb,vec3(.3,.55,.15))<.05)col+=vec3(.0022,.0026,.0060)*(1.-lit*.5);
#if NUM_POINT_LIGHTS > 0
{IncidentLight dl;
#pragma unroll_loop_start
for(int i=0;i<NUM_POINT_LIGHTS;i++){getPointLightInfo(pointLights[i],-vViewPosition,dl);col+=alb*RECIPROCAL_PI*dl.color*smoothstep(-.05,.10,dot(N,dl.direction));}
#pragma unroll_loop_end
}
#endif
if(!fc){vec3 wn=inverseTransformDirection(N,viewMatrix);float nv=saturate(dot(N,V));
  float rim=smoothstep(.68,.74,1.-nv)*smoothstep(-.25,.15,wn.y)*(.35+.65*lit);
  col+=kRimC*(alb*.55+.018)*rim*uRim*(skin?.35:.75);
  if(metal){vec3 r=inverseTransformDirection(reflect(-V,N),viewMatrix);float h=smoothstep(.50,.56,r.y)+smoothstep(.05,.10,r.y)*.35;float spm=0.;
#if NUM_DIR_LIGHTS > 0
    spm=pow(max(0.,dot(N,normalize(V+directionalLights[0].direction))),32.)*lit;
#endif
    col+=(uSky*.4+uWarm*.6)*alb*h*vM.y*1.4+(uWarm*.9+.22)*spm*vM.y*1.1;}
  else if(!skin&&!hair){col+=kRimC*alb*pow(1.-nv,2.6)*(.10+.14*lit);}}
col+=alb*vM.w*6.*uEmb;
#ifdef YOKAI
{float nv=saturate(dot(N,V));
col+=glow;
#if YOKAI==1
if(hd&&kK==2.&&dot(diffuseColor.rgb,vec3(.3,.55,.15))>.045)col=uYkF*1.35+vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))*1.3);
col+=uYkF*smoothstep(.52,.86,1.-nv)*.34;
#else
// o espírito tem luz própria: nada nele fica escuro, seja qual for a hora
col=max(col,vec3(.10,.22,.32));col=mix(col,vec3(.50,.80,.98),.22)+vec3(.04,.09,.12)+uYkF*smoothstep(.45,.85,1.-nv)*.8;
#endif
col=mix(col,uYkF*.34+vec3(.10,.13,.17),ykM*.85);col=mix(col,vec3(.010,.016,.032),ykI*(1.-ykE))+(uYkF*1.9+.12)*ykE;
if(uDis<.001&&uYk.w>0.&&uYk.w<1.5&&vW.z>.5&&vYk>1.5&&(vYk<3.5||(vYk>4.5&&vYk<5.5))&&vR.z>.04&&vR.y>1.47){// rachadura de laca: arestas irregulares que saem de um ponto e se ramificam
  vec2 q=vR.xy*46.;q+=.22*vec2(sin(q.y*3.1+q.x*1.7),sin(q.x*3.7-q.y*2.3))+.08*vec2(sin(q.y*11.),sin(q.x*13.));vec2 c=floor(q),f=q-c,m1=vec2(0.),m2=vec2(0.);float d1=9.,d2=9.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),h=fract(sin(vec2(dot(c+g,vec2(127.1,311.7)),dot(c+g,vec2(269.5,183.3))))*43758.5453),r=g+h-f;float d=dot(r,r);if(d<d1){d2=d1;m2=m1;d1=d;m1=c+g;}else if(d<d2){d2=d;m2=c+g;}}
  float e=sqrt(d2)-sqrt(d1),par=fract(sin(dot(m1+m2,vec2(12.9898,78.233)))*43758.5453),R=length(vec2((vR.x-.018)*1.35,vR.y-1.645)),alc=uYk.w*.15,fio=.065*clamp(1.-R/max(alc,.001),0.,1.)+.024;
  if(R<alc&&(par>.45||R<.030)){float l=1.-smoothstep(fio*.55,fio,e);col=mix(col,dot(col,vec3(.3,.55,.15))<.3?vec3(1.25,1.12,.92):vec3(.05,.03,.03),l);}}
if(vYk>.5&&vYk<1.5){float h=vD.y;col=mix(uYkF*1.35+.25,uYkF*.75,smoothstep(0.,.75,h));col+=vec3(.55)*smoothstep(.35,0.,h)*smoothstep(.4,.1,abs(vD.x-.5));}}
#endif
col+=uGlow.rgb*uGlow.a*(smoothstep(.55,.66,1.-abs(dot(N,V)))*1.3+.05);col=mix(col,uFlash.rgb,uFlash.a*(.14+.78*smoothstep(.45,.55,1.-abs(dot(N,V)))));
#ifdef YOKAI
{float lift,a=ykGhost(vR,uDis,lift),f=max(uYk.y,uDis);if(a<.015)discard;
col=mix(col,uYkF*.40+col*.55+vec3(.22,.28,.32),lift*smoothstep(0.,.25,f)*.8);diffuseColor.a=a;}
#endif
outgoingLight=col+vec3(1.6,.42,.12)*kEdge*2.;}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'kuro-anime3'+(cut.v?'c':'')+(yk?'y'+(yk.alma?2:1):'');
  if(yk)m.userData.depth=()=>{const d=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,colorWrite:false});d.defines=m.defines;d.userData.U=U;
    d.onBeforeRender=m.onBeforeRender;d.onBeforeCompile=m.onBeforeCompile;d.customProgramCacheKey=m.customProgramCacheKey;return d;};
  return m;
}
const MORPHGLSL='uniform float uM[7];attribute vec3 m0,m1,m2,m3,m4,m5,m6;\n',MORPHADD='transformed+=(m0*uM[0]+m1*uM[1]+m2*uM[2]+m3*uM[3]+m4*uM[4]+m5*uM[5]+m6*uM[6])*.04;';
// contorno: a mesma malha (versão leve) um pouco inflada, só as faces de trás, tom escuro da região
export function outlineMaterial(U,yk){
  const W={value:.002};
  const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide});m.userData.W=W;if(yk)m.defines={YOKAI:yk.alma?2:1};
  m.onBeforeRender=(r,sc,cam,geo)=>{U.uLineMap.value=geo.userData.tex?geo.userData.tex.map:solid();m.uniformsNeedUpdate=true;};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uW:W,uLineMap:U.uLineMap,uM:U.uM},yk?{uYk:U.uYk,uYkC:U.uYkC,uYkF:U.uYkF,uGh:U.uGh,uRobe:U.uRobe}:{});
    s.vertexShader=MORPHGLSL+(yk?YK_VERT+'varying vec3 vR;\n':'')+'uniform float uW;attribute vec4 aon;attribute vec4 amat;varying vec2 vD;varying float vK;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vD=uv;vK=floor(amat.z*255./25.+.5);float w=aon.w;${MORPHADD}transformed+=aon.xyz*(w>.02?uW*w:-.0012);
#ifdef YOKAI
vR=position;
${YK_SKIN}#endif
`)
      // o casco recua em profundidade (mais no cabelo): o traço fica na silhueta e não fura mechas nem camadas de pano
      .replace('#include <project_vertex>',`#include <project_vertex>
{float rec=(amat.x>.98&&vK==10.)?.028:.016;vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.+rec*length(modelMatrix[0].xyz)/max(.3,length(mvPosition.xyz))),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`);
    s.fragmentShader='uniform sampler2D uLineMap;varying vec2 vD;varying float vK;\n'+(yk?'varying vec3 vR;\n'+YK_FRAG:'')+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
if(vK>7.5){vec4 t=texture2D(uLineMap,vD);if(t.a<.5)discard;diffuseColor.rgb*=t.rgb;}
diffuseColor.rgb=diffuseColor.rgb*(vK==9.?vec3(.22,.09,.08):vec3(.13,.10,.19))+vec3(.0015,.001,.003);
#ifdef YOKAI
{if((vYk>.5&&vYk<1.5)||(vYk>3.5&&vYk<4.5)||(vYk>4.5&&uYk.w>1.5))discard;float e,k,g=ykCut(vR,YOKAI==2||vK==9.||vK==10.,vK==10.||vK==4.,0.,e,k);
diffuseColor.rgb=mix(diffuseColor.rgb*.6+uYkF*.055,uYkF*.5,max(g,e));
#if YOKAI==2
diffuseColor.rgb=uYkF*.55+vec3(.45,.55,.6);
#endif
float lift;diffuseColor.a=ykGhost(vR,0.,lift);if(diffuseColor.a<.015)discard;}
#endif`);};
  m.customProgramCacheKey=()=>'kuro-linha5'+(yk?'y':'');return m;
}
// normais suavizadas (soldando vértices na mesma posição) + largura do contorno por vértice
export function outlineAttr(geo,ow){
  const P=geo.attributes.position.array,n=geo.attributes.position.count,I=geo.index.array,key=new Map(),id=new Int32Array(n);
  for(let i=0;i<n;i++){const k=Math.round(P[i*3]*2000)+','+Math.round(P[i*3+1]*2000)+','+Math.round(P[i*3+2]*2000);let v=key.get(k);if(v===undefined){v=key.size;key.set(k,v);}id[i]=v;}
  const acc=new Float32Array(key.size*3);
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    for(let k=0;k<3;k++){const j=id[I[t+k]]*3;acc[j]+=x;acc[j+1]+=y;acc[j+2]+=z;}}
  const out=new Int8Array(n*4);
  const am=geo.attributes.amat.array;
  for(let i=0;i<n;i++){const j=id[i]*3;let x=acc[j],y=acc[j+1],z=acc[j+2];
    if(am[i*4]===255&&am[i*4+2]===250){x=P[i*3]/1.1;y=(P[i*3+1]-1.61)/1.4;z=P[i*3+2]+.015;}
    const l=Math.hypot(x,y,z)||1;out[i*4]=Math.round(x/l*127);out[i*4+1]=Math.round(y/l*127);out[i*4+2]=Math.round(z/l*127);out[i*4+3]=Math.round((ow[i]??.75)*127);}
  geo.setAttribute('aon',new THREE.BufferAttribute(out,4,true));geo.userData.low.setAttribute('aon',geo.attributes.aon);
}
