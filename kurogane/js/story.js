import {CRONICAS_ALAGADA,SHIZUKU,REGISTRO} from './story_alagada.js';
import {GENERAL,CRONICAS_CASTELO} from './story_castelo.js';
import {CRONICAS_MONTANHA,GEMEOS,LIVRO_DE_SINAIS} from './story_montanha.js';
// História de Névoa de Kurogane. Uma linha é {who,text}; linhas condicionais levam também when(s,G), p (prioridade), once e id.
// s = números acumulados do jogador (G.meta.data.stats).
import {goroIntro,goroOutro,CHRON2} from './story_2b.js';
export * from './story_2b.js';
export * from './story_lore.js';
const T=(text,when,p=1,o)=>({who:'Tae',text,when,p,...o}),R=text=>({who:'Ren',text}),K=text=>({who:'Gorō',text}),Y=text=>({who:'Tae',text});

export const INTRO=[
  Y('Devagar. Quem volta costuma levantar rápido demais e cair de novo.'),
  R('Eu estava na escada do Santuário. Havia névoa.'),
  Y('Havia. Você ficou naquela escada até não ter mais com o que ficar de pé.'),
  R('E os outros?'),
  Y('Presos. Os vivos em jaulas, os seus companheiros em armaduras de gente morta há séculos.'),
  Y('Toda aurora eu toco o sino, a névoa muda os caminhos de lugar e você volta. Cada um com seu ofício.'),
  R('Por onde começo?'),
  Y('Por quem mora mais perto: Gorō, na Floresta de Pinheiros. E pegue sua lança, tropecei nela duas vezes.')
];

