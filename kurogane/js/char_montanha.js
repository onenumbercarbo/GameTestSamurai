// Montanha Nevada: Monge do Gelo, Sombra Alada (tengu) e os Gêmeos Corvo. Corpos já carregados, pano retingido no
// material e o que é só deles modelado aqui (penas em camadas, máscaras de madeira, naginata, lâminas, contas).
// Entram na tabela NOVOS em tempo de carga, sem tocar nos arquivos comuns: até a ligação definitiva, cada um usa como
// nome de modelo um nome de corpo que nenhum personagem pede (RIG).
import {Builder,TAU,mix,hex,mulc,hash,B,joints,skirtBones,GRIP} from './char_parts.js';
import {addCorpo,getCorpo} from './char_asset.js';
import {NOVOS} from './char_novos.js';
import {chain,wY,lock,liso,perfil,veste,sleeve} from './char_alagada.js';
import {SETS,I,pose,clip} from './char_anim.js';
const PI=Math.PI,TN=[.92,0,1],HR=[.5,0,4],MT=[.3,.8,3],LAC=[.30,0,3],LT=[.62,0,6],EYE=[.5,0,0,1];
export const RIG={tobei:'aluno0',yahei:'aluno1',tengu:'aluno2',monge_gelo:'aluno3'};

function base(corpo,o={}){const CR=getCorpo(corpo),b=new Builder(),r={J:joints(o.j||CR.d.j),b,chains:[],weapon:o.weapon||'none',grip2:o.grip2??0,smooth:1,tip:0,base:0,...o.rig};
  r.yokai=b.yk=Object.assign({mask:0,side:1,knee:.34,hem:.40,flame:null},o.yk);
  const sk=[.86,.90,.95];addCorpo(b,CR,m=>m[2]===9&&m[0]>.5?sk:m[2]===10?[.5,.52,.6]:null);
  if(CR.d.skirt)skirtBones(r,CR.d.skirt);return{r,b,J:r.J,CR};}

// uma pena: lâmina pontuda com nervura, levemente curva
function pena(b,root,dir,len,w,col,skin,o={}){const d=norm(dir),cima=norm(o.up||[d[0],.6,d[2]]),lado=norm([d[1]*cima[2]-d[2]*cima[1],d[2]*cima[0]-d[0]*cima[2],d[0]*cima[1]-d[1]*cima[0]]);
  b.surf(4,4,(u,v)=>{const s=(u-.5)*2,ww=w*Math.sin(Math.PI*Math.min(1,.12+v*.88))*(1-v*v*.55),c=(o.curl||.03)*v*v;
    return[0,1,2].map(i=>root[i]+d[i]*len*v+lado[i]*s*ww+cima[i]*(c-(Math.abs(s)<.1?-.004:0)));},
    {keep:1,mat:[.55,0,4],skin,col:(u,v)=>Math.abs(u-.5)<.1?mulc(col,1.9):mulc(col,.75+.55*v+.15*(u>.5?1:0))});}
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
const PRETO=[hex(0x14161f),hex(0x1c2334),hex(0x0d0f16),hex(0x283350)];
// ombros seguem o braço; o resto segue o tronco
const pesoCapa=p=>{const y=p[1],k=liso(.17,.34,Math.abs(p[0]))*.6*(y>1.12?1:0),ua=p[0]>0?B.uaL:B.uaR,base=y>1.46?B.neck:y>1.2?B.chest:B.spine;return[base,1-k,ua,k];};
// voltas de penas ao redor do tronco: [y, raioX, raioZ, comprimento, quantas, abertura na frente, quanto abre para fora]
function capa(b,tiers,w=.040){tiers.forEach(([y,rx,rz,len,n,open,flare],t)=>{for(let i=0;i<n;i++){const a=open+(i+.5)/n*(TAU-2*open),h=hash(i+t*29),sx=Math.sin(a),cz=Math.cos(a),root=[sx*rx,y+.012*h,cz*rz-.025];
    pena(b,root,[sx*flare,-1,cz*flare-(cz<0?.05:0)],len*(.82+.36*h),w,PRETO[(i+t)%4===0?3:(i*3+t)%3],pesoCapa(root),{up:[sx,.25,cz],curl:.02});}
  // forro contínuo sob as penas, para não vazar o corpo entre elas
  b.surf(26,2,(u,v)=>{const a=open+u*(TAU-2*open);return[Math.sin(a)*(rx-.012+flare*len*.45*v),y+.02-len*.5*v,Math.cos(a)*(rz-.012+flare*len*.45*v)-.025];},{keep:1,mat:TN,skin:p=>pesoCapa(p),col:PRETO[2]});});}

