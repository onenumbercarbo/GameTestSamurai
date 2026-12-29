import {TAE_ANTES,TAE_DEPOIS,ALUNOS_ALAGADA} from './story_alagada.js';
import {TAE_ANTES as MO_ANTES,TAE_DEPOIS as MO_DEPOIS,ALUNOS_MONTANHA} from './story_montanha.js';
// Falas da Casa do Sino. Cada entrada é um pequeno trecho: linhas sem prefixo são de quem fala (Tae ou o aluno);
// 'R:' é Ren e 'T:' é Tae. As falas de alunos evitam marcar gênero, porque nome e aparência são sorteados.
import {TAE_ONCE2,TAE2,STUDENT2} from './story_2b.js';
const say=(who,a)=>(Array.isArray(a)?a:[a]).map(x=>{const m=/^([RT]):(.*)$/.exec(x);return m?{who:m[1]==='R'?'Ren':'Tae',text:m[2]}:{who,text:x};});
const heard=new Map();
// escolhe entre [linhas, condição, peso]; pesos altos vencem, e o que foi ouvido há pouco espera a vez
function choose(key,pool,...ctx){
  const c=[];for(const e of pool){try{if(!e[1]||e[1](...ctx))c.push(e);}catch(x){}}if(!c.length)return pool[0][0];
  let h=heard.get(key);if(!h){if(heard.size>60)heard.clear();heard.set(key,h=[]);}const id=e=>pool.indexOf(e);
  let f=c.filter(e=>!h.slice(-Math.floor(c.length*.75)).includes(id(e)));if(!f.length)f=c;
  let w=f.reduce((a,e)=>a+(e[2]||1),0)*Math.random(),p=f[f.length-1];for(const e of f){w-=e[2]||1;if(w<=0){p=e;break;}}
  h.push(id(p));if(h.length>40)h.shift();return p[0];
}

export const HOME_INTRO=[
  {who:'Tae',text:'Cuidado com o degrau. Não tem mais degrau.'},
  {who:'Ren',text:'Eu morei aqui.'},
  {who:'Tae',text:'Morou. Era casa, forja e dojo. Hoje é um lugar onde a chuva entra sem bater.'},
  {who:'Tae',text:'A névoa refaz a mata toda noite, mas não mexe no que alguém está cuidando. Já testei com um vaso.'},
  {who:'Tae',text:'Traga madeira, pedra e ferro das jornadas. Eu ajudo a carregar. Mentira, eu ajudo a reclamar.'}
];
export const GORO_HOME=[
  {who:'Tae',text:'Isso que você trouxe ainda está quente. É da armadura dele?'},
  {who:'Ren',text:'Uma lasca. Ele não pediu de volta.'},
  {who:'Tae',text:'Gorō carregou um portão nas costas por anos. Se virar dobradiça de casa, é aposentadoria.'}
];

