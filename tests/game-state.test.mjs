import test from 'node:test';
import assert from 'node:assert/strict';
import { START_POSITION, canOccupy, clockText } from '../src/game-state.js';

test('a posição inicial permite caminhar para a frente e para os lados', () => {
  assert.equal(canOccupy(START_POSITION.x, START_POSITION.z), true);
  assert.equal(canOccupy(0, 4.64), true);
  assert.equal(canOccupy(0.16, 4.8), true);
});
test('paredes bloqueiam posições fora do quarto', () => {
  for (const [x, z] of [[5.18, 0], [-5.18, 0], [0, 5.18], [0, -5.18]]) assert.equal(canOccupy(x, z), false);
  assert.equal(canOccupy(0, 5.16), true);
});
test('cama, mesa, rack e estação auxiliar têm colisão', () => {
  for (const [x, z] of [[3.9, 3.7], [0, -3.9], [-4.9, -3.9], [4.65, -1.8]]) assert.equal(canOccupy(x, z), false);
  assert.equal(canOccupy(0, -2.8), true);
});
test('coordenadas inválidas não atravessam a colisão', () => {
  assert.equal(canOccupy(NaN, 0), false);
  assert.equal(canOccupy(0, Infinity), false);
});
test('relógio avança corretamente e passa pela meia-noite', () => {
  assert.equal(clockText(0), '22:17');
  assert.equal(clockText(60), '22:18');
  assert.equal(clockText(43 * 60), '23:00');
  assert.equal(clockText(103 * 60), '00:00');
});

test('porta fechada bloqueia a passagem; aberta libera o vão e a Sala 02', () => {
  assert.equal(canOccupy(0, 5.5), false);
  assert.equal(canOccupy(0, 7, false), false);
  assert.equal(canOccupy(0, 5.5, true), true); // vão da porta
  assert.equal(canOccupy(0, 8, true), true); // Sala 02
});
test('paredes ao redor da porta e da Sala 02 continuam sólidas', () => {
  assert.equal(canOccupy(1.2, 5.6, true), false); // parede ao lado do vão
  assert.equal(canOccupy(-1.2, 5.6, true), false);
  assert.equal(canOccupy(3.3, 8, true), false); // parede lateral da Sala 02
  assert.equal(canOccupy(0, 11.8, true), false); // parede do fundo
  assert.equal(canOccupy(0, 10.8, true), false); // mesa do PC-05
});
