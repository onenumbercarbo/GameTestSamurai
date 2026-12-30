// Contexto do mundo: abertura narrada por Tae, perguntas que Ren pode fazer a ela e sussurros da primeira vez.
// Cânone: séculos após uma guerra civil sem sepultura, a Névoa de Kurogane (cheiro de ferro oxidado) vazou das fendas da terra;
// espíritos/yokais fracos demais para a luz do dia usam armaduras e restos como receptáculos e possuíram os amigos de Ren. Ren caiu na escada e o sino da Tae o traz de volta.
// Segredo: não revelar quem mandou abrir o portão. Só pistas; a revelação fica para o castelo.
export const CUT=[
  {id:'paz',lines:['Kurogane ao entardecer. Arroz no fogo, gente na rua, um sino respondendo ao outro.','Eu sou Tae. Toco o sino do Santuário. Não enxergo há trinta anos, então conto como ouvi.']},
  {id:'sinos',lines:['Numa tarde, os outros sinos pararam. Um depois do outro.']},
  {id:'origem',lines:['Séculos atrás houve uma guerra que ninguém enterrou. O rancor nunca secou.','Das fendas da terra subiu uma névoa densa, com cheiro de ferro oxidado — a Névoa de Kurogane.']},
  {id:'nevoa',lines:['Fracos demais para a luz do dia, os yokais vestiram armaduras vazias e restos de samurais, ashigarus e generais.','Não vinham matar. Vinham prender, para que ninguém mais fosse embora.']},
  {id:'familias',lines:['As famílias correram para o Santuário. O portão estava fechado. Era a ordem.']},
  {id:'voz',who:'Uma voz',lines:['“Abra. São nossos.”']},
  {id:'portao',lines:['O portão abriu. As famílias entraram. A névoa entrou junto.']},
  {id:'escada',lines:['Ren ficou sozinho na escada, para dar tempo aos outros.','Lutou até o fim. Não resistiu.']},
  {id:'jaulas',lines:['A névoa fechou. Desde então, ninguém morre nem parte. Fica preso.']},
  {id:'sino',black:true,lines:['Na aurora, eu toquei o sino.']},
  {id:'olhos',lines:['E Ren abriu os olhos.']},
  {id:'tae',lines:['Voltou para guardar a vila e libertar todo mundo.','Os vivos, das jaulas. Os mortos, das armaduras.']}];
// conversa logo depois da abertura, só para quem começa agora
export const WAKE=[
  {who:'Tae',text:'Devagar. Quem volta costuma levantar rápido demais e cair de novo.'},
  {who:'Ren',text:'Eu morri.'},
  {who:'Tae',text:'Morreu. Toquei o sino até você cansar de estar morto.'},
  {who:'Ren',text:'O que eu preciso fazer?'},
  {who:'Tae',text:'Atravesse o torii. Solte quem está preso, dos dois tipos. Traga madeira e ferro. Se cair, eu toco de novo.'},
  {who:'Ren',text:'E Gorō?'},
  {who:'Tae',text:'Era o porteiro. Agora é uma armadura com Gorō dentro, no fim da estrada. Leve sua lança, já tropecei nela duas vezes.'}];