/* ---- Tae em casa ---- s: estatísticas, h: G.home, d: h.data ---- */
const once=(id,cond,l)=>({id,cond,l});
const TAE_ONCE=[
  once('veterano',(s,h,d,G)=>G.meta.flags.veterano,['Empilhei ali o que você foi largando na entrada todo esse tempo. Madeira, pedra, umas ervas.','R:Eu larguei isso tudo?','Você tem o hábito de voltar sem avisar e com os bolsos cheios. Use. Dá para reerguer alguma coisa.']),
  once('goro',(s)=>s.wins>=1,GORO_HOME.map(l=>l.who==='Ren'?'R:'+l.text:l.text)),
  once('forja1',(s,h)=>h.level('forja')>=1,['A forja pegou de primeira. O barulho é horrível. Senti falta.']),
  once('dojo1',(s,h)=>h.level('dojo')>=1,['Varri o assoalho do dojo três vezes. Na terceira já não era por sujeira.','R:Era por quê?','Costume. Havia dezenove pares de sandálias nesta porta.']),
  once('casa1',(s,h)=>h.level('casa')>=1,['Temos teto. Passei a tarde ouvindo a chuva bater do lado certo.']),
  once('aluno1',(s,h)=>h.students.length>=1,(s,h)=>[`${h.students[0].name} perguntou qual é a regra da casa. Eu disse que é tirar as sandálias.`,'R:Só isso?','As outras regras a gente inventa quando quebrarem alguma coisa.']),
  once('queda1',(s,h)=>h.students.some(x=>x.rest>0),(s,h)=>{const x=h.students.find(x=>x.rest>0);return[`${x.name} está dormindo. Vai ficar bem, é mais susto que corte.`,'R:Foi descuido meu.','Foi. Leve o descuido para fora e traga chá quando voltar.'];}),
  once('forja2',(s,h)=>h.level('forja')>=2,['O martelo mudou de som. Antes batia no ferro. Agora conversa.']),
  once('dojo2',(s,h)=>h.level('dojo')>=2,['Contei as sandálias na porta. Não me pergunte quantas faltam. Hoje só contei as que estão.']),
  once('casa2',(s,h)=>h.level('casa')>=2,['Ganhei um quarto com porta. Fechei, abri, fechei. Um luxo, porta que obedece.']),
  once('dia10',(s,h,d)=>d.day>=10,(s,h,d)=>[`Dia ${d.day}. Comecei a marcar no batente, com a unha.`,'R:Para quê?','Para um dia a gente discutir quem contou errado.']),
  once('casa3',(s,h)=>h.level('casa')>=3,['Um vizinho de antigamente passou na estrada e perguntou de quem era a casa grande.','R:O que você disse?','Que era do moço da porta. Ele tirou o chapéu. Não explicou por quê, e eu também não perguntei.']),
  once('forja3',(s,h)=>h.level('forja')>=3,['O ferro do portão não derrete fácil. Está esperando que alguém peça direito.']),
  once('dojo3',(s,h)=>h.level('dojo')>=3,['Pendurei a placa de volta. Pedi para escreverem os nomes novos embaixo dos velhos. Embaixo, não por cima.']),
  once('tudo',(s,h)=>['casa','forja','dojo'].every(b=>h.level(b)>=3),['Está tudo de pé.','R:Está.','Eu esperava ficar contente. Fiquei. Só não esperava que desse tanto medo de perder outra vez.'])
];
const TAE=[
  ['O telhado pinga em dó. A goteira do corredor pinga em outra coisa. Vivo num instrumento.',(s,h)=>!h.level('casa')],
  ['Durmo na varanda. Não por gosto: é o único cômodo que a casa ainda reconhece.',(s,h)=>!h.level('casa')],
  ['Aquele monte de tábuas era o dojo. Aquele outro também.',(s,h)=>!h.level('dojo')],
  ['A forja está fria, mas não morta. Ferro velho guarda rancor e calor.',(s,h)=>!h.level('forja')],
  [['Você olha para a ruína como quem procura a chave.','R:Perdi a chave?','A chave está aí. Faltam as paredes.'],(s,h)=>!h.level('casa')&&!h.level('forja')&&!h.level('dojo'),2],
  ['Os andaimes rangem a noite inteira. Dormi muito bem.',(s,h)=>['casa','forja','dojo'].some(b=>h.working(b)),4],
  ['A obra termina na sua próxima volta. Portanto, volte.',(s,h)=>['casa','forja','dojo'].some(b=>h.working(b)),4],
  [(s,h)=>`Tem gente no portão. ${h.cands[0].name}. Está ali fingindo que admira a cerca.`,(s,h)=>h.cands.length>0,5],
  ['Chegou gente querendo treinar, e o dojo é um monte de tábuas. Ofereci chá. Aceitaram, coitados.',(s,h)=>h.cands.length>0&&!h.level('dojo'),6],
  ['A casa está cheia. Quem está no portão vai precisar de paciência ou de um dojo maior.',(s,h)=>h.cands.length>0&&h.level('dojo')>0&&h.students.length>=h.slots(),5],
  ['Está faltando tudo menos pedra. Pedra nunca falta até a gente precisar dela.',(s,h)=>!h.goal||h.goal().station==='portao',2],
  ['Já fizemos o que dava com o que havia. O resto está lá fora, em cima de gente armada.',(s,h)=>h.goal().station==='portao',3],
  ['Você está rondando a casa como gato em dia de mudança. Vá logo.',(s,h)=>h.goal().station==='portao',2],
  ['Cheirei os materiais. Dá para fazer alguma coisa com isso hoje.',(s,h)=>h.goal().station!=='portao',3],
  ['Você caiu, mas a mochila veio. É mais do que muita gente consegue.',s=>s.lastDeath,2],
  ['Três dias de lenha por um dia de tombo. Já vi trocas piores.',s=>s.lastDeath,2],
  ['Caiu cedo hoje. Coma primeiro, depois a gente fala mal deles.',s=>s.lastDeath&&s.lastStage<=1,4],
  ['Você estava com cheiro de forja quando voltou. Não da nossa. Da dele.',s=>s.lastBoss,4],
  ['Voltou andando pela estrada, no meio do dia, com a mão no portão. Quase não reconheci.',s=>s.lastWin,5],
  ['Hoje ninguém precisou costurar nada. Aproveitei e costurei a cortina.',s=>s.lastWin,3],
  [(s,h)=>`${h.students.find(x=>x.rest>0).name} quer treinar sem sair da cama. Eu disse que isso se chama dormir.`,(s,h)=>h.students.some(x=>x.rest>0),4],
  ['O barulho do dojo às vezes me engana. Por um instante é outro ano.',(s,h)=>h.students.length>=2,2],
  ['Quatro bocas, quatro vassouras, e o quintal continua sujo. Mistério.',(s,h)=>h.students.length>=4,3],
  [(s,h)=>`${h.students.find(x=>x.role==='casa').name} varre melhor que eu. Não conte. Já é difícil manter a autoridade.`,(s,h)=>h.students.some(x=>x.role==='casa'),4],
  ['A forja me acordou cedo. Perdoei. Há anos nada me acordava por bom motivo.',(s,h)=>h.level('forja')>=1],
  ['Botei uma almofada na varanda. É sua. A outra também é sua, mas quem usa sou eu.',(s,h)=>h.level('casa')>=1],
  ['Alguém deixou flores no degrau. Aqui todo mundo nega, e o cheiro é de flor do vale.',(s,h)=>h.level('casa')>=2,2],
  ['Eu conhecia esta casa pelos ecos. Com móveis novos, bati a canela em lembranças que não são minhas.',(s,h)=>h.level('casa')>=2],
  [['Você ainda acorda antes do sino?','R:Às vezes.','Então quem o toca não é você. Era a minha última teoria.'],s=>s.deaths>=6,2],
  [['A tranca nova está do lado de dentro. Pode conferir.','R:Já conferi.','Eu sei. Ouvi. Quatro vezes.'],(s,h)=>h.level('casa')>=1&&s.runs>=5,2],
  ['Hoje não tenho nada sábio para dizer. Tenho sopa.'],
  ['O riacho subiu dois dedos esta noite. Mudei a horta de lugar, na minha cabeça.',s=>s.wins>=1,2],
  ['Se a névoa vier até a cerca, eu varro de volta. Até aqui tem funcionado.'],
  ['Você trouxe barro, folhas e meia flecha na manga. O barro pode ficar lá fora.',s=>s.runs>=1]
];
// Vila Alagada: falas depois que o caminho abre (antes e depois de libertar Shizuku)
{const st=()=>globalThis.__G?.meta?.data?.stats||{};
  TAE2.push(...TAE_ANTES.map(l=>[l.text,()=>st().wins>0&&!st().shizukuWins]),...TAE_DEPOIS.map(l=>[l.text,()=>st().shizukuWins>0]));
  STUDENT2.push(...ALUNOS_ALAGADA.map(t=>[t,()=>st().alagadaRuns>0]));}
