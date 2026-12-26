// Planta procedural do mapa: só lógica (sem THREE), para poder ser verificada também em node.
import {makeRng,clamp,lerp,smooth} from './util.js';
export const HALF=100,GN=160,GS=2*HALF/GN;      // relevo: 161x161 vértices, 1,25 m
export const MN=400,MS=2*HALF/MN;               // máscaras: 400x400 células, 0,5 m
export const NN=152,NH=NN/2;                    // navegação: células de 1 m
const TAU=Math.PI*2;
// Lotes da Casa do Sino (frente = +z local). grow: prédios que evoluem com as obras.
export const LOTS=[
  {id:'casa',x:-12.6,z:9,yaw:Math.PI/2+.5,w:8.8,d:6.4,sz:4.9,r:2.6,label:'Casa principal',grow:1},
  {id:'forja',x:-12.8,z:-5,yaw:Math.PI/2+.35,w:6,d:4.8,sz:4.1,r:2.4,label:'Forja',grow:1},
  {id:'dojo',x:13.2,z:2.4,yaw:-Math.PI/2-.38,w:9.8,d:6.6,sz:4.9,r:2.6,label:'Dojo',grow:1},
  {id:'oficina',x:13.2,z:-12.6,yaw:-Math.PI/2+.3,w:4.8,d:3.8,sz:3.5,r:2.3,label:'Oficina',grow:1},
  {id:'cozinha',x:-11.6,z:-16.4,yaw:Math.PI/2-.35,w:4.4,d:3.8,sz:3.4,r:2.3,label:'Cozinha',grow:1},
  {id:'horta',x:14,z:13.6,yaw:-Math.PI/2-.12,w:6.4,d:5,sz:4,r:2.4,label:'Horta',grow:1},
  {id:'altar',x:5.7,z:14.8,yaw:Math.PI+.5,w:4,d:4,sz:3.2,r:2.3,label:'Altar dos ecos'},
  {id:'cronicas',x:-4.8,z:17,yaw:Math.PI-.25,w:3,d:1,sz:1.7,r:2.1,label:'Crônicas'},
  {id:'pedidos',x:-5.1,z:-11.6,yaw:Math.PI/2+.5,w:3,d:1,sz:1.7,r:1.9,label:'Quadro de pedidos'}];

export function makeNoise(rng){
  const p=new Uint8Array(512),q=[...Array(256).keys()];
  for(let i=255;i>0;i--){const j=Math.floor(rng.next()*(i+1));[q[i],q[j]]=[q[j],q[i]];}
  for(let i=0;i<512;i++)p[i]=q[i&255];
  const gx=new Float32Array(256),gz=new Float32Array(256);
  for(let i=0;i<256;i++){gx[i]=Math.cos(i/256*TAU);gz[i]=Math.sin(i/256*TAU);}
  const n=(x,y)=>{
    const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,X=xi&255,Y=yi&255;
    const u=xf*xf*xf*(xf*(xf*6-15)+10),v=yf*yf*yf*(yf*(yf*6-15)+10);
    const a=p[p[X]+Y],b=p[p[X+1]+Y],c=p[p[X]+Y+1],d=p[p[X+1]+Y+1];
    const l0=gx[a]*xf+gz[a]*yf,l1=gx[b]*(xf-1)+gz[b]*yf,l2=gx[c]*xf+gz[c]*(yf-1),l3=gx[d]*(xf-1)+gz[d]*(yf-1);
    const t=l0+(l1-l0)*u;return(t+(l2+(l3-l2)*u-t)*v)*1.5;
  };
  n.fbm=(x,y,o=3)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*n(x*f+i*17.3,y*f-i*9.1);a*=.5;f*=2.03;}return s;};
  return n;
}

// Colisores por tipo de objeto. Círculo: [r,altura,(dx,dz)]; caixa: [hw,hd,altura,(dx,dz),(y0),(m)]. m: 1 corpo, 2 câmera, 4 visão.
const COL={
  torch:{c:[[.16,1.9]]},brazier:{c:[[.46,1]]},bonfire:{c:[[1,.6]]},lantern:{c:[[.36,1.9]]},banner:{c:[[.12,4]]},
  crate:{b:[[.46,.46,.9]]},barrel:{c:[[.38,1]]},vaso:{c:[[.36,.85]]},biombo:{b:[[1.05,.22,1.6]]},bale:{b:[[.62,.42,.8]]},cart:{b:[[.95,1.55,1.3]]},rack:{b:[[.95,.28,1.5]]},
  tent:{b:[[1.75,2.1,2.3]]},well:{b:[[.95,.95,1]],c:[[.1,2.6,1.15,0],[.1,2.6,-1.15,0]]},house:{b:[[3.1,2.3,3.4]]},hut:{b:[[2.3,2,3]]},
  wall:{b:[[1.27,.24,2.2]]},wallbroken:{b:[[1.27,.24,1.1]]},fence:{b:[[1.25,.09,1.1]]},palisade:{b:[[1.27,.16,2.6]]},
  gate:{b:[[.28,.28,3.4,-1.75,0],[.28,.28,3.4,1.75,0],[.2,.2,3,-1.75,-1.1],[.2,.2,3,1.75,-1.1],[3,1.5,1.2,0,-.3,3.45,2]]},
  torii:{c:[[.24,4,-1.75,0],[.24,4,1.75,0]]},toriibig:{c:[[.42,7,-3,0],[.42,7,3,0]]},
  hall:{b:[[1.75,1.5,3.2]]},shrinecore:{b:[[1.15,1.15,2.6]]},grave:{c:[[.34,1]]},statue:{c:[[.5,1.9]]},tower:{b:[[1.45,1.45,6]]},
  pillar:{c:[[.3,2.4]]},logs:{b:[[1.5,.55,.9]]},stump:{c:[[.45,.6]]},cage:{b:[[.95,.95,2.1]]},sino:{c:[[.2,3,-1.15,-1.15],[.2,3,1.15,-1.15],[.2,3,-1.15,1.15],[.2,3,1.15,1.15],[.62,2.6]],b:[[1.95,1.95,.35]]},quadro:{b:[[1.4,.2,2.4]]},canteiro:{b:[[2.8,2,.3]]},chest:{b:[[.52,.36,.7]]},lenha:{b:[[.75,.4,.6]]},cantaria:{b:[[.7,.45,.6]]},veio:{c:[[.75,1.3]]},fardo:{b:[[.55,.4,.6]]},altar:{b:[[.7,.45,1]]},
  bigpillar:{b:[[1.6,1.6,11]]},irongate:{b:[[4.4,2.6,1.1]]},
};

export const NODE={lenha:'madeira',cantaria:'pedra',veio:'ferro',fardo:'seda',erva:'erva'};
export function createLayout(o){
  let L=null;
  for(let k=0;k<8;k++){L=build(o,((o.seed>>>0)+k*7919)>>>0);if(L.ok)break;}
  return L;
}

