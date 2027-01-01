// Yokais do Castelo em Cinzas: o Portador do Incenso (turíbulo, fumaça que esconde, brasa no chão) e o
// Guarda Sem Nome (guarda o último golpe que levou e devolve, com o aviso de que aprendeu).
import * as THREE from 'three';
import {ENEMY_TYPES,ENEMY_CLASSES,Enemy} from './enemies.js';
import {clamp,damp} from './util.js';
import {B} from './char_parts.js';
import {RIG} from './char_castelo.js';
const V=new THREE.Vector3(),W=new THREE.Vector3(),TAU=Math.PI*2,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);

// ---- névoa e fumaça: um só desenho por leva, em duas tintas, sempre de frente para a câmera ----
export function puffs(G,max,luz){
  const geo=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);geo.index=q.index;geo.setAttribute('position',q.attributes.position);
  const attr=(n)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(max*n),n);a.setUsage(THREE.DynamicDrawUsage);return a;},P=attr(3),D=attr(2),C=attr(3);geo.setAttribute('iPos',P);geo.setAttribute('iDat',D);geo.setAttribute('iCol',C);geo.instanceCount=0;
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:luz?THREE.AdditiveBlending:THREE.NormalBlending,
    vertexShader:`attribute vec3 iPos,iCol;attribute vec2 iDat;varying vec2 u;varying float a;varying vec3 c;void main(){vec4 m=modelViewMatrix*vec4(iPos,1.);m.xy+=position.xy*iDat.x;u=position.xy*2.;a=iDat.y;c=iCol;gl_Position=projectionMatrix*m;}`,
    fragmentShader:luz?`varying vec2 u;varying float a;varying vec3 c;void main(){float k=max(0.,1.-length(u));k*=k*a*1.6;if(k<.01)discard;gl_FragColor=vec4(c,k);
#include <colorspace_fragment>
}`:`varying vec2 u;varying float a;varying vec3 c;void main(){float d=length(u+vec2(0.,.08*sin(u.x*7.)));float k=(1.-smoothstep(.62,1.,d))*a;if(k<.01)discard;gl_FragColor=vec4(c*(u.y+.35*sin(u.x*4.)>.15?1.18:.92),k);
#include <colorspace_fragment>
}`});
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=5;G.scene.add(mesh);const L=[],cor=new THREE.Color();
  return{mesh,
    add(o){if(L.length>=max)L.shift();cor.set(o.color??0xaab4c0);L.push({x:o.x,y:o.y,z:o.z,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,s0:o.s0||.2,s1:o.s1||o.s0||.4,a:o.a??.5,fix:!!o.fix,life:o.life||1,t:0,r:cor.r,g:cor.g,b:cor.b});},
    update(dt){let n=0;for(let i=0;i<L.length;i++){const p=L[i];p.t+=dt;if(p.t>=p.life){L.splice(i--,1);continue;}const u=p.t/p.life;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      P.setXYZ(n,p.x,p.y,p.z);D.setXY(n,p.s0+(p.s1-p.s0)*u,p.fix?p.a:p.a*clamp(u/.18)*clamp((1-u)/.4));C.setXYZ(n,p.r,p.g,p.b);n++;}
      geo.instanceCount=n;P.needsUpdate=D.needsUpdate=C.needsUpdate=true;mesh.visible=n>0;},
    get n(){return L.length;},clear(){L.length=0;},
    dispose(){G.scene.remove(mesh);geo.dispose();mat.dispose();q.dispose();}};
}

// ---- brasa no chão ----
let brasaTex=null;
function emberTexture(){
  if(brasaTex)return brasaTex;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  const r=g.createRadialGradient(128,128,8,128,128,126);r.addColorStop(0,'rgba(40,14,8,.92)');r.addColorStop(.72,'rgba(28,14,12,.85)');r.addColorStop(1,'rgba(20,10,10,0)');g.fillStyle=r;g.fillRect(0,0,256,256);
  let s=11;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  g.strokeStyle='#ff6a1c';g.lineCap='round';for(let i=0;i<13;i++){let x=128+(R()-.5)*130,y=128+(R()-.5)*130;g.lineWidth=2+R()*4;g.beginPath();g.moveTo(x,y);for(let k=0;k<3;k++){x+=(R()-.5)*40;y+=(R()-.5)*40;g.lineTo(x,y);}g.stroke();}
  for(let i=0;i<46;i++){const a=R()*TAU,d=Math.sqrt(R())*100;g.fillStyle=R()<.3?'#ffd070':'#ff7a22';g.beginPath();g.arc(128+Math.cos(a)*d,128+Math.sin(a)*d,1.5+R()*4.5,0,TAU);g.fill();}
  g.strokeStyle='rgba(255,120,40,.85)';g.lineWidth=5;g.setLineDash([14,10]);g.beginPath();g.arc(128,128,112,0,TAU);g.stroke();
  brasaTex=new THREE.CanvasTexture(c);brasaTex.colorSpace=THREE.SRGBColorSpace;return brasaTex;
}

