// Marcos na névoa: portais, bandeiras, torre e fogos continuam como silhueta ou luz difusa além do corte,
// para guiar o jogador. Uma chamada: cartões virados à câmera, puxados para dentro do alcance dela.
import * as THREE from 'three';
const KIND={torii:[0,5.2,4.4],toriibig:[0,9,7.6],gate:[1,7,5],irongate:[1,11,8],banner:[2,1.8,4.4],tower:[3,4.2,8],hall:[1,6,4.6],shrinecore:[1,4.5,4],sino:[0,3.6,3.6],bonfire:[4,4.5,3.4],brazier:[4,2.4,2]};
function atlas(){const c=document.createElement('canvas');c.width=640;c.height=128;const x=c.getContext('2d');x.fillStyle=x.strokeStyle='#fff';const at=(i,f)=>{x.save();x.translate(i*128,0);f();x.restore();};
  const R=(a,b,w,h)=>x.fillRect(a,b,w,h),P=p=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.fill();};
  at(0,()=>{R(28,30,9,98);R(91,30,9,98);P([[4,20],[64,28],[124,20],[120,34],[64,40],[8,34]]);R(18,52,92,8);R(60,34,8,20);});
  at(1,()=>{R(24,52,8,76);R(96,52,8,76);R(30,60,68,68*.12);P([[2,56],[22,34],[50,20],[78,20],[106,34],[126,56],[96,52],[64,46],[32,52]]);R(44,70,40,58);});
  at(2,()=>{R(58,4,6,124);P([[64,10],[104,13],[100,82],[64,78]]);R(56,8,52,5);});
  at(3,()=>{for(const a of[34,88])P([[a,128],[a+8,128],[a+4,34],[a-2,34]]);R(26,44,78,26);P([[14,46],[64,6],[114,46]]);R(34,92,62,5);});
  at(4,()=>{const g=x.createRadialGradient(64,70,2,64,70,60);g.addColorStop(0,'#fff');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;return t;}
let tex=null;
export function buildLandmarks(L,group,p,CUT,FAR){
  const list=L.props.filter(o=>KIND[o.type]);if(!list.length)return{dispose(){}};
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const A=new Float32Array(list.length*4),B=new Float32Array(list.length*3);list.forEach((o,i)=>{const[k,w,h]=KIND[o.type];A.set([o.x,o.y,o.z,k],i*4);B.set([w*(o.s||1),h*(o.s||1),0],i*3);});
  g.setAttribute('aA',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('aB',new THREE.InstancedBufferAttribute(B,3));g.instanceCount=list.length;
  const fog=p.fog,m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:tex||(tex=atlas())},ink:{value:fog.clone().lerp(p.mt,.62)},fire:{value:new THREE.Color(1.5,.66,.22)},cut:{value:CUT},far:{value:FAR}},
    vertexShader:`attribute vec4 aA;attribute vec3 aB;uniform float cut,far;varying vec2 u;varying float k,al;
    void main(){k=aA.w;vec3 to=aA.xyz-cameraPosition;float d=length(to.xz);vec3 base=aA.xyz;float s=1.;float lim=far*.86;if(d>lim){s=lim/d;base=cameraPosition+to*s;}
      vec3 rt=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec2 sz=aB.xy*s*(k>3.5?1.+d*.012:1.);vec3 w=base+rt*position.x*sz.x+vec3(0.,position.y*sz.y-(k>3.5?sz.y*.3:0.),0.);
      al=k>3.5?smoothstep(cut*.5,cut*.85,d):smoothstep(cut-10.,cut+2.,d)*(1.-smoothstep(100.,170.,d)*.6);u=vec2((position.x+.5+k)/5.,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`uniform sampler2D t;uniform vec3 ink,fire;varying vec2 u;varying float k,al;void main(){float a=texture2D(t,u).a*al;if(a<.01)discard;gl_FragColor=vec4(k>3.5?fire:ink,a*(k>3.5?.75:.8));}`});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=3;group.add(mesh);
  return{dispose(){g.dispose();m.dispose();}};
}
