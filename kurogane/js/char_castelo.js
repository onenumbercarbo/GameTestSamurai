// Castelo em Cinzas: Portador do Incenso, Guarda Sem Nome e o General Sem Rosto.
// Entram na tabela NOVOS em tempo de carga, sem tocar nos arquivos comuns: até a ligação definitiva, cada um usa como
// nome de modelo um nome de corpo que nenhum personagem pede (RIG). As armas do General são malhas à parte (trocam na fase 3).
import * as THREE from 'three';
import {Builder,TAU,mix,hex,mulc,hash,B,joints,skirtBones} from './char_parts.js';
import {addCorpo,getCorpo} from './char_asset.js';
import {NOVOS} from './char_novos.js';
import {chain,wY,liso,perfil,veste,sleeve} from './char_alagada.js';
import {SETS} from './char_moves.js';
const PI=Math.PI,TN=[.92,0,1],MT=[.34,.8,3],LT=[.62,0,6],LAC=[.30,0,3],VAZ=[1,0,1];
export const RIG={incensario:'idoso',guarda:'aldea',general:'tae'};

function base(corpo,o={}){const CR=getCorpo(corpo),b=new Builder(),r={J:joints(o.j||CR.d.j),b,chains:[],weapon:o.weapon||'none',grip2:o.grip2??0,smooth:1,tip:0,base:0,...o.rig};
  // o General não leva o material de fantasma (nada nele brilha por inteiro: o frio fica só nas juntas)
  if(!o.vazio)r.yokai=b.yk=Object.assign({mask:0,side:1,knee:.30,hem:.20,flame:null},o.yk);
  if(o.vazio){b.tex=CR.tex;b.anime=1;}else addCorpo(b,CR,o.tint);
  if(!o.vazio&&CR.d.skirt)skirtBones(r,CR.d.skirt);return{r,b,J:r.J,CR};}
const soma=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// placa de armadura curva, com fileiras amarradas: o=topo no meio, n=para fora, d=para baixo. Tem frente e forro.
function placa(b,{o,n,d,w,h,curva=.03,abre=0,filas=1,cor,laco,skin,mat=MT,esp=.006,forro}){
  n=nrm(n);d=nrm(d);const R=nrm(cruz(n,d));
  for(let f=0;f<filas;f++){const t0=f/filas,t1=(f+1)/filas;
    for(const dentro of[0,1])b.surf(8,3,(u,v)=>{const x=((dentro?1-u:u)-.5),t=mix(t0,t1+(f<filas-1?.04:0),v),ww=w*(1+abre*t),bojo=curva*(1-(2*x)*(2*x))+v*.012-(dentro?esp:0);return soma(soma(soma(o,R,x*ww),d,t*h),n,bojo);},
      {keep:1,mat,skin,col:(u,v)=>dentro?(forro||mulc(cor,.35)):v>.82?laco:v<.12?mulc(cor,1.5):mulc(cor,.85+.3*hash(f*7+Math.floor(u*5)*.3))});}}
// tubo de armadura entre dois pontos (manopla, greva), deixando vão nas juntas
function manga(b,a,c,t0,t1,r0,r1,cor,laco,skin){const P=t=>[mix(a[0],c[0],t),mix(a[1],c[1],t),mix(a[2],c[2],t)];
  b.tube([P(t0),P((t0+t1)/2),P(t1)],t=>mix(r0,r1,t)*(t<.08||t>.92?1.14:1),{straight:1,nu:10,nv:8,keep:1,skin,mat:MT,col:(u,v)=>v<.1||v>.9?laco:((u*6|0)%2?cor:mulc(cor,1.35))});
  b.tube([P(t0+.02),P(t1-.02)],t=>mix(r0,r1,t)*.82,{straight:1,nu:8,nv:2,keep:1,skin,mat:VAZ,col:hex(0x010102)});}

