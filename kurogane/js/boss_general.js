// General Sem Rosto: a névoa vestindo a armadura do primeiro guardião. Fase 1, os golpes de Ren e as vozes dos
// companheiros. Fase 2, o portão daquela noite desenhado na névoa. Revelação (luta parada, pulável). Fase 3, o estilo
// do próprio Ren nesta luta: repetir golpe bate na guarda, variar abre, e o golpe do sino aparado derruba.
// Queda: a armadura desmonta peça a peça, vazia.
import * as THREE from 'three';
import {Foe} from './combat_foe.js';
import {chest,combatState} from './combat.js';
import {angleDelta,clamp,damp} from './util.js';
import {GENERAL,REVELACAO} from './story_castelo.js';
import {RIG,armaGeneral,vazioGeneral,segueVazio} from './char_castelo.js';
import {puffs,categoria,DEVOLVE} from './enemies_castelo.js';
const V=new THREE.Vector3(),W=new THREE.Vector3(),H=new THREE.Vector3(),PI=Math.PI,TAU=PI*2,M=new THREE.Matrix4();
const CORTE=[.66,.34];

// ---------- golpes: as animações de Ren, na mesma ordem; o que muda é o tempo de armar, para dar para ler ----------
const G_={half:1.1,rec:.9,posture:14,lock:.68};
const mk=o=>({...G_,id:o.anim,min:0,max:6,w:1,...o});
const lamina={
  l1:mk({anim:'light1',dur:1.15,hit:.58,range:3.3,dmg:15,lunge:2.2,tilt:.45,link:.74,rec:.6,w:3}),
  l2:mk({anim:'light2',dur:.72,hit:.46,range:3.2,dmg:15,lunge:1.4,tilt:-.45,link:.74,rec:.7}),
  l3:mk({anim:'light3',dur:.88,hit:.52,range:3.4,dmg:19,posture:18,lunge:1.6,tilt:1.25,heavy:true,rec:1.35}),
  pesado:mk({anim:'heavy',dur:1.6,hit:.62,range:3.9,half:.95,dmg:28,posture:28,lunge:2,heavy:true,tele:true,tilt:1.5,rec:1.4,w:2.4}),
  rasteira:mk({anim:'k_trip',dur:1.45,hit:.58,range:3.6,half:1.35,dmg:20,posture:20,lunge:1.4,heavy:true,tele:true,tilt:-.1,rec:1.2,w:1.6,cd:6}),
  erguer:mk({anim:'k_launch',dur:1.45,hit:.6,range:3.4,half:.95,dmg:23,posture:24,lunge:1.4,heavy:true,tele:true,tilt:1.9,rec:1.2,w:1.4,cd:7}),
  giro:mk({anim:'k_spin',dur:1.8,hit:.48,shape:'circle',range:3.8,dmg:22,posture:20,heavy:true,unblock:true,knock:true,tele:true,lock:.45,rec:1.5,max:3.6,w:1.8,cd:9}),
  atravessa:mk({anim:'k_cross',dur:1.6,hit:.62,shape:'line',width:1.6,range:2.8,lunge:5.2,dmg:24,posture:22,heavy:true,unblock:true,knock:true,tele:true,lock:.6,rec:1.4,min:2.8,max:9,w:2,cd:8})
};
lamina.l1.next=()=>lamina.l2;lamina.l2.next=()=>lamina.l3;
const lanca={
  l1:mk({anim:'sp1',dur:1.1,hit:.58,shape:'line',width:1.0,range:4.3,dmg:15,lunge:2,link:.74,rec:.6,w:3}),
  l2:mk({anim:'sp2',dur:.72,hit:.46,shape:'line',width:1.0,range:4.3,dmg:15,lunge:1.2,link:.74,rec:.7}),
  l3:mk({anim:'sp3',dur:1.05,hit:.52,range:4.0,half:1.8,dmg:21,posture:20,lunge:1,heavy:true,tele:true,rec:1.35}),
  pesado:mk({anim:'spH',dur:1.65,hit:.64,range:3.6,half:.9,dmg:28,posture:28,lunge:4,heavy:true,tele:true,rec:1.4,w:2.4}),
  rasteira:mk({anim:'y_trip',dur:1.45,hit:.58,shape:'line',width:1.5,range:3.9,dmg:19,posture:20,heavy:true,tele:true,rec:1.2,w:1.6,cd:6}),
  salto:mk({anim:'y_vault',dur:1.7,hit:.62,shape:'circle',off:1.8,range:2.4,lunge:3,dmg:28,posture:26,heavy:true,unblock:true,knock:true,tele:true,rec:1.5,max:8,w:1.6,cd:8}),
  giro:mk({anim:'y_spin',dur:1.85,hit:.48,shape:'circle',range:3.7,dmg:21,posture:20,heavy:true,unblock:true,knock:true,tele:true,lock:.45,rec:1.5,max:3.6,w:1.6,cd:9})
};
lanca.l1.next=()=>lanca.l2;lanca.l2.next=()=>lanca.l3;
// fase 2: golpes maiores; o pesado e o salto levantam uma onda de cinza
const onda=(e,a,x,z)=>{V.set(x,e.G.world.heightAt(x,z)+.08,z);e.G.fx.dust(V,20);e.G.fx.ring(V,{r:3.2,color:0xbccbe0});e.sfx('slam');e.G.cam.shake(.4);e.G.projectiles.wave({x,z,r0:1.6,delay:.3,max:10,speed:7.5,dmg:Math.round(13*e.power),from:e});};
const grande=a=>({...a,range:a.range*1.25,dmg:Math.round(a.dmg*1.08),width:a.width?a.width*1.25:a.width,off:a.off});
const P2={};for(const k in lamina)P2[k]=grande(lamina[k]);P2.l1.next=()=>P2.l2;P2.l2.next=()=>P2.l3;
P2.pesado.onHit=(e,a)=>onda(e,a,e.pos.x+Math.sin(e.yaw)*3.2,e.pos.z+Math.cos(e.yaw)*3.2);
P2.salto={...mk({anim:'jumpslam',dur:2.0,hit:.64,shape:'circle',off:2.6,range:3.2,lunge:4,dmg:30,posture:30,heavy:true,unblock:true,knock:true,tele:true,lock:.5,rec:1.6,min:2.5,max:10,w:2,cd:9})};P2.salto.onHit=(e,a,x,z)=>onda(e,a,x,z);
const SINO={...mk({anim:'heavy',dur:2.5,hit:.70,range:4.4,half:1.15,dmg:32,posture:30,lunge:2.6,heavy:true,tilt:1.5,rec:1.7,lock:.74,max:8}),id:'sino'};
SINO.onStart=e=>{e.sfx('bell',{pos:e.pos,vol:1});e.brilho(1);V.set(e.pos.x,e.pos.y+.1,e.pos.z);e.G.fx.ring(V,{r:3,color:0xffd25a});e.toll=false;e.tag('O sino marca a hora. Apare no toque.',2.4);};
SINO.drive=(e,a,dt,T,Hh)=>{if(!e.toll&&e.t>=Hh-.55){e.toll=true;e.sfx('bell',{pos:e.pos,vol:1,pitch:1.25});V.set(e.pos.x,e.pos.y+.1,e.pos.z);e.G.fx.ring(V,{r:4.4,color:0xffe9a0});chest(e,V,1);e.G.fx.sparks(V,14);
    e.tele=e.G.fx.telegraph({shape:'cone',x:e.pos.x,z:e.pos.z,yaw:e.yaw,r:a.range+1.2,angle:a.half*2,dur:.55,color:0xffd25a});}
  const v=e.locked&&!e.hitDone?e.lungeV:0;e.move(dt,Math.sin(e.yaw)*v,Math.cos(e.yaw)*v);};
