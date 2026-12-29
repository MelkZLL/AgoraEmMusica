// Copyright (c) 2026 MelkZLL — SPDX-License-Identifier: PolyForm-Strict-1.0.0
// Fase 1 — casca visual "Estúdio Escuro Moderno".
// Este arquivo cuida apenas das interações visuais (modais, controles e grade de demonstração).
// O áudio, a edição real das notas e as exportações entram nas fases seguintes.

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ==========================================================================
   1. Toast (aviso rápido na parte inferior)
   ========================================================================== */

const toastEl = $('#toast');
let toastTimer = 0;

function showToast(message, duration = 3200) {
  if (!toastEl) return;
  window.clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), duration);
}

/* ==========================================================================
   2. Modais (diálogos nativos)
   ========================================================================== */

$$('[data-open-modal]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const dialog = document.getElementById(trigger.dataset.openModal);
    if (dialog && !dialog.open) dialog.showModal();
  });
});

$$('dialog.modal').forEach((dialog) => {
  $$('[data-close-modal]', dialog).forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });

  // Fecha ao clicar no fundo escurecido (fora do cartão do modal).
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const outside = event.clientX < rect.left || event.clientX > rect.right
      || event.clientY < rect.top || event.clientY > rect.bottom;
    if (outside) dialog.close();
  });
});

/* ==========================================================================
   3. Controles visuais (Fase 1)
   ========================================================================== */

// Recursos que só funcionam nas fases seguintes: avisam em vez de não fazer nada.
document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-future]');
  if (!el) return;
  event.preventDefault();
  showToast(`Disponível na ${el.dataset.future}. Esta tela é a prévia visual da Fase 1.`);
});

// Botões segmentados (grade, compassos, repetições, tipo de sugestão).
$$('.segmented').forEach((group) => {
  $$('[data-seg]', group).forEach((button) => {
    button.addEventListener('click', () => {
      $$('[data-seg]', group).forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    });
  });
});

// Botões de alternância simples (Loop, Metrônomo).
$$('[data-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    const isOn = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(isOn));
    button.classList.toggle('is-on', isOn);
  });
});

// Chips de compasso do gerador (seleção múltipla visual).
$$('[data-chip-toggle]').forEach((chip) => {
  chip.addEventListener('click', () => {
    const isOn = chip.getAttribute('aria-pressed') !== 'true';
    chip.setAttribute('aria-pressed', String(isOn));
  });
});

// Switches das ajudas musicais (Escala e Sugestão): desligar desabilita os controles vizinhos do grupo.
function toggleSwitch(button) {
  const isOn = button.getAttribute('aria-checked') !== 'true';
  button.setAttribute('aria-checked', String(isOn));
  button.classList.toggle('is-on', isOn);

  const group = button.closest('.tool-group');
  if (!group) return;

  [...group.children].forEach((child) => {
    if (child === button) return;
    child.classList.toggle('is-disabled', !isOn);

    if (child.matches('.select-wrap')) {
      const select = child.querySelector('select');
      if (select) select.disabled = !isOn;
    } else if (child.matches('.check-inline')) {
      const input = child.querySelector('input');
      if (input) input.disabled = !isOn;
    } else if (child.matches('.btn')) {
      child.disabled = !isOn;
    }
  });
}

$$('[data-switch]').forEach((button) => {
  button.addEventListener('click', () => toggleSwitch(button));
});

// Sliders com preenchimento colorido e valor exibido.
function bindRange(input, output) {
  if (!input) return;
  const update = () => {
    const value = Number(input.value);
    input.style.setProperty('--fill', `${value}%`);
    if (output) output.textContent = `${value}%`;
  };
  input.addEventListener('input', update);
  update();
}

bindRange($('#master-volume'), $('#master-volume-out'));
bindRange($('#import-volume'), $('#import-volume-out'));

// BPM: passos de ±1 (Shift = ±10) e limite entre 40 e 240.
const bpmInput = $('#bpm-input');
const clampBpm = (value) => Math.min(240, Math.max(40, Math.round(Number.isFinite(value) ? value : 120)));

$$('[data-bpm-step]').forEach((button) => {
  button.addEventListener('click', (event) => {
    const delta = Number(button.dataset.bpmStep) * (event.shiftKey ? 10 : 1);
    bpmInput.value = String(clampBpm(Number(bpmInput.value) + delta));
  });
});

bpmInput.addEventListener('change', () => {
  bpmInput.value = String(clampBpm(Number(bpmInput.value)));
});