// máscara de corvo: meia máscara de madeira laqueada com bico curto e curvo (vértices 5 = cai e racha na libertação)
function mascara(b,o){const n0=b.p.length/3,NEGRO=hex(0x101014),F=o.fio;
  // testa e bochechas
  b.surf(24,8,(u,v)=>{const x=(u-.5)*2,a=x*1.15,y=mix(1.668-.022*x*x,1.566+.030*x*x-(Math.abs(x)<.18?.012:0),v),r=.106-.004*v;return[Math.sin(a)*r*.93,y,.008+Math.cos(a)*r*1.04+.008*Math.sin(v*PI)];},
    {keep:1,mat:LAC,skin:B.head,col:(u,v)=>v<.14||v>.86||Math.abs(u-.5)<.035?F:NEGRO});
  // bico de corvo: base larga, ponta curva para baixo
  const L=o.bico,W=o.larg;
  b.surf(12,9,(u,v)=>{const a=u*TAU,w=W*(1-v)**.85+.001,h=.026*(1-v)**.9+.001,y=1.592-.052*v*v-.006*v,z=.108+L*v;return[Math.sin(a)*w,y+Math.cos(a)*h*(Math.cos(a)>0?1:.55),z];},
    {closed:true,keep:1,mat:LAC,skin:B.head,col:(u,v)=>Math.abs(Math.cos(u*TAU))<.32?F:v>.80?mulc(F,.7):NEGRO});
  // fendas dos olhos, acesas, e sobrancelha em relevo
  for(const s of[-1,1]){b.surf(6,1,(u,v)=>{const x=s*mix(.016,.054,u),y=1.608+.012*u+(v-.5)*(.010*Math.sin(Math.min(1,u*.9+.1)*PI)+.002);return[x,y,.121-x*x*4.4];},{keep:1,mat:EYE,skin:B.head,col:o.olho});
    b.tube([[s*.008,1.622,.124],[s*.040,1.640,.116],[s*.078,1.656,.085]],t=>.0062*(1-t*.6),{nu:5,nv:5,keep:1,skin:B.head,mat:LAC,col:F});}
  o.crista(b,F,NEGRO);
  const y=b.yv||(b.yv=[]);for(let i=n0;i<b.p.length/3;i++)y[i]=5;}
// cabelo preso atrás, curto e solto
function cabelos(b,r,col,o={}){for(let i=0;i<6;i++){const a=(i/5-.5)*2.2,X=Math.sin(a)*.09,Z=-Math.cos(a)*.09;lock(b,r,[[X*.8,1.68,Z*.85],[X*1.2,1.56,Z*1.15-.02],[X*1.3,1.56-(o.len||.2),Z*1.3-.07]],.026,col,{back:.10,stiff:.2});}}