// selo sobre a cabeça: "Aprendeu"
function seal(text){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='rgba(16,12,10,.92)';g.beginPath();g.moveTo(40,14);g.lineTo(498,14);g.lineTo(472,114);g.lineTo(14,114);g.closePath();g.fill();g.strokeStyle='#ffd25a';g.lineWidth=7;g.stroke();
  g.fillStyle='#ffd25a';g.beginPath();g.ellipse(84,64,34,21,0,0,TAU);g.fill();g.fillStyle='#14100c';g.beginPath();g.arc(84,64,13,0,TAU);g.fill();
  g.fillStyle='#fff3d8';g.textBaseline='middle';g.textAlign='center';let px=54;do{g.font=`800 ${px}px "Shippori Mincho","Noto Serif CJK JP",serif`;px-=2;}while(g.measureText(text).width>330&&px>24);g.fillText(text,300,66);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

const balanco={id:'turibulo',na:'atk_a',anim:'sweep',dur:1.55,hit:.62,range:2.5,half:1.5,dmg:13,posture:13,heavy:true,tele:true,rec:1.1,min:0,max:2.6,w:1};
const corte={id:'corte',na:'atk_a',anim:'light1',dur:1.05,hit:.6,range:2.3,half:.9,dmg:11,posture:10,lunge:1.5,rec:.8,tilt:.45,min:0,max:3.2,w:3};
const corte2={id:'corte2',na:'atk_b',anim:'light2',dur:.85,hit:.55,range:2.3,half:.9,dmg:11,posture:10,lunge:1.1,rec:.9,tilt:-.45};
corte.next=()=>corte2;
ENEMY_TYPES.incensario={drop:[['erva'],['seda']],name:'Portador do Incenso',rig:RIG.incensario,hp:86,posture:52,radius:.46,height:1.95,speed:1.9,walk:.7,ring:7,flinch:4,parryStun:1.2,cd:[2.4,3.8],echo:8,ranged:true,stagger:3.2,atk:[balanco]};
ENEMY_TYPES.guarda={drop:[['ferro'],['pedra']],name:'Guarda Sem Nome',rig:RIG.guarda,hp:128,posture:82,radius:.48,height:1.9,speed:3.7,walk:1.0,ring:4,block:.25,flinch:3,parryStun:.9,cd:[1.4,2.6],echo:10,stagger:3,atk:[corte,{...corte2,id:'corte2b',min:0,max:3,w:1}]};

// =====================================================================
const ELOS=10,CORRENTE=.66;
class Incensario extends Enemy{
  constructor(G,o){
    super(G,o);this.brasaT=1+this.rnd();this.fumoT=3+this.rnd()*3;this.brasas=[];this.q=null;this.vt=this.rnd()*9;this.puffT=0;this.velado=0;this.fumaca=puffs(G,110);this.cloud=null;
    const g=this.censer=new THREE.Group(),bronze=new THREE.MeshLambertMaterial({color:0x8a6a32,emissive:0x1c1206}),p=[[0,-.135],[.055,-.13],[.06,-.11],[.035,-.09],[.115,-.04],[.128,.015],[.10,.05],[.112,.062],[.075,.10],[.03,.14],[.028,.175],[0,.185]].map(a=>new THREE.Vector2(a[0],a[1]));
    const pote=new THREE.Mesh(new THREE.LatheGeometry(p,14),bronze),brilho=new THREE.Mesh(new THREE.TorusGeometry(.108,.018,6,20),new THREE.MeshBasicMaterial({color:0xff8a2a}));brilho.rotation.x=Math.PI/2;brilho.position.y=.056;pote.castShadow=true;g.add(pote,brilho);g.scale.setScalar(1.45);
    this.chain=new THREE.InstancedMesh(new THREE.TorusGeometry(.030,.0085,4,8),bronze,ELOS);this.chain.frustumCulled=false;G.scene.add(g,this.chain);
    this.bowl=new THREE.Vector3();this.prev=new THREE.Vector3();this.hand=new THREE.Vector3();this.hung=false;this.sync(0);
  }
  sync(dt){super.sync(dt);if(!this.censer)return;this.hang(dt);}
  // pêndulo na mão direita; ao soltar, gira em volta da cabeça
  hang(dt){
    const h=this.hand,b=this.bowl;this.rig.bonePos('haR',h);if(!this.hung){this.hung=true;b.copy(h);b.y-=CORRENTE;this.prev.copy(b);}
    this.vt+=dt;const gy=this.G.world.heightAt(b.x,b.z)+.16;
    V.copy(b).sub(this.prev).multiplyScalar(Math.pow(.20,dt));this.prev.copy(b);b.add(V);b.y-=9.8*Math.min(dt,.05)*Math.min(dt,.05);
    if(this.alive){
      const giro=this.state==='incenso'?clamp(this.t/.45):this.state==='attack'?.8:0;
      if(giro>0){const a=this.vt*(this.state==='attack'?7:9)+this.yaw;W.set(h.x+Math.sin(a)*CORRENTE,h.y+.25*giro,h.z+Math.cos(a)*CORRENTE);b.lerp(W,Math.min(1,giro));}
      else{ // balança sempre um pouco, à frente do corpo
        const s=Math.sin(this.vt*2.3)*.22;W.set(h.x+Math.cos(this.yaw)*s,h.y-CORRENTE,h.z-Math.sin(this.yaw)*s);b.lerp(W,1-Math.exp(-2.5*dt));}
      V.copy(b).sub(h);const l=V.length()||1;b.copy(h).addScaledVector(V,CORRENTE/l);
    }
    if(b.y<gy){b.y=gy;this.prev.lerp(b,.5);}
    this.censer.position.copy(b);V.copy(h).sub(b);if(this.alive&&V.lengthSq()>1e-6)this.censer.quaternion.setFromUnitVectors(UP,V.normalize());
    const topo=this.alive?h:W.copy(b).add(V.set(.35,0,.25));
    for(let i=0;i<ELOS;i++){const k=(i+.5)/ELOS;V.copy(topo).lerp(b,k*.80);if(!this.alive)V.y=Math.max(V.y,gy-.12);Q.setFromAxisAngle(UP,i%2?Math.PI/2:0);M.compose(V,Q,S.set(1,1,1));this.chain.setMatrixAt(i,M);}
    this.chain.instanceMatrix.needsUpdate=true;
  }
  ambient(dt){
    const F=this.fumaca,b=this.bowl;
    if(this.alive&&this.cond<.4&&(this.puffT-=dt)<=0){this.puffT=this.state==='incenso'?.05:.16;F.add({x:b.x,y:b.y+.12,z:b.z,vx:(this.rnd()-.5)*.15,vy:.45,vz:(this.rnd()-.5)*.15,s0:.10,s1:.48,a:.42,life:1.3,color:this.rnd()<.25?0xc8875a:0x9a909c});}
    // a nuvem esconde quem estiver dentro dela
    const c=this.cloud;let dentro=false;
    if(c){c.t+=dt;if(c.t<c.life-1&&(c.n-=dt)<=0){c.n=.09;const a=this.rnd()*TAU,r=Math.sqrt(this.rnd())*c.r;F.add({x:c.x+Math.sin(a)*r,y:c.y+.35+this.rnd()*1.3,z:c.z+Math.cos(a)*r,vx:(this.rnd()-.5)*.2,vy:.06,vz:(this.rnd()-.5)*.2,s0:1.2,s1:2.4,a:.74,life:2.2,color:this.rnd()<.5?0x6a6272:0x948a98});}
      dentro=Math.hypot(this.pos.x-c.x,this.pos.z-c.z)<c.r+.3&&c.t>.4;if(c.t>=c.life)this.cloud=null;}
    this.velado=damp(this.velado,dentro&&this.alive&&!this.broken&&this.state!=='attack'?1:0,6,dt);
    if(this.alive){const o=1-.82*this.velado;if(Math.abs(o-(this.op??1))>.01){this.op=o;this.rig.setOpacity(o);}this.censer.visible=this.chain.visible=this.cond<.4;}
    F.update(dt);this.tickEmbers(dt);
  }
  tickEmbers(dt){
    const G=this.G,p=G.player,L=this.brasas;
    for(let i=L.length-1;i>=0;i--){const q=L[i];q.t+=dt;q.m.material.opacity=clamp(q.t/.15)*clamp((q.life-q.t)/1.1)*(.86+.14*Math.sin(q.t*11+q.x));
      if((q.f-=dt)<=0&&q.t<q.life-.8){q.f=.11;const a=this.rnd()*TAU,r=Math.sqrt(this.rnd())*q.r*.85;this.fumaca.add({x:q.x+Math.sin(a)*r,y:G.world.heightAt(q.x,q.z)+.12,z:q.z+Math.cos(a)*r,vy:.8+this.rnd(),s0:.09,s1:.02,a:.95,life:.55,color:this.rnd()<.5?0xffb040:0xff6418});}
      if(p&&p.alive&&q.t>.1&&q.t<q.life-.6&&p.state!=='dodge'&&Math.hypot(p.pos.x-q.x,p.pos.z-q.z)<q.r*.92)p.burn?.(7,.6);
      if(q.t>=q.life){G.scene.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();L.splice(i,1);}}
  }
  ember(x,z,r){
    const G=this.G;if(this.brasas.length>=6)this.brasas[0].t=Math.max(this.brasas[0].t,this.brasas[0].life-.3);
    const geo=new THREE.PlaneGeometry(r*2,r*2,8,8);geo.rotateX(-Math.PI/2);const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,G.world.heightAt(x+p.getX(i),z+p.getZ(i))+.055);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:emberTexture(),transparent:true,depthWrite:false,fog:false,opacity:0}));m.position.set(x,0,z);m.renderOrder=2;G.scene.add(m);this.brasas.push({x,z,r,m,t:0,f:0,life:6.5});
    V.set(x,G.world.heightAt(x,z)+.2,z);G.fx.burst(V,0xff7a22,12);G.fx.dust(V,6);
  }
  smoke(){const f=this.G.player,k=f?.45:0;this.cloud={x:this.pos.x+(f?(f.pos.x-this.pos.x)*k*.6:0),z:this.pos.z+(f?(f.pos.z-this.pos.z)*k*.6:0),y:this.pos.y,r:2.2,t:0,n:0,life:6};this.sfx('cloth',{pos:this.pos,vol:.9,pitch:.5});this.sfx('yk_lament',{pos:this.pos,pitch:.7,vol:.5});}
  stop(){for(const q of this.q||[])q.tele?.cancel?.();this.q=null;}
  archer(dt,f,d){
    this.face(f,5,dt);this.brasaT-=dt;this.fumoT-=dt;
    if(d<2.4&&this.token){this.begin(balanco);return;}
    if(this.fumoT<=0&&d<9){this.fumoT=10+this.rnd()*4;this.smoke();}
    if(this.token&&this.brasaT<=0&&d<13){
      const x=f.pos.x+(f.vel?.x||0)*.3,z=f.pos.z+(f.vel?.z||0)*.3,a=this.yawTo(f),px=Math.cos(a),pz=-Math.sin(a);
      this.set('incenso');this.q=[[0,0],[2.2,.5],[-2.2,-.5]].map(([s,u])=>{const X=x+px*s+Math.sin(a)*u,Z=z+pz*s+Math.cos(a)*u;return{x:X,z:Z,tele:this.G.fx.telegraph({shape:'circle',x:X,z:Z,yaw:0,r:1.25,dur:1.15,color:0xff7a22})};});
      this.rig.play('heavy',{dur:1.75,hit:.66,fade:.15});this.sfx('telegraph',{pos:this.pos,pitch:.8});return;}
    if(this.token&&this.brasaT>0)this.token=false;
    const my=Math.atan2(this.pos.x-f.pos.x,this.pos.z-f.pos.z),sx=Math.sin(my),sz=Math.cos(my),sp=this.cfg.speed;
    if(d>9)this.go(dt,f.pos.x,f.pos.z,sp);else if(d<4.5)this.go(dt,this.pos.x+sx*4,this.pos.z+sz*4,sp*.8);else this.move(dt,sz*this.dir*.5,-sx*this.dir*.5);
  }
  update(dt){
    if(this.gone){return;}
    this.ambient(dt);
    if(this.alive&&this.state==='incenso'){
      dt=this.status(dt);if(!this.alive)return;this.t+=dt;this.move(dt,0,0);const f=this.G.player;if(f&&this.t<.8)this.face(f,3,dt);
      if(this.q&&this.t>=1.15){for(const q of this.q){this.ember(q.x,q.z,1.25);
          for(let i=0;i<5;i++){const k=(i+1)/6;this.fumaca.add({x:this.bowl.x+(q.x-this.bowl.x)*k,y:this.bowl.y+Math.sin(k*3.14)*1.2,z:this.bowl.z+(q.z-this.bowl.z)*k,s0:.22,s1:.05,a:.95,life:.3+k*.2,color:0xffa030});}}
        this.sfx('swing_heavy',{pos:this.pos,pitch:.8});this.q=null;this.brasaT=4.5+this.rnd()*2;}
      if(this.t>=1.6){this.set('recover');this.recT=1.2;this.releaseToken();}
      this.sync(dt);return;}
    if(this.q)this.stop();
    super.update(dt);
  }
  breakPosture(){this.stop();super.breakPosture();}
  die(h){this.stop();this.rig.setOpacity(1);this.velado=0;this.cloud=null;super.die(h);}
  dispose(){if(this.disposed)return;this.stop();for(const q of this.brasas){this.G.scene.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();}this.brasas=[];this.fumaca.dispose();
    this.G.scene.remove(this.censer,this.chain);this.censer.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});this.chain.geometry.dispose();this.chain.dispose();super.dispose();}
}

