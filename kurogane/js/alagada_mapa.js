// Planta procedural da Vila Alagada: praças secas (terra ou tabuado, 14 m ou mais) ligadas por passarelas largas,
// água rasa pisável em toda parte e degraus em volta: não há queda, poço nem beirada sem subida.
import {makeRng} from './util.js';
import {nav} from './world_layout.js';
// (bordas vestidas e adensamento: ver 'adensamento' adiante)
export const LEITO=-.35,DECK=.62,RAMPA=1.1,BANCO=-.165;
const TAU=Math.PI*2;
export const giro=(x,z,yaw,lx,lz)=>({x:x+lx*Math.cos(yaw)+lz*Math.sin(yaw),z:z-lx*Math.sin(yaw)+lz*Math.cos(yaw)});
// ilha de terra: borda irregular em volta de um raio
export const raioIlha=(d,t)=>d.R*(1+.085*Math.sin(3*t+d.ph)+.05*Math.sin(5*t+d.ph*2.7)+.025*Math.sin(11*t+d.ph));
// distância (em metros, fora do retângulo ou da ilha) até um chão seco
export function foraDe(d,x,z){const dx=x-d.x,dz=z-d.z;if(d.tipo==='terra'){const q=Math.hypot(dx,dz);return q>d.R*1.2+2?q-d.R*1.16:q-raioIlha(d,Math.atan2(dx,dz));}const a=Math.abs(dx*d.c-dz*d.s)-d.hw,b=Math.abs(dx*d.s+dz*d.c)-d.hd;return a>b?a:b;}

