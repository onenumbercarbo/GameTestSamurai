// Contexto do mundo: abertura narrada por Tae, perguntas que Ren pode fazer a ela e sussurros da primeira vez.
// Texto final do orquestrador. Não revelar quem abriu o portão: isso pertence às crônicas.
export const CUT=[
  {id:'santuario',lines:['Kurogane tinha três mil lareiras e um sino que separava a noite do dia.','Eu cuidava do sino. Meu nome é Tae. Não enxergo há trinta anos, então conto como ouvi.']},
  {id:'cerco',lines:['Numa noite de cerco, com o vale em chamas, alguém abriu o portão por dentro.','Entrou quem pedia abrigo. Entrou também quem trazia lâmina.']},
  {id:'queda',lines:['Ren guardava a porta. Ficou nela até não ter mais com o que ficar de pé.']},
  {id:'sino',black:true,lines:['Ninguém tocou o sino. Ele tocou assim mesmo.','Desde então aquela noite não termina. Toda aurora a névoa muda as estradas, e Ren volta.']},
  {id:'generais',lines:['Quatro generais prendem a província àquela noite, cada um com um selo.','O mais próximo é Gorō, o Portão de Ferro. Enquanto ele vigiar, nada passa.']},
  {id:'torii',lines:['A névoa muda tudo, menos um torii. É por eles que se atravessa.','Do outro lado há gente presa. A névoa leva quem ninguém procura. Então nós procuramos.']},
  {id:'casa',lines:['A névoa também não toca no que alguém está cuidando. Por isso uma casa, uma forja, um dojo.','E quando o último selo cair, talvez Ren não volte mais. Alguém precisa aprender a guardar a porta.']}];
// conversa logo depois da abertura, só para quem começa agora
export const WAKE=[
  {who:'Tae',text:'Acordou. Devagar. Quem morre costuma levantar rápido demais e cair de novo.'},
  {who:'Ren',text:'Quanto tempo eu dormi?'},
  {who:'Tae',text:'Uma noite. A mesma de sempre.'},
  {who:'Ren',text:'O que eu preciso fazer?'},
  {who:'Tae',text:'Atravesse o torii. Traga madeira, ferro e quem estiver preso. Se cair, você volta. Mais sujo, mas volta.'},
  {who:'Ren',text:'E Gorō?'},
  {who:'Tae',text:'Está no fim da estrada. Ela muda, ele não. E leve sua lança, já tropecei nela duas vezes.'}];
// Perguntas a Tae. when(s,h): s = estatísticas, h = G.home. Sem when: sempre disponível.
const Y=t=>({who:'Tae',text:t}),R=t=>({who:'Ren',text:t});
export const ASK=[
  {id:'tae',q:'Quem é você?',a:[Y('Tae. Sou monja e cuido do sino deste Santuário. Ou cuidava. Ele parou de precisar de mim.'),Y('Sou a única que ficou aqui dentro naquela noite e saiu andando. Alguém tinha de varrer.')]},
  {id:'noite',q:'O que aconteceu naquela noite?',a:[Y('O vale queimava. Duzentas pessoas subiram a encosta pedindo abrigo, e a ordem era portão fechado.'),Y('Alguém ergueu a tranca por dentro. Entraram os do vale e, no meio deles, os homens do cerco.'),R('Quem abriu?'),Y('Uma cega pode dizer que não viu. É o que eu digo.')]},
  {id:'volta',q:'Por que eu sempre volto?',a:[Y('Você caiu na escada, e o sino tocou sozinho. Desde então, toda aurora ele toca e você está de volta.'),Y('A noite ficou presa, e você ficou dentro dela. Para sair, é preciso quebrar os quatro selos.')]},
  {id:'jornada',q:'Por que preciso partir em jornadas?',a:[Y('Gorō guarda o primeiro selo no fim da estrada, e a névoa não deixa a estrada quieta. Só se chega andando.'),Y('No caminho estão a madeira, o ferro e as pessoas. Aqui dentro só há poeira, e dela eu dou conta.')]},
  {id:'portal',q:'O que são os portais?',a:[Y('São torii, portões que os antigos plantaram antes do sino. A névoa muda montanha de lugar, mas não move um torii.'),Y('Quando você resolve o que prende um lugar, o torii dele acende e leva adiante. Antes disso, é só madeira.')]},
  {id:'presos',q:'Por que libertar os prisioneiros?',a:[Y('A névoa leva quem ninguém procura. Quem está numa jaula, esquecido, é o próximo.'),Y('Os capitães prendem todo mundo que passa na estrada. Gorō mandou não deixar passar, e eles obedecem do jeito deles.'),Y('Gente solta acende lareira. Cada lareira acesa empurra a névoa um passo para trás.')]},
  {id:'alunos',q:'Por que treinar alunos?',a:[Y('Porque você é um só, e são quatro generais.'),Y('E porque, quando o último selo cair, a noite acaba. Não sei se você acaba com ela.'),R('E a casa?'),Y('Exato. Alguém precisa saber guardar a porta.')]},
  {id:'casa',q:'Por que reerguer a casa?',a:[Y('A névoa refaz a mata toda noite, mas não mexe no que alguém está cuidando. Já testei com um vaso.'),Y('Forja, dojo, telhado: cada um deixa você ir mais longe. E eu durmo melhor sem goteira.')]},
  {id:'ecos',q:'O que são os ecos?',a:[Y('É o que sobra de quem cai preso nesta noite. Um pouco de força, um pouco de voz.'),Y('Leve ao altar. Eles viram fôlego, mão firme, mais tempo de pé. É melhor do que ficarem vagando.')]},
  {id:'bencaos',q:'De onde vêm as bênçãos?',a:[Y('Quando um torii acende, o sino responde. Ele empresta algo a você: vento, ferro, chama ou lua.'),Y('É empréstimo. Quando a jornada termina, ele pega de volta.')]},
  {id:'generais',q:'Quem são os quatro generais?',a:[Y('Quatro que juraram, como você. Um guardaria a porta, uma os nomes, dois o céu. O último guardaria o silêncio.'),Y('Gorō, na Floresta de Pinheiros. Dama Shizuku, na Vila Alagada. Os Gêmeos Corvo, na montanha. E um que não tem rosto.'),Y('Não são monstros. São gente que não conseguiu sair daquela noite. Bata com respeito.')]},
  {id:'badalada',q:'O que são as Badaladas?',when:(s,h)=>h.bell().max>=1,a:[Y('Com o selo de Gorō rachado, o sino aceita ser tocado de novo. Quanto mais fundo o toque, mais fundo você entra na noite.'),Y('Lá embaixo tudo é mais forte, inclusive o que você traz de volta.')]}];
// sussurros da primeira vez: aparecem uma vez, sem parar o jogo. chave = flag 'w_'+id
export const WHISPER={
  preso:'Um a menos para a névoa levar. Continue procurando.',
  portal:'O torii acendeu: este lugar não prende mais você. Atravesse.',
  bencao:'O sino responde a cada torii aceso. Escolha o que ele empresta.',
  material:'Leve o que encontrar. Isso vira parede, lâmina e telhado em casa.',
  eco:'Ouviu? É o eco de quem caiu. Guarde para o altar.',
  queda:'O sino tocou. Você voltou, como toda aurora.'};
