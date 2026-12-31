// Vegetação e rochas pintadas: copas em massas angulosas com borda de pincel, tufos largos, instâncias recicladas por distância e campo de visão.
import * as THREE from 'three';
import {Geo} from './world_geo.js';
import {makeRng,clamp,lerp,smooth} from './util.js';
import {makeNoise} from './world_layout.js';
import {solidMaterial,floraMaterial,U,patch,FLATN} from './world_mat.js';
import {SPEC,treeSkeleton} from './world_tree.js';
import {addMesh} from './world_env.js';

const cache=new Map(),memo=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k);};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// Carta de folhas orientada, com normal vinda da massa (a luz corta em planos grandes)
const T0=V(),T1=V(),T2=V();
function card(g,c,nrm,face,s,roll,k0){
  T0.copy(face).normalize();T1.set(0,1,0).cross(T0);if(T1.lengthSq()<.01)T1.set(1,0,0);T1.normalize();T2.crossVectors(T0,T1);
  const ca=Math.cos(roll),sa=Math.sin(roll),i=g.p.length/3;
  for(const[a,b,u,v]of[[-1,-1,0,1],[1,-1,1,1],[1,1,1,0],[-1,1,0,0]]){const x=(a*ca-b*sa)*s,y=(a*sa+b*ca)*s;g.vert(c.x+T1.x*x+T2.x*y,c.y+T1.y*x+T2.y*y,c.z+T1.z*x+T2.z*y,nrm.x,nrm.y+b*.12,nrm.z,u,v,k0*(.9+.1*(b+1)/2));}
  g.i.push(i,i+1,i+2,i,i+2,i+3);
}
// Massa de copa: miolo opaco pequeno e escuro em g + cartas de ramos (atlas do Blender) em c, com normal da massa (luz em degradê macio).
// full=true: volume cheio e simples (lançador de sombra e copas sem cartas).
export function mass(g,c,r,p,R,H,n,layer,hex,cs,sway,det,noise,full=!c){
  const ry=r.range(0,6);
  if(full){g.push(p.x,p.y,p.z,ry);g.color(hex,.1).mat(8,sway,.35,.5);g.blob(1,det,noise,{amp:.3,fr:1.25,sq:[R*.86,H*.86,R*.86],off:p.x*1.7+p.y,us:.55,flat:0,k:q=>.66+.42*smooth(-H*.4,H*.5,q[1])});g.pop();}
  if(!c)return;
  // miolo: três cartas cruzadas (sem volume opaco, que aparecia como disco escuro visto de baixo)
  if(!full)for(let i=0;i<3;i++){c.color(hex,.1).mat(layer,sway,.8,r.next());const a=ry+i*2.1,f=V(Math.cos(a),i===0?1.6:.15,Math.sin(a));card(c,V(p.x,p.y-.05*H,p.z),V(0,1,0),f,cs*1.5,r.range(-.2,.2),.66);}
  for(let i=0;i<n;i++){const a=i*2.39996+ry+r.range(-.2,.2),y=clamp(1-(i+.5)/n*1.8,-.8,.96),q=Math.sqrt(1-y*y),d=V(Math.cos(a)*q,y,Math.sin(a)*q),j=r.range(.5,.82),w=V(p.x+d.x*R*j,p.y+d.y*H*j,p.z+d.z*R*j);
    c.color(hex,.12).mat(layer,sway,.8,r.next());card(c,w,V(d.x*.75,d.y*.8+.45,d.z*.75).normalize(),V(d.x+r.range(-.3,.3),d.y*.45+r.range(-.05,.4),d.z+r.range(-.3,.3)),cs*r.range(.85,1.18),r.range(-.25,.25),lerp(.72,1.22,clamp(d.y*.65+.45)));}
}
// lod 0 perto, 1 meio, 2 longe. Devolve {o: volumes opacos, c: cartas|null}
function treeGeo(v,lod){return memo('tree'+v+lod,()=>{
  if(lod===2){const S=SPEC[v],g=new Geo(()=>.5),h=S.h*[1.08,1.12,1.3,1.02,1.1][v],w=[3.7,4.3,2.7,4.5,4.4][v];g.color(S.hex,0).mat([6,9,10,11,12][v],.9,.5,.3);for(const a of[.3,1.87]){const c=Math.cos(a)*w,z=Math.sin(a)*w,b=g.p.length/3;for(const[s,y]of[[-1,0],[1,0],[1,1],[-1,1]]){g.ex[1]=y*1.3;g.vert(s*c,y*h-.3,s*z,s*c*.8,.75,s*z*.8,(s+1)/2,1-y,.92+.16*y);}g.i.push(b,b+1,b+2,b,b+2,b+3);}return{o:g.build(),c:null};}
  const S=SPEC[v],r=makeRng(400+v*31),n=makeNoise(makeRng(9+v)),g=new Geo(r.next),cg=lod<2?new Geo(r.next):null,full=lod>1,leaf=S.leaf||1,seg=[7,5,3,5][lod],N=[9,5,3,5][lod],sk=treeSkeleton(v),M=S.pads;
  const bark=()=>g.color(v===4?0x6a5a4e:0x8a7262,.04).mat(0,0,0,0);
  bark();
  if(!addMesh(g,`trunk${v}_${lod?1:0}`)){// sem o modelo do Blender: tubos simples
    g.tube(sk.trunk.p,sk.trunk.r,seg,{us:1,vs:.22,cap:false});if(!lod)for(const b of sk.branches)g.tube(b.p,b.r,5,{us:.5,vs:.22,cap:false});}
  const pads=sk.pads.map(q=>[V(...q.p),q.R,q.H]);
  const wob=makeNoise(makeRng(3));pads.forEach(([p,R,H],i)=>{const sw=.25+.1*p.y;if(lod===2){if(i%2&&i<M-1)return;mass(g,null,r,p,R*r.range(1.05,1.5),H*r.range(1.7,2.5),0,leaf,S.hex,0,sw,0,wob,true);}
    else{const a=r.range(0,6.28),q=V(p.x+Math.cos(a)*R*.85,p.y-H*r.range(.45,.85),p.z+Math.sin(a)*R*.85);
      mass(g,cg,r,p,R*(lod===1?1:.92),H*(lod===1?.82:.6),lod?8:17,leaf,S.hex,R*(lod?.62:.43),sw,lod?0:1,wob,full);
      mass(g,cg,r,q,R*.56,H*(lod===1?.6:.42),lod?3:8,leaf,S.hex,R*(lod?.5:.34),sw,0,wob,full);}});
  return{o:g.build(),c:cg?cg.build():null};});}

