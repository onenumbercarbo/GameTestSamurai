// Vila Alagada: Afogada Que Chama, Barqueiro do Fundo e Dama Shizuku. Corpos já carregados (aldeã e oni) com
// pano retingido no material (char_yokai.js) e o que é só deles modelado aqui: cabelos, véus, palha, remo, coroa, leque.
import {Builder,TAU,mix,hex,mulc,hash,B,joints,skirtBones,wSkirt} from './char_parts.js';
import {addCorpo,getCorpo} from './char_asset.js';
import {yokaiStyle,yokaiParts,MASKY,MASKOVAL} from './char_yokai.js';
const PI=Math.PI,TN=[.92,0,1],HR=[.5,0,4],MT=[.3,.8,3],ST=[.9,0,5],LT=[.62,0,6];
export function chain(r,anchor,pts,o={}){const first=r.J.length;for(const p of pts)r.J.push(p.slice());r.chains.push({anchor,first,n:pts.length,stiff:o.stiff??.25,back:o.back??0,wind:o.wind??1,grav:o.grav??1,drag:o.drag??.9});return first;}
// peso ao longo de uma cadeia pela altura (cadeias que descem)
export const wY=(first,pts)=>p=>{let i=0;while(i<pts.length-2&&p[1]<pts[i+1][1])i++;const t=Math.min(1,Math.max(0,(pts[i][1]-p[1])/(pts[i][1]-pts[i+1][1])));return[first+i,1-t,first+i+1,t];};
// mecha longa e molhada: tubo achatado numa cadeia própria
export function lock(b,r,pts,w,col,o={}){const f=chain(r,o.anchor??B.head,pts,{stiff:o.stiff??.16,back:o.back??.08,wind:o.wind??.6});
  b.tube(pts,t=>{const k=w*(.75+.5*Math.sin(Math.min(1,t*1.6)*PI*.6))*(1-t**3*.9);return[k,k*.30];},{nu:6,nv:o.nv??9,keep:1,skin:wY(f,pts),mat:HR,col});}
