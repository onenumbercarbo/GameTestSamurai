# Névoa de Kurogane

Roguelite de samurai em 3D para o navegador (Three.js, sem instalação). Versão de teste.

**Jogar:** https://onenumbercarbo.github.io/GameTestSamurai/kurogane/

- **Celular:** jogue com a tela deitada. Direcional à esquerda, câmera arrastando à direita, botões de luta no canto.
- **Computador:** WASD move, mouse gira a câmera, clique esquerdo golpe leve, clique direito golpe pesado, F apara, Espaço esquiva, R arco, E interage, Q cura, T trava a mira.
- **Combos:** termine golpes leves com um pesado. A lista completa fica na pausa.
- **Se travar:** Pausa > Opções > qualidade baixa. "Mostrar desempenho" exibe os quadros por segundo.

O progresso fica salvo no navegador de cada jogador.

Para rodar localmente, sirva a pasta por HTTP (por exemplo, `python3 -m http.server`) e abra `index.html`. O jogo carrega o Three.js e as fontes pela internet.
