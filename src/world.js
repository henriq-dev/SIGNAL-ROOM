// Mundo 3D: quarto, computadores, peças, cabos e estado visual.
import { THREE, scene } from './core.js';
import { game, updateInventoryHUD } from './state.js';
import { createScreenDisplay } from './screens.js';

// Materiais e iluminação geral.
const mat = (color, roughness = 0.8, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

scene.add(new THREE.HemisphereLight(0x9aa9ff, 0x17101f, 1.15));
const ceilingLight = new THREE.PointLight(0x6677ff, 34, 18);
ceilingLight.position.set(0, 3.2, 0);
scene.add(ceilingLight);

const pinkLight = new THREE.PointLight(0x8e3f9f, 16, 10);
pinkLight.position.set(-3, 2, 1);
scene.add(pinkLight);

// Quarto: piso, paredes, teto e rodapés.
const room = new THREE.Group();
scene.add(room);

function box(parent, w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

box(room, 12, 0.2, 12, mat(0x171a29), 0, -0.1, 0);
box(room, 12, 4, 0.2, mat(0x171321), 0, 2, -6);
box(room, 0.2, 4, 12, mat(0x171321), -6, 2, 0);
box(room, 0.2, 4, 12, mat(0x111629), 6, 2, 0);
box(room, 12, 0.2, 12, mat(0x090b16), 0, 4, 0);
box(room, 12, 0.12, 0.2, mat(0x34304d), 0, 0.08, -5.85);
box(room, 0.12, 0.12, 12, mat(0x34304d), -5.85, 0.08, 0);

// Janela com chuva estilizada.
box(room, 2.8, 2.1, 0.12, mat(0x202b50, 0.3), -3.2, 2, -5.82);
for (let i = 0; i < 12; i++) box(room, 0.018, 1.9, 0.025, mat(0x697db5), -4.5 + i * 0.23, 2, -5.72);
for (let i = 0; i < 7; i++) box(room, 2.65, 0.012, 0.025, mat(0x697db5), -3.2, 1.15 + i * 0.27, -5.72);

// Cama.
box(room, 2.8, 0.35, 3.1, mat(0x29283b), 3.9, 0.25, 3.7);
box(room, 2.7, 0.18, 2.9, mat(0x4b4a68), 3.9, 0.48, 3.7);
box(room, 2.7, 0.35, 0.45, mat(0x777b9b), 3.9, 0.65, 5.0);

// Mesa principal e prateleiras.
box(room, 5.7, 0.16, 1.25, mat(0x392d3b), 0, 1.05, -3.9);
for (const x of [-2.6, 2.6]) box(room, 0.16, 1, 0.16, mat(0x242033), x, 0.5, -3.9);
box(room, 5.4, 0.12, 0.35, mat(0x34283a), 0, 2.65, -5.55);
for (let x = -2.4; x <= 2.4; x += 0.6) box(room, 0.025, 0.025, 0.025, mat(0x8e79b8), x, 2.58, -5.35);

// Posters abstratos na parede.
box(room, 1.25, 1.7, 0.04, mat(0x25223d), 4.7, 2.7, -5.84);
box(room, 0.75, 1.2, 0.025, mat(0x4b315b), 4.7, 2.7, -5.8);

// Computadores interativos.
export const interactables = [];
function makeComputer(id, name, x, z, glowColor = 0x8eaaff, rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  scene.add(group);

  box(group, 0.58, 0.82, 0.62, mat(0x34384a, 0.65), 0, 0.48, 0);
  box(group, 0.42, 0.035, 0.025, mat(0x111522), 0, 0.65, 0.318);

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x55ffad })
  );
  led.position.set(0.19, 0.68, 0.34);
  group.add(led);

  const display = createScreenDisplay(id);
  box(group, 0.92, 0.65, 0.12, mat(0x171b2b), 0, 1.45, -0.12);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.54),
    new THREE.MeshBasicMaterial({ map: display.texture })
  );
  screen.position.set(0, 1.45, -0.052);
  group.add(screen);

  box(group, 0.12, 0.32, 0.12, mat(0x34384a), 0, 1.02, -0.12);
  box(group, 0.52, 0.035, 0.32, mat(0x454158), 0, 0.88, -0.12);

  const glow = new THREE.PointLight(glowColor, 2.2, 3);
  glow.position.set(0, 1.55, 0.3);
  group.add(glow);

  interactables.push({ id, name, position: new THREE.Vector3(x, 0, z), group, screen, glow, display });
}

