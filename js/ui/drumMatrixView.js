// @ts-check
import { DRUM_PADS } from '../audio/drumLabEngine.js';

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = String(text);
  return n;
}

const LEVEL_NAMES = Object.freeze({ 0: 'Off', 1: 'Ghost', 2: 'Normal', 3: 'Forte' });

export function renderDrumMatrixView(host, {
  matrix,
  voiceSettings,
  activeStep = -1,
  onToggleCell,
  onToggleMute,
  onToggleSolo,
  onPitchChange,
  onClearRow,
  onTriggerVoice
}) {
  if (!host) return;
  const frag = document.createDocumentFragment();

  for (const pad of DRUM_PADS) {
    const rowSteps = matrix[pad.id] || [];
    const cfg = voiceSettings[pad.id] || { muted: false, solo: false, pitch: 1.0 };

    const rowEl = el('div', 'matrix-row');
    const ctrl = el('div', 'matrix-row-ctrl');

    const nameBtn = el('button', 'matrix-voice-btn', pad.label);
    nameBtn.type = 'button';
    nameBtn.title = pad.sub;
    nameBtn.addEventListener('click', () => onTriggerVoice?.(pad.id));

    const muteBtn = el('button', 'matrix-mini-btn' + (cfg.muted ? ' is-muted' : ''), 'M');
    muteBtn.type = 'button';
    muteBtn.setAttribute('aria-pressed', String(cfg.muted));
    muteBtn.addEventListener('click', () => onToggleMute?.(pad.id));

    const soloBtn = el('button', 'matrix-mini-btn' + (cfg.solo ? ' is-solo' : ''), 'S');
    soloBtn.type = 'button';
    soloBtn.setAttribute('aria-pressed', String(cfg.solo));
    soloBtn.addEventListener('click', () => onToggleSolo?.(pad.id));

    const pitchInp = document.createElement('input');
    pitchInp.type = 'range';
    pitchInp.min = '0.7';
    pitchInp.max = '1.4';
    pitchInp.step = '0.05';
    pitchInp.value = String(cfg.pitch);
    pitchInp.className = 'matrix-pitch-slider';
    pitchInp.setAttribute('aria-label', pad.label + ' Pitch');
    pitchInp.addEventListener('input', () => onPitchChange?.(pad.id, Number(pitchInp.value)));

    const clrBtn = el('button', 'matrix-mini-btn', 'C');
    clrBtn.type = 'button';
    clrBtn.title = 'Clear';
    clrBtn.addEventListener('click', () => onClearRow?.(pad.id));

    ctrl.append(nameBtn, muteBtn, soloBtn, pitchInp, clrBtn);

    const cellsWrap = el('div', 'matrix-cells');
    rowSteps.forEach((rawLvl, idx) => {
      const lvl = Number(rawLvl) || 0;
      const cls = 'matrix-cell' + (lvl > 0 ? (' is-on is-lvl-' + lvl) : '') + (activeStep === idx ? ' is-playhead' : '');
      const cell = el('button', cls, lvl === 3 ? '!' : (lvl === 1 ? '·' : ''));
      cell.type = 'button';
      cell.title = LEVEL_NAMES[/** @type {0|1|2|3} */ (lvl)] || 'Off';
      cell.setAttribute('aria-pressed', String(lvl > 0));
      cell.addEventListener('click', () => onToggleCell?.(pad.id, idx));
      cellsWrap.append(cell);
    });

    rowEl.append(ctrl, cellsWrap);
    frag.append(rowEl);
  }

  host.replaceChildren(frag);
}