// Evita que o Enter em campos de texto recarregue a página dentro dos modais.
$$('dialog.modal input').forEach((input) => {
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && input.type !== 'checkbox' && input.type !== 'radio') event.preventDefault();
  });
});

/* ==========================================================================
   4. Grade de demonstração (visual da Fase 1)
   Substituída pelos módulos reais de teclado/piano roll/bateria nas Fases 3+.
   ========================================================================== */

const LOW_MIDI = 36;   // Dó2
const HIGH_MIDI = 84;  // Dó6
const ROW_H = 20;      // precisa acompanhar --row-h do CSS
const BARS = 4;
const STEPS_PER_BAR = 8;                 // snap visual 1/8
const TOTAL_STEPS = BARS * STEPS_PER_BAR; // 32
const NOTE_NAMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

const isBlack = (midi) => BLACK_PCS.has(midi % 12);
const isC = (midi) => midi % 12 === 0;
const noteName = (midi) => `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;

const root = document.documentElement;
const rollScroll = $('#roll-scroll');
const rollRuler = $('#roll-ruler');
const keyboard = $('#piano-keyboard');

let barW = 300;
let beatW = 75;
let stepW = 37.5;

// Ajusta a largura dos compassos para preencher bem a área visível do piano roll.
function fitMetrics() {
  const available = rollScroll.clientWidth || 1000;
  barW = Math.max(260, Math.min(420, Math.floor(available / BARS)));
  beatW = barW / 4;
  stepW = barW / STEPS_PER_BAR;

  root.style.setProperty('--bar-w', `${barW}px`);
  root.style.setProperty('--beat-w', `${beatW}px`);
  root.style.setProperty('--step-w', `${stepW}px`);
  root.style.setProperty('--bars', String(BARS));
}

function renderKeyboard() {
  const fragment = document.createDocumentFragment();
  for (let midi = HIGH_MIDI; midi >= LOW_MIDI; midi -= 1) {
    const key = document.createElement('div');
    key.className = `piano-key ${isBlack(midi) ? 'is-black' : 'is-white'}${isC(midi) ? ' is-c' : ''}`;
    if (!isBlack(midi)) key.textContent = noteName(midi);
    fragment.appendChild(key);
  }
  keyboard.replaceChildren(fragment);
}

function renderRuler() {
  const fragment = document.createDocumentFragment();
  for (let bar = 0; bar < BARS; bar += 1) {
    const barEl = document.createElement('div');
    barEl.className = 'roll-ruler-bar';

    const number = document.createElement('span');
    number.className = 'roll-ruler-num';
    number.textContent = String(bar + 1);
    barEl.appendChild(number);

    for (let beat = 1; beat < 4; beat += 1) {
      const beatEl = document.createElement('span');
      beatEl.className = 'roll-ruler-beat';
      beatEl.style.left = `${beat * beatW + 5}px`;
      beatEl.textContent = String(beat + 1);
      barEl.appendChild(beatEl);
    }
    fragment.appendChild(barEl);
  }
  rollRuler.replaceChildren(fragment);
}

// Compo de exemplo: progressão C – Am – F – G com melodia por cima (só para prévia visual).
const CHORD_GROUPS = [
  { start: 0, notes: [64, 67, 72] },   // Dó maior:  Mi4, Sol4, Dó5
  { start: 8, notes: [64, 69, 72] },   // Lá menor: Mi4, Lá4, Dó5
  { start: 16, notes: [65, 69, 72] },  // Fá maior: Fá4, Lá4, Dó5
  { start: 24, notes: [67, 71, 74] },  // Sol maior: Sol4, Si4, Ré5
];

const CHORD_NOTES = CHORD_GROUPS.flatMap((group) =>
  group.notes.map((midi) => ({ midi, start: group.start, len: 4, kind: 'chord', selected: false })));

const MELODY_STEPS = [
  [76, 0, 2], [79, 2, 1], [76, 3, 1], [74, 4, 2], [72, 6, 2],
  [76, 8, 3], [72, 11, 1], [69, 12, 2], [67, 14, 2],
  [77, 16, 2], [76, 18, 2], [72, 20, 2], [69, 22, 2],
  [79, 24, 2], [76, 26, 2], [74, 28, 2], [72, 30, 2],
];
const MELODY_NOTES = MELODY_STEPS.map(([midi, start, len], index) =>
  ({ midi, start, len, kind: 'melody', selected: index === 5 }));

const DEMO_NOTES = [...CHORD_NOTES, ...MELODY_NOTES];

function renderRoll() {
  const rows = document.createDocumentFragment();
  for (let midi = HIGH_MIDI; midi >= LOW_MIDI; midi -= 1) {
    const row = document.createElement('div');
    row.className = `roll-row${isBlack(midi) ? ' is-black' : ''}${isC(midi) ? ' is-c' : ''}`;
    rows.appendChild(row);
  }
  $('#roll-view').replaceChildren(rows);

  const notes = document.createDocumentFragment();
  for (const note of DEMO_NOTES) {
    const el = document.createElement('div');
    el.className = `note note-${note.kind}${note.selected ? ' is-selected' : ''}`;
    el.style.top = `${(HIGH_MIDI - note.midi) * ROW_H}px`;
    el.style.left = `${note.start * stepW + 1}px`;
    el.style.width = `${Math.max(9, note.len * stepW - 3)}px`;
    notes.appendChild(el);
  }
  $('#roll-notes').replaceChildren(notes);

  $('#notes-meta').textContent = `${DEMO_NOTES.length} notas`;
  $('#playhead-demo').style.left = `${2 * stepW}px`;
}

const HAT_CLOSED = Array.from({ length: TOTAL_STEPS }, (_, index) => index)
  .filter((index) => index % STEPS_PER_BAR !== STEPS_PER_BAR - 1);

const DRUM_LANES = [
  { name: 'Bumbo', color: '#fbbf24', active: [0, 4, 8, 12, 14, 16, 20, 24, 28] },
  { name: 'Caixa', color: '#ff6b8b', active: [2, 6, 10, 14, 18, 22, 26, 30] },
  { name: 'Clap', color: '#a78bfa', active: [6, 22, 30] },
  { name: 'Chimbal fechado', color: '#2dd4bf', active: HAT_CLOSED },
  { name: 'Chimbal aberto', color: '#38bdf8', active: [7, 15, 23, 31] },
];

function renderDrums() {
  const labels = document.createDocumentFragment();
  const grid = document.createDocumentFragment();

  const ruler = document.createElement('div');
  ruler.className = 'drum-ruler';
  for (let bar = 0; bar < BARS; bar += 1) {
    const barEl = document.createElement('div');
    barEl.className = 'drum-ruler-bar';
    barEl.innerHTML = `<b>${bar + 1}</b><span>compasso</span>`;
    ruler.appendChild(barEl);
  }
  grid.appendChild(ruler);

  DRUM_LANES.forEach((lane, index) => {
    const label = document.createElement('div');
    label.className = 'drum-label';
    label.style.setProperty('--lane', lane.color);
    label.innerHTML = `<span class="dot"></span><span>${lane.name}</span><small>${String(index + 1).padStart(2, '0')}</small>`;
    labels.appendChild(label);

    const row = document.createElement('div');
    row.className = 'drum-row';
    row.style.setProperty('--lane', lane.color);
    const active = new Set(lane.active);

    for (let step = 0; step < TOTAL_STEPS; step += 1) {
      const local = step % STEPS_PER_BAR;
      const cell = document.createElement('span');
      cell.className = 'drum-step'
        + (local % 2 === 0 ? ' is-beat' : '')
        + (local === 0 ? ' is-bar' : '')
        + (active.has(step) ? ' is-active' : '');
      cell.innerHTML = '<i></i>';
      row.appendChild(cell);
    }
    grid.appendChild(row);
  });

  $('#drum-labels').replaceChildren(labels);
  $('#drum-grid').replaceChildren(grid);
}

// Mantém teclado e régua alinhados à rolagem do piano roll.
function syncScroll() {
  rollRuler.style.transform = `translateX(${-rollScroll.scrollLeft}px)`;
  keyboard.style.transform = `translateY(${-rollScroll.scrollTop}px)`;
}

rollScroll.addEventListener('scroll', syncScroll, { passive: true });

// Recalcula medidas ao redimensionar a janela.
let resizeTimer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    fitMetrics();
    renderRuler();
    renderRoll();
    syncScroll();
  }, 100);
});

/* ==========================================================================
   5. Inicialização
   ========================================================================== */

fitMetrics();
renderKeyboard();
renderRuler();
renderRoll();
renderDrums();
// Mostra a região onde estão as notas da demonstração (Dó6 no topo, rola 4 semitons).
rollScroll.scrollTop = 4 * ROW_H;
syncScroll();
