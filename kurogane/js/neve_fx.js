import {U,FADE} from './world_mat.js';
// Efeitos da Montanha Nevada: céu com aurora, neve caindo, neve rasteira da rajada, bandeirolas, fumaça, halos e pegadas.
import * as THREE from 'three';
const C=h=>new THREE.Color(h),FIM='\n#include <colorspace_fragment>\n';

export function createCeu(p){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uZen:{value:C(p.zen)},uMid:{value:C(p.mid)},uHor:{value:C(p.hor)},uFog:{value:C(p.fog)},uM:{value:C(p.monte)},uNeve:{value:C(p.cume)},uSol:{value:p.solDir.clone()},uSolC:{value:C(p.sol)},uT:{value:0},uA:{value:p.aurora||0},uN:{value:p.night?1:0},uD:{value:p.nevasca?0:1}},
    vertexShader:'varying vec3 vD;void main(){vD=position;vec4 q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q.xyww;}',
    fragmentShader:`varying vec3 vD;uniform vec3 uZen,uMid,uHor,uFog,uM,uNeve,uSol,uSolC;uniform float uT,uA,uN,uD;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(vD);float y=d.y;vec2 a=normalize(d.xz+vec2(1e-5));
      vec3 c=mix(uHor,uMid,smoothstep(.04,.24,y));c=mix(c,uZen,smoothstep(.22,.62,y));
      if(uA>0.){for(int k=0;k<2;k++){float f=float(k),base=.17+f*.11+.07*n(a*2.3+f*7.+uT*.01),q=y-base,v=smoothstep(0.,.012,q)*exp(-max(q,0.)*(11.-f*3.));
        float fios=.45+.55*smoothstep(.35,.7,n(a*19.+f*3.+vec2(uT*.05,0.)));c+=mix(vec3(1.,.36,.55),vec3(.45,.55,1.),f)*v*fios*uA*.55;}}
      float s=dot(d,normalize(uSol));c+=uSolC*(smoothstep(.9986,.999,s)*uD+pow(max(s,0.),28.)*.2*uD);
      if(uN>.5)c+=vec3(.85,.9,1.)*step(.9972,h(floor(vec2(atan(d.x,d.z)*190.,y*190.))))*smoothstep(.14,.3,y);
      for(int k=0;k<2;k++){float fk=float(k),r=.06+.07*n(a*2.6+fk*9.)+.16*pow(n(a*1.3+fk*4.3+2.),2.)-fk*.045+.014*n(a*17.+fk)+.005*n(a*53.);
        float lin=r-.035-.03*n(a*11.+fk*3.)-.018*n(a*31.);vec3 mc=mix(y>lin?uNeve:uM,uFog,.5-fk*.28);c=mix(c,mc,smoothstep(.002,-.002,y-r));}
      c=mix(uFog,c,smoothstep(-.01,.08,y));gl_FragColor=vec4(c,1.);${FIM}}`});
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(50,32,20),m);mesh.frustumCulled=false;mesh.renderOrder=-10;mesh.onBeforeRender=(r,s,cam)=>{mesh.position.copy(cam.position);mesh.updateMatrixWorld();};
  return{mesh,u:m.uniforms,dispose(){mesh.geometry.dispose();m.dispose();}};
}

// flocos presos a uma caixa em volta da câmera; nada é desenhado a menos de 1,5 m dela
export function createNeve(n){
  const P=new Float32Array(n*3);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<n*3;i+=3)P.set([r()*24,r()*12,r()*24],i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uV:{value:new THREE.Vector2()},uH:{value:400}},
    vertexShader:`uniform float uT,uH;uniform vec2 uV;varying float a;void main(){vec3 q=position;float f=q.x*1.7+q.z;q.y=mod(q.y-uT*(.9+.5*fract(f)),12.);q.xz+=uV+vec2(sin(uT*.8+f),cos(uT*.6+f))*.35;q.xz=mod(q.xz-cameraPosition.xz+12.,24.)-12.+cameraPosition.xz;q.y+=cameraPosition.y-6.;
      vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;float d=-v.z;gl_PointSize=min(6.,uH*.016*(.6+.8*fract(f*3.1))/max(d,1.));a=smoothstep(1.5,2.6,d)*(1.-smoothstep(9.,13.,d));}`,
    fragmentShader:`varying float a;void main(){float k=(1.-smoothstep(.3,.5,length(gl_PointCoord-.5)))*a;if(k<.02)discard;gl_FragColor=vec4(.95,.97,1.,k*.85);${FIM}}`});
  const mesh=new THREE.Points(g,m);mesh.frustumCulled=false;mesh.renderOrder=8;return{mesh,u:m.uniforms,dispose(){g.dispose();m.dispose();}};
}

