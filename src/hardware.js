// Bancada de hardware: minigame de encaixar a peça no slot correto.
// Aceita arrastar (Pointer Events) e também clicar na peça e depois no slot (teclado/toque).
import { playSfx } from './audio.js';

// Configuração de cada peça: slots disponíveis e o slot compatível.
const BENCH = {
  ram_ecc: {
    title: 'PC-03 · PLACA-MÃE',
    part: 'RAM ECC 128MB',
    slots: ['A1', 'A2', 'A3', 'A4'],
    correct: 'A3',
    kind: 'dimm',
    hint: 'Encaixe o módulo em um slot de memória. Só um slot tem canal ECC ativo.',
    wrong: slot => `Curto no slot ${slot}: esse canal não aceita memória ECC.`,
  },
  nic_optica: {
    title: 'PC-04 · BARRAMENTO',
    part: 'PLACA ÓPTICA',
    slots: ['PCI-1', 'PCI-2', 'PCI-3'],
    correct: 'PCI-2',
    kind: 'pci',
    hint: 'Encaixe a placa em um slot PCI. Apenas um reconhece fibra óptica.',
    wrong: slot => `O slot ${slot} não reconhece a placa óptica.`,
  },
};

const el = id => document.querySelector(id);
let current = null; // { cfg, onSuccess, onCancel, selected, errors }

export const isBenchOpen = () => current !== null;

export function openBench(partId, { onSuccess, onCancel }) {
  const cfg = BENCH[partId];
  if (!cfg) return;
  current = { cfg, onSuccess, onCancel, selected: false, errors: 0, busy: false };

  el('#bench-title').textContent = cfg.title;
  el('#bench-hint').textContent = cfg.hint;
  setMessage('Arraste a peça até um slot — ou clique na peça e depois no slot.');

  // Monta os slots da placa-mãe.
  const board = el('#bench-board');
  board.className = `board ${cfg.kind}`;
  board.replaceChildren(
    ...cfg.slots.map(name => {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'slot';
      slot.dataset.slot = name;
      slot.setAttribute('aria-label', `Slot ${name}`);
      slot.innerHTML = `<span>${name}</span>`;
      slot.addEventListener('click', () => trySlot(slot));
      return slot;
    })
  );

  // Peça na bandeja.
  const part = el('#bench-part');
  part.textContent = cfg.part;
  part.className = `part ${cfg.kind}`;
  part.style.transform = '';
  el('#bench-modal').classList.remove('hidden');
  part.focus();
}

export function closeBench(success = false) {
  if (!current) return;
  const { onSuccess, onCancel } = current;
  current = null;
  el('#bench-modal').classList.add('hidden');
  (success ? onSuccess : onCancel)?.();
}

function setMessage(text, type = '') {
  const msg = el('#bench-msg');
  msg.textContent = text;
  msg.className = type;
}

function selectPart(on) {
  if (!current) return;
  current.selected = on;
  el('#bench-part').classList.toggle('selected', on);
  if (on) setMessage('Peça em mãos. Escolha o slot.');
}

function trySlot(slot) {
  if (!current || current.busy) return;
  if (!current.selected) {
    setMessage('Pegue a peça primeiro (clique nela ou arraste).', 'warn');
    return;
  }
  const { cfg } = current;
  const name = slot.dataset.slot;

  if (name === cfg.correct) {
    current.busy = true;
    slot.classList.add('ok');
    el('#bench-part').classList.add('hidden-part');
    playSfx('seat');
    setMessage(`Peça encaixada no slot ${name}. Verificando...`, 'ok');
    setTimeout(() => closeBench(true), 900);
    return;
  }

  // Slot errado: feedback e a peça volta para a bandeja.
  current.errors++;
  slot.classList.add('bad');
  setTimeout(() => slot.classList.remove('bad'), 500);
  playSfx('error');
  selectPart(false);
  const extra = current.errors >= 3 ? ' Releia as anotações do PC-01.' : '';
  setMessage(cfg.wrong(name) + extra, 'bad');
}

// --- Arrastar e soltar (Pointer Events) ---
const part = el('#bench-part');
let drag = null;

part.addEventListener('pointerdown', e => {
  if (!current || current.busy) return;
  part.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
});

part.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 6) drag.moved = true;
  if (drag.moved) {
    part.classList.add('dragging');
    part.style.transform = `translate(${dx}px, ${dy}px)`;
  }
});

part.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const { moved } = drag;
  drag = null;
  part.classList.remove('dragging');
  if (!moved) {
    // Clique simples: alterna "peça em mãos".
    selectPart(!current?.selected);
    return;
  }
  // Soltou: procura o slot sob o ponteiro.
  const target = document.elementsFromPoint(e.clientX, e.clientY).find(n => n.classList?.contains('slot'));
  part.style.transform = '';
  if (target) {
    selectPart(true);
    trySlot(target);
  } else {
    selectPart(false);
    setMessage('Solte a peça sobre um slot.', 'warn');
  }
});

// Teclado: Enter/Espaço na peça = pegar; ESC = cancelar.
part.addEventListener('keydown', e => {
  if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    selectPart(!current?.selected);
  }
});

addEventListener('keydown', e => {
  if (current && e.code === 'Escape') {
    e.preventDefault();
    closeBench(false);
  }
});

el('#bench-cancel').addEventListener('click', () => closeBench(false));