// Montanha Nevada: antes e depois de libertar os Gêmeos
{const st=()=>globalThis.__G?.meta?.data?.stats||{};
  TAE2.push(...MO_ANTES.map(l=>[l.text,()=>st().shizukuWins>0&&!st().gemeosWins]),...MO_DEPOIS.map(l=>[l.text,()=>st().gemeosWins>0]));
  STUDENT2.push(...ALUNOS_MONTANHA.map(t=>[t,()=>st().montanhaRuns>0]));}
const ONCE=[...TAE_ONCE2.filter(o=>o.p),...TAE_ONCE,...TAE_ONCE2.filter(o=>!o.p)],TAE_ALL=[...TAE,...TAE2];// p: precisa ser dito antes de tudo
/** Conversa com Tae em casa: primeiro as novidades que ainda não foram ditas, depois o dia a dia. */
export function taeHome(G){
  try{const h=G.home,d=h.data,s={...G.meta.data.stats};const said=G.meta.data.said||(G.meta.data.said={});
    for(const o of ONCE){const k='casa_'+o.id;if(said[k])continue;let c=false;try{c=o.cond(s,h,d,G);}catch(e){}if(!c)continue;said[k]=1;G.meta.save();return say('Tae',typeof o.l==='function'?o.l(s,h,d):o.l);}
    const l=choose('tae',TAE_ALL,s,h,d,G);return say('Tae',typeof l==='function'?l(s,h,d):l);
  }catch(e){return say('Tae','Hoje não tenho nada sábio para dizer. Tenho sopa.');}
}

