// Céu pintado em planos, montanhas recortadas, luzes, climas e sombras (parados em mapa reaproveitado, lutadores à parte).
import * as THREE from 'three';
import {Geo} from './world_geo.js';
import {makeRng,clamp,lerp,smooth} from './util.js';
import {makeNoise} from './world_layout.js';
import {U,getTextures} from './world_mat.js';
const C=h=>new THREE.Color(h);
// Paleta restrita: dominante fria esverdeada, creme nas luzes, vermelho/laranja só como acento
const TIME={
  aurora:{el:.24,sun:0xffd092,i:3.8,hs:0x7ea8a8,hg:0x4f6458,hi:2.2,zen:0x2d5e6b,mid:0x88a4a2,hor:0xf5d4a8,glow:0xff9c55,fog:0x94aba0,n:14,f:145,cl:0xffe6c4,cd:0x6d8e8c,mt:0x395a5c,cov:.60,mist:.44,night:0},
  dia:{el:.56,sun:0xffeba8,i:4.35,hs:0x78b2a8,hg:0x4b6352,hi:1.85,zen:0x1e5662,mid:0x5f9996,hor:0xdde3b8,glow:0xb59c56,fog:0x8ca89a,n:18,f:158,cl:0xfff4d4,cd:0x68918c,mt:0x325856,cov:.62,mist:.18,night:0},
  entardecer:{el:.27,sun:0xffbc68,i:4.7,hs:0x699b96,hg:0x4c5848,hi:2.05,zen:0x224a58,mid:0x8f907a,hor:0xffd488,glow:0xff8f3a,fog:0x9ea07d,n:15,f:148,cl:0xffe0a6,cd:0x5e7c78,mt:0x334d4b,cov:.60,mist:.28,night:0},
  noite:{el:.6,sun:0xb8dcd8,i:2.9,hs:0x4d848a,hg:0x284648,hi:2.6,zen:0x061b24,mid:0x123c46,hor:0x41787a,glow:0x9fd8d2,fog:0x1e484d,n:13,f:138,cl:0x7baea8,cd:0x14383f,mt:0x123238,cov:.5,mist:.34,night:1}};
