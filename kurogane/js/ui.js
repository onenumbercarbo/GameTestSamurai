// Interface: junta HUD, toque e telas, e cuida de avisos, carregamento e transições.
import {el,textures,createMenus,reduced} from './ui_dom.js';
import {icon} from './icons.js';
import {createHUD} from './ui_hud.js';
import {createTouch} from './ui_touch.js';
import {createScreens} from './ui_screens.js';
import {createHomeUI} from './ui_home.js';
import {createWhisper} from './ui_whisper.js';
export function createUI(G){
  const root=document.getElementById('ui');textures();root.classList.toggle('is-touch',!!G.isTouch);
  const blk=el('div','fade'),menus=createMenus(G),hud=createHUD(G,root),touch=G.isTouch?createTouch(G,root):null;hud.touch=touch;
  if(touch)touch.el.append(hud.promptEl); // o aviso precisa ficar acima da área de câmera para receber o toque

  const ban=el('div','ban',el('strong'),el('i','rule'),el('span'));ban.hidden=true;const toasts=el('div','toasts');toasts.setAttribute('role','status');root.append(ban,toasts);
  const {upgrades,chronicles,...S}=createScreens(G,root,menus),HU=createHomeUI(G,root,menus,{upgrades,chronicles});
  const wsp=createWhisper(G,root,menus);
  // sussurros da primeira vez: só na jornada, nunca em casa
  const hear=id=>{if(!G.atHome)wsp.first(id);};
  G.bus.on('mission:progress',d=>{const m=d?.mission;if(!m)return;if(m.phase==='saida')hear('portal');else if(m.type==='resgate'&&m.progress?.cur>0)hear('preso');});
  G.bus.on('loot',()=>hear('material'));
  G.bus.on('enemy:death',d=>{if(d?.enemy?.echoGain>0)hear('eco');});
  const lt=el('p','l-t'),tip=el('p','l-tip'),lf=el('i'),ld=el('div','load',el('div','l-in',el('div','t-seal',icon('mon')),lt,el('div','l-b',lf),tip));ld.hidden=true;root.append(blk,ld);
  let banT=0,hint=false;const virou=()=>{try{return sessionStorage.getItem('kuro_virar')==='1';}catch(e){console.warn(e);return false;}};const later=(f,s)=>setTimeout(f,s*1000);
  // em luta o letreiro vai para o alto, pequeno e breve, sem tapar os lutadores
  const fight=()=>{if(G.atHome||G.state!=='play')return false;const p=G.player;if(!p)return false;for(const e of G.enemies)if(e.alive&&(e.kind==='boss'||e.alert)&&Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z)<20)return true;return false;};
  const compact=b=>{ban.classList.toggle('cpt',b);root.classList.toggle('ban-up',b);if(b)banT=Math.min(banT,1.6);};
  const ui={
    update(dt){hud.update(dt);wsp.update(dt);if(touch){touch.show(hud.shown&&G.state==='play');touch.home(!!G.atHome);}if(banT>0){if(!ban.classList.contains('cpt')&&fight())compact(true);banT-=dt;if(banT<=0){root.classList.remove('ban-up');ban.classList.remove('on');later(()=>{if(banT<=0)ban.hidden=true;},.6);}}},
    loading(p,txt){document.getElementById('boot')?.remove();if(p==null){if(!ld.hidden){ld.classList.add('out');later(()=>{if(ld.classList.contains('out'))ld.hidden=true;},.35);}return;}
      if(ld.hidden||ld.classList.contains('out')){ld.hidden=false;ld.classList.remove('out');const T=G.STORY?.LOADING_TIPS||[];tip.textContent=T.length?T[Math.random()*T.length|0]:'';}if(txt)lt.textContent=txt;lf.style.transform=`scaleX(${Math.max(.02,Math.min(1,p))})`;},
    // apresentação inicial: "Trutagames apresenta" -> "Névoa de Kurogane", sem dicas enquanto o cenário carrega
    async splash(work){
      const sp=el('div','splash',
        el('div','sp-card sp-brand on',el('b','','Trutagames'),el('span','','apresenta'),el('i')),
        el('div','sp-card sp-title',el('div','t-seal',icon('mon')),el('small','','Névoa de'),el('b','','Kurogane'),el('i')));
      sp.setAttribute('role','presentation');root.append(sp);document.getElementById('boot')?.remove();
      const brand=sp.children[0],title=sp.children[1];
      let skip=false;const onSkip=()=>{skip=true;};
      sp.addEventListener('pointerdown',onSkip);const onKey=e=>{if(!e.repeat&&e.code!=='Tab')skip=true;};addEventListener('keydown',onKey,true);
      const pause=ms=>new Promise(r=>{if(window.__TEST)return r();const t0=performance.now();const iv=()=>{if(skip||performance.now()-t0>=ms)return r();requestAnimationFrame(iv);};requestAnimationFrame(iv);});
      const job=Promise.resolve().then(()=>work?.()).catch(e=>{console.error('splash',e);});
      await pause(reduced()?1100:1850);
      brand.classList.remove('on');
      if(!window.__TEST&&!skip)await pause(420);
      title.classList.add('on');
      await Promise.all([job,pause(reduced()?1000:1750)]);
      removeEventListener('keydown',onKey,true);sp.removeEventListener('pointerdown',onSkip);
      sp.classList.add('out');later(()=>sp.remove(),reduced()?.05:.8);
    },
    ...S,
    whisper(t){wsp.say(t);},
    hud(b){hud.show(b);if(!b)wsp.clear();if(b&&G.isTouch&&!G.atHome&&!hint&&innerHeight>innerWidth&&!virou()){hint=true;// uma vez por sessão, na partida, nunca no meio da luta
      later(()=>{if(G.atHome||innerHeight<=innerWidth)return;if(fight()){hint=false;return;}ui.toast('Vire o aparelho de lado para enxergar melhor a trilha');try{sessionStorage.setItem('kuro_virar','1');}catch(e){console.warn(e);}},2.5);}if(!b){ban.hidden=true;banT=0;root.classList.remove('ban-up');touch?.show(false);}},
    banner(t,s,d=3){ban.children[0].textContent=t||'';ban.children[2].textContent=s||'';ban.hidden=false;ban.classList.remove('on');void ban.offsetWidth;ban.classList.add('on');banT=d;compact(fight());},
    clearToasts(){toasts.replaceChildren();},
    toast(t){for(const c of toasts.children)if(c.textContent===t&&!c.classList.contains('out'))return;const e=el('div','toast',t);while(toasts.children.length>2)toasts.firstChild.remove();toasts.append(e);later(()=>{e.classList.add('out');later(()=>e.remove(),.4);},2.8);},
    ...HU,setPrompt(t,off){hud.prompt(t,off);},boss(b){hud.boss(b);},dmg(p,v,t){hud.dmg(p,v,t);},
    fade(b,s=.5){return new Promise(r=>{if(window.__TEST?.manual)s=0;blk.style.transitionDuration=s+'s';void blk.offsetWidth;blk.classList.toggle('on',!!b);later(r,s+.02);});}
  };
  return ui;
}