// ---------------- General Sem Rosto: armadura antiga, vazia ----------------
function general(){
  const{r,b,J}=base('capitao',{vazio:1,weapon:'katana',rig:{scale:1.45,set:'blade'},j:{sw:.235,hw:.11}});
  const FE=hex(0x33363f),BR=hex(0x7a6a44),VD=hex(0x3f5c52),LA=hex(0x6e2a22),OU=hex(0xa89058),NADA=hex(0x010102),NEV=hex(0x8da2b4);
  const tronco=p=>p[1]>1.22?B.chest:p[1]>1.10?[B.chest,.5,B.spine,.5]:B.spine;
  // couraça oca: fileiras de lamelas, aberta em cima e embaixo, com o forro escuro por dentro
  const P=perfil([[1.47,.150,.115,.110],[1.38,.232,.178,.150],[1.22,.215,.170,.140],[1.04,.165,.135,.120]]);
  for(let f=0;f<6;f++){const y0=1.455-f*.070,y1=y0-.078;b.surf(32,3,(u,v)=>{const a=u*TAU,[x,fr,bk]=P(mix(y0,y1,v)),c=Math.cos(a),k=1+.075*v;return[Math.sin(a)*x*k,mix(y0,y1,v),c*(c>0?fr:bk)*k];},
    {closed:true,keep:1,mat:MT,skin:p=>tronco(p),col:(u,v)=>v>.78?LA:v<.14?mulc(f<2?BR:FE,1.6):mulc(f<2?VD:FE,.9+.25*hash(f*3+(u*16|0)))});}
  b.surf(24,8,(u,v)=>{const a=(1-u)*TAU,y=mix(1.45,1.02,v),[x,fr,bk]=P(y),c=Math.cos(a);return[Math.sin(a)*x*.90,y,c*(c>0?fr:bk)*.90];},{closed:true,keep:1,mat:VAZ,skin:p=>tronco(p),col:NADA});
  // emblema no peito: o portão (dois postes e uma verga), em bronze gasto
  for(const s of[-1,1])b.tube([[s*.040,1.235,.180],[s*.034,1.370,.190]],()=>.0085,{straight:1,nu:6,nv:2,keep:1,skin:B.chest,mat:MT,col:OU});
  b.tube([[-.070,1.368,.188],[0,1.380,.197],[.070,1.368,.188]],()=>.0100,{nu:6,nv:8,keep:1,skin:B.chest,mat:MT,col:OU});
  // gorjal aberto: dentro só escuro
  b.lathe([[.118,1.440],[.092,1.478],[.098,1.500]],{nu:20,keep:1,skin:B.chest,mat:MT,col:(u,v)=>v>.7?OU:FE});
  b.blob([0,1.452,0],[.088,.012,.088],{nu:14,nv:4,keep:1,skin:B.chest,mat:VAZ,col:NADA});
  // elmo: copa alta, aba, protetor de nuca em três abas, e o nada onde seria o rosto
  const H=1.630;
  b.surf(30,10,(u,v)=>{const a=u*TAU,ph=v*PI*.50,rr=Math.sin(ph+.05)*.140*(1+.02*((u*30|0)%2));return[Math.sin(a)*rr,H+.030+Math.cos(ph)*.125,Math.cos(a)*rr*1.06-.008];},{closed:true,keep:1,mat:MT,skin:B.head,col:(u,v)=>v>.86?OU:(u*30|0)%5===0?mulc(BR,1.2):mulc(FE,.9+.4*v)});
  b.blob([0,H+.165,-.008],[.026,.022,.026],{nu:8,nv:5,keep:1,skin:B.head,mat:MT,col:OU});
  for(let i=0;i<3;i++)b.surf(24,3,(u,v)=>{const a=PI*.30+u*PI*1.40,rr=.135+.030*i+.045*v;return[Math.sin(a)*rr,H+.035-i*.036-.050*v,Math.cos(a)*rr-.012];},{keep:1,mat:MT,skin:B.head,col:(u,v)=>v>.72?LA:mulc(i%2?VD:FE,1.05)});
  for(let i=0;i<3;i++)b.surf(24,3,(u,v)=>{const a=PI*.30+(1-u)*PI*1.40,rr=.129+.030*i+.045*v;return[Math.sin(a)*rr,H+.030-i*.036-.050*v,Math.cos(a)*rr-.012];},{keep:1,mat:VAZ,skin:B.head,col:NADA});
  b.surf(20,2,(u,v)=>{const a=(u-.5)*2.0;return[Math.sin(a)*(.138+.040*v),H+.040-.014*v+.006*Math.cos(a*1.6),Math.cos(a)*(.146+.045*v)-.010];},{keep:1,mat:MT,skin:B.head,col:(u,v)=>v>.5?OU:FE});
  for(const s of[-1,1]){ // faces laterais do elmo
    placa(b,{o:[s*.108,H+.030,.050],n:[s,0,.45],d:[-s*.18,-1,.10],w:.075,h:.150,curva:.014,cor:FE,laco:OU,skin:B.head,forro:NADA});}
  b.tube([[-.070,H-.150,.075],[0,H-.168,.112],[.070,H-.150,.075]],()=>.014,{nu:6,nv:10,keep:1,skin:B.head,mat:MT,col:FE});
  // penacho do elmo: dois postes finos e altos com uma verga torta (o portão daquela noite)
  for(const s of[-1,1])b.tube([[s*.050,H+.085,.135],[s*.075,H+.22,.120],[s*.092,H+.345,.095]],t=>.011*(1-t*.45),{nu:6,nv:8,keep:1,skin:B.head,mat:MT,col:(u,v)=>v>.9?mulc(OU,1.3):OU});
  b.tube([[-.135,H+.250,.108],[0,H+.268,.128],[.135,H+.240,.108]],()=>.0095,{nu:6,nv:10,keep:1,skin:B.head,mat:MT,col:OU});
  // ombreiras enormes, quadradas, penduradas por fora dos braços
  for(const s of[1,-1]){const ua=J[s>0?B.uaL:B.uaR],fa=J[s>0?B.faL:B.faR],h=J[s>0?B.haL:B.haR],UA=s>0?B.uaL:B.uaR,FA=s>0?B.faL:B.faR,HA=s>0?B.haL:B.haR,ax=nrm([fa[0]-ua[0],fa[1]-ua[1],0]),fora=nrm([-ax[1]*s,ax[0]*s,0]);
    placa(b,{o:soma(soma(ua,fora,.105),ax,-.115),n:fora,d:ax,w:.37,h:.43,curva:.075,abre:.30,filas:5,cor:FE,laco:LA,skin:[UA,.85,B.chest,.15]});
        for(const z of[-.175,.175])b.tube([soma(soma(ua,fora,.115),ax,-.122),soma(soma(soma(ua,fora,.150),ax,-.135),[0,0,z],1)],()=>.014,{straight:1,nu:6,nv:2,keep:1,skin:UA,mat:MT,col:OU});
    manga(b,ua,fa,.16,.76,.058,.048,FE,OU,UA);manga(b,fa,h,.20,.90,.052,.040,FE,LA,FA);
    // manopla oca, com dedos de placa
    b.blob(soma(h,ax,.040),[.044,.052,.050],{nu:10,nv:7,keep:1,skin:HA,mat:MT,col:FE});
    for(let i=-1;i<=2;i++){const p=soma(soma(h,ax,.055),[0,0,1],i*.022-.008);b.tube([p,soma(soma(p,ax,.048),fora,-.012),soma(soma(p,ax,.050),fora,-.048)],t=>.012*(1-t*.4),{nu:5,nv:6,keep:1,skin:HA,mat:MT,col:mulc(FE,1.2)});}
  }
  // cinto e saiotes de placas (kusazuri)
  b.surf(30,2,(u,v)=>{const a=u*TAU,c=Math.cos(a);return[Math.sin(a)*.182,1.040-v*.065,c*(c>0?.150:.135)];},{closed:true,keep:1,mat:LT,skin:p=>[B.spine,.5,B.hips,.5],col:(u,v)=>v>.3&&v<.7?OU:LA});
  for(let i=0;i<7;i++){const a=(i+.5)/7*TAU,sa=Math.sin(a),ca=Math.cos(a),TH=sa>0?B.thL:B.thR,k=Math.min(.75,Math.abs(sa)*.85+Math.max(0,ca)*.25);
    placa(b,{o:[sa*.180,.990,ca*.145],n:[sa,0,ca],d:[sa*.22,-1,ca*.20],w:.145,h:.350,curva:.022,abre:.30,filas:4,cor:FE,laco:LA,skin:p=>p[1]>.92?B.hips:[B.hips,1-k,TH,k]});}
  for(const s of[1,-1]){const th=J[s>0?B.thL:B.thR],sh=J[s>0?B.shL:B.shR],ft=J[s>0?B.ftL:B.ftR],TH=s>0?B.thL:B.thR,SH=s>0?B.shL:B.shR,FT=s>0?B.ftL:B.ftR;
    manga(b,th,sh,.20,.93,.078,.060,FE,LA,TH);manga(b,sh,ft,.09,.90,.064,.048,VD,OU,SH);
    b.blob([sh[0],sh[1]+.008,sh[2]+.058],[.052,.060,.030],{nu:10,nv:7,keep:1,skin:SH,mat:MT,col:BR});
    b.blob([ft[0],.052,.040],[.062,.048,.135],{nu:12,nv:7,keep:1,skin:FT,mat:MT,col:FE});
    b.lathe([[.058,.07],[.052,.115]],{nu:12,keep:1,skin:FT,mat:MT,col:OU});}
  // (a manopla e o pé são posicionados em x pelo próprio osso)
  // capa rasgada de névoa: tiras longas, soltas no vento, desbotando até virar névoa
  for(let i=0;i<9;i++){const x=(i-4)*.078,len=[1.02,1.36,1.16,1.44,1.24,1.40,1.12,1.32,.98][i],y0=1.43,pts=[0,1,2,3].map(k=>[x*(1+k*.14),y0-len*k/3,-.190-.070*k-.006*(i%2)]),f=chain(r,B.chest,pts,{stiff:.05,back:.22,wind:2.2,drag:.93});
    for(const lado of[0,1])b.surf(4,14,(u,v)=>{const uu=lado?1-u:u,rag=v>.82?.62+.38*Math.abs(Math.sin(uu*9+i*2+v*23)):1,w=.058*(1-v**6*.45)*rag,y=y0-len*v*(1-.16*Math.abs(Math.sin(uu*7.5+i*2.3))*v*v),k=Math.min(2.99,v*3),j=k|0,g=k-j,z=mix(pts[j][2],pts[j+1][2],g),cx=mix(pts[j][0],pts[j+1][0],g);
      return[cx+(uu-.5)*2*w*(1+v*.30)+.006*Math.sin(v*9+i*1.7),y,z-(lado?.004:0)+.012*Math.sin(v*11+i)];},{keep:1,mat:TN,skin:wY(f,pts),col:(u,v)=>v<.14?LA:[0,1,2].map(c=>mix([.020,.024,.036][c],NEV[c]*.80,liso(.30,1,v)))});}
  r.tip=1.20;r.base=.25;return r;}

