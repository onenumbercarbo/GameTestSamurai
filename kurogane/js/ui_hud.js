// HUD de jogo: minimapa, objetivo, vitalidade, habilidades, barras de inimigos, chefe e números de dano.
import * as THREE from 'three';
import {el,reduced,fmtDist,fmtTime} from './ui_dom.js';
import {icon,iconPaths} from './icons.js';
import {clamp} from './util.js';
import {MATS,MAT} from './home_data.js';
import {matIcon} from './ui_home.js';
import {seqEl} from './ui_home2.js';
import {COMBOS} from './home_data2.js';
const KEY={light:['Clique','X'],heavy:['Dir.','Y'],guard:['F','LB'],dodge:['Espaço','A'],bow:['R','LT'],heal:['Q','R3'],lock:['T','RB'],interact:['E','B'],pause:['Esc','≡']};
export function createHUD(G,root){
  const hud=el('div','hud');hud.hidden=true;root.append(hud);
  const set=(e,v)=>{if(e._v!==v){e._v=v;e.textContent=v;}},bar=(e,v)=>{v=Math.round(clamp(v)*1000)/1000;if(e._b!==v){e._b=v;e.style.transform=`scaleX(${v})`;}},cls=(e,c,b)=>{const k='_c'+c;if(e[k]!==b){e[k]=b;e.classList.toggle(c,b);}};
  // minimapa + objetivo
  const dpr=Math.min(2,devicePixelRatio||1),mc=el('canvas','mm-c'),SZ=132;mc.width=mc.height=SZ*dpr;const mx=mc.getContext('2d');const oT=el('p','ob-t'),oD=el('p','ob-d'),oP=el('div','ob-p');
  const tl=el('div','hud-tl',el('div','mm',mc),el('div','ob',el('span','ob-i',icon('caca')),el('div','ob-x',oT,oD,oP)));hud.append(tl);
  // vitalidade
  const hpF=el('i','f'),hpL=el('i','l'),stF=el('i','f'),poF=el('i','f'),hpN=el('span','hp-n');const po=el('div','b po',poF),hpB=el('div','b hp',hpL,hpF),stB=el('div','b st',stF);const prompt=el('button','prompt');prompt.type='button';prompt.hidden=true;const pk=el('kbd'),pt=el('span');prompt.append(pk,pt);
  const alF=el('i','f'),alN=el('span'),aly=el('div','aly',alN,el('div','b hp',alF));aly.hidden=true;
  // estoque da casa e avisos de coleta
  const stk={},stE=el('div','stk',...[...MATS.map(m=>[m.id,m.name,matIcon(m.id)]),['eco','Ecos',icon('eco','m-eco')]].map(([id,n,ic])=>{const b=el('b'),e=el('span','mt',ic,b);e.title=n;stk[id]={b,e};return e;}));const lootE=el('div','loot');hud.append(stE,lootE);const lines=new Map();
  G.bus.on('loot',({id,n})=>{const m=MAT[id];if(!m||!shown)return;let l=lines.get(id);if(!l){const b=el('b'),e=el('div','lt',matIcon(id),b,el('span','',m.name));l={n:0,b,e};lines.set(id,l);lootE.append(e);}l.n+=n;l.b.textContent='+'+l.n;l.e.classList.remove('hit');void l.e.offsetWidth;l.e.classList.add('hit');clearTimeout(l.t);l.t=setTimeout(()=>{l.e.classList.add('out');lines.delete(id);setTimeout(()=>l.e.remove(),350);},2600);});
  let home=null;const vit=el('div','vit',aly,po,hpB,stB,hpN);hud.append(vit,prompt);const pr=n=>e=>{e.preventDefault();n?G.input.press('interact'):G.input.release('interact');};prompt.addEventListener('pointerdown',pr(1));for(const k of['pointerup','pointercancel','pointerleave'])prompt.addEventListener(k,pr(0));
  // combo: nome em pincelada, e a conta discreta de golpes seguidos
  const cbN=el('b'),cbS=el('span','cq'),cb=el('div','cmb',cbS,cbN);cb.hidden=true;const chN=el('b'),ch=el('div','chn',chN,el('span','','golpes'));let hits=0,hitT=0,cbT=0;hud.append(cb,ch);
  G.bus.on('combo',o=>{if(!shown||!o)return;const c=COMBOS.find(k=>k.id===o.id);cbN.textContent=o.name||c?.name||'';if(!cbN.textContent)return;cbS.replaceChildren(...(c&&c.seq.length>1?[seqEl(c)]:[]));cb.hidden=false;cb.classList.remove('on');void cb.offsetWidth;cb.classList.add('on');cbT=1.7;});
  G.bus.on('enemy:hit',o=>{if(!shown||o?.kind==='burn'||G.atHome)return;hits++;hitT=2.2;if(hits>2){chN.textContent=hits;ch.classList.add('on');ch.classList.remove('hit');void ch.offsetWidth;ch.classList.add('hit');}});
  // pedido concluído no meio da jornada
  const rqT=el('b'),rq=el('div','rqd',el('span','ri',icon('pedidos')),el('span','',el('small','','Pedido cumprido'),rqT));rq.hidden=true;hud.append(rq);const rqL=[];let rqW=0;
  G.bus.on('request:done',o=>{const q=o?.req;if(q)rqL.push(q);});
  // ecos parados: lembra que o altar os gasta
  const alT=el('span'),alH=el('div','alh',icon('altar','m-eco'),alT);alH.hidden=true;hud.append(alH);let alK=0;const pf=el('div','perf');pf.hidden=true;hud.append(pf);let pfT=0,pn=0,pt0=0;const QN={baixa:'baixa',media:'média',alta:'alta'};
  // habilidades (teclado/controle)
  const sk={};const dia=(n,ic,c)=>{const k=el('kbd'),d=el('div','dia '+c,el('i','dm'),icon(ic),k);sk[n]={d,k};return d;};const fl=el('b','cnt'),ar=el('b','cnt');
  const heal=dia('heal','frasco','d-heal');heal.append(fl);const bow=dia('bow','arco','d-bow');bow.append(ar);
  const skills=el('div','skills',heal,el('div','cross',dia('heavy','pesado','d-up'),dia('guard','aparar','d-right'),bow,dia('dodge','esquiva','d-down'),dia('light','espada','d-mid')));hud.append(skills);
  // mira, trava, marcadores
  const ret=el('div','ret'),lockE=el('div','lockm');hud.append(ret,lockE);const mk=[];for(let i=0;i<5;i++){const t=el('span'),a=el('i','ar'),e=el('div','mk',el('i','dm'),icon('caca'),t,a);e.hidden=true;hud.append(e);mk.push({e,t,a,k:''});}
  // barras dos inimigos
  const eb=[];for(let i=0;i<9;i++){const h=el('i','f'),p=el('i','f'),n=el('span','nm'),e=el('div','eb',n,el('div','b hp',h),el('div','b po',p));e.hidden=true;hud.append(e);eb.push({e,h,p,n});}
  // chefe
  const bn=el('span','bb-n'),bh=el('i','f'),bl=el('i','l'),bp=el('i','f'),bb=el('div','bb',el('div','bb-t',icon('boss'),bn),el('div','b hp',bl,bh),el('div','b po',bp));bb.hidden=true;hud.append(bb);let boss=null,bLag=1;
  // números
  const dn=[];for(let i=0;i<22;i++){const e=el('div','dn');hud.append(e);dn.push(e);}let di=0;
  const v=new THREE.Vector3();let W=innerWidth,H=innerHeight;addEventListener('resize',()=>{W=innerWidth;H=innerHeight;});
  const proj=(x,y,z)=>{v.set(x,y,z).applyMatrix4(G.camera.matrixWorldInverse);const b=v.z>-.1;v.applyMatrix4(G.camera.projectionMatrix);if(b){v.x=-v.x;v.y=-v.y;}return b;};
  let hpLag=1,mt=0,dev='',ph=1,shown=false,lastObj='',alertOn=false;const nearE=[];
  const at=(e,x,y)=>{e.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;};
  const paperC=(()=>{const c=document.createElement('canvas');c.width=c.height=8;return c;})();
  function minimap(){const p=G.player,w=G.world;if(!p||!w)return;const s=SZ*dpr,c=s/2,R=c-3*dpr,view=38,k=R/view,yaw=G.cam.yaw;mx.setTransform(1,0,0,1,0,0);mx.clearRect(0,0,s,s);mx.save();mx.beginPath();mx.arc(c,c,R,0,7);mx.clip();mx.fillStyle='#1a2022';mx.fillRect(0,0,s,s);mx.save();mx.translate(c,c);mx.rotate(yaw-Math.PI);
    if(w.minimap){const m=w.minimap,ws=(w.size||150)*k;mx.globalAlpha=.92;mx.drawImage(m,-(p.pos.x/(w.size||150)+.5)*ws,-(p.pos.z/(w.size||150)+.5)*ws,ws,ws);mx.globalAlpha=1;}mx.restore();
    const g=mx.createRadialGradient(c,c,R*.55,c,c,R);g.addColorStop(0,'rgba(10,13,15,0)');g.addColorStop(1,'rgba(10,13,15,.72)');mx.fillStyle=g;mx.fillRect(0,0,s,s);mx.restore();
    const cs=Math.cos(yaw),sn=Math.sin(yaw);const loc=(x,z)=>{const dx=x-p.pos.x,dz=z-p.pos.z;return[(-dx*cs+dz*sn)*k,-(dx*sn+dz*cs)*k];};
    for(const e of G.enemies){if(!e.alive)continue;const q=loc(e.pos.x,e.pos.z),d=Math.hypot(q[0],q[1]);if(d>R-3*dpr)continue;mx.fillStyle=e.kind==='boss'?'#ff6a3c':'#d8402f';mx.beginPath();mx.arc(c+q[0],c+q[1],(e.kind==='boss'?5:e.type==='capitao'?3.8:2.7)*dpr,0,7);mx.fill();}
    for(const m of G.mission?.markers||[]){const q=loc(m.x,m.z),d=Math.hypot(q[0],q[1]),L=R-8*dpr,f=d>L?L/d:1;const X=c+q[0]*f,Y=c+q[1]*f,z=(m.kind==='saida'?6:5.4)*dpr;mx.beginPath();mx.moveTo(X,Y-z);mx.lineTo(X+z,Y);mx.lineTo(X,Y+z);mx.lineTo(X-z,Y);mx.closePath();mx.fillStyle='rgba(16,16,14,.9)';mx.fill();mx.strokeStyle=/refem|fogo|ancora/.test(m.kind)?'#9fd2e0':m.kind==='medo'?'#ff9a7a':m.kind==='morador'?'#bfe0b4':m.kind==='mare'?'#7fb8a8':/saida|destino/.test(m.kind)?'#f4ecd8':'#e2b65c';mx.lineWidth=1.8*dpr;mx.stroke();mx.fillStyle=mx.strokeStyle;mx.beginPath();mx.arc(X,Y,1.6*dpr,0,7);mx.fill();}
    const n=[-(0)*k,0];{const nx=cs*0+(-1)*sn,ny=-(0*sn+(-1)*cs);const L=R-1*dpr;mx.fillStyle='rgba(239,232,216,.95)';mx.font=`700 ${13*dpr}px 'Zen Kaku Gothic New',sans-serif`;mx.textAlign='center';mx.textBaseline='middle';mx.fillText('N',c+nx*(L-7*dpr),c+ny*(L-7*dpr));}
    mx.strokeStyle='rgba(239,232,216,.55)';mx.lineWidth=1.3*dpr;mx.beginPath();mx.arc(c,c,R+.5*dpr,0,7);mx.stroke();mx.strokeStyle=alertOn?'rgba(216,64,47,.9)':'rgba(201,163,90,.75)';mx.lineWidth=2*dpr;for(let i=0;i<4;i++){const a=i*Math.PI/2+.45;mx.beginPath();mx.arc(c,c,R+.5*dpr,a,a+.67);mx.stroke();}
    mx.save();mx.translate(c,c);mx.rotate(-(p.yaw-yaw));mx.fillStyle='#f6efdf';mx.strokeStyle='#14171b';mx.lineWidth=1.2*dpr;mx.beginPath();mx.moveTo(0,-7*dpr);mx.lineTo(5*dpr,5.5*dpr);mx.lineTo(0,2.6*dpr);mx.lineTo(-5*dpr,5.5*dpr);mx.closePath();mx.fill();mx.stroke();mx.restore();}
  G.bus.on('alert',o=>{alertOn=!!(o&&o.on);});G.bus.on('boss:phase',o=>{if(o&&o.phase){bb.classList.remove('bbfase');void bb.offsetWidth;bb.classList.add('bbfase');}});G.bus.on('player:hit',()=>{vit.classList.remove('hit');void vit.offsetWidth;vit.classList.add('hit');});
  return{el:hud,
    show(b){shown=!!b;hud.hidden=!b;if(!b){prompt.hidden=true;}else{hpLag=1;mt=0;}},get shown(){return shown;},
    promptEl:prompt,
    prompt(t,off){pk.hidden=!!off;prompt.classList.toggle('info',!!off);if(!t){if(!prompt.hidden){prompt.hidden=true;G.input.release('interact');}prompt._v=null;return;}if(prompt._v!==t){prompt._v=t;pt.textContent=t;}prompt.hidden=false;},
    boss(b){boss=b||null;bb.hidden=!b;tl.classList.toggle('boss',!!b);if(b){bLag=1;set(bn,b.name==='Gorō'?'Gorō, o Portão de Ferro':b.name||'Chefe');}},
    dmg(p,val,type='normal'){if(!shown||!p)return;const d=dn[di++%dn.length];G.camera.updateMatrixWorld();if(proj(p.x,p.y+.3,p.z)||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return;const x=(v.x*.5+.5)*W+(Math.random()-.5)*38,y=(-v.y*.5+.5)*H-8;const n=typeof val==='number'?Math.round(val):val;d.className='dn';d.textContent=type==='block'?'bloqueio':type==='heal'?`+${n}`:String(n);d.style.left=x+'px';d.style.top=y+'px';void d.offsetWidth;d.className='dn on t-'+type;},
    update(dt){if(!shown)return;const p=G.player;if(!p)return;const play=G.state==='play';cls(hud,'dim',!play);if(home!==!!G.atHome){home=!!G.atHome;hud.classList.toggle('home',home);hits=0;ch.classList.remove('on');alK=0;}
      if(cbT>0&&(cbT-=dt)<=0){cb.classList.remove('on');cb.hidden=true;}if(hitT>0&&(hitT-=dt)<=0){hits=0;ch.classList.remove('on');}
      if(rqW>0){if((rqW-=dt)<=0){rq.classList.remove('on');rq.hidden=true;}}else if(rqL.length&&play&&!root.classList.contains('ban-up')){const q=rqL.shift(),d=G.home?.reqDef(q);if(d){rqT.textContent=d.title;rq.hidden=false;void rq.offsetWidth;rq.classList.add('on');rqW=3.4;G.audio?.sfx?.('request');}}
      if((pfT-=dt)<=0){pfT=.5;const on=!!G.settings.showPerf;if(pf.hidden===on)pf.hidden=!on;if(on){const i=G.perfInfo?.(),P=G.perf;if(i&&P){const f=P.t>pt0?Math.round((P.n-pn)/(P.t-pt0)):i.fps;pn=P.n;pt0=P.t;set(pf,`${f} qps · ${i.w}×${i.h} · ${QN[i.q]||i.q}${i.trava===30?' · trava 30':''}`);}}
        let t='';if(home&&G.meta.echoes>=20&&G.home?.goal?.().station!=='altar'){let u=null,c=1e9;for(const q of G.meta.UPGRADES)if(G.meta.canBuy(q.id)){const v=q.cost(G.meta.level(q.id));if(v<c){c=v;u=q;}}if(u)t=`Ecos guardados não lutam. No altar: ${u.name}, por ${c}.`;}if(alH.hidden===!!t)alH.hidden=!t;set(alT,t);}
      if(home){for(const k in stk){const v=k==='eco'?G.meta.echoes:G.home?.mat(k)||0;if(stk[k].v!==v){stk[k].v=v;stk[k].b.textContent=v;stk[k].e.classList.toggle('zero',!v);if(k==='tinta')stk[k].e.style.display=v?'':'none';}}}
      const co=home?null:G.run?.companion,al=co?.ally;if(aly.hidden===!!co)aly.hidden=!co;if(co){const fell=co.fell||(al&&al.hp<=0);set(alN,fell?`${co.student.name} caiu`:co.student.name);cls(aly,'fell',!!fell);bar(alF,al?al.hp/(al.maxHp||1):co.hp??1);}
      const h=p.hp/p.maxHp;hpLag=hpLag>h?Math.max(h,hpLag-dt*.45):h;bar(hpF,h);bar(hpL,hpLag);bar(stF,(p.stamina??1)/(p.maxStamina||1));bar(poF,(p.posture||0)/(p.maxPosture||1));cls(po,'on',(p.posture||0)>1);cls(hpB,'low',h<.3);cls(stB,'low',(p.stamina??1)/(p.maxStamina||1)<.18);set(hpN,`${Math.max(0,Math.ceil(p.hp))} / ${Math.round(p.maxHp)}`);
      set(fl,String(p.flasks??0));set(ar,String(p.arrows??0));cls(heal,'off',!p.flasks);cls(bow,'off',!p.arrows);if(this.touch)this.touch.sync(p,set,cls);
      const dv=G.input.device;if(dv!==dev){dev=dv;const i=dv==='pad'?1:0;for(const k in sk)sk[k].k.textContent=KEY[k][i];pk.textContent=dv==='touch'?'Toque':KEY.interact[i];}
      for(const[k,a]of[['light','light'],['heavy','heavy'],['guard','guard'],['bow','bow'],['dodge','dodge'],['heal','heal']])cls(sk[k].d,'act',G.input.held(a));
      const m=G.mission,mm=m?.markers;let obj=m?m.objective||m.title||'':boss?'Liberte '+(boss.name||'o chefe'):'';set(oT,obj);const ty=m?m.type:'boss';if(ty!==lastObj){lastObj=ty;tl.querySelector('.ob-i').replaceChildren(icon(ty));}
      let bd=1e9;if(mm)for(const q of mm){if(q.quiet)continue;const d=Math.hypot(q.x-p.pos.x,q.z-p.pos.z);if(d<bd)bd=d;}else if(boss)bd=Math.hypot(boss.pos.x-p.pos.x,boss.pos.z-p.pos.z);const tm=m&&m.timer!=null?` · ${fmtTime(m.timer)}`:'';set(oD,bd<1e9?fmtDist(bd)+tm:tm.slice(3));
      const pg=m?.progress;if(pg&&pg.max>1){oP.hidden=false;if(pg.max<=8){const key=pg.cur+'/'+pg.max;if(oP._k!==key){oP._k=key;oP.className='ob-p';oP.replaceChildren(...Array.from({length:pg.max},(_,i)=>el('i',i<pg.cur?'on':'')));}}else{const key='b'+pg.max;if(oP._k!==key){oP._k=key;oP.className='ob-p bar';oP.replaceChildren(el('i'));}bar(oP.firstChild,pg.cur/pg.max);}}else oP.hidden=true;
      mt-=dt;if(mt<=0){mt=G.isTouch?.1:.066;minimap();tl._h=tl.offsetHeight;tl._w=tl.offsetWidth;tl._l=tl.offsetLeft;tl._t=tl.offsetTop;}// medidas do canto lidas junto: nunca forçar layout a cada quadro
      G.camera.updateMatrixWorld();
      // marcadores na tela
      const N=mm?Math.min(mk.length,mm.length):0;for(let i=0;i<mk.length;i++){const q=mk[i];if(i>=N||!play){if(!q.e.hidden)q.e.hidden=true;continue;}const o=mm[i];const y=(G.world?.heightAt?G.world.heightAt(o.x,o.z):0)+2.7+(o.y&&o.y>5?0:0);const b=proj(o.x,y,o.z);let x=v.x,Y=v.y;const lx=1-64/W,ly=1-96/H*1.2;let off=b||Math.abs(x)>lx||Math.abs(Y)>ly;if(off){const s=Math.max(Math.abs(x)/lx,Math.abs(Y)/ly)||1;x/=s;Y/=s;}const kk=o.kind+(o.icon||m.type);if(q.k!==kk){q.k=kk;q.e.className='mk k-'+o.kind;q.e.querySelector('svg').replaceWith(icon(o.kind==='saida'?'saida':o.kind==='refem'?'resgate':o.kind==='santuario'?'altar':o.icon||m.type));}
        const d=Math.hypot(o.x-p.pos.x,o.z-p.pos.z);let nm=false;if(o.label&&!home)for(const e of G.enemies)if(e.alive&&e.name===o.label&&(e.elite||e.type==='capitao')&&(e.alert||e.elite||e.hp<e.maxHp)&&Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z)<=26){nm=true;break;}q.e.hidden=(!off&&d<2.5)||(!!o.quiet&&(off||d>24));const txt=(!home&&!off&&(d<12||nm)?'':(o.label&&!off&&Math.abs(x)<1-150/W?o.label+' · ':'')+Math.round(d)+' m');cls(q.e,'off',!!off);{let X=(x*.5+.5)*W,Z=(-Y*.5+.5)*H;{const by=(tl._t||0)+(tl._h||0)+34;if(X<(tl._l||0)+(tl._w||0)+(off?30:0)&&Z<by)Z=by;if(off&&G.isTouch&&X>W*.62&&Z>H*.42)Z=H*.42;{const low=H-(!G.isTouch?96:H>W?420:150);if(off&&Math.abs(X-W/2)<W*.3&&Z>low)Z=low;}}q.X=X;q.Z=nm&&!off?Math.max(20,Z-34):Z;q.d=d;q.txt=txt;q.isOff=off;q.kind=o.kind;}if(off)q.a.style.transform=`rotate(${(Math.atan2(-Y*H,x*W)).toFixed(3)}rad) translateX(25px)`;}
      // dois marcadores juntos: só o mais próximo fala; na borda, empilham com folga e os repetidos somem
      {const L=mk.slice(0,N).filter(q=>play&&!q.e.hidden).sort((a,b)=>a.d-b.d),done=[];
        for(const q of L){let mute=false,drop=false,moved=0;
          for(let k=0;k<done.length;k++){const o=done[k],dx=Math.abs(q.X-o.X),dy=Math.abs(q.Z-o.Z);if(Math.hypot(dx,dy)>=70&&!(dx<130&&dy<34))continue;
            if(q.isOff){if(o.kind===q.kind){drop=true;break;}if(dx<70&&dy<50&&moved<5){moved++;q.Z=o.Z+(o.Z>H*.4?-50:50);k=-1;}}else mute=true;}
          if(drop){q.e.hidden=true;continue;}set(q.t,mute?'':q.txt);at(q.e,q.X,q.Z);done.push(q);}}
      // inimigos
      let n=0;const tg=G.cam.target;if(play)for(const e of G.enemies){if(n>=eb.length)break;if(!e.alive||e.kind==='boss')continue;const d=Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z);if(d>26||!(e.hp<e.maxHp||e.alert||e.posture>1||e===tg||e.elite))continue;if(proj(e.pos.x,e.pos.y+(e.height||1.8)*1.0+.42,e.pos.z)||Math.abs(v.x)>1.05||Math.abs(v.y)>1.05)continue;const q=eb[n++];q.e.hidden=false;const s=clamp(1.15-d*.022,.62,1.05);q.e.style.transform=`translate3d(${((v.x*.5+.5)*W).toFixed(1)}px,${((-v.y*.5+.5)*H).toFixed(1)}px,0) scale(${s.toFixed(2)})`;bar(q.h,e.hp/e.maxHp);bar(q.p,(e.posture||0)/(e.maxPosture||1));const nm=e.elite||e.type==='capitao'?e.name||'':'';if(q.n._v!==nm){set(q.n,nm);q.n.hidden=!nm;}cls(q.e,'brk',e.state==='broken'||e.state==='stagger'||(e.posture||0)>=(e.maxPosture||1e9));}
      for(let i=n;i<eb.length;i++)if(!eb[i].e.hidden)eb[i].e.hidden=true;
      if(boss){const q=boss.hp/boss.maxHp;bLag=bLag>q?Math.max(q,bLag-dt*.16):q;bar(bh,q);bar(bl,bLag);bar(bp,(boss.posture||0)/(boss.maxPosture||1));}
      cls(ret,'on',!!p.aiming&&play);let L=false;if(tg&&tg.alive&&play){L=!proj(tg.pos.x,tg.pos.y+(tg.height||1.8)*.62,tg.pos.z);if(L)at(lockE,(v.x*.5+.5)*W,(-v.y*.5+.5)*H);}cls(lockE,'on',L);
    }};
}