function plantGeo(v){return memo('plant'+v,()=>{const r=makeRng(80+v),g=new Geo(r.next);
  if(v===0){for(let i=0;i<6;i++){const a=i/6*6.28+r.range(-.25,.25),L=r.range(.75,1.1),up=r.range(.45,.8);g.color(0x5c7a4a,.14).mat(3,.5,.8,r.next());g.push(0,0,0,a);g.surf((u,t)=>[(.5-u)*.6*L,Math.sin(t*2.1)*up*.72,t*L],1,2,{us:1,vs:-1,k:(u,t)=>.6+.5*t});g.pop();}const uv=g.u;for(let i=1;i<uv.length;i+=2)uv[i]=1+uv[i];}
  else if(v===1){// moita de ramos: hastes abertas com folhas nas pontas, falhas entre elas
    for(let i=0;i<9;i++){const a=i*2.39996+r.range(-.4,.4),d=r.range(.12,.62),h=r.range(.18,.78)*(1-d*.45),tip=V(Math.cos(a)*d,h,Math.sin(a)*d);
      g.color(0x4a3a28,.1).mat(0,.2,0,0);g.tube([[0,-.05,0],[tip.x*.5,h*.75,tip.z*.5],[tip.x,tip.y,tip.z]],[.022,.015,.006],3,{us:.3,cap:false});
      for(let k=0;k<2;k++){const p=V(tip.x*(1-k*.28)+r.range(-.08,.08),tip.y*(1-k*.2),tip.z*(1-k*.28)+r.range(-.08,.08));g.color(i%3?0x567644:0x71874a,.16).mat(7,.45,.8,r.next());card(g,p,V(tip.x*.6,1,tip.z*.6).normalize(),V(tip.x+r.range(-.3,.3),r.range(.25,.9),tip.z+r.range(-.3,.3)),r.range(.15,.25),r.range(-.8,.8),.7+h*.6);}}}
  else for(let i=0;i<3;i++){const a=i/3*3.14+r.range(-.2,.2),h=r.range(.6,.85);g.color(0x869a6c,.1).mat(4,.7,.25,r.next());g.push(r.range(-.15,.15),0,r.range(-.15,.15),a);g.quad([-.42,0,0],[.42,0,0],[.42,h,.1],[-.42,h,.1],1,1);const b=g.u.length;for(let q=b-8;q<b;q+=2)g.u[q+1]=1-g.u[q+1];g.pop();}
  return g.build();});}
