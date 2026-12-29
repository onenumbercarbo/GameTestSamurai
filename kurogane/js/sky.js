// Céu pintado em planos, montanhas recortadas, luzes, climas e sombras (parados em mapa reaproveitado, lutadores à parte).
import * as THREE from 'three';
import {Geo} from './world_geo.js';
import {makeRng,clamp,lerp,smooth} from './util.js';
import {makeNoise} from './world_layout.js';
import {U,getTextures} from './world_mat.js';
const C=h=>new THREE.Color(h);
// Cada hora tem paleta própria: sol quente contra luz do céu fria; o chão devolve um rebatido morno.
const TIME={
  aurora:{el:.24,sun:0xffc9a0,i:3.7,hs:0x8f9ede,hg:0x7a5c52,hi:1.9,zen:0x39508c,mid:0x9a9cc8,hor:0xffd2bc,glow:0xff9a78,fog:0xbcb4ca,haze:0xb3aecb,hd:.016,ry:.32,n:22,f:170,cl:0xffe2d6,cd:0x77759e,mt:0x4a5578,cov:.60,mist:.34,night:0},
  dia:{el:.62,sun:0xffedcc,i:4.3,hs:0x9cc4ff,hg:0x8a7458,hi:1.7,zen:0x2566b0,mid:0x76aee0,hor:0xdcecf2,glow:0xd8c89a,fog:0xb2c6da,haze:0xa9c6de,hd:.008,ry:.2,n:36,f:230,cl:0xffffff,cd:0x8aa6c4,mt:0x3e6076,cov:.62,mist:.1,night:0},
  entardecer:{el:.36,sun:0xffaa48,i:6.2,hs:0x9cb8ec,hg:0x9a6c4a,hi:2.5,zen:0x3f72bc,mid:0xb9c2dc,hor:0xffc184,glow:0xff9440,fog:0xd09a7e,haze:0xf0bc8c,hd:.007,ry:.3,n:34,f:220,cl:0xffdcae,cd:0x9a86a8,mt:0x56608a,cov:.60,mist:.14,night:0},
  noite:{el:.6,sun:0xa8c4ff,i:3.1,hs:0x6e8cd4,hg:0x4a465c,hi:3.6,zen:0x050c24,mid:0x122450,hor:0x3c5a90,glow:0xa8c4ff,fog:0x1c2c50,haze:0x263a66,hd:.014,ry:.18,n:16,f:150,cl:0x6c88c0,cd:0x121e3c,mt:0x141f3c,cov:.5,mist:.28,night:1}};