SINO.after=e=>e.brilho(0);

const CFG={kind:'boss',rig:RIG.general,name:'General Sem Rosto',hp:8900,posture:300,postureRegen:6,radius:.78,height:2.70,speed:3.0,flinch:99,poise:2,parryStun:.45,stagger:4,echo:120,captain:true};

// ---------- tela: vozes e o aviso da guarda ----------
const CSS=`.gn{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:'Shippori Mincho','Noto Serif CJK JP',serif;color:#fff6e6;text-shadow:0 1px 3px #000d}
#ui:has(.gn.cena) .hud,#ui:has(.gn.cena) .touch,#ui:has(.gn.cena) .toasts{opacity:0;visibility:hidden}
.gn-sub{position:absolute;left:50%;top:calc(66px + var(--st,0px));transform:translateX(-50%);width:min(520px,calc(100% - 340px));display:grid;gap:4px}
.gn-sub p{margin:0;padding:6px 16px 7px;background:#10131aee;border-left:5px solid var(--c);font-size:18px;line-height:1.3;text-wrap:pretty}
.gn-sub p b{color:var(--c);margin-right:8px;font-size:15px}
.gn-tag{padding:3px 12px 5px;justify-self:center;background:#10131ae6;border-bottom:3px solid var(--c);font-size:16px;font-weight:800;text-align:center}
.gn.cena .gn-sub{top:auto;bottom:calc(14px + var(--sb,0px));width:min(620px,88%)}
@media (orientation:portrait) and (max-width:700px){.gn-sub{top:calc(196px + var(--st,0px));width:92%}}
@media (max-height:500px){.gn-sub p{font-size:16px;padding:5px 12px 6px}.gn-tag{font-size:15px}}`;
const VOZ={Ren:'#ff8d78',Tae:'#c8e0b0','General Sem Rosto':'#a9c2e0'};
function makeHud(){
  if(!document.getElementById('gn-css')){const s=document.createElement('style');s.id='gn-css';s.textContent=CSS;document.head.append(s);}
  const root=document.createElement('div');root.className='gn';root.innerHTML='<div class="gn-sub"></div>';(document.getElementById('ui')||document.body).prepend(root);return{root,sub:root.firstChild};
}

