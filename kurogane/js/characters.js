// Rig dos personagens: mistura de poses, marcha com pés plantados, cinemática inversa, tecido, cabelo e rastro da lâmina.
// 1 SkinnedMesh por personagem (1 draw call + 1 de sombra) e, durante golpes, 1 faixa de rastro.
import * as THREE from 'three';
import {clamp,damp,smooth,angleDelta} from './util.js';
import {getModel} from './char_models.js';
import {charMaterial} from './char_mat.js';
import {animeMaterial,outlineMaterial} from './char_anime.js';
import {faceControl} from './char_head.js';
import {FLAME} from './char_yokai.js';
import {touchTex} from './char_asset.js';
import {B,AD,GRIP} from './char_parts.js';
import {N,I,mixPose,wq,makeTrack,compile,sample,timeOf} from './char_anim.js';
import {SETS} from './char_moves.js';
import {createTrail} from './char_trail.js';
import {createArms} from './char_arms.js';
import {createCape} from './char_cape.js';
import {createMocap} from './mocap.js';
import {makeProp} from './mocap_props.js';
import {createRagdoll} from './mocap_fis.js';
const V=THREE.Vector3,Q=THREE.Quaternion,PI=Math.PI,TAU=PI*2;
const v1=new V(),v2=new V(),v3=new V(),v4=new V(),v5=new V(),e1=new THREE.Euler(),q1=new Q(),q2=new Q(),q3=new Q(),m1=new THREE.Matrix4(),X=new V(),Y=new V(),Z=new V(),ONE=new V(1,1,1),ZERO=new V(1e-5,1e-5,1e-5),IDM=new THREE.Matrix4();
const tmpA=new Float32Array(N),tmpB=new Float32Array(N),tmpC=new Float32Array(N);
const euler=(p,i,out,order='YXZ')=>out.setFromEuler(e1.set(p[i],p[i+1],p[i+2],order));
// base com eixo principal p (exato) e secundário s
const basis=(p,s,out)=>{Y.copy(p).normalize();Z.copy(s).addScaledVector(Y,-Y.dot(s));if(Z.lengthSq()<1e-7)Z.set(Y.y,-Y.x,.01).addScaledVector(Y,-.01*Y.z);Z.normalize();X.crossVectors(Y,Z);return out.setFromRotationMatrix(m1.makeBasis(X,Y,Z));};
const restArm=[1,-1].map(s=>basis(new V(s*AD[0],AD[1],0),new V(0,0,1),new Q()).invert());
const restLeg=basis(new V(0,-1,0),new V(0,0,1),new Q()).invert();
const gripBasis=[1,-1].map(s=>basis(new V(0,0,1),new V(s*AD[0],AD[1],0),new Q()).invert());
const GR=[1,-1].map(s=>new V((s*AD[0])*GRIP[0]+s*AD[1]*GRIP[1],AD[1]*GRIP[0]-AD[0]*GRIP[1],0));
const NAMES={light1:.5,light2:.5,light3:.62,heavy:.8,charge:.6,parry:.35,dodge:.45,hurt:.4,knock:1.7,death:1.8,shoot:.5,heal:1.1,finisher:1.2,stagger:1.6,bow_draw:.5,thrust:.8,sweep:.9,yari1:.5,yari2:.5,yari3:.75,yari_heavy:.95,light4:.55,light5:.8,light1b:.5,light2b:.5,light3b:.5,k_trip:.62,k_launch:.62,k_spin:1,k_cross:.6,k_dash:.6,k_back:.55,k_wall:.6,riposte:.5,heavy2:.85,yari4:.5,yari5:.75,yari1b:.5,yari2b:.6,y_trip:.65,y_vault:.8,y_spin:1,y_retreat:.7,y_dash:.6,y_back:.6,y_wall:.6,hurt_l:.4,hurt_r:.4,hurt_gut:.45,hurt_head:.45,hurt_low:.45,launch:1.7,trip:1.5,crumple:1.6,wallhit:1.1,block_hit:.3,guard_break:.9,fin1:1.9,fin2:1.9,fin3:1.9,fin1_v:1.9,fin2_v:1.9,fin3_v:1.9,atk_a:.9,atk_b:.9,atk_c:1,taunt:1.4,circle:2.2,bow_greet:1.6,sweep_floor:2.2,train1:1.6,train2:1.4,cheer:1.1,down:.9,slam:1.1,jumpslam:1.4,roar:1.5,kneel:.7,sit:.9,rise:.9};
let QBOW=wq([0,1,.0],[0,0,1],new Q()),QBOWI=wq([.12,.86,.42],[0,-.42,.9],new Q());

// mola criticamente amortecida: posição e velocidade contínuas
const spr=()=>({x:0,v:0});const sd=(s,to,w,dt)=>{const k=Math.exp(-w*dt),d=s.x-to,t=(s.v+w*d)*dt;s.x=to+(d+t)*k;s.v=(s.v-w*t)*k;return s.x;};
// direção do empurrão no tronco por reação (x: inclina, y: gira, z: tomba)
const HIT={hurt:[-.5,.2,0],hurt_l:[-.15,-.6,-.3],hurt_r:[-.15,.6,.3],hurt_gut:[.6,.1,0],hurt_head:[-.7,.15,0],hurt_low:[.25,.2,.45],block_hit:[-.3,.1,0],stagger:[-.4,.3,.15],guard_break:[-.6,.35,.2]};
const QUIET=new Set(['sit','rise','senta','levanta','kneel','heal','death','hurt','dodge','knock','bow_draw','shoot','roar','bow_greet','cheer','sweep_floor','down','hurt_l','hurt_r','hurt_gut','hurt_head','hurt_low','launch','trip','crumple','wallhit','taunt']);
// aquece a variante com descarte (dissolução) uma vez por cena, fora da luta
const warmed=new WeakMap();function warmCut(G,geo){const w=G.world;if(!w||warmed.has(w))return;warmed.set(w,1);const g=new THREE.BufferGeometry();for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);g.setIndex([0,0,0]);const m=charMaterial();m.kuroCut=true;const b=new THREE.Bone(),me=new THREE.SkinnedMesh(g,m);me.bind(new THREE.Skeleton([b],[new THREE.Matrix4()]),new THREE.Matrix4());me.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e4);me.frustumCulled=false;me.receiveShadow=true;let n=0;me.onAfterRender=()=>{if(++n===2)queueMicrotask(()=>{G.scene.remove(me);me.skeleton.dispose();m.dispose();});};G.scene.add(me);}
// idem para a passagem dos yokais (transparência): compila sob a tela de carregamento, não na primeira morte
const warmedG=new WeakMap();function warmGhost(G,geo,yk){const w=G.world;if(!w)return;let s=warmedG.get(w);if(!s)warmedG.set(w,s=new Set());const k=yk.alma?2:1;if(s.has(k))return;s.add(k);
  const g=new THREE.BufferGeometry();for(const a in geo.attributes)g.setAttribute(a,geo.attributes[a]);g.setIndex([0,0,0]);const m=animeMaterial(touchTex,yk);m.transparent=true;m.alphaToCoverage=false;const b=new THREE.Bone(),sk=new THREE.Skeleton([b],[new THREE.Matrix4()]),me=new THREE.SkinnedMesh(g,m);me.bind(sk,new THREE.Matrix4());me.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e4);me.frustumCulled=false;me.receiveShadow=true;
  const dm=m.userData.depth(),dp=new THREE.SkinnedMesh(g,dm);dp.bind(sk,new THREE.Matrix4());dp.boundingSphere=me.boundingSphere;dp.frustumCulled=false;dp.renderOrder=-3;me.add(dp);
  m.userData.U.uLineMap={value:null};const lm=outlineMaterial(m.userData.U,yk);lm.transparent=true;const ln=new THREE.SkinnedMesh(g,lm);ln.bind(sk,new THREE.Matrix4());ln.boundingSphere=me.boundingSphere;ln.frustumCulled=false;ln.renderOrder=-1;me.add(ln);
  let n=0;me.onAfterRender=()=>{if(++n===2)queueMicrotask(()=>{G.scene.remove(me);sk.dispose();m.dispose();dm.dispose();lm.dispose();});};G.scene.add(me);}