export function skyPreset(time,weather){
  const T=TIME[time]||TIME.dia,p={...T};for(const k of['sun','hs','hg','zen','mid','hor','glow','fog','haze','cl','cd','mt'])p[k]=C(T[k]);p.wind=.85;p.wet=0;p.rays=time==='noite'?.35:time==='dia'?.55:1;p.time=time;p.weather=weather;
  const lum=c=>c.r*.3+c.g*.55+c.b*.15,gray=(c,k,m=1)=>{const l=lum(c)*m;c.lerp(C(0).setRGB(l*.93,l,l*1.06),k);};
  if(weather==='nevoa'){p.thick=1;p.mist=1.1;p.i*=.58;p.hi*=1.25;p.cov=.3;p.wind=.45;for(const k of['zen','mid','hor','cl','cd','mt'])gray(p[k],.45);p.fog.lerp(p.hor,.35);gray(p.fog,.35);p.haze.copy(p.fog);p.zen.lerp(p.fog,.45);p.mid.lerp(p.fog,.65);p.hor.lerp(p.fog,.7);p.rays*=1.25;}
  else if(weather==='chuva'){p.wet=1;p.i*=.42;p.hi*=1.45;p.cov=.3;p.wind=1.35;p.mist=.35;for(const k of['zen','mid','hor','cl','cd','mt','fog','hs'])gray(p[k],time==='noite'?.35:.72,time==='noite'?1:.62);gray(p.sun,.5);p.rays=0;const t=time==='noite'?.15:.42;p.fog.lerp(C(0x7c9a9a),t);p.hor.lerp(C(0x9fb8b2),t);p.mid.lerp(C(0x7f9ea0),t);p.haze.copy(p.fog);p.hd=.018;p.cd.lerp(C(0x6f8c90),t);p.cl.lerp(C(0xc4d2c8),t);p.hs.lerp(C(0x8fb4b8),t);}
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
  const az=san?-.07:L.kind==='arena'?.035:L.spawn.yaw+(rng.chance(.5)?1:-1)*(p.time==='entardecer'?rng.range(.45,.68):rng.range(.16,.34));
  const skipSky=G.settings?.cameraMode==='iso30'&&L.kind!=='sanctuary';
  const own=[],arena=L.kind==='arena',over=arena?0:p.weather==='chuva'?1:p.weather==='nevoa'?.55:0;if(arena){p.el=.23;}
  const dir=new THREE.Vector3(Math.sin(az)*Math.cos(p.el),Math.sin(p.el),Math.cos(az)*Math.cos(p.el)),face0=az;
  let su=null,dome=null;
  if(!skipSky){
    const rt=bakeClouds(G.renderer,p,L.seed,q),tN=getTextures(G.renderer).noise;
    const n=makeNoise(makeRng(L.seed^4242)),peak=face0+(home?-.17:san?.6:rng.range(.3,.55)*(rng.chance(.5)?1:-1)),pagAz=home?.21:san?.36:face0-(peak-face0)*.9,N=2048,sk=new Uint8Array(N*4),EL=.42;
    {const tri=(x,w)=>Math.max(0,1-Math.abs(x)/w),dang=(a,b)=>((a-b+9.4248)%6.28318)-3.14159;const H=[new Float32Array(N),new Float32Array(N),new Float32Array(N),new Float32Array(N)];
      for(let i=0;i<N;i++){const a=i/N*6.28318,cx=Math.sin(a),cz=Math.cos(a),f=(fr,o)=>n(cx*fr+o,cz*fr-o);
        H[0][i]=.075+.11*Math.max(0,1-Math.abs(f(2.6,3))*2.2)+.02*f(9,5)+.008*f(31,1)+.17*Math.pow(tri(dang(a,peak),.55),1.6)*(home?.8:1);
        H[1][i]=.048+.085*Math.max(0,1-Math.abs(f(4.2,11))*2.2)+.014*f(16,2)+.006*f(50,7);
        H[2][i]=.040+.022*f(6,21)+.004*f(40,9);H[3][i]=.018+.016*f(8,31)+.003*f(60,4);}
      // copas e cedros recortados nas duas camadas de mata
      const tr=makeRng(L.seed^0x5111);for(const[k,cnt,h0,h1,w0,w1]of[[2,240,.012,.042,.010,.022],[3,130,.02,.07,.016,.038]])for(let t=0;t<cnt;t++){const c=tr.next()*N,h=tr.range(h0,h1),w=tr.range(w0,w1),pine=tr.chance(.6),R=Math.ceil(w/6.28318*N),base=H[k][(c|0)%N];
        for(let d=-R;d<=R;d++){const x=Math.abs(d)/R,i=((c+d)|0)&(N-1),y=base+h*(pine?(1-x)*(.82+.18*Math.abs(Math.sin(x*14))):Math.sqrt(Math.max(0,1-x*x))*(.8+.2*Math.sin(x*17+t)));if(y>H[k][i])H[k][i]=y;}}
      // pagode e telhados de aldeia: marcos que aparecem na névoa
      const put=(k,az,dx,y)=>{const i=((Math.round((az+dx)/6.28318*N))%N+N)%N;if(y>H[k][i])H[k][i]=y;};
      for(let dx=-.07;dx<=.07;dx+=.001){let y=.05;const x=Math.abs(dx);for(let q=0;q<5;q++){const w=.052-q*.007;if(x<w)y=Math.max(y,.085+q*.026-Math.max(0,x-w*.45)*.45);if(x<w*.45)y=Math.max(y,.098+q*.026);}if(x<.0025)y=.25;put(2,pagAz,dx,y);}
      for(let t=0;t<5;t++){const az=tr.range(0,6.283),w=tr.range(.03,.055),h=tr.range(.04,.062);for(let dx=-w;dx<=w;dx+=.001)put(3,az,dx,h+.022*Math.max(0,1-Math.abs(dx)/(w*.75)));}
      for(let i=0;i<N;i++)for(let k=0;k<4;k++)sk[i*4+k]=clamp(H[k][i]/EL,0,1)*255;}
    const skyline=new THREE.DataTexture(sk,N,1);skyline.wrapS=THREE.RepeatWrapping;skyline.minFilter=skyline.magFilter=THREE.LinearFilter;skyline.needsUpdate=true;own.push(skyline);
    su={tS:{value:skyline},mt:{value:p.mt},sunG:{value:new THREE.Vector3(p.sun.r,p.sun.g,p.sun.b).multiplyScalar(p.i)},snow:{value:p.night?.5:1},zen:{value:p.zen},mid:{value:p.mid},hor:{value:p.hor},glow:{value:p.glow},sunD:{value:dir},sunC:{value:p.sun},night:{value:p.night},cl:{value:p.cl},cd:{value:p.cd},tC:{value:rt.texture},uT:U.uT,az0:{value:az},fogc:{value:p.fog},fogk:{value:arena?.3:p.weather==='nevoa'?.86:p.weather==='chuva'?.35:.1},over:{value:over},flash:{value:0},tN:{value:tN},sunR:{value:arena?.115:.052}};
    dome=new THREE.Mesh(new THREE.SphereGeometry(800,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:su,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
      fragmentShader:SKYFN+`varying vec3 vD;uniform vec3 cl,cd,fogc,mt,sunG;uniform float snow;uniform sampler2D tC,tN,tS;uniform float uT,az0,fogk,flash,over,sunR;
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
        c=mix(c,fogc*(1.03+br*.06)+glow*pow(s,5.)*.22,fogk*smoothstep(1.3,.1,d.y));
        vec3 fg=fogc+sunG*(.022*s*s*s+.05*pow(s,14.));c=mix(c,fg,(1.-smoothstep(.0,.16,el))*.85);
        float u_a=atan(d.x,d.z)/6.28318;vec4 sk=texture2D(tS,vec2(u_a,.5))*.42;float eh=el+br*.006,aa=max(fwidth(el),.0012);
        float nb=texture2D(tN,vec2(u_a*3.+uT*.0016,el*2.4)).r,nb2=texture2D(tN,vec2(u_a*7.-uT*.0022,el*5.+.3)).g;
        // cada camada: tinta mais escura na crista, dissolvendo em névoa na base
        #define LAYER(h,dens,base,soft) {float m=smoothstep((h)+soft+aa,(h)-soft-aa,eh);float k=dens*smoothstep(base,(h),eh)*(.75+.5*nb)*(1.-fogk*.75);vec3 ink=mix(fg,mt,clamp(k,0.,1.));if(m>0.)c=mix(c,ink,m);}
        LAYER(sk.r,.40,.0,.002)
        if(eh>sk.r-.07&&eh<sk.r)c=mix(c,mix(fg,vec3(.9),.5),smoothstep(.20,.26,sk.r)*smoothstep(sk.r-.07,sk.r-.02,eh+(nb2-.5)*.06)*.6*snow);
        LAYER(sk.g,.52,-.01,.002)
        LAYER(sk.b,.56,-.015,.0025)
        LAYER(sk.a,.50,-.02,.004)
        // bancos de névoa que passam devagar
        c=mix(c,fg,smoothstep(.40,.78,nb*.6+nb2*.4)*smoothstep(.11,.01,el)*.85);
        c=mix(c,fg,smoothstep(.012,-.03,el));c+=flash*vec3(.6,.7,.75)*(al*.6+.35);gl_FragColor=vec4(c,1.);}`}));
    dome.frustumCulled=false;dome.renderOrder=10;// depois dos opacos: o céu só é calculado onde aparece
    group.add(dome);own.push(dome.geometry,dome.material);
  }
  // ---- luzes: sun guarda a sombra do cenário (redesenhada só quando o foco anda); duel é a mesma luz, sem intensidade, só com os lutadores
  const sun=new THREE.DirectionalLight(p.sun,p.i),duel=new THREE.DirectionalLight(p.sun,0),hemi=new THREE.HemisphereLight(p.hs,p.hg,p.hi);
  const E={baixa:22,media:27,alta:36}[q],S={baixa:1024,media:1024,alta:2048}[q],E2=q==='alta'?20:q==='media'?12:15,S2=q==='baixa'?512:q==='media'?768:1024;
  for(const[l,e,s,b]of[[sun,E,S,-.0009],[duel,E2,S2,-.0012]]){l.castShadow=true;l.shadow.mapSize.set(s,s);const c=l.shadow.camera;c.left=c.bottom=-e;c.right=c.top=e;c.near=1;c.far=150;l.shadow.bias=b;l.shadow.normalBias=l===sun?.05:.02;l.shadow.radius=q==='baixa'?.9:q==='alta'?1.5:1.25;l.shadow.intensity=p.night?.8:p.time==='entardecer'?.82:.9;group.add(l,l.target);}
  sun.shadow.autoUpdate=false;group.add(hemi);
  U.uSky.value.copy(p.hor).lerp(p.zen,.35);U.uRim.value.copy(p.sun).multiplyScalar(p.i*.22).add(p.hs.clone().multiplyScalar(p.hi*.25));U.uWet.value=p.wet;U.uWind.value.set(Math.sin(az+1.9),Math.cos(az+1.9),p.wind);
  G.scene.background=p.fog.clone();G.scene.fog=new THREE.Fog(p.fog.clone(),p.n,p.f);
  // atmosfera lida pelo pós: névoa por altura, raios, brilho e foco do fundo
  const baseRays=p.wet?0:(p.night?.12:p.time==='dia'?(home?.08:.2):p.time==='entardecer'?(arena?.3:.5):.75)*(p.weather==='nevoa'?.5:1);
  const atmo=G.atmo={haze:new THREE.Vector3(p.haze.r,p.haze.g,p.haze.b),sun:new THREE.Vector3(p.sun.r,p.sun.g,p.sun.b).multiplyScalar(p.night?.35:p.wet?.6:arena?.72:1.0),dir,density:0,base:0,falloff:p.ry>.3?.16:.22,max:.85,dof:.75,bloom:p.night?1.1:.75,rays:skipSky?0:baseRays};
  // base estável para encaixar a sombra nos texels
  const z=dir.clone(),x=new THREE.Vector3(0,1,0).cross(z).normalize(),y=new THREE.Vector3().crossVectors(z,x),ctr=new THREE.Vector3(),last=new THREE.Vector3(1e6,0,0),wide=new THREE.Vector3();
  const snap=(l,ax,ay,az_,t)=>{const u=Math.round((ax*x.x+ay*x.y+az_*x.z)/t)*t,v=Math.round((ax*y.x+ay*y.y+az_*y.z)/t)*t,w=ax*z.x+ay*z.y+az_*z.z;ctr.set(0,0,0).addScaledVector(x,u).addScaledVector(y,v).addScaledVector(z,w);l.target.position.copy(ctr);l.position.copy(ctr).addScaledVector(z,75);};
  const shScene=new THREE.Scene(),shCam=new THREE.OrthographicCamera(-1,1,1,-1,.1,1),shRT=new THREE.WebGLRenderTarget(4,4);shCam.position.set(0,-9000,0);shCam.rotation.x=-Math.PI/2;shCam.updateMatrixWorld();shScene.children=[group];const vis=[];
  let fl=0,next=rng.range(5,12),dirty=true;
  return{dir,az,sun,preset:p,strike:0,touch(){dirty=true;},
    setIso(on){if(dome)dome.visible=!on;atmo.rays=on?0:baseRays;},
    // troca de qualidade sem refazer o mapa: na 'baixa' o mapa dos lutadores é limpo uma vez e deixa de ser redesenhado
    setTier(low){duel.shadow.autoUpdate=!low;duel.shadow.needsUpdate=true;},
    // redesenha o mapa dos objetos parados: só os lançadores entram, em um passe à parte que não toca na tela
    statics(flora){const R=G.renderer;dirty=false;last.copy(wide);snap(sun,wide.x,wide.y,wide.z,2*E/S);flora.castShadows(wide.x,wide.z,E+6);group.updateMatrixWorld();
      vis.length=0;for(const o of group.children){vis.push(o.visible);if(o.isLight||o===sun.target||o===duel.target)continue;const c=o.userData.caster;o.visible=!!c;o.castShadow=!!c;}
      const rt=R.getRenderTarget(),ar=R.info.autoReset;shScene.fog=G.scene.fog;sun.shadow.needsUpdate=true;const da=duel.shadow.autoUpdate,dn=duel.shadow.needsUpdate;duel.shadow.autoUpdate=duel.shadow.needsUpdate=false;R.info.autoReset=false;R.setRenderTarget(shRT);try{R.render(shScene,shCam);}finally{R.setRenderTarget(rt);R.info.autoReset=ar;duel.shadow.autoUpdate=da;duel.shadow.needsUpdate=dn;
        group.children.forEach((o,i)=>{o.visible=vis[i];if(!o.isLight)o.castShadow=false;});}},
    update(dt,f,cam,flora){atmo.base+=(f.y-1-atmo.base)*Math.min(1,dt*.8||1);const e=cam.matrixWorld.elements,l=Math.hypot(e[8],e[10])||1,ux=e[8]/l,uz=e[10]/l;
      snap(duel,f.x-ux*E2*.3,f.y,f.z-uz*E2*.3,2*E2/S2);wide.set(f.x-ux*E*.3,f.y,f.z-uz*E*.3);if(dirty||wide.distanceToSquared(last)>100)this.statics(flora);
      if(p.wet){next-=dt;if(next<0){fl=1;next=rng.range(9,22);this.strike=rng.range(.5,1.8);}fl=Math.max(0,fl-dt*2.4);const k=fl*fl*(.6+.4*Math.sin(fl*40));if(su)su.flash.value=k;hemi.intensity=p.hi*(1+k*1.6);if(this.strike>0){this.strike-=dt;if(this.strike<=0)G.audio?.sfx?.('thunder',{vol:.7});}}
    },dispose(){if(G.atmo===atmo)G.atmo=null;shScene.children=[];shRT.dispose();for(const o of own)o.dispose();for(const l of[sun,duel]){l.shadow.map?.dispose();l.dispose();}hemi.dispose();}};
}
