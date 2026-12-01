// Ponto de entrada: menu, entrada do teclado/mouse, interação e laço principal.
import { THREE, scene, camera, renderer, controls } from './core.js';
import { START_POSITION, canOccupy, clockText, createInitialProgress } from './game-state.js';
import { boot, computerUI, prompt, objective, status, menuItems, lobbyAudio, settings, volume } from './dom.js';
import { game, saveGame, loadGame, clearSave, notify, updateInventoryHUD } from './state.js';
import { initAudio, playSfx, startRoomHum, stopRoomHum, playLobby } from './audio.js';
import { interactables, pickups, interactiveCables, applyRoomVisualState, DOOR_POS } from './world.js';
import { renderApp } from './apps.js';
import { openBench, isBenchOpen } from './hardware.js';
import { initTouch, isTouchDevice } from './touch.js';

let selectedMenu = 0;
initAudio();

function clearKeys() {
  for (const key of Object.keys(keys)) delete keys[key];
}

function showMenu() {
  clearKeys();
  saveGame();
  boot.classList.remove('hidden');
  prompt.textContent = '';
  const hasSaved = game.sessionStarted || Boolean(loadGame());
  status.textContent = hasSaved ? 'SESSÃO SALVA / PAUSADA' : 'SISTEMA OFFLINE';
  playLobby();
}

function requestLock() {
  // Em telas de toque o lock é simulado (touch.js), então não exige Pointer Lock.
  if (!isTouchDevice && !renderer.domElement.requestPointerLock) {
    showMenu();
    notify('Este navegador não suporta o controle do mouse. Use um navegador desktop compatível.');
    return;
  }
  controls.lock();
}

document.querySelector('#settings-close').addEventListener('click', () => {
  settings.classList.add('hidden');
  menuItems[selectedMenu].focus();
});

// Carrega save existente se houver ao abrir a página.
const existingSave = loadGame();
if (existingSave) {
  camera.position.set(existingSave.position.x, existingSave.position.y, existingSave.position.z);
  camera.rotation.set(0, existingSave.rotationY, 0);
  game.elapsedSeconds = existingSave.elapsedSeconds;
  objective.textContent = existingSave.objective;
  game.progress = existingSave.progress;
  game.sessionStarted = true;
  applyRoomVisualState();
  status.textContent = 'SESSÃO SALVA ENCONTRADA';
} else {
  applyRoomVisualState();
}

// Colisão e controles.
const keys = {};
function moveWithCollision(dx, dz) {
  const nextX = camera.position.x + dx;
  const nextZ = camera.position.z + dz;
  if (canOccupy(nextX, camera.position.z, game.progress.doorOpen)) camera.position.x = nextX;
  if (canOccupy(camera.position.x, nextZ, game.progress.doorOpen)) camera.position.z = nextZ;
}

addEventListener('keydown', e => {
  if (isBenchOpen()) return; // a bancada trata suas próprias teclas
  if (!settings.classList.contains('hidden')) {
    if (e.code === 'Escape') document.querySelector('#settings-close').click();
    return;
  }
  if (!computerUI.classList.contains('hidden')) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeComputer();
    }
    return;
  }
  if (!boot.classList.contains('hidden')) {
    if (['ArrowDown', 'KeyS', 'ArrowUp', 'KeyW', 'Enter'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') selectMenu(1);
    if (e.code === 'ArrowUp' || e.code === 'KeyW') selectMenu(-1);
    if (e.code === 'Enter' && !e.target.closest('button')) activateMenu();
    else if (e.code === 'Enter') e.target.click();
    return;
  }
  if (!controls.isLocked) return;
  keys[e.code] = true;
  if (e.code === 'KeyE' && !e.repeat) {
    e.preventDefault();
    interact();
  }
});

addEventListener('keyup', e => {
  delete keys[e.code];
});

addEventListener('blur', () => {
  clearKeys();
  saveGame();
  if (controls.isLocked) controls.unlock();
});

