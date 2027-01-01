// Mundo: monta a planta procedural em cena e responde às consultas de colisão, câmera, caminho e mapa.
import * as THREE from 'three';
import {clamp,smooth,makeRng} from './util.js';
import {hearthLevel} from './regions.js';
import {createLayout,nav,LOTS,NN,NH} from './world_layout.js';
import {getTextures,solidMaterial,U} from './world_mat.js';
import {buildTerrain} from './terrain.js';
import {buildProps} from './props.js';
import {Geo} from './world_geo.js';
import {buildFlora,buildGrass} from './world_flora.js';
import {createSky,skyPreset} from './sky.js';
import {createAmbient} from './world_fx.js';
import {createCharacter} from './characters.js';
import {createHomeBuildings} from './world_home.js';
import {createBreakables} from './world_break.js';
import {createContacts} from './world_contact.js';
import {setCharLight} from './world_charlight.js';
import {buildStory} from './world_story.js';
import {buildLandmarks} from './world_marks.js';
import {createAlagadaWorld} from './world_alagada.js';
import {createCasteloWorld} from './world_castelo.js';
import {createMontanhaWorld} from './world_montanha.js';

export function createWorld(G,o){
  if(o.region==='castelo')return createCasteloWorld(G,o);
  if(o.region==='montanha')return createMontanhaWorld(G,o);
  if(o.region==='alagada')return createAlagadaWorld(G,o);
  Geo.hq=G.quality==='alta';
  const kind=o.kind||'mission',q=G.quality,scene=G.scene,oldFog=scene.fog,oldBg=scene.background;
  const L=createLayout({kind,seed:o.seed>>>0,stage:o.stage||1,missionType:{purificar:'defesa',escoltar:'caca',selo:'caca'}[o.missionType]||o.missionType||'caca',yields:kind==='mission'?G.run?.path?.yields||[]:[]}),group=new THREE.Group();group.name='mundo';
  getTextures(G.renderer);
  const p=skyPreset(o.time||'dia',o.weather||'limpo');
  if(kind==='sanctuary'){p.mist=.35;p.rays=1;}if(kind==='home'){p.mist=Math.min(p.mist,.3)*(1.3-hearthLevel(G.meta?.data)*.12);if(p.night)p.hi*=1.15;else{p.hi*=1.3;p.hg.lerp(new THREE.Color(0xc8b090),.35);}}if(kind==='arena'){p.mist=.4;p.i*=1.25;p.fog.lerp(new THREE.Color(0x7f9a96),.42);p.hor.lerp(new THREE.Color(0xffc988),.5);p.cl.lerp(new THREE.Color(0xffd9a0),.5);p.mid.lerp(new THREE.Color(0x8a8f8c),.4);p.hs.lerp(new THREE.Color(0x7fa6ac),.5);}
  // névoa: área de jogo limpa, fundo esfumaçado; o que ela esconde não é desenhado
  const range=low=>{let n=low?24:28,f=low?44:53;if(kind==='home')n*=.82+.05*hearthLevel(G.meta?.data);
    if(kind==='home'){n=low?30:36;f=low?62:74;}else if(kind==='sanctuary'){n=28;f=72;}else if(kind==='arena'){n=low?28:34;f=low?54:64;}
    if(p.thick){n-=8;f-=12;}else if(p.wet){n-=4;f-=6;}return[n,f];};
  [p.n,p.f]=range(q==='baixa');
  const CUT=p.f*1.12+2,FAR=p.f*1.38+8,oldFar=G.camera.far;G.camera.far=FAR;G.camera.updateProjectionMatrix();
  setCharLight(p);
  // animação reduzida onde a névoa começa; nada anima nem aparece além do corte (chefe e arena nunca são cortados)
  const viewCut=kind==='arena'?1e4:CUT;G.lodFar=Math.min(28,p.n);G.viewCut=viewCut;
  const terrain=buildTerrain(L,group,q);
  const sky=createSky(G,L,p,group);
  buildProps(L,group,q);buildStory(L,group,q);const marks=buildLandmarks(L,group,p,CUT,FAR),home=kind==='home'?createHomeBuildings(G,L,group,p,changed):null,chunks=group.children.filter(m=>m.userData.prop),vis=CUT;let cullT=0,pv=CUT;const baseM=solidMaterial(false,q),nearM=solidMaterial(false,q,true);{const c0=chunks.find(m=>m.userData.caster);if(c0&&kind!=='sanctuary')c0.material=nearM;}
  const flora=buildFlora(L,group,q,vis),grass=buildGrass(L,group,q),amb=createAmbient(G,L,sky,group);
  const brk=kind==='mission'||kind==='arena'?createBreakables(G,L,group,{touch:()=>sky.touch(),onBreak:(p,v)=>G.mission?.onBreak?.(p,v)}):null;
  const contacts=createContacts(G,L,group,viewCut);
  scene.add(group);
  const col=collision(L);
  const w={kind,seed:o.seed,size:L.size,group,layout:L,spawn:L.spawn,exit:L.exit,pois:L.pois.concat(L.ambient),boss:kind==='arena'?{x:0,z:8,yaw:Math.PI}:null,sunDir:sky.dir,time:p.time,weather:p.weather,
    heightAt:L.heightAt,...col,breakAt:(x,z,r)=>brk?brk.breakAt(x,z,r):0,breakables:brk?brk.list:[],inTallGrass:(x,z)=>L.tallAt(x,z)>.45,minimap:drawMap(L),
    update(dt,focus){U.uT.value+=dt;U.uMist.value.w=U.uT.value;if(G.camera.far!==FAR){G.camera.far=FAR;G.camera.updateProjectionMatrix();}const f=focus||G.camera.position;col.tick(dt);const hero=ren?ren.root.position:f;U.uPl.value.set(hero.x,hero.y||0,hero.z);G.camera.updateMatrixWorld();if(G.scene.environment)G.scene.environment=null;
      sky.update(dt,kind==='sanctuary'?SF:f,G.camera,flora);flora.update(G.camera);cullT-=dt;if(cullT<=0&&(kind==='mission'||kind==='home')){cullT=.25;const c=G.camera.position;for(const m of chunks){const s=m.geometry.boundingSphere,d=Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius;m.visible=d<pv;if(m.userData.caster){const w=d<6?nearM:baseM;if(m.material!==w)m.material=w;}const e=m.userData.early;if(e){const far=q!=='alta'&&d>{baixa:kind==='home'?-1e9:9,media:14}[q];if(far!==m.userData.far){m.userData.far=far;m.geometry.setDrawRange(0,far?e:Infinity);}}}}grass.update(G.camera);amb.update(dt,kind==='sanctuary'?SF:f);if(brk)brk.update(dt,G.camera);if(ren)ren.update(dt);if(home)home.crit.update(dt,w);contacts.update(dt);},
    // troca de qualidade com o mapa já montado: névoa mais densa, menos capim e folhagem, chão simples e só a sombra de contato
    ground(q){terrain.setTier(q);},
    setIso(on){sky.setIso?.(on);},
    setTier(t){const low=t==='baixa',[n,f]=range(low),F=f*1.12+2;if(G.scene.fog){G.scene.fog.near=n;G.scene.fog.far=f;}pv=Math.min(F,CUT);G.viewCut=kind==='arena'?1e4:pv;G.lodFar=Math.min(low?20:28,n);
      terrain.setTier(t);grass.setTier(low);flora.setTier(low);sky.setTier(low);cullT=0;},
    dispose(){G.lodFar=G.viewCut=undefined;G.camera.far=oldFar;G.camera.updateProjectionMatrix();scene.remove(group);if(ren){scene.remove(ren.root);ren.dispose();}flora.dispose();marks.dispose();contacts.dispose();brk?.dispose();home?.dispose();terrain.dispose();sky.dispose();amb.dispose();
      group.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m.geometry&&m.geometry.attributes.ex)m.geometry.dispose();});group.clear();if(scene.fog&&scene.fog!==oldFog)scene.fog=oldFog;scene.background=oldBg;}};
  if(home){w.spawn={...L.spawn,yaw:innerWidth<innerHeight?-.21:0};
    const at=(l,lx,lz,yaw=0)=>{const c=Math.cos(l.yaw),s=Math.sin(l.yaw);return{x:l.x+lx*c+lz*s,z:l.z-lx*s+lz*c,yaw:l.yaw+yaw};},lot=id=>LOTS.find(l=>l.id===id),C=lot('casa'),D=lot('dojo');
    w.stations=LOTS.map(l=>({id:l.id,...at(l,0,l.sz),r:l.r,label:l.label,look:{x:l.x,z:l.z}}));w.stations.push({id:'portao',x:0,z:20.6,r:2.6,label:'Partir em jornada',look:{x:0,z:23}});
    w.spots={treino:[at(D,-.95,.2,Math.PI/2),at(D,.95,.2,-Math.PI/2),at(D,-3.4,6.35,Math.PI),at(D,3.4,6.35,Math.PI)],portao:[{x:2.5,z:16.2,yaw:Math.PI+.3},{x:-2.7,z:15.2,yaw:Math.PI-.35},{x:3.1,z:13.6,yaw:Math.PI+.6}],
      varanda:[at(C,-1.1,2.2),at(C,1.1,2.2),at(C,-2.6,2.2),at(C,2.6,2.2)],casa:[at(C,-2.6,5.4),at(C,3.2,5.2),{x:-3.4,z:4.6,yaw:1},{x:3.6,z:10.6,yaw:-1},{x:-3,z:-6.2,yaw:.6}],horta:at(lot('horta'),0,2.05,Math.PI),cozinha:at(lot('cozinha'),-.6,2.5,Math.PI),tae:[at(C,-1.1,2.2),{x:-3.1,z:9.4,yaw:1.4},{x:3.2,z:12.4,yaw:.5}]};
    w.home=home;w.decorSpots=home.spots;w.refreshHome=()=>home.refresh();
  }
  function changed(lots,soft){sky.touch();if(soft)return;col.rebuild();amb.refires();
    for(const s of lots.spot||[]){const V=new THREE.Vector3(s.x,(s.y??L.ground(s.x,s.z))+.8,s.z);G.fx?.dust?.(V,6);G.fx?.burst?.(V,0xffd58a,10);}const g=drawMap(L),x=w.minimap.getContext('2d');x.drawImage(g,0,0);
    for(const l of lots)if(l.w)for(let i=0;i<12;i++){const a=i/12*6.283,V=new THREE.Vector3(l.x+Math.sin(a)*l.w*.5,0,l.z+Math.cos(a)*l.w*.5);V.y=L.ground(V.x,V.z)+.2;G.fx?.dust?.(V,7);if(i%3===0){V.y+=1.6;G.fx?.burst?.(V,0xffd58a,6);}}
    // ninguém fica preso dentro da parede nova
    const p=G.player;if(p){const k=col.inside(p.pos.x,p.pos.z,.42);if(k){const s=w.freeSpot(p.pos.x,p.pos.z,8);p.pos.x=s.x;p.pos.z=s.z;}p.pos.y=L.heightAt(p.pos.x,p.pos.z);p.rig?.root?.position.copy(p.pos);}}
  let ren=null;const SF=new THREE.Vector3(1,0,-1);
  if(kind==='sanctuary'){
    try{ren=createCharacter(G,'ren',{variant:0});scene.add(ren.root);const x=-.95,z=-3.9;ren.root.position.set(x,L.heightAt(x,z),z);ren.root.rotation.y=.16;ren.locomotion?.(0,0);}catch(e){console.error('ren',e);ren=null;}
    const y=L.heightAt(-.2,-9.4);
    // paisagem: Ren à direita do centro, menu à esquerda; retrato: Ren no alto, menu embaixo
    const wide={pos:[.35,y+1.15,-8.3],look:[1.55,y+2.35,0]},tall={pos:[-.5,y+1.5,-9.8],look:[-.35,y+.6,0]};
    Object.defineProperty(w,'camAnchor',{get:()=>innerWidth<innerHeight?tall:wide});w.ren=ren;
  }
  // mapa montado numa qualidade mais alta que a atual (ou já na 'baixa'): acerta sombra e afins
  if(q==='baixa'){sky.setTier(true);G.lodFar=Math.min(20,p.n);}
  warm(G,group);return w;
}
// compila os programas com a cena já montada, no mesmo alvo HDR do pós-processamento: nada trava no primeiro quadro
let hdr=null;
function warm(G,group){const R=G.renderer;if(!R.compile)return;hdr=hdr||new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});const v=group.children.map(o=>o.visible),old=R.getRenderTarget(),t=R.toneMapping;for(const o of group.children)o.visible=true;R.toneMapping=THREE.NoToneMapping;R.setRenderTarget(hdr);try{R.compile(G.scene,G.camera);}catch(e){console.error('compile',e);}R.setRenderTarget(old);R.toneMapping=t;group.children.forEach((o,i)=>o.visible=v[i]);}