// rochas esculpidas no Blender (voxel remesh + AO assada); mesmas medidas das antigas
function rockGeo(v,lod){return memo('rock'+v+lod,()=>{const n=makeNoise(makeRng(60+v)),r=makeRng(v+1),g=new Geo(r.next);g.color([0x757a6c,0x6b7270,0x7c7668][v],0).mat(3,.44,0);
  if(!addMesh(g,`rock${v}_${lod}`))g.blob(1,lod?1:2,n,{amp:.46,fr:1.05,sq:[[1.12,.95,.9],[.95,1.18,1],[1.28,.7,1]][v],off:v*7.3,k:p=>.55+.45*smooth(-.5,.6,p[1])});
  return g.build();});}

// touceira de bambu: colmos com nós e folhas compridas. Só enfeite, fora da área de jogo.
function bambooGeo(){return memo('bamboo',()=>{const r=makeRng(913),g=new Geo(r.next),c=new Geo(r.next);
  for(let i=0;i<7;i++){const a=i*2.4,d=.18+i*.13,x=Math.cos(a)*d,z=Math.sin(a)*d,h=r.range(5.5,9),lx=Math.cos(a)*r.range(.1,.5),lz=Math.sin(a)*r.range(.1,.5),R=r.range(.05,.085),pts=[],rad=[];
    for(let k=0;k<=5;k++){const t=k/5;pts.push([x+lx*t*t*2,h*t-.4,z+lz*t*t*2]);rad.push(R*(1-t*.45));}
    g.color(i%3?0x6f8a42:0x93904a,.12).mat(0,.55,.3,0);g.tube(pts,rad,5,{us:.4,vs:.12,cap:false});
    g.color(0x5f6a34,.1);for(let k=1;k<5;k++){const t=k/5;g.push(x+lx*t*t*2,h*t-.4,z+lz*t*t*2).cyl(R*(1-t*.45)*1.22,R*(1-t*.45)*1.22,.05,5,{cap:false}).pop();}
    for(let k=0;k<6;k++){const t=.45+k*.11,p=V(x+lx*t*t*2+r.range(-.35,.35),h*t-.4+r.range(-.2,.3),z+lz*t*t*2+r.range(-.35,.35));
      c.color(k%2?0x5f8436:0x7a9a40,.14).mat(5,.7,.6,r.next());card(c,p,V(p.x-x,1.2,p.z-z).normalize(),V(r.range(-1,1),r.range(-.2,.5),r.range(-1,1)),r.range(.38,.62),r.range(-.6,.6),.7+t*.5);}}
  return{o:g.build(),c:c.build()};});}