// =====================================================================
// o que Ren fez → como o Guarda devolve
const G_={dur:1.35,hit:.6,tele:true,lock:.62,rec:1.1,color:0xffd25a};
export const DEVOLVE={
  leve:{...G_,id:'m_leve',nome:'corte leve',anim:'light1',dur:1.05,range:2.4,half:1.1,dmg:13,posture:11,lunge:1.8,tilt:.45,tele:false},
  pesado:{...G_,id:'m_pesado',nome:'golpe pesado',anim:'heavy',dur:1.6,range:2.9,half:.95,dmg:24,posture:24,heavy:true,lunge:1.8,tilt:1.5},
  rasteira:{...G_,id:'m_rasteira',nome:'rasteira',anim:'k_trip',range:2.9,half:1.35,dmg:17,posture:17,heavy:true,tilt:-.1},
  erguer:{...G_,id:'m_erguer',nome:'corte de baixo',anim:'k_launch',range:2.7,half:.95,dmg:19,posture:20,heavy:true,tilt:1.9},
  giro:{...G_,id:'m_giro',nome:'giro',anim:'k_spin',dur:1.6,hit:.5,shape:'circle',range:2.9,dmg:19,posture:18,heavy:true,unblock:true,knock:true,rec:1.4},
  atravessa:{...G_,id:'m_atravessa',nome:'corte em passagem',anim:'k_cross',shape:'line',width:1.3,range:2.2,lunge:4.2,dmg:20,posture:18,heavy:true},
  salto:{...G_,id:'m_salto',nome:'salto',anim:'jumpslam',dur:1.6,shape:'circle',off:1.4,range:1.9,lunge:2.4,dmg:23,posture:22,heavy:true,unblock:true,knock:true},
  avanco:{...G_,id:'m_avanco',nome:'avanço',anim:'light3',dur:1.3,shape:'line',width:1.1,range:2.4,lunge:4.6,dmg:17,posture:15,tilt:1.2},
  estocada:{...G_,id:'m_estocada',nome:'estocada',anim:'thrust',dur:1.2,shape:'line',width:.9,range:3.3,lunge:1.6,dmg:14,posture:13},
  flecha:{...G_,id:'m_flecha',nome:'flecha',anim:'thrust',dur:1.3,hit:.66,shape:'line',width:.6,range:11,noHit:true,dmg:13,posture:9}
};
DEVOLVE.flecha.onHit=e=>{const G=e.G,s=Math.sin(e.yaw),c=Math.cos(e.yaw),from=new THREE.Vector3(e.pos.x+s*.6,e.pos.y+1.35,e.pos.z+c*.6),p=G.player,d=p?Math.max(2,e.distTo(p)):8;
  G.projectiles.arrow({from,dir:new THREE.Vector3(s,((p?p.pos.y+1.15:from.y)-from.y)/d,c).normalize(),speed:26,dmg:Math.round(13*e.power),posture:9,friendly:false,owner:e});e.sfx('bow_shoot');};