// Tobei: aberto e largo. Ombros de penas longas, calça ampla, naginata.
function tobei(){const{r,b,J}=base('lanceiro',{weapon:'yari',grip2:.50,rig:{scale:1.16,set:'yari'},yk:{hem:.30,knee:.30,robe:[.055,.040,.030,.92]}});
  const HC=hex(0x0b0c11),OURO=hex(0xc89a3c),FAIXA=hex(0x8a2c1e);
  cabelos(b,r,HC,{len:.26});
  mascara(b,{fio:OURO,olho:hex(0xffc050),bico:.085,larg:.040,crista:(b,F,N)=>{for(const[a,h]of[[0,.13],[-.45,.18],[.45,.18],[-.9,.17],[.9,.17],[-1.35,.13],[1.35,.13]])pena(b,[Math.sin(a)*.07,1.668,.075-Math.abs(a)*.03],[Math.sin(a)*.95,.85,-.35],h,.028,a===0?OURO:N,B.head,{up:[0,0,1],curl:.02});}});
  // capa larga: três voltas que se abrem dos ombros
  capa(b,[[1.505,.150,.125,.27,26,.55,.95],[1.42,.215,.150,.34,30,.85,.62],[1.26,.215,.170,.44,28,1.55,.32]],.046);
  // ombreiras de penas que saltam para os lados
  for(const s of[-1,1])for(let j=0;j<2;j++)for(let i=0;i<9;i++){const k=i/8,root=[s*(.17+.03*Math.sin(k*3)-j*.02),1.465-.012*i-j*.045,.08-.19*k];pena(b,root,[s*1,(j?-.25:.22)-.55*k,-.05-.45*k],.36-.10*Math.abs(k-.45)-j*.05,.062,PRETO[(i+j)%4],pesoCapa(root),{up:[0,.3,1],curl:.04});}
  // calça larga e faixa
  if(r.skirt){veste(b,r,{top:1.02,bot:.40,nu:36,nv:10,fold:.020,open:y=>.03+.42*liso(.95,.45,y),prof:perfil([[1.02,.170,.150,.130],[.80,.235,.195,.190],[.40,.335,.265,.280]]),
    col:(a,y)=>y<.45?OURO:mulc(PRETO[1],.8+.35*Math.sin(a*12)*liso(.95,.4,y))});}
  b.surf(30,3,(u,q)=>{const a=u*TAU,c=Math.cos(a);return[Math.sin(a)*.182,1.00+q*.09,c*(c>0?.195:.140)];},{closed:true,keep:1,mat:TN,skin:p=>[B.spine,.6,B.hips,.4],col:(u,q)=>q>.8||q<.2?OURO:FAIXA});
  for(const s of[-1,1]){const pts=[[s*.04,1.00,.190],[s*.07,.82,.215],[s*.09,.60,.220]],f=chain(r,B.hips,pts,{stiff:.1,wind:1.3});b.ribbon(pts,t=>.026*(1-t*.3),[1,0,0],{nv:8,nu:2,keep:1,skin:wY(f,pts),mat:TN,col:FAIXA});}
  for(const s of[1,-1])sleeve(b,J,s,hex(0x1a1410),OURO,.10,{wide:1.2});
  // naginata: cabo longo laqueado e lâmina curva larga
  b.tube([[0,-.85,0],[0,0,0],[0,.98,0]],()=>.0165,{straight:1,nu:9,nv:6,skin:B.wpn,keep:1,mat:[.4,0,6],col:(u,v)=>(v>.40&&v<.56&&(v*90|0)%2)?FAIXA:hex(0x201410)});
  b.surf(4,12,(u,t)=>{const w=.040*(t>.72?Math.max(.02,1-((t-.72)/.28)**1.6):1),pr=[[0,1],[1,.1],[0,-1],[-1,.1],[0,1]][Math.round(u*4)];return[pr[0]*.0055*(1-t*.7),.98+t*.52,pr[1]*w-.11*t*t];},{skin:B.wpn,keep:1,mat:MT,col:(u,v)=>Math.round(u*4)===2?hex(0xf0f6fa):hex(0x8c98a4)});
  b.lathe([[.018,.93],[.036,.955],[.036,.975],[.018,.995]],{nu:10,skin:B.wpn,mat:MT,col:OURO});b.lathe([[.016,-.87],[.026,-.85],[.016,-.82]],{nu:8,skin:B.wpn,mat:MT,col:OURO});
  r.tip=1.50;r.base=.98;return r;}

