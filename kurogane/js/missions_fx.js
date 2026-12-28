// Peças das missões novas: fogo-fátuo desenhado (núcleo claro, línguas recortadas, fagulhas, luz no chão)
// e a estaca selada (pedra rachada, shimenawa, talismãs de papel) que ancora o pilar de névoa.
import * as THREE from 'three';
import {U} from './world_mat.js';

const SPARKS=7;
// n fogos em um desenho (chama + fagulhas) e um para a luz no chão. set(i,x,y,z,força,tamanho,chão)
export function wisps(n){
  const N=n*(1+SPARKS),P=new Float32Array(N*3),A=new Float32Array(N*4),q=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();
  g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);g.instanceCount=N;
  const aP=new THREE.InstancedBufferAttribute(P,3),aA=new THREE.InstancedBufferAttribute(A,4);g.setAttribute('ip',aP);g.setAttribute('ia',aA);// ia: força, tamanho, semente, tipo
  for(let i=0;i<n;i++)for(let j=0;j<=SPARKS;j++){const k=i*(1+SPARKS)+j;A[k*4+2]=i*1.7+j*.61;A[k*4+3]=j?1:0;}
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uT},blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec3 ip;attribute vec4 ia;uniform float uT;varying vec2 v;varying vec4 a;
void main(){v=uv;a=ia;vec3 c=ip;vec2 s=vec2(1.15,1.75)*ia.y;
if(ia.w>.5){float f=fract(uT*(.45+fract(ia.z*.37)*.4)+ia.z*.29);c+=vec3(sin(ia.z*9.+uT*1.3)*.42,f*1.7-.35,cos(ia.z*7.+uT)*.42)*ia.y;s=vec2(.09,.13)*ia.y*(1.-f);}
vec4 p=viewMatrix*vec4(c,1.);p.xy+=position.xy*s;if(ia.w<.5)p.y+=s.y*.16;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying vec4 a;uniform float uT;
void main(){if(a.x<=0.)discard;vec2 p=v-vec2(.5,.33);
if(a.w>.5){float d=abs(v.x-.5)*2.+abs(v.y-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(vec3(.6,.95,1.)*a.x,a.x*.7);return;}
float t=uT*5.+a.z,h=clamp(p.y/.64,0.,1.);
p.x+=sin(p.y*13.-t)*.045*h+sin(p.y*27.-t*1.7)*.022*h;
// gota com três línguas recortadas que sobem
float w=.30*sqrt(max(0.,1.-pow(min(1.,abs(p.y)/(p.y<0.?.26:.62)),2.)))*(p.y<0.?1.:1.-h*.55);
float teeth=abs(fract(p.y*3.4-t*.16)-.5)*2.;w*=1.-h*.55*teeth;
float d=abs(p.x)-w;float side=abs(abs(p.x)-(.17-.10*h))-.045*(1.-h);if(p.y>.02&&p.y<.50+.07*sin(t+p.x*9.))d=min(d,side+.012*sin(t*1.3));
float body=smoothstep(.008,-.004,d),line=smoothstep(.040,.026,d)-body;
float core=smoothstep(.006,-.006,length(vec2(p.x*1.55,(p.y+.015)*(p.y<0.?1.2:.62)))-.15),mid=smoothstep(.006,-.006,d+.075);
vec3 c=mix(vec3(.02,.33,.78),vec3(.16,.82,.98),mid);c=mix(c,vec3(.93,1.,1.),core);
float halo=pow(max(0.,1.-length(vec2((v.x-.5)*2.,(v.y-.38)*1.7))),2.)*.55*(1.-body);
float al=max(body*.96,line*.85);vec3 o=c*body+vec3(.01,.05,.16)*line*.85+vec3(.15,.6,.9)*halo;
gl_FragColor=vec4(o*a.x,al*a.x);}`});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=8;
  const gm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
  const cv=document.createElement('canvas');cv.width=cv.height=64;{const x=cv.getContext('2d'),r=x.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(90,210,255,.85)');r.addColorStop(.45,'rgba(40,130,220,.35)');r.addColorStop(1,'rgba(20,60,160,0)');x.fillStyle=r;x.fillRect(0,0,64,64);}
  gm.map=new THREE.CanvasTexture(cv);const lg=new THREE.PlaneGeometry(1,1);lg.rotateX(-Math.PI/2);
  const light=new THREE.InstancedMesh(lg,gm,n);light.frustumCulled=false;light.renderOrder=5;const D=new THREE.Object3D();D.scale.setScalar(0);D.updateMatrix();for(let i=0;i<n;i++)light.setMatrixAt(i,D.matrix);
  const obj=new THREE.Group();obj.add(light,mesh);
  return{obj,set(i,x,y,z,k,s=1,floor){
      for(let j=0;j<=SPARKS;j++){const o=i*(1+SPARKS)+j;P.set([x,y,z],o*3);A[o*4]=k;A[o*4+1]=s;}aP.needsUpdate=aA.needsUpdate=true;
      D.position.set(x,(floor??y-1)+.09,z);D.scale.setScalar(k>0?s*(3.4+.25*Math.sin(U.uT.value*9+i*2))*Math.min(1,k):0);D.updateMatrix();light.setMatrixAt(i,D.matrix);light.instanceMatrix.needsUpdate=true;},
    dispose(){g.dispose();q.dispose();m.dispose();lg.dispose();gm.map.dispose();gm.dispose();light.dispose();}};
}

// ---- estaca selada ----
function build(seed){
  const P=[],C=[],col=new THREE.Color();let r=seed*97+13;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  const tri=(a,b,c,hex,k=1)=>{col.setHex(hex).multiplyScalar(k);for(const v of[a,b,c]){P.push(v[0],v[1],v[2]);C.push(col.r,col.g,col.b);}};
  const quad=(a,b,c,d,hex,k)=>{tri(a,b,c,hex,k);tri(a,c,d,hex,k);};
  // duas metades de pedra rachada, com a fresta no meio por onde a chama aparece
  const rock=(side,H)=>{const rows=[[0,.34],[.45,.33],[.95,.27],[1.45,.24],[H,.05]],ring=rows.map(([y,w],i)=>{const lean=side*(.02+y*.015),gap=side*(i===0||i===4?.035:.10+(i===2?.05:0)+rnd()*.035),j=()=>(rnd()-.5)*.11;
      return[[gap+lean,y,w*.8+j()],[side*(w+.08)+lean+j(),y+j(),w*.55],[side*(w+.13)+lean+j(),y+j(),-w*.35],[gap+lean,y,-w*.8+j()]];});
    const F=(a,b,c,d,h,k)=>side>0?quad(a,b,c,d,h,k):quad(d,c,b,a,h,k);
    for(let i=0;i<4;i++){const A=ring[i],B=ring[i+1],shade=1-i*.02+(rnd()-.5)*.14;F(A[0],A[1],B[1],B[0],0x6d6f70,shade);F(A[1],A[2],B[2],B[1],i?0x55595c:0x46553c,shade);F(A[2],A[3],B[3],B[2],0x4a4f56,shade);F(A[3],A[0],B[0],B[3],0x2c3a48,1);}
    const t=ring[4];F(t[0],t[1],t[2],t[3],0x86897f,1);};
  rock(-1,1.86);rock(1,1.66);
  // shimenawa: corda de palha torcida ao redor das duas metades
  const rope=(y,R,th,tw)=>{const S=36,M=6,pt=(i,j)=>{const a=i/S*6.2832,b=j/M*6.2832+a*tw,t=th*(1+.16*Math.sin(a*14+j*2.1)),sag=-.05*Math.cos(a);return[Math.sin(a)*(R+Math.cos(b)*t),y+sag+Math.sin(b)*t,Math.cos(a)*(R*.8+Math.cos(b)*t)];};
    for(let i=0;i<S;i++)for(let j=0;j<M;j++)quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),(j+Math.floor(i/2))%3?0xd9bd74:0xa9863f);};
  rope(1.4,.47,.085,6);rope(.3,.55,.04,5);
  // shide: papéis brancos em zigue-zague pendurados na corda
  const shide=(a)=>{const s=Math.sin(a),c=Math.cos(a),R=.49,at=(u,y)=>[s*R+c*u,y,c*R*.84-s*u];let y=1.36,u=-.06;
    for(let i=0;i<3;i++){const dx=i%2?-.075:.075;quad(at(u,y),at(u+.105,y),at(u+.105+dx*.3,y-.15),at(u+dx*.3,y-.15),0xf6efdc,1-i*.05);u+=dx;y-=.135;}};
  for(const a of[.55,-.55,2.3,-2.3])shide(a);
  // ofuda: talismã colado na pedra, com o traço vermelho
  for(const side of[-1,1]){const x=side*.31,z=.30,quadZ=(x0,x1,y0,y1,dz,h)=>quad([x0,y0,z+dz],[x1,y0,z+dz],[x1,y1,z+dz-.015],[x0,y1,z+dz-.015],h,1);
    quadZ(x-.085,x+.085,.55,1.08,0,0xf1e4bd);quadZ(x-.012,x+.012,.62,1.0,.006,0xb8301f);quadZ(x-.055,x+.055,.91,.935,.007,0xb8301f);quadZ(x-.045,x+.045,.77,.795,.007,0xb8301f);quadZ(x-.03,x+.03,.66,.685,.007,0xb8301f);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g;
}
// casco do contorno: normais somadas por posição, para o traço não abrir nas quinas
function hullNormals(g){const P=g.attributes.position,N=g.attributes.normal,sum=new Map(),key=i=>`${Math.round(P.getX(i)*200)},${Math.round(P.getY(i)*200)},${Math.round(P.getZ(i)*200)}`;
  for(let i=0;i<P.count;i++){const k=key(i),v=sum.get(k)||[0,0,0];v[0]+=N.getX(i);v[1]+=N.getY(i);v[2]+=N.getZ(i);sum.set(k,v);}
  const out=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const v=sum.get(key(i)),l=Math.hypot(...v)||1;out.set([v[0]/l,v[1]/l,v[2]/l],i*3);}g.setAttribute('hn',new THREE.BufferAttribute(out,3));}

export function sealStake(i){
  const g=build(i+1);hullNormals(g);const dmg={value:0},flash={value:0};
  const mat=new THREE.MeshToonMaterial({vertexColors:true,side:THREE.DoubleSide});
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uDmg:dmg,uFl:flash});
    s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
    s.fragmentShader=`varying vec3 vO;uniform float uDmg,uFl;
float kh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float kn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float n=abs(kn(vO*4.3+7.)-.5),n2=abs(kn(vO*9.+2.)-.5);
// rachaduras: uma velha, e mais a cada golpe
float w=.012+uDmg*.035,c=smoothstep(w,w*.4,n);c=max(c,smoothstep(w*.8,w*.3,n2)*step(.5,uDmg));
totalEmissiveRadiance+=vec3(.15,.8,1.)*c*(.35+uDmg*1.3)+vec3(.6,.9,1.)*uFl*2.2+diffuseColor.rgb*.16;diffuseColor.rgb*=1.-.55*c;}`);};
  mat.customProgramCacheKey=()=>'kuro-estaca';
  const line=new THREE.MeshBasicMaterial({color:0x0c0d16,side:THREE.BackSide});
  line.onBeforeCompile=s=>{s.vertexShader='attribute vec3 hn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=hn*.028;');};
  line.customProgramCacheKey=()=>'kuro-estaca-traco';
  const obj=new THREE.Group(),a=new THREE.Mesh(g,mat),b=new THREE.Mesh(g,line);obj.add(a,b);
  return{obj,dmg,flash,dispose(){g.dispose();mat.dispose();line.dispose();}};
}

// papéis e lascas do estouro: um desenho só, some sozinho
export function paperBurst(n=60){
  const g=new THREE.PlaneGeometry(.13,.24),m=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:true}),mesh=new THREE.InstancedMesh(g,m,n),D=new THREE.Object3D(),C=new THREE.Color(),B=Array.from({length:n},()=>({t:0}));
  let k=0,live=false;D.scale.setScalar(0);D.updateMatrix();for(let i=0;i<n;i++){mesh.setMatrixAt(i,D.matrix);mesh.setColorAt(i,C.setHex(0xf6efdc));}mesh.frustumCulled=false;mesh.visible=false;
  return{obj:mesh,
    burst(x,y,z,count=20){for(let i=0;i<count;i++,k++){const b=B[k%n],a=i*2.399,s=1.4+(i%5)*.5;Object.assign(b,{t:1.8,x,y:y+(i%4)*.18,z,vx:Math.sin(a)*s,vz:Math.cos(a)*s,vy:2.2+(i%3),a,w:5+i%6,floor:y-1});mesh.setColorAt(k%n,C.setHex(i%4===3?0x8fe4ff:i%7===2?0xb8301f:0xf6efdc));}mesh.instanceColor.needsUpdate=true;live=true;mesh.visible=true;},
    update(dt){if(!live)return;live=false;for(let i=0;i<n;i++){const b=B[i];if(b.t>0){b.t-=dt;live=true;b.vy-=5*dt;const f=Math.exp(-1.8*dt);b.vx*=f;b.vz*=f;if(b.vy<-1.1)b.vy=-1.1;b.x+=(b.vx+Math.sin(b.a*1.7)*.4)*dt;b.y=Math.max(b.floor,b.y+b.vy*dt);b.z+=b.vz*dt;b.a+=b.w*dt;D.position.set(b.x,b.y,b.z);D.rotation.set(b.a*.7,b.a,b.a*.4);D.scale.setScalar(Math.max(0,Math.min(1,b.t*2)));}else D.scale.setScalar(0);D.updateMatrix();mesh.setMatrixAt(i,D.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.visible=live;},
    dispose(){g.dispose();m.dispose();mesh.dispose();}};
}