export const SANCTUARY_LINES=[
  // sempre possíveis
  T('A névoa trocou a estrada de lugar outra vez. Se achar o poço, me avise. Sinto falta do poço.'),
  T('Você anda como quem conta degraus. Perdeu algum?'),
  T('Não enxergo há trinta anos. Ajuda muito: a névoa não consegue me enganar com paisagem.'),
  T('Fiz chá. Está ruim. O de ontem também estava, mas ontem você não voltou a tempo de reclamar.'),
  T('O altar aceita ecos. São o que os libertos deixam ao subir. Use bem; eles já não precisam.'),
  T('Kurogane tinha três mil lareiras. Hoje conto quatro, e uma é a minha.',s=>!(s.freed>=4||s.saved||s.wins)),
  T('Lá fora, escute antes de olhar. O capim alto esconde você tão bem quanto esconde o resto.'),
  T('Não são bandidos. Bandido cansa e vai para casa. Esses esqueceram onde era.'),
  T('Se um deles agradecer ao cair, responda. Educação não morre.'),
  T('Yokai não tem passo. Se o chão não reclama e a nuca gela, é um deles.'),
  T('Toquei o sino e você veio. Funciona melhor que gritar.'),
  // conforme a jornada
  T('Primeira volta. A mão treme, a comida perde o gosto. Passa. A comida, não.',s=>s.deaths===1,9,{once:1,id:'morte1'}),
  T('Se servir de consolo, você morreu mais longe do que os outros costumavam morrer.',s=>s.deaths===2,8,{once:1,id:'morte2'}),
  T('Cinco voltas. Comecei a deixar a porta encostada. Economiza a dobradiça.',s=>s.deaths>=5,7,{once:1,id:'morte5'}),
  T('Dez. Parei de perguntar se doeu. Você parou de mentir que não.',s=>s.deaths>=10,7,{once:1,id:'morte10'}),
  T('Vinte e cinco vezes, e você ainda limpa os pés antes de entrar. Alguém criou você direito.',s=>s.deaths>=25,7,{once:1,id:'morte25'}),
  T('Não chegou nem ao segundo caminho. Culpe a névoa, que eu confirmo.',s=>s.lastDeath&&s.lastStage<=1&&s.deaths>1,4),
  T('Voltou com cheiro de resina. Já é a parte funda da floresta. Ele deve ter ouvido você chegar.',s=>s.lastDeath&&s.lastStage===3,4),
  T('Então encontrou o portão. Ele é grande, eu sei. O chão me contou.',s=>s.bossDeaths===1&&s.lastBoss,9,{once:1,id:'goro1'}),
  T('Gorō ergue a clava bem alto antes de descer. Quem carrega peso por tanto tempo fica previsível.',s=>s.lastBoss&&!s.wins,5),
  T('Aparar ferro com ferro parece loucura. Loucura é ficar parado embaixo dele.',s=>s.bossDeaths>=2&&!s.wins,4),
  T('Ele disse o seu nome? Não precisa responder. Você derramou o chá.',s=>s.bossDeaths>=3,6,{once:1,id:'goroNome'}),
  T('A floresta está quieta. Quieta de verdade. Coma alguma coisa, você fez por merecer o arroz queimado.',s=>s.wins===1&&s.lastWin,10,{once:1,id:'vitoria1'}),
  T('Gorō caiu e o sino tocou do mesmo jeito. Faltam três companheiros, e a água já chegou ao segundo degrau.',s=>s.wins>=1,7,{once:1,id:'selo'}),
  T('Na Vila Alagada há uma dama que chama cada afogado pelo nome. Dizem que a lista dela tem uma linha em branco.',s=>s.wins>=1,6,{once:1,id:'shizuku'}),
  T('A névoa vestiu Gorō de novo. Não deixa ninguém ir. Solte outra vez, até o senhor dela cair.',s=>s.wins>=2,5,{once:1,id:'vitoria2'}),
  T('Trouxe água nas sandálias. A Vila Alagada fica a dois dias daqui. Ficava.',s=>s.wins>=2,2),
  T('Cem almas soltas. Acendi incenso para cada uma. O incenso acabou na quadragésima.',s=>s.kills>=100,6,{once:1,id:'cem'}),
  T('Quando você entra, a poeira se levanta como se reconhecesse um dono. Bobagem de velha.',s=>s.kills>=250,5,{once:1,id:'dono'}),
  T('Você falou dormindo. Era uma ordem. Só tinha três palavras.',s=>s.deaths>=7,6,{once:1,id:'ordem'}),
  T('Pergunte de que lado ficava a tranca do Santuário. Não a mim. Pergunte a quem estava lá dentro.',s=>s.wins>=1&&s.deaths>=8,6,{once:1,id:'tranca'}),
  T('Já fui eu que abri a porta para você, da primeira vez? Engraçado. Não me lembro de ter aberto.',s=>s.wins>=2&&s.deaths>=5,5,{once:1,id:'porta'}),
  T('Voltou andando, sem morrer. Que falta de costume. Tire o barro das sandálias mesmo assim.',s=>s.lastQuit,8)
];

const INTRO_GORO=[
  K('Pare aí. Este portão não abre.'),
  R('Gorō? Sou eu.'),
  K('Eu sou o portão. Esta armadura diz que sou.'),
  K('Naquela noite me mandaram soltar a tranca e eu soltei. Contei os que entraram. Depois contei os nossos.'),
  R('Quem mandou?'),
  K('Agora ninguém passa. Se ninguém passar, aquela noite não chega ao fim.')
];
const OUTRO_GORO=[
  K('Ah. Então é assim que se abre.'),
  K('Ren. É você. A casca rachou e eu lembrei o seu nome.'),
  R('Quem deu a ordem, Gorō?'),
  K('Estava escuro, havia crianças chorando do lado de fora. A voz disse: “Abra. São nossos.”'),
  K('Fiquei anos tentando esquecer essa voz. Hoje ela me perguntou quem foi.'),
  R('…'),
  K('Siga a água. Shizuku guardou o nome de todos. Leia o último.'),
  Y('Ouviu? Ele riu enquanto subia. A névoa vai tentar buscá-lo, mas hoje ele está solto.')
];
// main.js lê .goro na hora da luta: da segunda vez em diante as falas são curtas e mudam com a Badalada
export const BOSS_INTRO={get goro(){return goroIntro(globalThis.__G,INTRO_GORO);}},BOSS_OUTRO={get goro(){return goroOutro(globalThis.__G,OUTRO_GORO);}};