// Yahei: baixo e rápido. Capuz curto de penas, duas caudas longas, duas lâminas curtas.
// É gêmeo do Tobei: o mesmo corpo de base (mesmo rosto e tom de cabelo), sem o chapéu; muda o penteado e uma cicatriz.
function yahei(){const{r,b,J}=base('lanceiro',{weapon:'katana',rig:{scale:1.04,set:'blade'},yk:{hem:.30,knee:.30,robe:[.030,.042,.062,.94]}});
  const HC=hex(0x0b0c11),RUBRO=hex(0xb03428),CINZA=hex(0x8c96a8);
  {const tira=L=>{const out=[];for(let i=0;i<L.length;i+=3){const t=[L[i],L[i+1],L[i+2]];if(!t.some(v=>b.m[v*4]!==1&&b.p[v*3+1]>1.615))out.push(...t);}L.length=0;for(const v of out)L.push(v);};tira(b.ix);tira(b.lx);}
  // ponto da pele do rosto (frente) para assentar a cicatriz
  const pele=(x,y)=>{let z=.05;for(let i=0;i<b.p.length/3;i++)if(b.m[i*4]===1&&Math.abs(b.p[i*3]-x)<.009&&Math.abs(b.p[i*3+1]-y)<.009)z=Math.max(z,b.p[i*3+2]);return[x,y,z+.0022];};
  const corte=[pele(.052,1.592),pele(.040,1.574),pele(.031,1.556)];b.tube(corte,t=>.0024*Math.sin(Math.PI*(.12+.76*t)),{nu:5,nv:8,keep:1,skin:B.head,mat:[.6,0,0],col:hex(0x8a4a52)});
  // cabelo curto, rente, preso num nó alto atrás
  b.surf(26,9,(u,v)=>{const a=u*TAU,frente=Math.max(0,Math.cos(a)),ph=v*PI*(.66-.33*frente+.05*Math.abs(Math.sin(u*PI*17))),rr=Math.sin(ph+.04);return[Math.sin(a)*rr*.114,1.632+Math.cos(ph)*.130+.004*Math.sin(u*PI*26)*v,Math.cos(a)*rr*.126-.012];},{keep:1,mat:TN,skin:B.head,col:(u,v)=>mulc(HC,.8+.6*Math.abs(Math.sin(u*PI*13))*v)});
  b.blob([0,1.766,-.060],[.040,.036,.042],{nu:12,nv:8,keep:1,skin:B.head,mat:HR,col:HC});
  b.tube([[-.032,1.732,-.046],[0,1.728,-.024],[.032,1.732,-.046]],()=>.007,{nu:6,nv:8,keep:1,skin:B.head,mat:TN,col:RUBRO});
  for(const s of[-1,0,1])b.tube([[s*.012,1.765,-.062],[s*.030,1.752,-.105],[s*.044,1.718,-.128]],t=>.012*(1-t*.9),{nu:5,nv:6,keep:1,skin:B.head,mat:HR,col:HC});
  mascara(b,{fio:RUBRO,olho:hex(0x70e8ff),bico:.115,larg:.027,crista:(b,F,N)=>{for(const a of[-.5,0,.5])pena(b,[Math.sin(a)*.06,1.672,.055-Math.abs(a)*.03],[Math.sin(a)*.5,.45,-1],.15,.030,N,B.head,{up:[0,1,0],curl:.02});}});
  // lenço alto e capuz: somem quando a máscara cai (ayk 6); o capuz caído, na nuca, fica sempre
  const n6=b.p.length/3;
  b.surf(24,4,(u,v)=>{const a=u*TAU,c=Math.cos(a),w=v*v;return[Math.sin(a)*mix(.078,.135,w),mix(1.548,1.455,v)-.02*Math.max(0,c)*v,c*mix(c>0?.112:.095,c>0?.150:.112,w)-.004];},{closed:true,keep:1,mat:TN,skin:p=>p[1]>1.52?[B.neck,.5,B.head,.5]:[B.neck,.4,B.chest,.6],col:(u,v)=>v<.15?RUBRO:PRETO[1]});
  b.surf(30,9,(u,v)=>{const cob=liso(0,.42,v),a=(1-cob)*u*TAU+cob*(.82+u*(TAU-1.64)),ph=v*PI*.66,rr=Math.sin(ph+.06)*(.142+.016*liso(.6,1,v));return[Math.sin(a)*rr,1.615+Math.cos(ph)*.170,Math.cos(a)*rr*1.10-.014-.02*v];},{keep:1,mat:TN,skin:p=>p[1]<1.54?[B.neck,.6,B.head,.4]:B.head,col:(u,v)=>v>.92?RUBRO:mulc(PRETO[1],.85+.25*v)});
  {const k=b.yv||(b.yv=[]);for(let i=n6;i<b.p.length/3;i++)k[i]=6;}
  b.surf(20,5,(u,v)=>{const a=PI*(.45+u*1.10),gordo=Math.sin(v*PI),rr=.085+.055*gordo+.02*v;return[Math.sin(a)*rr*1.15,1.515-v*.15-.02*Math.sin(u*PI)*v,Math.cos(a)*rr-.035*gordo-.01];},{keep:1,mat:TN,skin:[B.neck,.35,B.chest,.65],col:(u,v)=>v>.8?RUBRO:mulc(PRETO[1],1.15-.4*v)});
  // capelet curto e justo
  capa(b,[[1.46,.135,.118,.18,14,.55,.55],[1.39,.182,.138,.21,16,1.05,.25]],.058);
  // duas caudas de penas largas, em cadeia própria
  for(const s of[-1,1]){const pts=[[s*.08,1.20,-.16],[s*.12,.96,-.23],[s*.15,.74,-.29],[s*.18,.54,-.34]],f=chain(r,B.chest,pts,{stiff:.06,back:.20,wind:1.5}),W=wY(f,pts);
    for(let i=0;i<6;i++){const t=i/6*.85,j=Math.min(2,t*3|0),g=t*3-j,p=[0,1,2].map(d=>mix(pts[j][d],pts[j+1][d],g));pena(b,[p[0],p[1],p[2]-.004*i],[s*.14,-1,-.22],.20+.04*t,.066,PRETO[(i+(s>0?1:0))%4],W,{up:[0,0,-1],curl:.012});}}
  // faixa, saiote curto aberto e tiras
  if(r.skirt)veste(b,r,{top:1.02,bot:.66,nu:30,nv:6,fold:.010,open:y=>.05+.55*liso(1.0,.70,y),prof:perfil([[1.02,.160,.142,.122],[.66,.215,.180,.180]]),col:(a,y)=>y<.70?RUBRO:PRETO[0]});
  b.surf(30,3,(u,q)=>{const a=u*TAU,c=Math.cos(a);return[Math.sin(a)*.170,.985+q*.085,c*(c>0?.178:.130)];},{closed:true,keep:1,mat:TN,skin:p=>[B.spine,.6,B.hips,.4],col:(u,q)=>q>.75||q<.25?CINZA:RUBRO});
  for(const s of[1,-1]){sleeve(b,J,s,hex(0x121826),RUBRO,.03,{wide:.55});
    // grevas amarradas: perfil fino e rápido
    const k=s>0?'L':'R',kn=J[B['sh'+k]],an=J[B['ft'+k]];b.surf(12,6,(u,v)=>{const a=u*TAU,rr=mix(.066,.046,v);return[mix(kn[0],an[0],v)+Math.sin(a)*rr,mix(kn[1],an[1]+.05,v),mix(kn[2],an[2],v)+Math.cos(a)*rr];},{closed:true,keep:1,mat:LT,skin:p=>B['sh'+k],col:(u,v)=>(v*6|0)%2?RUBRO:PRETO[2]});}
  // lâmina curta: uma na mão direita (arma), outra presa à mão esquerda, apontando para trás (pegada invertida)
  const lamina=(bone,o,d,up)=>{const P=(t,w,th)=>[0,1,2].map(i=>o[i]+d[i]*t+up[i]*w+[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]][i]*th);
    b.surf(4,9,(u,v)=>{const t=.05+v*.40,w=.020*(v>.75?Math.max(.03,1-((v-.75)/.25)**1.4):1),pr=[[0,1],[1,0],[0,-1],[-1,0],[0,1]][Math.round(u*4)];return P(t,pr[1]*w-.045*v*v,pr[0]*.0045);},{skin:bone,keep:1,mat:MT,col:(u,v)=>Math.round(u*4)===2?hex(0xf0f8ff):hex(0x8090a0)});
    b.tube([P(-.12,0,0),P(.045,0,0)],()=>.015,{straight:1,nu:7,nv:2,skin:bone,keep:1,mat:[.85,0,6],col:(u,v)=>(v*8|0)%2?RUBRO:hex(0x15151b)});b.blob(P(.05,0,0),[.026,.012,.026],{nu:8,nv:5,skin:bone,keep:1,mat:MT,col:CINZA});};
  lamina(B.wpn,[0,0,0],[0,1,0],[0,0,1]);
  const h=J[B.haL],g=[h[0]+Math.sin(PI/4)*GRIP[0],h[1]-Math.cos(PI/4)*GRIP[0],h[2]+.012];lamina(B.haL,g,norm([.30,.10,.95]),[0,1,-.1]);
  r.tip=.45;r.base=.06;return r;}

