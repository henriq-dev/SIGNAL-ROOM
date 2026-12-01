export const START_POSITION = Object.freeze({ x: 0, y: 1.65, z: 4.8 });
export const collisionRadius = 0.28;
export const SAVE_KEY = 'signal_room_save_v1';

export const obstacles = [
  { minX: 2.45, maxX: 5.35, minZ: 2.05, maxZ: 5.25 },
  { minX: -2.9, maxX: 2.9, minZ: -4.62, maxZ: -3.18 },
  { minX: -5.4, maxX: -4.4, minZ: -4.38, maxZ: -3.42 },
  { minX: 4.36, maxX: 4.94, minZ: -2.11, maxZ: -1.49 },
  { minX: -1.2, maxX: 1.2, minZ: 10.5, maxZ: 11.9 }, // mesa do PC-05 (Sala 02)
];

// Geometria da porta e da Sala 02 (parede sul do quarto em z = 6).
export const WALL_Z = 6;
const DOOR_HALF_WIDTH = 1.0; // porta com 2 m de largura
const ROOM2 = { halfWidth: 3.4, maxZ: 11.9 }; // face interna das paredes da Sala 02

export function canOccupy(x, z, doorOpen = false) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  const limit = 5.45 - collisionRadius;
  const inRoom1 = Math.abs(x) <= limit && Math.abs(z) <= limit;
  // Com a porta aberta, o jogador pode passar pelo vão e andar na Sala 02.
  const inDoorway =
    doorOpen && Math.abs(x) <= DOOR_HALF_WIDTH - collisionRadius && z > limit && z <= WALL_Z + collisionRadius;
  const inRoom2 =
    doorOpen &&
    Math.abs(x) <= ROOM2.halfWidth - collisionRadius &&
    z > WALL_Z + collisionRadius &&
    z <= ROOM2.maxZ - collisionRadius;
  if (!inRoom1 && !inDoorway && !inRoom2) return false;
  return !obstacles.some(
    o =>
      x > o.minX - collisionRadius &&
      x < o.maxX + collisionRadius &&
      z > o.minZ - collisionRadius &&
      z < o.maxZ + collisionRadius
  );
}

export function clockText(elapsedSeconds) {
  const minutes = (22 * 60 + 17 + Math.floor(Math.max(0, elapsedSeconds) / 60)) % (24 * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function createInitialProgress() {
  return {
    scannedMain: false,
    foundKey: false,
    serverUnlocked: false,
    anomalyTriggered: false,
    ending: null, // 'A' (cabo de força ligado) ou 'B' (desligado)
    doorOpen: false,
    epilogueRead: false,
    inventory: [],
    installedParts: {
      pc03_ram: false,
      pc04_nic: false,
    },
    cables: {
      rack_to_pc03: false,
      power_pc04: false,
    },
  };
}

export function normalizeSaveData(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const x = Number(raw.position?.x);
  const z = Number(raw.position?.z);
  if (!canOccupy(x, z, Boolean(raw.progress?.doorOpen))) return null;

  const base = createInitialProgress();
  const rawProg = raw.progress && typeof raw.progress === 'object' ? raw.progress : {};

  return {
    position: { x, y: START_POSITION.y, z },
    rotationY: Number.isFinite(raw.rotationY) ? raw.rotationY : 0,
    elapsedSeconds: Number.isFinite(raw.elapsedSeconds) && raw.elapsedSeconds >= 0 ? raw.elapsedSeconds : 0,
    objective:
      typeof raw.objective === 'string' && raw.objective
        ? raw.objective
        : 'OBJETIVO: Inspecione o PC-01 (Terminal Principal).',
    progress: {
      ...base,
      ...rawProg,
      inventory: Array.isArray(rawProg.inventory) ? rawProg.inventory.filter(i => typeof i === 'string') : [],
      installedParts: {
        ...base.installedParts,
        ...(rawProg.installedParts && typeof rawProg.installedParts === 'object' ? rawProg.installedParts : {}),
      },
      cables: {
        ...base.cables,
        ...(rawProg.cables && typeof rawProg.cables === 'object' ? rawProg.cables : {}),
      },
    },
  };
}