/* ---- Alunos ---- arcos por laço: um capítulo por vez, conforme viajam com Ren ---- */
const ARC_AT=[2,7,16,30];
const ARC={
  corajoso:[
    ['Não precisa ir na frente por minha causa. Eu alcanço.','R:Você quase passou do capitão ontem.','Quase é um jeito feio de dizer que cheguei primeiro.'],
    ['Minha família tinha uma ponte. Quando os homens vieram, eu disse que segurava. Tinha nove anos e um remo.','R:Segurou?','Segurei o remo.'],
    ['Percebi uma coisa. Quando você avança, olha para trás uma vez. Todo mundo acha que é para conferir o inimigo.','R:E não é?','É para ver se eu ainda estou lá. Eu estou.'],
    ['Hoje fiquei com medo e fui assim mesmo, só que mais devagar. Funciona melhor.','R:Demorei anos para aprender isso.','Eu tenho professor. Você teve?','R:Tive uma escada.']],
  cauteloso:[
    ['Este pátio tem quatro saídas. Cinco, se a gente contar o buraco na cerca.','R:Conte o buraco.','Já contei. Gosto de você.'],
    ['Na noite do vale, minha avó saiu cedo demais e meu tio, tarde demais. Eu saí na hora certa e não sei por quê.','R:Alguém avisou?','Uma voz, do alto da encosta. Dizia para subir, que a porta estava aberta.'],
    ['Eu anoto cada jornada. Onde pisou, onde caiu. Tem um padrão.','R:Qual?','Você sempre cai virado para quem está atrás de você.'],
    ['Risquei uma saída da minha lista. Aquela pela cerca dos fundos.','R:Por quê?','Porque dá para um só. Este lugar me estragou.']],
  curioso:[
    ['Abri a gaveta emperrada da forja. Tinha outra gaveta dentro. Estou muito feliz.','R:E dentro da outra?','Não me apresse.'],
    ['Perguntei ao carpinteiro quem fez a tranca do Santuário. Ele disse que ela abre fácil por dentro. Só por dentro.','R:Trancas são assim.','São. Só achei que você ia perguntar por que eu perguntei.'],
    ['Montei a noite do cerco com pedrinhas. O portão, o vale, os guardas. Sobra uma pedra na porta interna.','R:Que pedra é essa?','Eu ia perguntar a você. Depois vi a sua cara e guardei a pedra.'],
    ['Joguei a pedra no riacho.','R:Achou a resposta?','Achei. Você ensina gente a abrir portas. Ninguém aprende isso à toa. Para mim já serve.']],
  teimoso:[
    ['Mil cortes. Você pediu cem. Os outros novecentos foram porque o centésimo saiu torto.','R:E o milésimo?','Torto. Amanhã conversamos.'],
    ['Me mandaram embora de duas escolas. Na segunda, continuei indo. Demoraram um mês para notar.','R:Aqui ninguém vai mandar.','Eu sei. Por isso estou com dificuldade.'],
    ['Quando você cai, a Tae acende uma lanterna e diz que é para os insetos. Eu fico até apagar.','R:Devia dormir.','Devia voltar mais cedo.'],
    ['Consegui. O corte saiu reto.','R:Eu vi.','Então agora vou fazer com a outra mão.']],
  gentil:[
    ['Deixei água na porta do seu quarto. Não é nada. É só que você nunca pede.','R:Obrigado.','Viu? Doeu?'],
    ['Minha mãe contava que passou por baixo do braço de um guarda. Que ele tremia, e a porta não.','R:Ela saiu?','Ficou presa na névoa. Deve estar reclamando da comida de lá. Quero buscá-la.'],
    ['Juntei as armaduras vazias da clareira e rezei. Sei que a névoa torna a vesti-las. Mesmo assim.','R:Fez bem.','Numa delas havia um brinquedo de madeira, muito velho. Não contei a ninguém. Contei a você.'],
    ['Se um dia você lembrar de tudo e for ruim, a gente ainda janta na mesma hora.','R:E se for muito ruim?','Aí eu capricho no arroz.']]
};
const has=t=>s=>s.trait===t,A=(l,c,w)=>[l,c,w];
const STUDENT=[
  // feridos
  A('Não é grave. Só não me faça rir, nem espirrar, nem ficar de pé.',s=>s.rest>0,9),A('A Tae trocou o curativo. Ela não enxerga e acertou de primeira. Você enxerga e errou duas.',s=>s.rest>0,9),
  A('Amanhã eu volto. Quer dizer, na sua próxima volta. Aqui o tempo anda pelo seu passo.',s=>s.rest>0,9),A(['Eu caí feio?','R:Caiu.','Mas caí para a frente?','R:Para a frente.','Então está bom.'],s=>s.rest>0,9),
  A('Parado, o corpo lembra onde dói. Me arrume alguma coisa para descascar.',s=>s.rest>0,8),A('Descansar cansa. Estou treinando com os olhos fechados.',s=>s.rest>0&&s.trait==='teimoso',12),
  A('Fiquei contando as tábuas do teto. Duzentas e doze. Achei que você ia gostar de saber.',s=>s.rest>0&&s.trait==='cauteloso',12),
  // recém-chegados
  A('Ainda não sei onde ficam as coisas. Achei o arroz. O resto pode esperar.',s=>s.runs===0&&s.level<=2,3),A('Dormi numa cama. Acordei três vezes para conferir.',s=>s.level<=2,2),
  A('A Tae me deu uma vassoura e disse “espada”. Estou esperando a parte engraçada.',s=>s.level<=2,3),A('Segurar é fácil. Difícil é soltar na hora certa, você disse. Fiquei pensando no arroz.',s=>s.level<=3,2),
  A('Chamei você de mestre e a Tae riu durante uma hora.',s=>s.level<=3,2),
  // nível
  A('Hoje acertei o boneco no lugar que eu queria. Ontem acertei no lugar que ele queria.',s=>s.level>=3&&s.level<6,2),A('Meus calos mudaram de lugar. Deve ser bom sinal.',s=>s.level>=3&&s.level<7,2),
  A('Ouvi o golpe antes de ver. Não conte a ninguém, vão querer que eu faça de novo.',s=>s.level>=5,2),A('O boneco de treino pediu demissão. Fiz outro mais teimoso.',s=>s.level>=5,2),
  A('Alguém no portão me chamou de mestre. Olhei para trás procurando você.',s=>s.level>=8,3),A('Já não conto os golpes. Conto os que não precisei dar.',s=>s.level>=9,3),
  A(['Você me ensinou tudo o que sabe?','R:Quase.','Falta o quê?','R:A parte que eu ainda não aprendi.'],s=>s.level>=10,4),A('Treinei até onde este assoalho deixa. Para ir além, só com um dojo melhor.',(s,G)=>s.level>=G.home.cap()&&G.home.level('dojo')<3,5),
  // papel
  A('Estou de malas prontas. É uma mala só e tem um pão dentro.',s=>s.role==='acompanhar',4),A('Fico à sua esquerda. À direita você balança muito a espada.',s=>s.role==='acompanhar'&&s.runs>0,4),
  A('Se eu cair, me levante uma vez. Se eu cair duas, finja que não viu.',s=>s.role==='acompanhar',4),A('Afiei a sua lâmina também. Não achei defeito, então inventei um e consertei.',s=>s.role==='acompanhar',3),
  A('Barganhei no preço dos pregos. O homem chorou. Eu chorei junto e ele baixou mais.',s=>s.role==='casa',5),A('A casa faz uns barulhos de noite. Hoje respondi.',s=>s.role==='casa',4),
  A('Remendei a cerca com sobra de cerca. Ficou uma cerca.',s=>s.role==='casa',4),A('Guardei os pregos tortos. Prego torto é prego com experiência.',s=>s.role==='casa',4),
  A('Pode ir. Eu treino enquanto você apanha por nós dois.',s=>s.role==='treinar',2),A('Quando vai me levar? Não estou pedindo. Estou perguntando alto.',s=>s.role==='treinar'&&s.level>=2,3),
  A('Repeti o movimento até ele parar de ser meu e virar só o movimento.',s=>s.role==='treinar'&&s.level>=4,2),
  // treino e talento
  A('A espada é curta. A gente precisa querer muito chegar perto.',s=>s.train==='espada',2),A('Descobri o segredo da espada: é a perna.',s=>s.train==='espada',2),A('A lança resolve a conversa antes de ela começar.',s=>s.train==='lanca',2),
  A('Bati a haste no batente da porta. Três vezes. Portas são meu ponto fraco.',s=>s.train==='lanca',2),A('No arco a gente erra longe. É mais educado.',s=>s.train==='arco',2),A('Esperei o vento parar. Ele esperou eu cansar. Ganhou ele.',s=>s.train==='arco',2),
  A('Faço o que me mandou treinar. Só acho que a minha mão queria outra coisa.',s=>s.train!==s.talent,4),A('Parece que já fiz isto antes. A arma cai na mão e fica.',s=>s.train===s.talent&&s.level>=2,2),
  // traço
  A('Se tiver um maior, deixe comigo.',has('corajoso'),2),A('Li que coragem é medo com pressa. Então eu tenho muita pressa.',has('corajoso'),2),A('Corri até o portal e voltei. Não tinha nada. Fui de novo para garantir.',has('corajoso'),2),
  A('Antes de sentar, vi quem estava atrás. Era a parede. Desconfio dela.',has('cauteloso'),2),A('Deixei um embrulho com comida debaixo da pedra grande. Caso um dia seja preciso.',has('cauteloso'),2),A('Provei a sopa antes de todos. Por segurança. Provei duas vezes.',has('cauteloso'),2),
  A('Por que o sino não tem corda? Perguntei à Tae. Ela me deu louça para lavar.',has('curioso'),2),A('Trouxe três pedras iguais. Olhe bem. Não são iguais.',has('curioso'),2),A('Se a névoa muda a mata toda noite, onde ela guarda a de ontem?',has('curioso'),2),
  A('Disseram que não dá para partir essa pedra. Já estou na segunda semana.',has('teimoso'),2),A('Eu ouvi o conselho. Só não concordei com ele.',has('teimoso'),2),A('Perdi para o boneco hoje. Revanche depois da sopa.',has('teimoso'),2),
  A('Tem um gato rondando a cozinha. Não dei comida. Caiu comida perto dele.',has('gentil'),2),A('Separei as ervas para você. As amargas embaixo, para a Tae não achar.',has('gentil'),2),A('Você franze a testa quando acha que ninguém está olhando. Eu estou sempre olhando, desculpe.',has('gentil'),2),
  // jornada e laço
  A('Ouvi o portão cair daqui. Até a sopa parou.',(s,G)=>G.meta.data.stats.lastWin,4),A('Você demorou. Não fiquei na varanda esperando. A varanda é que estava perto.',(s,G)=>G.meta.data.stats.lastDeath,3),
  A('Aquele último era meu. Tudo bem. Fica me devendo um.',s=>s.kills>=5&&s.bond>=3,3),A('Já são tantos que perdi a conta. Isso me preocupou mais do que os números.',s=>s.kills>=40,3),
  A('Guardei seu lugar na mesa. A Tae disse que ele já era seu. Guardei mesmo assim.',s=>s.bond>=10,3),A('A gente já não combina nada antes da luta. Reparou?',s=>s.bond>=16,3),
  A(['Um dia o sino para de tocar. E aí?','R:Aí eu durmo até tarde.','Eu acordo você.'],s=>s.bond>=24,3)
];
const ST_ALL=[...STUDENT,...STUDENT2];
/** Conversa com um aluno: o próximo capítulo do seu arco, se houver laço para isso, ou uma fala do momento. */
export function studentLine(G,s){
  try{const a=s.arc|0,arc=ARC[s.trait]||ARC.gentil;
    if(a<arc.length&&s.bond>=ARC_AT[a]&&!(s.rest>0)&&s.arcDay!==G.home.data.day){s.arc=a+1;s.arcDay=G.home.data.day;G.meta.save();return say(s.name,arc[a]);}
    return say(s.name,choose('s'+s.id,ST_ALL,s,G));
  }catch(e){return say(s?.name||'Aluno','A Tae pediu para avisar que tem sopa.');}
}
const CAND={
  corajoso:['Vim treinar. Também posso começar batendo em alguém, se facilitar.','Andei dois dias. Podia ter andado três.'],
  cauteloso:['Olhei a casa por fora durante uma hora. Gostei das saídas. Posso ficar?','Não tenho pressa em decidir. Já decidi, mas não tenho pressa em dizer.'],
  curioso:['É verdade que você morre e volta? Dói? O que tem no meio? Posso treinar aqui?','Tenho doze perguntas e sei varrer.'],
  teimoso:['Se disser não, eu volto amanhã. Só para já ir avisando.','A senhora cega disse para eu esperar. Estou esperando muito bem.'],
  gentil:['Trouxe rabanetes. Não são suborno. São rabanetes.','Você abriu a jaula e nem disse o nome. Vim devolver o favor, se couber.']};