export function collision(L){
  const CS=4,GNN=52,OFF=GNN*CS/2,cells=new Array(GNN*GNN),cs=[];let stamp,tick=0;
  const ci=v=>clamp(Math.floor((v+OFF)/CS),0,GNN-1);
  function fill(){cs.length=0;cs.push(...L.colliders,...(L.dyn||[]));stamp=new Int32Array(cs.length);tick=0;cells.fill(undefined);cs.forEach((c,i)=>{const e=c.t?Math.hypot(c.hw,c.hd):c.r;for(let b=ci(c.z-e);b<=ci(c.z+e);b++)for(let a=ci(c.x-e);a<=ci(c.x+e);a++)(cells[b*GNN+a]||(cells[b*GNN+a]=[])).push(i);});}
  fill();if(L.dyn)nav(L);
  const inside=(x,z,r)=>cs.some(c=>{if(!(c.m&1))return false;const dx=x-c.x,dz=z-c.z;if(!c.t)return Math.hypot(dx,dz)<c.r+r;return Math.abs(dx*c.c-dz*c.s)<c.hw+r&&Math.abs(dx*c.s+dz*c.c)<c.hd+r;});
  const out={x:0,z:0},dirO={x:0,z:0};
  
  function resolveCircle(x,z,r=.4){
    const bound=()=>{const d=Math.hypot(x,z),m=L.radius(Math.atan2(x,z))-r-.1;if(d>m){x*=m/d;z*=m/d;}};bound();
    for(let it=0;it<3;it++){let hit=false;const t=++tick;
      for(let b=ci(z-r);b<=ci(z+r);b++)for(let a=ci(x-r);a<=ci(x+r);a++){const l=cells[b*GNN+a];if(l)for(let k=0;k<l.length;k++){const i=l[k];if(stamp[i]===t)continue;stamp[i]=t;const c=cs[i];if(!(c.m&1))continue;const dx=x-c.x,dz=z-c.z;
        if(!c.t){const R=c.r+r,d2=dx*dx+dz*dz;if(d2<R*R){const d=Math.sqrt(d2);if(d<1e-4)x+=R;else{const k2=(R-d)/d;x+=dx*k2;z+=dz*k2;}hit=true;}}
        else{const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,qx=clamp(lx,-c.hw,c.hw),qz=clamp(lz,-c.hd,c.hd);let nx=lx-qx,nz=lz-qz;const d2=nx*nx+nz*nz;if(d2>=r*r)continue;
          let px,pz;if(d2>1e-8){const d=Math.sqrt(d2),k2=(r-d)/d;px=nx*k2;pz=nz*k2;}else{const ex=c.hw-Math.abs(lx),ez=c.hd-Math.abs(lz);if(ex<ez){px=Math.sign(lx||1)*(ex+r);pz=0;}else{px=0;pz=Math.sign(lz||1)*(ez+r);}}
          x+=px*c.c+pz*c.s;z+=-px*c.s+pz*c.c;hit=true;}}}
      if(!hit)break;}
    bound();out.x=x;out.z=z;return out;}
  // menor t em que o segmento toca um obstáculo com a máscara dada
  function cast(ax,ay,az,bx,by,bz,mask,pad){
    const dx=bx-ax,dy=by-ay,dz=bz-az,len=Math.hypot(dx,dz);let best=1;const t0=++tick,n=Math.max(1,Math.ceil(len/2.5));
    for(let s=0;s<=n;s++){const px=ax+dx*s/n,pz=az+dz*s/n;for(let b=ci(pz-1.3);b<=ci(pz+1.3);b++)for(let a=ci(px-1.3);a<=ci(px+1.3);a++){const l=cells[b*GNN+a];if(!l)continue;for(let k=0;k<l.length;k++){const i=l[k];if(stamp[i]===t0)continue;stamp[i]=t0;const c=cs[i];if(!(c.m&mask))continue;const ox=ax-c.x,oz=az-c.z;let t=2,te=2;
        if(!c.t){const R=c.r+pad,A=dx*dx+dz*dz,B=ox*dx+oz*dz,C=ox*ox+oz*oz-R*R;if(A<1e-9)continue;if(C<0){if(mask===1&&B<-.02*Math.sqrt(A))return 0;continue;}const D=B*B-A*C;if(D<0)continue;t=(-B-Math.sqrt(D))/A;te=(-B+Math.sqrt(D))/A;}
        else{const lx=ox*c.c-oz*c.s,lz=ox*c.s+oz*c.c,vx=dx*c.c-dz*c.s,vz=dx*c.s+dz*c.c,X=c.hw+pad,Z=c.hd+pad;let a0=-1e9,a1=1e9;if(Math.abs(vx)<1e-9){if(Math.abs(lx)>X)continue;}else{const p1=(-X-lx)/vx,p2=(X-lx)/vx;a0=Math.max(a0,Math.min(p1,p2));a1=Math.min(a1,Math.max(p1,p2));}if(Math.abs(vz)<1e-9){if(Math.abs(lz)>Z)continue;}else{const p1=(-Z-lz)/vz,p2=(Z-lz)/vz;a0=Math.max(a0,Math.min(p1,p2));a1=Math.min(a1,Math.max(p1,p2));}if(a0>a1)continue;t=a0;te=a1;if(mask===1&&t<0&&te>0){const gx=X-Math.abs(lx),gz=Z-Math.abs(lz);if((gx<gz?vx*Math.sign(lx):vz*Math.sign(lz))<-.02)return 0;continue;}if(t<0&&!(c.y0>ay))continue;}
        if(mask===1){if(te>=0&&t<best)best=Math.max(0,t);continue;}
        // faixa vertical do obstáculo
        const y0=ay+dy*clamp(t),y1=ay+dy*clamp(te);if(te<0)continue;const lo=Math.min(y0,y1),hi=Math.max(y0,y1);if(hi<c.y0||lo>c.y1)continue;if(t<0)t=0;if((y0<c.y0||y0>c.y1)&&Math.abs(dy)>1e-6){const ty=((y0<c.y0?c.y0:c.y1)-ay)/dy;if(ty<t||ty>te)continue;t=ty;}
        if(t<best&&t>=0)best=t;}}}
    return best;}
  function segmentBlocked(ax,az,bx,bz,y){
    const a=y??L.heightAt(ax,az)+1.3,b=y??L.heightAt(bx,bz)+1.1;if(cast(ax,a,az,bx,b,bz,4,0)<1)return true;
    const n=Math.ceil(Math.hypot(bx-ax,bz-az)/2.5);for(let i=1;i<n;i++){const t=i/n;if(L.ground(ax+(bx-ax)*t,az+(bz-az)*t)>a+(b-a)*t)return true;}return false;}
  function cameraClamp(f,t){
    let k=cast(f.x,f.y,f.z,t.x,t.y,t.z,2,.22);const d=f.distanceTo(t);if(k<1)k=Math.max(0,k-.12/Math.max(d,.1));
    const n=Math.max(4,Math.ceil(d/.4));for(let i=1;i<=n;i++){const s=i/n;if(s>k)break;if(L.heightAt(f.x+(t.x-f.x)*s,f.z+(t.z-f.z)*s)+.24>f.y+(t.y-f.y)*s){k=Math.max(0,(i-1)/n);break;}}
    return k;}
  // ---- caminho: linha direta quando livre; senão campo de fluxo até o alvo
  let B=L.nav;const cell=(x,z)=>clamp(Math.floor(z+NH),0,NN-1)*NN+clamp(Math.floor(x+NH),0,NN-1),solid=(x,z)=>B[cell(x,z)];
  const los=(ax,az,bx,bz)=>{const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.45);for(let i=1;i<=n;i++){const t=i/n;if(solid(ax+(bx-ax)*t,az+(bz-az)*t)&&i<n-1)return false;}return cast(ax,0,az,bx,0,bz,1,.405)>=1-1/Math.max(d,1);};
  const fields=[],Q=new Int32Array(NN*NN);let clock=0,budget=2;
  function openNear(k){if(!B[k]&&L.vis[k])return k;const i=k%NN,j=(k/NN)|0;let b=-1,bd=1e9;for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++){const a=i+u,c=j+v;if(a<0||c<0||a>=NN||c>=NN||B[c*NN+a]||!L.vis[c*NN+a])continue;const d=u*u+v*v;if(d<bd){bd=d;b=c*NN+a;}}return b;}
  function field(tx,tz){const ti=tx+NH,tj=tz+NH;let best=null,bd=1e9;for(const f of fields){const d=Math.hypot(f.i-ti,f.j-tj);if(d<bd){bd=d;best=f;}}
    if(best&&(bd<1.6||(budget<=0&&bd<9))){best.u=clock;return best;}if(budget<=0)return null;budget--;
    let f;if(fields.length<6){f={d:new Int16Array(NN*NN)};fields.push(f);}else{f=fields[0];for(const g of fields)if(g.u<f.u)f=g;}f.i=ti;f.j=tj;f.u=clock;f.d.fill(-1);const s=openNear(cell(tx,tz));if(s<0)return f;let h=0,t=0;Q[t++]=s;f.d[s]=0;
    while(h<t){const k=Q[h++],v=f.d[k]+1;if(!B[k+1]&&f.d[k+1]<0){f.d[k+1]=v;Q[t++]=k+1;}if(!B[k-1]&&f.d[k-1]<0){f.d[k-1]=v;Q[t++]=k-1;}if(!B[k+NN]&&f.d[k+NN]<0){f.d[k+NN]=v;Q[t++]=k+NN;}if(!B[k-NN]&&f.d[k-NN]<0){f.d[k-NN]=v;Q[t++]=k-NN;}}
    return f;}
  function steer(x,z,tx,tz,r=.4){void r;let dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);if(d<.05){dirO.x=dirO.z=0;return dirO;}dirO.x=dx/d;dirO.z=dz/d;if(d<1.2||los(x,z,tx,tz))return dirO;
    // entre as células livres e visíveis ao redor, segue para a mais próxima do alvo no campo: o progresso é sempre crescente
    const f=field(tx,tz);if(f){const k=cell(x,z),i=k%NN,j=(k/NN)|0;let bc=1e9,gx=0,gz=0;if(f.d[k]===0)return dirO;
      for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){const a=i+u,c=j+v;if(a<0||c<0||a>=NN||c>=NN)continue;const q=f.d[c*NN+a];if(q<0||q>=bc)continue;const px=a-NH+.5,pz=c-NH+.5;if((px-x)**2+(pz-z)**2<.012){const m=c*NN+a;for(const o of[1,-1,NN,-NN]){const e=f.d[m+o];if(e>=0&&e<q&&e<bc){bc=e;gx=(m+o)%NN-NH+.5;gz=(((m+o)/NN)|0)-NH+.5;}}continue;}if(cast(x,0,z,px,0,pz,1,(px-x)**2+(pz-z)**2<1.7?.27:.385)<1)continue;bc=q;gx=px;gz=pz;}
      if(bc<1e9){dx=gx-x;dz=gz-z;d=Math.hypot(dx,dz)||1;dirO.x=dx/d;dirO.z=dz/d;return dirO;}}
    const a0=Math.atan2(dx,dz);for(const o of[.45,-.45,.9,-.9,1.4,-1.4,2,-2]){const a=a0+o,sx=Math.sin(a),sz=Math.cos(a);if(los(x,z,x+sx*2.2,z+sz*2.2)){dirO.x=sx;dirO.z=sz;break;}}return dirO;}
  // ponto livre mais próximo de (x,z), alcançável a pé
  function freeSpot(x,z,max=6){const i=Math.floor(x+NH),j=Math.floor(z+NH);let b=null,bd=1e9;for(let v=-max;v<=max;v++)for(let u=-max;u<=max;u++){const a=i+u,c=j+v;if(a<1||c<1||a>=NN-1||c>=NN-1)continue;const k=c*NN+a;if(!L.vis[k]||B[k])continue;const px=a-NH+.5,pz=c-NH+.5,d=(px-x)**2+(pz-z)**2;if(d<bd){bd=d;b={x:px,z:pz};}}return b||{x,z};}
  return{inside,rebuild(){fill();nav(L);B=L.nav;fields.length=0;},resolveCircle,segmentBlocked,cameraClamp,steer,freeSpot,tick(dt){clock+=dt;budget=1;}};
}