addEventListener('beforeunload', saveGame);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearKeys();
    saveGame();
    lobbyAudio.pause();
    stopRoomHum();
    if (controls.isLocked) controls.unlock();
  } else if (boot.classList.contains('hidden')) {
    startRoomHum();
  } else {
    playLobby();
  }
});

function selectMenu(step) {
  selectedMenu = (selectedMenu + step + menuItems.length) % menuItems.length;
  menuItems.forEach((item, i) => {
    item.classList.toggle('active', i === selectedMenu);
    item.querySelector('span').textContent = i === selectedMenu ? '>' : '\u00a0';
  });
}

function activateMenu() {
  const action = menuItems[selectedMenu].dataset.action;
  if (action === 'start' || action === 'continue') {
    if (action === 'continue') {
      const saved = loadGame();
      if (!game.sessionStarted && !saved) {
        notify('Nenhuma sessão salva. Inicie uma nova sessão.');
        return;
      }
      if (!game.sessionStarted && saved) {
        camera.position.set(saved.position.x, saved.position.y, saved.position.z);
        camera.rotation.set(0, saved.rotationY, 0);
        game.elapsedSeconds = saved.elapsedSeconds;
        objective.textContent = saved.objective;
        game.progress = saved.progress;
        game.sessionStarted = true;
        applyRoomVisualState();
      }
    }
    if (action === 'start') {
      clearSave();
      camera.position.set(START_POSITION.x, START_POSITION.y, START_POSITION.z);
      camera.rotation.set(0, 0, 0);
      game.elapsedSeconds = 0;
      game.progress = createInitialProgress();
      applyRoomVisualState();
      objective.textContent = 'OBJETIVO: Inspecione o PC-01 (Terminal Principal).';
      game.sessionStarted = true;
      saveGame();
    }
    clearKeys();
    requestLock();
    return;
  }
  if (action === 'settings') {
    settings.classList.remove('hidden');
    volume.focus();
    return;
  }
  if (action === 'files') {
    game.returnToMenu = true;
    game.activePC = { id: 'pc01', name: 'ARQUIVOS LOCAIS — SORA' };
    computerUI.classList.remove('hidden');
    document.querySelector('#pc-title').textContent = 'arquivos_locais_sora';
    renderApp('files');
    document.querySelector('#close').focus();
    return;
  }
  if (action === 'credits') {
    notify('SIGNAL//ROOM · Sora Kurosawa // null_node · v0.6.0');
    return;
  }
  if (action === 'shutdown') {
    game.sessionStarted = false;
    game.elapsedSeconds = 0;
    game.progress = createInitialProgress();
    applyRoomVisualState();
    clearSave();
    clearKeys();
    lobbyAudio.pause();
    lobbyAudio.currentTime = 0;
    stopRoomHum();
    status.textContent = 'SISTEMA OFFLINE';
    objective.textContent = 'OBJETIVO: Inspecione o PC-01 (Terminal Principal).';
    notify('Sessão encerrada e dados locais limpos.');
  }
}

menuItems.forEach((item, index) => {
  item.addEventListener('mouseenter', () => {
    selectedMenu = index;
    selectMenu(0);
  });
  item.addEventListener('focus', () => {
    selectedMenu = index;
    selectMenu(0);
  });
  item.addEventListener('click', () => {
    selectedMenu = index;
    activateMenu();
  });
});

controls.addEventListener('lock', () => {
  clearKeys();
  boot.classList.add('hidden');
  lobbyAudio.pause();
  startRoomHum();
  status.textContent = 'SESSÃO: null_node@signal-room';
});

controls.addEventListener('unlock', () => {
  clearKeys();
  saveGame();
  if (computerUI.classList.contains('hidden') && !isBenchOpen()) showMenu();
});

document.addEventListener('pointerlockerror', () => {
  if (!controls.isLocked) {
    showMenu();
    notify('Não foi possível capturar o mouse. Clique em CONTINUAR para tentar novamente.');
  }
});

document.querySelector('#close').addEventListener('click', closeComputer);