// ---------------- Guarda Sem Nome: armadura simples, sem rosto ----------------
function guarda(){
  const{r,b,J}=base('aldeao',{weapon:'katana',rig:{scale:1.08,set:'blade'},yk:{hem:.13,knee:.20,robe:[.040,.042,.050,.93]},tint:m=>m[2]===9&&m[0]>.5?[.35,.36,.42]:m[2]===8?[.42,.43,.50]:null});
  const FE=hex(0x3c4048),BR=hex(0x8a7c5c),LA=hex(0x2e3a52),OSSO=hex(0xd8d4c6);
  // rosto liso: uma chapa oval sem olhos, sem boca
  b.surf(24,14,(u,v)=>{const x=(u-.5)*2,y=(v-.5)*2,w=Math.sqrt(Math.max(0,1-y*y*.82));return[x*w*.098,1.600-y*.118,.088+.052*Math.sqrt(Math.max(0,1-x*x*.8-y*y*.55))-.012*x*x];},{keep:1,mat:LAC,skin:B.head,col:(u,v)=>v<.05||v>.95||u<.04||u>.96?BR:OSSO});
  // casco redondo com aba de nuca
  b.surf(26,8,(u,v)=>{const a=u*TAU,ph=v*PI*.50,rr=Math.sin(ph+.06)*.132;return[Math.sin(a)*rr,1.662+Math.cos(ph)*.108,Math.cos(a)*rr*1.12-.006];},{closed:true,keep:1,mat:MT,skin:B.head,col:(u,v)=>v>.86?BR:mulc(FE,.9+.4*v)});
  for(let i=0;i<2;i++)b.surf(22,3,(u,v)=>{const a=PI*.42+u*PI*1.16,rr=.130+.028*i+.040*v;return[Math.sin(a)*rr,1.668-i*.045-.058*v,Math.cos(a)*rr*1.06-.008];},{keep:1,mat:MT,skin:B.head,col:(u,v)=>v>.7?LA:FE});
  // couraça lisa, ombreiras curtas, saiote de quatro placas e grevas
  const P=perfil([[1.45,.135,.120,.115],[1.34,.200,.165,.135],[1.18,.185,.160,.130],[1.02,.170,.145,.125]]);
  b.surf(30,10,(u,v)=>{const a=u*TAU,y=mix(1.445,1.02,v),[x,f,k]=P(y),c=Math.cos(a);return[Math.sin(a)*x,y,c*(c>0?f:k)];},{closed:true,keep:1,mat:MT,skin:p=>p[1]>1.2?B.chest:B.spine,col:(u,v)=>v>.93||v<.07?BR:((v*5|0)%2)?FE:mulc(FE,1.25)});
  for(const s of[1,-1]){const UA=s>0?B.uaL:B.uaR,ua=J[UA],fa=J[s>0?B.faL:B.faR],h=J[s>0?B.haL:B.haR],ax=nrm([fa[0]-ua[0],fa[1]-ua[1],0]),fora=nrm([-ax[1]*s,ax[0]*s,0]);
    placa(b,{o:soma(soma(ua,fora,.070),ax,-.045),n:fora,d:ax,w:.17,h:.185,curva:.040,abre:.15,filas:2,cor:FE,laco:LA,skin:UA});
    b.tube([fa,soma(fa,[h[0]-fa[0],h[1]-fa[1],h[2]-fa[2]],.92)],t=>mix(.049,.038,t),{straight:1,nu:9,nv:3,keep:1,skin:s>0?B.faL:B.faR,mat:MT,col:(u,v)=>v>.8?BR:FE});
    const sh=J[s>0?B.shL:B.shR],ft=J[s>0?B.ftL:B.ftR];b.tube([soma(sh,[ft[0]-sh[0],ft[1]-sh[1],ft[2]-sh[2]],.10),soma(sh,[ft[0]-sh[0],ft[1]-sh[1],ft[2]-sh[2]],.85)],t=>mix(.072,.052,t),{straight:1,nu:10,nv:4,keep:1,skin:s>0?B.shL:B.shR,mat:MT,col:(u,v)=>v<.12||v>.88?BR:FE});}
  for(let i=0;i<4;i++){const a=(i+.5)/4*TAU,sa=Math.sin(a),ca=Math.cos(a),TH=sa>0?B.thL:B.thR;placa(b,{o:[sa*.150,1.000,ca*.130],n:[sa,0,ca],d:[sa*.20,-1,ca*.18],w:.190,h:.300,curva:.035,abre:.20,filas:3,cor:FE,laco:LA,skin:p=>p[1]>.93?B.hips:[B.hips,.35,TH,.65]});}
  b.surf(30,2,(u,v)=>{const a=u*TAU,c=Math.cos(a);return[Math.sin(a)*.180,1.045-v*.06,c*(c>0?.155:.135)];},{closed:true,keep:1,mat:LT,skin:p=>[B.spine,.5,B.hips,.5],col:LA});
  for(const s of[1,-1])sleeve(b,J,s,hex(0x24262e),LA,.03,{wide:.6});
  // lâmina e cabo
  b.surf(4,10,(u,v)=>{const t=.10+v*.72,w=.019*(v>.82?Math.max(.03,1-((v-.82)/.18)**1.4):1),pr=[[0,1],[1,0],[0,-1],[-1,0],[0,1]][Math.round(u*4)];return[pr[0]*.0045,t,pr[1]*w-.05*v*v];},{skin:B.wpn,keep:1,mat:MT,col:(u,v)=>Math.round(u*4)===2?hex(0xf0f8ff):hex(0x8090a0)});
  b.tube([[0,-.14,0],[0,.09,0]],()=>.016,{straight:1,nu:8,nv:2,skin:B.wpn,keep:1,mat:[.85,0,6],col:(u,v)=>(v*10|0)%2?LA:hex(0x16161c)});b.blob([0,.10,0],[.030,.010,.038],{nu:8,nv:5,skin:B.wpn,keep:1,mat:MT,col:BR});
  r.tip=.82;r.base=.12;return r;}

