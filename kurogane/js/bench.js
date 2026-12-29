// "Testar desempenho": luta fixa na névoa, mede quadros por segundo e tempo de processador e desliga uma coisa por vez.
// O progresso não é tocado: o teste só é oferecido em casa, e a casa é remontada ao fim.
import {spawnEnemy,updateEnemies} from './enemies.js';
const WARM=.9,DUR=2.8;
export function createBench(G,{post,resize,setTier,build,restore,scaleTest}){
  let meas=null,hideOthers=false;
  const layer=(flag,on)=>{G.scene.traverse(m=>{if(m.userData[flag])m.layers.set(on?0:31);});};
  const VARS=[
    ['tudo ligado',()=>()=>{}],
    ['resolução 70%',()=>scaleTest(.7)],
    ['sem sombra',()=>{const R=G.renderer,a=[];R.shadowMap.autoUpdate=false;G.scene.traverse(m=>{if(m.isMesh&&m.receiveShadow){m.receiveShadow=false;a.push(m);}});return()=>{R.shadowMap.autoUpdate=true;for(const m of a)m.receiveShadow=true;};}],
    ['sem efeitos de tela',()=>{post().bypass=true;return()=>{post().bypass=false;};}],
    ['sem capim',()=>{layer('grass',false);return()=>layer('grass',true);}],
    ['sem folhagem',()=>{layer('flora',false);return()=>layer('flora',true);}],
    ['sem outros lutadores',()=>{hideOthers=true;for(const e of G.enemies)e.rig.root.visible=false;return()=>{hideOthers=false;for(const e of G.enemies)e.rig.root.visible=true;};}],
    ['sem contorno',()=>{const a=[];G.scene.traverse(m=>{if(m.userData.cast0===false){a.push(m);m.layers.set(31);}});return()=>{for(const m of a)m.layers.set(0);};}],
    ['chão sem relevo',()=>{G.world.ground('baixa');return()=>G.world.ground(G.quality);}],
    ['qualidade baixa',()=>{if(G.quality==='baixa')return null;const q=G.quality;setTier('baixa');return()=>setTier(q);}]];
  const wait=(sec,record)=>new Promise(ok=>{meas={left:sec,record,n:0,t:0,step:0,draw:0,ok};});
  const el=(tag,css,txt)=>{const e=document.createElement(tag);e.style.cssText=css;if(txt!=null)e.textContent=txt;return e;};
  async function run(){
    const box=el('div','position:fixed;inset:0;z-index:50;pointer-events:auto;touch-action:pan-y;display:flex;flex-direction:column;align-items:center;font:500 14px/1.35 system-ui,sans-serif;color:#efe8d8'),
      msg=el('p','margin:10px;padding:8px 16px;background:#0d1615e6;border-radius:4px;text-align:center','Preparando o teste… não toque na tela.');
    box.append(msg);document.body.append(box);const lines=[];let error=null;
    try{
      await build();G.state='bench';
      const p=G.player;['bandido','bandido','lanceiro','arqueiro','bruto','capitao'].forEach((type,i)=>{const a=p.yaw+(i-2.5)*.38,d=4+(i%3)*1.6,q=G.world.resolveCircle(p.pos.x+Math.sin(a)*d,p.pos.z+Math.cos(a)*d,.4);spawnEnemy(G,{type,x:q.x,z:q.z,level:1,yaw:a+Math.PI,aggro:true});});
      await wait(2,false);
      for(let i=0;i<VARS.length;i++){const[name,apply]=VARS[i],undo=apply();if(!undo)continue;msg.textContent=`Testando ${i+1} de ${VARS.length}: ${name}. Não toque na tela.`;
        try{await wait(WARM,false);const m=await wait(DUR,true);lines.push([name,Math.round(m.n/m.t),+(m.step/m.n).toFixed(1),+(m.draw/m.n).toFixed(1)]);}finally{undo();}}
    }catch(e){console.error('bench',e);error=e;}
    const info=G.perfInfo(),data={quando:new Date().toISOString().slice(0,16),q:G.quality,imagem:`${info.w}x${info.h}`,tela:`${innerWidth}x${innerHeight}@${+(devicePixelRatio||1).toFixed(2)}`,linhas:lines};
    if(lines.length){G.meta.data.bench=data;G.meta.save();}
    const base=lines[0]?.[1]||0;
    const text=[`Névoa de Kurogane, desempenho (${data.quando})`,`qualidade ${data.q}, imagem ${data.imagem}, tela ${data.tela}`,navigator.userAgent.replace(/^Mozilla\/5\.0 /,''),'teste | qps | step ms | envio ms',...lines.map(l=>l.join(' | '))].join('\n');
    const panel=el('div','margin:auto;width:min(560px,94vw);max-height:94vh;overflow:auto;background:#14201ff5;border-radius:6px;padding:10px 14px;box-shadow:0 10px 40px #000a');
    panel.append(el('b','display:block;font-size:16px;margin-bottom:4px',error?'O teste parou com um erro':'Resultado do teste'),el('div','opacity:.75;margin-bottom:4px',`Qualidade ${data.q}, imagem ${data.imagem}. Quanto maior o ganho, mais aquilo pesa.`));
    const tb=el('table','width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums');
    const row=(c,head)=>{const tr=el('tr',head?'opacity:.7':'border-top:1px solid #efe8d822');c.forEach((v,i)=>tr.append(el('td',`padding:1px 4px;text-align:${i?'right':'left'}`,v)));tb.append(tr);};
    row(['','qps','ganho','jogo ms','desenho ms'],true);lines.forEach((l,i)=>row([l[0],String(l[1]),i?(l[1]-base>0?'+':'')+(l[1]-base):'',String(l[2]),String(l[3])]));
    const bar=el('div','display:flex;gap:10px;justify-content:flex-end;margin-top:8px'),mk=t=>el('button','min-height:40px;padding:0 18px;border:0;border-radius:4px;background:#efe6d2;color:#14201f;font:700 15px system-ui,sans-serif',t),copy=mk('Copiar resultado'),close=mk('Fechar');close.dataset.padClose='1';
    bar.append(copy,close);panel.append(tb,bar);box.replaceChildren(panel);
    copy.onclick=async()=>{try{await navigator.clipboard.writeText(text);copy.textContent='Copiado';}catch(e){const a=el('textarea','width:100%;height:90px;margin-top:8px',null);a.value=text;a.readOnly=true;panel.append(a);a.select();copy.textContent='Selecione e copie abaixo';}};
    await new Promise(ok=>{close.onclick=ok;});box.remove();G.state='choice';await restore();
    return data;
  }
  return{run,
    // a luta do teste: inimigos agem, Ren não cai
    step(dt){const p=G.player;if(!p)return;p.hp=p.maxHp;p.update(dt);if(!hideOthers)updateEnemies(G,dt);G.projectiles.update(dt);},
    tick(raw,step,draw){const m=meas;if(!m)return;m.left-=raw;if(m.record){m.n++;m.t+=raw;m.step+=step;m.draw+=draw;}if(m.left<=0&&(!m.record||m.n)){meas=null;m.ok(m);}}};
}
