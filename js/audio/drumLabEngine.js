// @ts-check
import { normalizeStroke, computeZakhrafaOrnament } from '../core/rhythmCatalog.js';
import { createMasterOutputRack, MASTER_FX_PRESETS, loadSavedSignalChainState, saveSignalChainState } from './audioSignalChain.js';
import { midiMpeBridge } from './midiMpeBridge.js';
import { createMobileSessionGuard } from '../core/mobileAudioGuard.js';

export const DRUM_PADS = Object.freeze([
  { id: 'dum', key: '1', midi: 36, label: 'Dum', sub: 'Darbuka Low' },
  { id: 'tak', key: '2', midi: 38, label: 'Tak', sub: 'Darbuka Rim' },
  { id: 'ka', key: '3', midi: 39, label: 'Ka', sub: 'Finger Snap' },
  { id: 'riqq', key: '4', midi: 42, label: 'Riqq', sub: 'Jingles' },
  { id: 'kick', key: '5', midi: 35, label: 'Kick', sub: 'Sub Electronic' },
  { id: 'snare', key: '6', midi: 40, label: 'Snare', sub: 'Crisp Acoustic' },
  { id: 'hihat', key: '7', midi: 44, label: 'Hi-Hat', sub: 'Closed Hat' },
  { id: 'clave', key: '8', midi: 56, label: 'Clave', sub: 'Woodblock' }
]);

export const SOUND_KITS = Object.freeze([
  Object.freeze({ id: 'takht_classic', labelPt: 'Acústico (Darbuka & Pandeiro)', labelEn: 'Acoustic (Darbuka & Frame Drum)', dumStart: 162, dumEnd: 68, dumDecay: 0.21, kickStart: 124, kickEnd: 46, takFreq: 1950, kaFreq: 3100, riqqFreq: 5800, claveFreq: 2550, metallic: true }),
  Object.freeze({ id: 'drumlab_808', labelPt: 'DrumLab 808 / 909 (Eletrônico)', labelEn: 'DrumLab 808 / 909 (Electronic)', dumStart: 135, dumEnd: 42, dumDecay: 0.28, kickStart: 118, kickEnd: 36, takFreq: 1550, kaFreq: 2650, riqqFreq: 7200, claveFreq: 2200, metallic: false }),
  Object.freeze({ id: 'afro_brasil', labelPt: 'Afro-Brasil & Madeira (Alfaia)', labelEn: 'Afro-Brazil & Wood (Alfaia)', dumStart: 142, dumEnd: 56, dumDecay: 0.24, kickStart: 110, kickEnd: 48, takFreq: 1450, kaFreq: 2350, riqqFreq: 4600, claveFreq: 1980, metallic: false }),
  Object.freeze({ id: 'hybrid_studio', labelPt: 'Híbrido Studio (Equilibrado)', labelEn: 'Hybrid Studio (Balanced)', dumStart: 154, dumEnd: 60, dumDecay: 0.2, kickStart: 128, kickEnd: 42, takFreq: 1750, kaFreq: 2850, riqqFreq: 5400, claveFreq: 2450, metallic: true })
]);

// Dinâmica de 3 níveis na matriz: 0 = Off, 1 = Ghost, 2 = Normal, 3 = Forte
const LEVEL_CYCLE = Object.freeze({ 0: 2, 2: 3, 3: 1, 1: 0 });
const LEVEL_GAIN = Object.freeze({ 0: 0, 1: 0.42, 2: 0.85, 3: 1.18 });

export function createEmptyDrumMatrix(stepCount = 8) {
  const n = Math.max(2, Math.min(16, Math.trunc(Number(stepCount) || 8)));
  /** @type {Record<string, number[]>} */
  const mat = {};
  for (const p of DRUM_PADS) mat[p.id] = Array.from({ length: n }, () => 0);
  return mat;
}

export function createDefaultVoiceSettings() {
  /** @type {Record<string, { muted: boolean, solo: boolean, pitch: number, gain: number }>} */
  const map = {};
  for (const p of DRUM_PADS) map[p.id] = { muted: false, solo: false, pitch: 1.0, gain: 1.0 };
  return map;
}

