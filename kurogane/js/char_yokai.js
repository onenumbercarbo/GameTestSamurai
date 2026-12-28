// Yokais: os inimigos são guerreiros mortos há séculos. Máscaras, chama fria e o GLSL que dá o ar de fantasma.
// Nada de textura nova: a geometria entra na mesma malha (1 desenho) e o resto é conta no material anime.
import {B} from './char_parts.js';
import {hex,mulc,mix,hash} from './char_geo.js';
const PI=Math.PI;
// mask: 1 meia máscara de osso, 2 máscara de madeira, 3 faixa sem olhos, 4 oni · knee/hem em metros do modelo em repouso
export function yokaiStyle(kind,v){
  switch(kind){
    case'bandido':return{mask:1,side:v%2?1:-1,knee:.50,hem:.66,flame:'nape'};
    case'lanceiro':return{mask:2,side:v%2?1:-1,knee:.50,hem:.70,flame:'nape'};
    case'arqueiro':return{mask:3,side:v%2?1:-1,knee:.50,hem:.66,flame:'nape'};
    case'bruto':return{mask:4,side:v%2?1:-1,knee:.46,hem:.62,flame:'ombros'};
    case'capitao':return{mask:0,side:1,knee:.46,hem:.44,flame:'ombros'};
    case'goro':return{mask:0,side:1,knee:.30,hem:.40,flame:'goro',ember:1};
    // Vila Alagada: robe = cor do pano (rgb) e quanto cobre a original
    case'afogada':return{mask:0,side:1,knee:.34,hem:.16,flame:null,robe:[.52,.60,.60,.94]};
    case'barqueiro':return{mask:0,side:1,knee:.40,hem:.50,flame:null,robe:[.055,.085,.070,.80]};
    case'shizuku':return{mask:5,side:1,knee:.30,hem:.10,flame:null,robe:[.012,.085,.120,.96]};
  }
  return null;
}
export const FLAME={fria:[.10,.72,.92],elite:[.80,.14,1.0],brasa:[1.0,.34,.05]};
export const MASKCOL={1:hex(0xd2c5a6),2:hex(0xd4b988),3:hex(0xbfb59e),4:hex(0x9a2416),5:hex(0xe9ecea)};
// meia-largura e meia-altura do contorno oval, em metros do modelo em repouso (a mesma conta vale no GLSL)
export const MASKY=1.592,MASKOVAL={1:[.064,.088],2:[.058,.083],4:[.068,.090],5:[.066,.092]};
export const mark=(b,n0,k)=>{const y=b.yv||(b.yv=[]);for(let i=n0;i<b.p.length/3;i++)y[i]=k;};
// labareda: duas lâminas cruzadas; uv.y = altura (o material faz balançar e recorta a ponta)
function tongue(b,bone,base,h,w,back,lean,seed){
  const n0=b.p.length/3;
  for(let k=0;k<2;k++){const a=k*PI/2+hash(seed)*.7,cx=Math.cos(a),cz=Math.sin(a);
    b.surf(2,6,(u,v)=>{const s=(u-.5)*2,ww=w*(.45+.55*Math.sin(Math.min(1,v*2.2)*PI/2))*(1-v**1.6*.92);
      return[base[0]+cx*s*ww+lean*v*v,base[1]+h*v,base[2]+cz*s*ww-back*v*v];},{skin:bone,keep:1,mat:[.5,0,0],col:[1,1,1],uv:[1,1]});}
  mark(b,n0,1);
}
export function yokaiParts(b,J,st){
  const sw=J.sw||.19;
  const nape=(k,y,z)=>{[[0,.36,.050,.10,0],[-.055,.27,.038,.09,-.07],[.055,.29,.038,.08,.08]].forEach(([x,h,w,bk,ln],i)=>tongue(b,B.chest,[x*k,y,z],h*k,w*k,bk*k,ln*k,i+3));};
  if(!st.flame)return;
  if(st.flame==='nape')nape(1.35,1.44,-.10);
  else{const g=st.flame==='goro',k=g?1.15:1.1;nape(k,1.47,g?-.14:-.13);
    for(const s of[-1,1])[[0,.30],[.05,.20]].forEach(([dx,h],i)=>tongue(b,B.chest,[s*(sw+dx),1.43-dx*.8,-.075],h*(g?1.15:1),.045,.07,s*.09,i*5+s+9));}
  // chama que escapa pelas frestas das costas
  tongue(b,B.spine,[-.07,1.12,-.17],.20,.030,.09,-.04,21);tongue(b,B.spine,[.09,1.20,-.175],.17,.026,.08,.05,27);
  const bone=hex(0xe4dac0);
  if(st.mask===3){// faixa de osso sobre os olhos: não há fendas
    const n0=b.p.length/3;
    b.surf(24,4,(u,v)=>{const a=(u-.5)*2*PI,y=1.574+v*.060,f=.5+.5*Math.cos(a),r=1-.05*(2*v-1)**2;return[Math.sin(a)*.094*r,y+(1-f)*.008,.006+Math.cos(a)*(Math.cos(a)>0?.106:.096)*r];},
      {closed:true,skin:B.head,keep:1,mat:[1,0,0],col:MASKCOL[3]});mark(b,n0,2);
    // gola do capuz: cobre o pescoço e desce inteira até os ombros, barra em pontas
    const pano=hex(0x46543a);
    b.surf(28,5,(u,v)=>{const a=u*2*PI,c=Math.cos(a),s=Math.sin(a),w=Math.pow(v,.85),tip=v>.99?Math.abs((u*9)%1-.5)*.07:0;
      return[s*mix(.070,.212,w),mix(1.540-.012*Math.max(0,c),1.392-.045*Math.max(0,c)-tip,v),-.012+c*mix(c>0?.096:.078,c>0?.158:.150,w)];},
      {closed:true,keep:1,skin:(p,u,v)=>v<.3?[B.neck,.6,B.head,.4]:v<.6?[B.neck,.4,B.chest,.6]:B.chest,mat:[.92,0,1],col:(u,v)=>mulc(pano,v>.9?.62:.92+.16*Math.sin(u*PI*18)*v)});}
  if(st.mask===4){const n0=b.p.length/3;
    for(const s of[-1,1]){b.tube([[s*.045,1.672,.095],[s*.078,1.735,.110],[s*.090,1.805,.085]],t=>.019*(1-t*.9),{nu:7,nv:6,keep:1,skin:B.head,mat:[.7,0,0],col:(u,q)=>mulc(bone,.55+.6*q)});
      b.tube([[s*.026,1.519,.116],[s*.031,1.537,.131],[s*.034,1.558,.125]],t=>.0075*(1-t*.9),{nu:5,nv:4,keep:1,skin:B.head,mat:[.7,0,0],col:bone});}
    mark(b,n0,3);}
}