// Mapa pintado à mão: tinta sobre papel.
function drawMap(L){
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),r=makeRng(L.seed^55),n=L.noise,k=S/L.size,X=a=>(a+L.size/2)*k,im=x.createImageData(S,S);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const wx=i/k-L.size/2,wz=j/k-L.size/2,d=Math.hypot(wx,wz)-L.radius(Math.atan2(wx,wz)),f=n(i*.05,j*.05)*.5+n(i*.21,j*.21)*.3+n(i*.7,j*.7)*.25,h=L.ground(wx,wz),sl=L.ground(wx+1,wz+1)-h;let R=214+f*20,Gc=196+f*20,B=156+f*20;
    const sh=clamp(-sl*.35,-.25,.35)*(d>-2?.7:1);R-=sh*70;Gc-=sh*66;B-=sh*56;
    const ct=Math.abs(((h/1.6)%1+1)%1-.5);if(d<0&&ct>.46){R-=14;Gc-=14;B-=12;}
    if(d>-.5){const m=smooth(-.5,5,d+f*3)*.72;R=R*(1-m)+62*m;Gc=Gc*(1-m)+56*m;B=B*(1-m)+48*m;}
    const dw=L.watD(wx,wz);if(dw<2.7&&d<14){const m=.75+.25*Math.sin(dw*7);R=R*.32+54*m;Gc=Gc*.4+88*m;B=B*.45+102*m;}
    const o=(j*S+i)*4;im.data[o]=R;im.data[o+1]=Gc;im.data[o+2]=B;im.data[o+3]=255;}
  x.putImageData(im,0,0);x.lineCap=x.lineJoin='round';
  for(const[w,cl]of[[4.6,'rgba(92,62,34,.55)'],[2.9,'rgba(236,218,176,.95)']]){x.lineWidth=w;x.strokeStyle=cl;for(const p of L.paths){x.beginPath();p.forEach((q,i)=>i?x.lineTo(X(q.x),X(q.z)):x.moveTo(X(q.x),X(q.z)));x.stroke();}}
  for(const t of L.trees){const a=X(t.x),b=X(t.z),s=1.5+t.s*1.3,i=t.v===4;x.fillStyle=i?`rgba(150,44,22,${r.range(.6,.9)})`:`rgba(38,${r.int(54,72)},36,${r.range(.55,.88)})`;x.beginPath();x.ellipse(a,b-s*.4,s*1.15,s*.8,0,0,6.3);x.fill();x.strokeStyle='rgba(24,20,14,.55)';x.lineWidth=.7;x.beginPath();x.moveTo(a,b);x.lineTo(a,b+s*.8);x.stroke();}
  for(const t of L.rocks){if(t.s<.8)continue;x.fillStyle='rgba(58,54,48,.55)';x.beginPath();x.ellipse(X(t.x),X(t.z),t.s*k*.7,t.s*k*.55,t.yaw,0,6.3);x.fill();}
  const box={house:[5.4,4],hut:[4,3.2],tent:[3.4,4],wall:[2.6,.8],wallbroken:[2.4,.7],palisade:[2.6,.6],hall:[3.4,3],tower:[3,3],gate:[5,2.4],bridge:[3,9],shrinecore:[3,3],bigpillar:[3.4,3.4],irongate:[9,5],well:[2,2],cart:[1.8,3]};
  for(const t of[...L.props,...(L.kind==='home'?LOTS.filter(l=>l.grow).map(l=>({type:'lote',x:l.x,z:l.z,yaw:l.yaw,w:l.w,d:l.d})):[]),...L.bridges.map(b=>({...b,type:'bridge'}))]){const b=t.w?[t.w,t.d]:box[t.type];if(t.type==='torii'||t.type==='toriibig'){const s=t.type==='torii'?1:1.6;x.strokeStyle='#a5301a';x.lineWidth=1.5*s;x.beginPath();const a=X(t.x),q=X(t.z);x.moveTo(a-3.4*s,q-2.6*s);x.lineTo(a+3.4*s,q-2.6*s);x.moveTo(a-2.6*s,q-1.1*s);x.lineTo(a+2.6*s,q-1.1*s);x.moveTo(a-2*s,q-2.6*s);x.lineTo(a-2*s,q+2.6*s);x.moveTo(a+2*s,q-2.6*s);x.lineTo(a+2*s,q+2.6*s);x.stroke();continue;}if(!b)continue;
    x.save();x.translate(X(t.x),X(t.z));x.rotate(-t.yaw);x.fillStyle={tent:t.red?'#8c3424':'#b89c6c',bridge:'#a33a22'}[t.type]||(b[0]*b[1]>8?'#4d4238':'#51483e');x.strokeStyle='rgba(20,14,8,.8)';x.lineWidth=.8;x.fillRect(-b[0]*k/2,-b[1]*k/2,b[0]*k,b[1]*k);if(b[0]*b[1]>8){x.strokeRect(-b[0]*k/2,-b[1]*k/2,b[0]*k,b[1]*k);x.beginPath();x.moveTo(-b[0]*k/2,0);x.lineTo(b[0]*k/2,0);x.stroke();}x.restore();}
  const g=x.createRadialGradient(S/2,S/2,S*.36,S/2,S/2,S*.72);g.addColorStop(0,'rgba(60,34,10,0)');g.addColorStop(1,'rgba(48,26,8,.55)');x.fillStyle=g;x.fillRect(0,0,S,S);
  return c;
}