export const MISSION_LINES={
  caca:[Y('Um Capitão Esquecido acampou no meio da estrada. Nem ele lembra o próprio nome.'),Y('Solte-o, e os outros ficam sem ordem. Vá pelo capim, se quiser escolher quem cai primeiro.')],
  resgate:[Y('Três pessoas em jaulas, vivas. Yokai não mata o que quer guardar.'),Y('Abra as três. Eu sei contar até três, não me volte com duas.')],
  defesa:[Y('Há um altar aceso no caminho, o único nesta margem. A névoa quer apagar.'),Y('Eles vêm em três levas. Fique perto da chama. Você já fez isso antes, só que sem mim para avisar.')]
};

export const DEATH_LINES=[
  'A névoa dobrou o seu corpo com cuidado, como quem guarda uma roupa.',
  'O capim se fechou sobre a trilha. Ao longe, alguém puxou a corda do sino.',
  'Você caiu olhando para a estrada. Ela já estava mudando de lugar.',
  'A última coisa que ouviu foi uma vassoura, muito longe, varrendo degraus.',
  'Desta vez não doeu. Foi isso que assustou.',
  'A névoa quis guardar você. O sino chegou antes.',
  'As brasas da tocha duraram um pouco mais que você.',
  {text:'Então morrer é isto: um sino, e depois o cheiro de chá queimado.',when:s=>s.deaths===0,p:9,once:1,id:'d0'},
  {text:'O Portão de Ferro voltou para o seu lugar e recomeçou a contar.',when:(s,G)=>G.run?.stage===4,p:6},
  {text:'Gorō baixou a clava devagar. Parecia esperar que você dissesse alguma coisa.',when:(s,G)=>G.run?.stage===4,p:6},
  {text:'A primeira curva da estrada foi também a última.',when:(s,G)=>G.run?.stage===1&&(G.run?.time??999)<150,p:4},
  {text:'Tantos ficaram pelo caminho hoje que a névoa demorou a encontrar você.',when:(s,G)=>(G.run?.kills??0)>=25,p:4},
  {text:'No escuro, uma voz conhecida disse: “Abra.” Você quase respondeu.',when:s=>s.deaths>=6,p:3},
  {text:'Por um instante houve fogo na escada, e você estava do lado de dentro.',when:s=>s.deaths>=9,p:3},
  {text:'Você soltou a espada e voltou pela trilha. A névoa não gosta de contas em aberto.',when:(s,G)=>!!G.quit,p:12}
];
export const VICTORY_LINES=[
  'O portão caiu. Atrás dele não havia estrada, só água parada refletindo um céu que não era o de hoje.',
  'A armadura caiu vazia. Por um instante havia só um homem, de joelhos, com as mãos abertas.',
  'A névoa recuou até a linha dos pinheiros e parou ali, como quem espera a vez de falar.',
  {text:'O primeiro nó da névoa se desfez. Na Vila Alagada, Dama Shizuku molhou o pincel e procurou uma linha em branco.',when:s=>!s.wins,p:9,once:1,id:'v0'},
  {text:'De novo o portão, de novo a queda. Desta vez ele sorriu antes, como quem reconhece os passos.',when:s=>s.wins>=1,p:4},
  {text:'O riacho subiu mais um degrau. Alguém, dentro d’água, está chamando os mortos, um por um.',when:s=>s.wins>=2,p:4}
];