const BIG=new THREE.Sphere(new THREE.Vector3(),260);
// Conjunto de instâncias em níveis: níveis distantes usam menos variações (menos chamadas de desenho)
class Scatter{
  constructor(group,items,o){this.o=o;this.lv=o.levels.map(l=>({...l,sets:new Map(),d2:l.d*l.d}));
    const q=new THREE.Quaternion(),e=new THREE.Euler(),s=V(),p=V(),cnt=this.lv.map(()=>new Map());
    for(const it of items){e.set(it.tilt||0,it.yaw,(it.tilt||0)*.6);q.setFromEuler(e);it.m=new Float32Array(new THREE.Matrix4().compose(p.set(it.x,it.y,it.z),q,s.set(it.s,it.s*(it.sy||1),it.s)).elements);const k=it.tint??1,h=(o.hue||0)*(it.h||0);it.c=[k*(1+h),k,k*(1-h)];this.lv.forEach((l,i)=>{const v=l.map(it.v);cnt[i].set(v,(cnt[i].get(v)||0)+1);});}
    this.items=items;this.lv.forEach((l,i)=>{for(const[v,n]of cnt[i]){const G=l.geo(v),mk=(geo,mat)=>{const im=new THREE.InstancedMesh(geo,mat,n);im.userData.flora=1;im.boundingSphere=BIG;im.castShadow=false;im.receiveShadow=!!l.recv;im.count=0;im.visible=false;im.matrixAutoUpdate=false;group.add(im);return im;};
      const a=mk(G.o||G,l.mat),set={n:0,im:[a]};a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);a.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);a.instanceColor.setUsage(THREE.DynamicDrawUsage);if(G.c){const b=mk(G.c,l.mat2);b.instanceMatrix=a.instanceMatrix;b.instanceColor=a.instanceColor;set.im.push(b);}l.sets.set(v,set);}});}
  update(cx,cz,fx,fz,cosA){const L=this.lv;for(const l of L)for(const s of l.sets.values())s.n=0;
    for(const it of this.items){const dx=it.x-cx,dz=it.z-cz,d2=dx*dx+dz*dz,dot=dx*fx+dz*fz,R=4.5*it.s;if(dot<-R||(d2>90&&dot+R<Math.sqrt(d2)*cosA-R))continue;
      for(const l of L)if(d2<l.d2){const s=l.sets.get(l.map(it.v)),a=s.im[0];a.instanceMatrix.array.set(it.m,s.n*16);a.instanceColor.array.set(it.c,s.n*3);s.n++;break;}}
    for(const l of L)for(const s of l.sets.values()){const on=s.n>0;for(const m of s.im){m.count=s.n;m.visible=on;}if(!on)continue;const a=s.im[0];for(const[t,k]of[[a.instanceMatrix,16],[a.instanceColor,3]]){t.clearUpdateRanges();t.addUpdateRange(0,s.n*k);t.needsUpdate=true;}}}
  dispose(){for(const l of this.lv)for(const s of l.sets.values())for(const m of s.im)m.dispose();}
}
export function buildFlora(L,group,q,vis=220){
  const r=makeRng(L.seed^77),k={baixa:0,media:1,alta:2}[q],op=floraMaterial(true),opn=floraMaterial(true,true),cu=floraMaterial(false),cup=floraMaterial(false,'planta'),rk=solidMaterial(true,q),rkN=solidMaterial(true,q,true);
  for(const t of L.trees){t.tint=r.range(.8,1.2);t.sy=r.range(.8,1.28);t.h=r.range(-1,1);}for(const t of L.plants){t.tint=r.range(.85,1.15);t.h=r.range(-1,1);}for(const t of L.rocks)t.tint=r.range(.84,1.1);
  const T=(lod,d,map)=>({d,map,geo:v=>treeGeo(v,lod),mat:lod<2?opn:op,mat2:cu,recv:lod<2});
  const rocks=!k&&L.kind==='home'?L.rocks.filter((_,i)=>i%2===0):L.rocks;// casa na 'baixa': metade das pedras
  const S=[new Scatter(group,L.trees,{hue:.12,levels:[T(0,[0,13,26][k],v=>v===3||(!k&&v===2)?0:v),T(1,[18,27,55][k],v=>v===4?4:v===2&&k>1?2:0),{...T(2,vis,v=>v),mat:cu}]}),
    new Scatter(group,rocks,{levels:[{d:[7,17,40][k],map:v=>v,geo:v=>rockGeo(v,k?0:1),mat:rkN,recv:true},{d:Math.min(k<2?40:90,vis),map:()=>1,geo:()=>rockGeo(1,k?1:2),mat:rk,recv:false}]}),
    new Scatter(group,k?L.plants:L.plants.filter((_,i)=>i%2),{hue:.08,levels:[{d:[14,22,40][k],map:v=>v,geo:plantGeo,mat:cup,recv:true}]})];
  if(k){const br=makeRng(L.seed^0xBA3B),items=[];
    for(let c=0;c<(L.kind==='mission'?16:9);c++){const a0=br.range(0,6.283),n=br.int(3,6);for(let i=0;i<n;i++){const a=a0+br.range(-.09,.09),d=L.radius(a)+br.range(.4,3.6),x=Math.sin(a)*d,z=Math.cos(a)*d;if(L.watD(x,z)<3)continue;items.push({x,z,y:L.ground(x,z)-.2,yaw:br.range(0,6.283),s:br.range(.8,1.25),v:0,tint:br.range(.85,1.18),h:br.range(-1,1)});}}
    if(items.length&&L.kind!=='sanctuary')S.push(new Scatter(group,items,{hue:.09,levels:[{d:Math.min(vis,48),map:()=>0,geo:bambooGeo,mat:opn,mat2:cu,recv:true}]}));}
  // lançadores de sombra: só aparecem quando o mapa dos objetos parados é redesenhado
  const cast=[];for(const m of[0,4]){const l=L.trees.filter(t=>(t.v===4)===(m===4));if(!l.length)continue;const im=new THREE.InstancedMesh(treeGeo(m,3).o,op,l.length);im.userData.items=l;cast.push(im);}
  if(rocks.length){const im=new THREE.InstancedMesh(rockGeo(1,1),rk,rocks.length);im.userData.items=rocks;cast.push(im);}
  for(const im of cast){im.boundingSphere=BIG;im.visible=false;im.castShadow=false;im.userData.caster=1;im.matrixAutoUpdate=false;group.add(im);}
  const last={x:1e9,z:0,a:9};
  return{castShadows(x,z,R){for(const im of cast){let n=0;for(const t of im.userData.items)if((t.x-x)**2+(t.z-z)**2<R*R){im.instanceMatrix.array.set(t.m,n*16);n++;}im.count=n;im.instanceMatrix.needsUpdate=true;}},
    setTier(low){const k_=low&&q==='media'?.72:1;for(const s of S)for(const l of s.lv){const d=l.d*k_;l.d2=d*d;}last.x=1e9;},
    update(cam){const e=cam.matrixWorld.elements;let fx=-e[8],fz=-e[10];const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;const a=Math.atan2(fx,fz),x=cam.position.x,z=cam.position.z;let da=Math.abs(a-last.a);if(da>Math.PI)da=Math.PI*2-da;if((x-last.x)**2+(z-last.z)**2<1.4&&da<.09)return;last.x=x;last.z=z;last.a=a;
      const half=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)+.2,c=Math.cos(Math.min(1.5,half));for(const s of S)s.update(x,z,fx,fz,c);},reset(){last.x=1e9;},dispose(){for(const s of S)s.dispose();for(const m of cast)m.dispose();}};
}

