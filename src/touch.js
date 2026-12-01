// Controles de toque: joystick virtual (mover), arrastar na tela (olhar), botão E e pausa.
// Em celulares/tablets não existe Pointer Lock; então "simulamos" lock/unlock do PointerLockControls.
import { THREE, camera, renderer, controls } from './core.js';

// Só ativa em telas de toque sem mouse (notebooks com touchscreen continuam usando mouse).
export const isTouchDevice = matchMedia('(pointer: coarse) and (hover: none)').matches;

const LOOK_SPEED = 0.005; // radianos por pixel arrastado
const STICK_RADIUS = 48; // alcance do joystick em pixels
const DEAD_ZONE = 0.3; // fração do raio abaixo da qual não anda

export function initTouch({ keys, onInteract }) {
  if (!isTouchDevice) return;
  document.body.classList.add('touch');

  // Lock/unlock "virtuais": mantêm o mesmo fluxo de eventos que o jogo já usa.
  controls.lock = () => {
    if (controls.isLocked) return;
    controls.isLocked = true;
    document.body.classList.add('playing');
    controls.dispatchEvent({ type: 'lock' });
  };
  controls.unlock = () => {
    if (!controls.isLocked) return;
    controls.isLocked = false;
    document.body.classList.remove('playing');
    releaseStick();
    controls.dispatchEvent({ type: 'unlock' });
  };

  // --- Olhar: arrastar o dedo sobre o canvas ---
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  let lookId = null;
  let lastX = 0;
  let lastY = 0;

  renderer.domElement.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !controls.isLocked || lookId !== null) return;
    lookId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture(e.pointerId);
  });

  renderer.domElement.addEventListener('pointermove', e => {
    if (e.pointerId !== lookId) return;
    euler.setFromQuaternion(camera.quaternion);
    euler.y -= (e.clientX - lastX) * LOOK_SPEED;
    euler.x -= (e.clientY - lastY) * LOOK_SPEED;
    euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x)); // não virar de cabeça para baixo
    camera.quaternion.setFromEuler(euler);
    lastX = e.clientX;
    lastY = e.clientY;
  });

  const endLook = e => {
    if (e.pointerId === lookId) lookId = null;
  };
  renderer.domElement.addEventListener('pointerup', endLook);
  renderer.domElement.addEventListener('pointercancel', endLook);

  // --- Mover: joystick virtual transformado em teclas WASD ---
  const stick = document.querySelector('#stick');
  const knob = document.querySelector('#stick-knob');
  let stickId = null;

  function releaseStick() {
    stickId = null;
    knob.style.transform = '';
    for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) delete keys[k];
  }

  function moveStick(e) {
    const r = stick.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > STICK_RADIUS) {
      dx = (dx / len) * STICK_RADIUS;
      dy = (dy / len) * STICK_RADIUS;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / STICK_RADIUS;
    const ny = dy / STICK_RADIUS;
    keys.KeyW = ny < -DEAD_ZONE;
    keys.KeyS = ny > DEAD_ZONE;
    keys.KeyA = nx < -DEAD_ZONE;
    keys.KeyD = nx > DEAD_ZONE;
  }

  stick.addEventListener('pointerdown', e => {
    if (stickId !== null) return;
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  });
  stick.addEventListener('pointermove', e => {
    if (e.pointerId === stickId) moveStick(e);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    stick.addEventListener(type, e => {
      if (e.pointerId === stickId) releaseStick();
    });
  }

  // --- Botões ---
  document.querySelector('#touch-interact').addEventListener('click', onInteract);
  document.querySelector('#touch-pause').addEventListener('click', () => controls.unlock());
}
