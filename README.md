# SIGNAL//ROOM — v0.6.0

Jogo de investigação em primeira pessoa: um quarto 3D, cinco computadores, peças para montar, cabos para conectar, uma segunda sala e dois finais.

## Como executar
Tudo roda localmente (Three.js e a fonte já estão na pasta `vendor/` e `assets/fonts/`). **Não precisa de internet.**

1. Extraia o ZIP e abra a pasta no VS Code.
2. Inicie um servidor local:
   - extensão **Live Server**, ou
   - `python -m http.server 8000` e acesse `http://localhost:8000`.

Não abra o `index.html` com `file://` (o navegador bloqueia módulos JavaScript).
Para publicar, envie a pasta inteira para a Vercel ou Netlify (site estático, sem build).

## Controles
**Celular/tablet (paisagem):** joystick à esquerda para andar · arrastar o dedo na tela para olhar · botão **E** para interagir · botão **☰** para pausar.

**Teclado e mouse:**
- **WASD** mover · **Mouse** olhar · **E** interagir / pegar peça · **ESC** pausar (no computador, fecha a tela)
- Menu: **W/S** ou setas para navegar, **ENTER** para confirmar

## Como jogar (resumo, sem spoilers de finais)
1. Rode `scan` no terminal do PC-01.
2. Leia os arquivos do PC-02 para obter a chave.
3. Pegue a RAM, conecte o cabo do rack, **monte a peça na bancada** (ache o slot certo nas anotações do PC-01) e use `unlock` no PC-03.
4. Pegue a placa óptica e **encaixe no slot correto** do PC-04. Há dois desfechos, dependendo do cabo de força.
5. Depois de ler `ecografia.txt`, a porta ao sul (atrás do ponto de partida) destranca. Entre na **Sala 02** e leia o epílogo no PC-05.
6. Em **NOVA SESSÃO**, tente o outro final.

## Estrutura do código
```
index.html          página e import map (Three.js local)
src/style.css       estilos (fonte local via @font-face)
src/main.js         menu, teclado/mouse, interação e laço principal
src/core.js         cena, câmera, renderizador e controles
src/world.js        quarto 3D, computadores, peças e cabos
src/screens.js      texturas animadas dos monitores
src/apps.js         desktop fictício: arquivos, terminal, rede, mensagens
src/touch.js        controles de toque (joystick, olhar, botões)
src/hardware.js     bancada de hardware (minigame arrastar/clicar)
src/audio.js        música do lobby, chuva/trovão e efeitos (Web Audio)
src/state.js        estado do jogo, HUD, toast e salvamento
src/dom.js          referências do DOM
src/game-state.js   regras puras (colisão, relógio, save) — testadas
vendor/three/       Three.js r160 (MIT)
tests/              testes automatizados
```

## Salvamento
O progresso é salvo no `localStorage` do navegador (posição, objetivo, inventário, peças e cabos). **CONTINUAR** retoma o save; **NOVA SESSÃO** apaga e recomeça; **DESLIGAR SISTEMA** limpa os dados locais.

## Testes
`node --test tests/game-state.test.mjs` (Node.js 22 ou posterior).

## Histórico
- **v0.6.0** — Ambiente sonoro do quarto (chuva, rumor grave e trovão distante) e 9 efeitos sonoros (pegar peça, cabo, encaixe, instalação, unlock, erro, porta trancada, porta, epílogo), todos gerados por código.
- **v0.5.0** — Sala 02 atrás da porta (destrancada ao fim do puzzle), PC-05 com epílogo e janela própria para cada final; colisão da porta; aviso para girar o aparelho em retrato; dicas de toque corrigidas.
- **v0.4.0** — Controles de toque para celular/tablet (joystick virtual, olhar arrastando, botões E e pausa) e menu compacto em telas baixas.
- **v0.3.0** — Bancada de hardware: ao instalar RAM e placa óptica, é preciso encaixar a peça no slot certo (arrastar e soltar, clique ou teclado), com pistas nos arquivos do PC-01.
- **v0.2.0** — Three.js e fonte locais (funciona offline); `main.js` dividido em módulos; versão e README alinhados.
- **v0.1.x** — protótipo jogável, correções de colisão, mouse, teclas, pausa e áudio.

## Limitações
Exige WebGL e servidor local ou HTTPS. No computador usa teclado, mouse e Pointer Lock; em telas de toque usa os controles virtuais (sem Pointer Lock). A reprodução automática da música depende de uma interação prévia, por regra do navegador.

## Próximos passos
Trilha de exploração e de clímax com troca suave de faixas, animação de sentar/levantar, mais salas e fases (ver `AUDIO-PLAYLIST.md`).