export function skyPreset(time,weather){
  const T=TIME[time]||TIME.dia,p={...T};for(const k of['sun','hs','hg','zen','mid','hor','glow','fog','cl','cd','mt'])p[k]=C(T[k]);p.wind=.85;p.wet=0;p.rays=time==='noite'?.35:time==='dia'?.55:1;p.time=time;p.weather=weather;
  const lum=c=>c.r*.3+c.g*.55+c.b*.15,gray=(c,k,m=1)=>{const l=lum(c)*m;c.lerp(C(0).setRGB(l*.93,l,l*1.06),k);};
  if(weather==='nevoa'){p.n=5;p.f=time==='noite'?82:88;p.mist=1.1;p.i*=.58;p.hi*=1.25;p.cov=.3;p.wind=.45;for(const k of['zen','mid','hor','cl','cd','mt'])gray(p[k],.45);p.fog.lerp(p.hor,.35);gray(p.fog,.35);p.zen.lerp(p.fog,.45);p.mid.lerp(p.fog,.65);p.hor.lerp(p.fog,.7);p.rays*=1.25;}
  else if(weather==='chuva'){p.n=10;p.f=135;p.wet=1;p.i*=.42;p.hi*=1.45;p.cov=.3;p.wind=1.35;p.mist=.35;for(const k of['zen','mid','hor','cl','cd','mt','fog','hs'])gray(p[k],time==='noite'?.35:.72,time==='noite'?1:.62);gray(p.sun,.5);p.rays=0;const t=time==='noite'?.15:.42;p.fog.lerp(C(0x7c9a9a),t);p.hor.lerp(C(0x9fb8b2),t);p.mid.lerp(C(0x7f9ea0),t);p.cd.lerp(C(0x6f8c90),t);p.cl.lerp(C(0xc4d2c8),t);p.hs.lerp(C(0x8fb4b8),t);}
  else if(weather==='vento'){p.wind=2.3;p.cov-=.02;p.n+=6;p.mist*=.4;}
  return p;
}
const FULL='varying vec2 u_;void main(){u_=uv;gl_Position=vec4(position.xy,0.,1.);}';
const bakeCache=new Map();
// Campo suave das nuvens (contorno e luz); o recorte nítido é feito no céu, então a textura pode ser pequena.
function bakeClouds(renderer,p,seed,q){
  const key=[p.cov.toFixed(2),seed%5].join();if(bakeCache.has(key))return bakeCache.get(key);
  if(bakeCache.size>4){const k=bakeCache.keys().next().value;bakeCache.get(k).dispose();bakeCache.delete(k);}
  const w=q==='alta'?1536:1024,rt=new THREE.WebGLRenderTarget(w,w/4,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter});rt.texture.wrapS=THREE.RepeatWrapping;
  const m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tN:{value:getTextures(renderer).noise},cov:{value:p.cov},sd:{value:seed%5}},vertexShader:FULL,fragmentShader:`varying vec2 u_;uniform sampler2D tN;uniform float cov,sd;
    float h1(float n){return fract(sin(n*127.1+sd*31.7)*43758.5453);}
    void main(){float el=u_.y*u_.y*1.45+.012;float b=textureLod(tN,vec2(u_.x*9.,el*2.1),0.).a,b2=textureLod(tN,vec2(u_.x*21.,el*5.),0.).a;float F=-1.,Lt=.5;
      for(int i=0;i<27;i++){float f=float(i),r=floor(f/9.);if(h1(f+3.)>cov)continue;vec2 c=vec2((f-r*9.+h1(f)*.9)/9.,(r<.5?.10:r<1.5?.30:.66)+h1(f+50.)*(.06+r*.1));float w=(.045+.055*h1(f+90.))*(.75+r*.3);
        vec2 q=vec2(u_.x-c.x,el-c.y);q.x-=floor(q.x+.5);q/=vec2(w,w*(1.5+h1(f+20.)*1.1));q.y*=q.y<0.?2.6:1.;float d=1.-length(q)+(b-.55)*1.05+(b2-.5)*.4;if(d>F){F=d;Lt=.42+q.y*.42+sign(.5-c.x)*q.x*.26+(b-.5)*.75+(b2-.5)*.22;}}
      float ci=textureLod(tN,vec2(u_.x*3.,el*5.5),0.).r*.62+textureLod(tN,vec2(u_.x*7.,el*17.),0.).g*.38;gl_FragColor=vec4(F*.5+.5,Lt,ci,1.);}`});
  const s=new THREE.Scene(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);mesh.frustumCulled=false;s.add(mesh);const c=new THREE.Camera(),old=renderer.getRenderTarget(),t=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;renderer.setRenderTarget(rt);renderer.render(s,c);renderer.setRenderTarget(old);renderer.toneMapping=t;m.dispose();mesh.geometry.dispose();bakeCache.set(key,rt);return rt;
}
const SKYFN=`uniform vec3 zen,mid,hor,glow,sunD,sunC;uniform float night;
vec3 skyc(vec3 d){float y=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.24,y));c=mix(c,zen,smoothstep(.16,.7,y));float s=max(dot(d,sunD),0.);float az=max(dot(normalize(d.xz+1e-4),normalize(sunD.xz)),0.);return c+glow*(smoothstep(.80,.84,s)*.05+smoothstep(.93,.95,s)*.09+smoothstep(.984,.988,s)*.16+pow(s,9.)*.22)*(1.-night*.75)+glow*pow(az,4.)*exp(-y*6.)*.26*(1.-night*.6);}
`;
export function createSky(G,L,p,group){
  const q=G.quality,rng=makeRng(L.seed^991),home=L.kind==='home',san=L.kind==='sanctuary'||home;
  // o sol fica quase atrás do portal: a primeira imagem da fase é uma silhueta contra a luz
  const az=san?-.07:L.kind==='arena'?.035:L.spawn.yaw+(rng.chance(.5)?1:-1)*rng.range(.16,.34);
  const rt=bakeClouds(G.renderer,p,L.seed,q),own=[],tN=getTextures(G.renderer).noise,arena=L.kind==='arena',over=arena?0:p.weather==='chuva'?1:p.weather==='nevoa'?.55:0;if(arena){p.el=.23;}
  const dir=new THREE.Vector3(Math.sin(az)*Math.cos(p.el),Math.sin(p.el),Math.cos(az)*Math.cos(p.el)),face0=az;
  const su={zen:{value:p.zen},mid:{value:p.mid},hor:{value:p.hor},glow:{value:p.glow},sunD:{value:dir},sunC:{value:p.sun},night:{value:p.night},cl:{value:p.cl},cd:{value:p.cd},tC:{value:rt.texture},uT:U.uT,az0:{value:az},fogc:{value:p.fog},fogk:{value:arena?.3:p.weather==='nevoa'?.86:p.weather==='chuva'?.35:.1},over:{value:over},flash:{value:0},tN:{value:tN},sunR:{value:arena?.115:.052}};
  const dome=new THREE.Mesh(new THREE.SphereGeometry(800,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:su,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
    fragmentShader:SKYFN+`varying vec3 vD;uniform vec3 cl,cd,fogc;uniform sampler2D tC,tN;uniform float uT,az0,fogk,flash,over,sunR;
    void main(){vec3 d=normalize(vD);float a0=(atan(d.x,d.z)-az0)/6.28318+.5,el=asin(clamp(d.y,-1.,1.));
      vec2 bv=vec2(a0*5.+el*.9,el*2.6-a0*1.2);float br=texture2D(tN,bv).g*.65+texture2D(tN,vec2(a0*17.,el*4.6)).b*.35-.5;// pincelada larga
      vec3 c=skyc(normalize(d+vec3(0.,br*.11,0.)));c*=1.+br*.07;float s=max(dot(d,sunD),0.);
      if(night>.5&&d.y>.02){vec2 sp=d.xz/(d.y+.35)*20.;vec2 id=floor(sp),f=fract(sp)-.5;float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5);vec2 o=vec2(fract(h*37.),fract(h*91.))-.5;c+=step(length(f-o*.7),.045+.05*fract(h*7.))*step(.74,h)*(.35+.6*fract(h*13.))*smoothstep(.02,.3,d.y);}
      float ds=length(d-sunD);float R=night>.5?.045:sunR;float disc=smoothstep(R+.0035,R,ds+br*.004);c=mix(c,sunC*(night>.5?1.5+br*.6:5.),disc);
      vec4 k=texture2D(tC,vec2(a0+uT*.00045,sqrt(max(el-.012,0.)/1.45)));
      float ci=smoothstep(.555,.575,k.b+br*.05)*smoothstep(.04,.2,d.y);c=mix(c,mix(cl,skyc(d),.35),ci*.42*(1.-night*.45));
      float f=k.r+br*.045,e=max(fwidth(f),.004);float al=smoothstep(.56-e,.56+e,f)*smoothstep(.0,.05,d.y);float l=k.g+br*.16;
      vec3 cc=mix(cd,mix(cd,cl,.55),smoothstep(.36,.39,l));cc=mix(cc,cl*1.1,smoothstep(.56,.59,l));cc=mix(cc,skyc(d),.12+.4*smoothstep(.24,.03,d.y));cc+=sunC*smoothstep(.75,.98,s)*(.12+.5*smoothstep(.62,.57,f))*(1.-night*.7);
      c=mix(c,cc,al*(1.-over));if(over>0.){vec3 oc=mix(cd,mix(cd,cl,.6),smoothstep(-.02,.02,br+(k.b-.5)*.6));c=mix(c,oc,over*.9);}
      c=mix(c,fogc*(1.03+br*.06)+glow*pow(s,5.)*.22,fogk*smoothstep(1.3,.1,d.y));c+=flash*vec3(.6,.7,.75)*(al*.6+.35);gl_FragColor=vec4(c,1.);}`}));
  dome.frustumCulled=false;dome.renderOrder=-10;group.add(dome);own.push(dome.geometry,dome.material);
  // ---- montanhas em planos recortados, pico nevado e pagode
  const n=makeNoise(makeRng(L.seed^4242)),g=new Geo(rng.next),SEG=q==='baixa'?110:230,peak=face0+(home?-.17:san?.6:rng.range(.3,.55)*(rng.chance(.5)?1:-1)),pagAz=home?.21:san?.36:face0-(peak-face0)*.9;
  const LA=[[215,46,.12],[300,86,.32],[420,136,.5],[560,190,.44]],LK=LA.length-1;
  LA.forEach(([R,H,hz],k)=>{const f=k*7.7,b=g.p.length/3,RW=4;
    const top=a=>{let s=0,am=1,fr=3.2+k*.4;for(let o=0;o<4;o++){s+=am*(1-Math.abs(n(Math.sin(a)*fr+f+o*9,Math.cos(a)*fr-f))*1.7);am*=.5;fr*=2.1;}let h=H*(.18+.46*Math.max(0,s*.62));
      if(k===LK){let d=Math.abs(((a-peak+9.4248)%6.28318)-3.14159);h=Math.max(h,(home?.66:1)*Math.min(238+4*n(a*90,2),282*Math.pow(Math.max(0,1-d/.7),1.5)));}
      if(k===0){let d=Math.abs(((a-pagAz+9.4248)%6.28318)-3.14159);h=lerp(h,58,1-smooth(.05,.2,d));}return h;};
    for(let i=0;i<=SEG;i++){const a=i/SEG*Math.PI*2,h=top(a);for(let j=0;j<RW;j++){const t=j/(RW-1),y=h*(1-t)-6*t,rr=R-(t*H*.75)*(1+.5*n(a*20+f,t*3))-(j?8*Math.abs(n(a*50,t*5+f)):0),v=1+.12*n(a*30+f,t*4);g.col=[p.mt.r*v,p.mt.g*v,p.mt.b*v];g.mat(hz,k===LK?-1:0,j?0:1);g.vert(Math.sin(a)*rr,y,Math.cos(a)*rr,0,1,0,0,0,1);}}
    for(let i=0;i<SEG;i++)for(let j=0;j+1<RW;j++){const v=b+i*RW+j;g.i.push(v,v+1,v+RW+1,v,v+RW+1,v+RW);}
    // pinheiros recortados na crista mais próxima
    if(k<1)for(let i=0;i<150;i++){const a=rng.range(0,6.283),h=top(a),rr=R-1-rng.range(0,8);let d=Math.abs(((a-pagAz+9.4248)%6.28318)-3.14159);const s=rng.range(6,13)*(d<.06?.35:1);g.push(Math.sin(a)*rr,h-3,Math.cos(a)*rr,a+Math.PI);g.col=[p.mt.r*.62,p.mt.g*.68,p.mt.b*.64];g.mat(hz-.04,0);for(let z=0;z<2;z++){const y=s*(.28+z*.36),W=s*(.36-z*.12),x=rng.range(-.1,.1)*s;g.quad([x-W,y,0],[x+W,y-.05*s,0],[x+W*.3,y+s*.4,0],[x-W*.3,y+s*.36,0]);}g.quad([-.03*s,-2,0],[.03*s,-2,0],[.03*s,s*.7,0],[-.03*s,s*.7,0]);g.pop();}});
  {const R=208,ps=san?1.25:1;g.push(Math.sin(pagAz)*R,54,Math.cos(pagAz)*R,pagAz+Math.PI+.5,0,0,ps);const hz=san?.14:.22;for(let i=0;i<5;i++){const s=1-i*.13,y=i*8.2;g.col=[p.mt.r*1.05+.05,p.mt.g*.8,p.mt.b*.7];g.mat(hz,0);g.push(0,y,0).box(10*s,6,10*s).pop();
      g.mat(hz,p.night?1:p.time==='dia'?0.001:.5);g.col=p.time==='dia'?[p.mt.r*.4,p.mt.g*.4,p.mt.b*.4]:[1.5,.85,.35];for(let k=0;k<4;k++)for(const x of[-.28,.28])g.push(0,y+2,0,k*Math.PI/2).quad([(x-.13)*10*s,0,5.05*s],[(x+.13)*10*s,0,5.05*s],[(x+.13)*10*s,2.6,5.05*s],[(x-.13)*10*s,2.6,5.05*s]).pop();
      g.col=[p.mt.r*.45,p.mt.g*.45,p.mt.b*.55];g.mat(hz,0);for(let k=0;k<4;k++){g.push(0,y+5.4,0,k*Math.PI/2);const W=9.6*s;g.surf((u,t)=>{const w=lerp(W,2.5*s,t);return[(u-.5)*2*w,3.6*Math.pow(t,1.7)+2.2*Math.pow(Math.abs(u-.5)*2,4)*(1-t)*(1-t),lerp(W,2.5*s,t)];},8,4);g.pop();}}
    g.col=[p.mt.r*.6,p.mt.g*.5,p.mt.b*.4];g.push(0,41,0).cyl(.7,.12,13,6).pop();for(let i=0;i<6;i++)g.push(0,44+i*1.3,0).lathe([[.4,0],[1.5-i*.16,.25],[.4,.5]],8).pop();g.pop();}
  const geo=g.build();geo.computeVertexNormals();
  const mm=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...su,fk:{value:arena?.25:p.weather==='nevoa'?.72:p.weather==='chuva'?.45:0},hs:{value:p.hs},sI:{value:p.i},snow:{value:home?82:128}},vertexShader:'attribute vec4 ex;attribute vec3 color;varying vec3 vC,vN,vP;varying vec2 vE;varying float vT;void main(){vC=color;vN=normal;vE=ex.xy;vT=ex.z;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,0.,cameraPosition.z)*.85,1.);}',
    fragmentShader:SKYFN+`varying vec3 vC,vN,vP;varying vec2 vE;varying float vT;uniform sampler2D tN;uniform vec3 fogc,hs;uniform float fk,sI,flash,snow;void main(){vec3 d=normalize(vP);float a=atan(vP.x,vP.z);float br=texture2D(tN,vec2(a*2.2+vP.y*.006,vP.y*.011)).g*.6+texture2D(tN,vec2(a*7.,vP.y*.02)).b*.4-.5;
      float l=dot(normalize(vN),sunD);l=smoothstep(-.2,.25,l+br*.4)*.62+smoothstep(.25,.62,l+br*.4)*.38;vec3 b=vC;if(vE.y<-.5)b=mix(b,vec3(.86,.88,.86),smoothstep(snow-14.,snow+14.,vP.y+br*110.));vec3 c=b*(hs*.62+sunC*l*sI*.24)*(1.+br*.2);
      vec3 hz=mix(skyc(vec3(d.x,.035,d.z)),fogc,.35);float low=exp(-max(vP.y+br*14.,0.)/(12.+70.*vE.x))*.72;float k=clamp(1.-(1.-vE.x)*(1.-low),0.,1.);k=mix(k,1.,fk);c=mix(c,hz,k);c=mix(c,skyc(normalize(vec3(d.x,d.y+.035,d.z))),smoothstep(.78,1.,vT+br*.12)*(.55+.3*(1.-vE.x)));if(vE.y>0.)c=mix(c,vC*vE.y*1.6,.75*vE.y);c+=flash*.1;gl_FragColor=vec4(c,1.);}`});
  const mt=new THREE.Mesh(geo,mm);mt.frustumCulled=false;mt.renderOrder=-9;group.add(mt);own.push(geo,mm);
  // ---- luzes: sun guarda a sombra do cenário (redesenhada só quando o foco anda); duel é a mesma luz, sem intensidade, só com os lutadores
  const sun=new THREE.DirectionalLight(p.sun,p.i),duel=new THREE.DirectionalLight(p.sun,0),hemi=new THREE.HemisphereLight(p.hs,p.hg,p.hi);
  const E={baixa:28,media:34,alta:40}[q],S={baixa:1024,media:1536,alta:2048}[q],E2=q==='alta'?20:15,S2=q==='baixa'?512:1024;
  for(const[l,e,s,b]of[[sun,E,S,-.0009],[duel,E2,S2,-.0012]]){l.castShadow=true;l.shadow.mapSize.set(s,s);const c=l.shadow.camera;c.left=c.bottom=-e;c.right=c.top=e;c.near=1;c.far=150;l.shadow.bias=b;l.shadow.normalBias=l===sun?.05:.02;l.shadow.radius=q==='baixa'?.9:q==='alta'?1.5:1.25;l.shadow.intensity=p.night?.82:.95;group.add(l,l.target);}
  sun.shadow.autoUpdate=false;group.add(hemi);
  U.uSky.value.copy(p.hor).lerp(p.zen,.35);U.uRim.value.copy(p.sun).multiplyScalar(p.i*.22).add(p.hs.clone().multiplyScalar(p.hi*.25));U.uWet.value=p.wet;U.uWind.value.set(Math.sin(az+1.9),Math.cos(az+1.9),p.wind);
  G.scene.background=p.fog.clone();G.scene.fog=new THREE.Fog(p.fog.clone(),p.n,p.f);
  // base estável para encaixar a sombra nos texels
  const z=dir.clone(),x=new THREE.Vector3(0,1,0).cross(z).normalize(),y=new THREE.Vector3().crossVectors(z,x),ctr=new THREE.Vector3(),last=new THREE.Vector3(1e6,0,0),wide=new THREE.Vector3();
  const snap=(l,ax,ay,az_,t)=>{const u=Math.round((ax*x.x+ay*x.y+az_*x.z)/t)*t,v=Math.round((ax*y.x+ay*y.y+az_*y.z)/t)*t,w=ax*z.x+ay*z.y+az_*z.z;ctr.set(0,0,0).addScaledVector(x,u).addScaledVector(y,v).addScaledVector(z,w);l.target.position.copy(ctr);l.position.copy(ctr).addScaledVector(z,75);};
  const shScene=new THREE.Scene(),shCam=new THREE.OrthographicCamera(-1,1,1,-1,.1,1),shRT=new THREE.WebGLRenderTarget(4,4);shCam.position.set(0,-9000,0);shCam.rotation.x=-Math.PI/2;shCam.updateMatrixWorld();shScene.children=[group];const vis=[];
  let fl=0,next=rng.range(5,12),dirty=true;
  return{dir,az,sun,preset:p,strike:0,touch(){dirty=true;},
    // redesenha o mapa dos objetos parados: só os lançadores entram, em um passe à parte que não toca na tela
    statics(flora){const R=G.renderer;dirty=false;last.copy(wide);snap(sun,wide.x,wide.y,wide.z,2*E/S);flora.castShadows(wide.x,wide.z,E+6);group.updateMatrixWorld();
      vis.length=0;for(const o of group.children){vis.push(o.visible);if(o.isLight||o===sun.target||o===duel.target)continue;const c=o.userData.caster;o.visible=!!c;o.castShadow=!!c;}
      const rt=R.getRenderTarget(),ar=R.info.autoReset;shScene.fog=G.scene.fog;sun.shadow.needsUpdate=true;duel.shadow.autoUpdate=false;R.info.autoReset=false;R.setRenderTarget(shRT);try{R.render(shScene,shCam);}finally{R.setRenderTarget(rt);R.info.autoReset=ar;duel.shadow.autoUpdate=true;
        group.children.forEach((o,i)=>{o.visible=vis[i];if(!o.isLight)o.castShadow=false;});}},
    update(dt,f,cam,flora){const e=cam.matrixWorld.elements,l=Math.hypot(e[8],e[10])||1,ux=e[8]/l,uz=e[10]/l;
      snap(duel,f.x-ux*E2*.3,f.y,f.z-uz*E2*.3,2*E2/S2);wide.set(f.x-ux*E*.3,f.y,f.z-uz*E*.3);if(dirty||wide.distanceToSquared(last)>49)this.statics(flora);
      if(p.wet){next-=dt;if(next<0){fl=1;next=rng.range(9,22);this.strike=rng.range(.5,1.8);}fl=Math.max(0,fl-dt*2.4);const k=fl*fl*(.6+.4*Math.sin(fl*40));su.flash.value=k;hemi.intensity=p.hi*(1+k*1.6);if(this.strike>0){this.strike-=dt;if(this.strike<=0)G.audio?.sfx?.('thunder',{vol:.7});}}
    },dispose(){shScene.children=[];shRT.dispose();for(const o of own)o.dispose();for(const l of[sun,duel]){l.shadow.map?.dispose();l.dispose();}hemi.dispose();}};
}