// need = o que falta, para a tela de crônicas
const C=(id,title,text,hint,need)=>({id,title,text,hint,need,cond:s=>Object.keys(need).every(k=>(k==='bless'?s.bless.length:s[k])>=need[k])});
export const CHRONICLES=[
  C('escada','A escada','Ren, guarda da porta interna, foi encontrado no sétimo degrau, com onze flechas no corpo. Estava de costas para os inimigos. O escriba anotou o fato e, abaixo, a palavra “engano”.','Morra uma vez.',{deaths:1}),
  C('sino','O sino sem corda','O sino perdeu a corda no incêndio. A monja Tae toca assim mesmo, com o cabo da vassoura. Antes de cada badalada, alguém respira fundo.','Morra três vezes.',{deaths:3}),
  C('brasas','Anotações de um vigia','“Passaram soldados com armaduras que só vi em pintura velha. Não comem, não dormem. Perguntam sempre se o portão do Santuário continua aberto.”','Liberte 25 yokais.',{kills:25}),
  C('goro_carta','Carta de Gorō à irmã','“Deram-me o portão da floresta. É um serviço simples: quando a voz certa manda, eu abro; quando não manda, eu sou parede. Nunca errei de voz.”','Enfrente Gorō.',{bossSeen:1}),
  C('quatro','Os juramentos','Ren guardaria a porta; Gorō, o portão; Shizuku, os nomes; os Gêmeos Corvo, a torre. Juraram juntos. Na mesma noite, nenhum voltou para jantar.','Receba 5 bênçãos diferentes.',{bless:5}),
  C('vila','Os que vieram do vale','Na noite do cerco, a névoa cobriu o vale. Duzentas pessoas subiram a encosta pedindo abrigo. A ordem era clara: portões fechados até o amanhecer.','Liberte 60 yokais.',{kills:60}),
  C('tranca','Sobre a tranca','O carpinteiro examinou o portão depois do fogo. A tranca não foi arrombada. Foi erguida com as duas mãos e encostada na parede, sem pressa, por alguém que pretendia devolvê-la.','Morra oito vezes.',{deaths:8}),
  C('ferro','Depoimento do Portão de Ferro','“Abri porque reconheci quem mandava. Entraram os do vale. Entre eles havia homens sem sombra. Só reparei nisso depois, quando já não adiantava reparar.”','Vença Gorō uma vez.',{wins:1}),
  C('lista','A lista de Shizuku','A dama escreveu o nome de cada morto do Santuário. São duzentos e doze. Ao terminar, deixou o pincel de molho e uma linha vazia. “Este ainda não sabe”, explicou.','Vença Gorō uma vez e receba 10 bênçãos diferentes.',{wins:1,bless:10}),
  C('crianca','O que a criança viu','“O moço da porta se abaixou e disse que podia parar de chorar, que ele ia dar um jeito. Tinha o cabelo preso e uma lança nas costas. Depois ele gritou para o gigante.”','Liberte 150 yokais.',{kills:150}),
  C('manto','Inventário do quarto da guarda','Uma cama arrumada. Um manto claro. Uma chave do portão interno, fora do gancho. Uma carta começada: “Mestre, assumo sozinho a”. O resto do papel está em branco.','Morra quinze vezes.',{deaths:15}),
  C('vassoura','Caderno de Tae','“Ele perguntou de novo quem abriu. Eu disse que não sei. Uma cega pode dizer que não viu sem mentir. Mas eu estava acordada, e conheço aquela voz.”','Vença Gorō duas vezes.',{wins:2}),
  C('ordem','Três palavras','“Abra. São nossos.” Metade dizia a verdade. Você acorda com as três palavras na boca e não sabe se as ouviu ou se as disse.','Vença Gorō três vezes e morra vinte vezes.',{wins:3,deaths:20}),
  C('telhado','Contas do telhado','Telhas: quarenta e uma. Pregos: os que saíram tortos do incêndio, endireitados um a um. O carpinteiro cobrou metade. A outra metade, disse, ele devia ao moço da porta.','Reerga a casa principal.',{casa:1}),
  C('brasa','A brasa da forja','Quando limparam a forja, havia brasa viva debaixo de anos de cinza. Tae disse que forja boa não apaga. Depois lavou as mãos, que estavam pretas de carvão fresco.','Reerga a forja.',{forja:1}),
  C('placa','A placa do dojo','No verso da placa caída, uma lista de alunos em letra miúda. Dezenove nomes. Ao lado de cada um, a mesma mão anotou a altura, para encomendar as roupas do ano seguinte.','Reerga o dojo.',{dojo:1}),
  C('vigesimo','O vigésimo nome','Alguém escreveu um nome novo embaixo dos dezenove, a carvão. A letra é ruim. Tae pediu que lessem em voz alta, depois pediu de novo.','Aceite 2 alunos no dojo.',{alunos:2}),
  C('escala','A escala da noite','“Porta interna: Ren. Pediu para trocar o turno com Saburo, que tinha a filha doente no vale. Troca aprovada.” O papel foi dobrado tantas vezes que rasgou no nome.','Leve um aluno ao nível 5.',{nivel:5}),
  C('licao','A lição que falta','Um aluno perguntou por que o dojo ensina a abrir portas, se é uma escola de guarda. Ren respondeu que fechar qualquer um sabe. Ficou o resto do dia calado.','Crie um laço forte com um aluno.',{laco:16}),
  ...CHRON2.map(c=>C(...c)),
  C('degrau','O sétimo degrau','De costas para os inimigos, de frente para a porta: era assim que se ficava para segurá-la aberta. Os últimos quarenta do vale passaram por baixo do seu braço.','Liberte 400 yokais e vença Gorō três vezes.',{kills:400,wins:3})
];

