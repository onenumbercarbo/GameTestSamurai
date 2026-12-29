// Dama Shizuku, guardiã do registro dos nomes. Fase 1: leque, lâminas de água e tiras com nomes que estouram se não
// forem cortadas. Fase 2: a maré sobe e ela se parte em reflexos; só a verdadeira se reflete na água. Fase 3: lê o
// último nome, a escrita prende o chão em faixas; aparar na hora certa rasga o pergaminho.
import * as THREE from 'three';
import {Foe} from './combat_foe.js';
import {createCharacter} from './characters.js';
import {chest,inArc} from './combat.js';
import {angleDelta,clamp} from './util.js';
import {tide,surfaceY} from './enemies_alagada.js';
import {SHIZUKU} from './story_alagada.js';
const V=new THREE.Vector3(),PI=Math.PI,TAU=PI*2,ID=new THREE.Matrix4();
const NOMES=['Hana','Jinbei','Sayo','Toku','Kiyo','Saburo','Okane'];
const glow=(color,op)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide});

// papel escrito: textura gerada uma vez (pergaminho, tiras e nomes)
const texs={};
function paper(key,w,h,draw){if(texs[key])return texs[key];const c=document.createElement('canvas');c.width=w||16;c.height=h;const x=c.getContext('2d');draw(x,w,h,c);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return texs[key]=t;}
function inkPaper(x,w,h,cols){x.fillStyle='#e8e4d4';x.fillRect(0,0,w,h);x.strokeStyle='#14222a';x.lineCap='round';let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<cols;i++){const cx=(i+.5)*w/cols;for(let y=10;y<h-10;y+=13){if(r()<.18)continue;for(let k=0;k<3;k++){x.lineWidth=1+r()*2.4;x.beginPath();x.moveTo(cx+(r()-.5)*9,y+(r()-.5)*9);x.lineTo(cx+(r()-.5)*9,y+(r()-.5)*9);x.stroke();}}}
  x.fillStyle='#8a2a30';x.fillRect(0,0,w,3);x.fillRect(0,h-3,w,3);}
// nomes no ar: fonte do título (a mesma das telas), largura medida e uma pincelada escura por trás
const FONTE='"Shippori Mincho","Noto Serif CJK JP",serif';
function pincel(x,w,h){let s=w*7+3;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.lineCap='round';
  for(let i=0;i<7;i++){const y=h*.5+(i-3)*h*.066+(r()-.5)*5;x.strokeStyle=`rgba(5,18,26,${i===3?.82:.56})`;x.lineWidth=h*(.11+r()*.07)*(i===0||i===6?.5:1);
    x.beginPath();x.moveTo(14+r()*16,y+r()*5);x.quadraticCurveTo(w*.5,y-6+r()*4,w-14-r()*24,y-2+r()*6);x.stroke();}}
function nameSprite(txt,color='#d8fbf6',alt=.46){const t=paper('n'+txt+color,0,112,(x,w,h,c)=>{const f='800 62px '+FONTE;x.font=f;const M=x.measureText(txt);c.width=Math.ceil(Math.max(M.width,(M.actualBoundingBoxLeft||0)+(M.actualBoundingBoxRight||0)))+84;
    pincel(x,c.width,h);x.font=f;x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin='round';const y=h*.5+((M.actualBoundingBoxAscent||46)-(M.actualBoundingBoxDescent||12))/2;
    x.lineWidth=8;x.strokeStyle='rgba(4,16,22,.95)';x.strokeText(txt,c.width/2,y);x.fillStyle=color;x.fillText(txt,c.width/2,y);});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,depthTest:false,fog:false}));const a=t.image.width/t.image.height;s.scale.set(alt*a,alt,1);s.renderOrder=30;s.userData={alt,a};return s;}

// ---------- golpes ----------
const S={
  leque1:{id:'leque1',na:'atk_a',anim:'light1',dur:1.15,hit:.6,range:3.3,half:1.1,dmg:13,posture:13,lunge:2.2,lock:.72,rec:.8,link:.8,tilt:.4,tele:true,min:0,max:4.5,w:3},
  leque2:{id:'leque2',na:'atk_b',anim:'light2',dur:.95,hit:.58,range:3.3,half:1.1,dmg:13,posture:13,lunge:1.6,rec:1.1,tilt:-.4,tele:true},
  giro:{id:'giro',na:'atk_c',anim:'sweep',dur:1.6,hit:.64,shape:'circle',range:3.6,dmg:18,posture:18,heavy:true,tele:true,knock:true,lock:.5,rec:1.3,min:0,max:3.6,w:2,cd:6},
  laminas:{id:'laminas',anim:'heavy',dur:1.7,hit:.62,range:13,shape:'line',width:1,dmg:14,posture:10,noHit:true,lock:.6,rec:1.1,min:3,max:16,w:3,cd:4},
  papeis:{id:'papeis',anim:'roar',dur:1.8,hit:.55,noHit:true,range:1,dmg:14,rec:1.1,min:0,max:30,w:2.4,cd:11},
  escrita:{id:'escrita',anim:'roar',dur:2.7,hit:.8,noHit:true,range:1,dmg:24,posture:14,rec:1.5,min:0,max:30,w:3.4,cd:9}
};
export const SHIZUKU_ATTACKS=S;
S.leque1.next=()=>S.leque2;S.leque2.next=null;
for(const a of[S.leque1,S.leque2,S.giro])a.onHit=e=>{e.sfx('al_leque');if(a.id==='giro'){V.set(e.pos.x,surfaceY(e.G,e.pos.x,e.pos.z),e.pos.z);e.G.fx.ring(V,{r:3.6,color:0x8fe0dc});e.G.fx.splash?.(V,2);}};
S.laminas.onStart=e=>e.sfx('al_agua');
S.laminas.onLock=(e,a)=>{const G=e.G,dur=a.dur/e.haste*a.hit-e.t;e.fan=(e.phase>1?[-.5,-.25,0,.25,.5]:[-.36,0,.36]).map(d=>e.yaw+d);for(const y of e.fan)G.fx.telegraph({shape:'line',x:e.pos.x,z:e.pos.z,yaw:y,r:a.range,width:.9,dur,color:0x40c8d8});};
S.laminas.onHit=(e,a)=>{for(const y of e.fan||[e.yaw])e.blade(y,Math.round(a.dmg*e.power));e.sfx('al_leque');return false;};
S.papeis.onHit=(e,a)=>{e.strips(e.phase>1?5:4,Math.round(a.dmg*e.power));return false;};
S.escrita.onStart=e=>e.startScript(S.escrita);
S.escrita.onHit=e=>{e.riseScript();return false;};

