// @ts-check
/**
 * iqaWavExporter.js — Renderizador Offline WAV Estereo PCM-16 para Sayr Iqa' Studio (v2.2.0)
 * Sintetiza Dum, Tak, Ka, Es e Drone Modal 3:2 diretamente em Float32 -> WAV RIFF 44.1 kHz
 * sem depender de rede ou bibliotecas externas.
 */

const SAMPLE_RATE = 44100;

/**
 * Renderiza um ciclo Iqa' (com repeticoes e drone opcional) em ArrayBuffer WAV PCM-16 estereo.
 * @param {{ steps: string[], bpm: number, repeats?: number, droneHz?: number, includeDrone?: boolean }} opts
 * @returns {Uint8Array}
 */
export function renderIqaCycleToWavBytes({
  steps = ['DUM', 'TAK', 'ES', 'TAK', 'DUM', 'ES', 'TAK', 'ES'],
  bpm = 96,
  repeats = 2,
  droneHz = 130.81,
  includeDrone = false
} = {}) {
  const safeSteps = Array.isArray(steps) && steps.length > 0 ? steps : ['DUM', 'TAK', 'ES', 'TAK'];
  const safeBpm = Math.max(40, Math.min(220, Number(bpm) || 96));
  const safeRepeats = Math.max(1, Math.min(8, Math.round(Number(repeats) || 2)));
  const stepSec = 60 / safeBpm / 2;
  const totalSteps = safeSteps.length * safeRepeats;
  const tailSec = 0.65;
  const totalSamples = Math.ceil((totalSteps * stepSec + tailSec) * SAMPLE_RATE);

  const outL = new Float32Array(totalSamples);
  const outR = new Float32Array(totalSamples);

  // Sintese modal deterministica (PRNG LCG para transiente de aro/pele)
  let seed = 0x13579bdf;
  const nextNoise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let rep = 0; rep < safeRepeats; rep += 1) {
    for (let i = 0; i < safeSteps.length; i += 1) {
      const tok = String(safeSteps[i] || 'ES').toUpperCase();
      if (tok === 'ES') continue;
      const startSample = Math.floor((rep * safeSteps.length + i) * stepSec * SAMPLE_RATE);

      if (tok === 'DUM') {
        const dur = Math.floor(0.36 * SAMPLE_RATE);
        for (let n = 0; n < dur && startSample + n < totalSamples; n += 1) {
          const t = n / SAMPLE_RATE;
          const freq = 92 * Math.exp(-t * 4.5) + 56;
          const env = Math.exp(-t * 9.5) * Math.min(1, n / 40);
          const body = Math.sin(2 * Math.PI * freq * t) * 0.78 + Math.sin(2 * Math.PI * (freq * 1.58) * t) * 0.16;
          const click = n < 260 ? nextNoise() * Math.exp(-t * 140) * 0.18 : 0;
          const s = (body + click) * env * 0.72;
          outL[startSample + n] += s;
          outR[startSample + n] += s;
        }
      } else if (tok === 'TAK') {
        const dur = Math.floor(0.18 * SAMPLE_RATE);
        for (let n = 0; n < dur && startSample + n < totalSamples; n += 1) {
          const t = n / SAMPLE_RATE;
          const env = Math.exp(-t * 28) * Math.min(1, n / 16);
          const rim = Math.sin(2 * Math.PI * 520 * t) * 0.45 + Math.sin(2 * Math.PI * 1180 * t) * 0.35;
          const snap = nextNoise() * Math.exp(-t * 55) * 0.45;
          const s = (rim + snap) * env * 0.56;
          outL[startSample + n] += s * 0.85;
          outR[startSample + n] += s * 1.1;
        }
      } else {
        // KA / ornamento agudo
        const dur = Math.floor(0.12 * SAMPLE_RATE);
        for (let n = 0; n < dur && startSample + n < totalSamples; n += 1) {
          const t = n / SAMPLE_RATE;
          const env = Math.exp(-t * 40) * Math.min(1, n / 12);
          const s = (Math.sin(2 * Math.PI * 840 * t) * 0.35 + nextNoise() * 0.5) * env * 0.42;
          outL[startSample + n] += s * 1.08;
          outR[startSample + n] += s * 0.84;
        }
      }
    }
  }

  if (includeDrone && Number.isFinite(droneHz) && droneHz > 30) {
    const fadeSamples = Math.floor(0.15 * SAMPLE_RATE);
    for (let n = 0; n < totalSamples; n += 1) {
      const t = n / SAMPLE_RATE;
      const fadeIn = Math.min(1, n / fadeSamples);
      const fadeOut = Math.min(1, (totalSamples - n) / fadeSamples);
      const env = fadeIn * fadeOut * 0.14;
      const d = Math.sin(2 * Math.PI * droneHz * t) * 0.65
        + Math.sin(2 * Math.PI * (droneHz * 1.5) * t) * 0.35;
      outL[n] += d * env;
      outR[n] += d * env;
    }
  }

  // Empacotar WAV RIFF PCM-16 Stereo
  const dataBytes = totalSamples * 4;
  const buf = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buf);
  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i += 1) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 2, true); // Stereo
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let n = 0; n < totalSamples; n += 1) {
    const l = Math.max(-1, Math.min(1, Math.tanh(outL[n])));
    const r = Math.max(-1, Math.min(1, Math.tanh(outR[n])));
    view.setInt16(offset, Math.round(l * 32767), true);
    view.setInt16(offset + 2, Math.round(r * 32767), true);
    offset += 4;
  }

  return new Uint8Array(buf);
}