// riscos de neve correndo rente ao chão: o aviso e a rajada
export function createRasteira(n,altura){
  const c=document.createElement('canvas');c.width=64;c.height=16;const x=c.getContext('2d');for(let i=0;i<14;i++){const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');x.save();x.translate(8+(i*29%48),4+(i*7%9));x.scale(7+(i%4)*2,2+(i%3));x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore();}
  const tex=new THREE.CanvasTexture(c),M=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,.3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,map:tex,transparent:true,opacity:0,depthWrite:false}),n);M.frustumCulled=false;M.renderOrder=6;M.visible=false;
  let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647,L=Array.from({length:n},()=>({x:r()*22,z:r()*22,h:.04+r()*.3,l:.5+r()*1.6,v:.7+r()*.6})),m=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),P=new THREE.Vector3(),S=new THREE.Vector3();let t=0;
  return{mesh:M,update(dt,f,dx,dz,k){M.material.opacity=Math.min(.75,k*.75);M.visible=k>.02;if(!M.visible)return;t+=dt*(4+k*7);q.setFromAxisAngle(Y,Math.atan2(-dz,dx));
      L.forEach((o,i)=>{const w=v=>((v%22)+22)%22-11,x=f.x+w(o.x+dx*t*o.v-f.x),z=f.z+w(o.z+dz*t*o.v-f.z);M.setMatrixAt(i,m.compose(P.set(x,altura(x,z)+o.h,z),q,S.set(o.l,1,1)));});M.instanceMatrix.needsUpdate=true;},
    dispose(){tex.dispose();M.geometry.dispose();M.material.dispose();M.dispose();}};
}

// cordas shimenawa com papéis brancos e estandartes compridos: os dois mostram o vento (e caem na calmaria)
export function createBandeiras(cordas,estandartes,o={}){
  const V=[],Col=[],W=[],I=[],cor=C(0),rasgo=o.rasgo||0;
  // cada vértice: [x,y,z] de ancoragem e [quanto se estende no vento, quanto bate, fase, 0]
  const v=(p,c,k,ext,flap,fase)=>{V.push(...p);cor.set(c);Col.push(cor.r*k,cor.g*k,cor.b*k);W.push(ext,flap,fase);return V.length/3-1;};
  const quad=(a,b,c,d)=>I.push(a,b,c,a,c,d);
  for(const[a,b]of cordas){const len=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(6,Math.round(len/.5)),ux=(b[0]-a[0])/len,uz=(b[2]-a[2])/len,P=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*Math.min(.6,len*.05),a[2]+(b[2]-a[2])*t];
    for(let i=0;i<n;i++){const p=P(i/n),q=P((i+1)/n),g=i%2?.82:1;for(const[dx,dy,dz,k]of[[0,.06,0,1.1],[-uz*.05,0,ux*.05,.75],[uz*.05,0,-ux*.05,.85]])
      quad(v([p[0],p[1]+dy,p[2]],0xcfb57a,g*k,0,0,0),v([q[0],q[1]+dy,q[2]],0xcfb57a,g*k,0,0,0),v([q[0]+dx,q[1]+dy-.07,q[2]+dz],0xcfb57a,g*.8,0,0,0),v([p[0]+dx,p[1]+dy-.07,p[2]+dz],0xcfb57a,g*.8,0,0,0));}
    for(let i=1,m=Math.max(3,Math.round(len/1.05));i<m;i++){const p=P(i/m);// shide: papel em zigue-zague
      for(let k=0;k<3;k++){const y0=p[1]-.04-k*.14,o0=k%2?.09:0,E=(s,y,d)=>v([p[0]+ux*(o0+s),y,p[2]+uz*(o0+s)],0xf6f3ea,1-k*.05,0,d,i*1.7);quad(E(-.07,y0,k/3),E(.07,y0,k/3),E(.07,y0-.17,(k+1)/3),E(-.07,y0-.17,(k+1)/3));}}}
  estandartes.forEach(({x,y,z,cor:c,h=2.3,larg=.55},j)=>{const nu=3,nv=8,id=[];for(let r=0;r<=nv;r++)for(let q=0;q<=nu;q++){const u=q/nu,t=r/nv,corte=rasgo&&r===nv?Math.abs(Math.sin(q*2.3+j))*h*rasgo:0;
      id.push(v([x,y-t*h+corte,z],r===1?0xe8e2d2:c,(1-.18*t)*(q%2?.93:1),.07+u*larg,u*(.25+.75*t),j*2.3+t*3));}
    for(let r=0;r<nv;r++)for(let q=0;q<nu;q++){if(rasgo&&r>3&&(q*7+r*3+j)%11<2)continue;const i=r*(nu+1)+q;quad(id[i],id[i+1],id[i+nu+2],id[i+nu+1]);}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Col,3));g.setAttribute('w',new THREE.Float32BufferAttribute(W,3));g.setIndex(I);g.setAttribute('normal',new THREE.Float32BufferAttribute(V.map((_,i)=>[0,.45,-.89][i%3]),3));// o pano nasce dobrado num fio: a normal é fixa
  const u={uT:{value:0},uW:{value:new THREE.Vector3(1,0,.3)}},m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x16161c});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uPl:U.uPl,uIso:U.uIso});s.vertexShader='attribute vec3 w;uniform float uT;uniform vec3 uW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float f=min(uW.z,1.),s=sin(uT*(2.+f*9.)+w.z+w.x*5.);transformed.xz+=uW.xy*(w.x*(.55+.45*f)+w.y*.3*f)+vec2(-uW.y,uW.x)*s*w.y*(.012+.11*f);transformed.y+=w.y*.24*f+s*.03*w.y*f;}');
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.55;');
    // o.perto: nada a menos disto da câmera é desenhado (corda atravessando a tela na arena)
    s.vertexShader='varying vec3 vWb;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWb=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 vWb;\n'+FADE+s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\nif(kfade(vWb,vViewPosition.z)<.5)discard;');
    if(o.perto)s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',`if(length(vViewPosition)<${o.perto.toFixed(1)})discard;\n#include <clipping_planes_fragment>`);};
  if(o.perto)m.customProgramCacheKey=()=>'perto'+o.perto;// o pano não vira silhueta contra o sol
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;
  return{objs:[mesh],u,dispose(){g.dispose();m.dispose();}};
}

