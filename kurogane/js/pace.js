// Ritmo e ajuste automático: no máximo 60 quadros por segundo; quando o aparelho não segura 45, 30 regulares;
// se nem 30, baixa a resolução interna (sem recriar nada) e só então, no automático, a qualidade.
const AUTO_KEY='kurogane.auto';// escolha deste aparelho, fora do progresso salvo
export const storedAuto=()=>{try{const v=localStorage.getItem(AUTO_KEY);return v==='baixa'||v==='media'?v:null;}catch(e){return null;}};
const store=v=>{try{localStorage.setItem(AUTO_KEY,v);}catch(e){}};
export function createPace(G,{quality,rescale,auto}){
  let next=0,cap30=false,acc=0,cnt=0,skip=2,calm=0,probe=30,probing=false,dropped=false,returned=false,stable=0,title=[],titleT=0,titled=!!storedAuto(),was='';
  const reset=()=>{cap30=false;probing=false;acc=cnt=calm=stable=0;skip=1.5;G.renderScale=1;};
  const scale=s=>{G.renderScale=s;rescale();};
  G.renderScale=1;
  return{reset,get locked(){return cap30;},
    // há quadro a desenhar neste vsync? (telas de 90/120 Hz não passam de 60)
    due(now){const iv=cap30&&G.state!=='bench'?1000/30:1000/60;if(now<next-4)return false;next=now<next+iv?next+iv:now+iv;return true;},
    sample(raw){
      if(G.state!==was){was=G.state;skip=1.5;acc=cnt=0;}
      // teste curto na tela de título: uma vez por aparelho
      if(G.state==='title'){if(titled||!G.isTouch||!auto())return;titleT+=raw;if(titleT>1)title.push(raw);
        if(titleT>3&&title.length>10){titled=true;title.sort((a,b)=>a-b);const q=title[title.length>>1]>1/38?'baixa':'media';store(q);if(q!==G.quality)quality(q);}return;}
      if(G.state!=='play'||raw>.25)return;if(skip>0){skip-=raw;return;}
      acc+=raw;cnt++;if(acc<2)return;const avg=acc/cnt,dur=acc;acc=cnt=0;const low=G.quality==='baixa',s=G.renderScale;
      if(probing){probing=false;if(avg>1/50){cap30=true;probe=Math.min(240,probe*2);}return;}
      if(!cap30){
        if(avg>1/45){if(low&&s>.86)scale(.85);else{cap30=true;calm=0;}stable=0;}
        else if(avg<1/57){if(s<1){if((calm+=dur)>=8){calm=0;scale(Math.min(1,s+.12));}}
          // volta à 'media' no máximo uma vez, depois de um minuto folgado, se foi o jogo que baixou
          else if(low&&dropped&&!returned&&auto()&&(stable+=dur)>=60){returned=true;store('media');quality('media');G.ui?.toast?.('Gráficos de volta à qualidade média');}}
      }else if(avg>1/27){calm=0;
        if(s>.9)scale(.86);else if(s>.8)scale(.74);
        else if(!low&&auto()){dropped=true;store('baixa');quality('baixa');G.ui?.toast?.('Gráficos ajustados para manter a fluidez');}
      }else if((calm+=dur)>=probe){calm=0;cap30=false;probing=true;}
    }};
}
