// Textos das regiões, do mapa e das missões novas. Chaves por id; {n} {max} {nome} são preenchidos pelo jogo.
// Criado pela ESTRUTURA; o ROTEIRO pode reescrever os textos (as chaves ficam).
export const REGIOES={
  pinheiros:{nome:'Encosta dos Pinheiros',desc:'A trilha até o Portão de Ferro.'},
  alagada:{nome:'Vila Alagada',desc:'Telhados acima da água. Alguém ainda anota nomes.'},
  montanha:{nome:'Montanha Nevada',desc:'Duas sombras vigiam do alto da torre.'},
  castelo:{nome:'Castelo em Cinzas',desc:'O Senhor deles espera. Não tem rosto.'}};
REGIOES.vila=REGIOES.alagada;// apelido antigo
export const CHEFES={goro:'Gorō',shizuku:'Dama Shizuku',gemeos:'Gêmeos Corvo',general:'General Sem Rosto'};
export const MAPA={titulo:'A Província',sub:'Para onde Ren vai?',bloqueada:'A névoa cobre este caminho',seguir:'Partir',voltar:'Voltar',
  chefe:'Guardado por {nome}',melhor:'Melhor: fase {n} de 4',vencida:'Vencida {n}×',nova:'Ainda sem marca',nunca:'Ainda sem marca',recursos:'O que se traz daqui',
  lareiras:'Lareiras acesas',libertos:'{n} almas libertas',acender:'Acender uma lareira',acesa:'Uma janela se acendeu lá embaixo.'};
export const MISSOES={
  purificar:{nome:'Purificar',desc:'O santuário foi tomado. Apague três fogos-fátuos e purifique o altar.',
    trilhas:['Santuário','Rito','Incenso'],
    inicio:'Apague os três fogos-fátuos',objetivo:'Fogos-fátuos: {n} de {max}',guardado:'Afaste os guardiões do fogo',apagar:'Apagar o fogo-fátuo',apagado:'Um fogo a menos.',
    altar:'Segure o altar',segurar:'Purificando o altar: {n}%',parado:'Volte ao altar: {n}%',interrompido:'O rito quebrou. Recomece perto do altar.',fim:'Altar purificado. Siga até o portal',
    intro:[{who:'Tae',text:'Fogo azul em santuário é visita que não limpa os pés. Apague os três e fique no altar.'}]},
  escoltar:{nome:'Escoltar',desc:'Leve os moradores até o torii. Os yokais querem levá-los de volta.',
    trilhas:['Retorno','Comboio','Travessia'],
    inicio:'Encontre os moradores',objetivo:'Leve-os ao torii: {n} de {max} a salvo',medo:'Um morador travou de medo',calmar:'Acalmar',calmo:'Respirou. Já anda.',
    esperar:'Pedir que espere',seguir:'Chamar para andar',esperando:'Fica aqui. Eu volto.',andando:'Vamos.',salvo:'Um morador atravessou o torii.',puxado:'Estão levando um morador!',perdido:'A névoa levou um morador.',
    fim:'Quem podia passar, passou. Siga até o torii',falha:'A névoa levou todos',
    intro:[{who:'Tae',text:'Eles conhecem o caminho. O medo é que não. Fale baixo e ande perto.'}],
    falas:['Os sapatos ficaram. Eu não.','Disseram que ninguém vinha.','Minha mãe contava de você.']},
  selo:{nome:'Quebrar o Selo',desc:'Um pilar de névoa cega a área. Destrua as âncoras antes que a vista se feche.',
    trilhas:['Selo','Pilar','Cegueira'],
    inicio:'Chegue ao pilar de névoa',objetivo:'Âncoras: {n} de {max} quebradas',ancora:'Âncora',quebrada:'O selo estalou.',fechando:'A névoa está fechando',fim:'O selo quebrou. Siga até o portal',
    intro:[{who:'Tae',text:'Aquele pilar come a vista. As âncoras andam. Bata nelas antes de esquecer onde estão.'}]}};
// marcos da vila: o que a Tae diz quando mais janelas se acendem
export const LAREIRAS={tae:['De três mil lareiras, dá para contar nos dedos.','Já não cabem nos dedos. De três mil, é um começo.','Ruas inteiras acesas. Ouço panela de todo lado.','Quase uma vila de novo. Já dá para reclamar do barulho.']};// menos de 10, até 100, até 1000, mais
// ROTEIRO: o que a Tae escuta quando um yokai se solta ou um morador é salvo (sussurro, sem parar o jogo)
export const LIBERTOS=['Ouviu? Disse obrigado. Em português de trezentos anos atrás.','Mais um que achou a saída. Não limpou os pés, mas perdoo.','Esse chamou pela mãe e subiu. Deixe subir.',
  'A armadura caiu. O dono dela, não: subiu.','Ele perguntou se a guerra acabou. Eu disse que estamos cuidando.','Um nome a menos preso. Pena que não sei qual era.','Suspirou como quem tira sandália apertada.'];
export const RESGATADOS=['Um vivo a mais. Hoje tem mais uma boca para o meu chá ruim.','Essa pessoa sabe o próprio nome. Chegou a tempo.','Solto. Alguém vai acender lareira hoje.','Já está perguntando pelo arroz. Vai ficar bem.'];