// cor das massas de relva: a mesma no chão e nos tufos, para o campo ler como um plano pintado
export const FIELD=`vec3 kField(vec2 p){vec2 m=textureLod(tNz,p*.0105,0.).rg;vec3 a=mix(vec3(.055,.100,.042),vec3(.105,.160,.048),smoothstep(.40,.47,m.x));return mix(a,vec3(.215,.198,.080),smoothstep(.56,.61,m.x+(m.y-.5)*.25));}\n`;
// Relva: tufos largos de poucas lâminas, opacos, em células que se repetem ao redor da câmera (altura e densidade vêm das máscaras).
function grassMat(kind){return memo('gm'+kind,()=>patch(new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),'kg'+kind,s=>{
  s.uniforms.uGL=grassU.uGL[kind];s.uniforms.uWm=grassU.wm;s.uniforms.uGC=grassU.uGC[kind];const far=kind==='far';
  s.vertexShader=`attribute vec4 aO;attribute vec4 aR;uniform float uGL,uT,uFire,uWm;uniform vec2 uGC;uniform vec3 uWind,uPl;uniform sampler2D uH,uC,uD,uL,tNz;varying vec3 vWP,vCol;varying float vTip;
${FIELD}`+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>',`
    vec2 gp=aO.xy+uGL*floor((uGC-aO.xy)/uGL+.5);vec2 gu=gp/200.+.5;vec4 C=texture2D(uC,gu);
    float tall=smoothstep(.3,.7,C.b),dens=C.g,cd=distance(gp,cameraPosition.xz);float mass=texture2D(tNz,gp*.05).g;
    float keep=step(aO.z*.96+.02,dens*smoothstep(.30,.62,mass)*1.35+tall);float edge=1.-smoothstep(.78,1.,max(abs(gp.x-uGC.x),abs(gp.y-uGC.y))/(uGL*.5));
    float big=keep*edge*${far?`smoothstep(${grassU.near.toFixed(1)}*.30,${grassU.near.toFixed(1)}*.44,cd)`:'mix(smoothstep(.5,1.6,cd),smoothstep(1.4,3.8,cd),tall)'};
    vec3 transformed;if(big<=0.02){transformed=vec3(gp.x,-90.,gp.y);vCol=vec3(0.);vTip=0.;}else{
    float hy=texture2D(uH,(gu*160.+.5)/161.).r,ao=texture2D(uD,gu).r;float hh=mix(mix(.17,.40,aR.y)*(.6+dens*.6),mix(.34,.64,aR.y),tall)*big*(.72+.56*fract(aR.z*7.31));
    {vec2 ab=uPl.xz-cameraPosition.xz,qs=gp-cameraPosition.xz;float ts=clamp(dot(qs,ab)/max(dot(ab,ab),.01),0.,1.1);hh*=mix(.88,1.,smoothstep(.5,1.8,length(qs-ab*ts)));}// mantém a grama visível, só abre caminho
    float t=position.y,id=position.z,a2=aR.x*6.283+id*2.4;vec2 bd=vec2(sin(a2),cos(a2)),sd=vec2(bd.y,-bd.x);
    float ph=uT*(1.5+uWind.z*.7)+dot(gp,uWind.xy)*-.42;float gust=smoothstep(.35,.95,.5+.5*sin(uT*.55-dot(gp,uWind.xy)*.13));
    vec2 bend=uWind.xy*(.2+.42*gust+.14*sin(ph+aR.w*3.))*uWind.z+bd*(.28+.75*fract(id*.61+aR.w));vec2 pd=gp-uPl.xz;float pl=length(pd),pk=1.-smoothstep(.20,1.35,pl);bend+=pd/max(pl,.1)*(pk*1.45+sin(uT*7.+dot(gp,vec2(2.3,1.7)))*.18*pk);
    float w=${far?'.034':'.021'}*(1.+tall*.1)*uWm*(.8+.4*fract(id*.29+aR.y));hh*=.62+.66*fract(id*.73+aR.z);float r0=${far?'.3':'.17'}*(1.+tall*.6);
    bend*=1.+tall*.9+.35*fract(aR.w*5.7);float bl=length(bend);bend*=min(1.,1.15/max(bl,.01));bl=min(bl,1.15);float tt=t*t;w*=1.-.45*t*t;
    float off=r0*sqrt(fract(id*.37+aR.x));
    transformed=vec3(gp.x,hy-.04,gp.y)+vec3(sd.x*position.x*w+bd.x*off,0.,sd.y*position.x*w+bd.y*off)+vec3(bend.x*tt*hh*.9,t*hh*(1.-bl*bl*(.36+.1*tall)*tt),bend.y*tt*hh*.9);
    vec3 cA=mix(kField(gp),mix(vec3(.130,.175,.070),vec3(.215,.200,.092),smoothstep(.45,.85,aR.w))*mix(.85,1.15,fract(aR.y*3.7)),smoothstep(.4,.6,tall));cA*=.88+.24*fract(id*.5+aR.z);
    vCol=cA*mix(.55,1.,ao)*(1.+vec3(1.,.42,.12)*texture2D(uL,gu).r*uFire*3.);vTip=t+gust*.08;}`)
    .replace('#include <project_vertex>','vWP=transformed;\n#include <project_vertex>');
  s.fragmentShader='varying vec3 vWP;uniform vec4 uMist;\n#define KMIST\nvarying vec3 vCol;varying float vTip;\n'+s.fragmentShader
    .replace('#include <map_fragment>','diffuseColor=vec4(mix(vCol*.62,vCol*vec3(1.6,1.68,1.25),smoothstep(.05,1.05,vTip)),1.);').replace('#include <normal_fragment_begin>',FLATN).replace('#include <normal_fragment_maps>','')
    .replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
      {float bk=max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction));outgoingLight+=reflectedLight.directDiffuse*vec3(1.1,1.,.6)*smoothstep(.6,.95,bk)*smoothstep(.3,.9,vTip)*1.1;}
      #endif
      #include <opaque_fragment>`);
}));}
const grassU={near:24,wm:{value:1},uGL:{near:{value:24},far:{value:64}},uGC:{near:{value:new THREE.Vector2()},far:{value:new THREE.Vector2()}}};
function patchGeo(kind,n,L,blades,seed,seg=1){return memo('gg'+kind+n+L+seg,()=>{const g=new THREE.InstancedBufferGeometry(),P=[],I=[],r=makeRng(seed);
  for(let b=0;b<blades;b++){const i=P.length/3;
    if(kind==='near'){const[T,W]={2:[[0,.55],[1,.75]],3:[[0,.4,.73],[.9,.95,.6]],4:[[0,.3,.58,.82],[.85,1,.78,.48]]}[seg];T.forEach((t,k)=>P.push(-W[k],t,b+.5,W[k],t,b+.5));P.push(0,1,b+.5);for(let k=0;k+1<seg;k++){const a=i+k*2;I.push(a,a+1,a+3,a,a+3,a+2);}const e=i+seg*2;I.push(e-2,e-1,e);}
    else if(seg>1){P.push(-.8,0,b+.5,.8,0,b+.5,-.7,.55,b+.5,.7,.55,b+.5,0,1,b+.5);I.push(i,i+1,i+3,i,i+3,i+2,i+2,i+3,i+4);}else{P.push(-1,0,b+.5,1,0,b+.5,0,1,b+.5);I.push(i,i+1,i+2);}}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setIndex(I);
  const O=new Float32Array(n*4),R=new Float32Array(n*4),m=Math.ceil(Math.sqrt(n)),ord=[...Array(n).keys()],r2=makeRng(seed+91);for(let i=n-1;i>0;i--){const j=(r2.next()*(i+1))|0;[ord[i],ord[j]]=[ord[j],ord[i]];}for(let k_=0;k_<n;k_++){const i=ord[k_],at=k_*4;O[at]=((i%m)+r.next())/m*L;O[at+1]=(Math.floor(i/m)+r.next())/m*L;O[at+2]=r.next();for(let k=0;k<4;k++)R[at+k]=r.next();}
  g.setAttribute('aO',new THREE.InstancedBufferAttribute(O,4));g.setAttribute('aR',new THREE.InstancedBufferAttribute(R,4));g.instanceCount=n;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e4);return g;});}