// Sombra Alada: máscara de ave de rapina (bico curto em gancho, sem nariz comprido), manto de penas pardas.
function tengu(){const{r,b,J}=base('aluno2',{weapon:'none',rig:{scale:1.08,set:'blade'},yk:{hem:.28,knee:.34,flame:'nape',robe:[.040,.045,.070,.92]}});
  const n0=b.p.length/3,OSSO=hex(0xc9c2ae),PARDO=hex(0x4a3a2c),ESC=hex(0x171418),BICO=hex(0xc8902c);
  b.surf(24,8,(u,v)=>{const x=(u-.5)*2,a=x*1.2,y=mix(1.690-.030*x*x,1.560+.035*x*x,v),rr=.108-.004*v;return[Math.sin(a)*rr*.94,y,.006+Math.cos(a)*rr*1.03+.010*Math.sin(v*PI)];},{keep:1,mat:LAC,skin:B.head,col:(u,v)=>v<.25?PARDO:Math.abs(u-.5)>.30&&v>.55&&v<.75?ESC:OSSO});
  b.surf(10,8,(u,v)=>{const a=u*TAU,w=.028*(1-v)**.7+.001,hh=.024*(1-v)**.8+.001,z=.112+.052*Math.sin(v*PI*.62),y=1.600-.058*v*v;return[Math.sin(a)*w,y+Math.cos(a)*hh*(Math.cos(a)>0?1:.6),z];},{closed:true,keep:1,mat:LAC,skin:B.head,col:(u,v)=>v>.55?ESC:BICO});
  for(const s of[-1,1]){b.surf(8,1,(u,v)=>{const q=u*TAU,x=s*.038,y=1.618;return[x+Math.cos(q)*.015*v,y+Math.sin(q)*.010*v,.114+.004*(1-v)];},{keep:1,mat:EYE,skin:B.head,col:hex(0xffd050)});
    b.tube([[s*.004,1.628,.128],[s*.040,1.650,.118],[s*.090,1.668,.070]],t=>.0095*(1-t*.55),{nu:5,nv:5,keep:1,skin:B.head,mat:LAC,col:PARDO});}
  for(let i=0;i<11;i++){const a=(i/10-.5)*2.6;pena(b,[Math.sin(a)*.085,1.672,Math.cos(a)*.085-.01],[Math.sin(a)*.6,.75-.3*Math.abs(a)/1.3,-.9],.20-.03*Math.abs(a),.022,i%2?PARDO:ESC,B.head,{up:[0,1,0],curl:.02});}
  const y=b.yv||(b.yv=[]);for(let i=n0;i<b.p.length/3;i++)y[i]=5;
  capa(b,[[1.50,.135,.115,.24,24,.45,.65],[1.38,.190,.145,.30,26,1.0,.30],[1.20,.180,.150,.36,24,1.7,.22]],.038);
  for(const s of[1,-1]){
    const h=J[s>0?B.haL:B.haR];for(let k=-1;k<=1;k++)b.tube([[h[0]+s*.05,h[1]-.06,h[2]+k*.022],[h[0]+s*.085,h[1]-.12,h[2]+k*.030],[h[0]+s*.075,h[1]-.17,h[2]+k*.028]],t=>.008*(1-t*.85),{nu:5,nv:4,keep:1,skin:s>0?B.haL:B.haR,mat:[.3,0,0],col:ESC});}
  r.tip=.3;r.base=.05;return r;}