makeComputer('pc01', 'PC-01 · TERMINAL PRINCIPAL', -1.9, -3.65, 0x829cff);
makeComputer('pc02', 'PC-02 · TERMINAL ANTIGO', 0, -3.65, 0x79d6c0);
makeComputer('pc03', 'PC-03 · SERVIDOR LOCAL', 1.9, -3.65, 0x9c80ff);
makeComputer('pc04', 'PC-04 · ESTAÇÃO AUXILIAR', 4.65, -1.8, 0x3a527a);
makeComputer('pc05', 'PC-05 · ESTAÇÃO DE SAÍDA', 0, 11.0, 0xffd9a0, Math.PI);

// Peças físicas coletáveis no quarto.
export const pickups = [];
function makePickup(id, label, x, y, z, color) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  scene.add(group);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.03, 0.14),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.4 })
  );
  group.add(board);

  const beacon = new THREE.PointLight(color, 1.1, 1.6);
  beacon.position.set(0, 0.25, 0);
  group.add(beacon);

  pickups.push({ id, label, position: new THREE.Vector3(x, y, z), group });
}

makePickup('ram_ecc', 'Módulo RAM ECC 128MB', -3.4, 0.36, -3.7, 0x73f7c5);
makePickup('nic_optica', 'Placa de Rede Óptica', 3.1, 0.62, 2.5, 0xffb36b);

// Rack de servidores e equipamentos de rede.
box(room, 0.95, 2.1, 0.85, mat(0x202638), -4.9, 1.05, -3.9);
for (let i = 0; i < 5; i++) {
  box(room, 0.78, 0.28, 0.04, mat(0x343e58), -4.9, 0.3 + i * 0.38, -3.43);
  for (let j = 0; j < 4; j++) {
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 8, 6),
      new THREE.MeshBasicMaterial({ color: j === 0 ? 0x65ffad : 0x6b82ff })
    );
    led.position.set(-5.18 + j * 0.16, 0.3 + i * 0.38, -3.39);
    room.add(led);
  }
}

// Cabos estáticos decorativos.
function makeCableMesh(points, color = 0x8a65bd, r = 0.025) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.15 });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r, 6, false), material);
  scene.add(mesh);
  return mesh;
}
makeCableMesh([[-1.9, 0.04, -3.65], [-1.5, 0.035, -2.8], [-0.5, 0.035, -2.2], [1, 0.035, -2.8], [1.9, 0.04, -3.65]], 0x8b70c8);
makeCableMesh([[1.9, 0.04, -3.65], [2.8, 0.04, -2.7], [3.8, 0.04, -2.2], [4.65, 0.04, -1.8]], 0x9b4d9b);

// Cabos interativos (podem ser conectados/desconectados).
export const interactiveCables = [];
function makeInteractiveCable({ id, label, pointPos, disconnectedPoints, connectedPoints, activeColor }) {
  const disconnectedMesh = makeCableMesh(disconnectedPoints, 0x2b3244, 0.026);
  const connectedMesh = makeCableMesh(connectedPoints, activeColor, 0.028);

  const plugIndicator = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 8),
    new THREE.MeshBasicMaterial({ color: activeColor })
  );
  plugIndicator.position.set(pointPos.x, 0.14, pointPos.z);
  scene.add(plugIndicator);

  interactiveCables.push({
    id,
    label,
    position: new THREE.Vector3(pointPos.x, 0, pointPos.z),
    disconnectedMesh,
    connectedMesh,
    plugIndicator,
    activeColor,
  });
}