function nearestTarget() {
  // 1. Peças físicas coletáveis.
  for (const item of pickups) {
    if (!item.group.visible) continue;
    const d = Math.hypot(camera.position.x - item.position.x, camera.position.z - item.position.z);
    if (d < 2.0) return { type: 'pickup', item };
  }

  // 2. Pontos de conexão de cabos.
  for (const c of interactiveCables) {
    const d = Math.hypot(camera.position.x - c.position.x, camera.position.z - c.position.z);
    if (d < 1.85) return { type: 'cable', cable: c };
  }

  // 3. Porta da Sala 02 (some depois de aberta).
  if (!game.progress.doorOpen) {
    const d = Math.hypot(camera.position.x - DOOR_POS.x, camera.position.z - DOOR_POS.z);
    if (d < 1.9) return { type: 'door' };
  }

  // 4. Computadores.
  let best = null;
  let distance = 2.5;
  for (const pc of interactables) {
    const d = Math.hypot(camera.position.x - pc.position.x, camera.position.z - pc.position.z);
    if (d < distance) {
      distance = d;
      best = pc;
    }
  }
  return best ? { type: 'pc', pc: best } : null;
}

function interact() {
  if (!controls.isLocked) return;
  const target = nearestTarget();
  if (!target) {
    notify('Nenhum equipamento, peça ou cabo ao alcance.');
    return;
  }

  if (target.type === 'pickup') {
    const { item } = target;
    item.group.visible = false;
    if (!game.progress.inventory.includes(item.id)) {
      game.progress.inventory.push(item.id);
    }
    playSfx('pickup');
    updateInventoryHUD();
    saveGame();
    notify(`Peça coletada: ${item.label}`);
    return;
  }

  if (target.type === 'cable') {
    const { cable } = target;
    const nextState = !game.progress.cables[cable.id];
    game.progress.cables[cable.id] = nextState;
    playSfx(nextState ? 'cable' : 'cable-off');
    applyRoomVisualState();
    saveGame();
    notify(`${nextState ? 'Conectado' : 'Desconectado'}: ${cable.label}`);
    return;
  }

  if (target.type === 'door') {
    if (!game.progress.anomalyTriggered) {
      playSfx('locked');
      notify('Trancada. O sinal ainda não terminou: termine o que começou no PC-04.');
      return;
    }
    game.progress.doorOpen = true;
    playSfx('door');
    applyRoomVisualState();
    objective.textContent = 'OBJETIVO: Entre na Sala 02 e acesse o PC-05.';
    saveGame();
    notify('A porta destrancou.');
    return;
  }

  const { pc } = target;
  const part = partNeeded(pc);
  if (part) {
    // Falta instalar uma peça: abre a bancada (minigame) antes do computador.
    openBench(part, {
      onSuccess: () => {
        installPart(pc, part);
        openComputer(pc);
      },
      onCancel: () => requestLock(),
    });
    clearKeys();
    controls.unlock();
    return;
  }
  openComputer(pc);
}

// Qual peça do inventário ainda precisa ser instalada neste computador?
function partNeeded(pc) {
  const { inventory, installedParts } = game.progress;
  if (pc.id === 'pc03' && inventory.includes('ram_ecc') && !installedParts.pc03_ram) return 'ram_ecc';
  if (pc.id === 'pc04' && inventory.includes('nic_optica') && !installedParts.pc04_nic) return 'nic_optica';
  return null;
}

// Consome a peça do inventário e marca como instalada.
function installPart(pc, part) {
  const cfg = {
    ram_ecc: { flag: 'pc03_ram', msg: 'Módulo RAM ECC instalado no gabinete do PC-03!' },
    nic_optica: { flag: 'pc04_nic', msg: 'Placa de Rede Óptica instalada no PC-04!' },
  }[part];
  game.progress.inventory = game.progress.inventory.filter(i => i !== part);
  game.progress.installedParts[cfg.flag] = true;
  playSfx('install');
  updateInventoryHUD();
  saveGame();
  notify(cfg.msg);
}

