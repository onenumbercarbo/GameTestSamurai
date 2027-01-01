// Tabela das regiões da província. 'aberta' = já existe no jogo; 'isOpen' diz se este jogador já pode ir.
import {REGIOES,CHEFES,MAPA} from './story_regioes.js';
const R=(id,o)=>({id,aberta:false,nivel:{hp:1,dmg:1,echo:1},...o,get nome(){return REGIOES[id]?.nome||id;},get desc(){return REGIOES[id]?.desc||'';},get chefeNome(){return CHEFES[o.chefe]||o.chefe;}});
export const REGIONS=[
  R('pinheiros',{aberta:true,bioma:'floresta',desbloqueio:null,pos:[.30,.74],chefe:'goro',
    arena:{nome:'Clareira do Portão de Ferro',time:'entardecer',weather:'nevoa',salt:0x60F0},
    elenco:{1:['bandido','lanceiro','bandido','arqueiro'],2:['lanceiro','arqueiro','bandido','bandido','lanceiro'],3:['bruto','arqueiro','lanceiro','bandido','lanceiro','arqueiro']},
    horas:{1:['dia','entardecer','aurora','dia'],2:['dia','entardecer','aurora','noite']},climas:{1:['limpo','limpo','vento','nevoa'],2:['limpo','nevoa','chuva','vento']},
    recursos:['madeira','pedra','ferro','seda','erva'],missoes:['caca','resgate','defesa','purificar','escoltar','selo']}),
  R('alagada',{aberta:true,bioma:'alagado',desbloqueio:{chefe:'goro',regiao:'pinheiros',parte:2},pos:[.72,.62],chefe:'shizuku',nivel:{hp:1.4,dmg:1.6,echo:1.25},
    arena:{nome:'Praça dos Nomes',sub:'Quem anota os nomes',time:'noite',weather:'limpo',salt:0x5112},
    elenco:{1:['bandido','afogada','lanceiro','arqueiro'],2:['afogada','arqueiro','bandido','barqueiro','lanceiro'],3:['barqueiro','arqueiro','afogada','bandido','lanceiro','arqueiro']},
    // ondas e reforços usam os tipos da encosta: aqui parte deles dá lugar aos do fundo (tipo: [vira, chance, máximo vivo])
    troca:{bruto:['barqueiro',.8,2],lanceiro:['afogada',.45,3],bandido:['afogada',.12,3]},
    horas:{1:['entardecer','dia','entardecer','dia'],2:['entardecer','noite','dia','noite']},climas:{1:['limpo','chuva','limpo','chuva'],2:['chuva','limpo','chuva','limpo']},
    recursos:['erva','seda','madeira','pedra','ferro'],missoes:['caca','resgate','defesa','purificar','escoltar','selo']}),
  R('montanha',{aberta:true,bioma:'neve',desbloqueio:{chefe:'shizuku',regiao:'alagada',parte:3},pos:[.28,.32],chefe:'gemeos',nivel:{hp:1.45,dmg:1.45,echo:1.5},
    arena:{nome:'Torre de Vigia',sub:'O turno que não acabou',time:'noite',weather:'limpo',salt:0x70CE},
    elenco:{1:['bandido','monge','lanceiro','arqueiro'],2:['monge','arqueiro','tengu','lanceiro','bandido'],3:['bruto','tengu','monge','arqueiro','lanceiro','tengu']},
    troca:{bruto:['monge',.4,2],bandido:['tengu',.12,2]},
    horas:{1:['aurora','dia','aurora','noite'],2:['noite','aurora','noite','dia']},climas:{1:['limpo','limpo','nevasca','limpo'],2:['nevasca','limpo','nevasca','limpo']},
    recursos:['ferro','pedra','seda','erva','madeira'],missoes:['caca','resgate','defesa','purificar','escoltar','selo']}),
  R('castelo',{aberta:true,bioma:'cinzas',desbloqueio:{chefe:'gemeos',regiao:'montanha',parte:4},pos:[.70,.17],chefe:'general',nivel:{hp:1.7,dmg:1.85,echo:1.8},
    arena:{nome:'O Portão Daquela Noite',sub:'Ninguém dentro da armadura',time:'entardecer',weather:'limpo',salt:0x9E2A},
    elenco:{1:['bandido','guarda','lanceiro','arqueiro'],2:['guarda','arqueiro','incensario','lanceiro','bandido'],3:['bruto','guarda','incensario','arqueiro','lanceiro','guarda']},
    troca:{bruto:['guarda',.35,2],arqueiro:['incensario',.2,2]},
    horas:{1:['entardecer','dia','entardecer','noite'],2:['noite','entardecer','noite','dia']},climas:{1:['limpo'],2:['limpo','vento']},
    recursos:['ferro','seda','pedra','erva','madeira'],missoes:['caca','resgate','defesa','purificar','escoltar','selo']})];
export const REGION=Object.fromEntries(REGIONS.map(r=>[r.id,r]));
export const ALIAS={vila:'alagada'};// salvamentos antigos
export const regionId=id=>ALIAS[id]||id;
export const openRegion=id=>REGION[regionId(id)]?.aberta?REGION[regionId(id)]:REGION.pinheiros;
// já pode ir? venceu o chefe da região anterior (vale para vitórias antigas)
export function isOpen(id,data){const R=REGION[regionId(id)];if(!R?.aberta)return false;const d=R.desbloqueio;if(!d)return true;
  return(data?.regions?.[d.regiao]?.wins||0)>0||(d.chefe==='goro'&&(data?.stats?.wins||0)>0);}
export const fillText=(t,v={})=>String(t??'').replace(/\{(\w+)\}/g,(m,k)=>v[k]??m);
export {MAPA};
// ---- vila que renasce: almas libertas, moradores salvos e chefes vencidos acendem lareiras (começa em 4, de três mil)
export const HEARTH_MARKS=[10,25,50,90,150,240,360];
export function hearths(data){const s=data?.stats||{},lit=data?.lit||0;
  return Math.min(3000,4+Math.floor((s.freed||0)/4)+(s.saved||0)+25*(s.wins||0)+lit);}
export function hearthLevel(data){const s=data?.stats||{},v=(s.freed||0)+3*(s.saved||0)+50*(s.wins||0)+5*(data?.lit||0);let n=0;for(const m of HEARTH_MARKS)if(v>=m)n++;return n;}