function build({kind='mission',stage=1,missionType='caca',yields=[]},seed){
  const rng=makeRng((seed^0x5A17)>>>0),noise=makeNoise(rng.fork('n')),R0=kind==='mission'?61:kind==='arena'?31:kind==='home'?30:34,san=kind==='sanctuary'||kind==='home',home=kind==='home';
  const L={ok:true,kind,seed,size:kind==='mission'?150:kind==='arena'?80:home?72:90,props:[],colliders:[],trees:[],rocks:[],plants:[],fires:[],pois:[],paths:[],loot:[],cages:[],entries:[],bridges:[],water:null,noise};
  // ---- contorno irregular
  const h1=rng.range(0,TAU),h2=rng.range(0,TAU),h3=rng.range(0,TAU),am=kind==='mission'?rng.range(2.5,6):.8,am2=kind==='mission'?rng.range(1.5,4):.6;
  const RB=a=>R0+am*Math.cos(2*a+h1)+am2*Math.cos(3*a+h2)+(kind==='mission'?1.6:.5)*Math.cos(7*a+h3);
  L.radius=RB;const radAt=(x,z)=>RB(Math.atan2(x,z));
  const inside=(x,z,m=0)=>Math.hypot(x,z)<radAt(x,z)-m;
  // ---- pontos principais
  const a0=kind==='mission'?rng.range(0,TAU):Math.PI;
  const pt=(a,r)=>({x:Math.sin(a)*r,z:Math.cos(a)*r});
  let s=pt(a0,RB(a0)-8);if(kind==='arena')s={x:0,z:-21};if(kind==='sanctuary')s={x:0,z:-12};if(home)s={x:0,z:-16.5};
  L.spawn={x:s.x,z:s.z,yaw:Math.atan2(-s.x,-s.z)};
  const ae=a0+Math.PI+rng.range(-.95,.95),e=pt(ae,RB(ae)-9);
  L.exit=kind==='mission'?{x:e.x,z:e.z,yaw:Math.atan2(-e.x,-e.z)}:null;
  const RAD={camp:12,village:14,ruins:12,shrine:13,tower:8,graveyard:8.5,grove:7.5,clearing:9};
  const pois=L.pois;
  const place=(type,opt={})=>{const r=RAD[type];let best=null,bs=-1e9;
    for(let i=0;i<90;i++){const a=rng.range(0,TAU),d=Math.sqrt(rng.next())*(R0-r-2),x=Math.sin(a)*d,z=Math.cos(a)*d;
      const p=opt.center?{x:x*.22,z:z*.22}:{x,z};if(!inside(p.x,p.z,r+1.5))continue;
      let m=Math.min(Math.hypot(p.x-s.x,p.z-s.z)-r-14,Math.hypot(p.x-e.x,p.z-e.z)-r-7);
      for(const q of pois)m=Math.min(m,Math.hypot(p.x-q.x,p.z-q.z)-r-q.r-3);
      let sc=Math.min(m,6)+(m<0?m*6:0)+rng.next()*3;if(opt.far)sc+=Math.hypot(p.x-s.x,p.z-s.z)*.16;
      if(sc>bs){bs=sc;best=p;}}
    if(!best)return null;if(bs<-9&&opt.optional)return null;
    const P={type,x:best.x,z:best.z,r,yaw:Math.atan2(s.x-best.x,s.z-best.z),main:!!opt.main};pois.push(P);return P;};
  if(kind==='mission'){
    if(missionType==='caca'){place('camp',{far:true,main:true});const f=rng.shuffle(['village','ruins','tower','graveyard']);place(f[0],{main:true});place(f[1],{optional:true});}
    else if(missionType==='resgate'){const f=rng.shuffle(['camp','ruins','village','tower','graveyard']);place(f[0],{main:true,far:true});place(f[1],{main:true});place(f[2],{main:true});}
    else{place('shrine',{center:true,main:true});const f=rng.shuffle(['tower','graveyard','ruins','camp']);place(f[0],{optional:true});place(f[1],{optional:true});}
    place('grove',{optional:true});for(let i=rng.int(1,2);i>0;i--)place('clearing',{optional:true});
  }else if(kind==='arena')pois.push({type:'arena',x:0,z:0,r:27,yaw:Math.PI,main:true});
  else if(home)pois.push({type:'home',x:0,z:0,r:25,yaw:Math.PI,main:true});
  else pois.push({type:'sanctuary',x:0,z:6,r:11,yaw:Math.PI,main:true});
  // ---- trilhas: árvore mínima + atalho
  const nodes=[{x:s.x,z:s.z,r:2},...pois.filter(p=>p.type!=='clearing').map(p=>({x:p.x,z:p.z,r:p.r,poi:p}))];if(L.exit)nodes.push({x:e.x,z:e.z,r:2});
  const edges=[],inT=[0],D=(i,j)=>Math.hypot(nodes[i].x-nodes[j].x,nodes[i].z-nodes[j].z);
  while(inT.length<nodes.length){let b=1e9,bi=0,bj=0;for(const i of inT)for(let j=0;j<nodes.length;j++)if(!inT.includes(j)&&D(i,j)<b){b=D(i,j);bi=i;bj=j;}edges.push([bi,bj]);inT.push(bj);}
  if(nodes.length>3)for(let t=0;t<14&&edges.length<nodes.length+1;t++){const i=rng.int(0,nodes.length-1),j=rng.int(0,nodes.length-1);if(i===j||edges.some(q=>(q[0]===i&&q[1]===j)||(q[0]===j&&q[1]===i))||D(i,j)>75)continue;edges.push([i,j]);}
  const curve=(A,B,bend)=>{const d=Math.hypot(B.x-A.x,B.z-A.z),n=Math.max(4,Math.round(d/3)),nx=(B.z-A.z)/d,nz=-(B.x-A.x)/d,o1=rng.range(0,99),pts=[];
    for(let i=0;i<=n;i++){const t=i/n,w=Math.sin(Math.PI*t),k=(noise(o1+t*2.6,3.3)*d*.3+Math.sin(t*TAU)*bend)*w;let x=lerp(A.x,B.x,t)+nx*k,z=lerp(A.z,B.z,t)+nz*k;
      const rr=Math.hypot(x,z),lim=radAt(x,z)-4;if(rr>lim){x*=lim/rr;z*=lim/rr;}pts.push({x,z});}return pts;};
  if(kind==='mission')for(const[i,j]of edges)L.paths.push(curve(nodes[i],nodes[j],rng.range(-4,4)));
  else if(kind==='arena')L.paths.push([{x:0,z:-29},{x:.6,z:-22},{x:-.4,z:-12},{x:0,z:0},{x:0,z:14},{x:0,z:27}]);
  else if(home){L.paths.push([{x:-1.4,z:-28},{x:-.4,z:-21},{x:0,z:-14},{x:0,z:0},{x:0,z:12},{x:0,z:23},{x:1.5,z:31}]);
    for(const l of LOTS){const c=Math.cos(l.yaw),n=Math.sin(l.yaw),k=l.sz-.4,x=l.x+k*n,z=l.z+k*c,m=clamp(z-(l.id==='altar'||l.id==='cronicas'?0:1.2),-16,20);L.paths.push([{x:0,z:m},{x:x*.45,z:lerp(m,z,.35)},{x:x*.8,z:lerp(m,z,.85)},{x,z}]);}}
  else L.paths.push([{x:-3.2,z:-22},{x:-1.2,z:-14},{x:.6,z:-6},{x:0,z:2},{x:0,z:9},{x:0,z:20},{x:2,z:32}]);
  // ---- máscaras de distância
  const dPath=new Float32Array(MN*MN).fill(99),dWat=new Float32Array(MN*MN).fill(99);
  const splat=(arr,pts,rad)=>{for(let i=0;i+1<pts.length;i++){const A=pts[i],B=pts[i+1],dx=B.x-A.x,dz=B.z-A.z,l2=dx*dx+dz*dz||1;
    const x0=Math.max(0,Math.floor((Math.min(A.x,B.x)-rad+HALF)/MS)),x1=Math.min(MN-1,Math.ceil((Math.max(A.x,B.x)+rad+HALF)/MS)),z0=Math.max(0,Math.floor((Math.min(A.z,B.z)-rad+HALF)/MS)),z1=Math.min(MN-1,Math.ceil((Math.max(A.z,B.z)+rad+HALF)/MS));
    for(let zi=z0;zi<=z1;zi++)for(let xi=x0;xi<=x1;xi++){const x=(xi+.5)*MS-HALF,z=(zi+.5)*MS-HALF,t=clamp(((x-A.x)*dx+(z-A.z)*dz)/l2),d=Math.hypot(x-A.x-dx*t,z-A.z-dz*t),k=zi*MN+xi;if(d<arr[k])arr[k]=d;}}};
  for(const p of L.paths)splat(dPath,p,12);
  const samp=(arr,x,z)=>{const u=clamp((x+HALF)/MS-.5,0,MN-1.001),v=clamp((z+HALF)/MS-.5,0,MN-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*MN+i;return lerp(lerp(arr[k],arr[k+1],f),lerp(arr[k+MN],arr[k+MN+1],f),g);};
  const pathD=(x,z)=>samp(dPath,x,z);L.pathD=pathD;
  // ---- riacho ou lago
  const wr=rng.next();
  if(kind==='mission'&&wr<.5){
    let best=null,bs=0;for(let t=0;t<40;t++){const a=rng.range(0,TAU),off=rng.range(-34,34),dx=Math.sin(a),dz=Math.cos(a),pts=[],o1=rng.range(0,99),wv=rng.range(5,10);
      for(let i=0;i<=44;i++){const u=lerp(-86,86,i/44),k=off+noise(o1+u*.022,7.7)*wv*1.7+Math.sin(u*.07+o1)*2;pts.push({x:dx*u+dz*k,z:dz*u-dx*k});}
      let m=1e9;for(const p of pts){for(const q of pois)m=Math.min(m,Math.hypot(p.x-q.x,p.z-q.z)-q.r);m=Math.min(m,Math.hypot(p.x-s.x,p.z-s.z)-11,Math.hypot(p.x-e.x,p.z-e.z)-9);}
      if(m<3.6)continue;const br=crossings(pts,L.paths);if(!br)continue;const sc=m+Math.min(br.length,3)*4+rng.next()*3;if(sc>bs){bs=sc;best={pts,br};}}
    if(best){L.water={type:'stream',pts:best.pts,w:2.1};L.bridges=best.br;splat(dWat,best.pts,14);}
  }
  if(!L.water&&((kind==='mission'&&wr<.86)||san)){
    let best=home?{x:4.7,z:-6.4,r:2.7}:kind==='sanctuary'?{x:10,z:9,r:8.2}:null,bs=0;
    if(!best)for(let t=0;t<140;t++){const a=rng.range(0,TAU),d=Math.sqrt(rng.next())*52,x=Math.sin(a)*d,z=Math.cos(a)*d,r=rng.range(6,11);if(!inside(x,z,r*.6))continue;
      let m=pathD(x,z)-2.4;for(const q of pois)m=Math.min(m,Math.hypot(x-q.x,z-q.z)-q.r+1);m=Math.min(m,Math.hypot(x-s.x,z-s.z)-6);const fit=Math.min(r,m);if(fit>4.6&&fit+rng.next()*2>bs){bs=fit;best={x,z,r:fit};}}
    if(best){L.water={type:'lake',...best};const pts=[];for(let i=0;i<=22;i++){const a=i/22*TAU;pts.push({x:best.x+Math.sin(a)*.01,z:best.z});}
      const R=best.r;for(let zi=0;zi<MN;zi++)for(let xi=0;xi<MN;xi++){const x=(xi+.5)*MS-HALF-best.x,z=(zi+.5)*MS-HALF-best.z,d=Math.hypot(x,z);if(d>R+16)continue;const a=Math.atan2(x,z);dWat[zi*MN+xi]=Math.max(0,d-R*(1+.16*Math.sin(3*a+h1)+.09*Math.sin(5*a+h2))+2.1);}}
  }
  const watD=(x,z)=>samp(dWat,x,z);L.watD=watD;
  // ---- relevo
  const hA=kind==='mission'?rng.range(3,6.5):kind==='arena'?.5:1,hB=kind==='mission'?rng.range(.7,1.5):.3,fq=rng.range(.013,.02);
  const low=(x,z)=>noise(x*fq+5,z*fq-3)*hA+noise(x*.041,z*.041+9)*hA*.22;
  const W=L.water?(L.water.type==='lake'?low(L.water.x,L.water.z)-.55:-hA*.28):0;L.waterY=W;
  const ph=pois.map(p=>low(p.x,p.z));
  const sh=low(s.x,s.z),eh=low(e.x,e.z);
  const rawH=(x,z)=>{
    const dp=pathD(x,z),pm=1-smooth(1.3,5.5,dp);
    let h=low(x,z),fl=pm;
    for(let i=0;i<pois.length;i++){const p=pois[i];if(p.type==='clearing')continue;const d=Math.hypot(x-p.x,z-p.z),k=1-smooth(p.r*.75,p.r+7,d);if(k>0){h=lerp(h,ph[i],k);fl=Math.max(fl,k);}}
    if(kind==='mission'){let k=1-smooth(3.5,10,Math.hypot(x-s.x,z-s.z));h=lerp(h,sh,k);fl=Math.max(fl,k);k=1-smooth(4,11,Math.hypot(x-e.x,z-e.z));h=lerp(h,eh,k);fl=Math.max(fl,k);}
    h+=(noise(x*.085+31,z*.085)*hB+noise(x*.24,z*.24+4)*.24)*(1-fl)+noise(x*.6,z*.6)*.05-.13*(1-smooth(.6,1.7,dp));
    // penhasco que cerca o mapa
    const r=Math.hypot(x,z),d=r-radAt(x,z);
    if(d>-1.5){const n1=noise.fbm(x*.06,z*.06+50,3),n2=Math.abs(noise(x*.16+9,z*.16));h+=smooth(-.8,3.4,d)*(4.6+n1*3.5)+smooth(3,8.5,d+n2*4)*(4+n1*5)+smooth(8,34,d)*(5+n1*12)+n2*1.5*smooth(0,3,d);}
    // leito de água (corta até o penhasco: garganta por onde a água entra e sai)
    if(L.water){const dw=watD(x,z),k=1-smooth(2.6,11,dw+Math.max(0,d)*.55);if(k>0)h=lerp(h,W+.55+noise(x*.2,z*.2)*.12,k);h-=(1-smooth(.7,2.7,dw))*1.02*(1-smooth(4,14,d));}
    return h;};
  const H=new Float32Array((GN+1)*(GN+1));for(let j=0;j<=GN;j++)for(let i=0;i<=GN;i++)H[j*(GN+1)+i]=rawH(i*GS-HALF,j*GS-HALF);
  L.H=H;
  const ground=(x,z)=>{const u=clamp((x+HALF)/GS,0,GN-.001),v=clamp((z+HALF)/GS,0,GN-.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*(GN+1)+i,a=H[k],b=H[k+1],c=H[k+GN+1],d=H[k+GN+2];
    return f+g<=1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g);};
  L.ground=ground;
  for(const b of L.bridges){b.y=W+.72;b.len=9.4;b.w=2.7;b.s=Math.sin(b.yaw);b.c=Math.cos(b.yaw);
    b.y0=ground(b.x-b.s*b.len/2,b.z-b.c*b.len/2);b.y1=ground(b.x+b.s*b.len/2,b.z+b.c*b.len/2);b.arch=.75;}
  L.deck=(b,t)=>lerp(b.y0,b.y1,t)+Math.sin(Math.PI*t)*b.arch+.06;
  L.decks=[];
  L.heightAt=(x,z)=>{let h=ground(x,z);for(let i=0;i<L.decks.length;i++){const d=L.decks[i],dx=x-d.x,dz=z-d.z,a=Math.abs(dx*d.c-dz*d.s)-d.hw,b=Math.abs(dx*d.s+dz*d.c)-d.hd,m=a>b?a:b;if(m<.55){const y=m<=0?d.y:h+(d.y-h)*(1-m/.55);if(y>h)h=y;}}for(let i=0;i<L.bridges.length;i++){const b=L.bridges[i],dx=x-b.x,dz=z-b.z,l=dx*b.s+dz*b.c;if(Math.abs(l)>b.len/2)continue;const q=dx*b.c-dz*b.s;if(Math.abs(q)>b.w/2)continue;h=Math.max(h,L.deck(b,l/b.len+.5));}return h;};
  // ---- colocação de objetos
  const occ=[];
  const add=(type,x,z,yaw=0,sc=1,ex={})=>{const h=ground(x,z),p={type,x,z,y:h,yaw,s:sc,v:rng.next(),...ex};L.props.push(p);const c0=L.colliders.length;addCol(type,x,z,yaw,sc,h);if((kind==='mission'||kind==='arena')&&(type==='crate'||type==='barrel'||type==='vaso'||type==='biombo')){p.brk=true;p.cols=L.colliders.slice(c0);}
    if(type==='torch')L.fires.push({x,y:h+1.93*sc,z,s:.55});if(type==='brazier')L.fires.push({x,y:h+1.05*sc,z,s:.95*sc});if(type==='bonfire')L.fires.push({x,y:h+.35,z,s:1.7});if(type==='lantern'&&ex.lit)L.fires.push({x,y:h+1.36*sc,z,s:.3,soft:true});
    return p;};
  const addCol=(type,x,z,yaw,sc,h)=>{const C=COL[type];if(!C)return;const c=Math.cos(yaw),sn=Math.sin(yaw);
    for(const q of C.c||[]){const lx=(q[2]||0)*sc,lz=(q[3]||0)*sc;L.colliders.push({t:0,x:x+lx*c+lz*sn,z:z-lx*sn+lz*c,r:q[0]*sc,y0:h-1,y1:h+q[1]*sc,m:type==='torii'||type==='banner'||type==='torch'||type==='grave'?1:q[0]*sc>.42&&q[1]>1.5?7:5,k:type});}
    for(const q of C.b||[]){const lx=(q[3]||0)*sc,lz=(q[4]||0)*sc;L.colliders.push({t:1,x:x+lx*c+lz*sn,z:z-lx*sn+lz*c,hw:q[0]*sc,hd:q[1]*sc,c,s:sn,y0:q[5]?h+q[5]*sc:h-1,y1:h+(q[5]||0)*sc+q[2]*sc,m:q[6]||(q[2]*sc>1.5?7:1),k:type});}};
  const free=(x,z,r,pm=1.7)=>{if(!inside(x,z,r+1.2)||pathD(x,z)<r+pm||watD(x,z)<r+2.4)return false;for(const q of occ)if(Math.hypot(x-q.x,z-q.z)<r+q.r)return false;return true;};
  const put=(type,x,z,yaw,r,sc,ex,pm)=>{if(!free(x,z,r,pm))return null;occ.push({x,z,r});return add(type,x,z,yaw,sc,ex);};
  L.free=free;
  const ringWall=(p,rad,types,skip,gap=2.3)=>{const n=Math.max(6,Math.round(TAU*rad/2.5)),w=TAU*rad/n;for(let i=0;i<n;i++){const a=i/n*TAU+p.yaw,x=p.x+Math.sin(a)*rad,z=p.z+Math.cos(a)*rad;if(pathD(x,z)<gap||watD(x,z)<3||!inside(x,z,.6)||rng.chance(skip))continue;add(rng.pick(types),x,z,a+(rng.next()-.5)*.05,w/2.5);occ.push({x,z,r:1.1});}};
  const loc=p=>{const c=Math.cos(p.yaw),sn=Math.sin(p.yaw);return(lx,lz)=>[p.x+lx*c+lz*sn,p.z-lx*sn+lz*c];};
  const around=(p,type,n,r0,r1,rr,sc=1,ex)=>{let k=0;for(let t=0;t<n*9&&k<n;t++){const a=rng.range(0,TAU),d=rng.range(r0,r1);if(put(type,p.x+Math.sin(a)*d,p.z+Math.cos(a)*d,rng.range(0,TAU),rr,sc*rng.range(.92,1.1),typeof ex==='function'?ex():ex,1.4))k++;}return k;};
  const spots=(p,n,r0,r1)=>{const o=[];for(let t=0;t<160&&o.length<n;t++){const a=p.yaw+rng.range(0,TAU),d=rng.range(r0,r1),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(!inside(x,z,1.5)||watD(x,z)<3)continue;let ok=true;for(const q of occ)if(Math.hypot(x-q.x,z-q.z)<q.r+.8){ok=false;break;}for(const q of o)if(Math.hypot(x-q.x,z-q.z)<2.2)ok=false;if(ok)o.push({x,z,yaw:a});}return o;};
  const lootAt=(p,type,r0,r1)=>{for(let t=0;t<40;t++){const a=rng.range(0,TAU),d=rng.range(r0,r1),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(!free(x,z,.7,1))continue;occ.push({x,z,r:.7});const yaw=Math.atan2(p.x-x,p.z-z);L.loot.push({type,x,z,yaw});if(type!=='erva')addCol('chest',x,z,yaw,1,ground(x,z));return true;}return false;};
  // jaulas reservadas antes de tudo no POI
  const doCage=missionType==='resgate'&&kind==='mission';
  for(const p of pois){const at=loc(p);p.cagesDone=0;
    const cage=(lx,lz)=>{if(!doCage||!p.main||p.cagesDone)return;const b=[[lx,lz],[lx+1.5,lz-1],[lx-2,lz],[lx,lz+2],[lx+3,lz+1],[-lx,lz-1],[lx-3,-lz],[4,0],[-4,0],[0,4],[0,-4],[4,4],[-4,-4],[5,-2],[-5,2]];
      for(const q of b){const[x,z]=at(q[0],q[1]);if(free(x,z,1.5,.6)){occ.push({x,z,r:1.7});const yaw=p.yaw;L.cages.push({x,z,yaw,poi:p});addCol('cage',x,z,yaw,1,ground(x,z));p.cagesDone=1;return;}}};
    const T=p.type;
    if(T==='camp'){
      const f=[0,0];{let[x,z]=at(0,.5);if(pathD(x,z)<1.6){[x,z]=at(1.8,1.8);}add('bonfire',x,z,0);occ.push({x,z,r:1.6});}
      p.captain={x:at(0,-4)[0],z:at(0,-4)[1]};occ.push({...p.captain,r:1.2});cage(4.2,-3.4);
      for(const a of rng.shuffle([1.25,2.05,2.75,3.6,4.3,5.05]).slice(0,rng.int(3,4))){const q=a+rng.range(-.12,.12),[x,z]=at(Math.sin(q)*8.1,Math.cos(q)*8.1);put('tent',x,z,p.yaw+q+Math.PI,2.35,1,{red:rng.chance(.35)},1.2);}
      ringWall(p,11.8,['palisade'],.3);for(const a of[.45,-.45]){const[x,z]=at(Math.sin(a)*11,Math.cos(a)*11);put('brazier',x,z,0,.5,1,{},.9);}
      around(p,'banner',4,4,10.5,.35);around(p,'crate',4,5,10,.55);around(p,'barrel',3,5,10,.45);around(p,'vaso',3,4,10,.45);around(p,'biombo',2,4,9,1.1);around(p,'rack',2,4,8,.95);around(p,'cart',1,6,10,1.6);
    }else if(T==='village'){
      const[wx,wz]=at(2.6,1.4);put('well',wx,wz,p.yaw,1.4,1,{},1);cage(-3.2,-2.2);
      let n=rng.int(3,4);for(const a of rng.shuffle([.85,1.7,2.5,3.3,4.1,4.9,5.6])){if(!n)break;const q=a+rng.range(-.1,.1),d=rng.range(9.2,10.4),[x,z]=at(Math.sin(q)*d,Math.cos(q)*d);if(put(rng.chance(.6)?'house':'hut',x,z,p.yaw+q+Math.PI+rng.range(-.15,.15),3.5,1,{},1.3))n--;}
      around(p,'vaso',5,4,11,.45);around(p,'biombo',1,4,9,1.1);ringWall(p,14,['fence','fence','wall','wallbroken'],.4);around(p,'lantern',2,4,9,.5,1,{lit:true});around(p,'torch',3,4,11,.3);around(p,'cart',1,4,11,1.7);around(p,'bale',4,5,12,.7);around(p,'crate',4,5,12,.55);around(p,'barrel',3,5,12,.45);around(p,'logs',1,5,12,1.5);
    }else if(T==='ruins'){
      cage(2.5,-3.2);const hw=8.2,hd=7.2;
      const line=(x0,z0,x1,z1)=>{const d=Math.hypot(x1-x0,z1-z0),n=Math.round(d/2.5);for(let i=0;i<n;i++){const t=(i+.5)/n,[x,z]=at(lerp(x0,x1,t),lerp(z0,z1,t));if(pathD(x,z)<2.4||watD(x,z)<3||!inside(x,z,1)||rng.chance(.24))continue;add(rng.chance(.68)?'wall':'wallbroken',x,z,p.yaw+Math.atan2(z1-z0,x1-x0)*-1,d/n/2.5);occ.push({x,z,r:1.05});}};
      line(-hw,-hd,hw,-hd);line(-hw,hd,hw,hd);line(-hw,-hd,-hw,hd);line(hw,-hd,hw,hd);
      const[gx,gz]=at(0,hd);{let near=null,nd=2.2;for(const q of L.paths)for(let i=1;i+1<q.length;i++){const a=q[i],d=Math.hypot(a.x-p.x,a.z-p.z);if(Math.abs(d-8.2)<1.7&&nd>1.8){near={x:a.x,z:a.z,yaw:Math.atan2(q[i+1].x-q[i-1].x,q[i+1].z-q[i-1].z)};nd=1;}}if(near)gateAt(near,0);}
      around(p,'pillar',5,2.5,6,.5);around(p,'vaso',4,3,7.5,.45);around(p,'biombo',1,3,6,1.1);around(p,'lantern',3,3,7,.5,1,()=>({lit:rng.chance(.6)}));around(p,'statue',1,2.5,6,.8);around(p,'torch',3,3,7,.3);around(p,'grave',3,3,10,.45);
    }else if(T==='shrine'){
      const[cx,cz]=[p.x,p.z];add('shrinecore',cx,cz,p.yaw);occ.push({x:cx,z:cz,r:2.4});p.core={x:cx,z:cz};L.fires.push({x:cx,y:ground(cx,cz)+1.3,z:cz,s:.95});
      for(let i=0;i<8;i++){const a=(i+.5)/8*TAU+p.yaw;put('lantern',cx+Math.sin(a)*5.6,cz+Math.cos(a)*5.6,a+Math.PI,.45,1,{lit:true},.5);}
      for(const q of L.paths)for(let i=1;i+1<q.length;i++){const d=Math.hypot(q[i].x-cx,q[i].z-cz);if(d>8&&d<11.2&&!L.props.some(t=>t.type==='torii'&&Math.hypot(t.x-q[i].x,t.z-q[i].z)<7)){add('torii',q[i].x,q[i].z,Math.atan2(q[i+1].x-q[i-1].x,q[i+1].z-q[i-1].z));occ.push({x:q[i].x,z:q[i].z,r:2.3});}}
      for(let i=0;i<6;i++){const a=(i+.2)/6*TAU+p.yaw;put('brazier',cx+Math.sin(a)*9.4,cz+Math.cos(a)*9.4,0,.6,1,{},.9);}
      around(p,'statue',2,6,9,.8);around(p,'banner',4,7,11.5,.4,1,{white:true});ringWall(p,12.6,['fence'],.55);
    }else if(T==='tower'){
      const[x,z]=at(-2.2,-1.6);put('tower',x,z,p.yaw,2.1,1,{},.6)||add('stump',...at(-4,-4));cage(2.8,1.6);around(p,'crate',4,3,7,.55);around(p,'barrel',2,3,7,.45);around(p,'banner',2,3,7,.4);around(p,'brazier',2,3,6.5,.6);around(p,'rack',1,3,6,1);ringWall(p,7.8,['palisade'],.5);
    }else if(T==='graveyard'){
      cage(0,2.6);for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){if(rng.chance(.35))continue;const[x,z]=at(i*1.9+rng.range(-.3,.3),j*2.3-1+rng.range(-.3,.3));if(Math.hypot(x-p.x,z-p.z)<8)put('grave',x,z,p.yaw+rng.range(-.2,.2),.55,rng.range(.8,1.25),{},1);}
      around(p,'statue',1,3,7,.8);around(p,'lantern',3,2,7.5,.5,1,{lit:true});around(p,'torch',2,2,7,.3);
    }else if(T==='grove'){
      const[x,z]=at(0,-2.5);let gx=x,gz=z;if(pathD(x,z)<2.4)[gx,gz]=at(3,-3);p.great={x:gx,z:gz};L.trees.push({x:gx,z:gz,y:ground(gx,gz)-.1,s:1.75,yaw:rng.range(0,TAU),v:0,great:true});occ.push({x:gx,z:gz,r:1.9});L.colliders.push({t:0,x:gx,z:gz,r:.72,y0:-99,y1:ground(gx,gz)+9,m:7,k:'tree'});add('rope',gx,gz);
      for(const q of[[0,1.4],[2,1],[-2,1],[3,0],[-3,0]]){const[ax,az]=at(q[0],q[1]);if(free(ax,az,.9,.8)){occ.push({x:ax,z:az,r:1});L.loot.push({type:'altar',x:ax,z:az,yaw:p.yaw});addCol('altar',ax,az,p.yaw,1,ground(ax,az));break;}}
      around(p,'lantern',3,3,6.5,.5,1,{lit:true});
    }else if(T==='arena'){arenaProps(add,put,rng,L,RB,occ);
    }else if(T==='sanctuary')sanctuaryProps(add,put,rng,L,occ);
    else if(T==='home')homeProps(add,rng,L,occ,RB);
    if(p.main&&kind==='mission')p.guards=spots(p,9,2.5,p.r-2);
  }
  function gateAt(g,wings){add('gate',g.x,g.z,g.yaw);occ.push({x:g.x,z:g.z,r:3});const c=Math.cos(g.yaw),sn=Math.sin(g.yaw);
    for(const sd of[-1,1])for(let i=0;i<wings;i++){const lx=sd*(3.35+i*2.5),lz=-Math.pow(i,1.6)*.28*1.2,a=sd*i*.12,x=g.x+lx*c+lz*sn,z=g.z-lx*sn+lz*c;if(!inside(x,z,.5)||pathD(x,z)<1.9||watD(x,z)<3)continue;if(occ.some((q,k)=>k<occ.length&&q.r<2.9&&Math.hypot(x-q.x,z-q.z)<q.r+.6&&q.k!=='w'))continue;
      add(i===wings-1?'wallbroken':'wall',x,z,g.yaw+a);occ.push({x,z,r:1,k:'w'});}}
  if(kind==='mission'){
    // portal da referência logo adiante do início, com tocha, poço e carroça
    const q=L.paths[0];let acc=0,gi=1;for(let i=1;i<q.length-1;i++){acc+=Math.hypot(q[i].x-q[i-1].x,q[i].z-q[i-1].z);gi=i;if(acc>12.5)break;}
    const g={x:q[gi].x,z:q[gi].z,yaw:Math.atan2(q[gi+1].x-q[gi-1].x,q[gi+1].z-q[gi-1].z)};L.spawn.yaw=Math.atan2(g.x-s.x,g.z-s.z);
    if(!occ.some(o=>Math.hypot(o.x-g.x,o.z-g.z)<o.r+3)){gateAt(g,4);L.gate=g;const c=Math.cos(g.yaw),sn=Math.sin(g.yaw),at=(lx,lz)=>[g.x+lx*c+lz*sn,g.z-lx*sn+lz*c];
      const t=(type,lx,lz,yaw,r,ex)=>{const[x,z]=at(lx,lz);return put(type,x,z,g.yaw+yaw,r,1,ex,.7);};t('torch',-2.7,-1.4,0,.3);t('torch',2.7,-1.4,0,.3);
      const sd=rng.chance(.5)?1:-1;t('cart',sd*4.6,-3.4,sd*.7,1.6,{})||t('bale',sd*4,-3,.4,.7);t('well',-sd*5,-4.2,.3,1.4,{});t('lantern',-sd*3.1,-5.2,0,.4,{lit:true});t('bale',sd*6.4,-1.9,.5,.7);t('crate',sd*3.5,-2,.3,.5);t('barrel',sd*7,-3.6,0,.45);}
    {const dx=Math.sin(L.spawn.yaw),dz=Math.cos(L.spawn.yaw);occ.push({x:s.x,z:s.z,r:3});for(const k of[2.4,4.6,6.4])occ.push({x:s.x-dx*k,z:s.z-dz*k,r:2.3,cam:1});}
    // saída
    add('toriibig',e.x,e.z,L.exit.yaw+Math.PI);occ.push({x:e.x,z:e.z,r:4.2});{const c=Math.cos(L.exit.yaw),sn=Math.sin(L.exit.yaw);for(const k of[-1,1])add('lantern',e.x+k*4.4*c+2*sn,e.z-k*4.4*sn+2*c,L.exit.yaw,1.15,{lit:true});}
    // entradas das ondas (defesa)
    if(missionType==='defesa'){const p=pois[0],b=rng.range(0,TAU);for(let i=0;i<4;i++)for(let t=0;t<12;t++){const a=b+i*TAU/4+rng.range(-.35,.35),d=rng.range(24,33),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(inside(x,z,5)&&watD(x,z)>4&&!occ.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+2)){L.entries.push({x,z,yaw:a+Math.PI});occ.push({x,z,r:2.4});break;}}}
    // pontos de coleta: os tipos favorecidos pela trilha aparecem em dobro
    {const kinds=['lenha','cantaria','veio','fardo'],K=[...kinds];for(const y of yields){for(const k of kinds)if(NODE[k]===y)K.push(k);if(y==='erva')K.push('erva');}if(K.length<6&&!yields.length)K.push(rng.pick(kinds));
      const stay=pois.filter(p=>['camp','village','ruins','tower','graveyard'].includes(p.type));
      for(const k of K)for(let t=0;t<90;t++){let x,z,yaw;const a=rng.range(0,TAU);
        if(k==='veio'){const b=RB(a)-1.15;x=Math.sin(a)*b;z=Math.cos(a)*b;yaw=a+Math.PI;}
        else if((k==='fardo'||(k==='cantaria'&&t<40))&&stay.length){const p=rng.pick(stay),d=rng.range(p.r*.6,p.r+2.5);x=p.x+Math.sin(a)*d;z=p.z+Math.cos(a)*d;yaw=a+Math.PI;}
        else{const d=Math.sqrt(rng.next())*(R0-6);x=Math.sin(a)*d;z=Math.cos(a)*d;yaw=rng.range(0,TAU);}
        if(Math.hypot(x-s.x,z-s.z)<13||Math.hypot(x-e.x,z-e.z)<7||L.loot.some(q=>q.node&&Math.hypot(q.x-x,q.z-z)<13))continue;const pd=pathD(x,z);if(t<60&&(pd<3.2||pd>17))continue;
        if(k==='veio'?(watD(x,z)<4||occ.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+1)):!free(x,z,.85,.8))continue;
        occ.push({x,z,r:1.1});L.loot.push({type:k,node:true,x,z,yaw});addCol(k,x,z,yaw,1,ground(x,z));break;}}
    // tochas e lanternas ao longo das trilhas
    for(const q of L.paths)for(let i=3;i<q.length-3;i+=rng.int(4,6)){const a=Math.atan2(q[i+1].x-q[i].x,q[i+1].z-q[i].z),sd=rng.chance(.5)?1:-1,x=q[i].x+Math.cos(a)*2.1*sd,z=q[i].z-Math.sin(a)*2.1*sd;put(rng.chance(.55)?'lantern':'torch',x,z,a,.35,1,{lit:rng.chance(.7)},.05);}
    // achados
    for(const p of pois){if(p.type==='clearing'){lootAt(p,rng.chance(.5)?'bau':'erva',1,5);}else if(p.type!=='grove'&&p.type!=='shrine')lootAt(p,'bau',3,p.r-1.5);}
    lootAt(pois[0],'flechas',4,pois[0].r-1);
    for(let i=0;i<4;i++)lootAt({x:rng.range(-30,30),z:rng.range(-30,30)},i<3?'erva':'flechas',2,18);
  }
  for(const b of L.bridges)for(const sd of[-1,1])L.colliders.push({t:1,x:b.x+b.c*sd*(b.w/2+.08),z:b.z-b.s*sd*(b.w/2+.08),hw:.1,hd:b.len/2-.5,c:b.c,s:b.s,y0:W-2,y1:b.y+1.6,m:1,k:'rail'});
  // ---- árvores
  const cell=new Map(),ck=(x,z)=>Math.floor(x/4)*1000+Math.floor(z/4);
  const nearTree=(x,z,d)=>{const i=Math.floor(x/4),j=Math.floor(z/4);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const l=cell.get((i+a)*1000+j+b);if(l)for(const t of l)if((t.x-x)**2+(t.z-z)**2<d*d)return true;}return false;};
  const tree=(x,z,sc,v)=>{const t={x,z,y:ground(x,z)-.12,s:sc,yaw:rng.range(0,TAU),v};L.trees.push(t);const k=ck(x,z);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(t);if(inside(x,z,-3))L.colliders.push({t:0,x,z,r:.3*sc,y0:-99,y1:t.y+7*sc,m:sc>1.25?7:5,k:'tree'});};
  const poiD=(x,z)=>{let m=1e9;for(const p of pois)m=Math.min(m,Math.hypot(x-p.x,z-p.z)-p.r);return m;};
  const dens=rng.range(-.12,.16),maple=rng.range(.02,.12);L.maple=maple;
  const tryN=kind==='mission'?2600:900,capIn=kind==='mission'?rng.int(100,135):26;let nin=0;
  for(let i=0;i<tryN&&nin<capIn;i++){const a=rng.range(0,TAU),d=Math.sqrt(rng.next())*R0*1.06,x=Math.sin(a)*d,z=Math.cos(a)*d;if(!inside(x,z,1))continue;
    const n=noise(x*.045+70,z*.045)+dens,edge=smooth(R0-16,R0,d)*.5;if(n+edge<rng.next()*.62-.12)continue;
    if(home||(kind==='sanctuary'&&(z<14||Math.abs(x)<9)))continue;if(kind==='arena')continue;
    if(pathD(x,z)<2.7||poiD(x,z)<1.2||watD(x,z)<3.2||nearTree(x,z,n>.25?3.7:5)||occ.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+1.6))continue;
    const cl=noise(x*.03,z*.03+200);tree(x,z,rng.range(.82,1.3),rng.next()<maple+(cl>.45?.22:0)?4:rng.chance(.5)?(cl>0?0:2):rng.int(0,3));nin++;}
  // coroa de pinheiros sobre os penhascos
  const ringN=kind==='mission'?92:kind==='arena'?64:home?62:46;
  for(let i=0;i<ringN*3;i++){const a=i/(ringN*3)*TAU+rng.range(-.02,.02),b=RB(a)+rng.range(5,24)*(i%3?1:.8);const x=Math.sin(a)*b,z=Math.cos(a)*b;if(Math.abs(x)>97||Math.abs(z)>97)continue;if(L.water&&watD(x,z)<5)continue;if(occ.some(q=>q.cam&&Math.hypot(x-q.x,z-q.z)<6))continue;if(kind==='arena'&&((z<0&&Math.abs(x)<7&&z>-39)||(z>0&&Math.abs(Math.atan2(x,z)-.03)<.3)))continue;
    if(san&&z>0&&Math.abs(Math.atan2(x,z)-(home?.1:0))<(home?.42:.62))continue;if(nearTree(x,z,kind==='mission'?5:3.6))continue;tree(x,z,rng.range(1.05,1.7),rng.next()<maple*.7?4:rng.int(0,3));}
  if(kind==='sanctuary')sanctuaryTrees(tree,L);if(home)for(const[x,z,k,v]of[[8.6,19.5,1,4],[8.2,-17,1.2,4],[-20.5,1,1.3,1],[21.5,-6,1.3,2],[20.5,8.6,1.25,3],[-7,21.5,1.2,4],[9.5,21.5,1.3,1],[-19.5,15.5,1.3,0],[-17.5,-12,1.15,3],[-5.8,-21.5,1.15,2],[6.2,-22.5,1.2,1]])tree(x,z,k,v);
  // ---- rochas
  const rock=(x,z,sc,col=true,sink=.25)=>{const h=ground(x,z);L.rocks.push({x,z,y:h-sink*sc,s:sc,yaw:rng.range(0,TAU),v:rng.int(0,2),sy:rng.range(.7,1.25),tilt:rng.range(-.25,.25)});if(col)L.colliders.push({t:0,x,z,r:.8*sc,y0:-99,y1:h+.85*sc,m:sc>1.1?7:sc>.7?5:1,k:'rock'});};
  {const n=Math.round(TAU*R0/3.4);for(let i=0;i<n;i++){const a=(i+rng.range(-.35,.35))/n*TAU,sc=home?rng.range(1.1,2.2):rng.range(1.2,3),r=RB(a)+sc*.8+rng.range(.1,1.6),x=Math.sin(a)*r,z=Math.cos(a)*r;if(L.water&&watD(x,z)<3)continue;if(occ.some(q=>q.cam&&Math.hypot(x-q.x,z-q.z)<q.r+sc*.6))continue;rock(x,z,sc,true,.35);if(rng.chance(.35)){const b=a+rng.range(-.03,.03),r2=RB(b)+.4;const x2=Math.sin(b)*r2,z2=Math.cos(b)*r2;if(pathD(x2,z2)>2)rock(x2,z2,rng.range(.5,1));}}}
  for(let k=kind==='mission'?rng.int(16,26):kind==='arena'||home?0:3;k>0;k--){for(let t=0;t<20;t++){const a=rng.range(0,TAU),d=Math.sqrt(rng.next())*(R0-5),x=Math.sin(a)*d,z=Math.cos(a)*d,sc=rng.range(.55,1.7);if(!free(x,z,sc,1.7)||poiD(x,z)<1||nearTree(x,z,1.4+sc))continue;if(san&&z<20)continue;occ.push({x,z,r:sc});rock(x,z,sc);for(let j=rng.int(1,3);j>0;j--){const b=rng.range(0,TAU),s2=sc*rng.range(.25,.5),x2=x+Math.sin(b)*(sc+s2*.7),z2=z+Math.cos(b)*(sc+s2*.7);if(pathD(x2,z2)>1.5)rock(x2,z2,s2,s2>.4);}break;}}
  if(L.water)for(let i=0;i<(kind==='mission'?46:home?20:26);i++){const w=L.water;let x,z;if(w.type==='stream'){const p=rng.pick(w.pts),a=rng.range(0,TAU),d=rng.range(1.6,3.4);x=p.x+Math.sin(a)*d;z=p.z+Math.cos(a)*d;if(watD(x,z)<1.2&&rng.chance(.6))continue;}else{const a=rng.range(0,TAU),d=w.r+rng.range(-1.2,1);x=w.x+Math.sin(a)*d;z=w.z+Math.cos(a)*d;}
    if(pathD(x,z)<2.4||(!inside(x,z)&&rng.chance(.5)))continue;rock(x,z,rng.range(.18,.62),false,.35);}
  // ---- plantas rasteiras
  for(let i=0;i<(kind==='mission'?1500:420);i++){const a=rng.range(0,TAU),d=Math.sqrt(rng.next())*(R0+3),x=Math.sin(a)*d,z=Math.cos(a)*d,dp=pathD(x,z);if(dp<1.5||watD(x,z)<2.2||occ.some(q=>Math.hypot(x-q.x,z-q.z)<q.r*.8))continue;if(kind==='sanctuary'&&z<-1&&Math.abs(x)<5)continue;if(home&&(Math.hypot(x,z)<8.5&&rng.chance(.6)||LOTS.some(l=>Math.hypot(x-l.x,z-l.z)<l.w*.62)))continue;const shade=nearTree(x,z,3.4),pd=poiD(x,z);if(pd<-3&&!home)continue;if(!shade&&noise(x*.1,z*.1+40)<.12)continue;
    L.plants.push({x,z,y:ground(x,z)-.04,s:rng.range(.7,1.35),yaw:rng.range(0,TAU),v:shade?(rng.chance(.7)?0:1):rng.chance(.45)?1:2});}
  // quadros de luz: portal, bosque, lugar principal e saída
  L.beams=[];if(L.gate)L.beams.push({x:L.gate.x,z:L.gate.z,n:3,w:1.6,k:1.3});for(const p of pois)if(p.type==='grove')L.beams.push({x:p.x,z:p.z,n:3,w:3});else if(p.main)L.beams.push({x:p.x,z:p.z,n:2,w:3.5});if(L.exit)L.beams.push({x:e.x,z:e.z,n:2,w:1.6,k:1.2});
  // pontos de som ambiente: água e fogo
  L.ambient=[];if(L.water){const w=L.water;if(w.type==='lake')L.ambient.push({type:'lago',x:w.x,z:w.z,r:w.r,yaw:0});else for(let i=0;i<w.pts.length;i+=3)if(inside(w.pts[i].x,w.pts[i].z,-4))L.ambient.push({type:'riacho',x:w.pts[i].x,z:w.pts[i].z,r:3,yaw:0});}
  for(const p of L.props)if(p.type==='bonfire'||p.type==='brazier'||p.type==='torch'||p.type==='shrinecore')L.ambient.push({type:p.type==='torch'?'tocha':'fogueira',x:p.x,z:p.z,r:1,yaw:0});
  masks(L,rng,{pathD:dPath,watD:dWat,RB,poiD,kind,home});
  nav(L);
  // ---- verificação de alcance
  const need=[...pois.map(p=>({x:p.x,z:p.z,r:p.type==='shrine'||p.type==='camp'||p.type==='grove'?4:3})),...L.loot.map(q=>({...q,r:1.7})),...L.cages.map(q=>({...q,r:2.3})),...L.entries.map(q=>({...q,r:1.5}))];
  if(L.exit)need.push({x:L.exit.x,z:L.exit.z,r:1.5});for(const p of pois)if(p.captain)need.push({...p.captain,r:1.5});
  L.need=need;L.bad=need.filter(q=>!L.reach(q.x,q.z,q.r));
  if(kind==='mission'){L.loot=L.loot.filter(q=>L.reach(q.x,q.z,1.7));const hard=need.filter(q=>!L.reach(q.x,q.z,q.r)&&!q.type);
    if(hard.length||(doCage&&L.cages.length<3)||(missionType==='defesa'&&L.entries.length<3))L.ok=false;for(const p of pois)if(p.guards)p.guards=p.guards.filter(q=>L.reach(q.x,q.z,.7));}
  return L;
}

