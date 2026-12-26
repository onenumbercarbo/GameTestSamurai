// Rastro da lâmina: uma pincelada de verdade. Núcleo creme de borda dura, contorno de tinta por fora e cerdas secas na cauda.
import * as THREE from 'three';
const MAX=16,SUB=4;let tex=null,ix=null;
// R/A: cerdas (listras ao longo do traço, com falhas)  G: borda recortada
export function brushTex(){if(tex)return tex;const W=256,H=64,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H);let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;const row=Array.from({length:H},()=>({d:.40+.62*r(),o:r()*9,f:20+r()*40}));for(let j=1;j<H;j+=2)row[j].d=(row[j].d+row[j-1].d)/2;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W,R=row[j],k=(j*W+i)*4,dry=Math.max(0,Math.min(1,(R.d-u)*7+.5+.4*Math.sin(u*R.f+R.o))),e=.5+.5*Math.sin(u*19+Math.sin(u*47)*1.3)*.6;im.data[k]=255*dry;im.data[k+1]=255*e;im.data[k+2]=255;im.data[k+3]=255*dry;}
  x.putImageData(im,0,0);tex=new THREE.CanvasTexture(c);tex.wrapS=THREE.RepeatWrapping;tex.colorSpace=THREE.NoColorSpace;tex.anisotropy=4;return tex;}
export const trailMaterial=()=>new THREE.ShaderMaterial({uniforms:{t:{value:brushTex()},c:{value:new THREE.Color(1.5,1.42,1.25)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
  vertexShader:'attribute float alp;varying float a;varying vec2 u;void main(){a=alp;u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:`varying float a;varying vec2 u;uniform sampler2D t;uniform vec3 c;void main(){float q=1.-a;vec4 b=texture2D(t,vec2(q*.98,u.y));float dry=mix(1.,b.r,smoothstep(.35,.95,q));float ink=smoothstep(.84,.90,u.y);float al=dry*mix(.62,.80,ink)*(1.-q*q)*smoothstep(0.,.10,u.y);if(al<.01)discard;vec3 col=mix(c*mix(.75,1.,smoothstep(.35,.6,u.y)),vec3(.012,.016,.022),ink);gl_FragColor=vec4(col*al,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
export function createTrail(G){const nS=(MAX-1)*SUB+1,g=new THREE.BufferGeometry(),pos=new Float32Array(nS*6),al=new Float32Array(nS*2),uv=new Float32Array(nS*4);
  if(!ix){ix=[];for(let i=0;i<nS-1;i++){const a=i*2;ix.push(a,a+1,a+3,a,a+3,a+2);}}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('alp',new THREE.BufferAttribute(al,1).setUsage(THREE.DynamicDrawUsage));for(let i=0;i<nS;i++){uv[i*4]=uv[i*4+2]=i/(nS-1);uv[i*4+1]=0;uv[i*4+3]=1;}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(ix);
  const m=trailMaterial(),U=m.uniforms,mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;G.scene.add(mesh);const T=[],Bs=[],age=new Float32Array(MAX).fill(9);let n=0;for(let i=0;i<MAX;i++){T.push(new THREE.Vector3());Bs.push(new THREE.Vector3());}
  const cm=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);const LIFE=.14;
  return{reset(){n=0;},push(tip,base,on,dt,glow,S){for(let i=0;i<n;i++)age[i]+=dt;while(n>0&&age[n-1]>LIFE)n--;
      if(on){if(n&&tip.distanceTo(T[0])>4*S)n=0;const t=T[MAX-1],b=Bs[MAX-1];for(let i=MAX-1;i>0;i--){T[i]=T[i-1];Bs[i]=Bs[i-1];age[i]=age[i-1];}t.copy(tip);b.copy(base);T[0]=t;Bs[0]=b;age[0]=0;n=Math.min(MAX,n+1);}
      if(n<2){mesh.visible=false;return;}mesh.visible=true;if(glow)U.c.value.setRGB(glow.x*1.6,glow.y*1.6,glow.z*1.6);else U.c.value.setRGB(1.12,1.05,.90);
      const seg=(n-1)*SUB;for(let i=0;i<nS;i++){const q=Math.min(i,seg),k=Math.min(n-2,(q/SUB)|0),f=q/SUB-k,a=Math.max(0,k-1),c=k+1,d=Math.min(n-1,k+2);
        for(let e=0;e<2;e++){const A=e?T:Bs,o=(i*2+e)*3;pos[o]=cm(A[a].x,A[k].x,A[c].x,A[d].x,f);pos[o+1]=cm(A[a].y,A[k].y,A[c].y,A[d].y,f);pos[o+2]=cm(A[a].z,A[k].z,A[c].z,A[d].z,f);}
        {const x=seg?q/seg:0,w=Math.min(1,x*7+.15)*Math.pow(1-x,.8),o=i*6;for(let z=0;z<3;z++)pos[o+z]=pos[o+3+z]+(pos[o+z]-pos[o+3+z])*w;}
        al[i*2]=al[i*2+1]=i>seg?0:Math.max(0,1-(age[k]+(age[c]-age[k])*f)/LIFE);}
      g.attributes.position.needsUpdate=g.attributes.alp.needsUpdate=true;},
    dispose(){G.scene.remove(mesh);g.dispose();m.dispose();}};}
