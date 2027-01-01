// Efeitos do Castelo em Cinzas: céu de fumaça, cinza caindo, brasas sob a cinza, chamas, faixas de brasa.
import * as THREE from 'three';
const C=h=>new THREE.Color(h),FIM='\n#include <colorspace_fragment>\n',ruido='float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}';
const acaba=(g,m,O=THREE.Mesh)=>{const mesh=new O(g,m);mesh.frustumCulled=false;return{mesh,u:m.uniforms,dispose(){g.dispose();m.dispose();}};};

export function createCeu(p){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uZen:{value:C(p.zen)},uMid:{value:C(p.mid)},uHor:{value:C(p.hor)},uFog:{value:C(p.fog)},uM:{value:C(p.monte)},uF:{value:C(p.nuvem)},uSol:{value:p.solDir.clone()},uSolC:{value:C(p.sol)},uT:{value:0},uD:{value:p.disco},uN:{value:p.night?1:0}},
    vertexShader:'varying vec3 vD;void main(){vD=position;vec4 q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q.xyww;}',
    fragmentShader:`varying vec3 vD;uniform vec3 uZen,uMid,uHor,uFog,uM,uF,uSol,uSolC;uniform float uT,uD,uN;${ruido}
    void main(){vec3 d=normalize(vD);float y=d.y;vec2 a=normalize(d.xz+vec2(1e-5));
      vec3 c=mix(uHor,uMid,smoothstep(.03,.22,y));c=mix(c,uZen,smoothstep(.2,.6,y));
      float s=dot(d,normalize(uSol));c+=uSolC*(smoothstep(.9965,.997,s)*uD+pow(max(s,0.),14.)*.3*uD);
      // faixas compridas de fumaça deitadas no céu
      float f=n(a*2.6+vec2(y*13.+uT*.008,y*31.))*.65+n(a*8.+vec2(y*44.,uT*.01))*.35;c=mix(c,uF,smoothstep(.52,.6,f)*smoothstep(.04,.13,y)*(1.-smoothstep(.34,.55,y))*.85);
      if(uN>.5)c+=vec3(1.,.5,.25)*step(.998,h(floor(vec2(atan(d.x,d.z)*170.+uT*.4,y*170.-uT*2.))))*smoothstep(.02,.1,y)*(1.-smoothstep(.15,.35,y));
      for(int k=0;k<2;k++){float fk=float(k),r=.055+.08*n(a*2.2+fk*9.)+.09*pow(n(a*1.4+fk*4.3+2.),2.)-fk*.04+.01*n(a*19.+fk);c=mix(c,mix(uM,uFog,.55-fk*.3),smoothstep(.002,-.002,y-r));}
      c=mix(uFog,c,smoothstep(-.01,.07,y));gl_FragColor=vec4(c,1.);${FIM}}`});
  const o=acaba(new THREE.SphereGeometry(50,32,20),m);o.mesh.renderOrder=-10;o.mesh.onBeforeRender=(r,s,cam)=>{o.mesh.position.copy(cam.position);o.mesh.updateMatrixWorld();};return o;
}

// cinza que cai como neve, com poucas fagulhas que sobem; nada a menos de 1,5 m da câmera
export function createCinza(n,cor){
  const P=new Float32Array(n*3);let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<n*3;i+=3)P.set([r()*24,r()*12,r()*24],i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
  const o=acaba(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uH:{value:400},uC:{value:C(cor)}},
    vertexShader:`uniform float uT,uH;varying float a,fogo;void main(){vec3 q=position;float f=q.x*1.7+q.z;fogo=step(.88,fract(f*7.3));q.y=mod(q.y+uT*mix(-(.35+.3*fract(f)),.7,fogo),12.);q.xz+=vec2(sin(uT*.5+f)+uT*.25,cos(uT*.4+f))*.5;q.xz=mod(q.xz-cameraPosition.xz+12.,24.)-12.+cameraPosition.xz;q.y+=cameraPosition.y-6.;
      vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;float d=-v.z;gl_PointSize=min(6.,uH*mix(.017,.009,fogo)*(.6+.8*fract(f*3.1))/max(d,1.));a=smoothstep(1.5,2.6,d)*(1.-smoothstep(9.,13.,d));}`,
    fragmentShader:`uniform vec3 uC;varying float a,fogo;void main(){float k=(1.-smoothstep(.3,.5,length(gl_PointCoord-.5)))*a;if(k<.02)discard;gl_FragColor=vec4(mix(uC,vec3(1.,.55,.18),fogo),k*.85);${FIM}}`}),THREE.Points);
  o.mesh.renderOrder=8;return o;
}