// Perguntas a Tae. when(s,h): s = estatísticas, h = G.home. Sem when: sempre disponível.
const Y=t=>({who:'Tae',text:t}),R=t=>({who:'Ren',text:t});
export const ASK=[
  {id:'tae',q:'Quem é você?',a:[Y('Tae. Monja, cega, e quem toca o sino deste Santuário.'),Y('Naquela noite fui a única que ficou viva aqui dentro. Alguém tinha de varrer.')]},
  {id:'noite',q:'O que aconteceu naquela noite?',a:[Y('A névoa desceu com os yokais dentro. As famílias subiram pedindo abrigo, e a ordem era portão fechado.'),Y('Alguém mandou abrir. Elas entraram, e as sombras entraram junto.'),R('Quem mandou?'),Y('Uma cega pode dizer que não viu. É o que eu digo.')]},
  {id:'yokais',q:'O que são os yokais?',a:[Y('Espíritos errantes e yokais menores, fracos demais para aguentar a luz do dia.'),Y('Dentro da névoa, eles se fundem às armaduras vazias e aos restos de samurais, ashigarus e generais. Misturam espada humana com o que não é humano.'),Y('O senhor deles veste a armadura do primeiro guardião de Kurogane, o esquecido. Vencido, um yokai abre a armadura e a alma se solta. Às vezes agradece.')]},
  {id:'nevoa',q:'O que é a névoa?',a:[Y('O rancor de uma guerra civil que ninguém enterrou. Séculos depois, vazou das fendas da terra com cheiro de ferro oxidado — Kurogane.'),Y('Ela troca as estradas, come lembrança e fecha jaula. E não deixa ninguém morrer nem partir. Parece bondade. Pergunte a quem está lá dentro.')]},
  {id:'volta',q:'Por que eu volto?',a:[Y('Porque eu toco o sino toda aurora, e você escuta.'),Y('A névoa não deixa você partir. O sino não deixa ela ficar com você.'),Y('E você volta para guardar a vila e soltar os outros. Teimosia também puxa.')]},
  {id:'jornada',q:'Por que preciso partir em jornadas?',a:[Y('Gorō guarda o primeiro nó da névoa no fim da estrada, e ela não deixa a estrada quieta. Só se chega andando.'),Y('No caminho estão a madeira, o ferro e as pessoas. Aqui dentro só há poeira, e dela eu dou conta.')]},
  {id:'portal',q:'O que são os portais?',a:[Y('São torii, portões que os antigos plantaram antes do sino. A névoa muda montanha de lugar, mas não move um torii.'),Y('Quando você resolve o que prende um lugar, o torii dele acende e leva adiante. Antes disso, é só madeira.')]},
  {id:'presos',q:'Por que libertar os prisioneiros?',a:[Y('Na névoa, quem ninguém procura vai se esquecendo. Esqueceu o próprio nome, fica para sempre.'),Y('Os yokais não querem matar ninguém. Querem guardar. É a parte ruim.'),Y('Gente solta acende lareira. Cada lareira acesa empurra a névoa um passo para trás.')]},
  {id:'alunos',q:'Por que treinar alunos?',a:[Y('Porque você é um só, e eles são um exército de séculos.'),Y('E porque, quando o senhor deles cair, a noite acaba. Não sei se você acaba com ela.'),R('E a casa?'),Y('Exato. Alguém precisa saber guardar a porta.')]},
  {id:'casa',q:'Por que reerguer a casa?',a:[Y('A névoa refaz a mata toda noite, mas não mexe no que alguém está cuidando. Já testei com um vaso.'),Y('Forja, dojo, telhado: cada um deixa você ir mais longe. E eu durmo melhor sem goteira.')]},
  {id:'ecos',q:'O que são os ecos?',a:[Y('É o que uma alma solta deixa para trás. Um pouco de força, um pouco de voz.'),Y('Leve ao altar. Eles viram fôlego, mão firme, mais tempo de pé. É melhor do que ficarem largados por aí.')]},
  {id:'bencaos',q:'De onde vêm as bênçãos?',a:[Y('Quando um torii acende, o sino responde. Ele empresta algo a você: vento, ferro, chama ou lua.'),Y('É empréstimo. Quando a jornada termina, ele pega de volta.')]},
  {id:'generais',q:'Quem eram eles?',a:[Y('Seus amigos. Gorō, o porteiro. Shizuku, que guardava o registro dos nomes. Os Gêmeos Corvo, vigias da torre.'),Y('Naquela noite, foram possuídos e aprisionados pelos yokais dentro de armaduras antigas.'),R('Então vou lutar contra eles.'),Y('Contra a armadura. Quando ela abrir, eles voltam a si por um instante. Bata com respeito.')]},
  {id:'badalada',q:'O que são as Badaladas?',when:(s,h)=>h.bell().max>=1,a:[Y('Com o selo de Gorō rachado, o sino aceita ser tocado de novo. Quanto mais fundo o toque, mais fundo você entra na noite.'),Y('Lá embaixo tudo é mais forte, inclusive o que você traz de volta.')]}];
// sussurros da primeira vez: aparecem uma vez, sem parar o jogo. chave = flag 'w_'+id
export const WHISPER={
  preso:'Um a menos para a névoa guardar. Continue procurando.',
  portal:'O torii acendeu: este lugar não prende mais você. Atravesse.',
  bencao:'O sino responde a cada torii aceso. Escolha o que ele empresta.',
  material:'Leve o que encontrar. Isso vira parede, lâmina e telhado em casa.',
  eco:'Ouviu? Um deles se soltou e deixou um eco. Guarde para o altar.',
  queda:'O sino tocou. Você voltou, como toda aurora.'};