const CFG={kind:'boss',rig:'shizuku',name:'Dama Shizuku',hp:5000,posture:200,postureRegen:6,radius:.62,height:2.15,speed:2.7,flinch:99,poise:2,parryStun:0,stagger:4.6,echo:110,captain:true};

export class Shizuku extends Foe{
  constructor(G,o){
    super(G,Object.assign({type:'shizuku',variant:0},o),CFG);const r=G.combat.rng;this.rnd=()=>r.next();
    this.phase=1;this.alert=true;this.foe=G.player;this.armor=.85;this.power=1.8;this.gapT=1.8;this.cds={};this.lastId='';this.maxPosture*=1;this.home={x:o.x,z:o.z};
    this.blades=[];this.tiras=[];this.copies=[];this.bands=[];this.floats=[];this.outroMs=2600;
    if(G.player)this.yaw=this.yawTo(G.player);this.cond=0;this.rig.condense(0);
    document.fonts?.load('800 62px "Shippori Mincho"').then(()=>{for(const k in texs)if(k[0]==='n')delete texs[k];}).catch(()=>{});
    this.lanternLight();this.makeScroll();this.arrive();this.sync(0);
  }
  // ---- entrada: as lanternas acendem e ela se faz visível, sem se mover ----
  arrive(){
    const G=this.G;this.rig.appear(0);this.invuln=true;this.entering=true;this.gapT=3.2;let t=0;this.sfx('al_canto',{pos:this.pos});
    this.lanterns(26,1);
    G.fx.tick(dt=>{if(this.disposed||!this.alive||!this.entering)return false;t+=dt;const k=clamp((t-.3)/2.2);this.rig.appear(k);
      if(t<3.4&&(this.splT=(this.splT||0)-dt)<=0){this.splT=.22;V.set(this.pos.x,surfaceY(G,this.pos.x,this.pos.z),this.pos.z);G.fx.splash?.(V,1.3*(1-k*.6));}
      if(t>=2.8){this.rig.appear(1);this.entering=false;this.invuln=false;return false;}return true;});
  }
  // ---- o pergaminho que flutua em volta dela: fita fina e longa que serpenteia na cintura e sobe só por trás dos ombros ----
  makeScroll(){
    const t=paper('fita',64,1024,(x,w,h)=>inkPaper(x,w,h,2));t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1.6);
    const g=new THREE.PlaneGeometry(1,1,1,110);this.scroll=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,color:0xc4ccc4,side:THREE.DoubleSide}));this.scroll.frustumCulled=false;this.G.scene.add(this.scroll);this.st=0;this.torn=0;
  }
  moveScroll(dt){
    const m=this.scroll;if(!m)return;this.st+=dt;const P=m.geometry.attributes.position,t=this.st,p=this.pos,c=this.G.camera.position;if(this.torn>0)this.torn-=dt;
    const cam=Math.atan2(c.x-p.x,c.z-p.z);
    for(let j=0;j<=110;j++){const u=j/110,a=this.yaw+PI*.7+u*PI*2.7+t*.35,gap=this.torn>0&&u>.5?this.torn*.5:0,R=.72+.42*u+.07*Math.sin(u*31-t*4)+gap;
      // lado da câmera (f>0): sempre na cintura; só o lado de trás sobe até os ombros
      const f=Math.cos(a-cam),sobe=clamp((-f-.15)/.6),y=p.y+1.02+sobe*sobe*(3-2*sobe)*.70+.085*Math.sin(u*24-t*3.2)+(u-.5)*.16-gap*.8;
      const w=.062*Math.min(1,.25+Math.min(u,1-u)*9)*(this.torn>0&&Math.abs(u-.5)<.025?0:1),gira=Math.sin(u*13-t*2.1)*.55,x=p.x+Math.sin(a)*R,z=p.z+Math.cos(a)*R,ox=Math.sin(a)*Math.sin(gira)*w,oz=Math.cos(a)*Math.sin(gira)*w,oy=Math.cos(gira)*w;
      P.setXYZ(j*2,x+ox,y+oy,z+oz);P.setXYZ(j*2+1,x-ox,y-oy,z-oz);}
    P.needsUpdate=true;
  }
  // ---- projéteis e armadilhas ----
  blade(yaw,dmg){
    const G=this.G,g=new THREE.Group(),a=new THREE.Mesh(new THREE.TorusGeometry(.55,.13,6,16,PI*.9),glow(0xbdf6f4,.92));a.rotation.set(-PI/2,0,PI*.05);g.add(a);g.rotation.y=yaw;G.scene.add(g);
    this.blades.push({g,yaw,x:this.pos.x+Math.sin(yaw),z:this.pos.z+Math.cos(yaw),dmg,life:1.25,hit:false});
  }
  tickBlades(dt){
    const G=this.G,p=G.player;
    for(let i=this.blades.length-1;i>=0;i--){const b=this.blades[i];b.life-=dt;b.x+=Math.sin(b.yaw)*13*dt;b.z+=Math.cos(b.yaw)*13*dt;b.g.position.set(b.x,G.world.heightAt(b.x,b.z)+.85,b.z);
      if((b.sp=(b.sp||0)-dt)<=0){b.sp=.08;V.copy(b.g.position);V.y-=.6;G.fx.splash?.(V,.3);}
      if(!b.hit&&p&&p.alive&&Math.hypot(p.pos.x-b.x,p.pos.z-b.z)<.75){const r=p.takeHit({dmg:b.dmg,posture:10,from:this,dir:{x:Math.sin(b.yaw),z:Math.cos(b.yaw)},kind:'arrow'});if(r!=='dodged'&&r!=='none'){b.hit=true;b.life=0;}}
      if(b.life<=0){G.scene.remove(b.g);b.g.children[0].geometry.dispose();b.g.children[0].material.dispose();this.blades.splice(i,1);}}
  }
  strips(n,dmg){
    const G=this.G,p=G.player;if(!p)return;this.sfx('al_papel',{pos:p.pos});
    const t=paper('tira',64,256,(x,w,h)=>inkPaper(x,w,h,1)),base=this.rnd()*TAU;
    for(let i=0;i<n;i++){const a=base+i/n*TAU,d=i?1.7+this.rnd()*1.4:.2,q=G.world.resolveCircle(p.pos.x+Math.sin(a)*d,p.pos.z+Math.cos(a)*d,.3);
      const m=new THREE.Mesh(new THREE.PlaneGeometry(.26,1.0),new THREE.MeshBasicMaterial({map:t,color:0xd8d8cc,side:THREE.DoubleSide}));G.scene.add(m);
      const nm=nameSprite(NOMES[(i+this.rnd()*7|0)%NOMES.length],undefined,.34);G.scene.add(nm);
      this.tiras.push({m,nm,x:q.x,z:q.z,t:0,fuse:3.1+i*.12,dmg,sx:this.pos.x,sz:this.pos.z,tele:null});}
  }
  dropStrip(i){const s=this.tiras[i],G=this.G;s.tele?.cancel?.();G.scene.remove(s.m);G.scene.remove(s.nm);s.m.geometry.dispose();s.m.material.dispose();s.nm.material.dispose();this.tiras.splice(i,1);}
  tickStrips(dt){
    const G=this.G,p=G.player;const cut=p&&p.alive&&p.state==='attack';
    for(let i=this.tiras.length-1;i>=0;i--){const s=this.tiras[i];s.t+=dt;const fly=clamp(s.t/.6),x=s.sx+(s.x-s.sx)*fly,z=s.sz+(s.z-s.sz)*fly,y=G.world.heightAt(x,z)+.62+Math.sin(fly*PI)*1.6;
      s.m.position.set(x,y,z);s.m.rotation.set(Math.sin(s.t*7)*.08,s.t*2.2,Math.sin(s.t*5)*.1);s.nm.position.set(x,y+.75,z);
      const left=s.fuse-s.t;if(!s.tele&&fly>=1)s.tele=G.fx.telegraph({shape:'circle',x:s.x,z:s.z,yaw:0,r:1.45,dur:left,color:0xff5a30});
      s.m.material.color.setHex(left<.7&&Math.sin(s.t*30)>0?0xff8a60:0xd8d8cc);
      // cortada: Ren golpeando perto, de frente para a tira
      if(cut&&fly>=1&&inArc({pos:{x:s.x,z:s.z},radius:.3},p.pos.x,p.pos.z,p.yaw,2.5,1.2)){V.set(x,y,z);G.fx.burst(V,0xf0ecd8,16);this.sfx('al_papel',{pos:V});this.dropStrip(i);continue;}
      if(left<=0){V.set(s.x,y,s.z);G.fx.burst(V,0x9fe8ff,18);G.fx.splash?.(V,1);this.sfx('al_tinta',{pos:V,vol:.6});
        if(p&&p.alive&&Math.hypot(p.pos.x-s.x,p.pos.z-s.z)<1.45){const d=Math.hypot(p.pos.x-s.x,p.pos.z-s.z)||1;p.takeHit({dmg:s.dmg,posture:12,from:this,dir:{x:(p.pos.x-s.x)/d,z:(p.pos.z-s.z)/d},kind:'heavy',unblockable:true});}
        this.dropStrip(i);}}
  }
  // ---- fase 2: reflexos ----
  split(){
    const G=this.G,p=G.player;if(!p)return;this.merge();this.sfx('al_agua');this.sfx('al_nome');
    const c=this.home,base=this.rnd()*TAU,real=this.rnd()*4|0;
    for(let i=0;i<4;i++){const a=base+i/4*TAU,q=G.world.resolveCircle(p.pos.x+Math.sin(a)*5.2,p.pos.z+Math.cos(a)*5.2,.6);V.set(q.x,surfaceY(G,q.x,q.z),q.z);G.fx.splash?.(V,1.6);
      if(i===real){this.pos.set(q.x,G.world.heightAt(q.x,q.z),q.z);this.yaw=this.yawTo(p);continue;}
      const rig=createCharacter(G,'shizuku',{variant:0});G.scene.add(rig.root);rig.root.position.set(q.x,G.world.heightAt(q.x,q.z),q.z);rig.condense?.(0);this.copies.push({rig,x:q.x,z:q.z,t:this.rnd()*2,life:14});}
    this.mirror(true);this.splitT=15;
  }
  // só a verdadeira tem reflexo: a mesma malha, de cabeça para baixo, sob os pés
  mirror(on){
    if(on&&!this.refl){const src=this.rig.mesh;const m=new THREE.SkinnedMesh(src.geometry,new THREE.MeshBasicMaterial({color:0x2f8f9c,transparent:true,opacity:.20,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false}));
      m.bindMode='detached';m.bind(src.skeleton,ID);m.frustumCulled=false;const S0=this.rig.scale;m.scale.set(S0,-S0*.7,S0);m.renderOrder=1;this.rig.root.add(m);this.refl=m;
      this.pool=new THREE.Mesh(new THREE.CircleGeometry(1.25,32),glow(0x4fb8c4,.26));this.pool.material.depthTest=false;this.pool.rotation.x=-PI/2;this.pool.position.y=.05;this.rig.root.add(this.pool);}
    if(this.refl){this.refl.visible=on;this.pool.visible=on;}
  }
  merge(){const G=this.G;for(const c of this.copies){V.set(c.x,G.world.heightAt(c.x,c.z)+1,c.z);G.fx.burst(V,0x5ad0d8,14);G.scene.remove(c.rig.root);c.rig.dispose();}this.copies.length=0;this.mirror(false);}
  popCopy(i,punish){
    const G=this.G,c=this.copies[i],p=G.player;V.set(c.x,G.world.heightAt(c.x,c.z)+1.1,c.z);G.fx.burst(V,0x5ad0d8,30);G.fx.splash?.(V,2);this.sfx('al_tinta',{pos:V});
    G.scene.remove(c.rig.root);c.rig.dispose();this.copies.splice(i,1);
    // errar o reflexo tem resposta: a água estoura sob os pés de Ren
    if(punish&&p)this.burstAt(p.pos.x,p.pos.z,Math.round(12*this.power),.9);
    if(!this.copies.length){this.mirror(false);this.splitT=10;}
  }
  burstAt(x,z,dmg,delay){this.bursts=this.bursts||[];this.bursts.push({x,z,dmg,t:delay,tele:this.G.fx.telegraph({shape:'circle',x,z,yaw:0,r:1.6,dur:delay,color:0x35c8e0})});}
  tickCopies(dt){
    const G=this.G,p=G.player;
    for(let i=this.bursts?.length-1;i>=0;i--){const b=this.bursts[i];if((b.t-=dt)>0)continue;this.bursts.splice(i,1);V.set(b.x,surfaceY(G,b.x,b.z),b.z);G.fx.splash?.(V,2);this.sfx('al_agua',{pos:V});
      if(p&&p.alive&&Math.hypot(p.pos.x-b.x,p.pos.z-b.z)<1.6)p.takeHit({dmg:b.dmg,posture:10,from:this,dir:{x:0,z:0},kind:'heavy',unblockable:true,small:true});}
    for(let i=this.copies.length-1;i>=0;i--){const c=this.copies[i];c.t+=dt;c.life-=dt;const y=p?Math.atan2(p.pos.x-c.x,p.pos.z-c.z):0;c.rig.root.rotation.y=y;c.rig.locomotion(0,0);c.rig.update(dt);
      if(p&&p.alive&&p.state==='attack'&&p.t>=(p.hitT||.3)&&inArc({pos:{x:c.x,z:c.z},radius:.6},p.pos.x,p.pos.z,p.yaw,2.7,1.0)){this.popCopy(i,true);continue;}
      if(c.life<=0)this.popCopy(i,false);}
    if(this.copies.length&&(this.callT=(this.callT||1.5)-dt)<=0&&p&&this.alive){this.callT=3.4;const n=NOMES[this.calls=((this.calls||0)+1)%NOMES.length];this.say(n,this.pos,2.7);this.sfx('al_nome');
      for(const c of this.copies)c.rig.play('parry',{dur:.6,hit:.3});this.burstAt(p.pos.x,p.pos.z,Math.round(11*this.power),1.1);}
  }
  // nome que aparece e sobe
  say(txt,at,h=2.5,life=2.2,color){const s=nameSprite(txt,color);s.position.set(at.x,(at.y??this.G.world.heightAt(at.x,at.z))+h,at.z);this.G.scene.add(s);this.floats.push({s,t:0,life});}
  tickFloats(dt){for(let i=this.floats.length-1;i>=0;i--){const f=this.floats[i];f.t+=dt;f.s.position.y+=dt*.35;f.s.material.opacity=clamp(f.t*3)*clamp((f.life-f.t)*2);if(f.t>=f.life){this.G.scene.remove(f.s);f.s.material.dispose();this.floats.splice(i,1);}}}
  // os nomes nunca se cobrem nem saem da tela: tamanho mínimo legível no celular e empilhamento na tela
  layoutNames(){
    const c=this.G.camera,L=[...this.floats.map(f=>f.s),...this.tiras.map(s=>s.nm)];if(!L.length)return;c.updateMatrixWorld();const th=Math.tan(c.fov*PI/360),R=[];
    for(const s of L){V.copy(s.position).applyMatrix4(c.matrixWorldInverse);const d=-V.z;if(d<.3)continue;const u=s.userData,alt=Math.max(u.alt,(u.alt>.4?.15:.12)*d*th);s.scale.set(alt*u.a,alt,1);
      V.copy(s.position).project(c);const hh=alt/(2*d*th)*2*.74,hw=alt*u.a/(2*d*th*c.aspect)*2*.5;R.push({s,x:V.x,y:V.y,hw,hh:hh*.5,full:alt/(d*th),fw:alt*u.a/(d*th*c.aspect)});}
    R.sort((a,b)=>a.y-b.y);const P=[];
    for(const r of R){let x=clamp(r.x,-.97+r.hw,.97-r.hw),y=r.y;const bate=()=>P.find(q=>Math.abs(q.x-x)<q.hw+r.hw&&Math.abs(q.y-y)<q.hh+r.hh);let q,n=0;
      while((q=bate())&&n++<14)y=q.y+q.hh+r.hh+.004;
      if(y>.70){y=r.y;n=0;while((q=bate())&&n++<14)y=q.y-q.hh-r.hh-.004;}
      P.push({x,y,hw:r.hw,hh:r.hh});r.s.center.set(.5-(x-r.x)/r.fw,.5-(y-r.y)/r.full);}
  }
  // ---- fase 3: a escrita prende o chão ----
  startScript(a){
    const G=this.G,p=G.player;if(!p)return;const dur=a.dur/this.haste*a.hit,yaw=this.yawTo(p)+PI/2,s=Math.sin(yaw),c=Math.cos(yaw),n={x:c,z:-s};
    this.say('Ren',this.pos,2.9,dur+.6,'#ffd8c8');this.sfx('al_nome');this.sfx('al_tinta');
    this.bands=[-2,-1,0,1,2].map(i=>{const x=p.pos.x+n.x*i*3.1,z=p.pos.z+n.z*i*3.1;return{x:x-s*9,z:z-c*9,yaw,tele:G.fx.telegraph({shape:'line',x:x-s*9,z:z-c*9,yaw,r:18,width:1.5,dur,color:0xff3a30}),mesh:null};});
    // anel que se fecha em Ren: quando encosta nele, é a hora de aparar
    const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),glow(0xfff0c0,.95));ring.rotation.x=-PI/2;ring.material.depthTest=false;G.scene.add(ring);this.cue={ring,t:0,dur};
  }
  riseScript(){
    const G=this.G,p=G.player;this.dropCue();this.sfx('al_tinta');G.cam.shake(.5);
    const t=paper('faixa',64,512,(x,w,h)=>inkPaper(x,w,h,2));
    let inside=false;
    for(const b of this.bands){const s=Math.sin(b.yaw),c=Math.cos(b.yaw),g=new THREE.PlaneGeometry(18,1.5,1,1),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x08161c,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));
      m.position.set(b.x+s*9,G.world.heightAt(b.x+s*9,b.z+c*9)+.5,b.z+c*9);m.rotation.y=b.yaw+PI/2;G.scene.add(m);b.mesh=m;b.t=.55;
      for(let i=1;i<6;i++){V.set(b.x+s*i*3,0,b.z+c*i*3);V.y=surfaceY(G,V.x,V.z);G.fx.burst(V,0x1a4450,5);}
      if(p){const dx=p.pos.x-b.x,dz=p.pos.z-b.z,f=dx*s+dz*c,l=dx*c-dz*s;if(f>0&&f<18&&Math.abs(l)<.75+p.radius*.5)inside=true;}}
    if(inside&&p.alive){const dx=p.pos.x-this.pos.x,dz=p.pos.z-this.pos.z,l=Math.hypot(dx,dz)||1;
      const r=p.takeHit({dmg:Math.round(S.escrita.dmg*this.power),posture:14,from:this,dir:{x:dx/l,z:dz/l},kind:'heavy',attack:S.escrita});
      if(r==='parried')this.tear();}
  }
  dropCue(){const q=this.cue;if(!q)return;this.cue=null;this.G.scene.remove(q.ring);q.ring.geometry.dispose();q.ring.material.dispose();}
  tickScript(dt){
    const G=this.G,p=G.player,q=this.cue;
    if(q&&p){q.t+=dt;const k=clamp(q.t/q.dur);q.ring.position.set(p.pos.x,p.pos.y+.12,p.pos.z);q.ring.scale.setScalar(.6+(1-k)*3.2);q.ring.material.color.setHex(q.dur-q.t<.3?0xffffff:0xffc060);
      if(!q.ding&&q.dur-q.t<.32){q.ding=true;this.sfx('telegraph',{pos:p.pos,pitch:1.5});}}
    for(let i=this.bands.length-1;i>=0;i--){const b=this.bands[i];if(!b.mesh)continue;b.t-=dt;b.mesh.scale.y=clamp((.55-b.t)*8)*1.1;b.mesh.material.opacity=clamp(b.t*3)*.9;
      if(b.t<=0){G.scene.remove(b.mesh);b.mesh.geometry.dispose();b.mesh.material.dispose();this.bands.splice(i,1);}}
  }
  clearScript(){this.dropCue();for(const b of this.bands){b.tele?.cancel?.();if(b.mesh){this.G.scene.remove(b.mesh);b.mesh.geometry.dispose();b.mesh.material.dispose();}}this.bands.length=0;}
  tear(){
    const G=this.G;this.torn=2.2;chest(this,V);G.fx.burst(V,0xf0ecd8,36);this.sfx('al_papel');this.sfx('yk_crack',{pos:this.pos,vol:.6});G.slowmo(.35,.5);
    this.addPosture(this.maxPosture*.5);if(!this.alive)return;const d=Math.round(this.maxHp*.045);this.hp=Math.max(1,this.hp-d);G.ui.dmg(V,d,'crit');
  }
  // ---- luta ----
  onHurt(){const c=[.66,.33][this.phase-1];if(c&&this.hp<=this.maxHp*c&&this.alive)this.wantPhase=true;}
  breakPosture(){this.clearScript();super.breakPosture();}
  onRise(){this.gapT=.9;this.maxPosture=Math.min(520,this.maxPosture*1.2);}
  nextPhase(){
    const G=this.G;this.wantPhase=false;this.cancelAttack();this.clearScript();this.broken=false;this.posture=0;this.phase++;this.invuln=true;this.set('roar');this.play('roar',{dur:2.6});
    this.baseHaste=this.phase===3?1.16:1.08;this.sfx('al_canto',{pos:this.pos});this.sfx('al_agua');V.set(this.pos.x,surfaceY(G,this.pos.x,this.pos.z),this.pos.z);G.fx.splash?.(V,3);
    G.projectiles.wave({x:this.pos.x,z:this.pos.z,r0:2,max:9,speed:8,dmg:5,from:this});G.cam.shake(.7);G.audio.music('boss2');G.bus.emit('boss:phase',{boss:this,phase:this.phase});
    G.ui.toast(this.phase===2?SHIZUKU.fase2[1].text:SHIZUKU.fase3[2].text);
    this.say(this.phase===2?'Quem responde?':'Falta um',this.pos,2.9);if(this.phase===3)this.merge();
  }
  choose(d){
    const L=this.phase===1?[S.leque1,S.giro,S.laminas,S.papeis]:this.phase===2?[S.leque1,S.giro,S.laminas,S.papeis]:[S.leque1,S.giro,S.laminas,S.papeis,S.escrita];
    const t=this.G.time,w=a=>d<a.min||d>a.max||this.cds[a.id]>t||a===S.papeis&&this.tiras.length?0:a.w*(a.id===this.lastId?.25:1);
    let sum=0;for(const a of L)sum+=w(a);if(!sum)return null;let r=this.rnd()*sum;for(const a of L)if((r-=w(a))<=0)return a;return null;
  }
  think(dt){
    const f=this.foe;if(!f){this.move(dt,0,0);return;}
    const d=this.distTo(f)-this.radius-.4;this.gapT-=dt;this.face(f,4.5,dt);
    if(this.gapT<=0){
      if(!this.pick)this.pick=this.first||this.choose(d);this.first=null;const a=this.pick;
      if(a){const ranged=a===S.laminas||a===S.papeis||a===S.escrita,reach=ranged?99:a.range*.7+(a.lunge||0);
        if(Math.abs(angleDelta(this.yaw,this.yawTo(f)))<.5&&d<=reach){this.pick=null;this.lastId=a.id;if(a.cd)this.cds[a.id]=this.G.time+a.cd;this.startAttack(a);return;}
        if((this.chaseT=(this.chaseT||0)+dt)>2){this.chaseT=0;this.pick=null;}}
      this.go(dt,f.pos.x,f.pos.z,this.cfg.speed*(d>7?1.35:1));return;}
    const my=Math.atan2(this.pos.x-f.pos.x,this.pos.z-f.pos.z);this.move(dt,Math.cos(my)*.8,-Math.sin(my)*.8);
  }
  update(dt){
    if(this.gone)return;const G=this.G,p=G.player;
    this.moveScroll(dt);this.tickBlades(dt);this.tickStrips(dt);this.tickCopies(dt);this.tickScript(dt);this.tickFloats(dt);this.layoutNames();
    if(!this.alive){this.tickDead(dt);return;}
    this.foe=p&&p.alive?p:null;dt=this.status(dt);if(!this.alive)return;this.haste=this.baseHaste||1;this.t+=dt;
    if(this.entering){this.move(dt,0,0);this.sync(dt);return;}
    if(this.wantPhase&&!['finished','roar'].includes(this.state))this.nextPhase();
    if(this.phase===2&&!['roar','finished','stagger'].includes(this.state)&&!this.copies.length&&(this.splitT=(this.splitT??0)-dt)<=0&&this.state!=='attack')this.split();
    switch(this.state){
      case'attack':this.tickAttack(dt);break;
      case'recover':this.move(dt,0,0);if(this.t>=this.recT){this.set('idle');this.gapT=(this.phase>=3?.5:.8)+this.rnd()*.7;}break;
      case'stagger':this.move(dt,0,0);if(this.t>=this.stagT)this.endStagger();break;
      case'finished':this.move(dt,0,0);if(this.t>1.8)this.endStagger();break;
      case'roar':this.move(dt,0,0);if(this.foe)this.face(this.foe,3,dt);if(this.t>=2.6){this.invuln=false;this.set('idle');this.gapT=.4;this.cds={};this.first=this.phase===3?S.escrita:S.papeis;this.splitT=1.2;}break;
      default:this.think(dt);
    }
    if(this.alive)this.sync(dt);
  }
  // ---- lanternas de papel: aro, brilho por dentro, balanço e reflexo; sobem como estrelas ----
  lanterns(n,kind){
    const G=this.G,c=this.home;
    const tp=paper('lanterna',128,128,(x,w,h)=>{const g=x.createLinearGradient(0,h*.8,0,h*.2);g.addColorStop(0,'#ffb04a');g.addColorStop(.28,'#fff3c4');g.addColorStop(.62,'#ffb656');g.addColorStop(1,'#c9502a');x.fillStyle=g;x.fillRect(0,0,w,h);
      x.fillStyle='rgba(120,48,20,.38)';for(let y=h*.27;y<h*.75;y+=h*.095)x.fillRect(0,y,w,2);for(let i=0;i<w;i+=16)x.fillRect(i,h*.2,1,h*.6);
      x.fillStyle='#2a140c';x.fillRect(0,0,w,h*.2);x.fillRect(0,h*.8,w,h*.2);x.fillStyle='#8a5a2a';x.fillRect(0,h*.17,w,3);x.fillRect(0,h*.805,w,3);});
    const tg=paper('brilho',64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(255,214,140,1)');g.addColorStop(.35,'rgba(255,160,70,.45)');g.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
    const perfil=[[0,-.19],[.068,-.19],[.072,-.155],[.112,-.125],[.140,-.065],[.150,0],[.140,.065],[.112,.125],[.072,.155],[.068,.19],[0,.19]].map(q=>new THREE.Vector2(q[0],q[1]));
    const mk=(g,o)=>{const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial(Object.assign({transparent:true,fog:false},o)),n);m.frustumCulled=false;G.scene.add(m);return m;};
    const m=mk(new THREE.LatheGeometry(perfil,12),{map:tp}),
      halo=mk(new THREE.PlaneGeometry(1,1),{map:tg,blending:THREE.AdditiveBlending,depthWrite:false}),
      refl=mk(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),{map:tg,blending:THREE.AdditiveBlending,depthWrite:false});
    const L=[];for(let i=0;i<n;i++){const a=this.rnd()*TAU,d=3+this.rnd()*13;const x=c.x+Math.sin(a)*d,z=c.z+Math.cos(a)*d;L.push({x,z,y:surfaceY(G,x,z)+.2,delay:this.rnd()*(kind?.8:2.6),v:.9+this.rnd()*1.3,ph:this.rnd()*9});}
    const M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),pos=new THREE.Vector3(),um=new THREE.Quaternion();let t=0;
    const dur=kind?5:9,all=[m,halo,refl],end=()=>{for(const o of all){G.scene.remove(o);o.geometry.dispose();o.material.dispose();o.dispose();}return false;};
    G.fx.tick(dt=>{if(this.disposed||G.state==='title')return end();t+=dt;const cam=G.camera,yc=Math.atan2(cam.matrixWorld.elements[8],cam.matrixWorld.elements[10]);
      for(let i=0;i<n;i++){const l=L[i],u=Math.max(0,t-l.delay),rise=kind?Math.min(.25,u*.12):u*u*.22+u*l.v*.4;
        const x=l.x+Math.sin(u*.8+l.ph)*.25,z=l.z+Math.cos(u*.6+l.ph)*.25,y=l.y+rise+Math.sin(t*2+l.ph)*.03,k=(t<l.delay?.001:clamp(u*2))*(kind?1:clamp(1.2-rise/26,.25,1));
        e.set(Math.sin(t*1.3+l.ph*2)*.09,l.ph,Math.sin(t*1.9+l.ph)*.17);q.setFromEuler(e);pos.set(x,y,z);s.setScalar(k);M.compose(pos,q,s);m.setMatrixAt(i,M);
        s.setScalar(k*.95*(1+.07*Math.sin(t*9+l.ph*5)));M.compose(pos,cam.quaternion,s);halo.setMatrixAt(i,M);
        e.set(0,yc,0);um.setFromEuler(e);const perto=clamp(1-rise/3);pos.set(x,l.y-.17,z);s.set(k*.55*perto+.001,1,k*(1.25+.15*Math.sin(t*3+l.ph))*perto+.001);M.compose(pos,um,s);refl.setMatrixAt(i,M);}
      const f=clamp((dur-t)/1.2);for(const o of all)o.instanceMatrix.needsUpdate=true;m.material.opacity=.97*f;halo.material.opacity=.55*f;refl.material.opacity=.42*f;return t>=dur?end():true;});
  }
  // luz quente das lanternas sobre ela (só no material dela: não cria luz na cena, não recompila o resto)
  lanternLight(){
    const m=this.rig.mesh.material,u=this.uLant={value:0},antes=m.onBeforeCompile,chave=m.customProgramCacheKey;if(!antes)return;
    m.onBeforeCompile=(s,r)=>{antes.call(m,s,r);s.uniforms.uLant=u;s.fragmentShader='uniform float uLant;\n'+s.fragmentShader.replace('outgoingLight=col+',
      'if(uLant>0.&&!(hd&&kK==2.)){float face=smoothstep(1.42,1.52,vR.y)*step(0.,vR.z);vec3 quente=alb*vec3(1.30,.98,.68)+vec3(.050,.022,.004);col=mix(col,max(col,quente),uLant*(.45+.55*face));col+=vec3(.55,.26,.07)*uLant*.22*smoothstep(.55,.95,1.-saturate(dot(N,V)));}outgoingLight=col+');};
    m.customProgramCacheKey=()=>chave.call(m)+'lant';
  }
  // ---- libertação: a máscara racha e cai, ela volta a si, lê os nomes, solta as lanternas e sobe ----
  freeing(){
    const G=this.G;this.cena=true;this.dissolveAt=15.6;let t=0,pieces=null,shot=null,n=0,lit=false,gone=false,bowed=false;
    const from=new THREE.Vector3(),H=new THREE.Vector3(),F=new THREE.Vector3();let wide=null,perto=false,ren=null;
    const end=()=>{if(!this.cena)return false;this.cena=false;if(ren){ren.visible=true;ren=null;}if(G.cam.shot===shot)G.cam.shot=null;for(const q of pieces||[]){G.scene.remove(q);q.geometry.dispose();q.material.dispose();}pieces=[];return false;};
    this.endScene=end;
    G.fx.tick(dt=>{
      if(!this.cena||this.disposed||G.state==='victory'||G.state==='title')return end();
      t+=dt;const p=G.player,gy=G.world.heightAt(this.pos.x,this.pos.z);
      if(!shot){const a=p?this.yawTo(p):this.yaw;from.set(Math.sin(a),0,Math.cos(a));const c=a+.5,d=4.6;wide={x:this.pos.x+Math.sin(c)*d,y:gy+2.3,z:this.pos.z+Math.cos(c)*d,lx:this.pos.x,ly:gy+1.45,lz:this.pos.z};shot=Object.assign({w:1},wide);}
      // plano do rosto: a câmera chega perto para ver os olhos dela, e depois volta a abrir
      {const rosto=t>2.9&&t<5.3;let alvo=wide;
        if(rosto){const bone=this.rig.mesh.skeleton.bones[4];this.rig.bonePos('head',H);F.setFromMatrixColumn(bone.matrixWorld,2).transformDirection(this.rig.mesh.matrixWorld);const fy=clamp(F.y,-.40,.12)-.07;F.y=0;F.normalize();
          const c=Math.cos(.20),sn=Math.sin(.20),fx=F.x*c+F.z*sn,fz=F.z*c-F.x*sn,sc=this.rig.scale||1,d=.52*sc-(t-2.9)*.02,ey=H.y+.065*sc;
          alvo={x:H.x+fx*d,y:ey+fy*d*.8,z:H.z+fz*d,lx:H.x,ly:ey-.005,lz:H.z};}
        if(rosto!==perto){perto=rosto;if(rosto&&p){ren=p.rig.root;ren.visible=false;}else if(ren){ren.visible=true;ren=null;}}
        const k=1-Math.exp(-dt*5);for(const key in alvo)shot[key]+=(alvo[key]-shot[key])*k;}
      // as rachaduras acesas do material valem só para a máscara: depois que ela cai, o rosto e a coroa ficam limpos
      if(pieces){const u=this.rig.mesh.material.userData.U?.uDis;if(u&&u.value<.0015)u.value=.0015;}
      // as lanternas acendem o rosto dela quando a máscara cai
      if(this.uLant){const k=clamp((t-2.3)/.8),fora=clamp((t-5.3)/1.2);this.uLant.value=k*(1-.4*fora)*(.96+.04*Math.sin(t*9));}
      // rosto vivo depois que a máscara cai: olhos abertos, triste e aliviada (sobrepõe os olhos fechados de quem caiu)
      if(t>2.2){const uM=this.rig.mesh.material.userData.U?.uM.value;if(uM){const k=clamp((t-2.2)*1.6),alivio=clamp((t-4)*1.2),pisca=(t>4.3&&t<4.44)?1:0;uM[0]=Math.max(pisca,(1-k)*uM[0]);uM[1]=0;uM[2]=.85*k*(1-.35*alivio);uM[3]=0;uM[4]=.30*alivio;uM[5]=0;uM[6]=0;}}
      if(t>.3)G.cam.shot=shot;
      if(t<1.3&&!pieces)this.rig.crack(Math.max(0,(t-.4)/.8));
      if(t>.4&&!this.cracked){this.cracked=true;this.sfx('yk_crack');}
      if(t>1.3&&!pieces){this.rig.bonePos('head',H);pieces=this.rig.maskPieces();this.rig.crack(2);
        pieces.forEach((q,i)=>{const s=i?1:-1;q.material.color.setHex(0xe9ecea);q.userData={s,v:new THREE.Vector3(from.x*1.0-from.z*s,1.7,from.z*1.0+from.x*s)};G.scene.add(q);});
        G.fx.burst(H,0xffffff,24);G.fx.soul(H,this.rig.flame,1.2);}
      for(const q of pieces||[]){const u=q.userData;if(u.rest)continue;const floor=G.world.heightAt(q.position.x,q.position.z)+.07;u.v.y-=9*dt;q.position.addScaledVector(u.v,dt);q.rotation.x+=dt*3;q.rotation.z+=dt*2*u.s;if(q.position.y<floor&&u.v.y<0){u.rest=true;q.position.y=floor;q.rotation.set(-1.45,0,u.s*.5);this.sfx('arrow_hit',{pos:q.position,vol:.4});}}
      // volta a si: a chama fria vira luz de lanterna, ela se levanta e lê
      if(t>2.6&&!lit){lit=true;this.rig.stop();this.sfx('al_canto',{pos:this.pos});}
      if(t>5.3&&!this.lendo){this.lendo=true;this.rig.gesto?.('maos',4.4);}
      if(lit)this.rig.flame.lerp(this.gold||(this.gold=new THREE.Color(1,.72,.30)),Math.min(1,dt*1.5));
      if(t>5.3&&n<NOMES.length&&t>5.3+n*.48){this.say(NOMES[n],{x:this.pos.x+from.z*(n%2?.9:-.9),y:gy,z:this.pos.z-from.x*(n%2?.9:-.9)},1.5+(n%4)*.34,2.4,'#ffe6b8');this.sfx('al_nome');n++;}
      if(t>9&&!this.lit2){this.lit2=true;this.lanterns(G.quality==='baixa'?40:80,0);this.sfx('yk_free',{pos:this.pos});wide.ly=gy+2.4;wide.y=gy+1.9;}
      if(t>9.8&&!bowed){bowed=true;this.rig.play('bow_greet',{dur:2.2});}
      if(t>12.2){if(!gone){gone=true;chest(this,H,1);G.fx.soul(H,this.rig.flame,2);this.sfx('yk_free',{pos:this.pos});}this.rig.release((t-12.2)/1.8);
        if((this.haloT=(this.haloT||0)-dt)<=0){this.haloT=.14;chest(this,H,.8);G.fx.halo?.(H,this.rig.flame,1.1);}}
      return t>14.4?end():true;
    });
  }
  die(h){this.merge();this.clearScript();this.entering=false;this.rig.appear(1);for(let i=this.tiras.length-1;i>=0;i--)this.dropStrip(i);if(this.scroll){this.scroll.visible=false;}super.die(h);}
  tickDead(dt){super.tickDead(dt);if(this.cena&&this.deadT>19.5)this.endScene();}
  onDie(){const G=this.G;this.freeing();G.projectiles.clear();G.slowmo(.22,1.4);G.cam.shake(.8);chest(this,V);G.fx.burst(V,0x8fe8e0,36);G.bus.emit('boss:death',{boss:this});}
  dispose(){
    if(this.disposed)return;this.endScene?.();this.merge();this.clearScript();for(let i=this.tiras.length-1;i>=0;i--)this.dropStrip(i);this.blades.forEach(b=>b.life=0);this.tickBlades(0);this.tickFloats(99);
    this.G.scene.remove(this.scroll);this.scroll.geometry.dispose();this.scroll.material.dispose();if(this.refl){this.refl.material.dispose();this.pool.geometry.dispose();this.pool.material.dispose();}
    super.dispose();
  }
}
