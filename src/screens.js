// Texturas dinâmicas dos monitores 3D (CanvasTexture).
import { THREE } from './core.js';
import { clockText } from './game-state.js';
import { game } from './state.js';

export function createScreenDisplay(id) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;

  function draw(time) {
    const blink = Math.floor(time * 2) % 2 === 0;
    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (id === 'pc01') {
      ctx.fillStyle = '#111d38';
      ctx.fillRect(0, 0, 512, 34);
      ctx.fillStyle = '#8eaaff';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('PC-01 // SIGNAL OS v0.2.0 [null_node]', 16, 23);

      ctx.font = '16px monospace';
      ctx.fillStyle = '#9bb5ff';
      const lines = [
        'root@signal-room:~$ status --local',
        '> IP: 192.168.0.10 [ISOLATED]',
        game.progress.cables.rack_to_pc03 ? '> RACK UPLINK: CONECTADO' : '> RACK UPLINK: CABO SOLTO',
        game.progress.scannedMain ? '> VARREDURA: 4 NOS ENCONTRADOS' : '> AGUARDANDO VARREDURA...',
        game.progress.serverUnlocked ? '> ALERTA: TRAFEGO ANOMALO NO PC-04' : '> PC-03: AGUARDANDO HARDWARE/CHAVE',
        `> HORA LOCAL: ${clockText(game.elapsedSeconds)} ${blink ? '_' : ''}`,
      ];
      lines.forEach((line, idx) => ctx.fillText(line, 20, 72 + idx * 36));
    } else if (id === 'pc02') {
      ctx.fillStyle = '#041410';
      ctx.fillRect(0, 0, 512, 340);
      ctx.fillStyle = '#73f7c5';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('CRT-LEGACY // BIOS 1994', 18, 30);

      ctx.font = '15px monospace';
      const lines = [
        'A:\\BACKUP\\OLD_NODE\\',
        '----------------------------------',
        'SETOR 04: RECUPERADO',
        'ARQUIVO: chave_servidor.dat',
        game.progress.foundKey ? 'STATUS: CREDENCIAL EXTRAIDA' : 'STATUS: DADOS LEGADOS DISPONIVEIS',
        `BUFFER SERIAL: ${blink ? 'RECEBENDO...' : 'IDLE'}`,
      ];
      lines.forEach((line, idx) => ctx.fillText(line, 18, 72 + idx * 36));
    } else if (id === 'pc03') {
      const hasRam = game.progress.installedParts.pc03_ram;
      const hasLink = game.progress.cables.rack_to_pc03;
      const unlocked = game.progress.serverUnlocked;
      const ready = hasRam && hasLink;

      ctx.fillStyle = !ready ? '#1f0b14' : unlocked ? '#071915' : '#130b24';
      ctx.fillRect(0, 0, 512, 340);
      ctx.fillStyle = !ready ? '#ff7b9c' : unlocked ? '#73f7c5' : '#b28cff';
      ctx.font = 'bold 20px monospace';

      let header = 'SERVER-01 // ACESSO RESTRITO';
      if (!hasRam) header = 'SERVER-01 // ERR: NO ECC RAM';
      else if (!hasLink) header = 'SERVER-01 // ERR: NO UPLINK';
      else if (unlocked) header = 'SERVER-01 // ONLINE';
      ctx.fillText(header, 18, 34);

      ctx.font = '16px monospace';
      let sub = 'DIGITE: unlock [CHAVE]';
      if (!hasRam) sub = 'INSTALE MODULO RAM NO GABINETE';
      else if (!hasLink) sub = 'CONECTE O CABO DO RACK DE REDE';
      else if (unlocked) sub = 'SINCRONIZANDO -> PC-04';
      ctx.fillText(sub, 18, 80);

      for (let i = 0; i < 6; i++) {
        const barW = unlocked ? 140 + Math.sin(time * 4 + i) * 110 : ready ? 45 + ((i * 23) % 60) : 14;
        ctx.fillStyle = !ready ? '#75293e' : unlocked ? '#49d6a3' : '#573b8a';
        ctx.fillRect(18, 118 + i * 32, Math.max(14, barW), 16);
      }
    } else if (id === 'pc05') {
      const end = game.progress.ending;
      const color = end === 'A' ? '#ffd9a0' : '#73f7c5';
      ctx.fillStyle = end === 'A' ? '#1d1608' : '#06201a';
      ctx.fillRect(0, 0, 512, 340);
      ctx.fillStyle = color;
      ctx.font = 'bold 20px monospace';
      ctx.fillText('PC-05 // ESTACAO DE SAIDA', 18, 34);
      ctx.font = '16px monospace';
      const lines = end
        ? [end === 'A' ? '> FINAL A: DESPERTAR FISICO' : '> FINAL B: CONVERGENCIA DIGITAL', '> ARQUIVO: epilogo.txt', game.progress.epilogueRead ? '> CICLO CONCLUIDO' : `> AGUARDANDO LEITURA${blink ? '_' : ''}`]
        : ['> SEM SINAL'];
      lines.forEach((line, idx) => ctx.fillText(line, 20, 90 + idx * 36));
    } else if (id === 'pc04') {
      const powered = game.progress.cables.power_pc04;
      if (!game.progress.serverUnlocked && !powered) {
        ctx.fillStyle = '#070a12';
        ctx.fillRect(0, 0, 512, 340);
        ctx.fillStyle = '#2c3b59';
        ctx.font = '16px monospace';
        ctx.fillText('NO POWER // STANDBY', 165, 175);
      } else {
        ctx.fillStyle = powered ? '#1a1205' : '#031a14';
        ctx.fillRect(0, 0, 512, 340);
        ctx.strokeStyle = powered ? '#ffb36b' : '#73f7c5';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x < 512; x += 8) {
          const y = 170 + Math.sin(x * 0.04 + time * 8) * 42 + Math.cos(x * 0.09 - time * 5) * 18;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.fillStyle = powered ? '#ffb36b' : '#73f7c5';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(powered ? 'AC POWER // INTERFERENCIA' : 'SINAL IMPOSSIVEL // 0W', 20, 38);
        ctx.font = '16px monospace';
        ctx.fillText(
          game.progress.installedParts.pc04_nic
            ? blink
              ? '>> NIC OPTICA ATIVA: LEIA ecografia.txt <<'
              : '>> DECODIFICACAO COMPLETA <<'
            : '>> INSTALE PLACA OPTICA PARA DECODIFICAR <<',
          20,
          305
        );
      }
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    for (let y = 0; y < 340; y += 4) ctx.fillRect(0, y, 512, 2);
    texture.needsUpdate = true;
  }

  draw(0);
  return { texture, draw };
}
