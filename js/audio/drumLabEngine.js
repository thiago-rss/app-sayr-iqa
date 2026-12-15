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

export function createEmptyDrumMatrix(stepCount = 8) {
  const n = Math.max(2, Math.min(16, Math.trunc(Number(stepCount) || 8)));
  /** @type {Record<string, boolean[]>} */
  const mat = {};
  for (const p of DRUM_PADS) mat[p.id] = Array.from({ length: n }, () => false);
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
  let taqsimBreak = false;
  let iqaVolume = 0.9;
  let droneVolume = 0.2;
  let bpm = 96;
  let zakhrafa = 0.25;
  let swing = 0;
  let humanize = 0.35;
  let speedTrainer = false;
  let steps = ['DUM', 'TAK', 'ES', 'TAK', 'DUM', 'ES', 'TAK', 'ES'];
  let polyPattern = [];
  let drumMatrix = createEmptyDrumMatrix(8);
  let voiceSettings = createDefaultVoiceSettings();
  let stepIdx = 0;
  let cycleCount = 0;
  let nextStepTime = 0;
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

  function getMasterIn(c) {
    return masterRack ? masterRack.input : c.destination;
  }

  function getPercBus(c) {
    return iqaBusGain || getMasterIn(c);
  }

  function ensureNoise(c) {
    if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
    const len = Math.floor(c.sampleRate * 0.14);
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
    const out = directMaster ? getMasterIn(c) : getPercBus(c);
    const cfg = voiceSettings[voiceId] || { pitch: 1.0, gain: 1.0 };
    const pitch = Math.max(0.6, Math.min(1.6, Number(cfg.pitch) || 1.0));
    const g = Math.max(0.05, Math.min(1.35, gainMult * (Number(cfg.gain) || 1.0)));
    const t = when ?? c.currentTime;
    try {
      if (voiceId === 'dum' || voiceId === 'kick') {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = 'sine';
        const startF = (voiceId === 'kick' ? 128 : 154) * pitch;
        const endF = (voiceId === 'kick' ? 42 : 62) * pitch;
        osc.frequency.setValueAtTime(startF, t);
        osc.frequency.exponentialRampToValueAtTime(endF, t + 0.15);
        env.gain.setValueAtTime(0.46 * g, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(env);
        env.connect(out);
        osc.start(t);
        osc.stop(t + 0.2);
      } else if (voiceId === 'clave') {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2450 * pitch, t);
        env.gain.setValueAtTime(0.28 * g, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        osc.connect(env);
        env.connect(out);
        osc.start(t);
        osc.stop(t + 0.05);
      } else {
        const src = c.createBufferSource();
        src.buffer = ensureNoise(c);
        const filt = c.createBiquadFilter();
        filt.type = voiceId === 'hihat' || voiceId === 'riqq' ? 'highpass' : 'bandpass';
        const baseFreq = voiceId === 'tak' ? 1750 : voiceId === 'ka' ? 2850 : voiceId === 'snare' ? 1200 : voiceId === 'riqq' ? 5200 : 6800;
        filt.frequency.setValueAtTime(Math.min(14000, baseFreq * pitch), t);
        filt.Q.setValueAtTime(voiceId === 'ka' ? 3.4 : 2.1, t);
        const env = c.createGain();
        const dur = voiceId === 'snare' ? 0.12 : voiceId === 'riqq' ? 0.09 : 0.06;
        env.gain.setValueAtTime((voiceId === 'ka' ? 0.17 : 0.28) * g, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(filt);
        filt.connect(env);
        env.connect(out);
        src.start(t);
        src.stop(t + dur + 0.01);
      }
    } catch {}
  }

  function scheduleStep(c, idx, t) {
    const tok = normalizeStroke(steps[idx % steps.length]);
    const hOffsetSec = humanize > 0 ? ((Math.sin(idx * 2.399) * 0.008) * humanize) : 0;
    const playTime = Math.max(c.currentTime, t + hOffsetSec);

    if (tok === 'DUM') triggerVoice('dum', playTime, 1.0);
    else if (tok === 'TAK') triggerVoice('tak', playTime, 0.92);
    else if (tok === 'KA') triggerVoice('ka', playTime, 0.78);
    else {
      const orn = computeZakhrafaOrnament(steps, idx, zakhrafa);
      if (orn) triggerVoice(orn.voice, playTime, orn.gain);
    }

    for (const pad of DRUM_PADS) {
      const row = drumMatrix[pad.id];
      if (row && row[idx % row.length]) {
        triggerVoice(pad.id, playTime, 0.88);
      }
    }

    if (polyPattern.length > 0) {
      const pTok = normalizeStroke(polyPattern[idx % polyPattern.length]);
      if (pTok === 'TAK') triggerVoice('clave', playTime, 0.65);
      else if (pTok === 'KA') triggerVoice('hihat', playTime, 0.42);
    }

    const delayMs = Math.max(0, Math.round((playTime - c.currentTime) * 1000));
    setTimeout(() => {
      if (!isPlaying) return;
      lastBeatPerfMs = performance.now();
      opts.onStep?.(idx, steps.length, tok, polyPattern.length ? (idx % polyPattern.length) : -1);
    }, delayMs);
  }

  function scheduler() {
    if (!isPlaying) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    if (nextStepTime < c.currentTime - 0.2) nextStepTime = c.currentTime + 0.03;
    const baseStepSec = 60 / bpm / 2;
    while (nextStepTime < c.currentTime + 0.12) {
      const curIdx = stepIdx % steps.length;
      const swingShift = (curIdx % 2 === 1) ? (baseStepSec * swing * 0.35) : 0;
      scheduleStep(c, curIdx, nextStepTime + swingShift);
      stepIdx += 1;
      if (stepIdx % steps.length === 0) {
        cycleCount += 1;
        if (speedTrainer && cycleCount % 2 === 0 && bpm < 180) {
          bpm = Math.min(180, bpm + 2);
          opts.onBpmChange?.(bpm);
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
    nextStepTime = c.currentTime + 0.03;
    scheduler();
    timerId = setInterval(scheduler, 25);
    syncWakeLock();
    return true;
  }

  function stop() {
    isPlaying = false;
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    stepIdx = 0;
    opts.onStep?.(-1, steps.length, 'ES', -1);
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
    setZakhrafa(v) { zakhrafa = Math.max(0, Math.min(1, Number(v) || 0)); },
    setSwing(v) { swing = Math.max(0, Math.min(0.6, Number(v) || 0)); },
    setHumanize(v) { humanize = Math.max(0, Math.min(1, Number(v) || 0)); },
    setSpeedTrainer(v) { speedTrainer = Boolean(v); },
    setSteps(arr) {
      steps = Array.isArray(arr) && arr.length ? arr.map(normalizeStroke) : ['DUM', 'TAK', 'ES', 'TAK'];
      const nextMat = createEmptyDrumMatrix(steps.length);
      for (const p of DRUM_PADS) {
        const oldRow = drumMatrix[p.id] || [];
        for (let i = 0; i < steps.length; i += 1) nextMat[p.id][i] = Boolean(oldRow[i]);
      }
      drumMatrix = nextMat;
      stepIdx = 0;
    },
    setPolyPattern(arr) { polyPattern = Array.isArray(arr) ? arr.map(normalizeStroke) : []; },
    getDrumMatrix: () => drumMatrix,
    toggleMatrixCell(voiceId, idx) {
      const row = drumMatrix[voiceId];
      if (!row || idx < 0 || idx >= row.length) return false;
      row[idx] = !row[idx];
      return row[idx];
    },
    clearMatrixRow(voiceId) {
      const row = drumMatrix[voiceId];
      if (row) row.fill(false);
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