const NOROOM=['Vi que o dojo está no chão. Posso esperar. Já dormi em lugares com menos parede.','Sem vaga? Fico no portão. É um bom portão.'];
export function candidateLine(G,c){try{const full=!(G.home.students.length<G.home.slots());return say(c.name,choose('c'+c.id,[...(CAND[c.trait]||CAND.gentil).map(t=>[t]),...(full?NOROOM.map(t=>[t,null,2]):[])]));}catch(e){return say(c?.name||'Viajante','Vim treinar, se houver lugar.');}}
// dita na jornada, por quem acaba de ser solto e quer treinar (c pode ser só {variant})
const FRESH=['Espere. Como você fez aquilo com a espada? Me ensina?','Não tenho para onde voltar. Tem lugar onde você mora?','Eu podia ter ajudado, se soubesse. Quero saber.','Você é o da casa do sino? Então é para lá que eu vou.','Fico devendo. Não gosto de dever. Me dê um trabalho.'];
export function freshRecruitLine(G,c){return say(c?.name||'Prisioneiro',choose('novo',FRESH.map(t=>[t])));}
export const HOME_LINE_COUNT={alunos:ST_ALL.length+Object.values(ARC).reduce((a,x)=>a+x.length,0),tae:TAE_ALL.length+ONCE.length};
export const _all=()=>[...ST_ALL.map(e=>e[0]),...Object.values(ARC).flat(),...TAE_ALL.map(e=>e[0]),...ONCE.map(e=>e.l),...Object.values(CAND).flat(),...NOROOM,...FRESH].filter(x=>typeof x!=='function').flat();
