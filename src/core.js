// Núcleo 3D: cena, câmera, renderizador e controles (singletons compartilhados).
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { START_POSITION } from './game-state.js';

// Cena, câmera e renderizador.
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070914);
scene.fog = new THREE.Fog(0x070914, 8, 25);

export const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 100);
camera.position.set(START_POSITION.x, START_POSITION.y, START_POSITION.z);

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

export const controls = new PointerLockControls(camera, renderer.domElement);
export { THREE };
