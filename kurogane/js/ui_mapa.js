// Mapa da província: escolhe a região ao sair pelo torii. A névoa cobre o que ainda não abriu e recua conforme as lareiras acendem.
import {el,btn,reduced} from './ui_dom.js';
import {icon} from './icons.js';
import {makeRng} from './util.js';
import {REGIONS,REGION,MAPA,fillText as F,hearths,hearthLevel,isOpen} from './regions.js';
import {MAT} from './home_data.js';

function paint(data){
  const W=600,H=640,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),r=makeRng(91),lv=hearthLevel(data),P=(id)=>[REGION[id].pos[0]*W,REGION[id].pos[1]*H];
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3c4a4c');g.addColorStop(1,'#546150');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let i=0;i<240;i++){x.save();x.translate(r.range(0,W),r.range(0,H));x.rotate(-.4);x.fillStyle=r.chance(.5)?'rgba(226,214,178,.045)':'rgba(4,14,12,.08)';x.fillRect(0,0,r.range(40,150),r.range(6,26));x.restore();}
  const peak=(cx,cy,w,h,body,cap)=>{x.fillStyle=body;x.beginPath();x.moveTo(cx-w,cy);x.lineTo(cx-w*.1,cy-h);x.lineTo(cx+w*.12,cy-h*.82);x.lineTo(cx+w,cy);x.fill();if(cap){x.fillStyle=cap;x.beginPath();x.moveTo(cx-w*.42,cy-h*.62);x.lineTo(cx-w*.1,cy-h);x.lineTo(cx+w*.12,cy-h*.82);x.lineTo(cx+w*.36,cy-h*.6);x.lineTo(cx+w*.08,cy-h*.68);x.lineTo(cx-w*.14,cy-h*.55);x.fill();}};
  // montanha nevada
  const[mx,my]=P('montanha');for(const[dx,dy,w,h]of[[-70,36,70,82],[44,30,86,100],[-8,44,104,132]])peak(mx+dx,my+dy,w,h,'#4a5c66','#dfe6e4');
  // castelo em cinzas
  const[cx,cy]=P('castelo');peak(cx,cy+54,150,70,'#3a3634');x.fillStyle='#1f1b1c';for(let i=0;i<4;i++){const w=78-i*16,y=cy+8-i*24;x.fillRect(cx-w*.36,y-16,w*.72,18);x.beginPath();x.moveTo(cx-w*.72,y-13);x.quadraticCurveTo(cx,y-36,cx+w*.72,y-13);x.quadraticCurveTo(cx,y-24,cx-w*.72,y-13);x.fill();}
  // rio e vila alagada
  x.strokeStyle='#6f9aa4';x.lineCap='round';x.lineWidth=15;x.beginPath();x.moveTo(mx+30,my+50);x.bezierCurveTo(W*.62,H*.4,W*.42,H*.6,W*.72,H*.66);x.bezierCurveTo(W*.95,H*.72,W*.8,H*.86,W*1.02,H*.95);x.stroke();
  const[vx,vy]=P('alagada');x.fillStyle='rgba(111,154,164,.9)';x.beginPath();x.ellipse(vx+4,vy+18,92,44,-.1,0,7);x.fill();for(const[dx,dy]of[[-46,14],[-4,30],[40,6],[22,36]]){x.fillStyle='#2a2320';x.beginPath();x.moveTo(vx+dx-22,vy+dy);x.lineTo(vx+dx,vy+dy-18);x.lineTo(vx+dx+22,vy+dy);x.fill();}
  // pinheiros
  const tree=(tx,ty,s,c1)=>{x.fillStyle=c1;for(let k=0;k<3;k++){x.beginPath();x.moveTo(tx-s*(1-k*.22),ty-k*s*.6);x.lineTo(tx,ty-s*(1.1+k*.6));x.lineTo(tx+s*(1-k*.22),ty-k*s*.6);x.fill();}};
  const[px,py]=P('pinheiros');for(let i=0;i<60;i++){const a=r.range(0,6.28),d=r.range(30,118);tree(px+Math.cos(a)*d*1.25,py+Math.sin(a)*d*.62+14,r.range(8,15),r.chance(.5)?'#1d3226':'#2b4534');}
  // trilhas a partir da Casa do Sino
  const home=[W*.5,H*.9];x.setLineDash([3,12]);x.lineWidth=5;x.strokeStyle='rgba(244,232,200,.75)';let from=home;for(const id of['pinheiros','alagada','montanha','castelo']){const to=P(id);x.beginPath();x.moveTo(from[0],from[1]);x.quadraticCurveTo((from[0]+to[0])/2+30,(from[1]+to[1])/2+24,to[0],to[1]);x.stroke();from=to;}x.setLineDash([]);
  // névoa: fecha a província e abre um clarão ao redor de casa, maior a cada marco
  const fog=document.createElement('canvas');fog.width=W;fog.height=H;const f=fog.getContext('2d'),puff=(X,Y,R,a)=>{const q=f.createRadialGradient(X,Y,0,X,Y,R);q.addColorStop(0,`rgba(196,212,214,${a})`);q.addColorStop(1,'rgba(196,212,214,0)');f.fillStyle=q;f.fillRect(X-R,Y-R,R*2,R*2);};
  for(let i=0;i<130;i++)puff(r.range(0,W),r.range(0,H*.93),r.range(34,88),r.range(.08,.2));
  for(const R of REGIONS)if(!isOpen(R.id,data)){const[X,Y]=P(R.id);for(let i=0;i<8;i++)puff(X+r.range(-70,70),Y+r.range(-40,30),r.range(36,70),.3);}
  f.globalCompositeOperation='destination-out';for(const[X,Y,R]of[[home[0],home[1],120+lv*34],[px,py,110+lv*8]]){const q=f.createRadialGradient(X,Y,R*.35,X,Y,R);q.addColorStop(0,'rgba(0,0,0,.95)');q.addColorStop(1,'rgba(0,0,0,0)');f.fillStyle=q;f.fillRect(X-R,Y-R,R*2,R*2);}
  x.drawImage(fog,0,0);
  // a Casa do Sino e as janelas acesas
  x.fillStyle='#211a17';x.fillRect(home[0]-19,home[1]-8,38,22);x.fillStyle='#b8392a';x.beginPath();x.moveTo(home[0]-30,home[1]-6);x.lineTo(home[0],home[1]-28);x.lineTo(home[0]+30,home[1]-6);x.fill();
  const lights=Math.min(130,hearths(data));for(let i=0;i<lights;i++){const a=r.range(0,6.28),d=28+Math.sqrt(r.range(0,1))*(34+lv*30),X=home[0]+Math.cos(a)*d*1.5,Y=Math.min(H-8,home[1]+Math.sin(a)*d*.55);const q=x.createRadialGradient(X,Y,0,X,Y,9);q.addColorStop(0,'rgba(255,214,130,.95)');q.addColorStop(.3,'rgba(255,170,70,.55)');q.addColorStop(1,'rgba(255,170,70,0)');x.fillStyle=q;x.fillRect(X-9,Y-9,18,18);}
  return c;
}

