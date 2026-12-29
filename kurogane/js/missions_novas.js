// Missões da etapa 3: purificar o santuário, escoltar moradores e quebrar o selo de névoa.
// Cada uma recebe o contexto de createMission e devolve {start, update, interact?, dispose}.
import * as THREE from 'three';
import {createCharacter} from './characters.js';
import {stepPlan} from './npc_life.js';
import {U} from './world_mat.js';
import {wisps as fires,sealStake,paperBurst} from './missions_fx.js';
import {MISSOES} from './story_regioes.js';
import {fillText as F} from './regions.js';

const ringMesh=(r,color)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r-.16,r,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.renderOrder=6;return m;};
const drop=(...m)=>{for(const x of m){x.geometry.dispose();x.material.dispose();}};

export function newMission(type,c){
  const{G,W,L,rng,stage,mod,M,group,foe,foes,mark,unmark,near,say,sfx,changed,openExit,fail,V,trail,squad,mainPois}=c,X=MISSOES[type];
  const ok=(p,h=0)=>V.set(p.x,W.heightAt(p.x,p.z)+h,p.z);
  const reward=n=>{const e=Math.round(n*(mod?.echo||1));G.run.echoes+=e;return e;};
  const around=(x,z,d,a)=>W.freeSpot(x+Math.sin(a)*d,z+Math.cos(a)*d,8);
  const threat=(x,z,r)=>foes.some(e=>e.alive&&Math.hypot(e.pos.x-x,e.pos.z-z)<r);
  const entries=()=>L.entries.length?L.entries:[{x:W.spawn.x,z:W.spawn.z},{x:L.exit.x,z:L.exit.z}];
  const offs=[];

  if(type==='purificar'){
    let core,wisps=[],fl,ring,rite=0,hurt=0,waves=0,lastPct=-1;const HOLD=[0,12,14,16][stage],R=4.6;
    return{
      start(){const p=W.pois.find(q=>q.type==='shrine')||mainPois[0],k=p.core||p;core={x:k.x,z:k.z};
        const a0=rng.range(0,6.28);fl=fires(4);group.add(fl.obj);
        for(let i=0;i<3;i++){const s=around(core.x,core.z,15+rng.range(0,7),a0+i*2.094+rng.range(-.35,.35)),w={x:s.x,z:s.z,y:W.heightAt(s.x,s.z),out:false,i};
          fl.set(i,w.x,w.y+1.25,w.z,1,1,w.y);w.m=mark(w.x,w.z,'fogo','Fogo-fátuo');wisps.push(w);
          for(let j=0;j<Math.min(3,1+Math.floor(stage/2)+(mod?.elites&&i===0?1:0));j++){const q=around(w.x,w.z,2.4,a0+j*2.6+i);foe(j===0&&stage>1?'arqueiro':j%2?'lanceiro':'bandido',q.x,q.z,{elite:!!mod?.elites&&i===0&&j===0});}}
        fl.set(3,core.x,W.heightAt(core.x,core.z)+2.7,core.z,.9,1.5,W.heightAt(core.x,core.z));
        ring=ringMesh(R,0x58b8ff);ring.position.set(core.x,W.heightAt(core.x,core.z)+.16,core.z);ring.visible=false;group.add(ring);
        trail(mod?.extra||0);M.objective=X.inicio;M.progress={cur:0,max:3};
        offs.push(G.bus.on('player:hit',()=>{if(M.phase!=='rito')return;// só há rito para quebrar se ele já andava
          const andava=hurt<=0&&rite>.02&&near(core.x,core.z,R);rite=Math.max(0,rite-.12);if(andava){say(X.interrompido);sfx('gong',{vol:.35});}hurt=1.6;}));},
      interact(){if(M.phase!=='busca')return null;for(const w of wisps)if(!w.out&&near(w.x,w.z,2.6))return threat(w.x,w.z,7)?{label:X.guardado,off:true}:{label:X.apagar,act:()=>this.put(w)};return null;},
      put(w){w.out=true;unmark(w.m);fl.set(w.i,w.x,w.y,w.z,0,1,w.y);ok(w,1.2);G.fx.burst(V,0x7fd8ff,26);sfx('bell',{pos:V});reward(5+stage*2);M.progress.cur++;say(X.apagado);
        if(M.progress.cur>=3){M.phase='rito';M.objective=X.altar;M.progress={cur:0,max:100};this.am=mark(core.x,core.z,'santuario',X.altar,3.4);ring.visible=true;sfx('wave');}changed();},
      wave(){const E=entries(),n=1+stage,k=rng.int(0,9);for(let i=0;i<n;i++){const s=E[(k+i)%E.length],a=i*2.4;const e=foe(['bandido','lanceiro','bandido','bruto'][stage>2?i%4:i%3],s.x+Math.sin(a)*(1+i*.4),s.z+Math.cos(a)*(1+i*.4),{aggro:true});G.fx.dust(e.pos,6);}sfx('wave');},
      update(dt){
        for(const w of wisps)if(!w.out){const b=Math.sin(G.time*2.2+w.i*2)*.18;fl.set(w.i,w.x,w.y+1.25+b,w.z,1,1,w.y);}
        const cy=W.heightAt(core.x,core.z);fl.set(3,core.x,cy+2.7+Math.sin(G.time*2)*.12,core.z,.9*(1-rite*.6),1.5*(1-rite*.5),cy);
        if(M.phase!=='rito')return;
        if(waves===0||(waves===1&&rite>.5)){waves++;this.wave();}
        hurt=Math.max(0,hurt-dt);const inside=near(core.x,core.z,R);
        if(inside&&hurt<=0)rite=Math.min(1,rite+dt/HOLD);else if(!inside)rite=Math.max(0,rite-dt*.03);
        ring.material.opacity=inside?.4+.3*Math.sin(G.time*6):.25;ring.scale.setScalar(1-rite*.12);
        const pct=Math.floor(rite*100);M.progress.cur=pct;M.objective=F(inside&&hurt<=0?X.segurar:X.parado,{n:pct});if(pct!==lastPct){lastPct=pct;changed();}
        if(inside&&Math.random()<dt*9){V.set(core.x+(Math.random()-.5)*4,cy+.3,core.z+(Math.random()-.5)*4);G.fx.burst(V,0x9fe0ff,3);}
        if(rite>=1){ring.visible=false;fl.set(3,core.x,cy,core.z,0,1,cy);V.set(core.x,cy+1,core.z);G.fx.ring(V,{r:14,color:0xffe1a0});G.fx.burst(V,0xffe6b0,40);sfx('bell');reward(14+stage*5);openExit(X.fim);}},
      dispose(){offs.forEach(f=>f?.());fl?.dispose();if(ring)drop(ring);}};
  }

  if(type==='escoltar'){
    const list=[],N=stage===1?2:3;let started=false,saved=0,lost=0,amb=0,total=1;const E=L.exit;
    const env={others:n=>list.filter(o=>o!==n&&o.rig).map(o=>o.pos).concat(G.player.pos)};
    const live=()=>list.filter(v=>!v.done);
    const fear=v=>{if(v.state==='medo')return;v.state='medo';v.t=0;v.quiet=0;sfx('alert',{pos:v.pos,vol:.5});say(X.medo);};
    const setTarget=e=>{const l=live();if(!l.length){e.objective=null;return;}let b=l[0],d=1e9;for(const v of l){const k=Math.hypot(v.pos.x-e.pos.x,v.pos.z-e.pos.z);if(k<d){d=k;b=v;}}e.objective=b.proxy;};
    const raiders=[];
    function ambush(){const l=live();if(!l.length)return;const a=l[0].pos,mx=a.x+(E.x-a.x)*.45,mz=a.z+(E.z-a.z)*.45,n=1+Math.ceil(stage/2),base=rng.range(0,6.28);
      for(let i=0;i<n;i++){const s=around(mx,mz,6+rng.range(0,3),base+i*.9),e=foe(i===1&&stage>1?'lanceiro':'bandido',s.x,s.z,{aggro:true,target:l[i%l.length].proxy,elite:!!mod?.elites&&i===0});raiders.push(e);G.fx.dust(e.pos,8);}sfx('wave');}
    function end(v){v.done=true;v.proxy.alive=false;unmark(v.m);for(const e of raiders)if(e.alive&&e.objective===v.proxy)setTarget(e);}
    function check(){if(live().length){changed();return;}if(saved)openExit(X.fim);else fail(X.falha);}
    function save(v){end(v);saved++;v.state='salvo';v.t=0;M.progress.cur=saved;ok(v.pos,1.2);G.fx.pickup(V,0xffe1a0);G.fx.burst(V,0xffd890,18);sfx('portal',{vol:.6});reward(8+stage*3);G.bus.emit('villager:saved',{villager:v.proxy});say(X.falas?.[(saved-1)%X.falas.length]||X.salvo);check();}
    function lose(v){end(v);lost++;v.state='perdido';v.t=0;ok(v.pos,1);G.fx.burst(V,0x7fb8ff,30);sfx('gong',{vol:.6});say(X.perdido);check();}
    return{
      start(){const far=L.pois.filter(p=>p.type!=='clearing').sort((a,b)=>Math.hypot(b.x-E.x,b.z-E.z)-Math.hypot(a.x-E.x,a.z-E.z))[0]||mainPois[0];
        for(let i=0;i<N;i++){const a=i*2.1+rng.range(0,1),s=around(far.x,far.z,1.6,a),variant=(i+rng.int(0,3))%4,pos=new THREE.Vector3(s.x,W.heightAt(s.x,s.z),s.z);
          let rig=null;try{rig=createCharacter(G,'aldeao',{variant});G.scene.add(rig.root);rig.root.position.copy(pos);rig.root.rotation.y=a+Math.PI;}catch(e){console.error(e);}
          const v={rig,pos,yaw:a+Math.PI,state:'parado',i0:i,moving:false,t:0,calm:0,cap:0,quiet:0,who:{speed:[1.9,1.7,1.55][i%3],rate:.9+rng.range(0,.2)},glance:1,done:false,stuck:0,best:1e9};
          v.proxy={kind:'npc',type:'morador',name:'Morador',pos,vel:new THREE.Vector3(),yaw:0,radius:.4,height:1.7,hp:1,maxHp:1,posture:0,maxPosture:1e9,alive:true,state:'idle',villager:v,
            takeHit(){if(!this.alive)return'none';v.cap+=.16;fear(v);ok(v.pos,1.1);G.fx.sparks(V,4);return'hit';}};
          v.m=mark(pos.x,pos.z,'morador','Morador',2.1);list.push(v);}
        total=Math.max(1,Math.hypot(far.x-E.x,far.z-E.z));
        squad(far,1+Math.floor(stage/2));trail(mod?.extra||0);
        mark(E.x,E.z,'destino','Torii',3.2);M.objective=X.inicio;M.progress={cur:0,max:N};},
      interact(){let b=null,bd=1e9;// quem está com medo vem primeiro, depois quem espera: com os três juntos, o toque vai para quem precisa
        for(const v of live()){const d=Math.hypot(v.pos.x-G.player.pos.x,v.pos.z-G.player.pos.z),q=d+(v.state==='medo'?0:v.state==='espera'?10:20);if(d<3.2&&q<bd){bd=q;b=v;}}
        if(!b||!started)return null;
        if(b.state==='medo')return{label:X.calmar,act:()=>{b.state='anda';b.calm=12;b.cap=Math.max(0,b.cap-.5);say(X.calmo);sfx('heal',{vol:.5});}};
        if(b.state==='anda')return Math.hypot(G.input.move.x,G.input.move.y)>.2?null:{low:true,label:X.esperar,act:()=>{b.state='espera';say(X.esperando);sfx('ui_ok');}};
        if(b.state==='espera')return{label:X.seguir,act:()=>{b.state='anda';b.calm=Math.max(b.calm,4);say(X.andando);sfx('ui_ok');}};
        return null;},
      update(dt){const p=G.player.pos;
        if(!started&&live().some(v=>near(v.pos.x,v.pos.z,6.5))){started=true;M.phase='escolta';for(const v of list){v.state='anda';v.calm=3;}sfx('bell',{vol:.6});changed();}
        if(started&&M.phase!=='saida'){const l=live();if(l.length){const prog=1-Math.min(...l.map(v=>Math.hypot(v.pos.x-E.x,v.pos.z-E.z)))/total;if((amb===0&&prog>.18)||(amb===1&&stage>1&&prog>.6)){amb++;ambush();}}}
        for(const v of list){const r=v.rig;
          if(v.done){v.t+=dt;if(r){const k=1-v.t/1.4;if(k<=0){G.scene.remove(r.root);r.dispose();v.rig=null;}else{r.setOpacity?.(k);r.update(dt);}}continue;}
          v.t+=dt;v.calm=Math.max(0,v.calm-dt);
          let grab=null;const dren=Math.hypot(p.x-v.pos.x,p.z-v.pos.z);
          if(started)for(const e of foes)if(e.alive&&Math.hypot(e.pos.x-v.pos.x,e.pos.z-v.pos.z)<2.3&&(dren>6||e.objective===v.proxy)&&e.state!=='stagger'){grab=e;break;}
          if(grab){if(v.state!=='puxado'){v.state='puxado';say(X.puxado);sfx('alert',{pos:v.pos});}v.cap+=dt/9;}
          else{if(v.state==='puxado'){v.state='medo';v.quiet=0;}v.cap=Math.max(0,v.cap-dt/12);
            if(v.state==='anda'&&v.calm<=0&&threat(v.pos.x,v.pos.z,5.5))fear(v);
            if(v.state==='medo'){v.quiet=threat(v.pos.x,v.pos.z,9)?0:v.quiet+dt;if(v.quiet>3.5||v.t>16){v.state='anda';v.calm=6;}}}
          if(v.cap>=1){lose(v);continue;}
          let go=null,speed=v.who.speed;
          if(v.state==='anda'){// seguem Ren, cada um na sua distância (2 a 5 m); perto do torii, vão até ele
            const dE=Math.hypot(E.x-v.pos.x,E.z-v.pos.z);if(dE<2.4){save(v);continue;}
            const home=dE<9&&Math.hypot(E.x-p.x,E.z-p.z)<10,tx=home?E.x:p.x,tz=home?E.z:p.z,d=home?dE:Math.hypot(p.x-v.pos.x,p.z-v.pos.z),slot=home?0:1.8+v.i0*.75;
            v.moving=home||(v.moving?d>slot:d>slot+.7);
            if(v.moving){const dir=W.steer(v.pos.x,v.pos.z,tx,tz,.35),step=Math.min(3,Math.max(.8,d-slot+.5));go=d<1.5||d>4?[tx,tz]:[v.pos.x+dir.x*step,v.pos.z+dir.z*step];
              speed=home?v.who.speed+.6:Math.min(6-v.i0*.15,v.who.speed+Math.max(0,d-slot)*1.6);// perto, andam; ficando para trás, correm
              // encalhado numa quina e longe de Ren: a névoa devolve o passo
              v.stuck+=dt;if(d<v.best-.6){v.best=d;v.stuck=0;}else if(v.stuck>6&&d>slot+3){const s=W.freeSpot(v.pos.x+dir.x*2.5,v.pos.z+dir.z*2.5,6);v.pos.set(s.x,W.heightAt(s.x,s.z),s.z);v.stuck=0;v.best=1e9;}}
            else{v.stuck=0;v.best=1e9;}}
          else if(v.state==='puxado'){const s=W.resolveCircle(v.pos.x+(v.pos.x-E.x)/total*dt*1.1,v.pos.z+(v.pos.z-E.z)/total*dt*1.1,.3);v.pos.x=s.x;v.pos.z=s.z;v.pos.y=W.heightAt(s.x,s.z);v.best=1e9;}
          v.m.x=v.pos.x;v.m.z=v.pos.z;v.m.y=v.pos.y+2.1;const kind=v.state==='medo'||v.state==='puxado'?'medo':'morador';v.m.kind=kind;v.m.quiet=kind==='morador'&&Math.hypot(p.x-v.pos.x,p.z-v.pos.z)<8;v.m.label=v.state==='medo'?'Com medo':v.state==='puxado'?'Puxado!':v.state==='espera'?'Esperando':'Morador';
          if(!r)continue;
          const crouch=v.state==='medo'||v.state==='puxado';if(crouch!==!!v.down){v.down=crouch;r.stop?.();if(crouch){r.locomotion(0,0);r.play('sit',{dur:.8,loop:true});}v.vx=v.vz=0;}
          if(crouch){r.root.position.copy(v.pos);r.root.rotation.y=v.yaw;}
          else{const st=go?{go,speed,arrive:.15,acc:speed>3?7:2.6,dec:speed>2.4?5:undefined}:{wait:1,dur:1e9,look:()=>V.set(p.x,p.y+1.5,p.z),face:Math.atan2(p.x-v.pos.x,p.z-v.pos.z)};
            if(!v.plan||!!v.plan[0].go!==!!go){v.plan=[st];v.i=0;v.in=false;}else Object.assign(v.plan[0],st);v.st=0;stepPlan(W,v,dt,env);r.root.position.copy(v.pos);r.root.rotation.y=v.yaw;}
          if((p.x-v.pos.x)**2+(p.z-v.pos.z)**2<2500)r.update(dt);}
        if(M.phase!=='saida'&&M.status==='active'&&started)M.objective=F(X.objetivo,{n:saved,max:N});},
      dispose(){for(const v of list)if(v.rig){G.scene.remove(v.rig.root);v.rig.dispose();v.rig=null;}},
      villagers:list};
  }

  // ---- quebrar o selo
  const anchors=[],N=stage>2?4:3;let pill,pm,fl,paper,lines,lg,P,veil,sight=1,waves=0,orig=null,cool=0;
  // folga de 1,3 m: a âncora nunca encosta em paliçada ou parede; na água ela boia rente à superfície
  function place(a){const r=Math.min(a.r,L.anchorR||99),s=W.resolveCircle(P.x+Math.sin(a.a)*r,P.z+Math.cos(a.a)*r,1.3);a.x=s.x;a.z=s.z;a.y=Math.max(W.heightAt(s.x,s.z),W.water?.level??-99);}
  function hit(a,n){a.hp-=n;a.flash=.3;a.st.dmg.value=Math.min(1,(3-a.hp)/2.4);ok(a,1.1);G.fx.sparks(V,8);G.fx.burst(V,0x9fe0ff,8);paper.burst(a.x,a.y+1.2,a.z,4);sfx('hit',{pos:V});
    if(a.hp<=0){a.dead=true;a.st.obj.visible=false;unmark(a.m);paper.burst(a.x,a.y+1.1,a.z,26);G.fx.soul?.(V,undefined,1.4);G.fx.burst(V,0xbfeaff,30);G.fx.ring(V,{r:5,color:0x9fd8ff});sfx('pot_break',{pos:V});sfx('bell',{vol:.5});reward(5+stage*2);sight=Math.min(1,sight+.28);M.progress.cur++;say(X.quebrada);changed();
      if(M.progress.cur>=N){G.fx.ring(V.set(P.x,W.heightAt(P.x,P.z)+1,P.z),{r:16,color:0xffe1a0});pill.visible=false;lines.visible=false;veil.remove();sfx('gong');reward(10+stage*5);openExit(X.fim);}}}
  return{
    start(){const p=mainPois.find(q=>q.type==='camp')||mainPois[0],s=W.freeSpot(p.x,p.z,8);P={x:s.x,z:s.z};const y=W.heightAt(P.x,P.z);
      pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uT},vertexShader:'varying vec2 u_;uniform float uT;void main(){u_=uv;vec3 p=position;p.xz*=1.+sin(p.y*1.7-uT*2.)*.12;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader:'varying vec2 u_;uniform float uT;void main(){float s=sin(u_.x*31.4+u_.y*9.-uT*3.)*sin(u_.x*18.8-u_.y*14.-uT*1.7);float a=(.45+.35*s)*(1.-u_.y)*smoothstep(0.,.06,u_.y);gl_FragColor=vec4(mix(vec3(.16,.24,.34),vec3(.62,.82,.95),max(0.,s)),a);}'});
      pill=new THREE.Mesh(new THREE.CylinderGeometry(.75,1.35,11,20,8,true),pm);pill.position.set(P.x,y+5.4,P.z);pill.renderOrder=7;group.add(pill);
      fl=fires(N);group.add(fl.obj);paper=paperBurst();group.add(paper.obj);
      lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*6),3));lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x6fb8e0,transparent:true,opacity:.45,depthWrite:false}));lines.frustumCulled=false;group.add(lines);
      for(let i=0;i<N;i++){const a={a:i*6.283/N+rng.range(-.3,.3),r:rng.range(8,12),w:(.09+.025*stage)*(i%2?-1:1),hp:3,flash:0,i,st:sealStake(i)};group.add(a.st.obj);place(a);a.m={};anchors.push(a);}
      for(let i=0;i<1+stage;i++){const q=around(P.x,P.z,5,i*2.3);foe(['bandido','lanceiro','arqueiro','bruto'][i%4],q.x,q.z,{elite:!!mod?.elites&&i===0});}
      trail(mod?.extra||0);
      veil=document.createElement('div');veil.className='veu-selo';veil.setAttribute('aria-hidden','true');document.getElementById('ui').prepend(veil);
      // os golpes de Ren (o mesmo caminho que quebra caixotes) também quebram as âncoras
      orig=W.breakAt;W.breakAt=(x,z,r)=>{const n=orig(x,z,r),pl=G.player;if(cool<=0)for(const a of anchors){if(a.dead)continue;const dx=a.x-pl.pos.x,dz=a.z-pl.pos.z,d=Math.hypot(dx,dz);
        if(d<3.1&&Math.hypot(a.x-x,a.z-z)<r+1.3){cool=.22;hit(a,pl.state==='heavy'||r>1.6?2:1);break;}}return n;};
      this.m=mark(P.x,P.z,'destino','Pilar',4);M.objective=X.inicio;M.progress={cur:0,max:N};},
    update(dt){cool-=dt;if(M.phase==='saida')paper.update(dt);
      if(M.phase==='busca'&&near(P.x,P.z,19)){M.phase='selo';unmark(this.m);for(const a of anchors)if(!a.dead)a.m=mark(a.x,a.z,'ancora',X.ancora,2.2);sfx('gong',{vol:.7});say(X.fechando);changed();}
      const pl=G.player,attacking=G.input.held('light')||G.input.held('heavy');const L2=lg.attributes.position.array,py=W.heightAt(P.x,P.z)+3.2;
      for(const a of anchors){a.flash=Math.max(0,a.flash-dt);if(!a.dead){
          const close=Math.hypot(a.x-pl.pos.x,a.z-pl.pos.z);a.a+=a.w*dt*(close<3?.12:1);place(a);a.m.x=a.x;a.m.z=a.z;a.m.y=a.y+2.2;
          if(attacking&&close<3&&!threat(pl.pos.x,pl.pos.z,3.5))pl.yaw=Math.atan2(a.x-pl.pos.x,a.z-pl.pos.z);}
        // a estaca flutua um palmo, olha para Ren (os talismãs de frente) e treme ao apanhar
        const h=a.y+.16+Math.sin(G.time*1.7+a.i)*.08,o=a.st.obj;o.position.set(a.x+Math.sin(G.time*60)*a.flash*.12,h,a.z);o.rotation.set(0,Math.atan2(pl.pos.x-a.x,pl.pos.z-a.z),Math.sin(G.time*1.1+a.i*2)*.04);a.st.flash.value=a.flash;
        fl.set(a.i,a.x,h+.92,a.z,a.dead?0:1,.62,a.y);
        L2.set(a.dead?[P.x,py,P.z,P.x,py,P.z]:[P.x,py,P.z,a.x,h+1.45,a.z],a.i*6);}
      paper.update(dt);
      lg.attributes.position.needsUpdate=true;
      if(M.phase==='selo'){sight=Math.max(0,sight-dt/(95-stage*10));M.objective=F(X.objetivo,{n:M.progress.cur,max:N});
        if((waves===0&&sight<.6)||(waves===1&&sight<.15)){waves++;const E=entries();for(let i=0;i<stage;i++){const s=E[(i+waves)%E.length];const e=foe(i?'lanceiro':'bandido',s.x+i,s.z+i,{aggro:true});G.fx.dust(e.pos,6);}sfx('wave');}
        if(veil.isConnected){veil.hidden=G.state!=='play';veil.style.opacity=1;veil.style.transform=`translate(-50%,-50%) scale(${(.52+.68*sight).toFixed(3)})`;}}
      else veil.style.opacity=0;},
    dispose(){if(orig)W.breakAt=orig;veil?.remove();fl?.dispose();paper?.dispose();for(const a of anchors)a.st.dispose();if(pill)drop(pill,lines);},
    anchors};
}