// ---------- o portão daquela noite e quem fugia por ele ----------
function gateTexture(){
  const c=document.createElement('canvas');c.width=1024;c.height=768;const g=c.getContext('2d');let s=5;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  const trac=(x0,y0,x1,y1,w,a=.85)=>{for(let k=0;k<5;k++){g.strokeStyle=`rgba(${205+R()*40|0},${220+R()*30|0},245,${a*(.28+.2*R())})`;g.lineWidth=w*(1-k*.16);g.lineCap='round';g.beginPath();g.moveTo(x0+(R()-.5)*w*.5,y0+(R()-.5)*w*.5);g.quadraticCurveTo((x0+x1)/2+(R()-.5)*w,(y0+y1)/2+(R()-.5)*w,x1+(R()-.5)*w*.5,y1+(R()-.5)*w*.5);g.stroke();}};
  const luz=g.createRadialGradient(512,560,20,512,560,330);luz.addColorStop(0,'rgba(255,214,150,.42)');luz.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=luz;g.fillRect(180,220,664,548);
  // postes, vergas, telhado
  trac(250,768,262,200,46);trac(774,768,762,200,46);trac(180,262,844,262,34);trac(215,205,809,205,26);
  trac(90,188,512,92,30);trac(512,92,934,188,30);trac(90,188,150,140,18);trac(934,188,874,140,18);trac(140,206,884,206,14,.7);
  for(let i=0;i<22;i++){const x=150+i*34.5,t=Math.abs(x-512)/422;trac(x,100+t*88+10,x+(x-512)*.05,194,9,.6);}
  // as duas folhas entreabertas, para fora
  for(const d of[-1,1]){const h=512+d*232,l=512+d*96;trac(h,282,l,330,14);trac(h,766,l,706,14);trac(l,330,l,706,16);for(let i=1;i<4;i++){const x=h+(l-h)*i/4;trac(x,282+i*12,x,766-i*15,6,.5);}for(const y of[430,600])trac(h,y,l,y+(y<500?22:-12),11,.7);}
  g.globalCompositeOperation='destination-out';for(let i=0;i<240;i++){const x=R()*1024,y=R()*768,r=6+R()*26,q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,`rgba(0,0,0,${.15+.5*R()})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);}
  const fim=g.createLinearGradient(0,640,0,768);fim.addColorStop(0,'rgba(0,0,0,0)');fim.addColorStop(1,'rgba(0,0,0,.9)');g.fillStyle=fim;g.fillRect(0,640,1024,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function shadeTexture(){ // um adulto de chapéu de palha cônico levando uma criança pela mão; outro de lenço, com trouxa às costas
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.strokeStyle='#fff';g.lineCap='round';g.lineJoin='round';
  const poli=(...q)=>{g.beginPath();q.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();},risco=(w,...q)=>{g.lineWidth=w;g.beginPath();q.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();},oval=(x,y,a,b)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fill();};
  // adulto de chapéu: cabeça baixa, quimono longo, passada larga
  oval(70,74,10,12);poli([38,76],[76,46],[112,78],[76,70]);                                   // chapéu cônico largo
  poli([56,84],[82,86],[92,118],[88,156],[102,196],[76,188],[58,200],[34,194],[46,150],[46,110]);
  risco(11,[52,192],[38,220],[24,244]);risco(11,[82,188],[94,218],[92,246]);risco(9,[80,100],[100,128],[124,146]);
  // criança: cabelo liso até o ombro, puxada pela mão
  oval(138,152,10,11);poli([126,150],[130,139],[146,140],[152,152],[153,172],[144,166],[143,152],[129,166]);
  poli([130,164],[146,164],[154,214],[122,214]);risco(8,[132,212],[124,228],[116,245]);risco(8,[145,212],[150,230],[152,246]);risco(6,[134,168],[124,146]);
  // adulto de lenço: curvado sob a trouxa quadrada amarrada
  oval(214,92,9,11);poli([201,90],[206,78],[222,78],[228,90],[232,108],[221,100],[206,101]);    // lenço amarrado sob o queixo
  poli([160,100],[184,86],[204,104],[196,144],[166,146],[154,128]);risco(3,[160,116],[198,110]);risco(3,[180,90],[176,144]);  // trouxa
  poli([200,102],[222,106],[220,150],[232,200],[210,190],[188,202],[180,190],[192,146]);risco(11,[196,192],[182,220],[170,244]);risco(11,[218,192],[228,220],[230,246]);risco(8,[214,116],[232,140],[238,160]);
  return new THREE.CanvasTexture(c);
}
function gate(G,cx,cz,dir){ // dir: do jogador para o portão
  const dx=Math.sin(dir),dz=Math.cos(dir),x=cx+dx*9,z=cz+dz*9,y=G.world.heightAt(cx,cz),N=7;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(12,9),new THREE.MeshBasicMaterial({map:gateTexture(),transparent:true,depthWrite:false,fog:false,opacity:0,side:THREE.DoubleSide}));m.position.set(x,y+4.1,z);m.rotation.y=dir+PI;m.renderOrder=1;
  const sg=new THREE.PlaneGeometry(2.2,2.2);sg.translate(0,1.1,0);const sombra=new THREE.InstancedMesh(sg,new THREE.MeshBasicMaterial({map:shadeTexture(),color:0x0a1020,transparent:true,depthWrite:false,fog:false,opacity:0,side:THREE.DoubleSide}),N);sombra.frustumCulled=false;sombra.renderOrder=3;
  G.scene.add(m,sombra);let t=0,a=0;
  return{m,sombra,
    update(dt,on){t+=dt;a=damp(a,on?1:0,1.4,dt);m.material.opacity=a*.92;sombra.material.opacity=a*.62;m.visible=sombra.visible=a>.01;
      for(let i=0;i<N;i++){ // saem pelo vão e passam pelos lados, longe da briga
        const k=(t*.11+i/N)%1,lado=i%2?1:-1,abre=Math.min(1,k*1.8),s=lado*(.5+abre*abre*(5.5+(i%3))),f=9-k*15,px=cx+dx*f+dz*s,pz=cz+dz*f-dx*s,cam=G.camera.position,
          tam=(i%3===2?.86:1)*Math.min(1,k*7)*Math.min(1,(1-k)*5);
        W.set(px,G.world.heightAt(px,pz)+Math.abs(Math.sin(t*7+i*2))*.09,pz);M.makeRotationY(Math.atan2(cam.x-px,cam.z-pz));M.scale(V.set(tam*lado,tam,tam));M.setPosition(W);sombra.setMatrixAt(i,M);}
      sombra.instanceMatrix.needsUpdate=true;},
    dispose(){G.scene.remove(m,sombra);for(const o of[m,sombra]){o.geometry.dispose();o.material.map.dispose();o.material.dispose();}sombra.dispose();}};
}

// ---------- queda: a malha vira peças soltas, na pose em que está na tela ----------
const PECAS=[['ombreiraE',[6]],['ombreiraD',[10]],['bracoE',[7,8]],['bracoD',[11,12]],['coxaE',[13]],['coxaD',[17]],['cinta',[0,1]],['pernaE',[14,15,16]],['pernaD',[18,19,20]],['peito',[2,3,5,9]],['elmo',[4]]];
function pecas(rig){
  const mesh=rig.mesh,geo=mesh.geometry,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,col=geo.attributes.color,ix=geo.index.array;mesh.updateMatrixWorld(true);
  const n=geo.attributes.position.count,P=new Float32Array(n*3),dono=new Int16Array(n);
  for(let i=0;i<n;i++){mesh.getVertexPosition(i,V).applyMatrix4(mesh.matrixWorld);P.set([V.x,V.y,V.z],i*3);
    let bw=-1,bb=0;for(let j=0;j<4;j++){const w=sw.getComponent(i,j);if(w>bw){bw=w;bb=si.getComponent(i,j);}}dono[i]=PECAS.findIndex(q=>q[1].includes(bb));}
  const L=PECAS.map(()=>({p:[],c:[]}));
  for(let i=0;i<ix.length;i+=3){const k=dono[ix[i]];if(k<0)continue;for(let j=0;j<3;j++){const v=ix[i+j];L[k].p.push(P[v*3],P[v*3+1],P[v*3+2]);L[k].c.push(col.getX(v),col.getY(v),col.getZ(v));}}
  return L.map((q,k)=>{if(!q.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(q.c,3));g.computeVertexNormals();g.computeBoundingBox();
    const c=g.boundingBox.getCenter(new THREE.Vector3()),half=g.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5);g.translate(-c.x,-c.y,-c.z);
    const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x242a3c}));m.position.copy(c);m.castShadow=true;m.userData={nome:PECAS[k][0],alt:Math.max(.05,Math.min(half.x,half.y,half.z))};return m;}).filter(Boolean);
}

class General extends Foe{
  constructor(G,o){
    super(G,Object.assign({type:'general',variant:0},o),CFG);const r=G.combat.rng;this.rnd=()=>r.next();
    this.phase=1;this.alert=true;this.foe=G.player;this.armor=.85;this.power=1.6;this.gapT=1.8;this.cds={};this.outroMs=2600;this.cena=false;
    this.tally={};this.vi=null;this.rep=0;this.aberta=0;this.sinoT=7;this.arsenal='lamina';this.copia=null;this.fila=[];this.vozT=1.4;this.vozI=0;this.subs=[];this.mistT=0;this.tagT=0;
    if(G.player)this.yaw=this.yawTo(G.player);
    this.armas={lamina:armaGeneral('lamina'),lanca:armaGeneral('lanca')};for(const k in this.armas){this.rig.mesh.add(this.armas[k]);this.armas[k].visible=k===this.arsenal;}
    this.vazio=vazioGeneral();this.rig.mesh.add(this.vazio);this.nevoa=puffs(G,110);this.juntas=puffs(G,24,true);this.passo=0;this.px=this.pos.x;this.pz=this.pos.z;this.ui=makeHud();this.gate=null;this.sync(0);G.ui.boss?.(this);
    G.fx.tick(dt=>{if(this.disposed)return false;this.tick(dt);return!this.disposed;});
  }
  sync(dt){
    super.sync(dt);if(!this.armas||this.desmontado)return;const b=this.rig.mesh.skeleton.bones[21];if(this.vazio){segueVazio(this.vazio,this.rig.mesh);this.vazio.visible=this.cond<.3;}
    for(const k in this.armas){const a=this.armas[k];a.matrix.copy(b.matrixWorld);a.matrixWorldNeedsUpdate=true;a.visible=k===this.arsenal&&this.cond<.5;}
  }
  brilho(v){for(const k in this.armas)this.armas[k].material.emissive.setHex(v?0xd09018:0);this.rig.setGlow(v?0x7a5a10:this.glow??null);}
  cancelAttack(){const s=this.attack?.id==='sino';super.cancelAttack();if(s&&this.armas)this.brilho(0);}
  // ---- falas ----
  line(l,dur){const p=document.createElement('p');p.style.setProperty('--c',VOZ[l.who]||'#efe6d2');const b=document.createElement('b');b.textContent=l.who;p.append(b,l.text);
    while(this.ui.sub.children.length>1)this.ui.sub.firstChild.remove();this.ui.sub.append(p);this.subs.push({p,t:dur??1.6+l.text.length*.055});}
  tag(text,dur,cor='#ffd25a'){let t=this.tagEl;if(!t){t=this.tagEl=document.createElement('div');t.className='gn-tag';}t.textContent=text;t.style.setProperty('--c',cor);this.ui.sub.append(t);this.tagT=dur;}
  vozes(dt){
    if((this.vozT-=dt)>0)return;const L=this.phase===1?GENERAL.fase1:this.phase===2?GENERAL.fase2:GENERAL.fase3,l=L[this.vozI];
    if(!l){this.vozT=99;return;}this.vozI++;this.line(l);this.vozT=this.phase===3?5:this.phase===2?8.5:10.5;
  }
  // ---- o que Ren faz nesta luta ----
  watch(){
    const p=this.G.player;if(!p)return;const anim=p.rig?.current;
    if(p.state==='attack'&&(this.pa!==anim||p.t<this.pt)){const c=categoria(anim);if(c)this.tally[c]=(this.tally[c]||0)+1;}
    if(p.shot>0&&!(this.ps>0))this.tally.flecha=(this.tally.flecha||0)+1;
    this.pa=p.state==='attack'?anim:null;this.pt=p.t;this.ps=p.shot;
  }
  // a arma e os golpes mais usados viram o repertório dele
  espelhar(){
    const p=this.G.player,L=p?.lance?'lanca':'lamina',set=L==='lanca'?lanca:lamina,
      troca={leve:'l1',pesado:'pesado',rasteira:'rasteira',erguer:set.erguer?'erguer':'pesado',giro:'giro',atravessa:set.atravessa?'atravessa':'l1',salto:set.salto?'salto':'pesado',avanco:set.atravessa?'atravessa':'l1',estocada:'l1'};
    let top=Object.entries(this.tally).sort((a,b)=>b[1]-a[1]).slice(0,3);if(!top.length)top=[['leve',3],['pesado',1]];
    const total=top.reduce((s,q)=>s+q[1],0),pool=[];
    for(const[c,n]of top){const w=1+3*n/total;if(c==='flecha')pool.push({...DEVOLVE.flecha,id:'flecha_g',w,min:4,max:11,range:13,dmg:18,rec:1});
      else{const a=set[troca[c]||'l1'],q=pool.find(o=>o.base===a);if(q)q.w+=w;else pool.push({...a,base:a,w,cd:0,min:0});}}
    // nunca um repertório de um golpe só de um alcance
    if(!pool.some(a=>a.base===set.l1))pool.push({...set.l1,base:set.l1,w:1});
    this.arsenal=L;this.copia={arma:L,golpes:top.map(q=>q[0])};this.pool=pool;return this.copia;
  }
  // ---- receber golpe: na fase 3, repetir bate na guarda e variar abre ----
  takeHit(h){
    if(this.alive&&this.phase===3&&!this.broken&&!this.invuln&&!h.proc&&!h.ally&&!['burn','blast','finisher'].includes(h.kind)&&this.state!=='finished'){
      const c=categoria(this.G.player?.rig?.current,h.kind)||h.kind;
      if(c===this.vi)this.rep++;else{if(this.vi){this.aberta=2.2;this.tag('Guarda aberta',1.4,'#8fe0ff');this.rig.setGlow(0x1c5468);this.glow=null;}this.vi=c;this.rep=1;}
      if(this.aberta<=0&&this.rep>=3){
        chest(this,V,.7);V.x-=h.dir.x*.7;V.z-=h.dir.z*.7;this.G.fx.hit(V,{kind:'spark'});this.G.fx.sparks(V,14);this.sfx('block',{pos:this.pos,pitch:.7});this.G.ui.dmg(V,0,'block');this.rig.flash(0x6a5a30);
        if(this.state!=='attack')this.play('parry',{dur:.35});this.tag('Ele conhece esse golpe. Mude.',1.8);return'blocked';}
      if(this.aberta>0)h=Object.assign(h,{dmg:h.dmg*1.3,posture:(h.posture||0)*1.7});else h=Object.assign(h,{dmg:h.dmg*.7});
    }
    return super.takeHit(h);
  }
  onHurt(){const c=CORTE[this.phase-1];if(c&&this.hp<=this.maxHp*c&&this.alive){this.wantPhase=true;this.hp=Math.max(this.hp,Math.round(this.maxHp*(c-.04)));}}
  onParried(n){
    if(this.alive&&this.state==='attack'&&this.attack?.id==='sino'){this.tag('No toque.',1.6,'#8fe0ff');this.sfx('bell',{pos:this.pos,pitch:1.5});this.brilho(0);super.addPosture(this.maxPosture);return;}
    super.onParried(n);
  }
  breakPosture(){this.brilho(0);super.breakPosture();}
  onRise(){this.gapT=.8;}
  // ---- fases ----
  fase2(){
    const G=this.G,p=G.player;this.wantPhase=false;this.cancelAttack();this.phase=2;this.broken=false;this.posture=0;this.invuln=true;this.burnT=0;this.set('roar');this.play('roar',{dur:3});this.sfx('yk_lament',{pos:this.pos,pitch:.55,vol:1});
    this.ui.sub.textContent='';this.subs.length=0;this.vozI=0;this.vozT=1.2;
    const dir=p?Math.atan2(this.pos.x-p.pos.x,this.pos.z-p.pos.z):0;this.gate||(this.gate=gate(G,this.pos.x,this.pos.z,dir));
    G.cam.shake(.7);G.slowmo(.4,.5);chest(this,V);G.fx.burst(V,0xbccbe0,34);G.audio.music('boss2');G.bus.emit('boss:phase',{boss:this,phase:2});
  }
  // revelação: a luta para, Tae fala, dá para pular
  async revelar(){
    const G=this.G;this.wantPhase=false;this.cancelAttack();this.broken=false;this.posture=0;this.invuln=true;this.burnT=0;this.set('revela');this.phase=2.5;G.projectiles.clear?.();
    this.ui.sub.textContent='';this.subs.length=0;this.rig.locomotion(0,0);const p=G.player;if(p){p.vel.set(0,0,0);p.burn&&(p.burnT=0);}
    this.sfx('bell',{pos:this.pos,vol:1,pitch:.8});this.revelando=true;this.revT=0;
  }
  async dialogo(){
    const G=this.G;this.dialogando=true;const s=G.state;G.state='dialog';G.input.reset();
    try{await G.ui.dialog(REVELACAO);}catch(e){console.error('revelacao',e);}
    G.input.reset();if(G.state==='dialog')G.state=s;if(G.cam.shot===this.shot)G.cam.shot=null;this.shot=null;this.revelando=this.dialogando=false;if(this.alive&&!this.disposed)this.fase3();
  }
  cine(){ // fala de Ren: plano do rosto dele; fala de Tae: a armadura e o portão
    const G=this.G,p=G.player;if(!p)return;const a=Math.atan2(this.pos.x-p.pos.x,this.pos.z-p.pos.z),ren=G.speech?.who==='ren',s=this.shot||(this.shot={w:1});
    if(ren){p.rig.bonePos('head',H);const c=a+.55;s.x=H.x+Math.sin(c)*1.35;s.z=H.z+Math.cos(c)*1.35;s.y=H.y+.02;s.lx=H.x;s.ly=H.y-.08;s.lz=H.z;}
    else{const c=a+PI+.42,d=5.2,mx=(p.pos.x+this.pos.x)/2,mz=(p.pos.z+this.pos.z)/2,dd=Math.hypot(this.pos.x-p.pos.x,this.pos.z-p.pos.z)/2+d;s.x=mx+Math.sin(c)*dd;s.z=mz+Math.cos(c)*dd;s.y=p.pos.y+2.1;s.lx=this.pos.x;s.ly=this.pos.y+1.9;s.lz=this.pos.z;}
    G.cam.shot=s;
  }
  fase3(){
    const G=this.G;this.phase=3;this.espelhar();this.invuln=true;this.set('roar');this.play('roar',{dur:2.4});this.sfx('yk_lament',{pos:this.pos,pitch:.8});
    this.vi=null;this.rep=0;this.aberta=0;this.sinoT=8;this.cds={};this.vozI=0;this.vozT=.8;this.baseHaste=1.06;chest(this,V);G.fx.burst(V,0xff8d78,26);G.cam.shake(.6);G.bus.emit('boss:phase',{boss:this,phase:3});
  }
  // ---- luta ----
  list(){return this.phase===1?Object.values(lamina).filter(a=>a!==lamina.l2&&a!==lamina.l3):this.phase===2?[P2.l1,P2.pesado,P2.rasteira,P2.erguer,P2.giro,P2.atravessa,P2.salto]:this.pool;}
  choose(d){
    const l=this.list(),t=this.G.time;const w=a=>d<a.min||d>a.max||this.cds[a.id]>t?0:a.w*(a.id===this.lastId?.45:1);
    let sum=0;for(const a of l)sum+=w(a);if(!sum)return null;let r=this.rnd()*sum;for(const a of l)if((r-=w(a))<=0)return a;return null;
  }
  think(dt){
    const f=this.foe;if(!f){this.move(dt,0,0);return;}const d=this.distTo(f)-this.radius-.4;this.gapT-=dt;this.face(f,this.gapT>0?3.2:5.5,dt);
    if(this.gapT<=0){
      if(this.phase===3&&this.sinoT<=0&&d<7){this.pick=SINO;}
      if(!this.pick)this.pick=this.choose(d);const a=this.pick;
      if(a){const reach=a.noHit?a.max:(a.off||0)+a.range*.62+(a.lunge||0)*.8;
        if(Math.abs(angleDelta(this.yaw,this.yawTo(f)))<.45&&d<=reach){this.pick=null;this.lastId=a.id;if(a.cd)this.cds[a.id]=this.G.time+a.cd;if(a===SINO)this.sinoT=10+this.rnd()*3;this.startAttack(a);return;}
        this.chaseT=(this.chaseT||0)+dt;if(this.chaseT>2.2){this.chaseT=0;this.pick=null;}}
      this.go(dt,f.pos.x,f.pos.z,this.cfg.speed*(d>7?1.5:this.phase>1?1.2:1));return;}
    if(d>2.6)this.go(dt,f.pos.x,f.pos.z,this.cfg.speed*.7);else this.move(dt,0,0);
  }
  update(dt){
    if(this.gone)return;if(!this.alive){this.move(dt,0,0);if(!this.desmontado)this.sync(dt);return;}
    const G=this.G,p=G.player;this.foe=p&&p.alive?p:null;dt=this.status(dt);if(!this.alive)return;
    this.haste=this.baseHaste||1;this.t+=dt;this.watch();this.sinoT-=dt;
    if(this.aberta>0&&(this.aberta-=dt)<=0)this.rig.setGlow(this.glow??null);
    if(this.wantPhase&&!['finished','roar','revela'].includes(this.state)&&!(this.state==='attack'&&!this.hitDone)){if(this.phase===1)this.fase2();else if(this.phase===2)this.revelar();}
    switch(this.state){
      case'attack':this.tickAttack(dt);break;
      case'recover':this.move(dt,0,0);if(this.t>=this.recT){this.set('idle');this.gapT=(this.phase===1?.8:this.phase===2?.6:.45)+this.rnd()*.5;if(this.armas)this.brilho(0);}break;
      case'stagger':this.move(dt,0,0);if(this.t>=this.stagT)this.endStagger();break;
      case'finished':this.move(dt,0,0);if(this.t>1.8)this.endStagger();break;
      case'roar':this.move(dt,0,0);if(this.foe)this.face(this.foe,3,dt);if(this.t>=2.6){this.invuln=false;this.set('idle');this.gapT=.3;this.pick=null;}break;
      case'revela':this.move(dt,0,0);break;
      default:this.think(dt);
    }
    if(this.alive)this.sync(dt);
  }
  // quadro a quadro (corre também durante o diálogo e a queda)
  tick(dt){
    const G=this.G,p=G.player,show=(G.state==='play'||this.cena)&&!!p?.alive;this.ui.root.style.display=show?'':'none';this.ui.root.classList.toggle('cena',this.cena);
    if(this.revelando&&this.alive){this.revT+=dt;this.cine();if(!this.dialogando&&this.revT>.7&&G.state==='play')this.dialogo();}
    if(this.alive&&G.state==='play'&&p?.alive)this.vozes(dt);
    if(G.state==='play'||this.cena){for(let i=this.subs.length-1;i>=0;i--){const s=this.subs[i];if((s.t-=dt)<=0){s.p.remove();this.subs.splice(i,1);}}
      if(this.tagT>0&&(this.tagT-=dt)<=0)this.tagEl?.remove();}
    this.gate?.update(dt,this.alive&&this.phase>=2);
    // névoa saindo das juntas
    if(!this.desmontado&&this.alive&&this.cond<.5&&(this.mistT-=dt)<=0){this.mistT=G.quality==='baixa'?.11:.055;
      const J=['neck','head','uaL','uaR','faL','faR','shL','shR','spine','thL','thR'],n=J[this.rnd()*J.length|0];this.rig.bonePos(n,V);const out=n==='head';
      if(out){V.x+=Math.sin(this.rig.root.rotation.y)*.13;V.z+=Math.cos(this.rig.root.rotation.y)*.13;V.y+=.06;}
      this.nevoa.add({x:V.x+(this.rnd()-.5)*.12,y:V.y+(this.rnd()-.5)*.1,z:V.z+(this.rnd()-.5)*.12,vx:(this.rnd()-.5)*.25,vy:.10+this.rnd()*.3,vz:(this.rnd()-.5)*.25,s0:out?.07:.12,s1:out?.22:.46,a:out?.30:.40,life:.9+this.rnd()*.6,color:this.rnd()<.5?0x8c9cb4:0xc4d0e0});}
    this.nevoa.update(dt);
    // brilho frio só nas juntas
    const J2=this.juntas;J2.clear();
    if(!this.desmontado&&this.alive){const pul=.75+.25*Math.sin(G.time*3.1),forte=this.aberta>0?1.7:1,c=G.camera.position;
      for(const n of['neck','faL','faR','uaL','uaR','shL','shR','haL','haR']){this.rig.bonePos(n,V);W.copy(c).sub(V).normalize();V.addScaledVector(W,.14);
        J2.add({x:V.x,y:V.y,z:V.z,s0:(n==='neck'?.16:.19)*forte,a:.55*pul*forte,fix:true,life:1,color:0x2f9ae0});}}
    J2.update(0);
    // passos com peso: a cada passada, o chão responde
    const andou=Math.hypot(this.pos.x-this.px,this.pos.z-this.pz);this.px=this.pos.x;this.pz=this.pos.z;
    if(this.alive&&G.state==='play'&&andou<1&&(this.passo+=andou)>1.15){this.passo=0;const d=p?this.distTo(p):20,k=clamp(1-(d-3)/14,.2,1);this.lado=-(this.lado||1);
      V.set(this.pos.x+Math.cos(this.yaw)*.28*this.lado,this.pos.y+.06,this.pos.z-Math.sin(this.yaw)*.28*this.lado);G.fx.dust(V,5);G.cam.shake(.11*k);this.passos=(this.passos||0)+1;
      this.sfx('land',{pos:this.pos,vol:.75,pitch:.55});this.sfx('block',{pos:this.pos,vol:.16,pitch:.45});}
  }
  // ---- queda ----
  die(){
    if(!this.alive)return;const G=this.G;this.cancelAttack();this.brilho(0);this.alive=false;this.broken=false;this.hp=0;this.posture=0;this.burnT=0;this.set('dead');this.rig.setGlow(null);this.play('kneel',{dur:1.1,hit:.7});this.rig.locomotion(0,0);this.rig.setFlash?.(0);
    this.cena=true;this.ui.sub.textContent='';this.subs.length=0;G.projectiles.clear?.();G.slowmo(.3,1);G.cam.shake(.8);G.run.echoes+=this.cfg.echo;G.ui.boss?.(null);G.bus.emit('boss:death',{boss:this});G.bus.emit('foe:freed',{foe:this});this.sfx('yk_fall',{pos:this.pos,pitch:.7});
    const p=G.player,a=p?this.yawTo(p):this.yaw;let t=0,L=null,voz=0;const cx=this.pos.x,cz=this.pos.z,gy=G.world.heightAt(cx,cz),shot={w:1};
    // quem espera a sua vez de cair: ombreiras, braços, coxas, cinta, pernas, peito e, por último, o elmo
    const end=()=>{if(!this.cena)return false;this.cena=false;if(G.cam.shot===shot)G.cam.shot=null;return false;};this.endScene=end;
    this.kx=this.kz=0;
    G.fx.tick(dt=>{
      if(this.disposed||G.state==='victory'||G.state==='title')return end();t+=dt;
      const c=a+.5,d=4.4-1.5*clamp((t-3)/3);shot.x=cx+Math.sin(c)*d;shot.z=cz+Math.cos(c)*d;shot.y=gy+2.0-.6*clamp((t-3)/3);shot.lx=cx;shot.lz=cz;shot.ly=gy+1.45-1.1*clamp((t-2)/3);if(this.cena)G.cam.shot=shot;
      if(t>.7&&!L){this.desmontado=true;L=this.pecas=pecas(this.rig);this.rig.root.visible=false;
        const arma=this.armas[this.arsenal],w=new THREE.Mesh(arma.geometry,arma.material);arma.updateWorldMatrix(true,false);arma.matrixWorld.decompose(w.position,w.quaternion,w.scale);w.userData={nome:'arma',alt:.05};L.splice(4,0,w);
        L.forEach((q,i)=>{q.userData.t0=t+.15+i*.30+(q.userData.nome==='elmo'?.7:0);G.scene.add(q);});}
      for(const q of L||[]){const u=q.userData;if(u.fim||t<u.t0)continue;
        if(!u.v){const ox=q.position.x-cx,oz=q.position.z-cz,l=Math.hypot(ox,oz)||1,fr=u.nome==='elmo';u.v=new THREE.Vector3(ox/l*.8+(fr?Math.sin(a)*.9:0),fr?1.2:.5,oz/l*.8+(fr?Math.cos(a)*.9:0));u.spin=new THREE.Vector3((this.rnd()-.5)*5,(this.rnd()-.5)*3,(this.rnd()-.5)*5);u.toques=0;
          this.nevoa.add({x:q.position.x,y:q.position.y,z:q.position.z,vy:.7,s0:.2,s1:.7,a:.42,life:1.3,color:0xc4d0e0});}
        const floor=G.world.heightAt(q.position.x,q.position.z)+u.alt+.02;u.v.y-=9.8*dt;q.position.addScaledVector(u.v,dt);q.rotation.x+=u.spin.x*dt;q.rotation.y+=u.spin.y*dt;q.rotation.z+=u.spin.z*dt;
        if(q.position.y<=floor&&u.v.y<0){q.position.y=floor;u.toques++;this.sfx(u.toques===1?'block':'pot_break',{pos:q.position,vol:u.toques===1?.9:.25,pitch:u.nome==='elmo'?.55:.7+this.rnd()*.3});if(u.toques===1){G.fx.dust(q.position,8);G.cam.shake(.14);}
          if(u.toques>=3||Math.abs(u.v.y)<.9){u.fim=true;}else{u.v.y*=-.28;u.v.x*=.55;u.v.z*=.55;u.spin.multiplyScalar(.45);}}}
      if(L&&t>5.6&&voz===0){voz=1;this.line(GENERAL.queda[0],2.6);}
      if(t>8.3&&voz===1){voz=2;this.line(GENERAL.queda[1],2.4);}
      if(t>10.8&&voz===2){voz=3;this.line(GENERAL.queda[2],3.4);}
      if(t>14.4){end();return false;}
      return true;
    });
  }
  dispose(){
    if(this.disposed)return;this.endScene?.();for(const q of this.pecas||[]){this.G.scene.remove(q);if(q.userData.nome!=='arma'){q.geometry.dispose();q.material.dispose();}}
    for(const k in this.armas){const a=this.armas[k];this.rig.mesh.remove(a);a.geometry.dispose();a.material.dispose();}
    this.rig.mesh.remove(this.vazio);this.vazio.geometry.dispose();this.vazio.material.dispose();this.nevoa.dispose();this.juntas.dispose();this.gate?.dispose();this.ui.root.remove();super.dispose();
  }
}
export const GENERAL_GOLPES={lamina,lanca,P2,SINO};
export function spawnGeneral(G,o){combatState(G);const b=new General(G,o);G.enemies.push(b);return b;}
