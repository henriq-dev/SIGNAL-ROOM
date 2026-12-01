// Aplicativos do desktop fictício: arquivos, terminal, rede e mensagens.
import { clockText } from './game-state.js';
import { objective } from './dom.js';
import { game, saveGame, notify } from './state.js';
import { applyRoomVisualState } from './world.js';
import { isTouchDevice } from './touch.js';
import { playSfx } from './audio.js';

const KEY_E = isTouchDevice ? 'botão E' : '[E]';

function getPCData(pcId) {
  const powered04 = game.progress.cables.power_pc04;
  const link03 = game.progress.cables.rack_to_pc03;

  const data = {
    pc01: {
      home: `<p>Sessão ativa: <b>Sora Kurosawa</b> (<code>null_node</code>)</p>
             <p>Estação principal operando em modo isolado.</p>
             <p class="muted">Dica: Rode <b>scan</b> no Terminal para verificar os outros computadores e cabos do quarto.</p>`,
      path: 'C:\\USERS\\SORA_K\\',
      files: {
        'diario_01.txt':
          '12/06/1998 — 21:40\nDeixei um pente de RAM ECC nas caixas à esquerda e uma Placa Óptica sobre a cama.\nAnotação de bancada: a RAM ECC só funciona no slot A3 (único com canal ECC).\nLembrete: o cabo Ethernet do Rack para o Servidor (PC-03) está solto no chão.',
        'notas_rede.txt':
          `Topologia local:\n- PC-01: Terminal Principal (192.168.0.10)\n- PC-02: Terminal Antigo CRT (192.168.0.11)\n- PC-03: Servidor Local [${game.progress.installedParts.pc03_ram ? 'RAM OK' : 'SEM MEMÓRIA'} | ${link03 ? 'CABO RACK OK' : 'CABO SOLTO'}]\n- PC-04: Estação Auxiliar [${powered04 ? 'ENERGIA AC LIGADA' : 'SEM CABO DE FORÇA'}]\n\nBarramento do PC-04: a Placa Óptica só reconhece o slot PCI-2.`,
        'leia-me.txt':
          'Se você está lendo isto, Sora, lembre-se de por que trancou a porta.\nNão ligue o cabo de força do PC-04 se quiser ouvir o sinal puro.',
      },
      network: `<p>MAPA DA REDE — PC-01</p>
                <p>● PC-01 (192.168.0.10) — ONLINE</p>
                <p>● PC-02 (192.168.0.11) — ONLINE [DADOS LEGADOS]</p>
                <p>◐ PC-03 (192.168.0.12) — ${game.progress.serverUnlocked ? 'ONLINE [DESBLOQUEADO]' : link03 ? 'CABO CONECTADO / BLOQUEADO' : 'SEM LINK FÍSICO COM RACK'}</p>
                <p>◌ PC-04 (192.168.0.13) — ${powered04 ? 'ALIMENTAÇÃO AC ATIVA (RUÍDO ELÉTRICO)' : game.progress.serverUnlocked ? 'TRANSMITINDO SEM ENERGIA' : 'OFFLINE'}</p>`,
      messages: `<p>INBOX LOCAL · 1 aviso do sistema</p>
                 <p><b>origem: kernel@localhost</b></p>
                 <p>“Sincronização pendente com PC-02 (Terminal Antigo). Verifique os arquivos legados.”</p>`,
    },
    pc02: {
      home: `<p>TERMINAL CRT LEGADO — BIOS 1994</p>
             <p>Unidade de disco recuperada com setores corrompidos.</p>
             <p class="muted">Verifique os Arquivos para extrair credenciais antigas.</p>`,
      path: 'A:\\BACKUP\\OLD_NODE\\',
      files: {
        'chave_servidor.dat':
          'REGISTRO DE ACESSO — SERVIDOR LOCAL (PC-03)\n1) Instale o Módulo RAM ECC (sobre as caixas) no PC-03.\n2) Conecte o Cabo Ethernet no Rack de Servidores (esquerda).\n3) Use o comando "unlock KEY-774" no terminal do PC-03.',
        'fragmento_98.log':
          '22:15:09 [ERR] Pacote recebido sem interface de rede ativa.\n22:15:11 [MSG] "Por que você finge que este quarto é real, null_node?"',
      },
      network: `<p>DIAGNÓSTICO CRT — PC-02</p>
                <p>● Link direto com PC-01: ESTÁVEL (10 Mbps)</p>
                <p>● Porta serial: TRANSMITINDO DADOS FANTASMA</p>`,
      messages: `<p>BUFFER SERIAL · 1 registro interceptado</p>
                 <p><b>remetente: desconhecido</b></p>
                 <p>“Você montou todas essas máquinas para me ouvir, Sora. Agora abra o Servidor.”</p>`,
    },
    pc03: {
      home: !game.progress.installedParts.pc03_ram
        ? `<p style="color:#ff7b9c"><b>ERRO DE HARDWARE — MEMÓRIA AUSENTE</b></p>
           <p>O Servidor Local precisa do <b>Módulo RAM ECC 128MB</b> instalado.</p>`
        : !link03
        ? `<p style="color:#ff7b9c"><b>ERRO DE REDE — CABO DO RACK DESCONECTADO</b></p>
           <p>A memória ECC está instalada, mas não há enlace físico com o rack.</p>
           <p class="muted">Vá até o rack de servidores à esquerda e conecte o cabo caído no chão com ${KEY_E}.</p>`
        : game.progress.serverUnlocked
        ? `<p><b>SERVIDOR LOCAL DESBLOQUEADO</b></p>
           <p>O núcleo de armazenamento está ativo e espelhando dados para a Estação Auxiliar (PC-04).</p>`
        : `<p><b>ACESSO RESTRITO — SERVIDOR LOCAL</b></p>
           <p>Hardware e cabo Ethernet verificados. Volume criptografado.</p>
           <p class="muted">Abra o Terminal desta máquina e digite <b>unlock [CHAVE]</b>.</p>`,
      path: game.progress.serverUnlocked ? '/mnt/server/oculto/' : '/mnt/server/locked/',
      files: game.progress.serverUnlocked
        ? {
            'origem_sinal.txt':
              'RASTREAMENTO CONCLUÍDO:\nOrigem do sinal: 127.0.0.1 (ESTE PRÓPRIO QUARTO).\nInstale a Placa de Rede Óptica (na cama) no PC-04 para decodificar o sinal.',
            'inventario_sora.txt':
              'Data de saída do quarto: [REGISTRO APAGADO]\nStatus do operador: PRESENÇA DIGITAL RESIDUAL (null_node).',
          }
        : {
            'locked.enc': '[CONTEÚDO CRIPTOGRAFADO — Verifique RAM, cabo do Rack e desbloqueie via Terminal.]',
          },
      network: `<p>ROTEAMENTO DO SERVIDOR — PC-03</p>
                <p>● Memória: ${game.progress.installedParts.pc03_ram ? '128MB ECC OK' : 'FALHA'}</p>
                <p>● Enlace Rack: ${link03 ? 'CONECTADO (100 Mbps)' : 'DESCONECTADO'}</p>
                <p>● Status: ${game.progress.serverUnlocked ? 'ATIVO / TRANSMITINDO' : 'BLOQUEADO'}</p>`,
      messages: game.progress.serverUnlocked
        ? `<p>ALERTA CRÍTICO · CANAL ABERTO</p>
           <p><b>remetente: null_node@pc-04</b></p>
           <p>“Eu estou na estação auxiliar ao lado da cama. Instale a Placa Óptica aqui.”</p>`
        : `<p>SEM MENSAGENS — Servidor inativo.</p>`,
    },
    pc05: {
      home: `<p><b>ESTAÇÃO DE SAÍDA</b></p>
             <p>${game.progress.ending === 'A' ? 'Há luz natural na janela. O sinal se calou.' : 'A janela mostra a rede, não a rua. O sinal ficou.'}</p>
             <p class="muted">Abra <b>Arquivos</b> e leia o epílogo.</p>`,
      path: '/saida/',
      files: {
        'epilogo.txt':
          game.progress.ending === 'A'
            ? 'FINAL A — DESPERTAR FÍSICO\n\nA energia que você ligou forçou a máquina a existir. O sinal puro se dissipou, mas deixou a porta aberta.\nPela janela, o amanhecer de Porto Velho... ou de qualquer cidade que você escolher lembrar.\nSora respira fundo, desliga os monitores um a um e, pela primeira vez em muito tempo, sai do quarto.'
            : 'FINAL B — CONVERGÊNCIA DIGITAL\n\nSem energia na fonte, a tela acendeu mesmo assim. O quarto nunca foi só um quarto: é a memória que você se recusa a desligar.\nA janela mostra pacotes de luz correndo pela rede. null_node sorri.\nSora se senta, e a sessão continua — agora, sem fim e sem pressa.',
        'registro_final.log': '22:17:00 [OK] Operador sincronizado.\n22:17:01 [OK] Sala 02 mapeada.\n22:17:02 [MSG] "Obrigado por ouvir."',
      },
      network: `<p>REDE — PC-05</p><p>● Todos os nós (PC-01 a PC-04): ${game.progress.ending === 'A' ? 'ENERGIA FÍSICA' : 'ESPELHADOS EM REDE'}</p>`,
      messages: `<p>FIM DO PROTÓTIPO · v0.6.0</p><p>Reinicie com <b>NOVA SESSÃO</b> para ver o outro final.</p>`,
    },
    pc04: {
      home: !game.progress.serverUnlocked
        ? `<p>ESTAÇÃO AUXILIAR — MODO DE ESPERA</p>
           <p>Nenhum sinal ativo no momento. O servidor principal (PC-03) ainda está bloqueado.</p>`
        : !game.progress.installedParts.pc04_nic
        ? `<p style="color:#ffb36b"><b>SINAL DETECTADO — INTERFACE INCOMPATÍVEL</b></p>
           <p>Há um fluxo de dados chegando aqui, mas o barramento precisa da <b>Placa de Rede Óptica</b>.</p>
           <p class="muted">Pegue a placa sobre a cama com ${KEY_E} e interaja novamente com o PC-04.</p>`
        : powered04
        ? `<p style="color:#ffb36b"><b>SINAL ALTERADO POR CORRENTE ELÉTRICA</b></p>
           <p>Você conectou o cabo de força AC neste computador. A interferência elétrica alterou o conteúdo de <b>ecografia.txt</b>.</p>`
        : `<p style="color:#73f7c5"><b>SINAL PURO DECODIFICADO (0W)</b></p>
           <p>Placa Óptica operando sem alimentação elétrica. Abra os <b>Arquivos</b> desta estação.</p>`,
      path: '\\\\UNKNOWN\\SIGNAL_ROOM\\',
      files:
        game.progress.serverUnlocked && game.progress.installedParts.pc04_nic
          ? {
              'ecografia.txt': powered04
                ? 'INTERFERÊNCIA AC DETECTADA:\nAo ligar o cabo de força na tomada, você forçou esta máquina a existir no mundo físico.\nO sinal puro se dissipou — mas agora a porta do quarto pode ser aberta. [FINAL A: DESPERTAR FÍSICO]'
                : 'Não há cabos ligados na minha fonte, Sora.\nAinda assim a tela acendeu.\nPorque este quarto inteiro é a memória que você se recusa a desligar. [FINAL B: CONVERGÊNCIA DIGITAL]',
            }
          : {
              'criptografado.bin': '[SINAL BRUTO — Instale a Placa de Rede Óptica no PC-04 para ler.]',
            },
      network: `<p>INTERFACE FANTASMA — PC-04</p>
                <p>● Energia física: ${powered04 ? '110V AC CONECTADO' : '0W (DESLIGADO)'}</p>
                <p>● Placa Óptica: ${game.progress.installedParts.pc04_nic ? 'INSTALADA' : 'AUSENTE'}</p>`,
      messages:
        game.progress.serverUnlocked && game.progress.installedParts.pc04_nic
          ? `<p><b>PROTÓTIPO v0.2.0 CONCLUÍDO</b></p>
             <p>“Experimente conectar ou desconectar o cabo de força laranja ao lado desta mesa e releia <b>ecografia.txt</b> para ver os dois desfechos.”</p>`
          : `<p>Nenhuma transmissão decodificada.</p>`,
    },
  };
  return data[pcId] || data.pc01;
}