// ---------------- Portador do Incenso: velho de véu de papel, hábito de cinza e brasa ----------------
function incensario(){
  const{r,b,J}=base('idoso',{rig:{scale:1.10,style:'old'},tint:m=>m[2]===10?[.20,.17,.20]:null,yk:{hem:.16,knee:.18,robe:[.060,.048,.055,.93]}});
  const CINZA=hex(0x4a4048),ESC=hex(0x26202a),BRASA=hex(0xd0642a),PAPEL=hex(0xd9cfb4),TINTA=hex(0x2a2024),SELO=hex(0x9a2a1e);
  veste(b,r,{top:1.24,bot:.08,nu:40,nv:18,fold:.016,hem:(a,u)=>-.07*Math.abs((u*9)%1-.5),prof:perfil([[1.24,.125,.112,.095],[1.05,.195,.185,.145],[.80,.225,.188,.185],[.45,.265,.220,.235],[.06,.340,.290,.310]]),
    col:(a,y)=>y<.16?BRASA:mulc(CINZA,.7+.3*Math.sin(a*8)*liso(1.1,.3,y)+.35*liso(.2,1.2,y))});
  for(const s of[1,-1])sleeve(b,J,s,hex(0x342c36),BRASA,.20,{wide:1.35});
  for(const s of[-1,1])b.ribbon([[s*.070,1.485,-.02],[s*.105,1.35,.150],[s*.095,1.08,.205],[s*.110,.72,.230]],()=>.034,[1,0,0],{nv:12,nu:2,keep:1,skin:p=>p[1]>1.3?B.chest:p[1]>1.05?B.spine:B.hips,mat:TN,col:(u,v)=>(v*9|0)%3===0?SELO:BRASA});
  // capuz fundo e pontudo, caído para trás
  b.surf(28,12,(u,v)=>{const cob=liso(0,.40,v),a=(1-cob)*u*TAU+cob*(.80+u*(TAU-1.60)),ph=v*PI*.66,rr=Math.sin(ph+.05)*(.150+.035*liso(.6,1,v)),pico=(1-liso(0,.35,v));return[Math.sin(a)*rr,1.610+Math.cos(ph)*.185+pico*.07,Math.cos(a)*rr*1.10-.020-pico*.09-.02*v];},{keep:1,mat:TN,skin:p=>p[1]<1.53?[B.neck,.6,B.head,.4]:B.head,col:(u,v)=>v>.91?BRASA:mulc(ESC,.9+.5*v)});
  // véu de papel: esconde o rosto, com traços de pincel e um selo vermelho
  const veuZ=(x,y)=>{const v=(1.700-y)/.290;return .130+.018*Math.sin(v*PI)-x*x*4.6;};
  for(const lado of[0,1])b.surf(16,20,(u,v)=>{const uu=lado?1-u:u,x=(uu-.5)*2*.080*(1-.14*v),y=1.700-v*.290+(v>.97?.012*Math.sin(uu*PI*6):0);return[x,y,veuZ(x,y)-(lado?.004:0)];},
    {keep:1,mat:TN,skin:p=>p[1]>1.47?B.head:[B.head,.4,B.chest,.6],col:(u,v)=>mulc(PAPEL,(lado?.45:.92)-.22*v)});
  const traco=(pts,w,col)=>b.tube(pts.map(([x,y])=>[x,y,veuZ(x,y)+.004]),t=>w*Math.sin(Math.PI*(.12+.76*t)),{nu:5,nv:10,keep:1,skin:B.head,mat:TN,col});
  traco([[-.030,1.652],[.002,1.660],[.034,1.648]],.0065,TINTA);traco([[.004,1.668],[-.004,1.610],[.006,1.566]],.0070,TINTA);traco([[-.034,1.606],[-.004,1.592],[.030,1.608]],.0055,TINTA);traco([[-.012,1.590],[-.028,1.552],[-.040,1.540]],.0050,TINTA);
  b.surf(4,4,(u,v)=>{const x=(u-.5)*.040,y=1.512-v*.040;return[x,y,veuZ(x,y)+.005];},{keep:1,mat:TN,skin:B.head,col:(u,v)=>(u>.2&&u<.8&&v>.2&&v<.8&&Math.abs(u-.5)<.2)?PAPEL:SELO});
  r.tip=.3;r.base=.05;return r;}

