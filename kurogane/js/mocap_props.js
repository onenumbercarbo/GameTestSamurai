// Ferramentas das atividades: malhas simples, cor por vértice (madeira gasta, palha, ferro fosco, vime, pano).
// Cabo ao longo de +y a partir da mão de cima (y=0); a cabeça da ferramenta fica em y≈.95.
import * as THREE from 'three';
const cache={};const mat=()=>cache.m||(cache.m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
const C=new THREE.Color(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),U=new THREE.Vector3(1,1,1);
function build(parts){const pos=[],nor=[],col=[];
  for(const[g,c,p=[0,0,0],r=[0,0,0],jit=.12]of parts){const n=g.index?g.toNonIndexed():g;n.applyMatrix4(M.compose(P.fromArray(p),Q.setFromEuler(E.set(r[0],r[1],r[2])),U));
    const a=n.attributes.position.array,b=n.attributes.normal.array;C.set(c);
    for(let i=0;i<a.length;i+=3){const k=1+jit*Math.sin(a[i]*91+a[i+1]*37+a[i+2]*53);pos.push(a[i],a[i+1],a[i+2]);nor.push(b[i],b[i+1],b[i+2]);col.push(C.r*k,C.g*k,C.b*k);}
    n.dispose();if(n!==g)g.dispose();}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));o.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return o;}
const cyl=(a,b,h,s=7,open=false)=>new THREE.CylinderGeometry(a,b,h,s,1,open),box=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
const WOOD=0x7d6248,WOODD=0x5a4533,IRON=0x55575a,STRAW=0xb89752,STRAWD=0x8d7038,ROPE=0x6b5a3a,WICKER=0x93713f,CLOTH=0x9a8a6c;
const cabo=()=>[[cyl(.015,.018,.96,7),WOOD,[0,.36,0]],[cyl(.019,.019,.07,7),WOODD,[0,-.09,0]]];
const MAKE={
  vassoura(){const p=[...cabo(),[cyl(.028,.03,.06,8),ROPE,[0,.83,0]],[cyl(.035,.04,.035,8),ROPE,[0,.875,0]]];
    for(let i=0;i<34;i++){const a=i*2.399,r=Math.sqrt((i+.5)/34),x=Math.cos(a)*r,z=Math.sin(a)*r*.4;p.push([cyl(.007,.003,.24,3),i%3?STRAW:STRAWD,[x*.07,1.0,z*.07],[z*.45,0,-x*.5]]);}return build(p);},
  pa(){return build([...cabo(),[box(.1,.025,.025),WOODD,[0,-.13,0]],[cyl(.026,.022,.09,8),IRON,[0,.86,0]],[box(.17,.17,.012),IRON,[0,.98,.006]],[cyl(.085,.085,.012,3),IRON,[0,1.085,.006],[Math.PI/2,Math.PI,0]]]);},
  enxada(){return build([...cabo(),[cyl(.028,.028,.06,8),IRON,[0,.86,0]],[box(.15,.014,.15),IRON,[0,.875,.085],[.18,0,0]],[box(.15,.016,.012),0x84868a,[0,.862,.162],[.18,0,0]]]);},
  martelo(){return build([[cyl(.014,.017,.28,7),WOOD,[0,.08,0]],[box(.05,.06,.12),IRON,[0,.23,0]]]);},
  faca(){return build([[cyl(.014,.015,.1,7),WOODD,[0,0,0]],[box(.006,.17,.05),0x8a8d92,[0,.135,.008]]]);},
  colher(){return build([[cyl(.009,.012,.34,6),WOOD,[0,.12,0]],[box(.045,.07,.012),WOOD,[0,.31,0]]]);},
  cuia(){return build([[cyl(.042,.028,.06,10),0x6b3a2a,[0,.02,0]],[cyl(.036,.036,.004,10),0x6d7a44,[0,.052,0]]]);},
  mesa(){const p=[[box(.82,.06,.46),WOOD,[0,.9,0]]];for(const x of[-.36,.36])for(const z of[-.18,.18])p.push([box(.06,.88,.06),WOODD,[x,.44,z]]);p.push([box(.24,.03,.18),0x9a7a52,[-.05,.945,0]],[cyl(.11,.08,.1,10),WICKER,[.26,.98,.02]]);return build(p);},
  bigorna(){return build([[cyl(.2,.23,.56,10),WOODD,[0,.28,0]],[box(.14,.1,.13),IRON,[0,.61,0]],[box(.34,.09,.15),IRON,[0,.705,0]],[cyl(.001,.05,.16,7),IRON,[.25,.71,0],[0,0,-Math.PI/2]]]);},
  cesto(){const pts=[[0,-.11],[.11,-.11],[.14,-.02],[.17,.09]].map(a=>new THREE.Vector2(a[0],a[1]));const p=[[new THREE.LatheGeometry(pts,12),WICKER,[0,0,0],[0,0,0],.3],[new THREE.TorusGeometry(.17,.014,5,14),WOODD,[0,.09,0],[Math.PI/2,0,0]],[new THREE.TorusGeometry(.14,.008,4,14),WOODD,[0,-.02,0],[Math.PI/2,0,0]]];
    for(let i=0;i<9;i++){const a=i*2.399,r=Math.sqrt((i+.5)/9)*.11;p.push([new THREE.IcosahedronGeometry(.048,0),[0x7f9a4a,0xb9a06a,0xa4553a][i%3],[Math.cos(a)*r,.065+(i%2)*.02,Math.sin(a)*r],[i,i*2,0]]);}return build(p);},
  saco(){const pts=[[0,-.14],[.12,-.13],[.155,-.04],[.13,.07],[.05,.12],[.035,.14],[.065,.18]].map(a=>new THREE.Vector2(a[0],a[1]));return build([[new THREE.LatheGeometry(pts,10),CLOTH,[0,0,0],[0,0,0],.14],[new THREE.TorusGeometry(.043,.012,5,10),ROPE,[0,.135,0],[Math.PI/2,0,0]]]);}
};
export function makeProp(kind){const g=cache[kind]||(cache[kind]=MAKE[kind]());const m=new THREE.Mesh(g,mat());m.castShadow=true;return m;}