export const LOADING_TIPS=[
  'Aparar no instante do golpe abala a postura do inimigo. Quando ela quebra, chegue perto e finalize.',
  'Segurar a guarda bloqueia, mas gasta fôlego. Sem fôlego, a guarda se abre.',
  'Inimigo que brilha em vermelho prepara um golpe que a guarda não segura. Esquive.',
  'O capim alto esconde você. Agachar não é preciso, correr é má ideia.',
  'Yokai vencido não morre de novo: se solta. É para isso que o sino traz você de volta.',
  'Os yokais não querem matar os presos. Querem levá-los de volta.',
  'Arqueiros recuam quando você avança. Uma flecha resolve a discussão.',
  'O golpe pesado carregado demora. Guarde para quem acabou de errar.',
  'Os frascos não enchem sozinhos entre os caminhos. Procure ervas pela mata.',
  'Caminhos com presságios são mais duros e rendem mais ecos.',
  'Ecos ficam com você mesmo na derrota. Leve-os ao altar do Santuário.',
  'Trave a mira contra um só inimigo. Contra muitos, mantenha os olhos livres.',
  'Tae diz que o segredo do chá é a água. A água vem do riacho. O riacho anda estranho.',
  'A mata nunca se repete. Os erros, às vezes.',
  'Madeira, pedra, ferro, seda e ervas só se acham nas jornadas. A casa cuida do resto.',
  'Cair não custa tudo: parte dos materiais sempre volta com você. Uma casa melhor guarda mais.',
  'Cada caminho promete dois materiais. Escolha pelo que falta em casa.',
  'Um aluno só acompanha você por vez. Os outros treinam enquanto você viaja.',
  'Aluno caído pode ser reerguido uma vez por fase. Fique perto dele.',
  'Treinar o aluno no próprio talento rende mais força e mais experiência.',
  'Sobraram ecos? O altar do quintal transforma ecos em vida, fôlego e dano que você não perde.',
  'Leve e depois pesado derruba. Leve, leve e pesado lança ao ar. O golpe seguinte alcança.',
  'Atacar correndo fecha a distância. Atacar recuando abre.',
  'Uma refeição escolhida no portão vale pela jornada inteira.',
  'Alunos em expedição voltam sozinhos, dias depois, com material.',
  'Cada Badalada deixa a jornada mais dura e mais rica. Ela pode ser baixada quando quiser.'
];

