// Estado do jogo (objeto único e mutável), HUD, toast e persistência.
import { camera } from './core.js';
import { SAVE_KEY, createInitialProgress, normalizeSaveData } from './game-state.js';
import { objective, inventoryEl, toast } from './dom.js';

// Estado compartilhado: módulos leem e escrevem aqui em vez de usar variáveis soltas.
export const game = {
  activePC: null,
  sessionStarted: false,
  elapsedSeconds: 0,
  returnToMenu: false,
  progress: createInitialProgress(),
};

export const PART_NAMES = {
  ram_ecc: 'Módulo RAM ECC 128MB',
  nic_optica: 'Placa de Rede Óptica',
};

export function updateInventoryHUD() {
  if (!inventoryEl) return;
  if (!game.progress.inventory.length) {
    inventoryEl.textContent = 'INVENTÁRIO: vazio';
  } else {
    const names = game.progress.inventory.map(id => PART_NAMES[id] || id).join(' · ');
    inventoryEl.textContent = `INVENTÁRIO: ${names}`;
  }
}

// Persistência local (localStorage).
export function saveGame() {
  if (!game.sessionStarted) return;
  try {
    const payload = {
      position: { x: camera.position.x, z: camera.position.z },
      rotationY: camera.rotation.y,
      elapsedSeconds: game.elapsedSeconds,
      objective: objective.textContent,
      progress: game.progress,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignora falhas de armazenamento restrito.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return normalizeSaveData(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignora falhas de armazenamento restrito.
  }
}

// Aviso temporário (toast) no canto da tela.
let toastTimer;
export function notify(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}