makeInteractiveCable({
  id: 'rack_to_pc03',
  label: 'Cabo Ethernet Uplink (Rack -> Servidor PC-03)',
  pointPos: { x: -4.1, z: -3.2 },
  disconnectedPoints: [[-4.1, 0.03, -3.1], [-3.2, 0.03, -2.4], [-1.5, 0.03, -2.1], [0.5, 0.03, -2.3], [1.9, 0.04, -3.65]],
  connectedPoints: [[-4.85, 0.45, -3.42], [-4.1, 0.05, -3.1], [-2.5, 0.04, -2.1], [0, 0.04, -2.2], [1.9, 0.04, -3.65]],
  activeColor: 0x4deeea,
});

makeInteractiveCable({
  id: 'power_pc04',
  label: 'Cabo de Força AC (Estação Auxiliar PC-04)',
  pointPos: { x: 3.85, z: -1.65 },
  disconnectedPoints: [[3.7, 0.03, -1.5], [4.1, 0.03, -1.4], [4.4, 0.03, -1.6]],
  connectedPoints: [[3.7, 0.03, -1.5], [4.15, 0.12, -1.65], [4.65, 0.35, -1.8]],
  activeColor: 0xffb36b,
});

// Pequenos objetos.
for (let i = 0; i < 18; i++) {
  box(room, 0.035, 0.025, 0.035, mat(i % 3 === 0 ? 0x77718c : 0x3b3a50), -2.3 + i * 0.25, 0.13, -2.8 + (i % 2) * 0.08);
}
for (let i = 0; i < 3; i++) box(room, 0.18, 0.28, 0.18, mat(0x292d40), -3.7 + i * 0.3, 0.18, -3.7);

// Parede sul com vão de porta (2 m) e a Sala 02 atrás dela.
export const DOOR_POS = { x: 0, z: 5.6 };
box(room, 5, 4, 0.2, mat(0x171321), -3.5, 2, 6);
box(room, 5, 4, 0.2, mat(0x171321), 3.5, 2, 6);
box(room, 2, 1.4, 0.2, mat(0x171321), 0, 3.3, 6); // verga acima da porta

// Porta (some quando aberta) com LED de trava: vermelho = trancada, verde = pode abrir.
const doorPanel = box(room, 1.96, 2.6, 0.1, mat(0x2a2440, 0.5), 0, 1.3, 5.95);
const doorLed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff6b8b }));
doorLed.position.set(0.7, 1.3, 5.88);
scene.add(doorLed);

// Sala 02: piso, paredes, teto, janela e mesa do PC-05.
box(room, 7, 0.2, 6, mat(0x151826), 0, -0.1, 9);
box(room, 7, 4, 0.2, mat(0x171321), 0, 2, 12);
box(room, 0.2, 4, 6, mat(0x171321), -3.5, 2, 9);
box(room, 0.2, 4, 6, mat(0x111629), 3.5, 2, 9);
box(room, 7, 0.2, 6, mat(0x090b16), 0, 4, 9);
box(room, 2.4, 0.1, 1.2, mat(0x392d3b), 0, 1.0, 11.1);
for (const x of [-1.0, 1.0]) box(room, 0.1, 1, 0.1, mat(0x242033), x, 0.5, 11.1);
// Janela pintada em canvas: muda conforme o final (amanhecer físico ou chuva de dados).
const windowCanvas = document.createElement('canvas');
windowCanvas.width = 512;
windowCanvas.height = 288;
const windowTexture = new THREE.CanvasTexture(windowCanvas);
let paintedEnding;

