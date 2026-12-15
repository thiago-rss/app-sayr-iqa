// @ts-check
import { normalizeStroke } from './rhythmCatalog.js';
import { DRUM_PADS } from '../audio/drumLabEngine.js';

function writeVarLen(val) {
  let v = Math.max(0, Math.trunc(val));
  const bytes = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

/**
 * Gera um Standard MIDI File (SMF Format 0, Canal 10 GM Percussion) de 2 compassos/ciclos.
 * @param {{ steps: string[], bpm?: number, drumMatrix?: Record<string, boolean[]>, repeats?: number }} cfg
 * @returns {Uint8Array}
 */
export function buildGrooveMidiBytes({ steps, bpm = 96, drumMatrix = {}, repeats = 2 }) {
  const safeSteps = Array.isArray(steps) && steps.length ? steps.map(normalizeStroke) : ['DUM', 'TAK', 'ES', 'TAK'];
  const safeBpm = Math.max(40, Math.min(220, Math.round(Number(bpm) || 96)));
  const ppq = 480;
  const stepTicks = ppq / 2; // colcheia por passo
  const totalSteps = safeSteps.length * Math.max(1, Math.min(8, Math.trunc(repeats) || 2));

  /** @type {Array<{ tick: number, bytes: number[] }>} */
  const events = [];
  const usPerQuarter = Math.round(60000000 / safeBpm);
  events.push({
    tick: 0,
    bytes: [0xff, 0x51, 0x03, (usPerQuarter >> 16) & 0xff, (usPerQuarter >> 8) & 0xff, usPerQuarter & 0xff]
  });

  const strokeMidi = { DUM: 36, TAK: 38, KA: 39 };
  for (let s = 0; s < totalSteps; s += 1) {
    const tick = s * stepTicks;
    const tok = safeSteps[s % safeSteps.length];
    /** @type {Set<number>} */
    const velMap = { 1: 62, 2: 98, 3: 124 };
    /** @type {Map<number, number>} */
    const notesAtStep = new Map();
    if (tok === 'DUM' || tok === 'TAK' || tok === 'KA') notesAtStep.set(strokeMidi[tok], tok === 'DUM' ? 116 : 96);

    for (const pad of DRUM_PADS) {
      const row = drumMatrix?.[pad.id];
      const lvl = Array.isArray(row) ? (Number(row[s % row.length]) || 0) : 0;
      if (lvl > 0) notesAtStep.set(pad.midi, Math.max(notesAtStep.get(pad.midi) || 0, velMap[/** @type {1|2|3} */ (lvl)] || 96));
    }

    for (const [note, vel] of notesAtStep.entries()) {
      events.push({ tick, bytes: [0x99, note & 0x7f, vel] });
      events.push({ tick: tick + Math.round(stepTicks * 0.45), bytes: [0x89, note & 0x7f, 0] });
    }
  }

  events.sort((a, b) => a.tick - b.tick);
  /** @type {number[]} */
  const track = [];
  let prevTick = 0;
  for (const ev of events) {
    const delta = Math.max(0, ev.tick - prevTick);
    prevTick = ev.tick;
    track.push(...writeVarLen(delta), ...ev.bytes);
  }
  track.push(0x00, 0xff, 0x2f, 0x00); // End of Track

  const header = [
    0x4d, 0x54, 0x68, 0x64, // MThd
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x00,             // Format 0
    0x00, 0x01,             // 1 track
    (ppq >> 8) & 0xff, ppq & 0xff
  ];
  const trkLen = track.length;
  const trkHdr = [
    0x4d, 0x54, 0x72, 0x6b, // MTrk
    (trkLen >> 24) & 0xff, (trkLen >> 16) & 0xff, (trkLen >> 8) & 0xff, trkLen & 0xff
  ];
  return new Uint8Array([...header, ...trkHdr, ...track]);
}

export function serializeWheelSvg(svgEl) {
  if (!svgEl) return '';
  const clone = /** @type {SVGElement} */ (svgEl.cloneNode(true));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
}