export function createCharacter(G,kind,opt={}){
  const isRen=kind==='ren',can=isRen||kind==='aluno';const loadout={main:can?opt.weapon&&opt.weapon!=='none'?opt.weapon:isRen?null:'katana':null,arco:isRen?opt.bow||null:null,armor:isRen?opt.armor||null:null};if(loadout.main?.slot==='arco'){loadout.arco=loadout.main;loadout.main=null;}
  // opt.skin: corpo de outro (o aluno que assume a porta) com o comportamento de Ren; a bainha das costas vem de Ren
  const model=()=>{const m=getModel(opt.skin||kind,opt.variant|0,can?loadout:null);return opt.skin&&!m.sheath?Object.assign({},m,{sheath:getModel('ren',0,loadout).sheath}):m;};
  let M=model();const J=M.J,nb=J.length,S=(M.scale||1)*(opt.scale||1)*(opt.elite?1.07:1);
  const root=new THREE.Group();root.name=kind;// yokai: o mesmo modelo com o material de fantasma; opt.alma = o homem libertado (translúcido de luz, sem pele morta)
  const yk=M.anime?M.yokai||(opt.alma?{alma:1,knee:.55,hem:0}:null):null;
  const mat=M.anime?animeMaterial(touchTex,yk):charMaterial(),U=mat.userData.U;
  if(yk)U.uYkF.value.setRGB(...(opt.alma?FLAME.fria:opt.elite?FLAME.elite:yk.ember?FLAME.brasa:FLAME.fria));if(isRen){U.uRim.value=1.3;U.uLegRim.value=.35;}/* recorte mais forte no tronco (roupa escura sobre fundo escuro) e suave nas pernas */U.uSoft.value=M.smooth?1:0;
  const bones=[],inv=[];for(let i=0;i<nb;i++){const b=new THREE.Bone();b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;bones.push(b);inv.push(new THREE.Matrix4().makeTranslation(-J[i][0],-J[i][1],-J[i][2]));}
  const skel=new THREE.Skeleton(bones,inv),mesh=new THREE.SkinnedMesh(M.geo,mat);mesh.bindMode='detached';mesh.boundingSphere=new THREE.Sphere(new V(0,.95,0),2.3);mesh.bind(skel,IDM);mesh.scale.setScalar(S);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  // contorno do estilo anime: filho da malha, mesmo esqueleto (os ossos são calculados uma vez só)
  let line=null;if(M.anime){U.uLineMap={value:null};const lm=outlineMaterial(U,yk);line=new THREE.SkinnedMesh(M.low,lm);line.bindMode='detached';line.bind(skel,IDM);line.boundingSphere=mesh.boundingSphere;line.userData.cast0=false;line.userData.outline=true;if(G.settings?.cameraMode==='iso30'&&G.quality!=='alta'&&G.world&&G.world.kind!=='sanctuary')line.layers.set(31);mesh.add(line);}
  const face=M.anime?faceControl(mat):null;
  // passagem: liga a transparência (e o passe de profundidade) só enquanto o yokai se desfaz ou surge
  let rel=0,app=1,ghosting=false,pre=null;
  const ghost=()=>{const on=!!yk&&(!!opt.alma||rel>0||dis>0||app<1);if(on){mesh.castShadow=!opt.alma&&Math.max(rel,dis)<.4&&app>.6;}if(on===ghosting)return;ghosting=on;
    mat.transparent=on;mat.alphaToCoverage=!on;mat.needsUpdate=true;mesh.renderOrder=on?-2:0;
    if(on&&!pre){pre=new THREE.SkinnedMesh(mesh.geometry,mat.userData.depth());pre.bindMode='detached';pre.bind(skel,IDM);pre.boundingSphere=mesh.boundingSphere;pre.renderOrder=-3;pre.userData.cast0=false;mesh.add(pre);}
    if(pre)pre.visible=on;if(line){line.material.transparent=on;line.material.needsUpdate=true;line.renderOrder=on?-1:0;}};
  // estado
  const clsOf=()=>opt.weapon==='none'?'none':{katana:'blade',yari:'spear',club:kind==='goro'?'giant':'club',bow:'bow',staff:'staff',none:'none'}[M.weapon];const pickSet=()=>SETS['K_'+kind]||SETS[M.set||cls];let cls=clsOf(),SET=pickSet(),drawn=!isRen,tint=M.glow;
  const P=new Q(),jp=[],jq=[];for(let i=0;i<nb;i++){jp.push(new V(...J[i]));jq.push(new Q());}
  const cur=new Float32Array(SET._idle),clipP=new Float32Array(N),off=new Float32Array(N),offV=new Float32Array(N),curV=new Float32Array(N),Aprev=new Float32Array(SET._idle),track=makeTrack();let tr=false,ow=24;
  const sX=spr(),sZ=spr(),sGuard=spr(),sAim=spr(),sBow=spr(),sTurn=spr(),sBody=spr(),sLegs=spr(),sYaw=spr(),sPit=spr(),sLean=spr(),sStk=spr(),sRoll=spr(),sDrop=spr();let lookT=null,autoT=null,scanT=Math.random()*.3,moving0=false;
  let vx=0,vz=0,svx=0,svz=0,phase=Math.random(),t=Math.random()*9,armed=can&&isRen?0:1,armT=0,guard=0,guardOn=false,aim=0,aimOn=false,aimPitch=0,speedU=0,bodyYaw=0;
  const LOD_DT=.1,CUT={baixa:42,media:55,alta:70};
  let actW=0,trN=null,trU=0,gSide=1,toolH=false,actName=null,actT=0,actR=1,gest=null,gT=0,gD=1,held=null,clip=null,ct=0,cdur=1,chit=.45,loopO=false,lastYaw=null,turn=0,seen=false,acc=0,opacity=1,dis=0,flashV=0,trailOn=false,trailAuto=false,low=false,disposed=false,bowW=0;
  const wpP=new V(),wpQ=new Q(),wM=new THREE.Matrix4(),iM=new THREE.Matrix4(),rootQ=new Q(),lastPos=new V(),vel=new V();
  const feet=[1,-1].map(s=>({s,w:new V(),yaw:0,from:new V(),fy:0,t:1,init:false,sw:false,free:false,gaitS:false,last:-1,fresh:true,want:0,gm:false,tx:0,tz:0,ty:0,dx:0,dz:0,dy:0,t0:0,d:.2,p0:0,pit:0,g:0,l:new V(),lyaw:0,pitch:0,o:new V(),ov:new V(),oy:0,op:0,prev:new V(),py:0,pp:0}));
  const thL=J[B.shL],L1=Math.hypot(J[B.thL][0]-thL[0],J[B.thL][1]-thL[1],J[B.thL][2]-thL[2]),L2=Math.hypot(J[B.ftL][0]-thL[0],J[B.ftL][1]-thL[1],J[B.ftL][2]-thL[2]),A1=.285*J.al,A2=.255*J.al;
  let trail=null,painT=0,deadT=0;const faceClear=isRen;
  // a capa tem os mesmos ossos em qualquer armadura, então vale para a troca de equipamento
  const cape=M.cape?createCape(J,M.cape,S):null,capeCtx=cape?{jp,jq,wM,iM,rootQ,setBone:null,skirt:null,t:0,speed:0,storm:false,lying:false}:null;
  const arms=createArms(kind,M,opt);
  const moc=createMocap(kind,opt.variant|0,M,J),mocC={},rag=createRagdoll(J,S),ragDir=new V(),ragQ=new Q();let ragWant=false;const wpD=new THREE.Matrix4(),oldA=new THREE.Matrix4(),oldB=new THREE.Matrix4(),wpDq=new Q();
  const sk=M.skirt,ns=sk?sk.n*sk.rows:0,skP=[],skV=[];if(sk){for(let i=0;i<ns;i++){skP.push(new V());skV.push(new V());}}
  const r0w=.17,skL1=sk?Math.hypot(sk.r[0]-r0w,1.0-sk.y[0]):0,skL2=sk&&sk.rows>1?Math.hypot(sk.r[1]-sk.r[0],sk.y[0]-sk.y[1]):0;let skInit=false;const skirtState=sk?{p:skP,n:sk.n,rows:sk.rows}:null;
  const chains=M.chains.map(c=>{const o={...c,p:[],o:[],len:[],rd:[]};for(let k=0;k<c.n;k++){o.p.push(new V());o.o.push(new V());if(k){const a=J[c.first+k-1],b=J[c.first+k];o.len.push(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));o.rd.push(new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize());}else o.len.push(0);}return o;});let chInit=false;
  if(opt.elite){if(yk)U.uGlow.value.set(.7,.12,1,.20);else U.uGlow.value.set(1,.42,.12,.16);}const glow0=U.uGlow.value.clone();
  const combat=()=>{armT=5;};
  const rig={root,mesh,kind,scale:S,current:null,U,
    play(name,o={}){let c=SET[name]||SETS.blade[name];if(!c||!c.K)return;if(name==='death'&&kind!=='goro'){ragWant=true;}else{ragWant=false;rag.stop();}clip=c;rig.current=name;ct=0;cdur=o.dur||NAMES[name]||.6;chit=clamp(o.hit??(c.hitFast?.18:.45),.02,.98);loopO=!!o.loop;compile(track,c,cdur,chit);tr=!o.instant;if(o.instant){off.fill(0);offV.fill(0);}ow=clamp(1.9/((o.fade??.08)+.012),9,34);if(c.trail)ow=Math.max(ow,Math.min(38,5/Math.max(.08,timeOf(track,.8))));
      if(!QUIET.has(name)&&!c.empty&&!c.tool)combat();if(HIT[name]){painT=.55;const h=HIT[name],k=name==='block_hit'?1:name==='stagger'||name==='guard_break'?3:2;moc.react(h,k);
        // o pano leva o tranco: saia e mechas seguem para onde o golpe empurra
        v1.set(h[1],.25,-Math.abs(h[0])-.3).multiplyScalar(.5*k);for(const q of skV)q.add(v1);v1.applyQuaternion(rootQ).multiplyScalar(.014*S*k);for(const c of chains)for(let i=1;i<c.n;i++)c.p[i].add(v1);}actName=null;if(name==='bow_draw'||name==='shoot')armT=Math.min(armT,0);if(name==='sit'||c.empty||c.tool)armT=0;trailAuto=!!c.trail;if(trail&&trailAuto)trail.reset();},
    stop(){actName=null;if(clip)endClip(clip.hold?11:16);},setLook(v){lookT=v||null;},setArmor(g){if(!isRen||g===loadout.armor||(g&&g.id===loadout.armor?.id))return;loadout.armor=g||null;swap();},
    locomotion(x,z){vx=x||0;vz=z||0;},
    // moradores: atividade capturada (fase e ritmo próprios), gesto curto por cima e objeto na mão
    vida(n,o={}){if(clip&&rig.current!=='bow_greet')endClip(11);actName=n||null;actT=o.t0||0;actR=o.rate||1;},
    gesto(n,dur){gest=n||null;gT=0;gD=dur||2;gSide=Math.random()<.5?-1:1;},segura(k){held=k||null;},get dezHz(){return lod;},
    passo(n,u){trN=n||null;trU=u||0;},get fase(){return moc.phase;},get escala(){return moc.perna*S;},get gesture(){return gest;},
    // atividade em casa: 'varrer','plantar','cavar','carregar','conversar','sentar','treinar' (null encerra)
    activity(n){if(n==='varrer'){rig.play('sweep_floor',{dur:1.8,loop:true});return;}if(n==='sentar'){rig.play('sit',{dur:2,loop:true});return;}if(n==='treinar'){rig.play('train1',{dur:2.6,loop:true});return;}if(n==='preso'){rig.play('sit',{dur:2,loop:true});actName=n;return;}if(clip&&rig.current!=='bow_greet')endClip(11);actName=n||null;},setGuard(b){guardOn=!!b;if(b)combat();},setAim(b,p=0){aimOn=!!b;aimPitch=p||0;if(b)armT=0;},
    setArmed(b){armT=b?5:0;drawn=!!b;},setCombat(b){if(b)combat();},
    // troca de equipamento: objetos de home_data (Ren) ou 'katana'|'yari'|'yumi' (aluno)
    setWeapon(w){if(!can||w===loadout.main||(w&&w.id&&w.id===loadout.main?.id))return;if(w&&w.slot==='arco')return rig.setBow(w);loadout.main=w||null;swap();},setBow(w){if(!isRen||w===loadout.arco||(w&&w.id===loadout.arco?.id))return;loadout.arco=w||null;swap();},get weapon(){return loadout.main;},
    flash(c=0xffffff){painT=Math.max(painT,.3);cc.set(c);U.uFlash.value.set(cc.r,cc.g,cc.b,1);flashV=1;},setGlow(c){if(c==null)U.uGlow.value.copy(glow0);else{cc.set(c);U.uGlow.value.set(cc.r,cc.g,cc.b,.75);}},
    trail(b){trailOn=!!b;},setOpacity(v){opacity=clamp(v);U.uOp.value=opacity;mesh.visible=opacity>.01;mat.kuroCut=opacity<.995||(!yk&&dis>.001);mesh.castShadow=opacity>.5&&dis<.4;},setDissolve(v){dis=clamp(v);U.uDis.value=dis;mat.kuroCut=opacity<.995||(!yk&&dis>.001);ghost();mesh.castShadow=opacity>.5&&dis<.4;mesh.visible=dis<.99&&opacity>.01;},setEmber(v){U.uEmb.value=v;},
    // yokai: 1 = ainda névoa, 0 = inteiro · release: o corpo vira luz e a armadura fica vazia · crack: máscara rachando
    get yokai(){return !!yk;},get flame(){return U.uYkF?.value;},condense(v){if(yk)U.uYk.value.z=clamp(v);},release(v){if(yk){rel=clamp(v);U.uYk.value.y=rel;ghost();}},appear(v){if(yk){app=clamp(v);U.uGh.value.x=app;ghost();}},crack(v){if(yk)U.uYk.value.w=clamp(v,0,2);},
    // a máscara (vértices marcados) vira duas metades soltas, na pose em que está na tela; crack(2) esconde a original
    maskPieces(){const g=mesh.geometry,a=g.attributes.ayk,t=g.userData.tex;if(!a||!t)return[];const ix=g.index.array,P=g.attributes.position,UV=g.attributes.uv,C=g.attributes.color,half=[[[],[],[]],[[],[],[]]],v=new V();
      m1.multiplyMatrices(bones[B.head].matrixWorld,skel.boneInverses[B.head]).premultiply(mesh.matrixWorld);
      for(let i=0;i<ix.length;i+=3){if(a.getX(ix[i])!==5||a.getX(ix[i+1])!==5||a.getX(ix[i+2])!==5)continue;const h=half[P.getX(ix[i])+P.getX(ix[i+1])+P.getX(ix[i+2])>0?1:0];
        for(let k=0;k<3;k++){const n=ix[i+k];v.fromBufferAttribute(P,n).applyMatrix4(m1);h[0].push(v.x,v.y,v.z);h[1].push(UV.getX(n),UV.getY(n));h[2].push(C.getX(n),C.getY(n),C.getZ(n));}}
      return half.filter(h=>h[0].length).map(h=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(h[0],3));q.setAttribute('uv',new THREE.Float32BufferAttribute(h[1],2));q.setAttribute('color',new THREE.Float32BufferAttribute(h[2],3));q.computeVertexNormals();q.computeBoundingBox();const c=q.boundingBox.getCenter(new V());q.translate(-c.x,-c.y,-c.z);
        const o=new THREE.Mesh(q,new THREE.MeshLambertMaterial({map:M.yokai?.mask===5?null:t.map,vertexColors:true,side:THREE.DoubleSide,emissive:0x55637e}));o.position.copy(c);o.scale.setScalar(1.18);return o;});},
    tip(o){return o.set(0,M.weapon==='bow'?.3:M.tip||.2,0).applyQuaternion(wpQ).add(wpP).applyMatrix4(wM);},base(o){return o.set(0,M.base||.05,0).applyQuaternion(wpQ).add(wpP).applyMatrix4(wM);},
    bonePos(n,o){return o.copy(jp[B[n]]).applyMatrix4(wM);},moc,rag,
    update,dispose(){if(disposed)return;disposed=true;rag.stop();root.remove(mesh);root.parent?.remove(root);mat.dispose();line?.material.dispose();pre?.material.dispose();skel.dispose();trail?.dispose();}};
  const endClip=w=>{clip=null;rig.current=null;trailAuto=false;tr=true;ow=w;};
  let hm=0;const setGeo=()=>{const v=M.hands&&M.hands[hm];mesh.geometry=v?(low?v.low:v.geo):low?M.low:M.geo;if(line)line.geometry=v?v.low:M.low;if(pre)pre.geometry=mesh.geometry;};
  const swap=()=>{M=model();cls=clsOf();SET=pickSet();endClip(11);setGeo();mainGlow();trail?.dispose();trail=null;};const mainGlow=()=>{const g=loadout.main?.look?.glow;tint=g?new THREE.Color(g):null;};
  const cc=new THREE.Color();
  function setBone(i){bones[i].matrixWorld.compose(jp[i],jq[i],ONE);}
  // filho rígido: posição do osso i a partir do pai p
  const fk=(i,p)=>jp[i].set(J[i][0]-J[p][0],J[i][1]-J[p][1],J[i][2]-J[p][2]).applyQuaternion(jq[p]).add(jp[p]);
  // IK de dois ossos: raiz a, alvo b (modificado se fora do alcance), polo
  function ik(a,b,l1,l2,pole,mid,soft,from=.86){v1.subVectors(b,a);let d=v1.length();const mx=(l1+l2)*.9985;if(soft){const da=mx*from,r=mx-da;if(d>da){const e=da+r*(1-Math.exp(-(d-da)/r));b.copy(a).addScaledVector(v1,e/d);v1.multiplyScalar(e/d);d=e;}}if(d>mx){b.copy(a).addScaledVector(v1,mx/d);d=mx;v1.setLength(d);}const mn=Math.abs(l1-l2)+.06;if(d<mn){if(d<1e-4)v1.set(0,-1,0);v1.setLength(mn);d=mn;}
    v1.divideScalar(d);const c=(l1*l1+d*d-l2*l2)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-c*c));v2.copy(pole).addScaledVector(v1,-pole.dot(v1));if(v2.lengthSq()<1e-6)v2.set(.01,0,1);v2.normalize();mid.copy(a).addScaledVector(v1,c).addScaledVector(v2,h);}
  let stk=0;const lagP=[new V(),new V()],lagV=[new V(),new V()],lagOk=[false,false],goal=new V(),fE=new V(),fH2=new V(),qA=new Q(),qB=new Q(),qC=new Q(),qD=new Q(),pole=new V(),hand=new V(),elbow=new V(),fdir=new V(),gax=new V();
  function solveArm(si,p,armedW,dt){// si 0=esq 1=dir
    const s=si?-1:1,cl=si?B.clR:B.clL,ua=si?B.uaR:B.uaL,fa=si?B.faR:B.faL,ha=si?B.haR:B.haL;
    const wrist=si?tgR:tgL,holds=si?holdR:holdL,eo=p[si?I.eR:I.eL];
    // clavícula acompanha a elevação
    jq[cl].copy(jq[B.chest]);fk(cl,B.chest);fk(ua,cl);v3.subVectors(wrist,jp[ua]);const el=clamp((v3.y/(A1+A2)+.40+.15*stk)*.62,0,1),fw=clamp(v3.dot(v4.set(0,0,1).applyQuaternion(jq[B.chest]))/(A1+A2),0,1);
    q1.setFromEuler(e1.set(0,-s*fw*.28,s*el*.42));jq[cl].multiply(q1);fk(ua,cl);
    pole.set(s*(.26+eo*1.05+stk*.29),-1+eo*.68,-.62+eo*.14+stk*.17).applyQuaternion(jq[B.chest]);
    const it=holds>0?3:1;const wf=arms.w[si];goal.copy(wrist);
    // braço livre: o alvo do punho e a direção do cotovelo vêm da cinemática direta, com peso contínuo
    if(wf>.001){arms.pose(si,jq[B.chest]);jq[cl].slerp(arms.qc,wf);fk(ua,cl);
      fE.set(J[fa][0]-J[ua][0],J[fa][1]-J[ua][1],J[fa][2]-J[ua][2]).applyQuaternion(arms.qu);fH2.set(J[ha][0]-J[fa][0],J[ha][1]-J[fa][1],J[ha][2]-J[fa][2]).applyQuaternion(arms.qf).add(fE);
      v4.copy(fH2).normalize();fE.addScaledVector(v4,-fE.dot(v4)).normalize();goal.lerp(fH2.add(jp[ua]),wf);{const L=lagP[si],V0=lagV[si];if(!seen||!lagOk[si]){L.copy(jp[ua]);V0.set(0,0,0);lagOk[si]=true;}else if(dt>0){const w=16,q=Math.exp(-w*dt);v3.subVectors(L,jp[ua]);v4.copy(V0).addScaledVector(v3,w).multiplyScalar(dt);L.copy(v3).add(v4).multiplyScalar(q).add(jp[ua]);V0.addScaledVector(v4,-w).multiplyScalar(q);}
      goal.addScaledVector(v3.subVectors(L,jp[ua]),wf*arms.brake);}pole.normalize().lerp(fE,wf);}
    fdir.subVectors(goal,jp[ua]).normalize();
    // mão perto da linha do polo (atrás das costas): abre o cotovelo aos poucos, sem virar de estalo
    {const k=smooth(.55,.98,pole.dot(fdir)/pole.length());if(k>0&&stk<1)pole.addScaledVector(v4.set(s,.1,0).applyQuaternion(jq[B.chest]),k*1.5*(1-stk));}
    for(let k=0;k<it;k++){hand.copy(goal);
      if(holds>0){gax.set(0,1,0).applyQuaternion(si?wtQ:(holdBow>0?bowQ:wtQ));/* eixo do cabo */v3.copy(fdir).addScaledVector(gax,-fdir.dot(gax));{const k=.45*(1-smooth(.0,.30,v3.lengthSq()));if(k>0)v3.addScaledVector(v4.set(0,-.2,1).applyQuaternion(jq[B.chest]),k).addScaledVector(gax,-v3.dot(gax));}basis(gax,v3,q2).multiply(gripBasis[si]);v5.copy(GR[si]).applyQuaternion(q2);hand.addScaledVector(v5,-holds);}
      ik(jp[ua],hand,A1,A2,pole,elbow,1,.86+.138*wf);fdir.subVectors(hand,elbow).normalize();}
    v3.subVectors(elbow,jp[ua]).normalize();v4.copy(pole).negate();basis(v3,v5.copy(pole).multiplyScalar(-1),jq[ua]);
    // referência secundária: frente do peito perpendicular
    v5.set(0,0,1).applyQuaternion(jq[B.chest]);const secU=v5;basis(v3,secU,jq[ua]);jq[ua].multiply(restArm[si]);
    jp[fa].copy(elbow);if(holds>0)v4.copy(gax).lerp(v5.set(0,0,1).applyQuaternion(jq[ua]),.5);else v4.set(0,0,1).applyQuaternion(jq[ua]);basis(fdir,v4,jq[fa]);jq[fa].multiply(restArm[si]);
    jp[ha].copy(hand);jq[ha].copy(jq[fa]);if(holds>0)jq[ha].slerp(q2,holds);else{q1.setFromEuler(e1.set(0,0,-s*.12));jq[ha].multiply(q1);}
    if(wf>.001){// mesma direção, só a torção (e o punho, no referencial do antebraço) passa da IK para a direta
      v1.set(J[fa][0]-J[ua][0],J[fa][1]-J[ua][1],J[fa][2]-J[ua][2]).applyQuaternion(arms.qu).normalize();qA.setFromUnitVectors(v1,v2.subVectors(elbow,jp[ua]).normalize()).multiply(arms.qu);
      v1.set(J[ha][0]-J[fa][0],J[ha][1]-J[fa][1],J[ha][2]-J[fa][2]).applyQuaternion(arms.qf).normalize();qB.setFromUnitVectors(v1,v2.subVectors(hand,elbow).normalize()).multiply(arms.qf);
      qC.copy(jq[fa]).invert().multiply(jq[ha]);qD.copy(arms.qf).invert().multiply(arms.qh);qC.slerp(qD,wf);
      jq[ua].slerp(qA,wf);jq[fa].slerp(qB,wf);jq[ha].copy(jq[fa]).multiply(qC);}
    setBone(cl);setBone(ua);setBone(fa);setBone(ha);}
  const XYZ=['x','y','z'],hL=new V(),hLv=new V(),fH=new V(),fV=new V(),tgR=new V(),tgL=new V(),wtQ=new Q(),wtP=new V(),bowQ=new Q(),bowP=new V();let holdR=0,holdL=0,holdBow=0;
  const chestPt=(x,y,z,o)=>o.set(x-J[B.chest][0],y-J[B.chest][1],z-J[B.chest][2]).applyQuaternion(jq[B.chest]).add(jp[B.chest]);

  function update(dt){
    if(disposed||!mesh.visible&&opacity<=.01)return;dt=Math.min(dt||0,.05);
    // nível de detalhe
    root.updateWorldMatrix(true,false);const cp=G.camera?.position;let far=0;if(cp){v1.setFromMatrixPosition(root.matrixWorld);far=v1.distanceTo(cp)/S;const lw=far>(M.anime?14:G.quality==='alta'?20:G.quality==='baixa'?9:13)+(low?-1.2:1.2);if(lw!==low){low=lw;setGeo();}}
    // LOD de animação: a névoa cobre depois de ~28 m (G.lodFar) e nada anima além do corte (G.viewCut)
    const real=far*S;if(seen&&!rag.on&&!ragWant&&real>(G.viewCut||CUT[G.quality]||55)){fora=true;return;}
    if(fora){fora=false;seen=false;lod=false;}
    const longe=seen&&!rag.on&&!ragWant&&real>(G.lodFar||28)+(isRen?0:5)+(lod?-1.5:0);
    if(longe!==lod){lod=longe;acc=0;if(longe){lodInit();lodT=LOD_DT;}else{chInit=skInit=false;cape?.reset();}}
    if(longe){lodT+=dt;if(lodT<LOD_DT){lodMix(lodT/LOD_DT);return;}dt=Math.min(lodT,.14);lodT=0;}else{acc+=dt;dt=Math.min(acc,.066);acc=0;}t+=dt;
    if(line){// largura acompanha a distância (traço fino na tela); some além de ~14 m; na 'baixa' só o Ren e o alvo
      line.visible=(opt.alma||(dis<.01&&rel<.01&&app>.99))&&real<14&&opacity>.99&&(G.quality!=='baixa'||isRen||G.cam?.target?.rig===rig);
      line.material.userData.W.value=clamp(real*.00072,.0009,.0042)*(kind==='goro'?1.8:opt.alma?2.4:1)*(1-clamp((real-12)/2))/S;}
    if(face){// expressões: piscar, atenção em luta, esforço no golpe, dor, sorriso e fala no diálogo
      painT=Math.max(0,painT-dt);
      const sp=G.speech,pl=G.player,now=performance.now(),talk=!!sp&&now<sp.until&&(isRen?sp.who==='ren':kind==='monge'?sp.who.includes('tae'):kind==='aluno'&&(opt.variant&3)===3&&sp.who==='chiyo');
      const near=(kind==='monge'||kind==='aluno')&&!clip&&!!pl&&pl.pos.distanceTo(root.position)<2.6;
      // golpe final e grito: cara de esforço; morte: dor no instante do golpe e depois olhos fechados
      const morto=ragWant||rag.on;deadT=morto?deadT+dt:0;const forca=!!clip&&(rig.current==='finisher'||rig.current==='roar');
      face({combat:forca||(isRen?!!clip?.trail||guardOn||aim>.3:armT>0||guardOn),strike:forca||(!!clip?.trail&&!clip.hold),pain:!forca&&(painT>0||(morto&&deadT<.6)),smile:near&&!talk&&!morto,talk:talk&&!morto,closed:dis>.01||deadT>=.6},now*.001,dt);}
    mesh.updateMatrix();wM.multiplyMatrices(root.matrixWorld,mesh.matrix);iM.copy(wM).invert();rootQ.setFromRotationMatrix(m1.extractRotation(root.matrixWorld));
    v1.setFromMatrixPosition(wM);if(!seen||v1.distanceToSquared(lastPos)>9){lastPos.copy(v1);chInit=skInit=false;cape?.reset();for(const f of feet)f.init=false;moc.reset();}if(dt>0){v2.subVectors(v1,lastPos).divideScalar(dt);vel.lerp(v2,1-Math.exp(-18*dt));}lastPos.copy(v1);
    const yaw=Math.atan2(root.matrixWorld.elements[8],root.matrixWorld.elements[10]);if(lastYaw===null)lastYaw=yaw;const yr=dt?angleDelta(lastYaw,yaw)/dt:0;lastYaw=yaw;turn=sd(sTurn,clamp(yr,-6,6),13,dt);
    // a queda parte da pose que está na tela (antes de qualquer cálculo deste quadro)
    if(ragWant&&seen){ragWant=false;const s=Math.sin(yaw),c=Math.cos(yaw),k=(Math.random()-.5)*1.6,f=2.2+Math.random()*1.2;ragDir.set(-s*f+c*k,.7,-c*f-s*k);rag.start(jp,jq,wM,ragDir,wpP,wpQ,M.tip||.7);}
    // relógio do clipe (em segundos; tangentes contínuas até no instante do golpe). O quadril vai um pouco à frente das mãos.
    let u=0;if(clip){ct+=dt;let q=ct;if(clip.loop&&(clip.hold||loopO)){const a=timeOf(track,clip.loop[0]),L=timeOf(track,clip.loop[1])-a;if(q>a){let k=(q-a)/L%2;if(k>1)k=2-k;q=a+k*k*(3-2*k)*L;}}
      else if(ct>=cdur){if(clip.cycle||loopO&&!clip.hold){ct-=cdur;q=ct;trail?.reset();}else if(clip.hold||loopO)q=cdur;else endClip(13);}
      if(clip){u=q<track.hit?q/track.hit:1+(q-track.hit)/Math.max(1e-4,cdur-track.hit);const lead=clip.trail?Math.min(.046,track.hit*.15):clip.upper?0:Math.min(.020,cdur*.04);sample(track,q,clipP,9);sample(track,q+lead,clipP,0,6);sample(track,q+lead*.5,clipP,6,9);if(lead)sample(track,q-lead*.55,clipP,9,12);
        if(clip.tremble){const k=clip.tremble*smooth(.4,.8,u)*.006;clipP[I.R]+=Math.sin(t*37)*k;clipP[I.R+1]+=Math.sin(t*41)*k;clipP[I.s+2]+=Math.sin(t*31)*k*1.6;clipP[I.h]+=Math.sin(t*39)*k*.4;}}}
    // velocidades em unidades do modelo
    if(clip&&clip.legs==='gait'&&!vx&&!vz){const s=Math.sin(yaw),c=Math.cos(yaw);sd(sX,(vel.x*c-vel.z*s)/S,20,dt);sd(sZ,(vel.x*s+vel.z*c)/S,20,dt);}else{sd(sX,vx/S,19,dt);sd(sZ,vz/S,19,dt);}svx=sX.x;svz=sZ.x;const sp=Math.hypot(svx,svz);speedU=sp;
    const run=smooth(1.6,4.2,sp),mv=smooth(.12,.9,sp);armT=Math.max(0,armT-dt);
    const empty=clip&&clip.empty,tool=clip&&clip.tool?1:0;const needArm=isRen?armT>0||guardOn:!can||(drawn&&!empty&&!tool&&rig.current!=='sit');const wantBow=aimOn||(clip&&clip.bow);armed=can?(wantBow&&isRen?Math.max(0,armed-dt*6):needArm?Math.min(1,armed+dt*13):Math.max(0,armed-dt*1.9)):1;
    guard=clamp(sd(sGuard,guardOn?1:0,17,dt));aim=clamp(sd(sAim,aimOn?1:0,20,dt));bowW=clamp(sd(sBow,wantBow?1:0,24,dt));
    // ---- parte de cima: relaxado / armado / correndo
    const as=smooth(0,1,armed),A=tmpA;
    if(can){mixPose(A,SETS.relax,SET._idle,as);if(run>0||mv>0)mixPose(A,A,SET._run,as*Math.max(run,mv*.75));}else mixPose(A,SET._idle,SET._run,run);
    // marcha
    const freq=clamp(.78+.222*sp,.78,2.08)/Math.sqrt(S);const cyc=sp/freq/ (1);const sf=Math.min(.62,.70/Math.max(.1,cyc));if(sp>.35&&!moving0){const fx=svx/sp,fz=svz/sp,a=feet[0].l.x*fx+feet[0].l.z*fz,b=feet[1].l.x*fx+feet[1].l.z*fz;phase=a<b?sf:(sf+.5)%1;}moving0=sp>(moving0?.22:.35);if(moving0)phase=(phase+dt*freq)%1;
    let dir=sp>.05?Math.atan2(svx,svz):0,back=0;if(Math.abs(dir)>1.95){back=1;dir=angleDelta(PI,dir);}const twist=clamp(dir,-1.25,1.25)*mv;bodyYaw=sd(sBody,twist*.55,15,dt);
    const c1=Math.cos(TAU*phase),fz=back?-1:1,free=1-(isRen?as*.0:0);const c2=Math.cos(2*TAU*(phase-sf*.5));
    A[I.h+1]+=mv*((-.018-.045*run)+(run>.5?-1:1)*c2*(run>.5?.030*run:.013));A[I.h]+=mv*(1-run)*.018*Math.sin(TAU*phase);
    A[I.hr]+=.09*run*fz*mv+.02*mv*fz;A[I.hr+1]=A[I.hr+1]*(1-mv)+bodyYaw-c1*(.13+.12*run)*mv*fz;A[I.hr+2]+=mv*(.035*Math.sin(TAU*phase));
    A[I.s]+=mv*fz*(.07+.19*run);A[I.s+1]=A[I.s+1]*(1-mv*.8)-bodyYaw*.8+c1*(.22+.20*run)*mv*fz;A[I.s+2]+=-mv*.03*Math.sin(TAU*phase);A[I.n]+=.04*run;A[I.n+1]+=clamp(turn*.05,-.3,.3);
    // inércia do tronco: arranca inclinado, freia para trás, deita na curva
    {const az=clamp(sZ.v,-28,28),ax=clamp(sX.v,-28,28);sd(sLean,az*.0135,15,dt);sd(sRoll,-ax*.0095-clamp(turn*sp*.010,-.14,.14),15,dt);const k=clip&&!clip.upper?.35:1;A[I.hr]+=sLean.x*.45*k;A[I.s]+=sLean.x*.75*k;A[I.hr+2]+=sRoll.x*.7*k;A[I.s+2]+=sRoll.x*.5*k;A[I.h+1]-=Math.min(.05,Math.abs(sLean.x)*.16)*k;}
    // postura de combate viva: o peso troca de pé e a arma respira
    {const g=(1-mv)*(M.weapon==='none'?0:can?as:guardOn||armT>0?1:.35)*(isRen?.22:1),b=Math.sin(t*3.3);A[I.h]+=Math.sin(t*1.65)*.016*g;A[I.h+1]+=(b*b*.5-.5)*.018*g;A[I.hr+1]+=Math.sin(t*1.65+.5)*.035*g;A[I.s+1]-=Math.sin(t*1.65+.2)*.045*g;A[I.R+1]+=Math.sin(t*3.3-.7)*.007*g;A[I.R+2]+=Math.sin(t*1.65-.4)*.010*g;}
    // respiração
    const br=Math.sin(t*(isRen?1.15:1.7));A[I.s]+=br*(isRen?.004:.012)*(1-run);A[I.h+1]+=br*(isRen?.0008:.0028)*(1-mv);A[I.h]+=Math.sin(t*.7)*(isRen?.0008:.008)*(1-mv);A[I.R+1]+=br*(isRen?.001:.004);A[I.L+1]+=br*(isRen?.001:.004);
    // repouso: o peso troca de perna de tempos em tempos
    {const k=(1-mv)*(clip?0:1)*(can?1-as:armT>0?0:1)*(isRen?.22:1),sh=arms.shift(dt)*k;A[I.h]+=sh*.022;A[I.hr+2]-=sh*.028;A[I.s+2]+=sh*.022;}
    // balanço dos braços livres
    const sw=Math.cos(TAU*(phase-.08))*mv;const freeR=(can?1-as*(cls==='bow'?0:1):(cls==='none'||cls==='bow')?1:.22);const swA=.13+.17*run;A[I.R]+=freeR*mv*.035*run;A[I.R+2]+=freeR*sw*swA*fz+freeR*run*.09;A[I.R+1]+=freeR*(run*.17+Math.max(0,sw)*(.05+.14*run));
    const freeL=(A[I.lg]>.5||cls==='staff')?0:cls==='bow'?.4:1;A[I.L]-=freeL*mv*.02*run;A[I.L+2]+=freeL*(-sw*swA*fz+run*.09);A[I.L+1]+=freeL*(run*.17+Math.max(0,-sw)*(.05+.14*run));if(as>.5&&isRen){A[I.R+2]+=sw*.05;}
    if(guard>.01){mixPose(tmpB,A,SET._guard,guard);for(const i of[0,2,3,4,5])tmpB[i]=A[i]*(1-guard*(1-mv))+SET._guard[i]*guard*(1-mv);tmpB[1]=A[1]+(SET._guard[1]-SET._idle[1])*guard;if(mv>.01)for(let i=6;i<9;i++)tmpB[i]=tmpB[i]*(1-mv*.5)+A[i]*mv*.5;A.set(tmpB);}
    if(aim>.01){mixPose(tmpB,A,clip&&clip.bow?clipP:SET._aim0,aim);for(const i of[0,1,2,3])tmpB[i]=A[i];A.set(tmpB);}
    // ---- clipe por cima
    let legsT=0;const out=tmpC;out.set(A);
    if(clip){out.set(clipP);const up=clip.upper||0;if(clip.upper){if(mv>.01){for(let i=0;i<6;i++)out[i]=A[i]+(out[i]-A[i])*(1-mv);for(let i=6;i<9;i++)out[i]+=A[i]*mv*.6;for(let i=I.fl;i<I.eR;i++)out[i]=A[i];}legsT=(up===1?.35:1)*(1-mv);}
      else if(clip.legs==='gait'){const f=sp>.05?svz/sp:0,l=sp>.05?svx/sp:0,k=smooth(.3,2,sp);if(clip.cycle){for(let i=0;i<6;i++)out[i]=A[i]+(out[i]-A[i])*(1-mv);}else{out[I.hr]+=k*.22*f;out[I.hr+2]-=k*.30*l;out[I.s]*=1-k*(f<0?1.1:.2);}legsT=1-smooth(.2,.6,sp);}
      else legsT=clip.trail?1-smooth(2.2,4.5,sp)*.8:1;}
    const legs=clamp(sd(sLegs,legsT,30,dt));
    // mistura por inércia: guarda a diferença e a velocidade no corte e as dissolve; nenhuma pose é congelada
    {if(out[15]*cur[15]+out[16]*cur[16]+out[17]*cur[17]+out[18]*cur[18]<0)for(let i=15;i<19;i++)out[i]=-out[i];const id=dt>1e-5?1/dt:0;
      if(tr){tr=false;const w=Math.round((cur[4]-out[4])/TAU)*TAU;if(w)cur[4]-=w;for(let i=0;i<N;i++){const v0=clip?0:clamp((A[i]-Aprev[i])*id,-8,8);off[i]=cur[i]+curV[i]*dt-out[i];offV[i]=clamp(curV[i],-9,9)-v0;}for(let i=I.lg;i<=I.hs;i++)offV[i]=0;offV[I.ff]=offV[I.nc]=offV[I.gs]=offV[I.hsL]=0;}
      else if(dt>0){const k0=Math.exp(-ow*dt),wg=Math.min(ow,17),kg=Math.exp(-wg*dt);for(let i=0;i<N;i++){const gr=i===I.lg||i===I.hs||i===I.hsL,w=gr?wg:ow,k=gr?kg:k0,q=(offV[i]+w*off[i])*dt;off[i]=(off[i]+q)*k;offV[i]=(offV[i]-w*q)*k;}}
      for(let i=0;i<N;i++){const x=out[i]+off[i];curV[i]=(x-cur[i])*id;cur[i]=x;Aprev[i]=A[i];}const l=Math.hypot(cur[15],cur[16],cur[17],cur[18])||1;for(let i=15;i<19;i++)cur[i]/=l;}
    const p=cur;
    // ---- tronco
    const hp=jp[B.hips].set(J[0][0]+p[0],J[0][1]+p[1],J[0][2]+p[2]);euler(p,I.hr,jq[B.hips]);
    // desnível do chão por pé
    const near=far<30&&G.world&&G.world.heightAt;const ry=lastPos.y;let gl=0,gr=0;const grounded=p[I.ff]<.5;if(near&&grounded&&Math.abs(G.world.heightAt(lastPos.x,lastPos.z)-ry)<.35){for(const f of feet){v1.set(f.l.x,0,f.l.z).applyMatrix4(wM);const h=clamp((G.world.heightAt(v1.x,v1.z)-ry)/S,-.3,.3);f.g=damp(f.g,h,16,dt);}}else for(const f of feet)f.g=damp(f.g,0,12,dt);gl=feet[0].g;gr=feet[1].g;hp.y+=clamp(Math.min(gl,gr),-.22,0)*.85;
    // ---- pés: ou plantado no mundo, ou em passo. Na marcha a fase decide; parado, passos curtos corrigem a base.
    const moving=moving0&&legs<.5,mode=(clip?clipP[I.ff]:A[I.ff])>.5&&legs>.3,cY=Math.cos(yaw),sY=Math.sin(yaw),rx=lastPos.x,rz=lastPos.z,wvx=(svx*cY+svz*sY)*S,wvz=(-svx*sY+svz*cY)*S,TS=sf/freq,FR=.5-.07*run;
    for(const f of feet){const si=f.s>0?I.fl:I.fr,o=feet[f.s>0?1:0];let px,py=0,pz,pyw,pp=0;
      if(mode){px=p[si];py=p[si+1];pz=p[si+2];pyw=p[si+3];pp=p[si+4];f.sw=false;if(!f.init){f.init=true;f.fresh=true;}}// pés dirigidos pela pose (salto, queda, giro)
      else{let tx,tz,ty,lift=0,tp=0;
        if(!f.init){v1.set(p[si],0,p[si+2]).applyMatrix4(wM);f.w.copy(v1);f.yaw=yaw+p[si+3];f.sw=false;f.init=true;f.o.set(0,0,0);f.ov.set(0,0,0);f.oy=f.op=0;f.fresh=true;}
        else if(f.free){f.w.set((f.prev.x*cY+f.prev.z*sY)*S+rx,0,(-f.prev.x*sY+f.prev.z*cY)*S+rz);f.yaw=yaw+f.py;f.sw=true;f.t=0;f.d=.16;f.p0=0;f.from.copy(f.w);f.fy=f.yaw;f.gaitS=f.gm=false;f.dx=f.dz=f.dy=0;}
        const k0=(phase+(f.s>0?0:.5))%1;
        if(moving){const sw=k0>=sf;if(sw&&!f.sw&&f.last!==1){f.sw=true;f.gaitS=f.gm=true;f.dx=f.dz=f.dy=0;f.t=0;f.t0=(k0-sf)/(1-sf);f.from.copy(f.w);f.fy=f.yaw;f.p0=f.pit;}f.last=sw?1:0;}else f.last=-1;
        if(f.sw){let rem;if(f.gaitS&&moving){const kk=clamp(((k0>=sf?(k0-sf)/(1-sf):1)-f.t0)/(1-f.t0+1e-4));f.t=clamp(Math.max(f.t,kk),0,f.t+dt*freq/(1-sf)*1.7);rem=(1-f.t)*(1-sf)/freq;}else{f.t=Math.min(1,f.t+dt/f.d);rem=(1-f.t)*f.d;}
          if(moving){const ay=yaw+clamp(turn,-3,3)*(rem+TS*.4)*.8,c=Math.cos(ay),q=Math.sin(ay),off=f.s*.095*(1-.42*run)*(M.wideArm?1.35:1)*S,ox=off*Math.cos(bodyYaw),oz=-off*Math.sin(bodyYaw)-.02*S*run;tx=rx+ox*c+oz*q+wvx*(rem+TS*FR);tz=rz-ox*q+oz*c+wvz*(rem+TS*FR);ty=ay+bodyYaw*1.1+f.s*.10;}
          else{v1.set(p[si],0,p[si+2]).applyMatrix4(wM);const lv=Math.min(1,rem*8);tx=v1.x+vel.x*rem*lv;tz=v1.z+vel.z*rem*lv;ty=yaw+p[si+3];}
          if(f.t>0&&f.gaitS!==moving&&f.gm!==moving){const k=f.t,e=k*k*k*(k*(6*k-15)+10),r=1/Math.max(.08,1-e);f.dx=(f.tx-tx)*r;f.dz=(f.tz-tz)*r;f.dy=angleDelta(ty,f.ty)*r;f.d=.19;f.gm=moving;}
          f.tx=tx;f.tz=tz;f.ty=ty;
          const k=f.t>.995?1:f.t,e=k*k*k*(k*(6*k-15)+10);if(f.dx||f.dz||f.dy){tx+=f.dx*(1-e);tz+=f.dz*(1-e);ty+=f.dy*(1-e);f.tx=tx;f.tz=tz;f.ty=ty;}const dd=Math.hypot(tx-f.from.x,tz-f.from.z)/S;f.w.x=f.from.x+(tx-f.from.x)*e;f.w.z=f.from.z+(tz-f.from.z)*e;f.yaw=f.fy+angleDelta(f.fy,ty)*e;const b=16*k*k*(1-k)*(1-k);lift=b*(f.gaitS?.062+.17*run:Math.min(.085,.022+dd*.13));
          tp=f.gaitS?(back?-.4:1)*(f.p0*(1-k)*(1-k)+.55*run*b-.26*smooth(.6,1,k)*(1-.55*run)):b*.35;
          if(k>=1){f.sw=false;f.w.x=tx;f.w.z=tz;f.dx=f.dz=f.dy=0;}}
        else if(moving&&k0<sf){const q=k0/sf;tp=back?0:-.26*(1-.55*run)*(1-smooth(0,.22,q))+(.60+.18*run)*smooth(.55,1,q)*(.55+.45*run);}// apoio: calcanhar sobe no fim
        else if(!moving){v1.set(p[si],0,p[si+2]).applyMatrix4(wM);const d=Math.hypot(v1.x-f.w.x,v1.z-f.w.z)/S,dy=Math.abs(angleDelta(f.yaw,yaw+p[si+3]));tp=p[si+4];
          if((d>.075||dy>.30)&&(!o.sw||d>.34)&&!(!o.sw&&o.want>d+.05)){f.sw=true;f.gaitS=f.gm=false;f.dx=f.dz=f.dy=0;f.t=0;f.d=clamp((clip?.105:.17)+d*.10,.10,.26);f.from.copy(f.w);f.fy=f.yaw;f.p0=0;}f.want=d;}
        f.pit=tp;const lx=(f.w.x-rx)/S,lz=(f.w.z-rz)/S;px=lx*cY-lz*sY;pz=lx*sY+lz*cY;pyw=angleDelta(yaw,f.yaw);py=lift+Math.max(0,p[si+1])*legs;pp=tp;}
      // troca de modo sem degrau
      if(f.free!==mode&&!f.fresh){f.o.set(f.prev.x-px,f.prev.y-py,f.prev.z-pz);f.oy=angleDelta(pyw,f.py);f.op=f.pp-pp;f.ov.set(0,0,0);}f.fresh=false;f.free=mode;
      {const w=22,q=Math.exp(-w*dt),a=(f.ov.x+w*f.o.x)*dt,b=(f.ov.y+w*f.o.y)*dt,c=(f.ov.z+w*f.o.z)*dt;f.o.x=(f.o.x+a)*q;f.o.y=(f.o.y+b)*q;f.o.z=(f.o.z+c)*q;f.ov.x=(f.ov.x-w*a)*q;f.ov.y=(f.ov.y-w*b)*q;f.ov.z=(f.ov.z-w*c)*q;f.oy*=q;f.op*=q;}
      px+=f.o.x;py+=f.o.y;pz+=f.o.z;pyw+=f.oy;f.pitch=damp(f.pitch,pp+f.op,34,dt);f.prev.set(px,py,pz);f.py=pyw;f.pp=pp;
      // com o calcanhar no ar, a sola gira sobre a ponta, que fica parada
      const pt=mode?0:Math.max(0,f.pitch),up=.058*(Math.cos(pt)-1)+.112*Math.sin(pt),fw=.112*(1-Math.cos(pt))+.058*Math.sin(pt);
      f.l.set(px+Math.sin(pyw)*fw,py+f.g+up,pz+Math.cos(pyw)*fw);f.lyaw=pyw;}
    // baixa o quadril se a perna de apoio não alcançar
    {const mx=(L1+L2)*.997;let drop=0;for(const f of feet){const bi=f.s>0?B.thL:B.thR;v1.set(J[bi][0],J[bi][1]-J[0][1],0).applyQuaternion(jq[0]).add(hp);const h=Math.hypot(v1.x-f.l.x,v1.z-f.l.z),y=f.l.y+.088;if(h<mx*.98&&(!f.sw||f.t>.8)){const need=y+Math.sqrt(mx*mx-h*h);if(v1.y>need)drop=Math.max(drop,v1.y-need);}}hp.y-=Math.max(0,sd(sDrop,Math.min(drop,.17),32,dt));}
    // coluna
    q1.identity();euler(p,I.s,q3);q2.copy(q1).slerp(q3,.42);fk(B.spine,B.hips);jq[B.spine].multiplyQuaternions(jq[0],q2);fk(B.chest,B.spine);jq[B.chest].multiplyQuaternions(jq[0],q3);
    // olhar: Ren procura o alvo travado ou o perigo mais próximo; os outros, Ren
    {let ty=0,tp=0;if(!clip||clip.trail||clip.upper||clip.legs){let L=lookT;if(!L){scanT-=dt;if(scanT<=0){scanT=.22;autoT=null;const pl=G.player;if(isRen){const g=G.cam&&G.cam.target;if(g&&g.alive)autoT=g.pos;else if(G.enemies){let b=64;for(const e of G.enemies)if(e.alive&&e.alert){const d=(e.pos.x-rx)*(e.pos.x-rx)+(e.pos.z-rz)*(e.pos.z-rz);if(d<b){b=d;autoT=e.pos;}}}}else if(pl&&pl.pos){const d=(pl.pos.x-rx)*(pl.pos.x-rx)+(pl.pos.z-rz)*(pl.pos.z-rz);if(guardOn||armT>0?d<400:d<20)autoT=pl.pos;}}L=autoT;}
      if(L){const a=angleDelta(yaw,Math.atan2(L.x-rx,L.z-rz));if(Math.abs(a)<2.2){ty=clamp(a,-1.05,1.05);tp=clamp(-((L.y||0)-lastPos.y)/Math.max(1.5,Math.hypot(L.x-rx,L.z-rz)),-.35,.35);}}}sd(sYaw,ty,9,dt);sd(sPit,tp,9,dt);
    }
    fk(B.neck,B.chest);const nc=p[I.nc];euler(p,I.n,q3);// cabeça: mira a frente do corpo (raiz) mesmo com torção
    q2.multiplyQuaternions(jq[B.chest],q3);q1.setFromEuler(e1.set(p[I.n]+.10*p[I.s]+(aim>0?-aimPitch*.6*aim:0)+sPit.x,p[I.n+1]+bodyYaw*.25+sYaw.x*(1-clamp(nc)),p[I.n+2]*.6+p[I.s+2]*.3,'YXZ'));q1.slerp(q2,clamp(.22+nc*.78));jq[B.head].copy(q1);jq[B.neck].copy(jq[B.chest]).slerp(q1,.5);fk(B.head,B.neck);
    for(let i=0;i<5;i++)setBone(i);
    // ---- mãos e arma
    const hs=clamp(p[I.hs]),hsL=clamp(p[I.hsL]);const place=(i,h,o)=>{chestPt(p[i],p[i+1],p[i+2],o);if(h<1){v5.set(p[i]+p[0],p[i+1]+p[1]*.9+hp.y-J[0][1]-p[1],p[i+2]+p[2]);o.lerpVectors(v5,o,h);}return o;};
    place(I.R,hs,wtP);wtQ.set(p[15],p[16],p[17],p[18]);if(hs>0){q1.multiplyQuaternions(jq[B.chest],wtQ);wtQ.slerp(q1,hs);}
    place(I.L,hsL,tgL);
    // mira do arco: gira os alvos ao redor dos ombros
    const aw=Math.max(aim,bowW);if(aim>.01&&aimPitch){const s=Math.sin(-aimPitch*aim),c=Math.cos(aimPitch*aim);for(const o of[wtP,tgL]){const y=o.y-hp.y-.46,z=o.z;o.y=hp.y+.46+y*c-z*s;o.z=y*s+z*c;}}
    // não atravessar o próprio tronco
    for(const o of[wtP,tgL]){v5.copy(o).sub(jp[B.chest]).applyQuaternion(q2.copy(jq[B.chest]).invert());const pw=smooth(-.42,-.24,v5.y)*(1-smooth(.12,.30,v5.y))*smooth(-.12,.02,v5.z);if(pw>0){const r=Math.hypot(v5.x/.20,(v5.z+.01)/.165);if(r<1&&r>.01){const m=1+(1/Math.max(r,.35)-1)*pw;v5.x*=m;v5.z=(v5.z+.01)*m-.01;o.copy(v5).applyQuaternion(jq[B.chest]).add(jp[B.chest]);}}}
    const gripL=clamp(p[I.lg])*(can?Math.max(as,tool):1);holdR=cls==='none'?tool:cls==='bow'?tool:can?Math.max(as,tool):1;const g2=tool>.5?-.34:M.grip2,two=cls!=='bow'||tool>.5;holdBow=0;tgR.copy(wtP);
    if(gripL>0&&two){v5.set(0,g2*p[I.gs],0).applyQuaternion(wtQ).add(wtP);tgL.lerp(v5,gripL);}holdL=gripL;
    const bw=cls==='bow'?(can?as*(1-tool):1):bowW;if(bw>.02&&M.weapon!=='none'&&(cls==='bow'||isRen)){holdBow=1;holdL=Math.max(holdL,cls==='bow'?bw:smooth(.2,.8,bw));bowQ.multiplyQuaternions(jq[B.chest],QBOWI);q1.setFromEuler(e1.set(-aimPitch*aim,0,0));q1.multiply(QBOW);bowQ.slerp(q1,smooth(0,1,aw));}
    // saque e embainhar
    if(isRen&&M.sheath&&armed<1&&bowW<.5){const h=M.sheath;{const q=h.r||h.p;chestPt(q[0],q[1],q[2],v5);}const reach=needArm?0:Math.sin(PI*clamp(armed*1.05))*.95;tgR.lerp(v5,clamp(reach));}
    arms.update(dt,t,phase,freq,moving0,sp,dir,back,sZ.v,turn,mv,!clip,guard,Math.max(aim,bowW),holdR,holdL,clip);
    // mão relaxada nos moradores; no Ren, dedos naturalmente recolhidos (evita mão aberta rígida)
    {const busy=!!(clip&&clip.trail)||toolH||(isRen&&!actName);const m=(!busy&&holdL<(hm&1?.55:.35)?1:0)|(!busy&&holdR<(hm&2?.55:.35)?2:0);if(m!==hm){hm=m;setGeo();}}
    stk=clamp(sd(sStk,clip&&clip.trail?1:0,28,dt));
    solveArm(1,p);
    // arma direita segue a mão resolvida
    wpP.copy(GR[1]).applyQuaternion(jq[B.haR]).add(jp[B.haR]);wpQ.copy(wtQ);if(holdR>.99||!isRen){}
    if(isRen){const h=M.sheath,k=smooth(.42,.62,armed);if(k<1){chestPt(h.p[0],h.p[1],h.p[2],v5);wq(h.d,h.e,q1);q1.premultiply(jq[B.chest]);wpP.lerpVectors(v5,wpP,k);wpQ.copy(q1).slerp(wtQ,k);}}
    if(gripL>.5&&two){v5.set(0,g2*p[I.gs],0).applyQuaternion(wpQ).add(wpP);tgL.lerp(v5,gripL);}
    if(!seen){hL.copy(tgL);hLv.set(0,0,0);}else if(dt>0){const w=34,k=Math.exp(-w*dt);for(const c of XYZ){const d=hL[c]-tgL[c],q=(hLv[c]+w*d)*dt;hL[c]=tgL[c]+(d+q)*k;hLv[c]=(hLv[c]-w*q)*k;}}{const g=smooth(.55,1,Math.max(gripL,holdBow));if(!seen){fH.copy(tgL);fV.set(0,0,0);}else if(dt>0){const n=dt>.02?3:2,h=dt/n;for(let z=0;z<n;z++){fV.x+=((tgL.x-fH.x)*784-fV.x*38)*h;fV.y+=((tgL.y-fH.y)*784-fV.y*38)*h;fV.z+=((tgL.z-fH.z)*784-fV.z*38)*h;fH.addScaledVector(fV,h);}}tgL.set(fH.x+(hL.x-fH.x)*g,fH.y+(hL.y-fH.y)*g,fH.z+(hL.z-fH.z)*g);}
    solveArm(0,p);
    jp[B.wpn].copy(wpP);jq[B.wpn].copy(wpQ);bones[B.wpn].matrixWorld.compose(wpP,wpQ,M.weapon==='none'||opt.weapon==='none'||cls==='bow'||tool>.5||(can&&!isRen&&as<.5)?ZERO:ONE);if(M.broom)bones[M.broom].matrixWorld.compose(wpP,wpQ,tool>.5?ONE:ZERO);
    if(M.weapon==='bow'||isRen){bowP.copy(GR[0]).applyQuaternion(jq[B.haL]).add(jp[B.haL]);const sc=isRen?smooth(.15,.6,bowW):can?smooth(.3,.7,bw):1;v5.setScalar(Math.max(1e-4,sc));bones[B.bow].matrixWorld.compose(bowP,bowQ,v5);
      v3.copy(GR[1]).applyQuaternion(jq[B.haR]).add(jp[B.haR]);const drawing=clip&&clip.bow&&rig.current==='bow_draw'?smooth(.35,.6,u):clip&&rig.current==='shoot'&&u<1?1:clip&&clip.shotAt?(u<clip.shotAt?smooth(.55,.75,u):0):(aimOn&&!clip?.0:0);const has=drawing>.02;v4.set(0,.10,-.13).applyQuaternion(bowQ).multiplyScalar(sc).add(bowP);
      if(has)v4.lerp(v3,drawing*sc);else if(clip&&rig.current==='shoot'){v4.addScaledVector(v5.set(0,0,1).applyQuaternion(bowQ),Math.sin(u*60)*.02*Math.max(0,1.4-u));}
      jp[B.str].copy(v4);jq[B.str].copy(bowQ);bones[B.str].matrixWorld.compose(v4,bowQ,ONE);const arrow=has?1:0;v5.subVectors(v1.set(.012,.10,.03).applyQuaternion(bowQ).add(bowP),v4).normalize();q1.setFromUnitVectors(v3.set(0,1,0),v5);bones[B.arr].matrixWorld.compose(v4,q1,arrow?ONE:ZERO);if(M.weapon==='bow'){wpP.copy(bowP);wpQ.copy(q1);}}
    else for(const k of[B.bow,B.str,B.arr])bones[k].matrixWorld.compose(hp,q1.identity(),ZERO);
    // ---- pernas
    for(const f of feet){const L=f.s>0,th=L?B.thL:B.thR,sh=L?B.shL:B.shR,ft=L?B.ftL:B.ftR,to=L?B.toL:B.toR;fk(th,B.hips);const ank=hand.set(f.l.x,f.l.y+.088,f.l.z);
      // tornozelo recua com o calcanhar erguido
      const kp=p[L?I.kL:I.kR];pole.set(Math.sin(f.lyaw)*.65+f.s*.10,kp,Math.cos(f.lyaw)*.8+.2);if(p[I.ff]>.5&&Math.abs(p[I.hr])>.9)pole.set(f.s*.15,kp*(p[I.hr]<0?1:-1)*1,.2);
      ik(jp[th],ank,L1,L2,pole,elbow);v3.subVectors(elbow,jp[th]).normalize();basis(v3,pole,jq[th]).multiply(restLeg);jp[sh].copy(elbow);v3.subVectors(ank,elbow).normalize();basis(v3,pole,jq[sh]).multiply(restLeg);
      jp[ft].copy(ank);jq[ft].setFromEuler(e1.set(f.pitch,f.lyaw,0,'YXZ'));fk(to,ft);jq[to].copy(jq[ft]);if(f.pitch>.15&&p[I.ff]<.5){q1.setFromEuler(e1.set(-Math.min(.9,f.pitch*.85),0,0));jq[to].multiply(q1);}setBone(th);setBone(sh);setBone(ft);setBone(to);}
    // ---- camada de captura (mistura, golpe, pés plantados)
    {const c=mocC;c.clip=clip;c.name=rig.current;c.u=u;c.vx=svx;c.vz=svz;c.ax=sX.v;c.az=sZ.v;c.turn=turn;c.armed=M.weapon==='none'||opt.weapon==='none'?0:can?as:(guardOn||armT>0?1:0);c.holdL=holdL;c.holdR=holdR;c.aim=Math.max(aim,bowW);c.grounded=grounded;c.gl=gl;c.gr=gr;c.ground=clamp(Math.min(gl,gr),-.22,0)*.85;c.look=sYaw.x;c.pit=sPit.x;c.wM=wM;c.iM=iM;c.yaw=yaw;c.S=S;c.guard=guardOn;c.far=lod;c.tr=trN;c.trU=trU;
      const at=actName==='preso'&&rig.current==='sit'?'preso':actName&&sp<.2&&!clip?actName:clip&&rig.current==='sweep_floor'?'varrer':clip&&rig.current==='sit'?'sentar':null;c.act=at;actT+=dt*actR;c.actT=actT;if(gest&&(gT+=dt)>=gD)gest=null;c.gest=gest;c.gT=gT;c.gD=gD;c.gS=gSide;skCalm=at==='plantar'||at==='sentar'||at==='preso'||at==='cavar';skSit=at==='sentar'||at==='preso';for(const k in props)props[k].visible=false;if(at){c.armed=0;c.holdL=c.holdR=0;}
      c.tool=at==='varrer'||at==='varrer2'||at==='cavar';c.grip=GR;toolH=c.tool;c.carry=!at&&(held==='cesto'||held==='saco')?1:0;
      const wa=c.armed>.5?B.haR:B.chest;oldA.compose(jp[wa],jq[wa],ONE);oldB.compose(jp[B.haL],jq[B.haL],ONE);
      if(moc.apply(dt,c,jp,jq)){for(let i=0;i<B.wpn;i++)setBone(i);
        wpD.compose(jp[wa],jq[wa],ONE).multiply(oldA.invert());bones[B.wpn].matrixWorld.premultiply(wpD);wpP.applyMatrix4(wpD);wpQ.premultiply(wpDq.setFromRotationMatrix(wpD));
        if(M.broom)bones[M.broom].matrixWorld.premultiply(wpD);
        if(M.weapon==='bow'||isRen){wpD.compose(jp[B.haL],jq[B.haL],ONE).multiply(oldB.invert());for(const k of[B.bow,B.str,B.arr])bones[k].matrixWorld.premultiply(wpD);}}
      // ferramenta nas duas mãos: cabo da mão de cima para a de baixo, a cabeça no chão
      if(at&&/^(varrer|varrer2|cavar|plantar|martelar|picar|mexer|beber|alongar|pegar|falar|rir|carregar)$/.test(at)&&kind==='aluno'&&M.weapon!=='none'){bones[B.wpn].matrixWorld.compose(jp[B.haR],jq[B.haR],ZERO);}
      const tk=at==='varrer'?'vassoura':at==='varrer2'?'enxada':at==='cavar'?'pa':null;
      if(tk){bones[B.wpn].matrixWorld.compose(jp[B.haR],jq[B.haR],ZERO);if(M.broom)bones[M.broom].matrixWorld.compose(jp[B.haR],jq[B.haR],ZERO);
        const tool=prop(tk),hi=jp[B.haR].y>jp[B.haL].y?B.haR:B.haL,lo=hi===B.haR?B.haL:B.haR;
        gA.copy(GR[hi===B.haR?1:0]).applyQuaternion(jq[hi]).add(jp[hi]);gB.copy(GR[lo===B.haR?1:0]).applyQuaternion(jq[lo]).add(jp[lo]);
        toolD.subVectors(gB,gA).normalize();toolQ.setFromUnitVectors(toolY,toolD);tool.position.copy(gA);tool.quaternion.copy(toolQ);tool.scale.y=clamp((gA.y-.04)/Math.max(.35,-toolD.y)/1.06,.62,1.3);tool.visible=true;}
      // sentado: o cajado ou a arma descansa no chão ao lado
      if(at==='sentar'&&M.weapon!=='none'){wpP.set(.42,.03,-.25);toolQ.setFromAxisAngle(v1.set(1,0,0),Math.PI/2);wpQ.copy(toolQ);bones[B.wpn].matrixWorld.compose(wpP,wpQ,ONE);}
      if(at==='apoiar'&&M.weapon==='staff'){const k=smooth(0,1,clamp(actW+=dt*2.2));wpP.set(0,1.05,.335).lerp(v1.copy(jp[B.haR]),1-k);toolQ.identity();wpQ.slerp(toolQ,k);bones[B.wpn].matrixWorld.compose(wpP,wpQ,ONE);}else actW=0;
      if(at==='carregar'){const b=prop((opt.variant||0)%2?'saco':'cesto');b.position.copy(jp[B.haL]).add(jp[B.haR]).multiplyScalar(.5);b.position.y+=.08;b.quaternion.copy(jq[B.chest]);b.visible=true;}
      // objetos de uma mão
      const um=at==='martelar'?'martelo':at==='picar'?'faca':at==='mexer'?'colher':at==='beber'||gest==='cha'?'cuia':null;
      if(um){const m=prop(um);m.position.copy(GR[1]).applyQuaternion(jq[B.haR]).add(jp[B.haR]);if(um==='cuia')m.quaternion.identity();else m.quaternion.copy(jq[B.haR]).multiply(TOOLQ);m.visible=true;}
      if(held==='vassoura'&&!at&&M.weapon==='staff')bones[B.wpn].matrixWorld.compose(jp[B.haR],jq[B.haR],ZERO);
      if(held&&!at){const m=prop(held);if(held==='cesto'||held==='saco'){m.position.copy(jp[B.haL]).add(jp[B.haR]).multiplyScalar(.5);m.position.y+=.08;m.quaternion.copy(jq[B.chest]);}
        else{m.position.copy(GR[1]).applyQuaternion(jq[B.haR]).add(jp[B.haR]);m.quaternion.setFromAxisAngle(v1.set(1,0,0),Math.PI-.35).premultiply(rootQ0);m.position.y+=.12;}m.visible=true;}}
    // ---- queda física: assume os ossos a partir da pose que estava na tela
    // Tae (cega, serena): cabeça sempre ereta, sem a inclinação herdada da captura
    // cabeça anime é grande: parada, não pende de lado (nos golpes e nas quedas vale o clipe)
    if(M.anime&&!isRen&&kind!=='monge'&&!rag.on&&!clip){e1.setFromQuaternion(jq[B.head],'YXZ');e1.z*=.3;jq[B.head].setFromEuler(e1);setBone(B.head);}
    if(kind==='monge'&&!rag.on){e1.setFromQuaternion(jq[B.head],'YXZ');e1.z*=.12;e1.x=clamp(e1.x,-.06,.10);jq[B.head].setFromEuler(e1);setBone(B.head);}
    if(rag.on){rag.step(dt,G,wM,iM,jp,jq);for(let i=0;i<B.wpn;i++)setBone(i);if(M.weapon!=='none'){rag.weapon(iM,ragQ.copy(rootQ).invert(),wpP,wpQ);bones[B.wpn].matrixWorld.compose(wpP,wpQ,ONE);}for(const k of[B.bow,B.str,B.arr])bones[k].matrixWorld.compose(jp[0],jq[0],ZERO);}
    else rag.track(dt,jp,jq,wM);
    if(kind==='goro'&&!lod){const perto=clamp(1.3-far*S/22);
      for(const f of moc.feet){const y=jp[f.s?B.ftR:B.ftL].y-jp[f.s?B.ftL:B.ftR].y,on=pis[f.s]?y<.07:y<.012;if(on&&!pis[f.s]&&speedU>.35&&perto>.05){G.cam?.shake?.(.2*perto);v1.copy(jp[f.s?B.ftR:B.ftL]).applyMatrix4(wM);G.fx?.dust?.(v1,5);G.audio?.sfx?.('step',{pos:v1,vol:.9,pitch:.55});}pis[f.s]=on;}
      const caiu=rig.current==='death'&&jp[B.chest].y<.6;if(caiu&&!tombou){G.cam?.shake?.(.9*perto);v1.copy(jp[B.chest]).applyMatrix4(wM);v1.y=lastPos.y;G.fx?.dust?.(v1,26);G.audio?.sfx?.('slam',{pos:v1,vol:1});}tombou=caiu;}
    if(lod){for(let i=LOD_1;i<bones.length;i++)if(i!==M.broom)bones[i].matrixWorld.multiplyMatrices(bones[lodRef[i]].matrixWorld,lodRel[i]);}
    else{if(sk)solveSkirt(dt);if(chains.length)solveChains(dt);}
    if(cape&&!lod){const c=capeCtx;c.setBone=setBone;c.skirt=sk?skirtState:null;c.t=t;c.speed=speedU;c.storm=G.world?.weather==='vento';c.lying=rag.on||Math.abs(p[I.hr])>.8;cape.solve(dt,c);}
    // materiais
    if(flashV>0){flashV=Math.max(0,flashV-dt*7);U.uFlash.value.w=flashV*.85;}const fg=G.scene?.fog;if(fg){U.uSky.value.copy(fg.color).multiplyScalar(.95);}if(M.ember)U.uEmb.value=rig.emb??(.85+.15*Math.sin(t*3.1)+.1*Math.sin(t*7.7));
    // rastro
    if(cls!=='bow'&&cls!=='none'&&!lod){rig.tip(v1);const ts=dt>0&&seen?v1.distanceTo(lastTip)/dt/S:0;lastTip.copy(v1);const win=clip&&clip.trail?u>clip.trail[0]&&u<clip.trail[1]:trailOn&&as>.5;const ta=win&&ts>(trailLive?4.5:8);if(ta&&!trailLive&&trail)trail.reset();trailLive=ta;
      if(ta&&!trail)trail=createTrail(G);if(trail){v2.set(0,(M.tip||.2)-.11,0).applyQuaternion(wpQ).add(wpP).applyMatrix4(wM);trail.push(v1,v2,ta,dt,U.uGlow.value.w>.3?U.uGlow.value:tint?tintV.set(tint.r,tint.g,tint.b):null,S);}}
    if(lod)lodStore();
    if(!seen&&G.renderer)warmCut(G,M.geo);seen=true;
  }
  // objetos das atividades (criados só quando usados; filhos da malha, no espaço do modelo)
  const props={};function prop(k){let p=props[k];if(!p){p=makeProp(k);mesh.add(p);props[k]=p;}return p;}
  const pis=[true,true];let tombou=false,skCalm=false,skSit=false;const gA=new V(),gB=new V(),TOOLQ=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2),rootQ0=new Q(),skQ=new Q(),toolD=new V(),toolQ=new Q(),toolY=new V(0,1,0);
  // longe: pose a 10 Hz, matrizes interpoladas entre as duas últimas; tecido rígido no quadril/peito
  const LOD_1=B.arr+1;let lod=false,fora=false,lodT=0,lodPrev=null,lodNext=null,lodRel=null,lodRef=null,lodFresh=true;
  function lodInit(){const n=bones.length;if(!lodPrev){lodPrev=new Float32Array(n*16);lodNext=new Float32Array(n*16);lodRel=bones.map(()=>new THREE.Matrix4());lodRef=new Uint8Array(n);}
    for(let i=LOD_1;i<n;i++){const r=J[i][1]>J[B.hips][1]?B.chest:B.hips;lodRef[i]=r;lodRel[i].copy(bones[r].matrixWorld).invert().multiply(bones[i].matrixWorld);}lodFresh=true;}
  function lodStore(){const n=bones.length;if(!lodFresh)lodPrev.set(lodNext);for(let i=0;i<n;i++)lodNext.set(bones[i].matrixWorld.elements,i*16);if(lodFresh){lodPrev.set(lodNext);lodFresh=false;}lodMix(0);}
  function lodMix(k){for(let i=0;i<bones.length;i++){const e=bones[i].matrixWorld.elements,o=i*16;for(let z=0;z<16;z++)e[z]=lodPrev[o+z]+(lodNext[o+z]-lodPrev[o+z])*k;}}
  const tintV=new V(),lastTip=new V();let trailLive=false;const mixN=(a,b,k)=>a+(b-a)*k;
  // saia: anel de ossos empurrado pelas pernas, com mola e atraso
  // raio que a ponta da saia precisa ter para passar por fora do ponto a (misturado k em direção ao quadril)
  function cone(a,sx,cz,lr,yw){const pr=a.x*sx+a.z*cz+lr-r0w,h=yw-a.y;if(pr<=0||h<.1)return 0;return r0w+skL1*pr/Math.hypot(pr,h);}
  function solveSkirt(dt){const hp=jp[0];let hq=jq[0];
    // plantando ou sentada: a saia cai mais pelo peso (metade da inclinação do quadril) e não abre em balão
    if(skCalm){v1.set(0,0,1).applyQuaternion(hq);skQ.setFromEuler(e1.set(0,Math.atan2(v1.x,v1.z),0));hq=skQ.slerp(hq,.35);}q3.copy(hq).invert();const kn=[],an=[];
    const toH=(o,i)=>o.copy(jp[i]).sub(hp).applyQuaternion(q3);toH(S1,B.shL);toH(S2,B.shR);toH(S3,B.ftL);toH(S4,B.ftR);toH(S5,B.thL);toH(S6,B.thR);S7.copy(S5).lerp(S1,.45);S8.copy(S6).lerp(S2,.45);
    v5.copy(vel).applyQuaternion(q1.copy(rootQ).invert()).divideScalar(S).applyQuaternion(q3);v5.y=0;if(v5.length()>7)v5.setLength(7);const wx=Math.sin(t*1.3)*.5+Math.sin(t*2.9+1)*.3,lgd=Math.abs(cur[I.hr])>.8?0:1;
    const yw=1.0-J[0][1];const sub=skInit?1:0;
    for(let r=0;r<sk.rows;r++)for(let i=0;i<sk.n;i++){const id=r*sk.n+i,a=i/sk.n*TAU,sx=Math.sin(a),cz=Math.cos(a),k=skP[id],V0=skV[id];
      const A=r?S3:S1,C=r?S4:S2,lr=sk.leg[r];const da=A.x*sx+A.z*cz+lr,dc=C.x*sx+C.z*cz+lr;let sup=Math.max(da,dc);sup+=Math.max(0,sup)*.09+.012;/* folga: a perna entre duas colunas não fura o pano */
      // coxa, joelho e calcanhar (não só a ponta): abre o cone o bastante para nenhum deles furar
      if(r===0&&lgd){sup=Math.max(sup,cone(S7,sx,cz,lr+.045,yw),cone(S8,sx,cz,lr+.045,yw),cone(S1,sx,cz,lr,yw),cone(S2,sx,cz,lr,yw),cone(S3,sx,cz,lr-.02,yw),cone(S4,sx,cz,lr-.02,yw));}const flap=.012*(r+1)*Math.sin(t*(3.1+r)+a*2+i)*(.25+smooth(.5,6,speedU));
      let R=Math.max(sk.r[r]*(r?.86:.92)*(lgd?1:.8),sup)+flap;if(skCalm)R=Math.min(R,sk.r[r]*(r?1.25:1.1));const dragK=(r?.040:.016)*lgd;let tx,ty,tz;
      if(r===0){R=Math.min(R,r0w+skL1*.96);const dy=Math.sqrt(Math.max(.02,skL1*skL1-(R-r0w)**2));ty=yw-dy;}
      else{const q=skP[i];const R1=Math.hypot(q.x,q.z);R=clamp(R,R1*(R1>sk.r[0]*1.15?1.0:.92),R1+skL2*.86);ty=q.y-Math.sqrt(Math.max(.02,skL2*skL2-(R-R1)**2));}
      tx=sx*R-v5.x*dragK+wx*.006*(r+1);tz=cz*R*(r?1:sk.rz)-v5.z*dragK;
      if(skSit){const f=Math.max(0,cz),kz=Math.max(S1.z,S2.z),ky=Math.max(S1.y,S2.y),chao=.05-hp.y,rb=sk.r[0]*(r?1.2:1.0);
        tx=sx*rb*1.05;tz=cz*rb*.9+f*f*Math.max(0,(r?kz+.02:kz*.8)-rb*.9);ty=r?chao:chao*.45+f*(ky+.11-chao*.45);}
      if(!skInit){k.set(tx,ty,tz);V0.set(0,0,0);}else{const K=r?130:210,D=r?13:19;const st=dt>.02?2:1,h=dt/st;for(let z=0;z<st;z++){V0.x+=((tx-k.x)*K-V0.x*D)*h;V0.y+=((ty-k.y)*K-V0.y*D)*h;V0.z+=((tz-k.z)*K-V0.z*D)*h;k.addScaledVector(V0,h);}
        // nunca atravessa a perna
        const rad=k.x*sx+k.z*cz;if(rad<sup-.02&&!skSit){const p=sup-.02-rad;k.x+=sx*p*(skCalm?.2:1);k.z+=cz*p*(skCalm?.2:1);}}
      const bi=sk.first+id;// orientação
      const jr=J[bi];if(r===0){v1.set(jr[0]-sx*r0w,jr[1]-1.0,jr[2]-cz*r0w).normalize();v2.set(k.x-sx*r0w,k.y-yw,k.z-cz*r0w).normalize();}else{const ju=J[bi-sk.n],q=skP[i];v1.set(jr[0]-ju[0],jr[1]-ju[1],jr[2]-ju[2]).normalize();v2.subVectors(k,q).normalize();}
      q1.setFromUnitVectors(v1,v2);jq[bi].multiplyQuaternions(hq,q1);jp[bi].copy(k).applyQuaternion(hq).add(hp);{const o=jp[bi],mn=r?.04:.10;if(o.y<mn){const w=(mn-o.y)*.55;o.x+=(o.x-hp.x)/(Math.hypot(o.x-hp.x,o.z-hp.z)||1)*w;o.z+=(o.z-hp.z)/(Math.hypot(o.x-hp.x,o.z-hp.z)||1)*w;o.y=mn;}else if(!lgd){const mx=hp.y+(r?.05:.13);if(o.y>mx)o.y=mx;}}setBone(bi);
      // sentada: o pano da frente, que sobra além dos joelhos, encurta (dobra no colo) em vez de virar tábua no chão
      if(skSit&&cz>.01){const e=bones[bi].matrixWorld.elements,f=1-(sk.rows>1?.68:.45)*cz*cz*clamp((.6-hp.y)/.3,0,1);for(let z=4;z<7;z++)e[z]*=f;}}
    skInit=true;}
  function solveChains(dt){const h=Math.min(dt,.034),g=9.8*h*h*S*.8;const w=G.world,ws=(w&&w.weather==='vento'?2.4:1);
    for(const c of chains){const aq=jq[c.anchor];q3.copy(jq[c.anchor===B.hips?B.hips:B.chest]);const cb=c.anchor===B.hips?B.hips:B.chest;q2.copy(q3).invert();
      for(let k=0;k<c.n;k++){const ji=J[c.first+k],ja=J[c.anchor];v1.set(ji[0]-ja[0],ji[1]-ja[1],ji[2]-ja[2]).applyQuaternion(aq).add(jp[c.anchor]);// alvo local
        const P=c.p[k],O=c.o[k];
        if(k===0||!chInit){P.copy(v1).applyMatrix4(wM);O.copy(P);}
        else{v2.copy(v1).applyMatrix4(wM);const f=k/(c.n-1),dr=Math.pow(c.drag,h*60);v3.copy(P);P.x+=(P.x-O.x)*dr;P.y+=(P.y-O.y)*dr-g*c.grav;P.z+=(P.z-O.z)*dr;O.copy(v3);
          const wf=c.wind*ws*h*h*S*f;P.x+=(Math.sin(t*1.7+k*.9+c.first)*1.5+1.1)*wf;P.z+=(Math.sin(t*1.2+k*.7+c.first*2)*1.4)*wf;P.y+=Math.sin(t*2.6+k+c.first)*.6*wf;
          const st=1-Math.pow(1-c.stiff*(1-f*.72),h*60);P.lerp(v2,st);
          for(let z=0;z<2;z++){v3.subVectors(P,c.p[k-1]);const L=v3.length()||1e-4;P.copy(c.p[k-1]).addScaledVector(v3,c.len[k]*S/L);
            v4.copy(P).applyMatrix4(iM);if(faceClear&&c.anchor===B.head&&Math.abs(cur[I.hr])<.8){v5.copy(v4).sub(jp[B.head]).applyQuaternion(q1.copy(jq[B.head]).invert());const y=v5.y+J[B.head][1],z=v5.z+J[B.head][2];if(y>1.50&&y<1.84){/* cabelo não passa na frente do rosto */if(c.side){if(v5.x*c.side<.090&&z>-.02){v5.x=.090*c.side;v4.copy(v5).applyQuaternion(jq[B.head]).add(jp[B.head]);}if(z>.085){v5.z=.085-J[B.head][2];v4.copy(v5).applyQuaternion(jq[B.head]).add(jp[B.head]);}}else if(z>-.085&&Math.abs(v5.x)<.13){v5.z=-.085-J[B.head][2];v4.copy(v5).applyQuaternion(jq[B.head]).add(jp[B.head]);}}}if(c.back>0){v5.copy(v4).sub(jp[cb]).applyQuaternion(q2);const jy=v5.y+J[cb][1];if(jy>.55&&jy<1.52&&Math.abs(v5.x)<.3){const lim=-(c.back-(v5.x*v5.x)*.6);if(v5.z-J[cb][2]*-1>lim){v5.z=lim+J[cb][2]*-1;v4.copy(v5).applyQuaternion(q3).add(jp[cb]);}}}
            if(faceClear&&c.anchor===B.head&&Math.abs(cur[I.hr])<.8){v5.copy(c.p[k-1]).applyMatrix4(iM);v5.subVectors(v4,v5);const l=v5.length();if(v5.y>.2*l){const h=Math.hypot(v5.x,v5.z)||1e-4,m=.98*l/h;v4.x+=v5.x*(m-1);v4.z+=v5.z*(m-1);v4.y+=.2*l-v5.y;}}
            if(v4.y<.03)v4.y=.03;P.copy(v4).applyMatrix4(wM);}}
        }
      for(let k=0;k<c.n;k++){const bi=c.first+k;jp[bi].copy(c.p[k]).applyMatrix4(iM);}
      for(let k=0;k<c.n;k++){const bi=c.first+k,m=Math.min(k,c.n-2);v3.copy(c.rd[m]).applyQuaternion(aq);v4.subVectors(jp[c.first+m+1],jp[c.first+m]).normalize();q1.setFromUnitVectors(v3,v4);jq[bi].multiplyQuaternions(q1,aq);}
      for(let k=1;k<c.n-1;k++)jq[c.first+c.n-1-k].slerp(jq[c.first+c.n-2-k],.5);for(let k=0;k<c.n;k++)setBone(c.first+k);}
    chInit=true;}
  const S1=new V(),S2=new V(),S3=new V(),S4=new V(),S5=new V(),S6=new V(),S7=new V(),S8=new V();
  mainGlow();update(0);seen=false;chInit=skInit=false;cape?.reset();for(const f of feet)f.init=false;lastYaw=null;if(yk){if(opt.alma)ghost();warmGhost(G,M.geo,yk);}return rig;
}