const recent=new Map();// memória curta quando não há meta
const EMPTY={oficina:0,cozinha:0,horta:0,badalada:0,pedidos:0,gato:0,enfeites:0,casa:0,forja:0,dojo:0,alunos:0,nivel:0,laco:0,armas:0,tecnicas:0,runs:0,deaths:0,wins:0,kills:0,bossDeaths:0,bossSeen:0,lastStage:0,bless:[]};
/** Escolhe uma fala do grupo: prefere as condições mais específicas e evita as já ouvidas há pouco. Devolve string. */
export function pickLine(G,group){
  if(!group)return'';if(typeof group==='string')return group;const L=Array.isArray(group)?group:[group];if(!L.length)return'';
  const d=G?.meta?.data,s={...EMPTY,...(d?.stats||{})},said=d?(d.said=d.said||{}):{};
  const key=l=>l.id||(typeof l==='string'?l:l.text||'').slice(0,24);let seen=recent.get(group);if(!seen)recent.set(group,seen=[]);
  let c=L.filter(l=>{if(l==null)return false;if(typeof l==='string')return true;if(l.once&&(said[key(l)]||seen.includes(key(l))))return false;if(l.when){try{return!!l.when(s,G||{});}catch(e){return false;}}return true;});
  if(!c.length)c=L.filter(l=>l!=null&&!l?.when);if(!c.length)c=[L[0]];
  const keep=Math.min(seen.length,Math.max(0,Math.floor(c.length*.7)));const last=keep?seen.slice(-keep):[];const f=c.filter(l=>!last.includes(key(l)));if(f.length)c=f;
  const top=Math.max(...c.map(l=>l.p||1));// uma fala única pendente vem primeiro; entre as demais, prioridade é peso
  const uniq=c.filter(l=>l.once&&(l.p||1)===top);let pick;
  if(uniq.length)pick=uniq[0];else if(top>=8)pick=c.find(l=>(l.p||1)===top);
  else{let w=c.reduce((a,l)=>a+(l.p||1),0)*Math.random();pick=c[c.length-1];for(const l of c){w-=l.p||1;if(w<=0){pick=l;break;}}}
  const k=key(pick);seen.push(k);if(seen.length>24)seen.shift();if(pick.once&&d){said[k]=1;try{G.meta.save?.();}catch(e){}}
  return typeof pick==='string'?pick:String(pick.text||'');
}

export * from './story_home.js';

// ---- Vila Alagada (textos em story_alagada.js)
for(const c of CRONICAS_ALAGADA)CHRONICLES.push(C(c.id,c.title,c.text,c.hint,c.need));
Object.defineProperty(BOSS_INTRO,'shizuku',{enumerable:true,get:()=>(globalThis.__G?.meta?.data?.stats?.shizukuWins?SHIZUKU.revanche:SHIZUKU.antes)});
Object.defineProperty(BOSS_OUTRO,'shizuku',{enumerable:true,get:()=>[...SHIZUKU.libertacao,...REGISTRO.linhas.map((t,i)=>({who:REGISTRO.titulo,text:i===REGISTRO.linhas.length-1?t+' ______':t})),REGISTRO.nota]});
// ---- Montanha Nevada (textos em story_montanha.js): a libertação toca dentro do chefe; depois vem o livro de sinais
for(const c of CRONICAS_MONTANHA)CHRONICLES.push(C(c.id,c.title,c.text,c.hint,c.need));
Object.defineProperty(BOSS_INTRO,'gemeos',{enumerable:true,get:()=>{const V=GEMEOS.revanche;return globalThis.__G?.meta?.data?.stats?.gemeosWins?V[Math.random()*V.length|0]:GEMEOS.antes;}});
Object.defineProperty(BOSS_OUTRO,'gemeos',{enumerable:true,get:()=>[...LIVRO_DE_SINAIS.linhas.map((t,i)=>({who:LIVRO_DE_SINAIS.titulo,text:i===LIVRO_DE_SINAIS.linhas.length-1?t+' ______':t})),LIVRO_DE_SINAIS.nota]});
// ---- Castelo em Cinzas (textos em story_castelo.js): a revelação toca dentro do chefe
for(const c of CRONICAS_CASTELO)CHRONICLES.push(C(c.id,c.title,c.text,c.hint,c.need));
Object.defineProperty(BOSS_INTRO,'general',{enumerable:true,get:()=>{const V=GENERAL.revanche;return globalThis.__G?.meta?.data?.stats?.generalWins?V[Math.random()*V.length|0]:GENERAL.antes;}});
BOSS_OUTRO.general=[];