function crossings(pts,paths){const out=[];for(const p of paths)for(let i=0;i+1<p.length;i++)for(let j=0;j+1<pts.length;j++){
  const a=p[i],b=p[i+1],c=pts[j],d=pts[j+1],rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,den=rx*sz-rz*sx;if(Math.abs(den)<1e-6)continue;
  const t=((c.x-a.x)*sz-(c.z-a.z)*sx)/den,u=((c.x-a.x)*rz-(c.z-a.z)*rx)/den;if(t<0||t>1||u<0||u>1)continue;
  const x=a.x+rx*t,z=a.z+rz*t,i0=Math.max(0,i-1),i1=Math.min(p.length-1,i+2),yaw=Math.atan2(p[i1].x-p[i0].x,p[i1].z-p[i0].z);
  if(Math.abs(den)/(Math.hypot(rx,rz)*Math.hypot(sx,sz))<.72)return null;
  if(out.some(q=>Math.hypot(q.x-x,q.z-z)<7))return null;out.push({x,z,yaw});}
  return out.length>4?null:out;}

function masks(L,rng,{pathD,watD,RB,poiD,kind,home}){
  const C=new Uint8Array(MN*MN*4),D=new Uint8Array(MN*MN*4).fill(0),ao=new Float32Array(MN*MN).fill(1),n=L.noise;
  const dark=(x,z,r,k)=>{const x0=Math.max(0,Math.floor((x-r+HALF)/MS)),x1=Math.min(MN-1,Math.ceil((x+r+HALF)/MS)),z0=Math.max(0,Math.floor((z-r+HALF)/MS)),z1=Math.min(MN-1,Math.ceil((z+r+HALF)/MS));for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const d=Math.hypot((i+.5)*MS-HALF-x,(j+.5)*MS-HALF-z)/r;if(d<1)ao[j*MN+i]*=1-k*(1-d)*(1-d*d);}};
  for(const c of L.colliders)if(c.k!=='rail')dark(c.x,c.z,(c.t?Math.max(c.hw,c.hd):c.r)+1.1,.5);for(const t of L.trees)dark(t.x,t.z,3*t.s,.4);
  const litter=new Float32Array(MN*MN);for(const t of L.trees){const r=4.4*t.s,x0=Math.max(0,Math.floor((t.x-r+HALF)/MS)),x1=Math.min(MN-1,Math.ceil((t.x+r+HALF)/MS)),z0=Math.max(0,Math.floor((t.z-r+HALF)/MS)),z1=Math.min(MN-1,Math.ceil((t.z+r+HALF)/MS));for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const d=Math.hypot((i+.5)*MS-HALF-t.x,(j+.5)*MS-HALF-t.z)/r;if(d<1)litter[j*MN+i]=Math.max(litter[j*MN+i],1-d);}}
  const plaza=L.pois.filter(p=>p.type!=='clearing'),bare={camp:.72,village:.66,ruins:.42,shrine:.62,tower:.55,graveyard:.35,grove:.3,arena:.95,sanctuary:.34,home:.01};
  const spot=[...L.loot,...L.cages];
  for(let j=0;j<MN;j++)for(let i=0;i<MN;i++){const k=j*MN+i,x=(i+.5)*MS-HALF,z=(j+.5)*MS-HALF,r=Math.hypot(x,z);if(r>HALF+20){continue;}
    const n1=n(x*.33,z*.33),n2=n(x*.07+20,z*.07),dw=watD[k],edge=r-RB(Math.atan2(x,z));
    let dirt=1-smooth(.95,2.05,pathD[k]+n1*.55),stone=0;
    for(const p of plaza){const d=Math.hypot(x-p.x,z-p.z);if(d<p.r+3){const b=p.r*bare[p.type];dirt=Math.max(dirt,1-smooth(b*.75,b*1.25,d+n1*2.2));if(p.type==='shrine')stone=Math.max(stone,1-smooth(5.9,6.7,d));if(p.type==='home')stone=Math.max(stone,(1-smooth(1.35,1.75,Math.abs(x)+n1*.2))*smooth(-18.5,-15,z+n1)*(1-smooth(24,27,z)),1-smooth(2.6,3.1,Math.hypot(x-5.7,z-14.8)));if(p.type==='sanctuary')stone=Math.max(stone,(1-smooth(1.3,1.7,Math.abs(x)+n1*.2))*smooth(-9,-5,z)*(1-smooth(18,24,z)));}}
    const tallN=n(x*.05-60,z*.05+11)+n1*.12;let clr=0;for(const p of L.pois)if(p.type==='clearing')clr=Math.max(clr,1-smooth(p.r*.6,p.r+3,Math.hypot(x-p.x,z-p.z)+n1*2));
    const rocky=smooth(-.6,1.8,edge+n1),wetb=1-smooth(1.6,2.6,dw);
    let g=(home?.62:1)*(1-smooth(.15,.75,dirt))*(1-wetb)*(1-stone)*(1-smooth(2.5,5,edge)*.7)*(1-litter[k]*.72)*(.72+.5*n2);
    let tall=clamp(smooth(.1,.2,tallN)+clr)*(1-smooth(.02,.2,dirt))*(1-smooth(-3,0,edge))*(1-wetb)*smooth(1.5,2.3,pathD[k]);
    if(kind==='arena'){tall=0;const br=n1*.9+n2*.7;stone=Math.max((1-smooth(16.4,17,r+br*2.4))*smooth(-.62,-.5,br+(r<6?.4:0)),0)*(1-(smooth(10.6,10.8,r)*(1-smooth(11.7,11.9,r))));dirt=1;}if(kind==='home')tall=clamp(smooth(20,25,r+n1*2)*1.1)*(1-smooth(.02,.2,dirt))*(1-smooth(-2.5,0,edge))*(Math.abs(x)<4.5?0:1)*(z<-9&&Math.abs(x)<8?0:1);else for(const p of plaza)if(Math.hypot(x-p.x,z-p.z)<p.r+.5)tall=0;
    if(kind==='sanctuary'){tall=smooth(5,8,-x+n1)*(z>-6?1:0)*(1-smooth(-3,0,edge));if(Math.hypot(x+2,z+4)<4)tall=0;}
    if(kind==='mission'&&(Math.hypot(x-L.spawn.x,z-L.spawn.z)<4||Math.hypot(x-L.spawn.x+Math.sin(L.spawn.yaw)*4.4,z-L.spawn.z+Math.cos(L.spawn.yaw)*4.4)<3))tall=0;
    for(const p of spot)if(Math.abs(p.x-x)<1.6&&Math.abs(p.z-z)<1.6&&Math.hypot(p.x-x,p.z-z)<1.6){tall=0;g*=.3;}
    const wet=clamp((1-smooth(2,4.6,dw))+dirt*smooth(.18,.5,n(x*.21+90,z*.21)+.0));
    C[k*4]=dirt*255;C[k*4+1]=clamp(g)*255;C[k*4+2]=tall*255;C[k*4+3]=wet*255;
    D[k*4]=clamp(ao[k],.25,1)*255;D[k*4+1]=clamp(litter[k]*1.5+smooth(.2,.6,n2)*.25)*255;D[k*4+2]=stone*255;D[k*4+3]=rocky*255;}
  L.C=C;L.D=D;
  L.tallAt=(x,z)=>{const i=clamp(Math.floor((x+HALF)/MS),0,MN-1),j=clamp(Math.floor((z+HALF)/MS),0,MN-1);return C[(j*MN+i)*4+2]/255;};
}

