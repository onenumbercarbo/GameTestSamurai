// Fundamentos da interface: criação de elementos, texturas de papel e pincel, navegação por foco.
import {makeRng} from './util.js';
import {icon} from './icons.js';
export const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;for(const k of kids)if(k!=null&&k!==false)e.append(k.nodeType?k:document.createTextNode(String(k)));return e;};
export const btn=(cls,fn,...kids)=>{const b=el('button',cls,...kids);b.type='button';if(fn)b.addEventListener('click',fn);return b;};
export const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const fmtTime=s=>{s=Math.max(0,Math.floor(s||0));const h=s/3600|0,m=(s/60|0)%60,q=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${q}`:`${m}:${q}`;};
export const fmtDist=d=>d<1?'aqui':d<1.5?'1 metro':`${Math.round(d)} metros`;
export function textures(){
  const r=makeRng(77),mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return`url(${c.toDataURL()})`;};const st=document.documentElement.style;
  // fundo dos painéis: pinceladas largas na diagonal, quase no mesmo tom (repete sem emenda)
  st.setProperty('--washi',mk(512,512,(x,w,h)=>{x.fillStyle='#14201f';x.fillRect(0,0,w,h);for(let i=0;i<46;i++){const X=r.range(0,w),Y=r.range(0,h),l=r.range(120,330),q=r.range(14,58),k=r.chance(.55),al=r.range(.025,.075);const f=Array.from({length:7},()=>r.range(0,.28));for(const dx of[-w,0,w])for(const dy of[-h,0,h]){x.save();x.translate(X+dx,Y+dy);x.rotate(-.42);x.fillStyle=k?`rgba(148,178,164,${al})`:`rgba(2,8,8,${al*2.6})`;x.beginPath();x.moveTo(0,0);x.lineTo(l,0);f.forEach((v,j)=>x.lineTo(l*(1-(j%2?v:v*.3)),q*(j+1)/8));x.lineTo(l*.96,q);x.lineTo(l*.03,q*.94);x.fill();x.restore();}}}));
  // pincelada horizontal (máscara)
  st.setProperty('--brush',mk(480,72,(x,w,h)=>{for(let j=0;j<58;j++){const y=7+j,e=Math.sin(j/57*Math.PI),x0=r.range(0,16)*(1.4-e)+4,x1=w-r.range(4,60)*(1.5-e);x.fillStyle=`rgba(0,0,0,${.65+.35*e})`;x.fillRect(x0,y,x1-x0,1.15);if(r.chance(.35)){x.clearRect(x1-r.range(20,120),y,r.range(8,60),1);}}}));
  st.setProperty('--stroke',mk(480,16,(x,w,h)=>{for(let i=0;i<w;i++){const t=i/w,q=(1.2+4.6*Math.pow(Math.sin(Math.PI*Math.min(1,t*1.05)),.55))*(.85+.15*Math.sin(i*.11));x.fillStyle=`rgba(0,0,0,${t>.75&&r.chance((t-.75)*2.6)?0:1})`;x.fillRect(i,8-q/2+Math.sin(i*.013)*1.2,1.3,q);}}));
}
// Navegação por foco: setas/direcional escolhem o vizinho mais próximo; vale para teclado, gamepad e mouse.
export function createMenus(G){const stack=[];let bound=false;const sfx=n=>G.audio?.sfx?.(n);
  const items=r=>[...r.querySelectorAll('button:not([disabled]),[data-foc]')].filter(e=>e.offsetParent!==null&&e.getAttribute('aria-hidden')!=='true'&&!e.closest('[inert]'));
  const focus=(e,quiet)=>{if(!e)return;const T=stack[stack.length-1];if(T&&T.cur&&T.cur!==e)T.cur.classList.remove('foc');if(T)T.cur=e;e.classList.add('foc');e.focus({preventScroll:true});e.scrollIntoView?.({block:'nearest',inline:'nearest'});if(!quiet)sfx('ui_move');};
  function move(d){const T=stack[stack.length-1];if(!T)return;const L=items(T.root);if(!L.length)return;let c=T.cur&&L.includes(T.cur)?T.cur:null;if(!c){focus(L[0]);return;}
    if((d==='left'||d==='right')&&c.adjust){c.adjust(d==='left'?-1:1);sfx('ui_move');return;}
    const a=c.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bs=1e9;const h=d==='left'||d==='right',s=d==='left'||d==='up'?-1:1;
    for(const e of L){if(e===c)continue;const b=e.getBoundingClientRect(),dx=b.left+b.width/2-ax,dy=b.top+b.height/2-ay;const m=(h?dx:dy)*s;if(m<4)continue;const over=h?Math.max(0,Math.max(a.top,b.top)-Math.min(a.bottom,b.bottom)):Math.max(0,Math.max(a.left,b.left)-Math.min(a.right,b.right));const q=m+Math.abs(h?dy:dx)*.35+over*(h?3:1.1);if(q<bs){bs=q;best=e;}}
    if(!best&&!h){const i=L.indexOf(c)+s;best=L[(i+L.length)%L.length];}if(best)focus(best);}
  function on(k){const T=stack[stack.length-1];if(!T)return;if(T.any){T.any(k);return;}if(k==='prev'||k==='next'){const L=[...T.root.querySelectorAll('.seg>.sg')].filter(e=>e.offsetParent!==null);if(L.length){const i=L.findIndex(e=>e.classList.contains('sel')),n=L[(i+(k==='next'?1:-1)+L.length)%L.length];n.click();if(T.root.contains(n)&&!T.root.querySelector('.foc'))focus(n,true);}return;}
    if(k==='ok'&&G.input.device==='pad'&&!(T.cur&&T.root.contains(T.cur))){focus(items(T.root)[0]);return;}
    if(k==='ok'){const c=T.cur&&T.root.contains(T.cur)?T.cur:items(T.root)[0];if(c)c.click();}else if(k==='back'){if(T.back){sfx('ui_back');T.back();}}else move(k);}
  return{sfx,focus,
    open(root,o={}){const T={root,back:o.back,any:o.any,cur:null};if(!bound){bound=true;G.input.menu(on);}stack.push(T);
      root.addEventListener('pointerover',T.hv=e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest?.('button,[data-foc]');if(b&&root.contains(b)&&b!==T.cur&&!b.disabled&&stack[stack.length-1]===T){if(T.cur)T.cur.classList.remove('foc');T.cur=b;b.classList.add('foc');}});
      root.addEventListener('focusin',T.fi=e=>{const b=e.target.closest?.('button,[data-foc]');if(b&&b!==T.cur){T.cur?.classList.remove('foc');T.cur=b;b.classList.add('foc');}});
      T.first=()=>{const f=o.first?.()||items(root)[0];if(f)focus(f,true);};if(!o.any)T.first();
      return{refocus:T.first,close(){const i=stack.indexOf(T);if(i>=0)stack.splice(i,1);root.removeEventListener('pointerover',T.hv);root.removeEventListener('focusin',T.fi);T.cur?.classList.remove('foc');if(document.activeElement&&root.contains(document.activeElement))document.activeElement.blur();}};},
    get active(){return stack.length>0;}};}
export const seal=(n,cls='')=>el('span','seal '+cls,icon(n));