function paintWindow(ending) {
  if (paintedEnding === ending) return; // só repinta quando o final muda
  paintedEnding = ending;
  const c = windowCanvas.getContext('2d');
  const { width: W, height: H } = windowCanvas;

  if (ending === 'A') {
    // Amanhecer: céu em degradê, sol baixo e skyline em silhueta.
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#6f9bd1');
    sky.addColorStop(0.55, '#ffcf9a');
    sky.addColorStop(1, '#ff9f6b');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff3d6';
    c.beginPath();
    c.arc(360, 190, 34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2a2440';
    const heights = [70, 110, 80, 140, 95, 120, 60, 130, 90, 105, 75, 115];
    heights.forEach((h, i) => c.fillRect(i * 44, H - h, 38, h));
  } else if (ending === 'B') {
    // Chuva de dados: colunas verdes sobre fundo escuro.
    c.fillStyle = '#03140f';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const x = i * 11 + 4;
      const len = 30 + ((i * 37) % 120);
      const y = (i * 53) % H;
      const g = c.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, 'rgba(115,247,197,0)');
      g.addColorStop(1, 'rgba(115,247,197,0.95)');
      c.fillStyle = g;
      c.fillRect(x, y, 3, len);
    }
    c.strokeStyle = 'rgba(115,247,197,0.12)';
    for (let x = 0; x < W; x += 32) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }
  } else {
    c.fillStyle = '#0a0d1c';
    c.fillRect(0, 0, W, H);
  }
  windowTexture.needsUpdate = true;
}

const windowGlass = new THREE.Mesh(
  new THREE.PlaneGeometry(3.2, 1.8),
  new THREE.MeshBasicMaterial({ map: windowTexture })
);
windowGlass.position.set(0, 2.3, 11.88);
windowGlass.rotation.y = Math.PI;
scene.add(windowGlass);
// Caixilho em cruz sobre o vidro.
box(room, 0.06, 1.8, 0.04, mat(0x1a1830), 0, 2.3, 11.84);
box(room, 3.2, 0.06, 0.04, mat(0x1a1830), 0, 2.3, 11.84);
box(room, 3.4, 0.08, 0.1, mat(0x34304d), 0, 1.36, 11.9);
const room2Light = new THREE.PointLight(0x6677ff, 14, 9);
room2Light.position.set(0, 3.3, 9);
scene.add(room2Light);

export function applyRoomVisualState() {
  // Porta, LED e iluminação da Sala 02 conforme o progresso e o final escolhido.
  doorPanel.visible = !game.progress.doorOpen;
  doorLed.visible = !game.progress.doorOpen;
  doorLed.material.color.setHex(game.progress.anomalyTriggered ? 0x65ffad : 0xff6b8b);
  const endingColor = { A: 0xffd9a0, B: 0x73f7c5 }[game.progress.ending] ?? 0x101424;
  paintWindow(game.progress.ending);
  room2Light.color.setHex(game.progress.ending ? endingColor : 0x6677ff);
  const pc05 = interactables.find(p => p.id === 'pc05');
  if (pc05) pc05.glow.color.setHex(endingColor);

  const pc04 = interactables.find(p => p.id === 'pc04');
  if (pc04) {
    if (game.progress.cables.power_pc04) {
      pc04.glow.color.setHex(0xffb36b);
      pc04.glow.intensity = 3.8;
    } else if (game.progress.serverUnlocked) {
      pc04.glow.color.setHex(0x73f7c5);
      pc04.glow.intensity = 4.2;
    } else {
      pc04.glow.color.setHex(0x3a527a);
      pc04.glow.intensity = 0.8;
    }
  }

  for (const item of pickups) {
    const collected =
      game.progress.inventory.includes(item.id) ||
      (item.id === 'ram_ecc' && game.progress.installedParts.pc03_ram) ||
      (item.id === 'nic_optica' && game.progress.installedParts.pc04_nic);
    item.group.visible = !collected;
  }

  for (const c of interactiveCables) {
    const isConnected = Boolean(game.progress.cables[c.id]);
    c.connectedMesh.visible = isConnected;
    c.disconnectedMesh.visible = !isConnected;
    c.plugIndicator.material.color.setHex(isConnected ? 0x65ffad : 0xff6b8b);
  }

  updateInventoryHUD();
}