// Monge do Gelo: velho em prece eterna; hábito branco de neve, estola azul, contas de gelo no pescoço, barba de geada.
function monge(){const{r,b,J}=base('idoso',{rig:{scale:1.04,style:'old'},yk:{hem:.20,knee:.20,flame:null,robe:[.36,.45,.56,.92]}});
  const NEVE=hex(0xd8e6f0),AZUL=hex(0x2c5074),GELO=hex(0xa8e4ff);
  veste(b,r,{top:1.22,bot:.10,nu:40,nv:18,fold:.012,hem:(a,u)=>-.05*Math.abs((u*11)%1-.5),prof:perfil([[1.22,.120,.110,.090],[1.05,.190,.190,.140],[.80,.220,.190,.180],[.45,.260,.220,.230],[.08,.330,.290,.300]]),
    col:(a,y)=>y<.20?AZUL:mulc(NEVE,.82+.16*Math.sin(a*9)*liso(1.1,.3,y)+.1*liso(.3,1.1,y))});
  for(const s of[-1,1])b.ribbon([[s*.055,1.485,-.02],[s*.080,1.36,.145],[s*.075,1.10,.195],[s*.080,.80,.205]],()=>.030,[1,0,0],{nv:12,nu:2,keep:1,skin:p=>p[1]>1.3?B.chest:p[1]>1.05?B.spine:B.hips,mat:TN,col:(u,v)=>v>.9?GELO:AZUL});
  for(const s of[1,-1])sleeve(b,J,s,hex(0x9fb4c8),AZUL,.16,{wide:1.3});
  // contas de gelo no pescoço
  for(let i=0;i<20;i++){const a=i/20*TAU,k=.5+.5*Math.cos(a),y=1.47-.24*k*k;b.blob([Math.sin(a)*(.095+.03*k),y,Math.cos(a)*(Math.cos(a)>0?.09+.115*k:.10)],[.020,.020,.020],{nu:7,nv:5,skin:y>1.3?B.chest:B.spine,keep:1,mat:[.18,.5,3],col:GELO});}
  // capuz e barba de geada com pingentes
  b.surf(28,9,(u,v)=>{const cob=liso(0,.45,v),a=(1-cob)*u*TAU+cob*(.95+u*(TAU-1.9)),ph=v*PI*.64,rr=Math.sin(ph+.06)*(.138+.030*liso(.6,1,v));return[Math.sin(a)*rr,1.605+Math.cos(ph)*.175+(v>.7?-.05*liso(.7,1,v)*Math.max(0,-Math.cos(a)):0),Math.cos(a)*rr*1.08-.018-.03*v];},{keep:1,mat:TN,skin:p=>p[1]<1.54?[B.neck,.6,B.head,.4]:B.head,col:(u,v)=>v>.90?AZUL:mulc(NEVE,.78+.2*v)});
  b.surf(14,9,(u,v)=>{const x=(u-.5)*2,w=.052*(1-v**1.6*.94),mecha=.014*Math.abs(Math.sin(u*PI*5))*liso(.4,1,v);return[x*w+.006*Math.sin(v*7),1.538-v*.20-mecha+x*x*.012*(1-v),.100+.050*Math.sin(v*PI*.8)-x*x*.022+.004*Math.sin(u*PI*9)];},{keep:1,mat:TN,skin:p=>p[1]>1.47?B.head:p[1]>1.40?[B.head,.5,B.chest,.5]:B.chest,col:(u,v)=>mulc(NEVE,.80+.2*Math.abs(Math.sin(u*PI*7))+.05*v)});
  for(const s of[-1,1])b.tube([[s*.008,1.545,.122],[s*.042,1.530,.116],[s*.062,1.490,.108]],t=>.0085*(1-t*.85),{nu:5,nv:5,keep:1,skin:B.head,mat:TN,col:NEVE});
  r.tip=.3;r.base=.05;return r;}