export function nav(L){
  const B=new Uint8Array(NN*NN);L.nav=B;
  for(let j=0;j<NN;j++)for(let i=0;i<NN;i++){const x=i-NH+.5,z=j-NH+.5;if(Math.hypot(x,z)>L.radius(Math.atan2(x,z))-.7)B[j*NN+i]=1;}
  const pad=.64;for(const c of L.dyn?L.colliders.concat(L.dyn):L.colliders){if(!(c.m&1))continue;const e=(c.t?Math.hypot(c.hw,c.hd):c.r)+pad,x0=Math.max(0,Math.floor(c.x-e+NH)),x1=Math.min(NN-1,Math.floor(c.x+e+NH)),z0=Math.max(0,Math.floor(c.z-e+NH)),z1=Math.min(NN-1,Math.floor(c.z+e+NH));
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const dx=i-NH+.5-c.x,dz=j-NH+.5-c.z;let hit;if(c.t){const a=Math.abs(dx*c.c-dz*c.s)-c.hw,b=Math.abs(dx*c.s+dz*c.c)-c.hd;hit=Math.hypot(Math.max(a,0),Math.max(b,0))<pad;}else hit=Math.hypot(dx,dz)<c.r+pad;if(hit)B[j*NN+i]=1;}}
  const vis=new Uint8Array(NN*NN),Q=new Int32Array(NN*NN);let h=0,t=0;const s0=(Math.floor(L.spawn.z+NH))*NN+Math.floor(L.spawn.x+NH);vis[s0]=1;Q[t++]=s0;
  while(h<t){const k=Q[h++],i=k%NN;for(const d of[1,-1,NN,-NN]){const q=k+d;if(q<0||q>=NN*NN||(d===1&&i===NN-1)||(d===-1&&i===0)||vis[q]||B[q])continue;vis[q]=1;Q[t++]=q;}}
  L.vis=vis;L.reach=(x,z,r)=>{const R=Math.ceil(r);for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const i=Math.floor(x+a+NH),j=Math.floor(z+b+NH);if(i<0||j<0||i>=NN||j>=NN)continue;if(vis[j*NN+i]&&Math.hypot(i-NH+.5-x,j-NH+.5-z)<=r+.3)return true;}return false;};
}