export const CASTELO={incensario,guarda,general};
for(const k in CASTELO)NOVOS[RIG[k]]=CASTELO[k];

// o General precisa dos golpes de espada e de lança no mesmo corpo (na fase 3 ele troca de arma como Ren)
{const Y=SETS.yari,extra={sp1:Y.light1,sp2:Y.light2,sp3:Y.light3,spH:Y.heavy};for(const k of['y_trip','y_vault','y_spin','y_retreat','y_dash'])if(Y[k])extra[k]=Y[k];SETS['K_'+RIG.general]={...SETS.blade,...extra};}

// a escuridão dentro do elmo (coordenadas do modelo; segue o osso da cabeça)
export function vazioGeneral(){
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:0x010103,fog:false}));m.matrixAutoUpdate=false;m.frustumCulled=false;return m;
}
export function segueVazio(m,mesh){const b=mesh.skeleton.bones[B.head],inv=mesh.skeleton.boneInverses[B.head];m.matrix.multiplyMatrices(b.matrixWorld,inv).multiply(T.makeTranslation(0,1.598,-.006)).multiply(T2.makeScale(.132,.122,.124));m.matrixWorldNeedsUpdate=true;}
const T=new THREE.Matrix4(),T2=new THREE.Matrix4();

// armas do General: eixo +y do osso da arma
export function armaGeneral(tipo){
  const g=new THREE.Group(),mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x000000});
  const b=new Builder(),FE=hex(0x17171c),LA=hex(0x6e2a22),OU=hex(0xa89058),ACO=hex(0x8a96a4),FIO=hex(0xeef6fa);
  const lamina=(y0,L,w0,curva)=>b.surf(4,14,(u,v)=>{const t=y0+v*L,w=w0*(v>.80?Math.max(.03,1-((v-.80)/.20)**1.5):1),pr=[[0,1],[1,.15],[0,-1],[-1,.15],[0,1]][Math.round(u*4)];return[pr[0]*.0075*(1-v*.6),t,pr[1]*w-curva*v*v];},{skin:0,mat:MT,col:(u,v)=>Math.round(u*4)===2?FIO:mulc(ACO,.75+.3*hash((v*14|0)*3))});
  if(tipo==='lanca'){b.tube([[0,-.75,0],[0,0,0],[0,1.02,0]],()=>.019,{straight:1,nu:9,nv:8,skin:0,mat:LT,col:(u,v)=>v>.82&&(v*60|0)%2?LA:FE});lamina(1.04,.46,.048,0);b.blob([0,1.02,0],[.040,.028,.040],{nu:10,nv:6,skin:0,mat:MT,col:OU});b.blob([0,-.76,0],[.026,.040,.026],{nu:8,nv:5,skin:0,mat:MT,col:OU});}
  else{lamina(.16,1.12,.036,.085);b.tube([[0,-.24,0],[0,.14,0]],()=>.021,{straight:1,nu:9,nv:4,skin:0,mat:LT,col:(u,v)=>(v*14|0)%2?LA:FE});b.blob([0,.155,0],[.052,.015,.062],{nu:12,nv:5,skin:0,mat:MT,col:OU});b.blob([0,-.25,0],[.028,.026,.028],{nu:8,nv:5,skin:0,mat:MT,col:OU});}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p.slice(),3));geo.setAttribute('color',new THREE.Float32BufferAttribute(b.c.slice(),3));geo.setIndex(b.ix.slice());geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,mat);m.matrixAutoUpdate=false;m.frustumCulled=false;m.castShadow=true;return m;
}