// fumaça das chaminés: bolhas chapadas que sobem, crescem e deitam com o vento
export function createFumaca(fontes,cor){
  const P=[],E=[];fontes.forEach((f,j)=>{for(let i=0;i<9;i++){P.push(f.x,f.y,f.z);E.push(i/9+j*.13);}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('e',new THREE.Float32BufferAttribute(E,1));
  const u={uT:{value:0},uW:{value:new THREE.Vector3()},uH:{value:400},uC:{value:C(cor)}},m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
    vertexShader:`attribute float e;uniform float uT,uH;uniform vec3 uW;varying float a;void main(){float k=fract(uT*.11+e);vec3 q=position;q.y+=k*3.2;q.x+=sin(e*40.+uT*.5)*.18*k+uW.x*k*k*(.8+uW.z*2.);q.z+=cos(e*31.+uT*.4)*.18*k+uW.y*k*k*(.8+uW.z*2.);
      vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(120.,uH*(.3+k*.9)/max(-v.z,1.));a=smoothstep(0.,.12,k)*(1.-k)*smoothstep(1.5,3.,-v.z);}`,
    fragmentShader:`uniform vec3 uC;varying float a;void main(){vec2 p=gl_PointCoord-.5;float k=(1.-smoothstep(.36,.5,length(p)+.03*sin(p.x*19.)))*a*.55;if(k<.02)discard;gl_FragColor=vec4(uC*(p.y<-.08?1.12:.94),k);${FIM}}`});
  const mesh=new THREE.Points(g,m);mesh.frustumCulled=false;mesh.renderOrder=5;return{mesh,u,dispose(){g.dispose();m.dispose();}};
}

export function createHalos(lista,forca){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,200,110,1)');gr.addColorStop(.3,'rgba(255,150,60,.3)');gr.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
  const tex=new THREE.CanvasTexture(c),objs=[],mats=[];
  for(const[tam,l]of[[1.5,lista.filter(q=>!q.grande)],[4.5,lista.filter(q=>q.grande)]]){if(!l.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(l.flatMap(q=>[q.x,q.y,q.z]),3));
    const m=new THREE.PointsMaterial({map:tex,size:tam,transparent:true,opacity:forca,depthWrite:false,blending:THREE.AdditiveBlending,fog:tam<4}),o=new THREE.Points(g,m);o.frustumCulled=false;objs.push(o);mats.push(m);}
  return{objs,dispose(){for(const o of objs)o.geometry.dispose();for(const m of mats)m.dispose();tex.dispose();}};
}

// pegadas: um anel de marcas azuladas perto do jogador (só qualidade média e alta)
export function createPegadas(max){
  const M=new THREE.InstancedMesh(new THREE.CircleGeometry(1,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x5a719c,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),max);
  M.frustumCulled=false;M.count=0;M.renderOrder=1;const m=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),P=new THREE.Vector3(),S=new THREE.Vector3(.075,1,.14);let i=0,lado=1,px=null,pz=0;
  return{mesh:M,anda(x,z,altura){if(px===null){px=x;pz=z;return;}const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);if(d<.5)return;px=x;pz=z;if(d>2)return;lado=-lado;const ox=x-dz/d*.11*lado,oz=z+dx/d*.11*lado;
      M.setMatrixAt(i,m.compose(P.set(ox,altura(ox,oz)+.015,oz),q.setFromAxisAngle(Y,Math.atan2(dx,dz)),S));i=(i+1)%max;M.count=Math.min(max,M.count+1);M.instanceMatrix.needsUpdate=true;},
    dispose(){M.geometry.dispose();M.material.dispose();M.dispose();}};
}
