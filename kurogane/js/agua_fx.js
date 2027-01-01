import {U,FADE} from './world_mat.js';
// Água anime barata (um só desenho), céu pintado, chuva, juncos, lanternas boiando e o contorno das peças.
import * as THREE from 'three';
const C=h=>new THREE.Color(h),FIM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const MASK=512,AREA=96;// máscara assada: R altura do fundo, G proximidade de estacas/cascos, B halo das lanternas

export function bakeMask(ground,solidos,lanternas,area=AREA){
  const c=document.createElement('canvas');c.width=c.height=MASK;const x=c.getContext('2d'),k=MASK/area,P=v=>(v+area/2)*k;
  const prox=document.createElement('canvas');prox.width=prox.height=MASK;const a=prox.getContext('2d');a.fillStyle='#000';a.fillRect(0,0,MASK,MASK);a.globalCompositeOperation='lighter';
  for(const s of solidos){a.save();a.translate(P(s.x),P(s.z));a.rotate(-(s.yaw||0));const rx=(s.hw??s.r)*k,rz=(s.hd??s.r)*k,m=.45*k;
    for(let i=6;i>=1;i--){const e=m*i/6;a.fillStyle=s.leve?'rgba(255,255,255,.085)':'rgba(255,255,255,.17)';a.beginPath();if(s.hw!=null)a.roundRect(-rx-e,-rz-e,2*(rx+e),2*(rz+e),e+2);else a.arc(0,0,rx+e,0,7);a.fill();}a.restore();}
  const halo=document.createElement('canvas');halo.width=halo.height=MASK;const b=halo.getContext('2d');b.fillStyle='#000';b.fillRect(0,0,MASK,MASK);b.globalCompositeOperation='lighter';
  for(const l of lanternas){const R=(l.r||.75)*k,g=b.createRadialGradient(P(l.x),P(l.z),0,P(l.x),P(l.z),R);g.addColorStop(0,`rgba(255,255,255,${l.a??1})`);g.addColorStop(.45,`rgba(255,255,255,${(l.a??1)*.45})`);g.addColorStop(1,'rgba(255,255,255,0)');b.fillStyle=g;b.fillRect(P(l.x)-R,P(l.z)-R,2*R,2*R);}
  const A=a.getImageData(0,0,MASK,MASK).data,B=b.getImageData(0,0,MASK,MASK).data,im=x.createImageData(MASK,MASK),d=im.data;
  for(let j=0;j<MASK;j++)for(let i=0;i<MASK;i++){const o=(j*MASK+i)*4,h=ground((i+.5)/k-area/2,(j+.5)/k-area/2);d[o]=Math.max(0,Math.min(255,(h+2)/3*255));d[o+1]=A[o];d[o+2]=B[o];d[o+3]=255;}
  const t=new THREE.DataTexture(new Uint8Array(d.buffer),MASK,MASK,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}

export function createWater(mask,p,area=AREA){
  const u={uT:{value:0},uLv:{value:0},uMask:{value:mask},uRaso:{value:C(p.raso)},uFundo:{value:C(p.fundo)},uCeu:{value:C(p.refl??p.hor)},uAlto:{value:C(p.reflAlto??p.mid)},uEspuma:{value:C(p.espuma)},uLant:{value:C(p.lant)},uK:{value:p.kLant},uChuva:{value:p.chuva?1:0},
    uSol:{value:p.solDir.clone()},uSolC:{value:C(p.sol).multiplyScalar(p.brilho)},uOnda:{value:Array.from({length:8},()=>new THREE.Vector4(0,0,9,0))},fogColor:{value:C(p.fog)},fogNear:{value:p.n},fogFar:{value:p.f}};
  const m=new THREE.ShaderMaterial({uniforms:u,
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 vW;uniform float uT,uLv,uK,uChuva,fogNear,fogFar;uniform sampler2D uMask;uniform vec3 uRaso,uFundo,uCeu,uAlto,uEspuma,uLant,uSol,uSolC,fogColor;uniform vec4 uOnda[8];
    float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
    float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
    void main(){vec2 p=vW.xz;vec4 m=texture2D(uMask,p/${area}.+.5);float fundoY=m.r*3.-2.,prof=uLv-fundoY;if(prof<-.01)discard;
      float n1=nz(p*.9+vec2(uT*.16,uT*.07)),n2=nz(p*2.3-vec2(uT*.11,-uT*.19));vec2 w=vec2(n1-.5,n2-.5);
      vec3 V=normalize(cameraPosition-vW);float dist=length(cameraPosition.xz-p);
      float t=smoothstep(.02,1.35,prof+w.x*.22);vec3 c=mix(uRaso,uFundo,floor(t*3.+.5)/3.*.6+t*.4);
      c*=.93+.14*smoothstep(.46,.54,nz(p*.33+vec2(uT*.03,0.)));// manchas largas pintadas
      // reflexo falso do céu: cresce com o ângulo rasante e quebra em pinceladas deitadas
      float fr=pow(1.-clamp(V.y+w.y*.12,0.,1.),2.6);vec3 ceu=mix(uCeu,uAlto,smoothstep(.1,.6,V.y));c=mix(c,ceu,clamp(fr*.92,0.,.88));
      float longe=smoothstep(6.,24.,dist),perto=1.-smoothstep(3.,11.,dist);
      // ondas curtas e curvas: traço fino, de borda macia e fraco perto da câmera
      float onda=nz(vec2(p.x*1.3+w.x*1.2,(p.y+sin(p.x*1.7+uT*.6)*.16+w.y*.5)*5.2+uT*.45));float risco=mix(smoothstep(.66,.9,onda)*nz(p*.8-vec2(uT*.1,0.)),.07,longe);c=mix(c,ceu*1.14,risco*(.18+.45*fr)*(1.-perto*.4));
      // caminho do sol ou da lua
      vec2 sd=normalize(uSol.xz),vd=normalize(p-cameraPosition.xz);float al=max(0.,dot(sd,vd));float fa=pow(al,40.);float br=smoothstep(.55,.72,nz(vec2(dot(p,vec2(sd.y,-sd.x))*2.2,dot(p,sd)*6.+uT*1.3)));br=mix(br,.3,smoothstep(12.,34.,dist));c+=uSolC*fa*br*smoothstep(5.,20.,dist);
      // lanternas: o halo assado é lido mais longe da câmera, esticado e tremido
      float l=0.;vec2 lado=vec2(-vd.y,vd.x)*(w.x*.5+sin(p.x*vd.y*7.-p.y*vd.x*7.+uT*2.1)*.07);
      for(int i=0;i<6;i++){float s=float(i)*.62;float q=texture2D(uMask,(p+vd*s+lado*(.3+s*.35))/${area}.+.5).b;l=max(l,q*(1.-float(i)*.14));}
      float corte=.66+.34*smoothstep(.28,.66,nz(vec2(dot(p,vd)*7.5-uT*.8,dot(p,vec2(-vd.y,vd.x))*2.6)));corte=mix(corte,.8,longe);
      c+=uLant*(smoothstep(.08,.7,l)*.55+smoothstep(.4,.9,l)*mix(.6,.3,perto))*corte*uK;
      // espuma: borda da margem e anel em volta de estacas e cascos
      // espuma só onde há margem: o fundo ondulado não faz manchas
      float margem=smoothstep(-.275,-.23,fundoY);float borda=1.-smoothstep(.02,.13,prof+w.y*.05);float fio=(1.-smoothstep(.014,.03,abs(prof-.19-sin(uT*.9+p.x*1.7+p.y*1.3)*.035)))*step(.42,n1);
      float est=m.g+w.x*.16+sin(uT*1.6+p.x*2.+p.y*2.6)*.035;float anel=smoothstep(.7,.98,est)*(1.-longe*.6),anel2=(1.-smoothstep(.015,.045,abs(est-.38)))*step(.56,n2)*(1.-longe);
      c=mix(c,uEspuma,clamp((borda*(1.-longe*.45)+fio*.65*(1.-longe))*margem+anel*.72+anel2*.4,0.,1.)*(1.-perto*.4));
      // ondas de passos
      float on=0.;for(int i=0;i<8;i++){vec4 o=uOnda[i];if(o.w<=0.)continue;float d=length(p-o.xy),rr=.12+o.z*1.05;on+=(1.-smoothstep(.02,.065,abs(d-rr)))*o.w*(1.-clamp(o.z/1.3,0.,1.));}
      c=mix(c,uEspuma,clamp(on,0.,1.)*.8);
      if(uChuva>0.){for(int k=0;k<2;k++){vec2 g=p*(2.8+float(k))+float(k)*7.3,i=floor(g),f=fract(g)-.5;float a=fract(uT*.9+h2(i));vec2 o=vec2(h2(i+3.1),h2(i+8.7))-.5;float d=length(f-o*.4);c=mix(c,uEspuma,(1.-smoothstep(.015,.045,abs(d-a*.3)))*(1.-a)*.4*(1.-smoothstep(9.,18.,dist)));}}
      float fz=smoothstep(fogNear,fogFar,length(cameraPosition-vW));c=mix(c,fogColor,fz);gl_FragColor=vec4(c,1.);${FIM}}`});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(area*2,area*2),m);mesh.rotation.x=-Math.PI/2;mesh.frustumCulled=false;
  let i=0,aw=[];
  return{mesh,u,set level(v){u.uLv.value=v;mesh.position.y=v;},get level(){return u.uLv.value;},
    ripple(x,z,k=1,age=0){u.uOnda.value[i].set(x,z,age,k);i=(i+1)%8;},
    update(dt){u.uT.value+=dt;for(const o of u.uOnda.value)if(o.w>0){o.z+=dt;if(o.z>1.3)o.w=0;}},dispose(){mesh.geometry.dispose();m.dispose();mask.dispose();}};}

export function createSky(p){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uZen:{value:C(p.zen)},uMid:{value:C(p.mid)},uHor:{value:C(p.hor)},uFog:{value:C(p.fog)},uNuv:{value:C(p.nuvem)},uM1:{value:C(p.monte)},uSol:{value:p.solDir.clone()},uSolC:{value:C(p.sol)},uT:{value:0},uN:{value:p.night?1:0},uDisco:{value:p.chuva?0:1}},
    vertexShader:'varying vec3 vD;void main(){vD=position;vec4 q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q.xyww;}',
    fragmentShader:`varying vec3 vD;uniform vec3 uZen,uMid,uHor,uFog,uNuv,uM1,uSol,uSolC;uniform float uT,uN,uDisco;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(vD);float y=d.y,az=atan(d.x,d.z);
      vec3 c=mix(uHor,uMid,smoothstep(.02,.22,y));c=mix(c,uZen,smoothstep(.2,.6,y));
      vec2 a=normalize(d.xz+vec2(1e-5));// coordenada em círculo: sem emenda atrás
      float nv=n(a*3.2+vec2(y*9.+uT*.006,y*17.))*.65+n(a*9.+vec2(y*23.,y*40.))*.35;c=mix(c,uNuv,smoothstep(.55,.62,nv)*smoothstep(.05,.13,y)*(1.-smoothstep(.3,.5,y))*.85);
      float s=dot(d,normalize(uSol));c+=uSolC*(smoothstep(.9985-uN*.0004,.9989-uN*.0004,s)*uDisco+pow(max(s,0.),24.)*.22);
      if(uN>.5)c+=vec3(.8,.88,1.)*step(.9975,h(floor(vec2(az*190.,y*190.))))*smoothstep(.16,.3,y);
      for(int k=0;k<2;k++){float fk=float(k);float r=.035+.05*n(a*3.+fk*9.)+.11*pow(n(a*1.6+fk*4.3+2.),2.)-fk*.035+.006*n(a*34.+fk);
        vec3 mc=mix(uM1,uFog,.55-fk*.3);c=mix(c,mc,smoothstep(.002,-.002,y-r));}
      c=mix(uFog,c,smoothstep(-.005,.07,y));gl_FragColor=vec4(c,1.);${FIM}}`});
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(50,32,20),m);mesh.frustumCulled=false;mesh.renderOrder=-10;mesh.onBeforeRender=(r,s,cam)=>{mesh.position.copy(cam.position);mesh.updateMatrixWorld();};
  return{mesh,u:m.uniforms,dispose(){mesh.geometry.dispose();m.dispose();}};}

export function createRain(n=700){
  const P=new Float32Array(n*6),E=new Float32Array(n*2);let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<n;i++){const x=r()*22,y=r()*12,z=r()*22;P.set([x,y,z,x,y,z],i*6);E[i*2+1]=1;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('e',new THREE.BufferAttribute(E,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0}},vertexShader:'attribute float e;uniform float uT;varying float vA;void main(){vec3 q=position;q.y=mod(q.y-uT*11.,12.);q.xz=mod(q.xz-cameraPosition.xz+11.,22.)-11.+cameraPosition.xz;q.y+=cameraPosition.y-6.+e*.42;q.x+=e*.06;vec4 mv=viewMatrix*vec4(q,1.);vA=smoothstep(1.,3.,-mv.z)*(1.-smoothstep(9.,14.,-mv.z))*(1.-e*.7);gl_Position=projectionMatrix*mv;}',
    fragmentShader:`varying float vA;void main(){gl_FragColor=vec4(.72,.84,.86,vA*.45);${FIM}}`});
  const mesh=new THREE.LineSegments(g,m);mesh.frustumCulled=false;mesh.renderOrder=8;return{mesh,u:m.uniforms,dispose(){g.dispose();m.dispose();}};}

// juncos: uma touceira de lâminas curvas e taboas, instanciada; balança no vento
export function createReeds(lists,p){
  const V=[],Col=[],I=[];let s=11;const r=(a,b)=>a+(b-a)*((s=(s*16807)%2147483647)/2147483647);
  const lamina=(x,z,h,lean,a,w,c0,c1)=>{const f=V.length/3,N=2;for(let i=0;i<=N;i++){const t=i/N,off=lean*t*t,ww=w*(1-t*.92),cx=x+Math.sin(a)*off,cz=z+Math.cos(a)*off,y=h*t*(1-.12*t*Math.abs(lean));
      V.push(cx-Math.cos(a)*ww,y,cz+Math.sin(a)*ww,cx+Math.cos(a)*ww,y,cz-Math.sin(a)*ww);const c=c0.clone().lerp(c1,t);Col.push(c.r,c.g,c.b,c.r,c.g,c.b);}for(let i=0;i<N;i++){const k=f+i*2;I.push(k,k+1,k+3,k,k+3,k+2);}};
  for(let i=0;i<8;i++)lamina(r(-.35,.35),r(-.35,.35),r(.7,1.6),r(-.55,.55),r(0,6.28),r(.022,.045),C(0x1f3f33),C(i%4?0x7f9d5a:0xb7a760));
  for(let i=0;i<2;i++){const x=r(-.25,.25),z=r(-.25,.25),h=r(1.25,1.75);lamina(x,z,h,.04,r(0,6),.012,C(0x3d5a3a),C(0x8a9a5a));for(const a of[0,1.571])lamina(x,z,.001,0,a,.001,C(0),C(0));
    const f=V.length/3,c=C(0x5a3a22);for(const[y,w]of[[h-.02,.012],[h+.02,.04],[h+.2,.04],[h+.25,.01]])for(let q=0;q<5;q++){V.push(x+Math.sin(q*1.2566)*w,y,z+Math.cos(q*1.2566)*w);Col.push(c.r,c.g,c.b);}
    for(let j=0;j<3;j+=1)for(let q=0;q<5;q++){const a=f+j*5+q,b=f+j*5+(q+1)%5;I.push(a,b,b+5,a,b+5,a+5);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Col,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(V.map((_,i)=>i%3===1?1:0),3));g.setIndex(I);
  const u={value:0},m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{sh.uniforms.uV=u;sh.vertexShader='uniform float uV;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float f=instanceMatrix[3].x*1.7+instanceMatrix[3].z;transformed.x+=sin(uV*1.8+f+position.y)*.07*position.y*position.y;}');};
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);
  const meshes=lists.map(list=>{const mesh=new THREE.InstancedMesh(g,m,list.length);list.forEach((o,i)=>mesh.setMatrixAt(i,M.compose(new THREE.Vector3(o.x,o.y,o.z),q.setFromAxisAngle(Y,o.a),new THREE.Vector3(o.s,o.s,o.s))));mesh.computeBoundingSphere();return mesh;});
  return{meshes,u,dispose(){g.dispose();m.dispose();for(const x of meshes)x.dispose();}};}

// lanternas de papel boiando: barquinho de madeira e a caixa de papel acesa (um desenho), mais o halo (outro)
export function createLanterns(list,p){
  const V=[],Col=[],I=[];
  const caixa=(w0,w1,y0,y1,c0,c1,c=C(c0),d=C(c1))=>{for(let q=0;q<4;q++){const a=q*1.5708+.785,b=a+1.5708,f=V.length/3;for(const[an,y,w,k]of[[a,y0,w0,c],[b,y0,w0,c],[b,y1,w1,d],[a,y1,w1,d]]){V.push(Math.sin(an)*w,y,Math.cos(an)*w);const s=q%2?.82:1;Col.push(k.r*s,k.g*s,k.b*s);}I.push(f,f+1,f+2,f,f+2,f+3);}};
  const quente=C(0xfff0c0).multiplyScalar(p.kPapel),ambar=C(0xff9a3a).multiplyScalar(p.kPapel*.9),mad=C(0x3a2416);
  caixa(.26,.29,-.02,.055,0,0,mad,mad);caixa(.29,0,.055,.056,0,0,mad,mad);caixa(.15,.17,.06,.2,0,0,quente,ambar);caixa(.17,.15,.2,.36,0,0,ambar,C(0xe0662a).multiplyScalar(p.kPapel*.8));caixa(.163,.163,.355,.385,0,0,mad,mad);caixa(.172,.172,.185,.2,0,0,mad,mad);
  for(let q=0;q<4;q++){const a=q*1.5708+.785,x=Math.sin(a)*.162,z=Math.cos(a)*.162,f=V.length/3;V.push(x-.012,.06,z,x+.012,.06,z,x+.012,.37,z,x-.012,.37,z);for(let k=0;k<4;k++)Col.push(mad.r,mad.g,mad.b);I.push(f,f+1,f+2,f,f+2,f+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Col,3));g.setIndex(I);
  const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),mesh=new THREE.InstancedMesh(g,m,list.length);mesh.frustumCulled=false;
  const hg=new THREE.BufferGeometry(),HP=new Float32Array(list.length*3);hg.setAttribute('position',new THREE.BufferAttribute(HP,3));
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,200,110,1)');gr.addColorStop(.35,'rgba(255,150,60,.35)');gr.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
  const hm=new THREE.PointsMaterial({map:new THREE.CanvasTexture(c),size:1.5,transparent:true,opacity:p.halo,depthWrite:false,blending:THREE.AdditiveBlending}),halo=new THREE.Points(hg,hm);halo.frustumCulled=false;
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),E=new THREE.Euler(),S=new THREE.Vector3(1,1,1),P=new THREE.Vector3();let t=0;
  const update=(dt,lv)=>{t+=dt;list.forEach((o,i)=>{const b=Math.sin(t*1.3+i*2.1);P.set(o.x+Math.sin(t*.21+i)*.12,lv+.015+b*.02,o.z+Math.cos(t*.17+i*3)*.12);mesh.setMatrixAt(i,M.compose(P,q.setFromEuler(E.set(b*.04,i*1.9,Math.cos(t*1.1+i)*.04)),S));HP.set([P.x,P.y+.22,P.z],i*3);});mesh.instanceMatrix.needsUpdate=true;hg.attributes.position.needsUpdate=true;};
  update(0,0);return{objs:[mesh,halo],tom(c){m.color.set(c);hm.color.set(c);},update,dispose(){g.dispose();m.dispose();hg.dispose();hm.map.dispose();hm.dispose();mesh.dispose();}};}

// contorno anime: casca invertida com normais suavizadas; largura constante na tela de perto, some na névoa
export function outline(geo,cor=0x0c1a1e,fora=[]){
  const P=geo.attributes.position,N=geo.attributes.normal,map=new Map(),key=i=>Math.round(P.getX(i)*200)+'_'+Math.round(P.getY(i)*200)+'_'+Math.round(P.getZ(i)*200),H=new Float32Array(P.count*3);
  for(let i=0;i<P.count;i++){const k=key(i);let v=map.get(k);if(!v)map.set(k,v=[0,0,0]);v[0]+=N.getX(i);v[1]+=N.getY(i);v[2]+=N.getZ(i);}
  for(let i=0;i<P.count;i++){const v=map.get(key(i)),l=Math.hypot(...v)||1;H.set([v[0]/l,v[1]/l,v[2]/l],i*3);}
  geo.setAttribute('hn',new THREE.BufferAttribute(H,3));
  const m=new THREE.MeshBasicMaterial({color:cor,side:THREE.BackSide});
  // o contorno engrossa pela distância e se dissolve junto com o muro que ele desenha
  m.onBeforeCompile=s=>{s.uniforms.uPl=U.uPl;s.uniforms.uIso=U.uIso;
    s.vertexShader='attribute vec3 hn;varying vec3 vWo;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWo=(modelMatrix*vec4(position,1.)).xyz;\n{vec4 q=modelViewMatrix*vec4(position+hn*.018,1.);float d=clamp(-q.z,1.,30.);q=modelViewMatrix*vec4(position+hn*(.0028*d+.006),1.);gl_Position=projectionMatrix*q;}');
    s.fragmentShader='varying vec3 vWo;\n'+FADE+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(kfade(vWo,-(viewMatrix*vec4(vWo,1.)).z)<.5)discard;');};
  m.customProgramCacheKey=()=>'agua-contorno';
  if(!fora.length)return new THREE.Mesh(geo,m);
  const I=geo.index.array,J=[];let de=0;for(const[a,b]of fora){for(let i=de;i<a;i++)J.push(I[i]);de=b;}for(let i=de;i<I.length;i++)J.push(I[i]);
  const c=new THREE.BufferGeometry();for(const k in geo.attributes)c.setAttribute(k,geo.attributes[k]);c.setIndex(J);c.boundingSphere=geo.boundingSphere;const o=new THREE.Mesh(c,m);o.userData.geo=c;return o;}