// brasas que respiram debaixo da cinza: pontos rentes ao chão
export function createBrasas(pontos,forca){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pontos,3));
  const o=acaba(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uH:{value:400},uF:{value:forca}},
    vertexShader:'uniform float uT,uH,uF;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float f=position.x*13.1+position.z*7.7;a=uF*(.35+.65*pow(.5+.5*sin(uT*(.7+fract(f))+f),2.));gl_PointSize=min(14.,uH*.07/max(-v.z,1.));}',
    fragmentShader:`varying float a;void main(){vec2 p=(gl_PointCoord-.5)*vec2(1.,2.6);float k=max(0.,1.-length(p)*2.);if(k<.02)discard;gl_FragColor=vec4(1.,.36+.3*k,.08,k*a);${FIM}}`}),THREE.Points);
  o.mesh.renderOrder=3;return o;
}

// línguas de fogo recortadas (cel): sempre de frente para a câmera, laranja com núcleo claro; fonte {x,y,z,r,h} apagável (liga(i,0))
export function createChamas(fontes){
  const P=[],D=[],E=[],I=[];fontes.forEach((f,i)=>{const n=f.n||5;for(let k=0;k<n;k++){const a=k*2.4,rr=f.r*(k?.62:0),h=f.h*(k?.6+.3*((k*7)%3)/3:1.08),w=f.r*(k?.55:.82),x=f.x+Math.sin(a)*rr,z=f.z+Math.cos(a)*rr,b=P.length/3;
    for(const[u,v]of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(x,f.y-.06,z);D.push(u,v,i*1.7+k*2.3,f.id??i);E.push(w,h);}I.push(b,b+1,b+2,b,b+2,b+3);}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('d',new THREE.Float32BufferAttribute(D,4));g.setAttribute('e',new THREE.Float32BufferAttribute(E,2));g.setIndex(I);
  const aceso=new Float32Array(16).fill(1),o=acaba(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:{value:0},uOn:{value:aceso}},
    vertexShader:`attribute vec4 d;attribute vec2 e;uniform float uOn[16];varying vec3 u;void main(){float k=d.w<16.?uOn[int(min(d.w,15.))]:1.;vec3 rt=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 w=position+rt*d.x*e.x*1.5*k+vec3(0.,d.y*e.y*1.15*k,0.);u=vec3(d.x*1.5,d.y*1.15,d.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`varying vec3 u;uniform float uT;${ruido}
    void main(){float t=uT*1.9+u.z,y=u.y;float x=u.x+(n(vec2(y*2.6-t*1.7,u.z))-.5)*1.1*y+sin(y*7.-t*5.)*.1*y;
      float larg=pow(clamp(1.-y*.92,0.,1.),.85)*smoothstep(-.12,.22,y);float rasgo=(n(vec2(x*2.6+u.z*3.,y*3.4-t*2.9))-.5)*(.35+y*1.5);
      float q=abs(x)/max(larg,.001)+rasgo;if(q>1.||y>1.12)discard;
      vec3 c=q<.34&&y<.46?vec3(1.,.83,.38):q<.66&&y<.74?vec3(1.,.36,.015):vec3(.66,.07,.008);gl_FragColor=vec4(c,.96);${FIM}}`}));
  o.mesh.renderOrder=6;o.liga=(i,v)=>{if(i<16)aceso[i]=v;};return o;
}

// facho de luz sobre o broto: cortina cilíndrica que some nas bordas e no alto
export function createFacho(x,y,z){
  const g=new THREE.CylinderGeometry(.6,1.25,8,24,1,true).translate(0,4,0);
  const o=acaba(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0}},
    vertexShader:'varying vec3 vN,vV;varying vec2 u;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*vec3(position.x,0.,position.z));vV=-v.xyz;u=uv;gl_Position=projectionMatrix*v;}',
    fragmentShader:`varying vec3 vN,vV;varying vec2 u;uniform float uT;${ruido}void main(){float f=pow(abs(dot(normalize(vN),normalize(vV))),2.2),r=.7+.3*n(vec2(u.x*22.,uT*.25)),mota=step(.985,h(floor(vec2(u.x*90.,u.y*120.-uT*5.))))*.9;gl_FragColor=vec4(vec3(1.,.82,.36)*(f*r*.085+mota*f*.55)*(1.-smoothstep(.3,1.,u.y)),1.);${FIM}}`}));
  o.mesh.position.set(x,y,z);o.mesh.renderOrder=5;return o;
}

// chão de cinza: lajes quebradas com relevo, montículos, seixos; um segundo mapa só com as rachaduras de brasa
export function texturaChao(){
  const S=512,cor=document.createElement('canvas'),luz=document.createElement('canvas');cor.width=cor.height=luz.width=luz.height=S;const a=cor.getContext('2d'),b=luz.getContext('2d');let s=977;const r=(p=0,q=1)=>p+(q-p)*((s=(s*16807)%2147483647)/2147483647);
  a.fillStyle='#aca49d';a.fillRect(0,0,S,S);b.fillStyle='#000';b.fillRect(0,0,S,S);a.lineJoin=b.lineJoin='round';a.lineCap=b.lineCap='round';
  const volta=(c,fn)=>{for(const dx of[-S,0,S])for(const dy of[-S,0,S]){c.save();c.translate(dx,dy);fn(c);c.restore();}};
  const oval=(c,x,y,rx,ry,ang,cr)=>{c.fillStyle=cr;c.beginPath();c.ellipse(x,y,rx,ry,ang,0,6.283);c.fill();};
  for(let i=0;i<260;i++){const x=r(0,S),y=r(0,S),q=r(6,34),cr=r()<.5?'rgba(205,198,190,.11)':'rgba(70,58,54,.09)',an=r(0,3);volta(a,c=>oval(c,x,y,q,q*.6,an,cr));}
  // lajes quebradas (grade torta): sombra embaixo, fio de luz em cima
  const N=5,c0=S/N,V=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++)V.push([i*c0+r(-.2,.2)*c0,j*c0+r(-.2,.2)*c0]);
  const v=(i,j)=>{const p=V[((j+N)%N)*N+((i+N)%N)];return[p[0]+Math.floor(i/N)*S,p[1]+Math.floor(j/N)*S];};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(r()<.34)continue;const q=[v(i,j),v(i+1,j),v(i+1,j+1),v(i,j+1)],cx=(q[0][0]+q[2][0])/2,cy=(q[0][1]+q[2][1])/2,p=q.map(([x,y])=>[x+(cx-x)*.07,y+(cy-y)*.07]);
    if(r()<.55){const k=r()*4|0,m=p[(k+1)%4],n=p[(k+3)%4];p.splice(k,1,[(p[k][0]+n[0])/2+r(-8,8),(p[k][1]+n[1])/2+r(-8,8)],[(p[k][0]+m[0])/2+r(-8,8),(p[k][1]+m[1])/2+r(-8,8)]);p.sort((u,w)=>Math.atan2(u[1]-cy,u[0]-cx)-Math.atan2(w[1]-cy,w[0]-cx));}
    const tom=r(118,146)|0,caminho=(c,dx,dy)=>{c.beginPath();p.forEach(([x,y],k)=>c[k?'lineTo':'moveTo'](x+dx,y+dy));c.closePath();};
    volta(a,c=>{caminho(c,4,6);c.fillStyle='rgba(40,30,30,.55)';c.fill();caminho(c,0,0);c.fillStyle=`rgb(${tom+6},${tom},${tom-2})`;c.fill();c.save();c.clip();caminho(c,3,4);c.strokeStyle='rgba(225,218,208,.5)';c.lineWidth=3;c.stroke();caminho(c,-3,-4);c.strokeStyle='rgba(55,44,42,.45)';c.lineWidth=3;c.stroke();
      for(let k=0;k<4;k++)oval(c,cx+((k*37)%50)-25,cy+((k*53)%44)-22,16,9,k,'rgba(196,188,180,.35)');c.restore();});
    if(r()<.5){const x=cx+r(-22,22),y=cy+r(-22,22),pts=[p[0],[x,y],[x+r(-18,18),y+r(-18,18)],p[2]];volta(a,c=>{c.strokeStyle='rgba(36,26,26,.8)';c.lineWidth=2.5;c.beginPath();pts.forEach(([x,y],k)=>c[k?'lineTo':'moveTo'](x,y));c.stroke();});}}
  // cinza assentada por cima das lajes: manchas rasgadas, sombra fina de um lado só
  for(let i=0;i<26;i++){const x=r(0,S),y=r(0,S),q=r(16,46),an=r(-.6,.6),ca=Math.cos(an),sa=Math.sin(an),p=Array.from({length:13},(_,k)=>{const t=k/13*6.283,R=q*(k%2?r(.78,.95):r(.92,1.18)),u=Math.cos(t)*R,v=Math.sin(t)*R*.4;return[x+u*ca-v*sa,y+u*sa+v*ca];});
    const f=(c,dx,dy,cr)=>{c.fillStyle=cr;c.beginPath();p.forEach(([x,y],k)=>c[k?'lineTo':'moveTo'](x+dx,y+dy));c.closePath();c.fill();};volta(a,c=>{f(c,2,3,'rgba(55,44,42,.3)');f(c,0,0,'rgba(180,172,164,.85)');});
    for(let k=0;k<26;k++){const px=x+r(-q,q),py=y+r(-q*.45,q*.45),cr=r()<.5?'rgba(210,203,194,.8)':'rgba(105,94,90,.55)',w=r(1.5,4);volta(a,c=>{c.fillStyle=cr;c.fillRect(px,py,w,w*.7);});}}
  for(let i=0;i<150;i++){const x=r(0,S),y=r(0,S),q=r(1.5,4.5),an=r(0,3),cr=r()<.3?'#3a2f2e':'#857c77';volta(a,c=>{oval(c,x+1.5,y+2.5,q,q*.7,an,'rgba(30,22,22,.6)');oval(c,x,y,q,q*.7,an,cr);oval(c,x-q*.25,y-q*.3,q*.4,q*.22,an,'rgba(200,192,182,.5)');});}
  // rachaduras finas de brasa
  for(let i=0;i<11;i++){let x=r(0,S),y=r(0,S),an=r(0,6.28);const linhas=[];const ramo=(x,y,an,n)=>{const l=[[x,y]];for(let k=0;k<n;k++){an+=r(-.9,.9);x+=Math.cos(an)*r(9,17);y+=Math.sin(an)*r(9,17);l.push([x,y]);if(k===2&&n>4)ramo(x,y,an+r(.9,1.5),3);}linhas.push(l);};ramo(x,y,an,r(4,9)|0);
    for(const l of linhas){const risca=(c,cr,w)=>volta(c,c=>{c.strokeStyle=cr;c.lineWidth=w;c.beginPath();l.forEach(([x,y],k)=>c[k?'lineTo':'moveTo'](x,y));c.stroke();});
      risca(a,'rgba(28,14,14,.85)',4.5);risca(a,'#5a1c0c',1.6);risca(b,'rgba(190,40,0,.55)',3.4);risca(b,'#ff7a14',1.7);risca(b,'#ffd070',.7);}}
  const tex=c=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
  return{map:tex(cor),luz:tex(luz)};
}

// pegadas na cinza: sola e calcanhar, num só desenho
export function createPegadas(passos,altura){
  const P=[],I=[];for(const[x,z,yaw]of passos){const s=Math.sin(yaw),c=Math.cos(yaw);for(const[d,rx,rz]of[[.09,.095,.14],[-.13,.07,.075]]){const b=P.length/3,cx=x+s*d,cz=z+c*d;P.push(cx,altura(cx,cz)+.012,cz);
      for(let k=0;k<8;k++){const a=k/8*6.283,u=Math.sin(a)*rx,v=Math.cos(a)*rz,px=cx+u*c+v*s,pz=cz-u*s+v*c;P.push(px,altura(px,pz)+.012,pz);}for(let k=0;k<8;k++)I.push(b,b+1+k,b+1+(k+1)%8);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);const m=new THREE.MeshBasicMaterial({color:0x150c0e,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,m);mesh.renderOrder=1;return{mesh,dispose(){g.dispose();m.dispose();}};
}

// faixa de brasa: retângulo no chão que primeiro risca o aviso e depois acende
export function createFaixa(f,altura){
  const g=new THREE.PlaneGeometry(f.w,f.d,24,6).rotateX(-Math.PI/2).rotateY(f.yaw),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,altura(f.x+p.getX(i),f.z+p.getZ(i))+.05);
  const o=acaba(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uAviso:{value:0},uFogo:{value:0}},
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u;uniform float uT,uAviso,uFogo;${ruido}void main(){vec2 q=u*vec2(${(f.w*1.6).toFixed(1)},${(f.d*1.6).toFixed(1)});float k=n(q+vec2(uT*.7,0.))*.6+n(q*2.7-vec2(uT*1.3,uT*.4))*.4,borda=min(min(u.x,1.-u.x)*${f.w.toFixed(1)},min(u.y,1.-u.y)*${f.d.toFixed(1)});
      vec3 c=vec3(.95,.3,.05);float a=0.;
      if(uFogo>0.){float v=abs(n(q*1.8+vec2(uT*.5,-uT*.3))-.5);c=v<.025?vec3(1.,.55,.09):v<.07?vec3(.72,.11,.01):mix(vec3(.018,.008,.008),vec3(.16,.022,.008),k);a=.9*uFogo;}
      else{float linha=1.-smoothstep(.1,.18,borda);c=vec3(1.,.62,.18);a=(linha*(.55+.45*sin(uT*11.))+step(.6,k)*.4)*uAviso;}
      a*=smoothstep(0.,.1,borda+k*.15);if(a<.02)discard;gl_FragColor=vec4(c,a);${FIM}}`}));
  o.mesh.position.set(f.x,0,f.z);o.mesh.renderOrder=2;return o;
}