// Yahei luta com uma lâmina em cada mão: o conjunto de espada, com a mão esquerda solta do cabo e espelhada.
// E os dois ganham a pose 'apoio' da libertação.
// a arma manda o braço esquerdo quando lg>0: com lg=.6 a mão fecha o punho, e o alvo L é escolhido para que a mistura
// entre ele e o cabo caia no ponto espelhado M (mão esquerda separada, com a segunda lâmina)
const K=.6,espelho=(p,M)=>{const q=p.slice();q[I.lg]=K;for(let j=0;j<3;j++)q[I.L+j]=(M[j]-K*q[I.R+j])/(1-K);q[I.hsL]=q[I.hs];return q;};
function solta(p){if(p[I.lg]<=.5)return p;return espelho(p,[Math.max(.26,-p[I.R]+.08),p[I.R+1]-.02,p[I.R+2]*.85+.03]);}
function duas(set){const o={},guarda=g=>espelho(pose(g,{R:[-.33,1.06,.28],w:[-.50,.55,.67,0,-1,0],hs:1}),[.37,1.00,.24]);
  for(const k in set){const v=set[k];o[k]=v?.K?{...v,K:v.K.map(x=>({...x,p:solta(x.p)}))}:v?.length?solta(v):v;}o._idle=guarda(o._idle);return o;}
const apoio=o=>{const g=pose(SETS.blade._idle,o);return clip([[0,g],[1,g],[2,g]],{hold:1});};
SETS['K_'+RIG.yahei]={...duas(SETS.blade),apoio:apoio({h:[0,0,0],hr:[0,0,0],s:[.02,0,0],n:[0,0,0],R:[-.30,.90,.10],w:[-.15,-.85,.5],L:[.30,.90,.10],lg:0,hs:1,hsL:1,fl:[.10,.02,.12],fr:[-.10,-.02,-.12]})};
SETS['K_'+RIG.tobei]={...SETS.yari,apoio:apoio({h:[0,0,0],hr:[0,0,0],s:[.02,0,0],n:[0,0,0],R:[-.33,1.06,.16],w:[0,1,0,0,0,1],L:[.29,.90,.06],lg:0,hs:1,hsL:1,fl:[.12,.02,.14],fr:[-.12,-.02,-.14]})};

export const MONTANHA={tobei,yahei,tengu,monge_gelo:monge};
for(const k in MONTANHA)NOVOS[RIG[k]]=MONTANHA[k];