// nome do golpe de Ren (animação em curso) → categoria
export function categoria(anim,kind){
  if(kind==='arrow')return'flecha';const a=anim||'';
  if(/^(k_trip|y_trip)/.test(a))return'rasteira';if(/^k_launch/.test(a))return'erguer';if(/^(k_spin|y_spin)/.test(a))return'giro';if(/^k_cross/.test(a))return'atravessa';
  if(/^(y_vault|jumpslam)/.test(a))return'salto';if(/^(k_dash|y_dash|riposte)/.test(a))return'avanco';if(/^(heavy|yari_heavy|k_wall)/.test(a))return'pesado';
  if(/^(yari|y_|thrust)/.test(a))return'estocada';if(/^(light|k_back)/.test(a))return'leve';return null;
}
class Guarda extends Enemy{
  constructor(G,o){
    super(G,o);this.memo=null;this.usado=true;this.seloT=0;this.selo=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false,depthWrite:false,fog:false}));this.selo.renderOrder=20;this.selo.visible=false;G.scene.add(this.selo);
  }
  learn(cat){
    if(!cat||!DEVOLVE[cat])return;const novo=this.memo!==cat||this.usado;this.memo=cat;this.usado=false;this.want=null;
    if(!novo)return;this.selo.material.map?.dispose();this.selo.material.map=seal('Aprendeu: '+DEVOLVE[cat].nome);this.selo.material.needsUpdate=true;this.selo.visible=true;this.seloT=0;
    this.rig.flash(0xffd25a);this.sfx('parry',{pos:this.pos,vol:.7,pitch:.55});V.set(this.pos.x,this.pos.y+1.72,this.pos.z);this.G.fx.sparks(V,10);this.G.fx.burst(V,0xffd25a,10);
  }
  onHurt(h,res){const p=this.G.player;if(res==='hit'&&this.alive&&!h.ally&&!h.proc&&h.kind!=='burn'&&h.kind!=='blast'&&h.kind!=='finisher'&&p)this.learn(categoria(p.rig?.current,h.kind));super.onHurt(h,res);}
  choose(d){if(this.memo&&!this.usado){const a=DEVOLVE[this.memo];return Object.assign(this.tmp||(this.tmp={}),a,{min:0,max:a.id==='m_flecha'?12:4.5,w:1});}return super.choose(d);}
  begin(a){
    if(a.id?.startsWith('m_')){const real=DEVOLVE[this.memo]||a;this.usado=true;this.seloT=Math.max(this.seloT,1.6);super.begin({...real,min:0,max:12});this.rig.setGlow(0x6a4a10);this.devolvendo=true;return;}
    super.begin(a);
  }
  cancelAttack(){super.cancelAttack();if(this.devolvendo){this.devolvendo=false;this.rig.setGlow(this.glow??null);}}
  sync(dt){
    super.sync(dt);const s=this.selo;if(!s)return;
    const tem=this.alive&&(this.memo&&!this.usado||this.devolvendo);this.seloT+=dt;
    if(!this.alive||!s.material.map||!tem&&this.seloT>2.6){s.visible=false;return;}
    // nasce grande, assenta, e fica pequeno enquanto o golpe estiver guardado
    const k=this.seloT<.18?1+.5*(1-this.seloT/.18):this.seloT<1.6?1:.72;s.visible=this.cond<.4;s.scale.set(2.5*k,.625*k,1);s.position.set(this.pos.x,this.pos.y+this.height+1.05,this.pos.z);
  }
  die(h){this.selo.visible=false;super.die(h);}
  dispose(){if(this.disposed)return;this.G.scene.remove(this.selo);this.selo.material.map?.dispose();this.selo.material.dispose();super.dispose();}
}
ENEMY_CLASSES.incensario=Incensario;ENEMY_CLASSES.guarda=Guarda;
