// Síntese em JavaScript puro: cada som vira um Float32Array uma única vez e depois só é tocado.
// Assim o custo durante o jogo é o de uma fonte de buffer por nota, leve o bastante para celular.
export const SR=44100,SR2=22050,TAU=Math.PI*2;
export const mtof=m=>440*Math.pow(2,(m-69)/12);
export function rnd(seed){let s=(Math.imul(seed|0,2654435761)^0x9E3779B9)|0;return()=>{s=(Math.imul(s,1664525)+1013904223)|0;return s/2147483648;};} // -1..1

/** Tela de som: camadas somadas em um buffer mono. */
export class Snd{
  constructor(dur,seed=1,sr=SR){this.sr=sr;this.n=Math.ceil(dur*sr);this.d=new Float32Array(this.n);this.r=rnd(seed+17);}
  // variação aleatória em torno de v
  v(x,p=.06){return x*(1+this.r()*p);}
  // tom com queda de altura: f0 -> f1 com constante k
  tone({t=0,dur=.3,f0,f1=f0,k=.04,amp=1,a=.002,d=.1,h=null,vib=0,vr=6,sus=0,rel=.05}){
    const {sr,d:o}=this,i0=(t*sr)|0,n=Math.min((dur*sr)|0,this.n-i0),hs=h||[1];let ph=this.r()*.2,e=Math.exp(-1/(k*sr)),x=1;
    const ed=Math.exp(-1/(d*sr));let en=1;const an=a*sr,rn=rel*sr;
    for(let i=0;i<n;i++){const f=(f1+(f0-f1)*x)*(vib?1+vib*Math.sin(TAU*vr*i/sr):1);x*=e;ph+=TAU*f/sr;
      let s=Math.sin(ph)*hs[0];for(let j=1;j<hs.length;j++)if(hs[j])s+=Math.sin(ph*(j+1))*hs[j];
      const g=(i<an?i/an:1)*(sus?sus+(1-sus)*en:en)*(n-i<rn?(n-i)/rn:1);en*=ed;o[i0+i]+=s*g*amp;}
    return this;
  }
  // ruído filtrado (SVF) com frequência de f0 a f1 e envelope 'dec' (queda) ou 'bell' (sopro que passa)
  noise({t=0,dur=.2,f0=1000,f1=f0,fm=null,q=.8,type='bp',amp=1,a=.002,d=.08,env='dec',pk=.4,pw=1}){
    const {sr,d:o,r}=this,i0=(t*sr)|0,n=Math.min((dur*sr)|0,this.n-i0);let l=0,b=0,g=0,k=1/q,a1=0;
    const ed=Math.exp(-1/(d*sr)),an=Math.max(1,a*sr);let en=1;
    for(let i=0;i<n;i++){
      const u=i/n;
      if((i&31)===0){const f=fm?(u<pk?f0+(fm-f0)*(u/pk):fm+(f1-fm)*((u-pk)/(1-pk))):f0*Math.pow(f1/f0,u);g=Math.tan(Math.PI*Math.min(f,sr*.45)/sr);a1=1/(1+g*(g+k));}
      const x=r(),hp=(x-(g+k)*b-l)*a1,v=g*hp,bp=v+b;b=bp+v;const w=g*bp,lp=w+l;l=lp+w;
      let e;if(env==='bell'){e=u<pk?u/pk:(1-u)/(1-pk);e=e*e*(3-2*e);if(pw!==1)e=Math.pow(e,pw);}else{e=i<an?i/an:en;if(i>=an)en*=ed;if(n-i<200)e*=(n-i)/200;}
      o[i0+i]+=(type==='bp'?bp*k:type==='lp'?lp:hp)*e*amp;
    }
    return this;
  }
  // soma de modos amortecidos: [[freq,amp,decaimento]...] com batimento opcional
  modal({t=0,modes,amp=1,beat=0,a=.0008}){
    const {sr,d:o}=this,i0=(t*sr)|0,m=this.n-i0,an=a*sr;
    for(const [f,am,dc] of modes){if(f>sr*.45)continue;const n=Math.min(m,(dc*7*sr)|0);
      for(const [ff,aa] of beat?[[f,am*.62],[f+beat*(.6+.4*Math.abs(this.r())),am*.38]]:[[f,am]]){
        // ressonador recursivo: um seno amortecido sem chamar Math.sin por amostra
        const R=Math.exp(-1/(dc*sr)),w=TAU*ff/sr,c=2*R*Math.cos(w),p=this.r()*.6;let y1=Math.sin(p-w)/R,y2=Math.sin(p-2*w)/(R*R);
        for(let i=0;i<n;i++){const y=c*y1-R*R*y2;y2=y1;y1=y;o[i0+i]+=y*aa*amp*(i<an?i/an:1);}}}
    return this;
  }
  // voz gutural: pulso glotal com formantes, para esforço, urro e queda
  voice({t=0,dur=.3,f0,f1,fmax=null,rough=.1,forms,amp=1,a=.02,breath=.15,pk=.25}){
    const {sr,d:o,r}=this,i0=(t*sr)|0,n=Math.min((dur*sr)|0,this.n-i0);let ph=0,j=0,jt=0;
    const st=forms.map(([f,bw,g])=>{const R=Math.exp(-Math.PI*bw/sr);return{c:2*R*Math.cos(TAU*f/sr),r2:R*R,g:g*(1-R)*2*Math.sin(TAU*f/sr)*1.5,y1:0,y2:0};});
    for(let i=0;i<n;i++){const u=i/n;if((i&255)===0)jt=r();j+=(jt-j)*.02;
      const f=(fmax?(u<pk?f0+(fmax-f0)*u/pk:fmax+(f1-fmax)*(u-pk)/(1-pk)):f0+(f1-f0)*u)*(1+j*rough);ph+=f/sr;if(ph>=1)ph-=1;
      const e=Math.min(1,i/(a*sr))*Math.pow(1-u,.8);
      const x=((ph<.6?Math.sin(Math.PI*ph/.6):-1.4*Math.exp(-(ph-.6)*14)*Math.min(1,(ph-.6)*22))+r()*breath)*e;let y=0;
      for(const s of st){const z=x+s.c*s.y1-s.r2*s.y2;s.y2=s.y1;s.y1=z;y+=z*s.g;}
      o[i0+i]+=y*amp;}
    return this;
  }
  mix(src,t=0,amp=1){const i0=(t*this.sr)|0,n=Math.min(src.length,this.n-i0);for(let i=0;i<n;i++)this.d[i0+i]+=src[i]*amp;return this;}
  sat(g){const d=this.d,k=1/Math.tanh(g);for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]*g)*k;return this;}
  rev(){this.d.reverse();return this;}
  // termina: remove DC, amacia o fim e ajusta a sonoridade (dB na janela de 60 ms mais forte, ponderada pelo ouvido)
  end(db=-15,peak=.95){finish(this.d,this.sr,db,peak);return this.d;}
}
export function finish(d,sr,db,peak=.95){
  const n=d.length,c=Math.exp(-TAU*22/sr);let x1=0,y=0;for(let i=0;i<n;i++){const x=d[i];y=c*(y+x-x1);x1=x;d[i]=y;}
  const fo=Math.min(n>>2,(sr*.03)|0);for(let i=0;i<fo;i++)d[n-1-i]*=i/fo;
  for(let i=0;i<24&&i<n;i++)d[i]*=i/24;
  let pk=0;const w=(sr*.06)|0,ch=Math.exp(-TAU*180/sr);let s=0,mx=0;x1=y=0;let cnt=0;
  for(let i=0;i<n;i++){const x=d[i];const ab=x<0?-x:x;if(ab>pk)pk=ab;y=ch*(y+x-x1);x1=x;s+=y*y+x*x*.08;if(++cnt>=w){if(s/w>mx)mx=s/w;s=0;cnt=0;}}
  if(s/w>mx)mx=s/w;
  const g=Math.min(Math.pow(10,db/20)/Math.sqrt(mx+1e-12),peak/(pk+1e-9));for(let i=0;i<n;i++)d[i]*=g;
}
function peakEQ(d,sr,f,q,db){const A=Math.pow(10,db/40),w=TAU*f/sr,al=Math.sin(w)/(2*q),c=Math.cos(w),a0=1+al/A,b0=(1+al*A)/a0,b1=-2*c/a0,b2=(1-al*A)/a0,a2=(1-al/A)/a0;
  let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<d.length;i++){const x=d[i],y=b0*x+b1*x1+b2*x2-b1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;d[i]=y;}}