export function createDrumLabEngine(opts = {}) {
  const mobileGuard = createMobileSessionGuard();
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {ReturnType<typeof createMasterOutputRack> | null} */
  let masterRack = null;
  /** @type {GainNode | null} */
  let iqaBusGain = null;
  let masterPresetId = loadSavedSignalChainState().master.presetId || 'STUDIO_BALANCED';
  /** @type {AudioBuffer | null} */
  let noiseBuf = null;

  let isPlaying = false;
  let soundKitId = 'takht_classic';
  let countInEnabled = false;
  let countInRemaining = 0;
  let taqsimBreak = false;
  let iqaVolume = 0.9;
  let droneVolume = 0.2;
  let bpm = 96;
  let zakhrafa = 0.25;
  let swing = 0;
  let humanize = 0.35;
  let speedTrainer = false;
  let gapMode = 'off';
  let inGapCycle = false;
  let autoZakhrafa = false;
  let baseZakhrafa = 0.25;
  let steps = ['DUM', 'TAK', 'ES', 'TAK', 'DUM', 'ES', 'TAK', 'ES'];
  let polyPattern = [];
  let drumMatrix = createEmptyDrumMatrix(8);
  let voiceSettings = createDefaultVoiceSettings();
  let stepIdx = 0;
  let cycleCount = 0;
  let nextStepTime = 0;
  let cycleAnchorTime = 0;
  let lastBeatPerfMs = 0;
  /** @type {any} */
  let timerId = null;
  /** @type {number[]} */
  let tapTimes = [];

  // Drone modal para Taqsim Companion
  let droneActive = false;
  let droneIncludeGhammaz = true;
  let droneRootHz = 130.81;
  let droneGhammazHz = 196.0;
  /** @type {GainNode | null} */
  let droneGain = null;
  /** @type {OscillatorNode[]} */
  let droneOscs = [];

  function getKit() {
    return SOUND_KITS.find((k) => k.id === soundKitId) || SOUND_KITS[0];
  }

  function syncWakeLock() {
    mobileGuard.requestWakeLockIfNeeded(isPlaying || droneActive).catch(() => {});
  }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const saved = loadSavedSignalChainState();
      masterRack = createMasterOutputRack(ctx, saved.master, { includeRoom: true, includeLimiter: true });
      masterRack.output.connect(ctx.destination);
      iqaBusGain = ctx.createGain();
      iqaBusGain.gain.value = taqsimBreak ? 0.0001 : iqaVolume;
      iqaBusGain.connect(masterRack.input);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function getMasterIn(c) { return masterRack ? masterRack.input : c.destination; }
  function getPercBus(c) { return iqaBusGain || getMasterIn(c); }

  function ensureNoise(c) {
    if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
    const len = Math.floor(c.sampleRate * 0.16);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function isVoiceAudible(voiceId) {
    const cfg = voiceSettings[voiceId];
    if (!cfg) return true;
    const anySolo = Object.values(voiceSettings).some((v) => v.solo);
    if (anySolo) return cfg.solo && !cfg.muted;
    return !cfg.muted;
  }

  function triggerVoice(voiceId, when = null, gainMult = 1.0, ignoreMute = false, directMaster = false) {
    if (!ignoreMute && !isVoiceAudible(voiceId)) return;
    const c = ensureContext();
    if (!c) return;
    const kit = getKit();
    const out = directMaster ? getMasterIn(c) : getPercBus(c);
    const cfg = voiceSettings[voiceId] || { pitch: 1.0, gain: 1.0 };
    const pitch = Math.max(0.6, Math.min(1.6, Number(cfg.pitch) || 1.0));
    const g = Math.max(0.05, Math.min(1.4, gainMult * (Number(cfg.gain) || 1.0)));
    const t = when ?? c.currentTime;

    try {
      if (voiceId === 'dum' || voiceId === 'kick') {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = 'sine';
        const startF = (voiceId === 'kick' ? kit.kickStart : kit.dumStart) * pitch;
        const endF = (voiceId === 'kick' ? kit.kickEnd : kit.dumEnd) * pitch;
        const dec = voiceId === 'kick' ? kit.dumDecay * 1.15 : kit.dumDecay;
        osc.frequency.setValueAtTime(startF, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endF), t + dec * 0.72);
        env.gain.setValueAtTime(0.48 * g, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + dec);
        osc.connect(env);
        env.connect(out);
        osc.start(t);
        osc.stop(t + dec + 0.02);

        // Sobretom orgânico de membrana para Darbuka / Alfaia
        if (voiceId === 'dum' && kit.id !== 'drumlab_808') {
          const ov = c.createOscillator();
          const ovEnv = c.createGain();
          ov.type = 'triangle';
          ov.frequency.setValueAtTime(startF * 1.58, t);
          ov.frequency.exponentialRampToValueAtTime(endF * 1.4, t + 0.06);
          ovEnv.gain.setValueAtTime(0.14 * g, t);
          ovEnv.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
          ov.connect(ovEnv);
          ovEnv.connect(out);
          ov.start(t);
          ov.stop(t + 0.08);
        }
      } else if (voiceId === 'clave') {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(kit.claveFreq * pitch, t);
        env.gain.setValueAtTime(0.30 * g, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
        osc.connect(env);
        env.connect(out);
        osc.start(t);
        osc.stop(t + 0.055);
      } else {
        const src = c.createBufferSource();
        src.buffer = ensureNoise(c);
        const filt = c.createBiquadFilter();
        filt.type = voiceId === 'hihat' || voiceId === 'riqq' ? 'highpass' : 'bandpass';
        const baseFreq = voiceId === 'tak' ? kit.takFreq : voiceId === 'ka' ? kit.kaFreq : voiceId === 'snare' ? 1280 : voiceId === 'riqq' ? kit.riqqFreq : 6800;
        filt.frequency.setValueAtTime(Math.min(14000, baseFreq * pitch), t);
        filt.Q.setValueAtTime(voiceId === 'ka' ? 3.5 : 2.2, t);
        const env = c.createGain();
        const dur = voiceId === 'snare' ? 0.13 : voiceId === 'riqq' ? 0.10 : 0.065;
        env.gain.setValueAtTime((voiceId === 'ka' ? 0.18 : 0.29) * g, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(filt);
        filt.connect(env);
        env.connect(out);
        src.start(t);
        src.stop(t + dur + 0.015);

        // Parciais metálicos de soalhas para Riqq no kit Takht/Híbrido
        if (voiceId === 'riqq' && kit.metallic) {
          for (const mult of [1.0, 1.37]) {
            const jOsc = c.createOscillator();
            const jEnv = c.createGain();
            jOsc.type = 'sine';
            jOsc.frequency.setValueAtTime(Math.min(13000, 4400 * mult * pitch), t);
            jEnv.gain.setValueAtTime(0.055 * g, t);
            jEnv.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
            jOsc.connect(jEnv);
            jEnv.connect(out);
            jOsc.start(t);
            jOsc.stop(t + 0.095);
          }
        }
      }
    } catch {}
  }

  function scheduleStep(c, idx, t) {
    const tok = normalizeStroke(steps[idx % steps.length]);
    const hOffsetSec = humanize > 0 ? ((Math.sin(idx * 2.399) * 0.008) * humanize) : 0;
    const playTime = Math.max(c.currentTime, t + hOffsetSec);

    if (!inGapCycle) {
      if (tok === 'DUM') triggerVoice('dum', playTime, 1.0);
      else if (tok === 'TAK') triggerVoice('tak', playTime, 0.92);
      else if (tok === 'KA') triggerVoice('ka', playTime, 0.78);
      else {
        const orn = computeZakhrafaOrnament(steps, idx, zakhrafa);
        if (orn) triggerVoice(orn.voice, playTime, orn.gain);
      }

      for (const pad of DRUM_PADS) {
        const row = drumMatrix[pad.id];
        const lvl = row ? Number(row[idx % row.length]) || 0 : 0;
        if (lvl > 0) {
          triggerVoice(pad.id, playTime, LEVEL_GAIN[/** @type {0|1|2|3} */ (lvl)] || 0.85);
        }
      }

      if (polyPattern.length > 0) {
        const pTok = normalizeStroke(polyPattern[idx % polyPattern.length]);
        if (pTok === 'TAK') triggerVoice('clave', playTime, 0.65);
        else if (pTok === 'KA') triggerVoice('hihat', playTime, 0.42);
      }
    }

    const delayMs = Math.max(0, Math.round((playTime - c.currentTime) * 1000));
    setTimeout(() => {
      if (!isPlaying) return;
      lastBeatPerfMs = performance.now();
      opts.onStep?.(idx, steps.length, tok, polyPattern.length ? (idx % polyPattern.length) : -1, 0);
    }, delayMs);
  }

  function scheduler() {
    if (!isPlaying) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    if (nextStepTime < c.currentTime - 0.2) nextStepTime = c.currentTime + 0.03;
    const baseStepSec = 60 / bpm / 2;

    while (nextStepTime < c.currentTime + 0.12) {
      if (countInRemaining > 0) {
        const beatNum = 5 - countInRemaining;
        const beatTime = nextStepTime;
        triggerVoice('clave', beatTime, beatNum === 1 ? 1.0 : 0.68, true, true);
        const delayMs = Math.max(0, Math.round((beatTime - c.currentTime) * 1000));
        setTimeout(() => {
          if (isPlaying) opts.onStep?.(-1, steps.length, 'ES', -1, beatNum);
        }, delayMs);
        countInRemaining -= 1;
        nextStepTime += baseStepSec * 2; // 1 pulso de semínima por clique do count-in
        if (countInRemaining === 0) cycleAnchorTime = nextStepTime;
        continue;
      }

      const curIdx = stepIdx % steps.length;
      if (curIdx === 0) cycleAnchorTime = nextStepTime;
      const swingShift = (curIdx % 2 === 1) ? (baseStepSec * swing * 0.35) : 0;
      scheduleStep(c, curIdx, nextStepTime + swingShift);
      stepIdx += 1;
      if (stepIdx % steps.length === 0) {
        cycleCount += 1;
        if (speedTrainer && cycleCount % 2 === 0 && bpm < 180) {
          bpm = Math.min(180, bpm + 2);
          opts.onBpmChange?.(bpm);
        }
        if (gapMode === 'every4') inGapCycle = (cycleCount % 4 === 3);
        else if (gapMode === 'every2') inGapCycle = (cycleCount % 2 === 1);
        else if (gapMode === 'random') inGapCycle = cycleCount > 0 && Math.random() < 0.35;
        else inGapCycle = false;

        if (autoZakhrafa && cycleCount % 2 === 0) {
          const arcOffsets = [0, 0.18, 0.05, 0.32];
          const phase = Math.floor(cycleCount / 2) % arcOffsets.length;
          zakhrafa = Math.max(0.05, Math.min(0.95, Number((baseZakhrafa + arcOffsets[phase]).toFixed(2))));
          opts.onZakhrafaChange?.(zakhrafa);
        }
      }
      nextStepTime += baseStepSec;
    }
  }

  function start() {
    stop();
    const c = ensureContext();
    if (!c) return false;
    isPlaying = true;
    stepIdx = 0;
    cycleCount = 0;
    inGapCycle = false;
    countInRemaining = countInEnabled ? 4 : 0;
    nextStepTime = c.currentTime + 0.04;
    cycleAnchorTime = nextStepTime;
    scheduler();
    timerId = setInterval(scheduler, 25);
    syncWakeLock();
    return true;
  }

  function stop() {
    isPlaying = false;
    countInRemaining = 0;
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    stepIdx = 0;
    opts.onStep?.(-1, steps.length, 'ES', -1, 0);
    syncWakeLock();
  }

  function setTaqsimBreak(active) {
    taqsimBreak = Boolean(active);
    if (ctx && iqaBusGain) {
      const now = ctx.currentTime;
      iqaBusGain.gain.cancelScheduledValues(now);
      iqaBusGain.gain.setTargetAtTime(taqsimBreak ? 0.0001 : iqaVolume, now, 0.22);
    }
    return taqsimBreak;
  }

  function stopDrone() {
    if (!ctx) { droneActive = false; syncWakeLock(); return; }
    const now = ctx.currentTime;
    if (droneGain) {
      try { droneGain.gain.setTargetAtTime(0.0001, now, 0.04); } catch {}
    }
    droneOscs.forEach((o) => { try { o.stop(now + 0.15); } catch {} });
    droneOscs = [];
    droneActive = false;
    syncWakeLock();
  }

  function startDrone(rootHz = droneRootHz, ghammazHz = droneGhammazHz, includeGhammaz = droneIncludeGhammaz) {
    const c = ensureContext();
    if (!c) return false;
    stopDrone();
    droneRootHz = Number(rootHz) || 130.81;
    droneGhammazHz = Number(ghammazHz) || (droneRootHz * 1.5);
    droneIncludeGhammaz = Boolean(includeGhammaz);
    const now = c.currentTime;
    droneGain = c.createGain();
    droneGain.gain.setValueAtTime(0.0001, now);
    droneGain.gain.linearRampToValueAtTime(droneVolume, now + 0.28);
    const lpf = c.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(580, now);
    droneGain.connect(lpf);
    lpf.connect(getMasterIn(c));

    const freqs = [droneRootHz, droneRootHz * 0.5];
    if (droneIncludeGhammaz) freqs.push(droneGhammazHz);
    droneOscs = freqs.map((f, i) => {
      const osc = c.createOscillator();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      const g = c.createGain();
      g.gain.setValueAtTime(i === 0 ? 0.42 : 0.28, now);
      osc.connect(g);
      g.connect(droneGain);
      osc.start(now);
      return osc;
    });
    droneActive = true;
    syncWakeLock();
    return true;
  }

  midiMpeBridge.onInputNote = (ev) => {
    const note = Number(ev?.midiNote);
    const pad = DRUM_PADS.find((p) => p.midi === note) || DRUM_PADS[Math.abs(note) % DRUM_PADS.length];
    if (pad) triggerVoice(pad.id, null, Math.max(0.25, ev?.velocity || 0.9), true, true);
  };

  return {
    getContext: ensureContext,
    isPlaying: () => isPlaying,
    isDroneActive: () => droneActive,
    isTaqsimBreak: () => taqsimBreak,
    setTaqsimBreak,
    getSoundKitId: () => soundKitId,
    setSoundKit(id) {
      if (SOUND_KITS.some((k) => k.id === id)) soundKitId = id;
      return soundKitId;
    },
    getCountIn: () => countInEnabled,
    setCountIn(v) { countInEnabled = Boolean(v); return countInEnabled; },
    getPlayheadPhase() {
      if (!isPlaying || !ctx) return { playing: false, inCountIn: false, phase01: 0 };
      if (countInRemaining > 0 || ctx.currentTime < cycleAnchorTime) {
        return { playing: true, inCountIn: true, phase01: 0 };
      }
      const cycleDurSec = (60 / bpm / 2) * Math.max(1, steps.length);
      const elapsed = Math.max(0, ctx.currentTime - cycleAnchorTime);
      return { playing: true, inCountIn: false, phase01: (elapsed % cycleDurSec) / cycleDurSec };
    },
    setIqaVolume(v) {
      iqaVolume = Math.max(0.05, Math.min(1.2, Number(v) || 0.9));
      if (ctx && iqaBusGain && !taqsimBreak) iqaBusGain.gain.setTargetAtTime(iqaVolume, ctx.currentTime, 0.04);
    },
    setDroneVolume(v) {
      droneVolume = Math.max(0.02, Math.min(0.55, Number(v) || 0.2));
      if (ctx && droneGain && droneActive) droneGain.gain.setTargetAtTime(droneVolume, ctx.currentTime, 0.04);
    },
    getBpm: () => bpm,
    getStepDurMs: () => (60000 / bpm) / 2,
    getLastBeatPerfMs: () => lastBeatPerfMs,
    getMasterPresetId: () => masterPresetId,
    setMasterPreset(presetId) {
      const key = String(presetId || 'STUDIO_BALANCED').toUpperCase();
      if (!Object.prototype.hasOwnProperty.call(MASTER_FX_PRESETS, key)) return masterPresetId;
      masterPresetId = key;
      const nextMaster = masterRack ? masterRack.applyPreset(/** @type {any} */ (key)) : MASTER_FX_PRESETS[/** @type {any} */ (key)];
      const saved = loadSavedSignalChainState();
      saveSignalChainState({ capture: saved.capture, master: nextMaster }, { broadcast: true });
      return masterPresetId;
    },
    setBpm(v) { bpm = Math.max(40, Math.min(220, Math.round(Number(v) || 96))); return bpm; },
    setZakhrafa(v) { const nv = Math.max(0, Math.min(1, Number(v) || 0)); zakhrafa = nv; baseZakhrafa = nv; },
    setGapMode(mode) { gapMode = ['off', 'every4', 'every2', 'random'].includes(mode) ? mode : 'off'; if (gapMode === 'off') inGapCycle = false; },
    getGapMode: () => gapMode,
    isInGapCycle: () => inGapCycle,
    setAutoZakhrafa(on) { autoZakhrafa = Boolean(on); if (!autoZakhrafa) zakhrafa = baseZakhrafa; },
    isAutoZakhrafa: () => autoZakhrafa,
    setSwing(v) { swing = Math.max(0, Math.min(0.6, Number(v) || 0)); },
    setHumanize(v) { humanize = Math.max(0, Math.min(1, Number(v) || 0)); },
    setSpeedTrainer(v) { speedTrainer = Boolean(v); },
    setSteps(arr) {
      steps = Array.isArray(arr) && arr.length ? arr.map(normalizeStroke) : ['DUM', 'TAK', 'ES', 'TAK'];
      const nextMat = createEmptyDrumMatrix(steps.length);
      for (const p of DRUM_PADS) {
        const oldRow = drumMatrix[p.id] || [];
        for (let i = 0; i < steps.length; i += 1) nextMat[p.id][i] = Number(oldRow[i]) || 0;
      }
      drumMatrix = nextMat;
      stepIdx = 0;
    },
    setPolyPattern(arr) { polyPattern = Array.isArray(arr) ? arr.map(normalizeStroke) : []; },
    getDrumMatrix: () => drumMatrix,
    toggleMatrixCell(voiceId, idx) {
      const row = drumMatrix[voiceId];
      if (!row || idx < 0 || idx >= row.length) return 0;
      const cur = Number(row[idx]) || 0;
      const next = LEVEL_CYCLE[/** @type {0|1|2|3} */ (cur)] ?? 0;
      row[idx] = next;
      return next;
    },
    clearMatrixRow(voiceId) {
      const row = drumMatrix[voiceId];
      if (row) row.fill(0);
    },
    getVoiceSettings: () => voiceSettings,
    updateVoiceSetting(voiceId, patch) {
      if (!voiceSettings[voiceId]) return;
      voiceSettings[voiceId] = { ...voiceSettings[voiceId], ...patch };
    },
    connectMidi: () => midiMpeBridge.connect(),
    getMidiStatus: () => midiMpeBridge.getStatus(),
    tapTempo(nowMs = Date.now()) {
      const last = tapTimes[tapTimes.length - 1] || 0;
      if (nowMs - last > 2400) tapTimes = [];
      tapTimes.push(nowMs);
      if (tapTimes.length > 6) tapTimes.shift();
      if (tapTimes.length >= 2) {
        let sum = 0;
        for (let i = 1; i < tapTimes.length; i += 1) sum += tapTimes[i] - tapTimes[i - 1];
        const avg = sum / (tapTimes.length - 1);
        if (avg > 150) bpm = Math.max(40, Math.min(220, Math.round(60000 / avg)));
      }
      return bpm;
    },
    triggerVoice,
    start,
    stop,
    toggle() { if (isPlaying) stop(); else start(); return isPlaying; },
    startDrone,
    stopDrone,
    toggleDrone(rootHz, ghammazHz, includeGhammaz) {
      if (droneActive) { stopDrone(); return false; }
      return startDrone(rootHz, ghammazHz, includeGhammaz);
    },
    panicStop() { stop(); stopDrone(); setTaqsimBreak(false); }
  };
}