function arenaProps(add0,put,rng,L,RB,occ){
  // corredor da câmera atrás do jogador sempre livre
  const add=(t,x,z,...a)=>z<-18&&Math.abs(x)<9?null:add0(t,x,z,...a);occ.push({x:0,z:-26,r:7});
  // portão gigante de ferro: um batente de pé, outro arrancado e caído
  add('bigpillar',-6.4,26.5,0);add('bigpillar',6.4,26.5,0);add('ironstand',-3.4,27.2,.14);add('irongate',7.8,17.8,-.5);add('biglintel',0,26.5,0);
  occ.push({x:-6.4,z:26.5,r:2.6},{x:6.4,z:26.5,r:2.6},{x:8,z:18,r:4.6},{x:0,z:8,r:6},{x:0,z:-21,r:3});
  const N=10;for(let i=0;i<N;i++){const a=(i+.5)/N*Math.PI*2,r=24.5,x=Math.sin(a)*r,z=Math.cos(a)*r;if(!occ.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+.8)){add('brazier',x,z,0,1.25);occ.push({x,z,r:1});}}
  for(let i=0;i<16;i++){const a=(i+.1)/16*Math.PI*2,r=26.6+rng.range(-.4,.6),x=Math.sin(a)*r,z=Math.cos(a)*r;if(!occ.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+.8)){add('banner',x,z,a+Math.PI,1.3,{dark:i%2===0});occ.push({x,z,r:.5});}}
  for(let i=0;i<34;i++){const a=i/34*Math.PI*2,r=RB(a)-1.6,x=Math.sin(a)*r,z=Math.cos(a)*r;if((Math.abs(x)<8.5&&z>20)||(Math.abs(x)<9&&z<-18)||rng.chance(.22))continue;add('palisade',x,z,a,2*Math.PI*r/34/2.5);occ.push({x,z,r:1.2});}
  for(let i=0;i<14;i++){const a=rng.range(0,6.28),r=rng.range(20.5,25);const x=Math.sin(a)*r,z=Math.cos(a)*r;put(rng.pick(['rack','crate','barrel','vaso','vaso']),x,z,a+Math.PI,1,1,{},1.6);}
}
function homeProps(add,rng,L,occ,RB){
  for(const l of LOTS)occ.push({x:l.x,z:l.z,r:Math.max(l.w,l.d)*.55});
  add('toriibig',0,23,0);add('torii',-.4,-21.2,0,1.05);add('sino',5.7,14.8,LOTS[6].yaw);add('quadro',-4.8,17,LOTS[7].yaw);add('quadro',-5.1,-11.6,LOTS[8].yaw,.95,{red:1});
  add('well',8.2,10.4,.4);add('cart',17.6,-6.8,.9);add('stump',-8.7,-9.6);
  // muro que envolve o terreno, com falhas do tempo
  const n=62;for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI*2,r=RB(a)-1.9,x=Math.sin(a)*r,z=Math.cos(a)*r;if((z>19&&Math.abs(x)<6)||(z<-24&&Math.abs(x)<3.6)||rng.chance(.12))continue;add(rng.chance(.8)?'wall':'wallbroken',x,z,a,2*Math.PI*r/n/2.5);occ.push({x,z,r:1.2});}
}
function sanctuaryProps(add0,put,rng,L,occ){const add=(t,x,z,a,s,e)=>add0(t,-x,z,-a,s,e);
  add('torii',0,2.4,0,1.18);add('torii',.2,12.5,0,1.1);add('hall',3.9,16.5,Math.PI+.35,1.25);
  for(const[x,z,l,s]of[[-2.3,-4.2,1,1],[2.7,-1.2,1,1.05],[-2.5,5.4,1,1],[2.6,7.4,1,1],[-2.4,11,1,1]])add('lantern',x,z,0,s,{lit:!!l});
  add('banner',6.6,10.6,.3,1,{white:true});add('banner',7.8,12,.4,1,{white:true});add('statue',5.1,4.6,Math.PI+.5,1);add('brazier',-1.9,13.4,0,.9);
  for(let i=0;i<4;i++)add(i===3?'wallbroken':'wall',8.4+i*2.42,13.6-i*.55,.22);
  add('grave',6.2,1.5,2.9,.9);add('grave',7.2,2.3,3.3,1.1);
  add('gate',.4,-19,0);
}
function sanctuaryTrees(tree0,L){const tree=(x,z,s,v)=>tree0(-x,z,s,v);tree(6.7,.6,1.45,0);tree(12,23,1.25,2);tree(10.8,9.5,1.35,1);tree(-15.5,18,1.3,4);tree(9,20,1.5,4);tree(14,16,1.3,3);tree(-20,11,1.4,1);tree(-18,2,1.3,0);}