export function buildGrass(L,group,q){
  const home=L.kind==='home',N={baixa:home?[150,4,260]:[340,5,600],media:home?[620,9,900]:[446,10,615],alta:[2000,12,5000]}[q],bl=24,cl={baixa:38,media:46,alta:70}[q];
  grassU.wm.value=q==='baixa'?.68:1;
  const a=new THREE.Mesh(patchGeo('near',N[0],bl,N[1],5,{baixa:2,media:2,alta:3}[q]),grassMat('near')),b=new THREE.Mesh(patchGeo('far',N[2],cl,q==='baixa'?4:5,6,q==='alta'?2:1),grassMat('far'));
  for(const m of[a,b]){m.userData.grass=1;m.renderOrder=2;m.frustumCulled=false;m.receiveShadow=true;m.matrixAutoUpdate=false;group.add(m);}
  return{// menos touceiras, espalhadas por igual (a ordem das instâncias é embaralhada na criação)
    setTier(low){const k=low&&q==='media';a.geometry.instanceCount=Math.round(N[0]*(k?.7:1));b.geometry.instanceCount=Math.round(N[2]*(k?.6:1));},
    update(cam){grassU.uGL.far.value=cl;const e=cam.matrixWorld.elements,l=Math.hypot(e[8],e[10])||1,fx=-e[8]/l,fz=-e[10]/l;grassU.uGC.near.value.set(cam.position.x+fx*bl*.4,cam.position.z+fz*bl*.4);grassU.uGC.far.value.set(cam.position.x+fx*cl*.42,cam.position.z+fz*cl*.42);}};
}