/** Corda dedilhada (Karplus-Strong com afinação fracionária). kind: koto | shami | biwa */
export function pluck(kind,midi,seed=1){
  const K={koto:{T:2.6,s:.32,br:.55,pick:.13,dur:2.4,skin:.10,sat:0,db:-17,eq:[[210,1.2,3],[620,1.4,2.5],[2600,.9,6]]},
    shami:{T:.75,s:.16,br:.95,pick:.06,dur:.95,skin:.75,sat:2.4,db:-16,eq:[[420,1.5,3],[1350,1.2,7],[3400,1,9]]},
    biwa:{T:1.5,s:.2,br:.85,pick:.08,dur:1.7,skin:.6,sat:2,db:-15,eq:[[180,1.1,4],[700,1.2,4],[2000,1.1,7]]}}[kind];
  const f=mtof(midi),P=SR/f,r=rnd(seed*31+midi*7),n=(K.dur*SR)|0,out=new Float32Array(n);
  const T=K.T*Math.pow(2,(62-midi)/30),s=K.s*Math.min(1,P/140+.25),N=Math.max(4,Math.floor(P-s-.3)),fr=P-s-N,ap=(1-fr)/(1+fr);
  const g=Math.pow(10,-3*P/(SR*T)),L=new Float32Array(N),pk=Math.max(1,(K.pick*N)|0);
  let lp=0;const ex=new Float32Array(N);for(let i=0;i<N;i++){const u=i/N,tri=u<K.pick?u/K.pick:(1-u)/(1-K.pick);lp+=(r()-lp)*K.br;ex[i]=lp*.75+(tri*2-1)*.35;}
  let m=0;for(let i=0;i<N;i++){L[i]=ex[i]-.8*ex[(i-pk+N)%N];m+=L[i];}m/=N;for(let i=0;i<N;i++)L[i]-=m;
  let p=0,x1=0,ax=0,ay=0;
  for(let i=0;i<n;i++){const x=L[p];const y=((1-s)*x+s*x1)*g;x1=x;const a=ap*y+ax-ap*ay;ax=y;ay=a;L[p]=a;out[i]=x;if(++p>=N)p=0;}
  if(K.sat){const k=K.sat;for(let i=0;i<n;i++)out[i]=Math.tanh(out[i]*k)*.7+out[i]*.3;} // zumbido do sawari
  const S=new Snd(K.dur,seed+midi);S.d=out;
  S.noise({dur:.05,f0:kind==='koto'?2600:1500,f1:500,q:1,amp:K.skin*1.4,d:.009});if(kind!=='koto')S.tone({dur:.12,f0:310,f1:190,k:.012,amp:K.skin*.5,d:.022});
  for(const [ff,q,db] of K.eq)peakEQ(out,SR,ff,q,db);
  const fo=(n*.35)|0;for(let i=0;i<fo;i++)out[n-1-i]*=i/fo;
  return S.end(K.db,.9);
}
/** Tambores. o: odaiko, c: chu-daiko, s: shime, k: aro, x: chappa (prato), t: hyoshigi (madeira) */
export function drum(kind,seed=1){
  let S;
  const skin=(f,drop,dec,modes,nz,click,sat,dur,db)=>{S=new Snd(dur,seed*13);
    modes.forEach(([r,a],i)=>S.tone({dur,f0:f*r*(1+drop),f1:f*r,k:.045,amp:a,a:.0015,d:dec/(1+i*.75)}));
    S.noise({dur:.09,f0:S.v(1700,.15),f1:260,q:.7,type:'lp',amp:nz,d:.014}).noise({dur:.02,f0:S.v(3400,.1),q:1,amp:click,d:.004});S.sat(sat);return S.end(db,.92);};
  if(kind==='o')return skin(66,.7,.34,[[1,.62],[1.59,.6],[2.14,.5],[2.65,.34],[3.6,.24],[4.9,.12]],1.7,1,2,1.6,-13);
  if(kind==='c')return skin(108,.5,.19,[[1,.8],[1.59,.6],[2.3,.45],[3.1,.28]],1.6,1,1.8,.8,-14);
  if(kind==='s')return skin(410,.12,.045,[[1,1],[1.52,.6],[2.2,.5],[3.4,.25]],.7,1,1.4,.22,-19);
  if(kind==='k'){S=new Snd(.16,seed*5);S.modal({modes:[[S.v(820),1,.018],[S.v(1710),.8,.013],[S.v(2930),.5,.008]]}).noise({dur:.02,f0:3000,amp:.6,d:.004});return S.end(-20,.8);}
  if(kind==='t'){S=new Snd(.3,seed*5);S.modal({modes:[[S.v(1480,.01),1,.034],[2360,.7,.024],[3890,.35,.012]]}).noise({dur:.012,f0:4200,amp:.7,d:.003});return S.end(-18,.85);}
  S=new Snd(1.3,seed*5);const md=[];for(let i=0;i<16;i++)md.push([1900+i*430+S.r()*190,.5/(1+i*.12),.32/(1+i*.1)]);S.modal({modes:md}).noise({dur:1.1,f0:6500,f1:4800,q:.6,amp:.7,d:.2});return S.end(-23,.7);
}
/** Sino de templo: parciais inarmônicos com batimento lento. */
export function bell(f=110,dur=7,seed=3,db=-15){
  const S=new Snd(dur,seed,SR2);
  S.modal({beat:.9,a:.002,modes:[[f*.505,.5,dur*.42],[f,1,dur*.33],[f*1.52,.32,dur*.2],[f*2.03,.75,dur*.2],[f*2.74,.4,dur*.13],[f*3.41,.34,dur*.1],[f*4.18,.26,dur*.07],[f*5.36,.2,dur*.05],[f*6.7,.14,dur*.032],[f*8.9,.1,dur*.02]].map(([a,b,c])=>[a,b,Math.min(c,dur/4.2)])});
  S.noise({dur:.12,f0:900,f1:200,type:'lp',amp:.7,d:.025}).tone({dur:.3,f0:f*1.4,f1:f*.8,k:.03,amp:.5,d:.06});return S.end(db,.85);
}
/** Tigela de altar / sininho. */
export function chime(midi,dur=3,seed=2,db=-22){const f=mtof(midi),S=new Snd(dur,seed,SR);S.modal({beat:1.6,a:.004,modes:[[f,1,dur*.26],[f*2.71,.4,dur*.15],[f*5.12,.18,dur*.07],[f*8.2,.07,dur*.03]]});return S.end(db,.6);}