export function layoutAlagada({kind='mission',seed=1,yields=[]}){
  const rng=makeRng((seed^0xA1A6)>>>0),arena=kind==='arena',R=arena?25:58;
  const L={ok:true,kind,seed,size:arena?80:150,props:[],colliders:[],trees:[],rocks:[],plants:[],fires:[],pois:[],ambient:[],paths:[],loot:[],cages:[],entries:[],bridges:[],water:null,
    decks:[],casas:[],telhados:[],barcos:[],estacas:[],garcas:[],lanternas:[],juncos:[],enfeites:[],torii:[],solidos:[],anchorR:7.5};
  L.radius=()=>R;
  const ground=(x,z)=>LEITO+Math.sin(x*.31+z*.17)*.035+Math.sin(x*.11-z*.23)*.035;
  L.ground=ground;
  // bancos de lodo: rentes à água na maré baixa, fundos na cheia
  L.bancos=[];L.banco=(x,z,h)=>{for(const b of L.bancos){const q=Math.hypot(x-b.x,z-b.z);if(q<b.r+.8){const y=q<=b.r?BANCO:h+(BANCO-h)*(1-(q-b.r)/.8);if(y>h)h=y;}}return h;};
  L.heightAt=(x,z)=>{let h=L.banco(x,z,ground(x,z));for(const d of L.decks){const m=foraDe(d,x,z);if(m<RAMPA){const y=m<=0?DECK:h+(DECK-h)*(1-m/RAMPA);if(y>h)h=y;}}return h;};
  L.tallAt=()=>0;L.watD=()=>0;
  const deck=(x,z,yaw,hw,hd,tipo)=>{const d={x,z,yaw,c:Math.cos(yaw),s:Math.sin(yaw),hw,hd,y:DECK,tipo};if(tipo==='terra'){d.R=hw*1.08;d.ph=rng.range(0,TAU);}L.decks.push(d);return d;};
  const circ=(x,z,r,m=7,y1=2.4,solido=true)=>{L.colliders.push({t:0,x,z,r,y0:-2,y1,m,k:'agua'});if(solido)L.solidos.push({x,z,r});};
  const caixa=(x,z,yaw,hw,hd,y0,y1,m)=>L.colliders.push({t:1,x,z,hw,hd,c:Math.cos(yaw),s:Math.sin(yaw),y0,y1,m,k:'agua'});
  const livre=(x,z,r)=>Math.hypot(x,z)<R+14&&L.decks.every(d=>foraDe(d,x,z)>r)&&L.casas.concat(L.telhados,L.barcos).every(q=>Math.hypot(q.x-x,q.z-z)>r+2.6);
  const casa=(x,z,yaw,o)=>{const{W=3.8,D=3}=o;L.casas.push({x,z,yaw,o});for(const lx of[-W/2,0,W/2])for(const lz of[-D/2,D/2+.9]){const q=giro(x,z,yaw,lx,lz);L.solidos.push({...q,r:.13});}
    caixa(x,z,yaw,W/2+.1,D/2+.55,-2,3.2,1);caixa(x,z,yaw,W/2+.65,D/2+1.15,2.25,4.9,2);// o corpo barra o passo; o telhado barra a câmera
    if(o.aceso!==0){const a=giro(x,z,yaw,-W/2+.3,D/2+1.2),b=giro(x,z,yaw,0,D/2+1.6);L.lanternas.push({...a,fixa:1,r:1.5,a:.8},{...b,fixa:1,r:1.3,a:.4});}};
  const afundado=(x,z,yaw,o)=>{const{W=3.6,D=2.8}=o;L.telhados.push({x,z,yaw,o});caixa(x,z,yaw,W/2+.45,D/2+.55,-2,2.1,3);L.solidos.push({x,z,yaw,hw:W/2+.15,hd:D/2+.2,leve:1});};

  let spawn,exit;
  if(arena){
    // praça alagada em volta do altar: água no meio, anel de tabuado seco e o altar no centro
    for(const[x,z,hw,hd]of[[0,17,19,2.4],[0,-17,19,2.4],[17,0,2.4,19],[-17,0,2.4,19]])deck(x,z,0,hw,hd,'madeira');
    deck(0,0,0,2.6,2.6,'altar');circ(0,0,1.15,7,2);L.altar={x:0,z:0};
    spawn={x:0,z:-13,yaw:0};exit=null;
    for(let i=0;i<10;i++){const a=(i+.5)/10*TAU,x=Math.sin(a)*29,z=Math.cos(a)*29;if(Math.abs(x)<8&&z<-18)continue;if(i%2)casa(x,z,a+Math.PI,{tipo:rng.chance(.5)?'telha':'colmo'});else afundado(x,z,rng.range(0,6),{tipo:rng.chance(.5)?'telha':'colmo'});}
    L.torii.push({x:0,z:24.5,yaw:0,s:1.3});for(const s of[-1,1])circ(s*2.28,24.5,.4,7,5);
    for(let i=0;i<34;i++){const a=rng.range(0,TAU),r=rng.range(5,14);L.lanternas.push({x:Math.sin(a)*r,z:Math.cos(a)*r,r:.95});}
    L.pois.push({type:'shrine',x:0,z:0,r:14,main:true,core:{x:0,z:0},yaw:0});
    L.paths.push(Array.from({length:12},(_,i)=>({x:0,z:-13+i})));
  }else{
    // praça central (santuário) e seis em anel
    const a0=rng.range(0,TAU),P=[{x:0,z:0,hw:8.5,tipo:'terra'}];
    for(let k=0;k<6;k++){const a=a0+k*TAU/6+rng.range(-.06,.06),r=rng.range(36,39);P.push({x:Math.sin(a)*r,z:Math.cos(a)*r,hw:k===2||k===4?10:rng.range(7.5,8.8),tipo:k%2?'madeira':'terra'});}
    for(const p of P){p.yaw=p.x||p.z?Math.atan2(-p.x,-p.z):a0;deck(p.x,p.z,p.yaw,p.hw,p.hw,p.tipo);}
    const liga=(A,B)=>{const dx=B.x-A.x,dz=B.z-A.z,len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),de=A.hw-1,ate=len-B.hw+1,m=(de+ate)/2;const d=deck(A.x+dx/len*m,A.z+dz/len*m,yaw,1.7,(ate-de)/2,'passarela');
      L.paths.push(Array.from({length:Math.max(9,Math.round(len))},(_,i,z)=>{const t=i/(Math.max(9,Math.round(len))-1);return{x:A.x+dx*t,z:A.z+dz*t};}));return d;};
    for(let k=1;k<=6;k++)liga(P[k],P[k%6+1]);for(const k of[1,3,5])liga(P[0],P[k]);
    const borda=(p,k)=>({x:p.x-Math.sin(p.yaw)*(p.hw-3)*k,z:p.z-Math.cos(p.yaw)*(p.hw-3)*k});
    const S=P[1],E=P[4];spawn={...borda(S,.8),yaw:S.yaw};exit={...borda(E,.7),yaw:E.yaw};
    L.praças=P;
    const pontos=(p,n,r0,r1)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU+rng.range(-.3,.3),r=rng.range(r0,r1);return{x:p.x+Math.sin(a)*r,z:p.z+Math.cos(a)*r};});
    const poi=(i,type,main)=>{const p=P[i],o={type,x:p.x,z:p.z,r:p.hw+1,yaw:p.yaw,main,captain:borda(p,.5),guards:pontos(p,9,2.6,p.hw-2)};if(type==='shrine')o.core={x:p.x,z:p.z};L.pois.push(o);return o;};
    const c3=poi(3,'camp',true);poi(5,'camp',true);const sh=poi(0,'shrine',true);const c6=poi(6,'camp',true),c2=poi(2,'camp',false);void c6;
    L.santuario=sh;circ(0,0,1.3,3,1.4,false);
    for(const k of[1,3,5]){const p=P[k],d=Math.hypot(p.x,p.z);L.entries.push({x:p.x/d*25,z:p.z/d*25,yaw:Math.atan2(-p.x,-p.z)});}
    // ocupação dentro das praças: achados e jaulas sempre no seco, longe do meio
    const occ=[{...spawn,r:3},{...exit,r:3.5},{x:0,z:0,r:3}];
    const vaga=(p,r0,r1,r)=>{for(let t=0;t<50;t++){const a=rng.range(0,TAU),d=rng.range(r0,r1),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(occ.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+r))continue;occ.push({x,z,r});return{x,z,yaw:Math.atan2(p.x-x,p.z-z)};}return null;};
    for(const[i,p]of[[3,c3],[5,L.pois[1]],[2,c2]]){const q=vaga(P[i],P[i].hw*.45,P[i].hw-2,1.5);if(q){L.cages.push({...q,poi:p});circ(q.x,q.z,.85,1,1.8,false);}}
    const achado=(i,type,ex={})=>{const q=vaga(P[i],3,P[i].hw-1.4,1);if(!q)return;L.loot.push({type,x:q.x,z:q.z,yaw:q.yaw,...ex});if(type!=='erva')circ(q.x,q.z,.42,1,1,false);};
    for(const i of[2,3,6])achado(i,'bau');achado(5,'altar');for(const i of[1,4,6])achado(i,'erva');for(const i of[0,5])achado(i,'flechas');
    const NO={madeira:'lenha',pedra:'cantaria',ferro:'veio',seda:'fardo',erva:'erva'};for(let n=0;n<4;n++){const k=NO[yields[n%Math.max(1,yields.length)]];if(k)achado(1+(n*2+1)%6,k,{node:true});}
    // casas na água, por fora das praças, de frente para elas
    for(let i=1;i<P.length;i++){const p=P[i];for(const lado of[-.85,.05,.9]){const a=Math.atan2(p.x,p.z)+lado,r=p.hw*1.42+rng.range(2.6,4),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(!livre(x,z,3.2))continue;casa(x,z,Math.atan2(p.x-x,p.z-z),{tipo:rng.chance(.45)?'telha':'colmo',W:rng.range(3.2,4.2),aceso:rng.chance(.8)?1:0});}}
    // ---- adensamento: de qualquer praça ou passarela há palafitas perto, barcos, lanternas, varais e redes
    const passa=L.decks.filter(d=>d.tipo==='passarela'),longe=(x,z,r)=>L.decks.every(d=>foraDe(d,x,z)>r),vago=(x,z,r)=>L.casas.every(q=>Math.hypot(q.x-x,q.z-z)>r+2.4)&&L.telhados.every(q=>Math.hypot(q.x-x,q.z-z)>r+2)&&L.barcos.every(q=>Math.hypot(q.x-x,q.z-z)>r+1.4)&&L.enfeites.every(q=>Math.hypot(q.x-x,q.z-z)>r+.8);
    for(const p of P){const a0c=rng.range(0,TAU);for(let k=0;k<6;k++){const meio=a0c+k*TAU/6;
      if(L.casas.some(c=>{const q=Math.hypot(c.x-p.x,c.z-p.z);return q>=8&&q<=20&&Math.abs(Math.atan2(Math.sin(Math.atan2(c.x-p.x,c.z-p.z)-meio),Math.cos(Math.atan2(c.x-p.x,c.z-p.z)-meio)))<.55;}))continue;
      for(let t=0;t<24;t++){const a=meio+rng.range(-.5,.5),r=rng.range(p.hw+3.2,19),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(!longe(x,z,2.9)||!vago(x,z,2.4))continue;casa(x,z,Math.atan2(p.x-x,p.z-z)+rng.range(-.25,.25),{tipo:rng.chance(.7)?'telha':'colmo',W:rng.range(3,4),aceso:rng.chance(.75)?1:0});break;}}}
    const vistas=[];for(const d of passa)for(let t=-d.hd+2;t<d.hd;t+=7)vistas.push(giro(d.x,d.z,d.yaw,0,t));
    for(const v of vistas){const quer=2;let n=L.casas.filter(c=>{const q=Math.hypot(c.x-v.x,c.z-v.z);return q>=8&&q<=19.5;}).length;
      for(let t=0;n<quer&&t<90;t++){const a=rng.range(0,TAU),r=v.hw?rng.range(v.hw+3.2,18.5):rng.range(8.5,15),x=v.x+Math.sin(a)*r,z=v.z+Math.cos(a)*r;if(!longe(x,z,2.9)||!vago(x,z,2.6)||Math.hypot(x,z)>R+10)continue;
        casa(x,z,Math.atan2(v.x-x,v.z-z)+rng.range(-.25,.25),{tipo:rng.chance(.5)?'telha':'colmo',W:rng.range(3,4),aceso:rng.chance(.75)?1:0});n++;}}
    // ponto à volta de uma praça, a 'fora' metros da borda
    const beira=(p,a,fora)=>{const d=L.decks[P.indexOf(p)];if(d.tipo==='terra'){const r=raioIlha(d,a)+fora;return{x:p.x+Math.sin(a)*r,z:p.z+Math.cos(a)*r,yaw:a};}
      const la=a-p.yaw,sx=Math.sin(la),cz=Math.cos(la),lado=Math.abs(sx)>Math.abs(cz),u=(lado?cz/Math.abs(sx):sx/Math.abs(cz))*p.hw,e=p.hw+fora;const q=lado?giro(p.x,p.z,p.yaw,Math.sign(sx)*e,u):giro(p.x,p.z,p.yaw,u,Math.sign(cz)*e);return{...q,yaw:p.yaw+(lado?Math.sign(sx)*Math.PI/2:cz>0?0:Math.PI)};};
    const boca=(x,z,r)=>passa.some(d=>foraDe(d,x,z)<r);
    const solto=(p,fora,folga,r,faz)=>{for(let t=0;t<40;t++){const q=beira(p,rng.range(0,TAU),fora+rng.range(0,.4));if(boca(q.x,q.z,folga)||!longe(q.x,q.z,fora-.5)||!vago(q.x,q.z,r))continue;faz(q);return true;}return false;};
    for(const p of P){
      // telhado submerso perto
      solto(p,3.6,3,1.8,q=>afundado(q.x,q.z,rng.range(0,6),{tipo:rng.chance(.4)?'telha':'colmo',y:rng.range(-.55,-.3)}));
      // barcos atracados de comprido
      for(let k=0;k<2;k++)solto(p,1.95,2.4,.9,q=>{const yaw=q.yaw+Math.PI/2,lan=rng.chance(.5)?1:0;L.barcos.push({x:q.x,z:q.z,yaw,o:{lanterna:lan,L:rng.range(2.6,3.3)}});caixa(q.x,q.z,yaw,.45,1.4,-2,.5,1);L.solidos.push({x:q.x,z:q.z,yaw,hw:.4,hd:1.4});if(lan)L.lanternas.push({...giro(q.x,q.z,yaw,0,1.4),fixa:1,r:1.3,a:.9});});
      for(const tipo of['varal','rede'])solto(p,2.3,2.4,.9,q=>{L.enfeites.push({type:tipo,x:q.x,z:q.z,yaw:q.yaw});circ(q.x,q.z,.25,1,1.6,false);L.solidos.push({x:q.x,z:q.z,r:.12});});
      // juncos na beira
      for(let k=0;k<9;k++){const q=beira(p,rng.range(0,TAU),rng.range(1.25,2.2));if(boca(q.x,q.z,1.5)||!longe(q.x,q.z,1.1)||L.barcos.some(b=>Math.hypot(b.x-q.x,b.z-q.z)<1.8))continue;for(let j=0;j<3;j++)L.juncos.push({x:q.x+rng.range(-.5,.5),z:q.z+rng.range(-.5,.5),a:rng.range(0,TAU),s:rng.range(.5,.9)});}
      // bordas vestidas: caixotes, cestos, sinos de vento, postes e degraus; o meio fica livre
      const a0b=rng.range(0,TAU),rot=['caixotes','cesto','lanterna','sinos','cesto','caixotes','lanterna','cesto','sinos','caixotes'];
      for(let k=0;k<10;k++){const q=beira(p,a0b+k*TAU/10+rng.range(-.15,.15),-.75),t=rot[k];if(boca(q.x,q.z,1.3)||occ.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<o.r+.7))continue;
        L.enfeites.push({type:t,x:q.x,z:q.z,yaw:Math.atan2(p.x-q.x,p.z-q.z)});circ(q.x,q.z,t==='caixotes'?.42:.3,1,1.6,false);if(t==='lanterna')L.lanternas.push({x:q.x,z:q.z,fixa:1,r:1.6,a:.5});}
      for(let k=0;k<3;k++)for(let t=0;t<20;t++){const q=beira(p,rng.range(0,TAU),.05);if(boca(q.x,q.z,1.8)||L.enfeites.some(e=>Math.hypot(e.x-q.x,e.z-q.z)<1.4)||L.barcos.some(e=>Math.hypot(e.x-q.x,e.z-q.z)<2))continue;L.enfeites.push({type:'degrau',x:q.x,z:q.z,yaw:q.yaw});break;}
    }
    // passarelas: lanternas penduradas dos dois lados, barcos, juncos
    for(const d of passa){let lado=rng.chance(.5)?1:-1;
      for(let t=-d.hd+2.5;t<d.hd-1.5;t+=7,lado=-lado){const q=giro(d.x,d.z,d.yaw,lado*2.15,t);if(L.decks.some(o=>o!==d&&foraDe(o,q.x,q.z)<1.2))continue;L.enfeites.push({type:'poste',x:q.x,z:q.z,yaw:d.yaw+(lado>0?Math.PI:0)});circ(q.x,q.z,.14,1,2,false);L.solidos.push({x:q.x,z:q.z,r:.12});L.lanternas.push({...giro(d.x,d.z,d.yaw,lado*1.7,t),fixa:1,r:1.5,a:.6});}
      for(let t=-d.hd+6;t<d.hd-4;t+=13){const sx=rng.chance(.5)?1:-1,q=giro(d.x,d.z,d.yaw,sx*3.6,t+rng.range(-1.5,1.5));if(!longe(q.x,q.z,1.7)||!vago(q.x,q.z,.9))continue;L.barcos.push({x:q.x,z:q.z,yaw:d.yaw,o:{lanterna:rng.chance(.3)?1:0,L:rng.range(2.6,3.2)}});caixa(q.x,q.z,d.yaw,.45,1.4,-2,.5,1);L.solidos.push({x:q.x,z:q.z,yaw:d.yaw,hw:.4,hd:1.4});}
      for(let t=-d.hd+1;t<d.hd;t+=4.5){const q=giro(d.x,d.z,d.yaw,(rng.chance(.5)?1:-1)*rng.range(3,4.4),t);if(!longe(q.x,q.z,1.3)||!vago(q.x,q.z,.3))continue;for(let j=0;j<3;j++)L.juncos.push({x:q.x+rng.range(-.5,.5),z:q.z+rng.range(-.5,.5),a:rng.range(0,TAU),s:rng.range(.55,1.05)});}}
    for(let n=0,t=0;n<10&&t<400;t++){const a=rng.range(0,TAU),r=rng.range(12,66),x=Math.sin(a)*r,z=Math.cos(a)*r;if(!livre(x,z,3.4))continue;afundado(x,z,rng.range(0,6),{tipo:rng.chance(.4)?'telha':'colmo',y:rng.range(-.55,-.3)});n++;}
    // maré baixa: um baú e um sino afundados em bancos de lodo longe do caminho (nunca obrigatórios)
    for(const tipo of['bau','sino'])for(let t=0;t<600;t++){const a=rng.range(0,TAU),r=rng.range(12,48),x=Math.sin(a)*r,z=Math.cos(a)*r,folga=t<300?4.2:3.2;if(!longe(x,z,folga)||!vago(x,z,t<300?2.2:1.4)||L.bancos.some(b=>Math.hypot(b.x-x,b.z-z)<20))continue;
      L.bancos.push({x,z,r:2.1,tipo});L.loot.push({type:tipo,x,z,yaw:rng.range(0,6),mare:1});circ(x,z,tipo==='bau'?.42:.5,1,1,false);break;}
    L.torii.push({x:exit.x,z:exit.z,yaw:exit.yaw,s:1.15,porta:1});for(const s of[-1,1]){const q=giro(exit.x,exit.z,exit.yaw,s*2.45,0);circ(q.x,q.z,.35,1,4,false);}
    for(let n=0,t=0;n<44&&t<900;t++){const a=rng.range(0,TAU),r=rng.range(6,50),x=Math.sin(a)*r,z=Math.cos(a)*r;if(!livre(x,z,1.6))continue;L.lanternas.push({x,z,r:.95});n++;}
  }
  for(let n=0,t=0;n<(arena?8:26)&&t<900;t++){const a=rng.range(0,TAU),r=rng.range(6,R),x=Math.sin(a)*r,z=Math.cos(a)*r;if(!livre(x,z,1))continue;L.estacas.push({x,z});circ(x,z,.14,1,.8);n++;}
  for(let n=0,t=0;n<(arena?3:8)&&t<900;t++){const a=rng.range(0,TAU),r=rng.range(8,R-2),x=Math.sin(a)*r,z=Math.cos(a)*r;if(!livre(x,z,2))continue;L.garcas.push({x,z,yaw:rng.range(0,6),baixa:rng.chance(.4)?1:0});circ(x,z,.1,1,1.4);n++;}
  // juncos: touceiras (só enfeite, atravessáveis) longe das praças
  for(let n=0,t=0;n<(arena?30:80)&&t<2000;t++){const a=rng.range(0,TAU),r=rng.range(arena?20:8,R+8),x=Math.sin(a)*r,z=Math.cos(a)*r;if(!livre(x,z,1.6))continue;for(let k=0;k<4;k++)L.juncos.push({x:x+rng.range(-.8,.8),z:z+rng.range(-.8,.8),a:rng.range(0,TAU),s:rng.range(.6,1.15)});n++;}
  L.spawn=spawn;L.exit=exit;
  nav(L);
  L.loot=L.loot.filter(q=>!q.mare||L.reach(q.x,q.z,1.7));
  // nada obrigatório fora de alcance
  const ok=q=>L.reach(q.x,q.z,1.6);for(const p of L.pois)if(p.guards)p.guards=p.guards.filter(q=>L.reach(q.x,q.z,.7));
  if(!arena&&(![...L.cages,L.exit,...L.entries].every(ok)||L.cages.length<3))L.ok=false;
  return L;
}