// fio de cabelo curvo: pontos com ondulação (Catmull-Rom), para mechas finas
function curva(c,n=3){const out=[];for(let i=0;i<c.length-1;i++){const p0=c[Math.max(0,i-1)],p1=c[i],p2=c[i+1],p3=c[Math.min(c.length-1,i+2)];for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;out.push([0,1,2].map(d=>.5*(2*p1[d]+(p2[d]-p0[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t2+(3*p1[d]-p0[d]-3*p2[d]+p3[d])*t3)));}}out.push(c[c.length-1]);return out;}
const mistura=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
export const liso=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// perfil do corpo por altura: [y, meia-largura, frente, costas]
export const perfil=rows=>y=>{let i=0;while(i<rows.length-2&&y<rows[i+1][0])i++;const A=rows[i],Bq=rows[i+1],t=Math.min(1,Math.max(0,(A[0]-y)/(A[0]-Bq[0])));return[mix(A[1],Bq[1],t),mix(A[2],Bq[2],t),mix(A[3],Bq[3],t)];};
// uma veste só, do peito à barra: nasce por dentro do tronco e abre embaixo, sem degrau no quadril
export function veste(b,r,o){const Ws=r.skirt&&wSkirt(r.skirt),nu=o.nu||40,nv=o.nv||22,ab=y=>o.open?o.open(y):0;
  const ang=(u,q)=>{const a=ab(mix(o.top,o.bot,q));return a+u*(TAU-2*a);};
  b.surf(nu,nv,(u,q)=>{const a=ang(u,q),y=mix(o.top,o.bot,q),[x,f,bk]=o.prof(y),c=Math.cos(a),s2=Math.sin(a),dobra=(o.fold||0)*Math.sin(a*11+1)*liso(.9,.2,y),tras=Math.max(0,-c);
      return[s2*(x+dobra),y+(o.hem?o.hem(a,u)*liso(o.bot+.3,o.bot,y):0),c*((c>0?f:bk)+dobra)-(o.cauda||0)*tras*tras*liso(.6,o.bot,y)];},
    {closed:!o.open,keep:1,mat:TN,skin:(p,u,q)=>{const y=mix(o.top,o.bot,q);if(y>1.04){const t=liso(1.04,1.24,y),c=liso(1.22,1.34,y);return[B.hips,1-t,B.spine,t*(1-c),B.chest,t*c];}return Ws?Ws(p,u,q,ang(u,q)):B.hips;},
     col:(u,q)=>o.col(ang(u,q),mix(o.top,o.bot,q),u,q)});}
// manga larga de quimono, pendurada no antebraço
export function sleeve(b,J,s,col,trim,len,o={}){const fa=s>0?B.faL:B.faR,e=J[fa],h=J[s>0?B.haL:B.haR],ua=J[s>0?B.uaL:B.uaR];
  b.surf(14,8,(u,v)=>{const a=u*TAU,c=Math.cos(a),sn=Math.sin(a),t=v,cx=t<.45?mix(ua[0],e[0],t/.45):mix(e[0],h[0],(t-.45)/.55*.92),cy=t<.45?mix(ua[1],e[1],t/.45):mix(e[1],h[1],(t-.45)/.55*.92),cz=t<.45?mix(ua[2],e[2],t/.45):mix(e[2],h[2],(t-.45)/.55*.92);
    const rad=.052+.035*t*(o.wide??1),drop=c<0?-c*len*Math.pow(t,1.7):0;return[cx+sn*rad,cy+c*rad*.8-drop,cz+sn*rad*.15+c*.006];},
    {closed:true,keep:1,skin:(p,u,v)=>v<.3?(s>0?B.uaL:B.uaR):v<.55?[s>0?B.uaL:B.uaR,.5,fa,.5]:fa,mat:TN,col:(u,v)=>v>.93?trim:mulc(col,.86+.16*Math.sin(u*PI*10)*v)});}
function base(kind,v,corpo,o={}){const CR=getCorpo(corpo),b=new Builder(),yk=yokaiStyle(kind,v),r={J:joints(o.j||CR.d.j),b,chains:[],weapon:o.weapon||'none',grip2:o.grip2??0,smooth:1,tip:0,base:0,yokai:yk,...o.rig};
  b.yk=yk;yokaiParts(b,r.J,yk);if(o.semMascara)yk.mask=0;const sk=[.90,.94,.96];addCorpo(b,CR,m=>m[2]===9&&m[0]>.5?sk:m[2]===10?[.55,.6,.7]:null);return{r,b,J:r.J,CR};}

function afogada(v){const{r,b,J,CR}=base('afogada',v,'aldea',{rig:{scale:.98,style:'woman'}});if(CR.d.skirt)skirtBones(r,CR.d.skirt);
  const HC=hex(v%2?0x0b1216:0x0d1110),W=hex(0xc4d2d0),WD=hex(0x8ea4a6);
  // cabelo até a cintura nas costas; na frente, fios finos, molhados e curvos cruzando um lado do rosto
  for(let i=0;i<9;i++){const x=(i/8-.5),a=x*2.3;const X=Math.sin(a)*.095,Z=-Math.cos(a)*.095;lock(b,r,[[X*.75,1.665-Math.abs(x)*.04,Z*.8],[X*1.15,1.50,Z*1.1-.02],[X*1.35,1.30,Math.min(-.15,Z*1.4-.06)],[X*1.3,1.08-hash(i)*.10,Math.min(-.17,Z*1.3-.08)]],.034,mulc(HC,.9+.3*hash(i+3)),{back:.10});}
  const s=v%2?-1:1,fio=(pts,w,o)=>lock(b,r,curva(pts.map(p=>[p[0]*s,p[1],p[2]])),w,HC,Object.assign({stiff:.30,wind:.3,nv:18},o));
  fio([[.020,1.692,.086],[.050,1.652,.122],[.044,1.610,.132],[.074,1.560,.128],[.068,1.495,.134],[.088,1.420,.152],[.080,1.340,.180]],.0050);
  fio([[.034,1.688,.082],[.072,1.645,.112],[.092,1.590,.110],[.078,1.535,.108],[.100,1.465,.128],[.114,1.385,.158],[.102,1.300,.178]],.0065);
  fio([[.050,1.680,.070],[.098,1.610,.090],[.094,1.545,.094],[.114,1.475,.096],[.106,1.400,.118],[.128,1.320,.132]],.0080,{stiff:.26});
  fio([[-.040,1.684,.078],[-.084,1.625,.094],[-.100,1.560,.082],[-.092,1.490,.088],[-.112,1.420,.098],[-.102,1.330,.130]],.0070,{stiff:.26});
  for(const k of[1,-1])sleeve(b,J,k,W,hex(0x7c9896),.13);
  // lenço triangular do funeral na testa
  b.surf(8,3,(u,q)=>{const x=(u-.5)*2;return[x*.050*(1-q),1.672+q*.070,.108-q*.034-x*x*.022];},{keep:1,skin:B.head,mat:TN,col:hex(0xe6eeec)});
  // mortalha inteira, encharcada: manchas de água que sobem da barra, com a marca da maré na borda
  const MOL=hex(0x2c4a50),MARCA=hex(0x14262c),agua=a=>.30+.20*Math.pow(Math.max(0,Math.sin(a*3+1.3)),3)+.09*Math.sin(a*7+.4)+.04*Math.sin(a*13);
  veste(b,r,{top:1.25,bot:.075,nu:48,nv:30,fold:.008,hem:(a,u)=>-.06*Math.abs((u*13)%1-.5),
    prof:perfil([[1.25,.105,.110,.075],[1.16,.146,.172,.104],[1.02,.172,.204,.128],[.90,.190,.168,.140],[.70,.182,.148,.146],[.45,.186,.148,.150],[.22,.208,.176,.178],[.07,.238,.212,.214]]),
    col:(a,y)=>{const h=agua(a),m=liso(h+.02,h-.05,y),linha=Math.max(0,1-Math.abs(y-h)/.035),veio=.93+.07*Math.sin(a*17+y*3);
      let c=mistura(mulc(W,veio),mulc(MOL,.75+.5*liso(.07,h,y)),m*.95);c=mistura(c,MARCA,linha*.85);if(y>.99&&y<1.08)c=mulc(c,.72);return c;}});
  return r;}

function barqueiro(v){const{r,b,J}=base('barqueiro',v,'bruto',{j:{sw:.262,hw:.125,al:1.06},weapon:'club',grip2:.46,rig:{scale:1.44,wideArm:1,set:'yari',style:'giant'}});
  skirtBones(r,{n:8,rows:1,y1:.62,r1:.27,leg:[.15,.12]});
  const P=[hex(0x8a7a4a),hex(0x6e6a3e)],ROPE=hex(0x6a5c40),WOOD=hex(0x2e241c),IRON=hex(0x3c464a);
  // chapéu de palha largo, baixo sobre os olhos
  const R=.40,cy=1.665;
  b.surf(32,5,(u,q)=>{const a=u*TAU,c=Math.cos(a),rr=R*q,fr=q>.99?.018*Math.abs((u*29)%1-.5)*4:0;return[Math.sin(a)*rr,cy+.19*(1-q**1.1)-.045*q*q*Math.max(0,c)-fr,c*rr];},{closed:true,keep:1,skin:B.head,mat:ST,col:(u,q)=>mulc(P[0],.75+.35*hash(u*97|0)+.1*q)});
  b.surf(32,2,(u,q)=>{const a=u*TAU,c=Math.cos(a),k=1-q*.97,rr=R*k*.985;return[Math.sin(a)*rr,cy+.19*(1-k**1.1)-.045*k*k*Math.max(0,c)-.016,c*rr];},{closed:true,keep:1,skin:B.head,mat:ST,col:mulc(P[1],.35)});
  // capa de junco encharcada: quatro camadas cheias cobrindo os ombros, barra em dentes curtos, gotas, algas e corda
  const braco=(x,y)=>x>0?B.uaL:B.uaR,peso=(p)=>{const y=p[1],k=liso(.19,.38,Math.abs(p[0]))*.55*(y>1.12?1:0),base=y>1.46?B.neck:y>1.2?B.chest:B.spine,w=y>1.46?.35:1;
    return[B.chest,(1-k)*(y>1.46?1-w:0),base,(1-k)*w,braco(p[0]),k];};
  const G1=hex(0x756a3c),G2=hex(0x554f2c),G3=hex(0x3a3a22),N=56;
  [[1.515,1.31,.150,.125,.430,.265,.42,1.00],[1.47,1.17,.270,.190,.470,.295,.62,.92],[1.31,.98,.300,.225,.455,.320,1.00,.84],[1.14,.76,.290,.230,.425,.335,1.30,.74]].forEach(([y0,y1,x0,z0,x1,z1,open,lum],t)=>{
    const pt=(u,q)=>{const a=open+u*(TAU-2*open),i=Math.round(u*N),jag=q>.99?(i%2?.075:0)+.05*hash(i*3+t*17):0,d=Math.sin(q*PI/2),tuf=1+.035*Math.sin(a*23+t*2)*q;
      return[Math.sin(a)*mix(x0,x1,d)*tuf,mix(y0,y1,q*q*.55+q*.45)-jag,Math.cos(a)*mix(z0,z1,d)*tuf-.035];};
    b.surf(N,6,pt,{keep:1,mat:ST,skin:peso,col:(u,q)=>{const i=Math.round(u*N),h=hash(i+t*31);return mulc([G1,G2,G3][(h*2.3|0)+(q>.8?1:0)>2?2:(h*2.3|0)+(q>.8?1:0)]||G1,lum*(.55+.65*liso(0,.55,q))*(.85+.35*hash(i*7+t)));}});
    // gotas penduradas na barra
    for(let i=1;i<N;i+=7){const q=pt((i+t*2)/N,1);if((i+t*2)<N)b.blob([q[0],q[1]-.018,q[2]],[.007,.016,.007],{nu:5,nv:4,keep:1,skin:peso(q),mat:MT,col:hex(0x9fd8dc)});}});
  // algas: fitas escuras e onduladas escorrendo dos ombros e da aba do chapéu
  const ALGA=[hex(0x1c3a24),hex(0x2e4a1e),hex(0x123028)];
  const alga=(x,y,z,len,w,anchor,i)=>{const pts=[0,1,2,3,4].map(k=>[x*(1+.04*k)+Math.sin(k*2.1+i)*.022,y-len*k/4,z*(1+.03*k)+Math.cos(k*1.7+i)*.016]),f=chain(r,anchor,pts,{stiff:.10,wind:.9});
    b.ribbon(pts,t=>w*(.55+.75*Math.abs(Math.sin(t*9+i)))*(1-t*.65),[Math.cos(Math.atan2(x,z)),0,-Math.sin(Math.atan2(x,z))],{nv:12,nu:2,keep:1,skin:wY(f,pts),mat:HR,col:ALGA[i%3]});};
  [[.34,1.48,.12],[-.36,1.46,.10],[.40,1.38,-.09],[-.41,1.36,-.11],[.20,1.50,-.21],[-.14,1.52,-.20],[.03,1.40,-.285],[.27,1.30,.18],[-.30,1.28,.17],[.36,1.13,-.19],[-.32,1.10,-.23]].forEach(([x,y,z],i)=>alga(x,y,z,.28+.22*hash(i+5),.024,B.chest,i));
  for(let i=0;i<7;i++){const a=.9+i*.75,x=Math.sin(a)*.385,z=Math.cos(a)*.385;alga(x,1.645,z,.13+.16*hash(i+11),.012,B.head,i+2);}
  // corda grossa: gola torcida, volta a tiracolo e um rolo pendurado no ombro
  const CORDA=hex(0x8a7650),torce=(u,v)=>mulc(CORDA,(Math.floor(u*4+v*60)&1)?.62:1.05),grossa=(pts,w,nv,skin)=>b.tube(pts,()=>w,{nu:6,nv,keep:1,skin,mat:LT,col:torce});
  const anel=(y,rx,rz,z,n=12)=>Array.from({length:n+1},(_,i)=>{const a=i/n*TAU;return[Math.sin(a)*rx,y+.012*Math.sin(a*3),Math.cos(a)*rz+z];});
  grossa(anel(1.425,.235,.205,-.015).map(p=>[p[0],p[1]-.11*Math.max(0,p[2]/.19),p[2]]),.022,36,B.chest);
  grossa([[.34,1.44,.13],[.20,1.34,.245],[.02,1.18,.250],[-.16,1.04,.225],[-.27,.97,.06]],.022,24,p=>p[1]>1.2?B.chest:B.spine);
  for(let k=0;k<3;k++){const o=k*.022;grossa(Array.from({length:13},(_,i)=>{const a=i/12*TAU;return[-.265+Math.sin(a)*(.052+o*.2)-o*.3,.86+Math.cos(a)*(.095-o*.6)-o*.5,.215+o*.5+Math.sin(a)*.012];}),.014,24,B.hips);}
  // corda no peito e rede enrolada na cintura
  b.tube([[.23,1.42,.02],[.08,1.27,.20],[-.12,1.08,.19],[-.25,1.00,.02]],()=>.017,{nu:6,nv:10,keep:1,skin:(p)=>p[1]>1.2?B.chest:B.spine,mat:LT,col:ROPE});
  for(let i=0;i<9;i++){const a=i/9*TAU;b.tube([[Math.sin(a)*.235,1.02,Math.cos(a)*.20],[Math.sin(a+.5)*.30,.84,Math.cos(a+.5)*.27],[Math.sin(a+1.0)*.30,.68,Math.cos(a+1.0)*.27]],()=>.0055,{nu:4,nv:5,keep:1,skin:B.hips,mat:LT,col:mulc(ROPE,.8)});}
  for(const y of[.93,.80])b.tube([0,1,2,3,4,5,6,7,8].map(i=>{const a=i/8*TAU,R2=.25+(.93-y)*.35;return[Math.sin(a)*R2,y+.02*Math.sin(i*3),Math.cos(a)*R2*.9];}),()=>.005,{nu:4,nv:18,keep:1,skin:B.hips,mat:LT,col:mulc(ROPE,.9)});
  // remo de ferro: cabo longo, pá larga com aro e cravos
  b.tube([[0,-.70,0],[0,.20,0],[0,1.02,0]],()=>.027,{straight:1,nu:9,nv:4,skin:B.wpn,keep:1,mat:[.5,0,6],col:WOOD});
  b.surf(20,12,(u,q)=>{const a=u*TAU,y=.95+q*.82,w=.045+.15*Math.sin(Math.min(1,q*1.25)*PI*.55)*(q>.92?1-(q-.92)/.08*.5:1);return[Math.sin(a)*w,y,Math.cos(a)*.022*(1-.4*q)];},{closed:true,keep:1,skin:B.wpn,mat:MT,col:(u,q)=>mulc(IRON,(q>.9||Math.abs(Math.cos(u*TAU))<.25?1.55:.85)+.25*hash((u*7|0)+(q*9|0)*13))});
  for(const y of[-.66,.08,.92])b.lathe([[.030,y-.04],[.042,y-.03],[.042,y+.03],[.030,y+.04]],{nu:8,skin:B.wpn,mat:MT,col:IRON});
  r.tip=1.65;r.base=.2;return r;}

// pano da manga: cortina que cai do antebraço em duas cadeias (cotovelo e pulso); acompanha o braço e pesa para baixo
function pendao(b,r,J,s,col,camadas){const fa=s>0?B.faL:B.faR,ua=J[s>0?B.uaL:B.uaR],e=J[fa],h=J[s>0?B.haL:B.haR];
  const topo=u=>u<.4?[0,1,2].map(d=>mix(ua[d],e[d],.35+u/.4*.65)):[0,1,2].map(d=>mix(e[d],h[d],(u-.4)/.6*.96));
  // o pano vai do braço até dois pesos ao lado do corpo (atrás e à frente): a manga abre por fora da saia e varre quase o chão
  const F=[[.36,-.24],[.66,.08]].map(([x,z])=>chain(r,B.chest,[[s*.25,1.22,z*.4],[s*(.14+x*.66),.80,z*.8],[s*x,.36,z]],{stiff:.09,wind:.7,grav:.6,drag:.88}));
  const base=u=>[s*mix(.36,.66,u),.36+.07*Math.abs(u-.5)-.03,mix(-.24,.08,u)];
  b.surf(12,12,(u,v)=>{const t=topo(u),q=base(u),boj=Math.sin(v*PI);return[mix(t[0],q[0],v)+s*.07*boj,mix(t[1],q[1],Math.pow(v,.9)),mix(t[2]+.004,q[2],v)+.05*boj*u+.024*Math.sin(u*PI*6)*v];},
    {keep:1,mat:TN,skin:(p,u,v)=>{const braco=u<.34?(s>0?B.uaL:B.uaR):fa;if(v<.001)return braco;const a=Math.min(1,v*1.55),i=v<.55?1:2,w=v<.55?0:(v-.55)/.45,n=v<.55?1:w;
        return v<.55?[braco,1-a,F[0]+1,a*(1-u),F[1]+1,a*u,braco,0]:[F[0]+1,(1-u)*(1-w),F[1]+1,u*(1-w),F[0]+2,(1-u)*w,F[1]+2,u*w];},
     col:(u,v)=>v>.70?camadas[Math.min(11,(v-.70)/.026|0)]:mulc(col,.92+.20*Math.sin(u*PI*6)*v+.10*(1-v))});}
// porcelana por cima de um rosto inteiro: quando a máscara cai, o rosto dela continua lá (olhos, boca, sobrancelhas)
function porcelana(r,b){r.yokai.mask=5;const pele=v=>b.m[v*4]===1&&b.m[v*4+2]===9;
  const O=MASKOVAL[5],front=new Map(),back=new Map(),col=hex(0xe9ecea);
  const q=v=>{const x=b.p[v*3],y=b.p[v*3+1],z=b.p[v*3+2];return z<.02?9:Math.hypot(x/O[0],(y-MASKY)/O[1]);};
  const olho=t=>{const x=(b.p[t[0]*3]+b.p[t[1]*3]+b.p[t[2]*3])/3,y=(b.p[t[0]*3+1]+b.p[t[1]*3+1]+b.p[t[2]*3+1])/3;return Math.hypot((Math.abs(x)-.029)/.019,(y-1.604)/.011)<1;};
  const copy=(map,o,off,dz,k)=>{let n=map.get(o);if(n!==undefined)return n;n=b.p.length/3;map.set(o,n);const nx=b.n[o*3],ny=b.n[o*3+1],nz=b.n[o*3+2];
    b.p.push(b.p[o*3]+nx*off,b.p[o*3+1]+ny*off,b.p[o*3+2]+nz*off+dz);b.n.push(nx,ny,nz);b.uv.push(b.uv[o*2],b.uv[o*2+1]);b.c.push(col[0],col[1],col[2]);b.m.push(1,0,0,0);
    for(let j=0;j<4;j++){b.si.push(b.si[o*4+j]);b.sw.push(b.sw[o*4+j]);}for(const m of b.morph||[])for(let c=0;c<3;c++)m[n*3+c]=m[o*3+c]||0;if(b.ow)b.ow[n]=k===5?.8:0;(b.yv||(b.yv=[]))[n]=k;return n;};
  for(const[L,far]of[[b.ix,false],[b.lx,true]]){const N=L.length;for(let i=0;i<N;i+=3){const t=[L[i],L[i+1],L[i+2]];if(!t.every(pele)||Math.min(...t.map(q))>=1.08||olho(t))continue;
      L.push(...t.map(o=>copy(front,o,.008,.007,5)));if(!far)L.push(...t.map(o=>copy(back,o,.004,.001,4)));}}}

function shizuku(){const{r,b,J,CR}=base('shizuku',0,'aldea',{semMascara:1,weapon:'katana',rig:{scale:1.16,style:'woman',set:'blade'}});if(CR.d.skirt)skirtBones(r,CR.d.skirt);
  const HC=hex(0x080c12),PA=hex(0xe4e8e2),IN=hex(0x0e1a22),TORSO=[.014,.092,.132],K2=hex(0x1a5250),K3=hex(0x7fb0a8),ST_=hex(0xaebcc4);
  // cabelo liso muito longo
  for(let i=0;i<11;i++){const x=(i/10-.5),a=x*2.5,X=Math.sin(a)*.095,Z=-Math.cos(a)*.095;lock(b,r,[[X*.75,1.670-Math.abs(x)*.05,Z*.8],[X*1.2,1.48,Z*1.15-.03],[X*1.5,1.22,Math.min(-.19,Z*1.6-.08)],[X*1.6,.92,Math.min(-.23,Z*1.5-.12)],[X*1.6,.66,Math.min(-.27,Z*1.4-.16)]],.033,HC,{back:.14});}
  for(const s of[-1,1])lock(b,r,[[s*.060,1.672,.072],[s*.102,1.560,.082],[s*.112,1.420,.090],[s*.130,1.230,.130]],.017,HC,{stiff:.3,wind:.3});
  // coroa de papel: aro, folhas em leque e fitas dobradas em zigue-zague
  b.lathe([[.096,1.690],[.101,1.705],[.094,1.718]],{nu:20,skin:B.head,mat:TN,col:PA});
  for(let i=0;i<9;i++){const a=(i-4)*.30,h=.155-.020*Math.abs(i-4);b.surf(2,4,(u,q)=>{const s=(u-.5)*2,w=.022*(1-q*q*.85),ra=.096+q*.035;return[Math.sin(a)*ra+Math.cos(a)*s*w,1.705+q*h,Math.cos(a)*ra-.022*q-Math.sin(a)*s*w];},{keep:1,skin:B.head,mat:TN,col:(u,q)=>mulc(PA,(i&1?.80:1)*(1-.12*(u>.5?1:0)))});
    if(i===4)b.surf(1,1,(u,q)=>[(u-.5)*.018,1.745+q*.040,.135],{keep:1,skin:B.head,mat:TN,col:hex(0x8a1c24)});}
  for(const s of[-1,1]){const pts=[[s*.105,1.695,.030],[s*.150,1.580,.035],[s*.135,1.470,.050],[s*.170,1.350,.060]];const f=chain(r,B.head,pts,{stiff:.1,wind:1.4});
    b.ribbon(pts,t=>.017*(1+.35*Math.abs((t*4)%1-.5)),[.3*s,0,1],{nv:12,nu:3,keep:1,skin:wY(f,pts),mat:TN,col:PA});}
  // doze golas sobrepostas (jūnihitoe): cada uma um pouco mais aberta e mais baixa que a de dentro
  const DOZE=[0xeef2ec,0xa9d6cc,0x5fa9a4,0x2b7a80,0x14505e,0xdfe6e4,0x8a2a38,0xc9b6d6,0x6a6fa8,0x2a3a6a,0x9fc4b8,0x123844].map(c=>hex(c));
  const peito=p=>p[1]>1.24?B.chest:[B.spine,.8,B.chest,.2];
  DOZE.forEach((c,k)=>{const o=k*.0098;for(const s of[-1,1]){const z=k*.0011+(s>0?.004:0);
    b.ribbon([[s*(.046+o*.75),1.490-k*.0035,.050+z],[s*(.040+o),1.405-k*.006,.150+z],[s*(.008+o*.8),1.325-k*.0115,.178+z],[-s*.030+s*o*.45,1.245-k*.0085,.188+z]],()=>.0062,[1,0,0],{nv:9,nu:2,keep:1,skin:peito,mat:TN,col:mulc(c,s>0?1:.9)});}});
  // veste inteira do peito ao chão: sobreveste aberta em fenda sobre a saia clara, sem degrau no tronco
  const barra=(y,c,q,a)=>{if(y<.34){const i=Math.floor((.34-y)/.026);if(i>=0&&i<11)return DOZE[(i+1)%12];}return mulc(c,.86+.16*Math.sin(a*14)*liso(1.0,.4,y)+.14*liso(.4,1.2,y));};
  if(r.skirt){
    veste(b,r,{top:1.08,bot:.05,nu:32,nv:16,fold:.012,prof:perfil([[1.08,.135,.160,.095],[.90,.170,.166,.130],[.55,.235,.200,.205],[.05,.300,.240,.290]]),col:(a,y)=>y<.20?DOZE[Math.floor((.20-y)/.03)%12]:mulc(K3,.72+.2*Math.sin(a*20))});
    veste(b,r,{top:1.34,bot:.035,nu:56,nv:30,fold:.016,cauda:.20,hem:(a,u)=>-.02*Math.abs((u*17)%1-.5),open:y=>.03+.50*liso(1.06,.45,y),
      prof:perfil([[1.34,.112,.100,.085],[1.24,.150,.162,.112],[1.12,.166,.194,.126],[1.00,.188,.212,.140],[.85,.220,.200,.170],[.55,.262,.240,.262],[.035,.345,.300,.400]]),
      col:(a,y,u,q)=>u<.012||u>.988?K3:barra(y,TORSO,q,a)});
  }
  // obi alto e cordão
  b.surf(36,4,(u,q)=>{const a=u*TAU,c=Math.cos(a);return[Math.sin(a)*(.186-.012*q),1.035+q*.150,c*(c>0?.222-.014*q:.150-.008*q)];},{closed:true,keep:1,skin:(p,u,q)=>[B.spine,.7,B.hips,.3*(1-q)],mat:TN,col:(u,q)=>q>.85||q<.15?K3:(q>.42&&q<.58)?hex(0x8a2a38):mulc(IN,1.3)});
  // mangas largas e compridas: o tubo no braço e, pendurado nele, o pano até abaixo do joelho, com as camadas na barra
  for(const k of[1,-1]){sleeve(b,J,k,TORSO,DOZE[1],.02,{wide:1.5});pendao(b,r,J,k,TORSO,DOZE);}
  // leque de guerra de aço, aberto, na mão direita
  const N=11,sp=1.9;
  for(let i=0;i<N;i++){const a=(i/(N-1)-.5)*sp;b.surf(2,4,(u,q)=>{const s=(u-.5)*sp/(N-1)*.96,aa=a+s,L=mix(.04,.30,q);return[Math.sin(aa)*L,Math.cos(aa)*L+.02,(u-.5)*.010*(i&1?1:-1)];},{keep:1,skin:B.wpn,mat:MT,col:(u,q)=>q>.93?mulc(ST_,1.5):q>.55&&q<.80?mulc(K2,1.5):mulc(ST_,i&1?.62:.90)});
    b.tube([[0,0,0],[Math.sin(a)*.32,Math.cos(a)*.32+.02,0]],t=>.0055*(1-t*.4),{straight:1,nu:4,nv:1,skin:B.wpn,keep:1,mat:MT,col:IN});}
  b.blob([0,.005,0],[.016,.016,.012],{nu:6,nv:5,skin:B.wpn,keep:1,mat:MT,col:hex(0xc8a050)});
  r.tip=.32;r.base=.05;porcelana(r,b);return r;}

export const ALAGADA={afogada,barqueiro,shizuku};