function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
  for(let len=2;len<=n;len<<=1){const h=len>>1,w=TAU/len,wr=Math.cos(w),wi=Math.sin(w);
    for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=i;k<i+h;k++){const a=k+h,xr=re[a]*cr-im[a]*ci,xi=re[a]*ci+im[a]*cr;re[a]=re[k]-xr;im[a]=im[k]-xi;re[k]+=xr;im[k]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t;}}}}
/** Conjunto sustentado em laço perfeito (espectro alargado + FFT inversa). kind: cordas | coro | canto */
export function ensemble(kind,midi){
  const n=65536,re=new Float64Array(n),im=new Float64Array(n),f0=mtof(midi),r=rnd(midi*3+kind.length*77),bin=SR2/n;
  const K={cordas:{bw:22,tilt:1.05,F:[[290,120,1.6],[560,200,1.2],[1300,500,.8],[2600,900,.5]],base:.35},
    coro:{bw:34,tilt:.9,F:[[520,110,2.4],[900,140,1.7],[2650,300,.35],[3300,400,.2]],base:.05},
    canto:{bw:16,tilt:.6,F:[[380,90,2.6],[720,110,1.6],[1650,130,.8],[2500,250,.25]],base:.06}}[kind];
  for(let h=1;f0*h<7500;h++){const fc=f0*h;let a=Math.pow(h,-K.tilt),e=K.base;for(const [f,w,g] of K.F)e+=g*Math.exp(-(((fc-f)/w)**2)*.5);a*=e;
    const bw=Math.max(bin*1.2,fc*(Math.pow(2,K.bw/1200)-1)),lo=Math.max(1,((fc-bw*3)/bin)|0),hi=((fc+bw*3)/bin)|0;
    for(let k=lo;k<=hi;k++){const x=(k*bin-fc)/bw,m=a*Math.exp(-x*x)/Math.sqrt(bw),p=r()*Math.PI;re[k]+=m*Math.cos(p);im[k]+=m*Math.sin(p);}}
  fft(re,im);let s=0;for(let i=0;i<n;i++)s+=re[i]*re[i];const g=.16/Math.sqrt(s/n+1e-12);
  const L=new Float32Array(n),R=new Float32Array(n);for(let i=0;i<n;i++){L[i]=Math.tanh(re[i]*g);R[i]=Math.tanh(im[i]*g);}return[L,R];
}
/** Faz de um trecho com sobra um laço sem emenda. */
export function loopify(d,fade){const n=d.length-fade,o=d.slice(0,n);for(let i=0;i<fade;i++){const u=i/fade;o[i]=d[i]*Math.sqrt(u)+d[n+i]*Math.sqrt(1-u);}return o;}
/** Resposta de impulso de clareira cercada de montanhas. */
export function impulse(dur,sr){const n=(dur*sr)|0,out=[];for(let c=0;c<2;c++){const d=new Float32Array(n),r=rnd(91+c*7);let lp=0,hp=0;const pre=(.016*sr)|0;
  for(let i=pre;i<n;i++){const t=(i-pre)/sr,k=Math.min(.75,.62*Math.exp(-t*2.1)+.06);lp+=(r()-lp)*k;hp+=(lp-hp)*.02;d[i]=(lp-hp)*Math.exp(-6.2*t/dur)/Math.sqrt(k)*Math.min(1,.4+t*14);}
  for(const [t,a] of [[.013,.8],[.023,-.6],[.037,.5],[.058,-.38],[.083,.3]]){const i=((t+c*.004)*sr)|0;if(i<n)d[i]+=a*1.4;}out.push(d);}return out;}
