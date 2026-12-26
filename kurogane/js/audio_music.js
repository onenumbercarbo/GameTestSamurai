// Música generativa: temas compostos, tocados por "decks" que se cruzam no compasso.
import {SR,SR2,pluck,drum,bell,chime,ensemble,mtof,rnd} from './audio_synth.js';
import {makeRng} from './util.js';

const N={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const nt=s=>{const m=/^([A-G])([b#]?)(-?\d)$/.exec(s);return m?N[m[1]]+(m[2]==='b'?-1:m[2]==='#'?1:0)+12*(+m[3]+1):null;};
/** "D4:1 A4:1.5 r:1" -> [{m,b,d}] */
const seq=s=>{let b=0;return s.trim().split(/\s+/).map(x=>{const [n,d]=x.split(':'),e={m:nt(n),b,d:+(d||1)};b+=e.d;return e;}).filter(e=>e.m!==null);};
const chord=s=>s.split(' ').map(nt);

// ---- O motivo de Kurogane: quinta que se abre, suspiro de semitom, queda até a tônica (miyako-bushi em ré) ----
const M1=seq('D4:1 A4:1.5 Bb4:.5 A4:1 G4:1 Eb4:1 D4:2');
const M2=seq('D4:1 A4:1.5 Bb4:.5 D5:1 C5:.5 Bb4:.5 A4:3');
const B1=seq('Bb4:1.5 A4:.5 G4:1 A4:1 Eb4:3.5 r:.5'),B2=seq('G4:1 A4:1 Bb4:1.5 A4:.5 D5:3.5 r:.5');
const B3=seq('Eb5:1.5 D5:.5 Bb4:1 A4:1 G4:1 A4:1 Bb4:2'),B4=seq('A4:1 G4:.5 Eb4:.5 D4:5 r:1');
const V1=seq('D4:1 A4:1.5 B4:.5 A4:1 G4:1 E4:1 D4:2'),V2=seq('D4:1 A4:1.5 B4:.5 D5:1 E5:.5 D5:.5 A4:3'),V3=seq('B4:1 D5:1 E5:1.5 D5:.5 B4:1 A4:1 B4:2'),V4=seq('A4:1 G4:.5 E4:.5 D4:5 r:1');// luz: escala yo
const H1=seq('D4:1 A4:1.5 Bb4:.5 A4:1 F4:1 E4:1 D4:2'),H2=seq('F4:1 A4:1 Bb4:1.5 A4:.5 D5:3 r:1');// repouso: hirajoshi
const SC={insen:[0,1,5,7,10],miyako:[0,1,5,7,8],hira:[0,2,3,7,8],yo:[0,2,5,7,9]};

/** Banco de amostras: gera sob demanda, guarda e reaproveita. */
export class Bank{
  constructor(ctx){this.ctx=ctx;this.m=new Map();}
  // antes do primeiro toque ainda não há contexto: as amostras ficam prontas em bruto e viram AudioBuffer ao serem usadas
  get(key,make,sr=SR){let b=this.m.get(key);if(!b||b.raw){const d=b?b.raw:make();if(!this.ctx){if(!b)this.m.set(key,{raw:d});return null;}const ch=Array.isArray(d)?d:[d];b=this.ctx.createBuffer(ch.length,ch[0].length,sr);ch.forEach((c,i)=>b.getChannelData(i).set(c));this.m.set(key,b);}return b;}
  has(k){return this.m.has(k);}
  // se a variação pedida ainda não existe mas outra sim, usa a outra: nada de sintetizar no meio da luta
  alt(p,v,n){if(this.m.has(p+v))return v;for(let i=0;i<n;i++)if(this.m.has(p+i))return i;return v;}
  pluck(k,m,v,exact){if(!exact)v=this.alt(k+m+'_',v,2);return this.get(k+m+'_'+v,()=>pluck(k,m,v+1));}
  drum(k,v,exact){if(!exact)v=this.alt('d'+k,v,3);return this.get('d'+k+v,()=>drum(k,v+1));}
  pad(k,m){return this.get('p'+k+m,()=>ensemble(k,m),SR2);}
  bell(){return this.get('bell',()=>bell(73.4,8,5,-17),SR2);}
  rin(m){return this.get('rin'+m,()=>chime(m));}
  noise(){return this.get('noise',()=>{const d=new Float32Array(SR*2),r=rnd(5);for(let i=0;i<d.length;i++)d[i]=r();return d;});}
}
const DR={O:['o',1],o:['o',.55],C:['c',1],c:['c',.55],S:['s',1],s:['s',.45],K:['k',1],k:['k',.5],X:['x',.8],x:['x',.4]};
const STRIP={koto:[-.22,.34,1],shami:[.28,.2,.9],biwa:[-.1,.22,1],drum:[0,.2,1],shime:[.34,.16,1],aro:[-.38,.2,1],pad:[0,.22,1],coro:[0,.42,1],shaku:[.12,.5,1],sino:[-.08,.5,1]};

export class Deck{
  constructor(E,name,t0,o={}){
    this.E=E;this.ctx=E.ctx;this.B=E.bank;this.name=name;this.T=TRACKS[name];this.next=t0;this.t0=t0;this.n=o.bar||0;this.q=[];this.stopAt=Infinity;this.dead=false;this.strips={};
    const bl=name.startsWith('boss')?E.bell||0:0;this.bl=bl;this.tr=(this.T.tr||0)-(bl>=8?3:bl>=6?2:bl>=3?1:0);this.beat=60/(this.T.bpm*(1+.006*bl));this.len=this.beat*4;this.rng=makeRng('m'+name+(o.seed??((Math.random()*1e6)|0)));this.mem={};
    this.out=this.ctx.createGain();this.out.gain.value=0;this.out.connect(E.musicIn);
    this.send=this.ctx.createGain();this.send.gain.value=0;this.send.connect(E.revIn);
    const f=o.fade??this.T.fade??.05;for(const g of [this.out.gain,this.send.gain]){g.setValueAtTime(0,Math.max(0,t0-.001));g.linearRampToValueAtTime(this.T.vol,t0+f);}
  }
  strip(k){let s=this.strips[k];if(!s){const [p,r,g]=STRIP[k],c=this.ctx;s=this.strips[k]=c.createGain();s.gain.value=g*(this.T.mix?.[k]??1);let o=s;if(p&&c.createStereoPanner){o=c.createStereoPanner();o.pan.value=p;s.connect(o);}o.connect(this.out);const w=c.createGain();w.gain.value=r;s.connect(w);w.connect(this.send);}return s;}
  hit(buf,strip,t,g,rate=1){const c=this.ctx,s=c.createBufferSource(),v=c.createGain();s.buffer=buf;s.playbackRate.value=rate;v.gain.value=g;s.connect(v);v.connect(this.strip(strip));s.start(t);s.onended=()=>{v.disconnect();};return s;}
  // ---- instrumentos (t absoluto) ----
  pl(k,strip,t,m,v,o){m+=this.tr;const r=1+(this.rng.next()-.5)*.0024,s=this.hit(this.B.pluck(k,m,this.rng.chance(.5)?1:0),strip,t,v*(k==='shami'?.5:k==='koto'?.62:.6),r);
    if(o?.bend){s.playbackRate.setValueAtTime(r*Math.pow(2,o.bend/12),t);s.playbackRate.setTargetAtTime(r,t+(o.bt??.07),.03);}}
  koto(t,m,v=.7,o){this.pl('koto','koto',t,m,v,o);}
  shami(t,m,v=.7,o){this.pl('shami','shami',t,m,v,o);}
  biwa(t,m,v=.7,o){this.pl('biwa','biwa',t,m,v,o);}
  dr(t,c,v=1){const [k,a]=DR[c],vr=(this.rng.next()*3)|0;this.hit(this.B.drum(k,vr),k==='s'?'shime':k==='k'?'aro':'drum',t,a*v*({o:.95,c:.7,s:.42,k:.4,x:.5}[k]),1+(this.rng.next()-.5)*.03);}
  bell(t,v=.6,r=1){r*=Math.pow(2,(this.tr-(this.T.tr||0))/12);this.hit(this.B.bell(),'sino',t,v,r);}
  rin(t,m=86,v=.4){this.hit(this.B.rin(m),'sino',t,v);}
  pad(t,d,m,v=.5,o={}){m+=this.tr;const k=o.kind||'cordas',base=k==='canto'?38:m<46?38:m<58?50:m<70?62:74,c=this.ctx,s=c.createBufferSource(),g=c.createGain();
    s.buffer=this.B.pad(k,base);s.loop=true;s.playbackRate.value=Math.pow(2,(m-base)/12);const a=o.a??Math.min(1.2,d*.35),r=o.r??Math.min(1.8,d*.5),L=v*.5;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(L,t+a);g.gain.setValueAtTime(L,t+Math.max(a,d));g.gain.setTargetAtTime(0,t+Math.max(a,d),r/3.5);
    s.connect(g);g.connect(this.strip(k==='cordas'?'pad':'coro'));s.start(t,(this.rng.next()*2.9));s.stop(t+Math.max(a,d)+r*1.6);s.onended=()=>g.disconnect();}
  // shakuhachi: uma voz contínua com sopro, vibrato que cresce e portamento
  sh(){if(this.fl)return this.fl;const c=this.ctx,o=c.createOscillator(),w=c.createPeriodicWave(new Float32Array(9),new Float32Array([0,1,.3,.22,.07,.05,.025,.012,.006]));o.setPeriodicWave(w);
    const g=c.createGain(),lf=c.createOscillator(),ld=c.createGain(),n=c.createBufferSource(),bp=c.createBiquadFilter(),ng=c.createGain(),lp=c.createBiquadFilter();
    g.gain.value=0;ng.gain.value=0;ld.gain.value=0;lf.frequency.value=5.1;lf.connect(ld);ld.connect(o.detune);bp.type='bandpass';bp.Q.value=1.6;n.buffer=this.B.noise();n.loop=true;lp.type='lowpass';lp.frequency.value=2600;lp.Q.value=.3;
    o.connect(lp);lp.connect(g);n.connect(bp);bp.connect(ng);const s=this.strip('shaku');g.connect(s);ng.connect(s);const t=Math.max(c.currentTime,this.t0);o.start(t);lf.start(t);n.start(t);
    return this.fl={o,g,ng,ld,bp,lp,lf,n,last:0,end:0};}
  shaku(t,m,d,v=.6,o={}){const F=this.sh();m+=this.tr;const f=mtof(m),leg=t-F.end<.09&&F.last,A=v*.34,p=F.o.frequency,at=o.a??(d<.4?.03:.075);
    if(leg)p.setTargetAtTime(f,t,Math.abs(F.last-m)>4?.028:.045);else{p.cancelScheduledValues(t);p.setValueAtTime(f*(o.scoop??.955),t);p.setTargetAtTime(f,t+.02,.05);}
    F.bp.frequency.setTargetAtTime(Math.min(6000,f*2.6),t,.03);F.lp.frequency.setTargetAtTime(1300+v*2600,t,.05);
    const g=F.g.gain,n=F.ng.gain;if(leg){g.setTargetAtTime(A*.62,t-.03,.012);g.setTargetAtTime(A,t+.03,at);}else g.setTargetAtTime(A,t+.015,at);
    n.setTargetAtTime(A*(leg?.55:1.5),t-(leg?.02:0),.01);n.setTargetAtTime(A*.3,t+.06,.07);
    F.ld.gain.cancelScheduledValues(t);F.ld.gain.setTargetAtTime(2,t,.03);if(d>.55){F.ld.gain.setTargetAtTime(20+v*14,t+.3,.35);F.lf.frequency.setTargetAtTime(4.6+v*1.1,t+.3,.4);g.setTargetAtTime(A*.8,t+d*.45,d*.3);}
    const e=t+d;if(!o.tie){if(d>1.2&&o.fall!==0)p.setTargetAtTime(f*.985,e-.12,.08);g.setTargetAtTime(0,e-.05,.07);n.setTargetAtTime(0,e-.02,.09);}F.last=m;F.end=e;}
  // ---- partitura ----
  at(b,f,min=0){this.q.push({t:this.next+b*this.beat,f,min});}
  // toca uma frase de 2 compassos: só os eventos que começam neste compasso
  mel(ph,half,f,o={}){for(const e of ph){const b=e.b-half*4;if(b>=0&&b<4)this.at(b+(o.off||0),t=>f(t,e.m+(o.tr||0),e.d*this.beat,e),o.min||0);}}
  flute(ph,half,v=.6,o={}){this.mel(ph,half,(t,m,d,e)=>{const last=ph[ph.length-1]===e;this.shaku(t,m,d*(last?.96:1),v*(.92+.16*this.rng.next()),{tie:!last&&d<2.2*this.beat});},o);}
  pat(s,v=1,min=0){const n=s.replace(/\s/g,'');const st=4/n.length;for(let i=0;i<n.length;i++){const c=n[i];if(c!=='.')this.at(i*st,t=>this.dr(t+this.rng.next()*.005,c,v*(.9+.2*this.rng.next())),min);}}
  riff(s,fn,v=.6,min=0){const a=s.trim().split(/\s+/),st=4/a.length;a.forEach((x,i)=>{const acc=x.endsWith('!'),m=nt(acc?x.slice(0,-1):x);if(m!==null)this.at(i*st,t=>fn.call(this,t,m,v*(acc?1.3:.85+.15*this.rng.next())),min);});}
  hold(ms,v=.4,o={}){const b=o.b||0,d=(o.beats||4)*this.beat;for(const m of ms)this.at(b,t=>this.pad(t,d,m,v,o),o.min||0);}
  pick(key,arr){const l=this.mem[key];let i;do i=this.rng.int(0,arr.length-1);while(arr.length>1&&i===l);this.mem[key]=i;return arr[i];}
  pump(until,now){
    if(this.dead)return;
    // se a aba travou, a música espera em vez de despejar notas atrasadas
    const first=this.q.length?this.q[0].t:this.next;if(first<now-.1){const s=now+.06-first;for(const e of this.q)e.t+=s;this.next+=s;}
    while(this.next<until&&this.next<this.stopAt){try{this.T.bar(this,this.n);}catch(e){console.error('música',this.name,e);}this.n++;this.next+=this.len;this.q.sort((a,b)=>a.t-b.t);}
    let k=0;while(k<this.q.length&&this.q[k].t<until){const e=this.q[k++];if(e.t<this.stopAt-.01&&this.E.level>=e.min){try{e.f(Math.max(e.t,now));}catch(x){console.error('nota',x);}}}
    if(k)this.q.splice(0,k);
  }
  // próximo ponto de corte: o compasso, ou o tempo se o compasso estiver longe
  cut(now,maxWait){if(this.t0>now)return now+.03;const bar=[this.next-2*this.len,this.next-this.len,this.next].find(x=>x>=now+.04);if(bar!==undefined&&bar-now<=maxWait)return bar;const k=Math.ceil((now+.04-(this.next-this.len))/this.beat);return this.next-this.len+k*this.beat;}
  stop(t,tail){if(this.stopAt<=t)return;this.stopAt=t;this.killAt=t+tail*1.6+.4;for(const g of [this.out.gain,this.send.gain]){g.cancelScheduledValues(t);const now=this.ctx.currentTime;if(this.t0>now)g.setValueAtTime(0,now);else g.setTargetAtTime(0,t,tail/3.5);}}
  dispose(){if(this.dead)return;this.dead=true;this.q.length=0;if(this.fl)for(const k of ['o','lf','n'])try{this.fl[k].stop();}catch(e){}this.out.disconnect();this.send.disconnect();for(const k in this.strips)this.strips[k].disconnect();}
}

// arpejo de koto: grave, quinta e subida pela escala, com respiro
const arp=(D,ms,v,shape)=>{const p=D.pick('arp',shape||['0.1.2.3.','0..12.3.','0.12..3.','01.2..3.']);const n=p.length;for(let i=0;i<n;i++)if(p[i]!=='.'){const j=+p[i];D.at(i*4/n+(D.rng.next()*.012),t=>D.koto(t,ms[j%ms.length]+12*((j/ms.length)|0),v*(j?.8:1)));}};
// ornamento livre: 3 a 5 notas vizinhas na escala
const wander=(D,sc,lo,b,v,fn)=>{const S=SC[sc];let i=D.mem.w??5;const n=D.rng.int(3,5),st=D.pick('ws',[.5,.5,.75,.25]);for(let k=0;k<n;k++){i=Math.max(2,Math.min(12,i+D.pick('wd',[-1,1,-2,1,-1,2])));const m=lo+S[i%5]+12*((i/5)|0),x=b+k*st*(k===n-1?1.4:1);if(x<4)D.at(x,t=>fn(t,m,v*(k?.8:1),k===n-1&&D.rng.chance(.4)));}D.mem.w=i;};

// a Badalada escurece a luta: tom mais grave e andamento um pouco maior; do 2 em diante um sino insiste, do 5 em diante
// o canto grave entra, do 8 em diante o coro se fecha em semitom, e no 10 o sino toca rachado
function color(D,k,s,h){const b=D.bl;if(!b)return;
  if(b>=2&&k%4===2)D.at(2,t=>D.bell(t,.3+.03*b));if(b>=5&&!h)D.hold(chord('D2'),.3+.04*b,{kind:'canto',beats:8,a:.8,r:1});
  if(b>=8&&k%4===0)D.hold(chord('A3 Bb3'),.3,{kind:'coro',beats:6,a:1.8,r:1.2});if(b>=10&&h)D.at(3.5,t=>{D.hit(D.B.rin(81),'sino',t,.3,.943);D.hit(D.B.rin(81),'sino',t+.03,.24,1.0);});}
export const TRACKS={
  titulo:{bpm:64,vol:1.1,fade:1.2,bar(D,n){
    const k=n<2?-1:(n-2)%20,s=k>>1,h=k&1;
    if(n===0){D.at(0,t=>D.bell(t,.55));D.at(0,t=>D.dr(t,'O',.7));}
    const H=['D2 A2 D3','G2 D3 Bb3','D2 A2 D3','D2 A2 Eb4','Eb2 Bb2 G3','C2 G2 Eb3','G2 Bb2 D3','D2 A2 D3','Eb2 Bb2 G3','G2 D3 Bb3','A2 Eb3 G3','D2 A2 D3'];
    const ch=k<0?chord('D2 A2'):k<12?chord(H[k]):k<16?chord(H[k-12]):chord('D2 A2');D.hold(ch,k>=8&&k<12?.5:.36,{a:1.1,r:2});
    if(k<0){if(n===1)D.riff('. . . . D5 A4 G4 Eb4',D.koto,.4);return;}
    const cc=ch.map(m=>m<48?m+12:m);if(k<16)arp(D,[...cc,cc[0]+12],.42);
    if(s<6)D.flute([M1,M2,B1,B2,B3,B4][s],h,.62);
    if(k>=8&&k<12){D.hold([ch[1]+12,ch[2]+(ch[2]<57?12:0)],.36,{kind:'coro',a:.9,r:1.8});D.pat(h?'o...o.o.':'O...o...',.6);}else if(!(k&1))D.pat('o.......',.55);
    if(s===6||s===7)D.mel(s===6?M1:M2,h,(t,m,d)=>{D.koto(t,m+12,.62,{bend:d>1?.6:0});D.koto(t+.012,m,.4);});
    if(s>=8){if(!h)D.at(0,t=>D.rin(t,81,.3));wander(D,'miyako',62,1,.4,(t,m,v,b)=>D.koto(t,m,v,b?{bend:-1}:0));}
    if(k===0||k===12)D.at(0,t=>D.bell(t,.4));
  }},
  santuario:{bpm:56,vol:1.4,mix:{koto:1.25},fade:2.2,bar(D,n){
    const k=n%16,s=k>>1,h=k&1;const R=['D2 A2 F3','Bb1 F2 D3','D2 A2 E3','A1 E2 A2'][(k>>1)%4];if(!h)D.hold(chord(R),.3,{beats:8,a:2.4,r:3});
    if(s===0||s===4)D.mel(H1,h,(t,m,d)=>D.koto(t,m+(s?12:0),.55,{bend:d>1.4?.5:0}));
    else if(s===2)D.flute(H1,h,.42);else if(s===3)D.flute(H2,h,.42);
    else if(s===6)D.mel(H2,h,(t,m)=>{D.koto(t,m,.5);});
    else if(D.rng.chance(.75))wander(D,'hira',62,D.pick('wb',[0,.5,1,2]),.42,(t,m,v,b)=>D.koto(t,m,v,b?{bend:1,bt:.05}:0));
    if(!h)D.at(0,t=>D.koto(t,chord(R)[0]+12,.5));else if(D.rng.chance(.6))D.at(2,t=>D.koto(t,chord(R)[1]+12,.34));
    if(k===0)D.at(0,t=>D.bell(t,.32));if(k===7||k===13)D.at(2,t=>D.rin(t,D.pick('r',[86,81,93]),.3));
  }},
  // a casa: ruína é koto sozinho em hirajoshi; cada obra acrescenta uma voz e a escala clareia para yo
  casa:{bpm:74,vol:1.55,fade:2,mix:{koto:1.2,drum:.6,shami:.8},bar(D,n){
    const c=D.E.casa||{casa:0,forja:0,dojo:0},sum=c.casa+c.forja+c.dojo,k=n%16,s=k>>1,h=k&1,lit=sum>0;
    const R=chord(lit?['D2 A2 D3','G2 D3 B3','E2 B2 G3','A2 E3 A3','D2 A2 D3','G2 D3 B3','A2 E3 G3','D2 A2 D3'][s]:['D2 A2 F3','Bb1 F2 D3','D2 A2 E3','A1 E2 A2'][s%4]);
    if(!h)D.hold(R,.24+c.casa*.05,{beats:8,a:2.2,r:2.8});
    const P=lit?[V1,V2,V3,V4]:[H1,null,H2,null],ph=P[s%4],o=s>=4&&lit?12:0;
    if(ph&&(s<4||!lit||sum<3))D.mel(ph,h,(t,m,d)=>D.koto(t,m+o,.56,{bend:d>1.4?(lit?1:.5):0}));
    else if(ph&&sum>=3)D.flute(ph,h,.44);else if(!lit&&D.rng.chance(.5))wander(D,'hira',62,1,.36,(t,m,v)=>D.koto(t,m,v));
    if(c.casa&&!(s<4&&!h&&sum<3)){const a=R.map(m=>m<50?m+12:m);arp(D,[...a,a[0]+12],.3+.03*c.casa);}else if(!h)D.at(0,t=>D.koto(t,R[0]+12,.42));
    if(c.dojo){D.pat(h?'o.....o.':'o.......',.42+.08*c.dojo);if(c.dojo>1)D.pat(h?'..c...c.':'....c...',.34);if(c.dojo>2&&s>=4)D.pat('s.ss..s.',.45);}
    if(c.forja&&(h||c.forja>1))D.pat(c.forja>2?'..k..k..':'....k...',.5);// eco do martelo no compasso
    if(sum>=5&&s>=2&&s<6)D.riff(h?'. D4 . B3 . A3 . .':'. A3 . . B3 . . D4',D.shami,.3);
    if(sum>=7&&s>=4)D.hold([R[1]+12,R[2]+(R[2]<56?12:0)],.26,{kind:'coro',a:.8,r:1.6});
    if(k===0)D.at(0,t=>D.bell(t,.24));if(k===7||k===15)D.at(3,t=>D.rin(t,81,.2));
  }},
  exploracao:{bpm:70,vol:1.15,mix:{drum:.75,koto:1.3},fade:1.6,bar(D,n){
    const k=n%24,s=k>>1,h=k&1;const R=['D2 A2 D3','D2 A2 Eb3','G2 D3 G3','D2 A2 C3','C2 G2 Eb3','D2 A2 D3'][s%6];
    if(!h)D.hold(chord(R),.33,{beats:8,a:2.6,r:3});
    const ph=D.mem.ph;if(!h)D.mem.ph=s%3===0?'koto':s===4?'m1':s===5?'m2':s===10?'b':D.pick('phx',['silencio','koto','biwa','koto']);const p=D.mem.ph;
    if(p==='koto'){wander(D,'insen',62,h?D.pick('b1',[0,1]):D.pick('b0',[.5,1,1.5]),.52,(t,m,v,b)=>D.koto(t,m,v,b?{bend:-1,bt:.12}:0));}
    else if(p==='biwa')D.riff(h?'. . . . A2 . . .':'D3 . . Eb3 D3 . . .',D.biwa,.5);
    else if(p==='m1')D.flute(M1,h,.46);else if(p==='m2')D.flute(M2,h,.46);else if(p==='b')D.flute(B1,h,.42);
    if(!h)D.at(0,t=>D.koto(t,chord(R)[0]+12,.5));if(p!=='silencio')D.at(2.5,t=>D.koto(t,chord(R)[1]+12,.3));
    if(k%4===0)D.pat('o.....o.........',.5);if(k%8===5)D.at(3,t=>D.rin(t,81,.22));
    // tensão sobe: pulso de tambor e tremolo grave
    D.pat(h?'o..o....o..oo...':'o..o....o.......',.55,.3);D.pat('..k...k...k...kk',.5,.45);D.riff('D2 D2 D2 D2 D2 D2 Eb2 D2',(t,m,v)=>D.pad(t,.12,m+12,v,{a:.02,r:.2}),.42,.4);
  }},
  combate:{bpm:116,vol:.74,fade:.03,mix:{drum:.55,aro:.8,shami:1.25,shaku:1.25,pad:1.1},bar(D,n){
    const k=n%16,q=k>>2,f=k%4===3;
    if(n===0){D.at(0,t=>{D.dr(t,'O',1.15);D.dr(t,'X',.6);});}
    const od=f?'O..o..O.o.ooO.OO':D.pick('od',['O.....o.O...o...','O..o..O...o.o...','O.....O.o..o..o.']);D.pat(od,1);
    D.pat(f?'..c.cc.c.cccCCCC':D.pick('cd',['..c...c...c.c.c.','..c..c..c...c.cc','....c..c..c.c...']),.95,.2);
    D.pat(f?'SssSssSsSsSsSSSS':'S.ssS.ssS.ssS.ss',.8,.42);D.pat(k&1?'....K.......K.k.':'....K..k....K...',.8);
    const g=q===2?1:0;const rf=['D3! . D3 Eb3 . D3 . A2 D3! . G3 . Eb3 . D3 .','D3! . D3 Eb3 . D3 . G3 A3! . G3 . Eb3 . D3 C3','Eb3! . Eb3 G3 . Eb3 . Bb2 Eb3! . Bb3 . A3 . G3 Eb3','D3! D3 . D3 Eb3 . G3 . A3! . Bb3 A3 G3 Eb3 D3 .'];
    D.riff(g?rf[2]:f?rf[3]:rf[k&1],D.shami,.6);
    const lo=g?'Eb2':q===3&&k&1?'G2':'D2';D.riff(`${lo}! . ${lo} . ${lo} ${lo} . ${lo}`,(t,m,v)=>{D.pad(t,.13,m,v,{a:.015,r:.22});D.pad(t,.13,m+12,v*.8,{a:.015,r:.2});},.8);
    if(k%4===0)D.hold(g?chord('Eb3 Bb3'):chord('D3 A3'),.34,{beats:15,a:.8,r:.8});
    if(q===1||q===3)D.mel(q===1?M1:M2,(k>>0)&1,(t,m,d)=>{D.shaku(t,m+(q===3?12:0)-(m>74?12:0),d*.9,.78,{a:.03});},{min:.5});
    if(q===2&&k%4<2)D.mel(B3,k&1,(t,m,d)=>{D.pad(t,d*.8,m-12,.5,{a:.05,r:.3});D.shami(t,m,.6);},{min:.35});
    if(k%8===0)D.at(0,t=>D.dr(t,'X',.7),.6);D.hold(g?chord('Eb3 G3'):chord('D3 Eb4'),.3,{kind:'coro',a:.3,r:.6,beats:3,min:.72});
  }},
  boss:{bpm:96,vol:.78,fade:.03,mix:{drum:.55,pad:1.2,coro:1.5,shaku:1.2,shami:1.1},bar(D,n){
    const k=n<2?-1:(n-2)%22,s=k>>1,h=k&1;
    if(k<0){D.pat(n?'O...O...O.o.oooo':'O.......O.......',1.1);if(!n){D.at(0,t=>{D.bell(t,.85);D.dr(t,'X',.9);});D.hold(chord('D2 A2'),.5,{kind:'canto',beats:8,a:1.5});}return;}
    color(D,k,s,h);const C=k>=16&&k<20;const H=['D2 A2 D3','G2 D3 Bb3','D2 A2 D3','D2 A2 Eb3','Eb2 Bb2 G3','C2 G2 Eb3','G2 Bb2 D3','D2 A2 D3','Eb2 Bb2 G3','G2 D3 Bb3','A2 Eb3 G3','D2 A2 D3'];
    const ch=C||k>=20?chord('D2 A2'):chord(H[k<4?k:k<16?(k<12?k:k-12):0]);
    // tambores: odaiko conduz, chu e shime entram com a intensidade
    D.pat(C?'O.......o.......':h?'O..o..O.O..oO.oo':'O...o.O.O...o.o.',1.1);if(!C){D.pat(h?'..cc..c...cc.CCC':'..c...c...cc..c.',.9,.15);D.pat('S.s.S.s.S.s.S.ss',.8,.5);}D.pat('....K.......K...',.8);
    if(k%4===0)D.at(0,t=>D.dr(t,'X',.85));if(k===0||k===8||k===16)D.at(0,t=>D.bell(t,.6));
    D.hold(ch,C?.3:.52,{a:.25,r:.8});if(C)D.hold(chord('D2'),.7,{kind:'canto',a:.3,r:.7});
    const lo=ch[0];D.riff('1 . 1 1 . 1 1 .'.replace(/1/g,'D2'),(t,m,v)=>D.pad(t,.16,lo+(lo<38?12:0),v,{a:.02,r:.2}),.75);
    const big=(ph,min=0)=>D.mel(ph,h,(t,m,d)=>{D.pad(t,d*.92,m-12,.62,{a:.09,r:.5});D.pad(t,d*.92,m,.62,{kind:'coro',a:.12,r:.6});D.pad(t,d*.92,m-(m>69?12:0),.4,{a:.09,r:.5});},{min});
    if(k<4)big(s?M2:M1);else if(k<8)D.mel(s===2?M1:M2,h,(t,m,d)=>{D.shaku(t,m+12-(m>70?12:0),d*.93,.8,{a:.035});D.biwa(t,m-12,.7);});else if(k<16)big([B1,B2,B3,B4][s-4]);
    if(k<16)D.riff(ch[0]===39?'Eb3! . Eb3 Bb3 . Eb3 G3 . Eb3! . Eb3 Bb3 . G3 Eb3 .':ch[0]===43?'G3! . G3 Bb3 . G3 D3 . G3! . A3 Bb3 . A3 G3 .':'D3! . D3 A3 . D3 Eb3 . D3! . D3 A3 . G3 Eb3 .',D.shami,.5,k<8?.1:0);
    if(C)D.riff(h?'A3! . Bb3 A3 G3 . Eb3 . D3! . . . D3 D3 D3 D3':'D3! . . D3 A3 . Bb3 A3 G3! . Eb3 . D3 . . .',D.biwa,.85);
    if(k>=20){D.pat(h?'CCCCCCCCOOOOOOOO':'c.c.c.c.cccccccc',.9);D.hold(chord('A3 Eb4'),.5,{kind:'coro',a:1.6,r:.3});}
  }},
  boss2:{bpm:138,vol:.72,fade:.02,tr:2,mix:{drum:.48,shami:1.25,coro:1.5,pad:1.15},bar(D,n){
    const k=n%24,q=k>>2,h=k&1,f=k%4===3;if(n===0)D.at(0,t=>{D.dr(t,'O',1.2);D.dr(t,'X',1);D.bell(t,.7,1.122);});
    D.pat(f?'O.OoO.Oo..o.O.OO':h?'O..o..O.O..o..O.':'O..o..O.oo.o..O.',1.05);D.pat(f?'ccCccCccCccCCCCC':'..c..c..c..c..cc',.85);D.pat('SssSssSsSssSssSs',.8,.12);D.pat('....K..K....K.K.',.75);if(k%4===0)D.at(0,t=>D.dr(t,'X',.8));
    color(D,k,q,h);const R=[38,38,39,38,43,39][q],c=[R,R+7];D.hold(c,.46,{a:.08,r:.3});
    D.riff('D2! . D2 D2! . D2 D2! . D2 D2! . D2 D2! . D2 .',(t,m,v)=>D.pad(t,.08,R+12,v,{a:.012,r:.14}),.62);
    const pd=R===39?'Eb3! Eb3 G3 Eb3! Bb3 G3 Eb3! Eb3 Bb3! A3 G3 A3! G3 Eb3 D3! Eb3':R===43?'G3! G3 A3 G3! Bb3 A3 G3! D3 G3! Bb3 A3 Bb3! A3 G3 Eb3! D3':h?'D3! D3 Eb3 D3! A3 G3 Eb3! D3 D3! D3 A3 Bb3! A3 G3 Eb3! D3':'D3! D3 Eb3 D3! G3 Eb3 D3! C3 D3! D3 Eb3 D3! A3 G3 Eb3! D3';D.riff(pd,D.shami,.62);
    const mel=[M1,M2,B1,M1,B3,B4][q];if(k%4<2||q===4)D.mel(q===4&&k%4>=2?B2:mel,h,(t,m,d)=>{D.pad(t,d*.85,m,.6,{kind:'coro',a:.05,r:.35});D.pad(t,d*.85,m-12,.55,{a:.05,r:.3});if(q&1)D.shaku(t,m+(m<68?12:0),d*.9,.82,{a:.025});});
    else D.hold([R+24,R+25],.38,{kind:'coro',a:.03,r:.4,beats:1,b:0});
  }},
  vitoria:{bpm:76,vol:.95,fade:.4,mix:{drum:.65},bar(D,n){
    const k=n<8?n:8+(n-8)%16,s=k>>1,h=k&1;const H=['D2 A2 D3','G2 D3 B3','D2 A2 D3','A2 E3 A3','G2 D3 B3','E2 B2 G3','G2 D3 A3','D2 A2 D3'];const ch=chord(H[k%8]);
    const big=k<8;D.hold(ch,big?.5:.32,{a:big?.4:1.2,r:1.8});if(big)D.hold([ch[1]+12,ch[2]+12],.34,{kind:'coro',a:.6,r:1.4});
    if(n===0)D.at(0,t=>{D.bell(t,.6);D.dr(t,'X',.7);});if(big)D.pat(h?'O...o.o.O.o.oooo':'O.....o.O.......',.8);else if(!h)D.pat('o.......',.4);
    const ph=[V1,V2,V3,V4][s%4];if(big||s===6||s===7)D.flute(ph,h,big?.7:.45);if(big||s===4||s===5)D.mel(ph,h,(t,m)=>{D.koto(t,m+12,.5);if(big)D.koto(t+.02,m,.4);});
    const c=ch.map(m=>m<50?m+12:m);if(big||h)arp(D,[...c,c[0]+12],.42);if(!big&&s>=8)wander(D,'yo',62,1,.4,(t,m,v)=>D.koto(t,m,v));if(k===8)D.at(0,t=>D.bell(t,.4));
  }},
  morte:{bpm:48,vol:1.15,fade:.3,bar(D,n){
    if(n===0){D.at(0,t=>{D.bell(t,.6);D.dr(t,'O',.9);});}
    if(n%2===0)D.hold(chord('D2 A2'),n<6?.42:.3,{beats:8,a:2,r:3});if(n%4===0)D.hold(chord('D2'),.42,{kind:'canto',beats:14,a:3,r:3});
    const L=[seq('r:1 A4:1.5 Bb4:.5 A4:4 r:1'),seq('G4:1.5 Eb4:1.5 D4:4.5 r:.5')];const k=n%12;
    if(k<4)D.flute(L[k>>1],k&1,.5);else if(k>=8)D.riff(k&1?'. . Eb4 . D4 . . .':'D4 . . A4 . . . .',D.koto,.42);
    if(n>0&&k===6)D.at(0,t=>D.bell(t,.35));if(k&1)D.pat('o...............',.35);
  }},
};
TRACKS.boss3={...TRACKS.boss2,bpm:150,tr:4,vol:.7,mix:{...TRACKS.boss2.mix,coro:1.9}};// terceira fase: O Sino Partido
/** Amostras que valem a pena deixar prontas antes da batalha. */
export function warmList(B){
  const l=[];for(const k of 'oscktx')for(let v=0;v<3;v++)l.push(()=>B.drum(k,v,1));
  for(const [k,ms] of [['canto',[38]],['cordas',[38,50,62,74]],['coro',[50,62,74]]])for(const m of ms)l.push(()=>B.pad(k,m));
  const sh=[45,46,48,50,51,55,57,58];for(const m of sh)l.push(()=>B.pluck('shami',m,0,1));for(const m of [47,48,50,52,53,57,59,60])l.push(()=>B.pluck('shami',m,0,1));
  for(const m of [38,43,45,46,50,51,52,53,55,57,58,59,62,63,64,65,67,69,70,71,72,74,75,76,77,79,81,82,86])l.push(()=>B.pluck('koto',m,0,1));for(const m of [45,50,51,55,57,58])l.push(()=>B.pluck('biwa',m,0,1));l.push(()=>B.bell(),()=>B.noise(),()=>B.rin(81),()=>B.rin(86));for(const m of [69,62,67,74])l.push(()=>B.pluck('koto',m,1,1));return l;
}