function openComputer(pc) {
  game.activePC = pc;
  game.returnToMenu = false;
  document.querySelector('#pc-title').textContent = pc.name.toLowerCase().replaceAll(' ', '_');
  computerUI.classList.remove('hidden');
  clearKeys();
  controls.unlock();
  renderApp('home');
  document.querySelector('#close').focus();
}

function closeComputer() {
  saveGame();
  computerUI.classList.add('hidden');
  game.activePC = null;
  clearKeys();
  if (game.returnToMenu) {
    game.returnToMenu = false;
    showMenu();
    menuItems[selectedMenu].focus();
  } else {
    requestLock();
  }
}

document.querySelectorAll('[data-app]').forEach(btn =>
  btn.addEventListener('click', () => renderApp(btn.dataset.app))
);

// Loop principal.
const clockEl = document.querySelector('#clock');
let last = performance.now();
let screenTimer = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (controls.isLocked) {
    const speed = 3.2 * dt;
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    const dx =
      (keys.KeyW ? forward.x : 0) +
      (keys.KeyS ? -forward.x : 0) +
      (keys.KeyD ? right.x : 0) +
      (keys.KeyA ? -right.x : 0);
    const dz =
      (keys.KeyW ? forward.z : 0) +
      (keys.KeyS ? -forward.z : 0) +
      (keys.KeyD ? right.z : 0) +
      (keys.KeyA ? -right.z : 0);

    const length = Math.hypot(dx, dz);
    if (length > 0) moveWithCollision((dx / length) * speed, (dz / length) * speed);
    camera.position.y = 1.65;
  }

  const t = now / 1000;
  for (const item of pickups) {
    if (item.group.visible) {
      item.group.rotation.y = t * 1.4;
      item.group.position.y = item.position.y + Math.sin(t * 3) * 0.03;
    }
  }

  // Pulso discreto nos conectores de cabos no chão.
  for (const c of interactiveCables) {
    const s = 1 + Math.sin(t * 4) * 0.15;
    c.plugIndicator.scale.set(s, s, s);
  }

  screenTimer += dt;
  if (screenTimer >= 0.1) {
    screenTimer = 0;
    for (const pc of interactables) {
      pc.display.draw(t);
    }
  }

  const target = nearestTarget();
  if (!controls.isLocked) {
    prompt.textContent = '';
  } else if (!target) {
    prompt.textContent = '';
  } else if (target.type === 'pickup') {
    prompt.textContent = `[E] PEGAR PEÇA — ${target.item.label}`;
  } else if (target.type === 'door') {
    prompt.textContent = game.progress.anomalyTriggered ? '[E] ABRIR A PORTA' : '[E] PORTA TRANCADA';
  } else if (target.type === 'cable') {
    const isConnected = Boolean(game.progress.cables[target.cable.id]);
    prompt.textContent = `[E] ${isConnected ? 'DESCONECTAR' : 'CONECTAR'} — ${target.cable.label}`;
  } else {
    const { pc } = target;
    if (pc.id === 'pc03' && game.progress.inventory.includes('ram_ecc') && !game.progress.installedParts.pc03_ram) {
      prompt.textContent = `[E] ABRIR GABINETE E INSTALAR RAM ECC — ${pc.name}`;
    } else if (pc.id === 'pc04' && game.progress.inventory.includes('nic_optica') && !game.progress.installedParts.pc04_nic) {
      prompt.textContent = `[E] ABRIR GABINETE E INSTALAR PLACA ÓPTICA — ${pc.name}`;
    } else {
      prompt.textContent = `[E] INTERAGIR — ${pc.name}`;
    }
  }

  if (isTouchDevice) prompt.textContent = prompt.textContent.replace('[E]', '[BOTÃO E]');

  if (controls.isLocked) game.elapsedSeconds += dt;
  clockEl.textContent = clockText(game.elapsedSeconds);
  document.querySelector('#desktop-clock').textContent = `${clockText(game.elapsedSeconds)} · 12/06/1998`;

  renderer.render(scene, camera);
}

initTouch({ keys, onInteract: interact });
requestAnimationFrame(animate);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