export function createMapScreen(G,root,menus){
  const sfx=menus.sfx;
  return function map(){return new Promise(res=>{
    const e=el('section','scr mapa');e.setAttribute('role','dialog');e.setAttribute('aria-label',MAPA.titulo);root.append(e);
    const data=G.meta.data,area=el('div','mp-map'),side=el('div','mp-side'),info=el('div','mp-info'),foot=el('footer','mp-foot');let sel=data.region&&isOpen(data.region,data)?data.region:'pinheiros',M=null,done=false;
    const end=v=>{if(done)return;done=true;M.close();e.classList.add('out');e.inert=true;setTimeout(()=>e.remove(),reduced()?10:320);res(v);};
    const back=()=>{sfx('ui_back');end(null);};
    const nodes=REGIONS.map(R=>{const b=btn('mp-node'+(isOpen(R.id,data)?'':' lk'),()=>{sfx(isOpen(R.id,data)?'ui_move':'ui_back');sel=R.id;draw();},el('span','mp-dot',icon(isOpen(R.id,data)?'portao':'selo')),el('b','',R.nome));b.dataset.k='r_'+R.id;b.style.left=R.pos[0]*100+'%';b.style.top=R.pos[1]*100+'%';b.setAttribute('aria-label',R.nome+(R.aberta?'':': '+MAPA.bloqueada));return b;});
    let cv=null;const repaint=()=>{const c=paint(data);c.className='mp-canvas';c.setAttribute('aria-hidden','true');if(cv)cv.replaceWith(c);else area.prepend(c);cv=c;};
    area.append(...nodes);repaint();
    const go=btn('go',()=>{if(!isOpen(sel,data)){sfx('ui_back');return;}sfx('gong');end(sel);},el('span',''));go.dataset.k='mpgo';
    const x=btn('x',back,MAPA.voltar);x.dataset.k='mpx';foot.append(x,go);
    const cost=G.meta.hearthCost(),light=btn('mp-light',()=>{if(!G.meta.lightHearth()){sfx('ui_back');return;}sfx('bell');repaint();draw();G.ui.toast(MAPA.acesa);});light.dataset.k='mplight';
    function draw(){
      const R=REGION[sel],ab=isOpen(sel,data),st=data.regions?.[sel]||{};for(const b of nodes)b.classList.toggle('sel',b.dataset.k==='r_'+sel);
      info.replaceChildren(...[el('h3','',R.nome),el('p','mp-desc',ab?R.desc:MAPA.bloqueada),
        el('p','mp-line',icon('boss'),el('span','',F(MAPA.chefe,{nome:R.chefeNome}))),
        ab?el('p','mp-line',icon('mon'),el('span','',st.wins?F(MAPA.vencida,{n:st.wins}):st.best?F(MAPA.melhor,{n:Math.min(4,st.best)}):MAPA.nunca||MAPA.nova)):null,
        el('p','mp-res',el('small','',MAPA.recursos),...R.recursos.map(id=>{const s=el('span','',icon(MAT[id].icon,'m-'+id),MAT[id].name);return s;}))].filter(Boolean));
      go.disabled=!ab;go.firstChild.textContent=ab?F(MAPA.seguir,{nome:R.nome}):MAPA.bloqueada;
      const c=G.meta.hearthCost(),ok=G.meta.canLight();light.classList.toggle('no',!ok);
      light.replaceChildren(el('b','',MAPA.acender),el('span','',...Object.entries(c.mats).map(([id,n])=>el('i','',icon(MAT[id].icon,'m-'+id),`${Math.min(999,G.home.mat(id))}/${n}`)),el('i','',icon('eco','m-eco'),`${Math.min(9999,G.meta.echoes)}/${c.echo}`)));
      count.replaceChildren(el('b','',String(hearths(data))),el('span','',MAPA.lareiras),el('small','',F(MAPA.libertos,{n:data.stats.freed||0})));
    }
    const count=el('p','mp-hearth');void cost;
    side.append(el('header','mp-head',el('h2','',MAPA.titulo),el('p','',MAPA.sub)),el('div','mp-scroll',info,count,light),foot);e.append(area,side);
    M=menus.open(e,{back,first:()=>go});draw();
  });};
}