// ---------------- GLSL ----------------
export const YK_VERT=`attribute float ayk;uniform vec4 uYk,uYkC;varying vec3 vW;varying float vYk;
`;
// vW: peso em pernas, em panos soltos (saia, capa, faixas) e na cabeça
export const YK_SKIN=`{vYk=ayk;float lg=0.,ch=0.,hw=0.;
for(int j=0;j<4;j++){float i=skinIndex[j],w=skinWeight[j];if(i>12.5&&i<20.5)lg+=w;if(i>24.5)ch+=w;if(i>3.5&&i<4.5)hw+=w;}
vW=vec3(lg,ch,hw);
if(ayk>.5&&ayk<1.5){float h=uv.y,t=uYk.x;transformed.x+=sin(t*9.+position.y*31.+position.x*40.)*.026*h;transformed.z+=sin(t*7.+position.y*23.+position.x*17.)*.020*h;transformed.y+=sin(t*11.+position.x*53.)*.022*h;}}
`;
export const YK_FRAG=`uniform vec4 uYk,uYkC,uRobe;uniform vec2 uGh;uniform vec3 uYkF;varying vec3 vW;varying float vYk;
float ykH(vec3 n){return fract(sin(dot(n,vec3(12.9898,78.233,37.719)))*43758.5453);}
float ykN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(ykH(i),ykH(i+vec3(1,0,0)),f.x),mix(ykH(i+vec3(0,1,0)),ykH(i+vec3(1,1,0)),f.x),f.y),mix(mix(ykH(i+vec3(0,0,1)),ykH(i+vec3(1,0,1)),f.x),mix(ykH(i+vec3(0,1,1)),ykH(i+vec3(1,1,1)),f.x),f.y),f.z);}
// devolve quanto do fragmento virou névoa (0..1); descarta o que já sumiu
// borda de tinta: manchas grandes e moles que sobem; fio aceso na beira e uma faixa escura logo atrás
float ykInk(vec3 p,float t){return smoothstep(.20,.80,ykN(p*vec3(5.,3.2,5.)+vec3(0.,-t*.9,0.))*.80+ykN(p*vec3(12.,8.,12.)+vec3(0.,-t*1.6,0.))*.20);}
void ykEat(float n,float q,inout float ink,inout float edge){if(n<q)discard;float d=n-q;edge=max(edge,1.-smoothstep(.008,.026,d));ink=max(ink,1.-smoothstep(.06,.20,d));}
// passagem (libertar ou desfazer): transparência clara e uniforme, apagada de baixo para cima numa faixa só, sem furos
float ykGhost(vec3 p,float dis,out float lift){
  float f=max(uYk.y,dis),y=clamp(p.y/1.9,0.,1.),b=f*1.45-.40;
  float band=smoothstep(b,b+.40,y);lift=max(smoothstep(0.,.30,f),1.-band);
  float a=uGh.x*uGh.y*band*(1.-smoothstep(.50,1.,f))*(1.-.30*smoothstep(0.,.20,f));
#if YOKAI==2
  a*=mix(.25,1.,smoothstep(.02,.34,y));
#endif
  return a;
}
float ykCut(vec3 p,bool body,bool hairy,float dis,out float edge,out float ink){
  float t=uYk.x,m=0.;edge=0.;ink=0.;
#if YOKAI==1
  float solid=1.-smoothstep(0.,.18,max(uYk.y,dis));
  // pernas: abaixo do joelho viram fiapos que sobem
  if(vW.x>.5&&p.y<uYkC.x){float d=clamp((uYkC.x-p.y)/uYkC.x,0.,1.),n=smoothstep(.15,.85,ykN(vec3(p.x*17.,p.y*4.5-t*1.3,p.z*17.))*.74+ykN(vec3(p.x*38.,p.y*11.-t*2.6,p.z*38.))*.26);
    float q=smoothstep(.04,.98,d)*.76*solid;if(n<q)discard;m=smoothstep(0.,.55,d)*solid;edge=smoothstep(.06,0.,n-q)*step(.04,d)*solid;}
  // farrapos: barra dos panos soltos em dentes
  else if(vW.y>.5&&!hairy&&vYk<.5&&p.y<uYkC.y+.16){float a=atan(p.x,p.z),s=abs(fract(a*2.7+.33*sin(a*7.))-.5)*2.,h=uYkC.y+.15*s*s+.035*ykN(p*31.)-.02;
    if(p.y<h&&solid>.5)discard;m=smoothstep(.09,0.,p.y-h)*.8*solid;edge=smoothstep(.016,0.,p.y-h)*solid;}
  // condensando da névoa, de baixo para cima (só na chegada)
  float h=clamp(p.y/1.9,0.,1.);
  if(uYk.z>0.)ykEat(ykInk(p,t)*.62+h*.38,uYk.z*1.08-.02,ink,edge);
#endif
  return m;
}
`;
// pintura da máscara (posição de repouso): contorno, lascas, borda, veio, rachaduras e os traços de cada uma
export const YK_MASK=`if(vYk>4.5&&uYk.w>1.5)discard;
// porcelana da Dama: branca, vidrada, com a rachadura que desce do olho
if(uYkC.z>4.5&&vYk>1.5){float x=vR.x,y=vR.y,q=length(vec2(x/.066,(y-1.592)/.092));
  if(vYk>3.5&&vYk<4.5){if(q>1.||uYk.w>1.5)discard;alb=vec3(.05,.06,.07);}
  else{if(q>1.)discard;alb=vec3(.80,.84,.82)*(1.-.22*smoothstep(.040,.066,abs(x)));
    float ex=(abs(x)-.029)/.017,ey=(y-1.604+.10*(abs(x)-.03))/.0042;if(ex*ex+ey*ey<1.)alb=vec3(.012,.016,.022);
    alb=mix(alb,vec3(.36,.030,.040),step(length(vec2(x/.016,(y-1.536)/.006)),1.));
    alb*=1.-.18*step(abs(x),.0035)*step(1.560,y)*step(y,1.600);
    float jg=(ykN(vec3(y*75.,x*30.,4.))-.5)*.020,cr=step(abs(x-.030-jg-.35*(y-1.62)),.0011+.02*max(0.,y-1.655))*step(1.546,y)+step(abs(y-1.632+.5*x-jg),.0009)*step(.020,x);
    if(cr>0.){alb=vec3(.02,.03,.04);glow+=uYkF*(.25+uYk.w);}
    float s1=step(length(vec2((x+.028-.3*(y-1.66))/.006,(y-1.66)/.019)),1.);alb=mix(alb,vec3(1.),s1);glow+=vec3(.2)*s1;
    if(q>.91)alb=vec3(.42,.50,.52);}
}else
if((vYk>1.5&&vYk<2.5)||(vYk>3.5&&vYk<4.5)){float st=uYkC.z,sd=uYkC.w,y=vR.y,x=vR.x,edge=0.;
  if(st<2.5||st>3.5){vec2 R=st<1.5?vec2(.064,.088):st<2.5?vec2(.058,.083):vec2(.068,.090);
    float q=length(vec2(x/R.x,(y-1.592)/R.y))+(ykN(vR*95.)-.5)*(st>3.5?.04:.09)+(st>3.5?.05:.11)*smoothstep(.62,.80,ykN(vR*38.+4.));
    if(q>1.)discard;edge=st>3.5?smoothstep(.915,.935,q):smoothstep(.84,.87,q);
    if(st<1.5){float h=x*sd-(ykN(vR*75.)-.5)*.014-.001;if(h<0.)discard;edge=max(edge,step(h,.0045));}}
  if(vYk>3.5){alb=st<1.5?vec3(.13,.10,.07):st<2.5?vec3(.15,.075,.03):vec3(.022,.006,.004);}
  else{
  float jg=(ykN(vec3(y*70.,x*40.,1.))-.5)*.022+(ykN(vec3(y*190.,3.,7.))-.5)*.006;
  float line=step(abs(x-sd*.024-jg-.28*(y-1.62)),.0013+.022*max(0.,y-1.645))*step(1.570,y)
    +step(abs(y-1.546-.34*(x+sd*.025)-jg*.8),.0012)*step(x*sd,.004)*step(-.062,x*sd);
  alb*=.86+.24*ykN(vR*vec3(190.,26.,190.));
  if(st>1.5&&st<2.5){float g=x+(ykN(vec3(x*30.,y*24.,2.))-.5)*.022;alb*=1.-.34*smoothstep(.62,.95,sin(g*520.))-.14*smoothstep(.55,.75,ykN(vec3(g*140.,y*9.,0.)));}
  if(st<1.5){alb=mix(alb,vec3(.20,.022,.016),step(abs(y-1.652+.5*abs(x-sd*.040)),.0042)*step(.008,x*sd));}
  else if(st<2.5){float ax=abs(x);
    alb=mix(alb,vec3(.34,.040,.022),step(abs(ax-.046),.0058)*step(y,1.584)*step(1.522,y));
    alb=mix(alb,vec3(.56,.48,.30),step(length(vec2(x,(y-1.650)*.8)),.011));
    alb*=1.-.75*step(abs(y-1.538+.10*ax),.0022)*step(ax,.024);}
  else if(st<3.5){float sl=step(abs(y-1.603),.0030)*step(abs(x),.058);alb*=1.-.85*step(abs(y-1.603),.0065)*step(abs(x),.064);glow+=uYkF*sl*.9;
    alb=mix(alb,vec3(.20,.022,.016),step(abs(x),.0050)*step(1.612,y));}
  else{float ax=abs(x),by=1.617+.42*ax-.004;
    alb=mix(alb,vec3(.62,.40,.07),step(abs(y-by-.008),.0065)*step(.010,ax)*step(ax,.074));
    alb*=1.-.6*step(abs(y-by+.002),.004)*step(ax,.074);
    float mo=step(abs(y-1.531-.9*x*x),.0105)*step(ax,.042);alb=mix(alb,vec3(.016,.006,.006),mo);
    alb=mix(alb,vec3(.72,.66,.50),mo*step(.55,abs(fract(x*105.)-.5)*2.)*step(.002,abs(y-1.531-.9*x*x)));}
  // volume pintado: bordas, nariz e órbitas fundas (os olhos saltam)
  float ax2=abs(x);alb*=1.-.30*smoothstep(.040,.072,ax2);
  if(st<2.5||st>3.5){vec2 q=vec2((ax2-.040)/.031,(y-1.600-.20*(ax2-.04))/.0175);alb*=mix(.28,1.,smoothstep(.72,1.12,length(q)));
    alb*=1.+.28*step(abs(x),.0042)*step(1.566,y)*step(y,1.612);alb*=1.-.45*step(abs(y-1.561+.35*ax2),.0032)*step(ax2,.015);}
  if(st>3.5){// laca: dois reflexos duros
    float s1=step(length(vec2((x+.030-.25*(y-1.655))/.0055,(y-1.655)/.020)),1.),s2=step(length(vec2((x-.044)/.0038,(y-1.566)/.010)),1.);
    alb=mix(alb,vec3(.95,.62,.50),max(s1,s2));glow+=vec3(.34,.22,.18)*max(s1,s2);}
  if(edge>0.){vec3 rim=st<2.5?alb*vec3(.34,.27,.22):vec3(.50,.30,.05);alb=mix(alb,rim,edge);if(st>3.5)glow+=vec3(.10,.07,.01)*edge;}
  if(line>0.){alb*=.12;glow+=uYkF*.30;}
  }
}
`;
