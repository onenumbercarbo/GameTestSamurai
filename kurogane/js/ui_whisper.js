// Sussurros de Tae: legenda que não para o jogo nem recebe toque. Fila curta, uma por vez, fora dos menus.
import {el} from './ui_dom.js';
import {WHISPER} from './story_lore.js';
const DUR=4.5,SOLID='.hud-tl .mm,.hud-tl .ob,.bb,.ban.on,.toast,.stk,.alh,.rqd,.loot .lt,.cmb,.chn.on,.touch button';
export function createWhisper(G,root,menus){
  const tx=el('span'),box=el('div','wsp',el('b','','Tae'),tx);box.hidden=true;box.setAttribute('role','status');root.append(box);
  const Q=[];let cur=null,t=0,scan=0;
  const flag=id=>G.meta?.flags?.['w_'+id];
  function push(text,id){if(!text||Q.length>3||(id&&(flag(id)||cur?.id===id||Q.some(q=>q.id===id))))return;Q.push({text,id});}
  // encaixa no terço de cima: centrado quando dá, ao lado do mapa quando o centro está ocupado, abaixo de tudo em último caso
  function place(){
    const W=innerWidth,H=innerHeight,R=[];
    for(const e of root.querySelectorAll(SOLID)){if(e.closest('[hidden]'))continue;const r=e.getBoundingClientRect();if(r.width&&r.height&&r.top<H*.5)R.push(r);}
    let l=12,r=W-12;
    if(W>H)for(const o of R){if(o.top>H*.48)continue;if(o.right<W*.5)l=Math.max(l,o.right+12);else if(o.left>W*.5)r=Math.min(r,o.left-12);}
    if(r-l<280){l=12;r=W-12;}
    const w=Math.min(440,r-l),x=Math.max(l,Math.min(r-w,(W-w)/2));box.style.width=w+'px';box.style.left=x+'px';
    const h=box.offsetHeight;let y=Math.max(12,H*(W>H?.04:.19));
    for(let k=0;k<8;k++){const o=R.find(o=>o.left<x+w&&o.right>x&&o.top<y+h+6&&o.bottom>y-6);if(!o)break;y=o.bottom+8;}
    box.style.top=Math.round(Math.min(y,Math.max(12,H*.48-h)))+'px';
  }
  return{
    say:push,
    first(id){push(WHISPER[id],id);},
    update(dt){
      // o letreiro grande ocupa o mesmo lugar: o sussurro espera ele sair
      const ok=G.state==='play'&&!menus.active&&!root.querySelector('.ban.on:not(.cpt),.gn-sub p,.gm-sub p');// a fala do chefe também vem antes
      if(cur){box.hidden=!ok;if(!ok)return;if((scan-=dt)<=0){scan=.3;place();}t-=dt;box.classList.toggle('out',t<.35);if(t<=0){cur=null;box.hidden=true;}return;}
      if(!ok||!Q.length||root.querySelector('.toast'))return;cur=Q.shift();t=DUR;scan=.3;tx.textContent=cur.text;box.classList.remove('out');box.hidden=false;place();
      // só conta como ouvido quando aparece de fato
      if(cur.id){G.meta.flags['w_'+cur.id]=1;G.meta.save?.();}
    },
    clear(){Q.length=0;cur=null;box.hidden=true;}
  };
}