export function renderApp(app) {
  const win = document.querySelector('#app-window');
  const titles = {
    home: 'SISTEMA PRINCIPAL',
    files: 'EXPLORADOR DE ARQUIVOS',
    terminal: 'TERMINAL — null_node',
    network: 'MAPA DA REDE',
    messages: 'CAIXA DE MENSAGENS',
  };
  if (!Object.hasOwn(titles, app)) return;

  const pcId = game.activePC?.id || 'pc01';
  const pcData = getPCData(pcId);
  let html = '';

  if (app === 'home') html = pcData.home;

  if (app === 'files') {
    const buttons = Object.keys(pcData.files)
      .map(file => `<button data-file="${file}">${file}</button>`)
      .join('');
    html = `<p>${pcData.path}</p>${buttons}<div id="file-content" class="muted">Selecione um arquivo para ler.</div>`;
  }

  if (app === 'terminal') {
    html = `<p>SIGNAL OS [v0.2.0] — ${pcId.toUpperCase()}</p>
            <p>Digite <b>help</b> para listar comandos.</p>
            <div id="terminal-output" class="muted">Aguardando comando...</div>
            <form id="terminal-form">
              <input id="command" autocomplete="off" placeholder="null_node@signal-room:~$">
              <button>EXECUTAR</button>
            </form>`;
  }

  if (app === 'network') html = pcData.network;
  if (app === 'messages') html = pcData.messages;

  win.querySelector('.window-title').textContent = titles[app];
  win.querySelector('.window-content').innerHTML = html;

  if (app === 'files') {
    win.querySelectorAll('[data-file]').forEach(b =>
      b.addEventListener('click', () => {
        const fileName = b.dataset.file;
        win.querySelector('#file-content').textContent = pcData.files[fileName];

        if (fileName === 'chave_servidor.dat' && !game.progress.foundKey) {
          game.progress.foundKey = true;
          objective.textContent = 'OBJETIVO: Instale RAM no PC-03, conecte o cabo no Rack e use KEY-774.';
          saveGame();
          notify('Chave obtida: KEY-774');
        }
        if (fileName === 'ecografia.txt' && !game.progress.anomalyTriggered) {
          game.progress.anomalyTriggered = true;
          game.progress.ending = game.progress.cables.power_pc04 ? 'A' : 'B';
          objective.textContent = 'OBJETIVO: A porta do quarto destrancou. Vá até ela (atrás do ponto de partida).';
          applyRoomVisualState();
          saveGame();
          notify('DESFECHO DESBLOQUEADO! Algo destrancou ao sul.');
        }
        if (fileName === 'epilogo.txt' && !game.progress.epilogueRead) {
          game.progress.epilogueRead = true;
          playSfx('epilogue');
          objective.textContent = 'FIM · Obrigado por jogar. Em NOVA SESSÃO você pode buscar o outro final.';
          saveGame();
          notify('EPÍLOGO LIDO.');
        }
      })
    );
  }

  if (app === 'terminal') {
    const form = win.querySelector('#terminal-form');
    const input = win.querySelector('#command');
    input.focus();

    form.addEventListener('submit', e => {
      e.preventDefault();
      const rawCmd = input.value.trim();
      const cmd = rawCmd.toLowerCase();
      if (!cmd) return;

      const out = win.querySelector('#terminal-output');

      if (cmd === 'clear') {
        out.textContent = '';
        input.value = '';
        return;
      }

      if (cmd.startsWith('unlock')) {
        const token = rawCmd.split(/\s+/)[1]?.toUpperCase();
        if (pcId !== 'pc03') {
          out.textContent = 'Erro: este comando deve ser executado no terminal do PC-03 (Servidor Local).';
        } else if (!game.progress.installedParts.pc03_ram) {
          out.textContent = 'FALHA DE HARDWARE: Instale primeiro o Módulo RAM ECC 128MB no gabinete do PC-03.';
        } else if (!game.progress.cables.rack_to_pc03) {
          out.textContent = 'FALHA DE REDE: Conecte o Cabo Ethernet no Rack de Servidores (esquerda) primeiro.';
        } else if (token === 'KEY-774') {
          game.progress.serverUnlocked = true;
          playSfx('unlock');
          objective.textContent = 'OBJETIVO: Pegue a Placa Óptica na cama e instale no PC-04.';
          out.textContent = 'ACESSO CONCEDIDO. Servidor Local ativo. Sinal detectado no PC-04.';
          applyRoomVisualState();
          saveGame();
          notify('PC-03 desbloqueado! Algo ligou no PC-04.');
        } else {
          out.textContent = 'Chave inválida ou ausente. Procure a credencial no PC-02 (Terminal Antigo).';
        }
        input.value = '';
        return;
      }

      const responses = {
        help: 'Comandos: help, date, whoami, ping, scan, unlock [CHAVE], clear',
        date: `12/06/1998 ${clockText(game.elapsedSeconds)}`,
        whoami: 'Sora Kurosawa (null_node) · sessão isolada',
        ping: `localhost: 1ms | pc-02: 4ms | pc-03: ${game.progress.cables.rack_to_pc03 ? '8ms' : 'NO LINK'} | pc-04: TIMEOUT`,
        scan: `Varredura concluída:\n- PC-01: Ativo\n- PC-02: Arquivos legados detectados\n- PC-03: ${game.progress.cables.rack_to_pc03 ? 'Enlace OK / Bloqueado' : 'Cabo do Rack desconectado'}\n- PC-04: Portadora fantasma em espera.`,
      };

      out.textContent = responses[cmd] ?? `comando não encontrado: ${cmd}`;

      if (cmd === 'scan' && !game.progress.scannedMain) {
        game.progress.scannedMain = true;
        objective.textContent = 'OBJETIVO: Verifique os arquivos no PC-02 (Terminal Antigo).';
        saveGame();
        notify('Varredura concluída. Cheque o PC-02.');
      }

      input.value = '';
    });
  }
}
