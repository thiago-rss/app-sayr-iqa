import { initSayrTrailBanner } from './ui/sayrTrailBanner.js';
import { applyRuntimeProfileToDom } from './ui/runtimeProfile.js';
// @ts-check
import { THEMES, ARCHITECTURES, applyStudioThemeToDom, loadSavedThemePalette, saveThemePalette, normalizeShapeId } from './core/themes.js';
import { createSayrSyncBridge } from './core/sayrSyncBridge.js';
import { initSayrTermPopover } from './ui/termPopover.js';
import { getIqaCopy, VALID_LANGS } from './core/iqaI18n.js';
import { RHYTHM_CATALOG, CULTURAL_REGIONS, POLYRHYTHM_PRESETS, SCULPTURAL_FORMS, TAQSIM_MAQAM_PRESETS, getRhythmById, normalizeStroke } from './core/rhythmCatalog.js';
import { RHYTHM_LESSONS, evaluateOnsetDeviation } from './core/rhythmLessons.js';
import { resolveBibliographyForLesson, getBibliographyHeading, formatCitationText } from './core/bibliographyRegistry.js';
import { createOnsetTelemetry } from './core/onsetTelemetry.js';
import { loadRhythmSrsMap, recordRhythmLessonResult, getDueRhythmReviews } from './core/rhythmSrsStore.js';
import { loadCustomCycles, saveCustomCycle, deleteCustomCycle } from './core/customCyclesStore.js';
import { MASTER_FX_PRESETS, runLiveNoiseFloorCalibration } from './audio/audioSignalChain.js';
import { collectFieldDiagnostics, downloadFieldReport, installFieldErrorTap } from './audio/fieldReportEngine.js';
import { createDrumLabEngine, DRUM_PADS, SOUND_KITS } from './audio/drumLabEngine.js';
import { attachOnsetWorklet } from './audio/workletOnsetBridge.js';
import { renderRhythmWheel360, updateWheelPlayheadAngle } from './ui/rhythmWheel360View.js';
import { renderDrumMatrixView } from './ui/drumMatrixView.js';
import { renderBrandMedallion, createMotifBadgeSvg } from './ui/atelierBrandMedallion.js';
import { createAtelierIcon } from './ui/atelierIcons.js';
import {
  encodeIqaSessionHash,
  decodeIqaSessionHash,
  buildSisterStudioUrl,
  buildIqaSayrpack,
  parseIqaSayrpack,
  buildIqaAssignmentPack,
  buildIqaStudentReportPack
} from './core/iqaSessionCodec.js';
import { createQuickCommandPalette } from './ui/quickCommandPalette.js';
import { createStudioHelpModal } from './ui/studioHelpModal.js';
import { loadStageSetlist, addStageSetlistItem, removeStageSetlistItem } from './core/iqaSetlistStore.js';
import { buildGrooveMidiBytes, serializeWheelSvg } from './core/iqaExporters.js';
import { renderIqaCycleToWavBytes } from './core/iqaWavExporter.js';

const STROKE_CYCLE = ['DUM', 'TAK', 'KA', 'ES'];

const state = {
  lang: 'pt',
  themeId: 'damascus_oud',
  archId: 'fluid',
  sculptForm: 'arabesque',
  regionFilter: 'all',
  rhythmId: 'iqa_maqsum',
  steps: [...getRhythmById('iqa_maqsum').steps],
  polyId: 'off',
  bpm: 96,
  zakhrafa: 0.25,
  swing: 0,
  humanize: 0.35,
  speedTrainer: false,
  activeStep: -1,
  activePolyStep: -1,
  taqsimMaqamId: 'rast',
  droneIncludeGhammaz: true,
  micActive: false,
  midiLabel: 'MIDI Pads',
  lastOnsetText: '',
  savedCycles: loadCustomCycles(),
  activeLessonId: 'les_01_maqsum_core',
  lessonHits: 0,
  micSensitivity: 0.012,
  srsMap: loadRhythmSrsMap(),
  zenMode: false,
  deckCollapsed: false,
  setlist: loadStageSetlist(),
  setlistIdx: 0,
  countInBeat: 0,
  callRespActive: false,
  callRespPhase: 'CALL',
  callRespCycleIdx: 0,
  colorblind: (typeof window !== 'undefined' && window.localStorage?.getItem('sayr_iqa_colorblind_v1') === '1')
};
const telemetry = createOnsetTelemetry(24);

/** @type {MediaStream | null} */
let micStream = null;
/** @type {{ dispose: () => void } | null} */
let onsetHandle = null;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = String(text);
  return n;
}

const engine = createDrumLabEngine({
  onStep(idx, total, _tok, polyIdx, countInBeat = 0) {
    if (state.callRespActive && idx === 0 && countInBeat === 0) {
      state.callRespCycleIdx += 1;
      state.callRespPhase = state.callRespCycleIdx % 2 === 1 ? 'CALL' : 'RESPONSE';
      engine.setTaqsimBreak(state.callRespPhase === 'RESPONSE');
      const crBanner = document.getElementById('call-resp-banner');
      if (crBanner) {
        crBanner.hidden = false;
        crBanner.textContent = state.callRespPhase === 'CALL'
          ? 'OUÇA o ciclo de referência...'
          : 'SUA VEZ! Repita no microfone ou nos pads (1–8)';
      }
    }
    state.activeStep = idx;
    state.activePolyStep = polyIdx;
    state.countInBeat = countInBeat;
    if (countInBeat === 0 && typeof syncBridge !== 'undefined') {
      syncBridge.publishTransportEvent({
        action: idx === 0 ? 'bar' : 'beat',
        bpm: state.bpm,
        step: idx,
        beatsPerBar: Math.max(1, Number(total) || state.steps.length || 8)
      });
    }
    renderWheel();
    renderMatrix();
  },
  onBpmChange(nextBpm) {
    state.bpm = nextBpm;
    const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-bpm'));
    if (inp) inp.value = String(nextBpm);
    const lbl = document.getElementById('val-bpm');
    if (lbl) lbl.textContent = nextBpm + ' BPM';
    if (typeof syncBridge !== 'undefined') {
      syncBridge.publishTransportEvent({ action: 'bpm', bpm: nextBpm, beatsPerBar: state.steps.length || 8 });
    }
  }
});

const syncBridge = createSayrSyncBridge({
  appId: 'iqa',
  onContextPatch(patch) {
    if (patch.themeId) state.themeId = patch.themeId;
    if (patch.archId) state.archId = patch.archId;
    if (patch.lang) state.lang = patch.lang;
    applyVisuals();
    renderAll();
  },
  onPracticeSession(sess) {
    if (Number.isFinite(sess.bpm)) {
      state.bpm = Math.max(40, Math.min(220, Math.round(sess.bpm)));
      if (typeof engine?.setBpm === 'function') engine.setBpm(state.bpm);
    }
    if (sess.entityId) {
      const bare = String(sess.entityId).replace(/^maqam_/, '');
      if (TAQSIM_MAQAM_PRESETS.some((m) => m.id === bare)) state.taqsimMaqamId = bare;
    }
    renderAll();
  },
  onTransportEvent(tr) {
    if (!tr) return;
    if (Number.isFinite(tr.bpm)) {
      state.bpm = Math.max(40, Math.min(220, Math.round(tr.bpm)));
      if (typeof engine?.setBpm === 'function') engine.setBpm(state.bpm);
    }
    if (tr.action === 'start' && typeof engine?.isPlaying === 'function' && !engine.isPlaying()) {
      engine.start();
      if (typeof ensureWheelRaf === 'function') ensureWheelRaf();
    } else if (tr.action === 'stop' && typeof engine?.isPlaying === 'function' && engine.isPlaying()) {
      engine.stop();
    }
    renderAll();
  }
});
initSayrTermPopover({ getLang: () => state.lang });

function applyVisuals() {
  const th = applyStudioThemeToDom(state.themeId, state.archId);
  state.archId = normalizeShapeId(state.archId) || th.shape || 'fluid';
  document.documentElement.dataset.shape = state.archId;
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.style.setProperty('--iqa-bg', th.bgPrimary);
  document.documentElement.style.setProperty('--iqa-panel', th.bgPanel);
  document.documentElement.style.setProperty('--iqa-elevated', th.bgElevated);
  document.documentElement.style.setProperty('--iqa-text', th.textPrimary);
  document.documentElement.style.setProperty('--iqa-muted', th.textMuted);
  document.documentElement.style.setProperty('--iqa-accent', th.accentGold);
  document.documentElement.style.setProperty('--iqa-compare', th.accentCompare);
  document.documentElement.style.setProperty('--iqa-micro', th.accentMicro);
  document.documentElement.style.setProperty('--iqa-border', th.borderSubtle);
  document.documentElement.style.setProperty('--iqa-ambient-a', th.ambientA || th.bgElevated);
  document.documentElement.style.setProperty('--iqa-ambient-b', th.ambientB || th.bgPanel);
  renderBrandMedallion(document.getElementById('brand-medallion'), th.motifId);
  saveThemePalette(state.themeId);
}

function getActivePolySteps() {
  const p = POLYRHYTHM_PRESETS.find((x) => x.id === state.polyId);
  return p ? p.pattern : [];
}

function getActiveTaqsimMaqam() {
  return TAQSIM_MAQAM_PRESETS.find((m) => m.id === state.taqsimMaqamId) || TAQSIM_MAQAM_PRESETS[0];
}

function renderWheel() {
  const host = document.getElementById('wheel-host');
  if (!host) return;
  renderRhythmWheel360(host, {
    steps: state.steps,
    activeStep: state.activeStep,
    polySteps: getActivePolySteps(),
    activePolyStep: state.activePolyStep,
    sculptForm: state.sculptForm,
    countInBeat: state.countInBeat,
    onToggleStep(idx) {
      const cur = normalizeStroke(state.steps[idx]);
      const next = STROKE_CYCLE[(STROKE_CYCLE.indexOf(cur) + 1) % STROKE_CYCLE.length];
      state.steps[idx] = next;
      engine.setSteps(state.steps);
      renderWheel();
      renderCycleEditor();
    }
  });
}

function renderMatrix() {
  const host = document.getElementById('drum-matrix-host');
  if (!host) return;
  renderDrumMatrixView(host, {
    matrix: engine.getDrumMatrix(),
    voiceSettings: engine.getVoiceSettings(),
    activeStep: state.activeStep,
    onToggleCell(voiceId, idx) {
      engine.toggleMatrixCell(voiceId, idx);
      renderMatrix();
    },
    onToggleMute(voiceId) {
      const cur = engine.getVoiceSettings()[voiceId];
      engine.updateVoiceSetting(voiceId, { muted: !cur.muted });
      renderMatrix();
    },
    onToggleSolo(voiceId) {
      const cur = engine.getVoiceSettings()[voiceId];
      engine.updateVoiceSetting(voiceId, { solo: !cur.solo });
      renderMatrix();
    },
    onPitchChange(voiceId, pitch) {
      engine.updateVoiceSetting(voiceId, { pitch });
    },
    onClearRow(voiceId) {
      engine.clearMatrixRow(voiceId);
      renderMatrix();
    },
    onTriggerVoice(voiceId) {
      engine.triggerVoice(voiceId, null, 1.0, true, true);
    }
  });
}

function renderCycleEditor() {
  const host = document.getElementById('cycle-steps-row');
  if (host) {
    const frag = document.createDocumentFragment();
    state.steps.forEach((tok, idx) => {
      const b = el('button', 'step-pill is-' + tok.toLowerCase(), (idx + 1) + ': ' + tok);
      b.type = 'button';
      b.addEventListener('click', () => {
        const next = STROKE_CYCLE[(STROKE_CYCLE.indexOf(tok) + 1) % STROKE_CYCLE.length];
        state.steps[idx] = next;
        engine.setSteps(state.steps);
        renderWheel();
        renderCycleEditor();
      });
      frag.append(b);
    });
    host.replaceChildren(frag);
  }

  const savedHost = document.getElementById('saved-cycles-list');
  if (savedHost) {
    const frag = document.createDocumentFragment();
    state.savedCycles.forEach((cyc) => {
      const row = el('div', 'saved-cycle-chip');
      const loadBtn = el('button', 'iqa-chip', cyc.name + ' (' + cyc.steps.length + ' · ' + cyc.bpm + ')');
      loadBtn.type = 'button';
      loadBtn.addEventListener('click', () => {
        state.steps = [...cyc.steps];
        state.bpm = cyc.bpm;
        engine.setSteps(state.steps);
        engine.setBpm(state.bpm);
        renderAll();
      });
      const delBtn = el('button', 'matrix-mini-btn', 'X');
      delBtn.type = 'button';
      delBtn.addEventListener('click', () => {
        state.savedCycles = deleteCustomCycle(cyc.id);
        renderCycleEditor();
      });
      row.append(loadBtn, delBtn);
      frag.append(row);
    });
    savedHost.replaceChildren(frag);
  }
}

function registerPracticeHit(nowPerfMs = performance.now()) {
  if (!engine.isPlaying()) return;
  const activeLes = RHYTHM_LESSONS.find((l) => l.id === state.activeLessonId) || RHYTHM_LESSONS[0];
  const tol = activeLes?.targetAccuracyMs || 30;
  const res = evaluateOnsetDeviation(nowPerfMs, engine.getLastBeatPerfMs(), engine.getStepDurMs());
  const sum = telemetry.push(res.deltaMs, tol);
  const sign = res.deltaMs > 0 ? '+' : '';
  state.lastOnsetText = sign + res.deltaMs + ' ms (' + res.rating + ') · Avg ±' + sum.avgAbsMs + ' ms · ' + sum.consistencyPct + '%';

  const readout = document.getElementById('onset-readout');
  if (readout) readout.textContent = state.lastOnsetText;
  const ptr = document.getElementById('onset-meter-pointer');
  if (ptr) ptr.style.left = sum.meterPct + '%';

  if (Math.abs(res.deltaMs) <= tol) {
    state.lessonHits += 1;
    if (activeLes && state.lessonHits >= activeLes.requiredHits) {
      recordRhythmLessonResult(activeLes.id, { avgAbsMs: sum.avgAbsMs, consistencyPct: sum.consistencyPct, completed: true });
      state.srsMap = loadRhythmSrsMap();
      state.lessonHits = 0;
      renderAll();
      return;
    }
  }
  const prog = document.getElementById('lesson-checkpoint-status');
  if (prog && activeLes) {
    prog.textContent = activeLes.titlePt + ' · ' + state.lessonHits + '/' + activeLes.requiredHits + ' (±' + tol + ' ms)';
  }
}

async function toggleMicOnset() {
  if (state.micActive) {
    onsetHandle?.dispose();
    onsetHandle = null;
    micStream?.getTracks().forEach((t) => t.stop());
    micStream = null;
    state.micActive = false;
    renderAll();
    return;
  }
  try {
    const c = engine.getContext();
    if (!c || !navigator.mediaDevices?.getUserMedia) return;
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const src = c.createMediaStreamSource(micStream);
    onsetHandle = await attachOnsetWorklet(c, {
      sourceNode: src,
      minEnergy: state.micSensitivity,
      onOnset() {
        registerPracticeHit(performance.now());
      }
    });
    state.micActive = true;
    renderAll();
  } catch {
    state.micActive = false;
  }
}

function renderAll() {
  const c = getIqaCopy(state.lang);
  const isPt = state.lang === 'pt';
  const setText = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
  setText('iqa-kicker', c.kicker);
  setText('iqa-title', c.title);
  setText('iqa-subtitle', c.subtitle);
  setText('lbl-play-stop', engine.isPlaying() ? c.stop : c.play);
  const icoPlaySlot = document.getElementById('ico-play-stop');
  if (icoPlaySlot) icoPlaySlot.replaceChildren(createAtelierIcon(engine.isPlaying() ? 'stop' : 'play', 14));
  const curR = getRhythmById(state.rhythmId);
  setText('cmd-val-cycle', (isPt ? curR.namePt : curR.nameEn).split('—')[0].trim());
  setText('cmd-val-tempo', state.bpm + ' BPM' + (state.speedTrainer ? ' · +' : ''));
  const curP = POLYRHYTHM_PRESETS.find((p) => p.id === state.polyId);
  setText('cmd-val-ornament', Math.round(state.zakhrafa * 100) + '% · ' + (curP && curP.steps ? ('1:' + curP.steps) : 'Off'));
  const curM = getActiveTaqsimMaqam();
  setText('cmd-val-taqsim', curM.id.toUpperCase() + ' · ' + (engine.isDroneActive() ? 'ON' : 'OFF'));
  setText('btn-tap', c.tap);
  setText('btn-panic', c.panic);
  setText('btn-midi-connect', state.midiLabel);
  setText('val-bpm', state.bpm + ' BPM');
  setText('lbl-zakhrafa', c.zakhrafa + ': ' + Math.round(state.zakhrafa * 100) + '%');
  setText('lbl-swing', c.swing + ': ' + Math.round(state.swing * 100) + '%');
  setText('lbl-humanize', c.humanize + ': ' + Math.round(state.humanize * 100) + '%');
  setText('lbl-poly', c.polyLabel);
  setText('lbl-gap-click', c.gapClickLabel);
  setText('lbl-auto-zakhrafa', c.autoZakhrafaLabel);
  setText('lbl-culture', c.culturalFilter);
  setText('drum-pads-heading', c.drumPadsTitle);
  setText('cycle-builder-heading', c.customCycleTitle);
  setText('taqsim-heading', c.taqsimTitle);
  setText('mic-heading', c.micOnsetTitle);
  setText('lessons-heading', c.lessonsTitle);
  setText('btn-drone-toggle', engine.isDroneActive() ? (c.droneToggle + ': ON') : (c.droneToggle + ': OFF'));
  setText('btn-taqsim-break', engine.isTaqsimBreak() ? c.taqsimBreakOn : c.taqsimBreakOff);
  setText('btn-mic-toggle', state.micActive ? c.micStop : c.micStart);
  setText('onset-readout', state.lastOnsetText || c.onsetIdle);
  setText('iqa-footer', c.footer.replace(/v1\.\d+\.\d+/, 'v2.1.0'));
  setText('kicker-cmd-cycle', c.cmdCycle);
  setText('kicker-cmd-tempo', c.cmdTempo);
  setText('kicker-cmd-ornament', c.cmdOrnament);
  setText('kicker-cmd-taqsim', c.cmdTaqsim);
  setText('lbl-tab-catalog', c.tabCatalog);
  setText('lbl-tab-drums', c.tabDrums);
  setText('lbl-tab-builder', c.tabBuilder);
  setText('lbl-tab-onset', c.tabOnset);
  setText('lbl-tab-lessons', c.tabLessons);
  setText('leg-dum', c.legDum);
  setText('leg-tak', c.legTak);
  setText('leg-ka', c.legKa);
  setText('leg-es', c.legEs);
  setText('menu-sec-lang', c.menuSecLang);
  setText('menu-sec-session', c.menuSecSession);
  setText('menu-sec-audio', c.menuSecAudio);
  setText('menu-sec-hub', c.menuSecHub);
  setText('btn-field-report-md', c.fieldReportMd);
  setText('btn-field-report-json', c.fieldReportJson);
  setText('btn-zen-sl-prev', c.zenPrev);
  setText('btn-zen-sl-next', c.zenNext);
  setText('btn-split-drone', c.splitDrone);
  setText('btn-split-break', c.splitBreak);
  setText('btn-split-panic', c.splitPanic);
  setText('btn-copy-session', c.copySession);
  setText('btn-export-pack', c.exportPack);
  setText('btn-pop-open-catalog', c.popOpenCatalog);
  setText('lbl-tab-stage', c.tabStage);
  setText('btn-add-step', c.addStep);
  setText('btn-rem-step', c.remStep);
  setText('btn-save-cycle', c.saveCycle);
  setText('btn-cal-noise', c.calNoise);
  setText('btn-call-resp', state.callRespOn ? c.callRespOn : c.callRespOff);
  setText('btn-onset-reset', c.onsetReset);
  setText('btn-add-setlist', c.addSetlist);
  setText('btn-export-midi', c.exportMidi);
  setText('btn-export-svg', c.exportSvg);
  setText('btn-export-assignment', c.exportAssignment);
  setText('btn-export-report', c.exportReport);
  setText('btn-toggle-zen', c.zenEnter);
  setText('btn-zen-exit', c.zenExit);
  setText('btn-toggle-colorblind', state.colorblind ? c.colorblindOn : c.colorblindOff);
  setText('btn-open-help', c.helpBtn);
  setText('btn-toggle-deck', state.deckCollapsed ? c.deckExpand : c.deckCollapse);
  document.documentElement.dataset.colorblind = state.colorblind ? '1' : '0';
  document.body.dataset.zen = state.zenMode ? 'true' : 'false';
  const zenExitBtn = document.getElementById('btn-zen-exit');
  if (zenExitBtn) zenExitBtn.hidden = !state.zenMode;
  const deckEl = document.querySelector('.atelier-deck');
  if (deckEl) deckEl.setAttribute('data-collapsed', state.deckCollapsed ? 'true' : 'false');

  const langRow = document.getElementById('lang-row');
  if (langRow) {
    const frag = document.createDocumentFragment();
    VALID_LANGS.forEach((lg) => {
      const b = el('button', 'iqa-chip' + (lg === state.lang ? ' is-active' : ''), lg.toUpperCase());
      b.type = 'button';
      b.addEventListener('click', () => {
        state.lang = lg;
        applyVisuals();
        syncBridge.publishContext({ lang: lg, themeId: state.themeId, archId: state.archId });
        renderAll();
      });
      frag.append(b);
    });
    langRow.replaceChildren(frag);
  }

  const archRow = document.getElementById('arch-row');
  if (archRow) {
    const frag = document.createDocumentFragment();
    ARCHITECTURES.forEach((a) => {
      const b = el('button', 'iqa-chip' + (a.id === state.archId ? ' is-active' : ''), isPt ? a.labelPt : a.labelEn);
      b.type = 'button';
      b.addEventListener('click', () => {
        state.archId = a.id;
        applyVisuals();
        syncBridge.publishContext({ lang: state.lang, themeId: state.themeId, archId: a.id });
        renderAll();
      });
      frag.append(b);
    });
    archRow.replaceChildren(frag);
  }

  const listHost = document.getElementById('rhythm-catalog-list');
  if (listHost) {
    const frag = document.createDocumentFragment();
    RHYTHM_CATALOG.filter((r) => state.regionFilter === 'all' || r.region === state.regionFilter).forEach((item) => {
      const btn = el('button', 'catalog-card' + (item.id === state.rhythmId ? ' is-active' : ''));
      btn.type = 'button';
      btn.append(
        el('strong', '', isPt ? item.namePt : item.nameEn),
        el('small', '', item.meter + ' [' + item.subdiv + '] · ' + (isPt ? item.notePt : item.noteEn))
      );
      btn.addEventListener('click', () => {
        state.rhythmId = item.id;
        state.steps = [...item.steps];
        state.bpm = item.defaultBpm;
        engine.setSteps(state.steps);
        engine.setBpm(state.bpm);
        renderAll();
      });
      frag.append(btn);
    });
    listHost.replaceChildren(frag);
  }

  const padsHost = document.getElementById('drum-pads-grid');
  if (padsHost) {
    const frag = document.createDocumentFragment();
    DRUM_PADS.forEach((pad) => {
      const b = el('button', 'drum-pad-btn');
      b.type = 'button';
      b.dataset.padId = pad.id;
      b.append(el('span', 'pad-key', pad.key), el('strong', '', pad.label), el('small', '', pad.sub));
      b.addEventListener('pointerdown', () => {
        engine.triggerVoice(pad.id, null, 1.0, true, true);
        registerPracticeHit(performance.now());
        b.classList.add('is-hit');
        setTimeout(() => b.classList.remove('is-hit'), 110);
      });
      frag.append(b);
    });
    padsHost.replaceChildren(frag);
  }

  const lesHost = document.getElementById('lessons-grid');
  const dueList = getDueRhythmReviews(RHYTHM_LESSONS, state.srsMap);
  const dueSet = new Set(dueList.map((d) => d.lessonId));
  const activeLes = RHYTHM_LESSONS.find((l) => l.id === state.activeLessonId) || RHYTHM_LESSONS[0];
  setText('lesson-checkpoint-status', (isPt ? activeLes.titlePt : activeLes.titleEn) + ' · ' + state.lessonHits + '/' + activeLes.requiredHits + ' (±' + activeLes.targetAccuracyMs + ' ms)');

  if (lesHost) {
    const frag = document.createDocumentFragment();
    RHYTHM_LESSONS.forEach((les) => {
      const rec = state.srsMap[les.id];
      const isAct = les.id === state.activeLessonId;
      const card = el('article', 'lesson-card' + (isAct ? ' is-active-lesson' : ''));
      const meta = rec
        ? (rec.stage + (rec.bestAvgMs !== null ? (' · ±' + rec.bestAvgMs + ' ms · ' + rec.bestConsistencyPct + '%') : '') + (dueSet.has(les.id) ? ' · SRS DUE' : ''))
        : ('Lvl ' + les.level + ' · ' + les.requiredHits + ' hits (±' + les.targetAccuracyMs + ' ms)');
      const btn = el('button', 'iqa-btn' + (isAct ? ' is-primary' : ''), c.startLesson);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        const r = getRhythmById(les.rhythmId);
        state.activeLessonId = les.id;
        state.lessonHits = 0;
        telemetry.reset();
        state.rhythmId = r.id;
        state.steps = [...r.steps];
        state.polyId = les.polyId;
        state.bpm = les.bpm;
        state.zakhrafa = les.zakhrafa;
        engine.setSteps(state.steps);
        engine.setPolyPattern(getActivePolySteps());
        engine.setBpm(state.bpm);
        engine.setZakhrafa(state.zakhrafa);
        renderAll();
      });
      const bibDet = document.createElement('details');
      bibDet.className = 'lesson-biblio';
      bibDet.append(el('summary', 'lesson-biblio-summary', getBibliographyHeading(state.lang)));
      const bibList = el('ul', 'lesson-biblio-list');
      for (const ref of resolveBibliographyForLesson({
        studioId: 'iqa',
        lessonId: les.id,
        textHint: [les.titlePt, les.goalPt, les.rhythmId].join(' '),
        maxItems: 2
      })) {
        bibList.append(el('li', 'lesson-biblio-item', formatCitationText(ref)));
      }
      bibDet.append(bibList);
      card.append(
        el('strong', '', isPt ? les.titlePt : les.titleEn),
        el('small', 'iqa-muted', meta),
        el('p', 'iqa-muted', isPt ? les.goalPt : les.goalEn),
        btn,
        bibDet
      );
      frag.append(card);
    });
    lesHost.replaceChildren(frag);
  }

  const swGrid = document.getElementById('theme-swatch-grid');
  if (swGrid) {
    const frag = document.createDocumentFragment();
    const groups = [
      { lbl: isPt ? 'Atmosferas Escuras (8)' : 'Dark Atmospheres (8)', list: THEMES.filter((t) => t.scheme === 'dark') },
      { lbl: isPt ? 'Atmosferas Claras (8)' : 'Light Atmospheres (8)', list: THEMES.filter((t) => t.scheme === 'light') }
    ];
    groups.forEach((grp) => {
      frag.append(el('div', 'pop-section-lbl', grp.lbl));
      const grid = el('div', 'theme-cards-2col');
      grp.list.forEach((th) => {
        const card = el('button', 'theme-art-card' + (th.id === state.themeId ? ' is-active' : ''));
        card.type = 'button';
        card.style.background = th.bgPrimary;
        card.style.color = th.textPrimary;
        const emb = el('span', 'theme-art-emblem');
        emb.style.color = th.accentGold;
        emb.append(createMotifBadgeSvg(th.motifId, 26));
        const meta = el('span', 'theme-art-meta');
        meta.append(
          el('strong', 'theme-art-title', th.name),
          el('span', 'theme-art-tag', isPt ? (th.ornamentTagPt || th.eraPt || '') : (th.ornamentTagEn || th.eraEn || ''))
        );
        const swRow = el('span', 'theme-art-swatches');
        (th.swatches || []).slice(0, 4).forEach((hex) => {
          const dot = el('span', 'theme-art-swatch');
          dot.style.background = hex;
          swRow.append(dot);
        });
        meta.append(swRow);
        card.append(emb, meta);
        card.addEventListener('click', () => {
          state.themeId = th.id;
          const sel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-theme'));
          if (sel) sel.value = th.id;
          applyVisuals();
          syncBridge.publishContext({ lang: state.lang, themeId: state.themeId, archId: state.archId });
          renderAll();
        });
        grid.append(card);
      });
      frag.append(grid);
    });
    swGrid.replaceChildren(frag);
  }
  renderStageSetlist();
  renderWheel();
  renderCycleEditor();
  renderMatrix();
  const selPopRhy = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-pop-rhythm'));
  if (selPopRhy) {
    const frag = document.createDocumentFragment();
    RHYTHM_CATALOG.filter((r) => state.regionFilter === 'all' || r.region === state.regionFilter).forEach((item) => {
      const o = document.createElement('option');
      o.value = item.id;
      o.textContent = isPt ? item.namePt : item.nameEn;
      frag.append(o);
    });
    selPopRhy.replaceChildren(frag);
    if ([...selPopRhy.options].some((o) => o.value === state.rhythmId)) selPopRhy.value = state.rhythmId;
  }
  const crBtn = document.getElementById('btn-call-resp');
  if (crBtn) crBtn.textContent = state.callRespActive ? 'Ouça e Repita: ON' : 'Ouça e Repita: OFF';
}

function hydrateControls() {
  const selTheme = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-theme'));
  if (selTheme) {
    THEMES.forEach((th) => {
      const o = document.createElement('option');
      o.value = th.id;
      o.textContent = th.namePt || th.name;
      selTheme.append(o);
    });
    selTheme.value = state.themeId;
    selTheme.addEventListener('change', () => {
      state.themeId = selTheme.value;
      applyVisuals();
      syncBridge.publishContext({ lang: state.lang, themeId: state.themeId, archId: state.archId });
    });
  }

  const selSculpt = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-sculpt'));
  if (selSculpt) {
    SCULPTURAL_FORMS.forEach((f) => {
      const o = document.createElement('option');
      o.value = f;
      o.textContent = f.toUpperCase();
      selSculpt.append(o);
    });
    selSculpt.value = state.sculptForm;
    selSculpt.addEventListener('change', () => {
      state.sculptForm = selSculpt.value;
      renderWheel();
    });
  }

  const selFx = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-master-fx'));
  if (selFx) {
    Object.keys(MASTER_FX_PRESETS).forEach((pid) => {
      const o = document.createElement('option');
      o.value = pid;
      o.textContent = pid.replace(/_/g, ' ');
      selFx.append(o);
    });
    selFx.value = engine.getMasterPresetId();
    selFx.addEventListener('change', () => engine.setMasterPreset(selFx.value));
  }

  const selRegion = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-culture'));
  if (selRegion) {
    CULTURAL_REGIONS.forEach((r) => {
      const o = document.createElement('option');
      o.value = r.id;
      o.textContent = r.labelPt;
      selRegion.append(o);
    });
    selRegion.addEventListener('change', () => {
      state.regionFilter = selRegion.value;
      renderAll();
    });
  }

  const selPoly = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-poly'));
  if (selPoly) {
    POLYRHYTHM_PRESETS.forEach((p) => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = p.label;
      selPoly.append(o);
    });
    selPoly.addEventListener('change', () => {
      state.polyId = selPoly.value;
      engine.setPolyPattern(getActivePolySteps());
      renderWheel();
    });
  }

  const selRoot = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-drone-root'));
  if (selRoot) {
    TAQSIM_MAQAM_PRESETS.forEach((m) => {
      const o = document.createElement('option');
      o.value = m.id;
      o.textContent = m.label;
      selRoot.append(o);
    });
    selRoot.value = state.taqsimMaqamId;
    selRoot.addEventListener('change', () => {
      state.taqsimMaqamId = selRoot.value;
      const m = getActiveTaqsimMaqam();
      if (engine.isDroneActive()) engine.startDrone(m.qararHz, m.ghammazHz, state.droneIncludeGhammaz);
    });
  }

  document.getElementById('chk-drone-ghammaz')?.addEventListener('change', (ev) => {
    state.droneIncludeGhammaz = /** @type {HTMLInputElement} */ (ev.target).checked;
    const m = getActiveTaqsimMaqam();
    if (engine.isDroneActive()) engine.startDrone(m.qararHz, m.ghammazHz, state.droneIncludeGhammaz);
  });

  document.getElementById('inp-drone-vol')?.addEventListener('input', (ev) => {
    engine.setDroneVolume(Number(/** @type {HTMLInputElement} */ (ev.target).value));
  });

  document.getElementById('inp-iqa-vol')?.addEventListener('input', (ev) => {
    engine.setIqaVolume(Number(/** @type {HTMLInputElement} */ (ev.target).value));
  });

  document.getElementById('btn-taqsim-break')?.addEventListener('click', () => {
    engine.setTaqsimBreak(!engine.isTaqsimBreak());
    renderAll();
  });

  document.getElementById('btn-save-cycle')?.addEventListener('click', () => {
    const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-cycle-name'));
    const rawName = (inp?.value || '').trim() || ('Ciclo ' + (state.savedCycles.length + 1));
    const saved = saveCustomCycle({ name: rawName, bpm: state.bpm, steps: state.steps });
    if (saved) {
      state.savedCycles = loadCustomCycles();
      if (inp) inp.value = '';
      renderCycleEditor();
    }
  });

  const broadcastMasterTransport = (action) => {
    syncBridge.publishTransportEvent({
      action,
      bpm: state.bpm,
      step: Math.max(0, state.activeStep),
      beatsPerBar: state.steps.length || 8
    });
  };
  document.getElementById('btn-play-stop')?.addEventListener('click', () => {
    engine.toggle();
    broadcastMasterTransport(engine.isPlaying() ? 'start' : 'stop');
    ensureWheelRaf();
    renderAll();
  });
  btnSplitPop?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const willOpen = Boolean(splitPop?.hidden);
    closePopovers();
    if (splitPop && willOpen) { splitPop.hidden = false; btnSplitPop.setAttribute('aria-expanded', 'true'); }
  });
  const selKit = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-sound-kit'));
  if (selKit) {
    SOUND_KITS.forEach((k) => {
      const o = document.createElement('option');
      o.value = k.id;
      o.textContent = k.labelPt;
      selKit.append(o);
    });
    selKit.value = engine.getSoundKitId();
    selKit.addEventListener('change', () => engine.setSoundKit(selKit.value));
  }
  document.getElementById('chk-count-in')?.addEventListener('change', (ev) => {
    engine.setCountIn(/** @type {HTMLInputElement} */ (ev.target).checked);
  });
  document.getElementById('btn-split-drone')?.addEventListener('click', () => {
    const m = getActiveTaqsimMaqam();
    engine.toggleDrone(m.qararHz, m.ghammazHz, state.droneIncludeGhammaz);
    renderAll();
  });
  document.getElementById('btn-split-break')?.addEventListener('click', () => {
    engine.setTaqsimBreak(!engine.isTaqsimBreak());
    renderAll();
  });
  document.getElementById('btn-split-panic')?.addEventListener('click', () => {
    engine.panicStop();
    broadcastMasterTransport('stop');
    closePopovers();
    renderAll();
  });
  document.getElementById('btn-tap')?.addEventListener('click', () => {
    state.bpm = engine.tapTempo();
    broadcastMasterTransport('bpm');
    renderAll();
  });
  document.getElementById('btn-panic')?.addEventListener('click', () => {
    engine.panicStop();
    broadcastMasterTransport('stop');
    renderAll();
  });
  document.getElementById('btn-midi-connect')?.addEventListener('click', async () => {
    const ok = await engine.connectMidi();
    state.midiLabel = ok ? 'MIDI: ON' : 'MIDI: N/A';
    renderAll();
  });
  document.getElementById('inp-bpm')?.addEventListener('input', (ev) => {
    state.bpm = engine.setBpm(/** @type {HTMLInputElement} */ (ev.target).value);
    broadcastMasterTransport('bpm');
    renderAll();
  });
  document.getElementById('inp-zakhrafa')?.addEventListener('input', (ev) => {
    state.zakhrafa = Number(/** @type {HTMLInputElement} */ (ev.target).value) || 0;
    engine.setZakhrafa(state.zakhrafa);
    renderAll();
  });
  document.getElementById('inp-swing')?.addEventListener('input', (ev) => {
    state.swing = Number(/** @type {HTMLInputElement} */ (ev.target).value) || 0;
    engine.setSwing(state.swing);
    renderAll();
  });
  document.getElementById('inp-humanize')?.addEventListener('input', (ev) => {
    state.humanize = Number(/** @type {HTMLInputElement} */ (ev.target).value) || 0;
    engine.setHumanize(state.humanize);
    renderAll();
  });
  document.getElementById('chk-speed-trainer')?.addEventListener('change', (ev) => {
    state.speedTrainer = /** @type {HTMLInputElement} */ (ev.target).checked;
    engine.setSpeedTrainer(state.speedTrainer);
  });
  document.getElementById('btn-add-step')?.addEventListener('click', () => {
    if (state.steps.length < 16) {
      state.steps.push('ES');
      engine.setSteps(state.steps);
      renderWheel();
      renderCycleEditor();
      renderMatrix();
    }
  });
  document.getElementById('btn-rem-step')?.addEventListener('click', () => {
    if (state.steps.length > 2) {
      state.steps.pop();
      engine.setSteps(state.steps);
      renderWheel();
      renderCycleEditor();
      renderMatrix();
    }
  });
  document.getElementById('btn-drone-toggle')?.addEventListener('click', () => {
    const m = getActiveTaqsimMaqam();
    engine.toggleDrone(m.qararHz, m.ghammazHz, state.droneIncludeGhammaz);
    renderAll();
  });
  document.getElementById('btn-mic-toggle')?.addEventListener('click', () => toggleMicOnset());
  document.getElementById('inp-mic-sens')?.addEventListener('input', (ev) => {
    state.micSensitivity = Number(/** @type {HTMLInputElement} */ (ev.target).value) || 0.012;
    onsetHandle?.updateConfig?.({ minEnergy: state.micSensitivity });
  });
  const selPopCult = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-pop-culture'));
  if (selPopCult) {
    CULTURAL_REGIONS.forEach((r) => {
      const o = document.createElement('option');
      o.value = r.id;
      o.textContent = r.labelPt;
      selPopCult.append(o);
    });
    selPopCult.value = state.regionFilter;
    selPopCult.addEventListener('change', () => {
      state.regionFilter = selPopCult.value;
      const mainSel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-culture'));
      if (mainSel) mainSel.value = state.regionFilter;
      renderAll();
    });
  }
  document.getElementById('sel-pop-rhythm')?.addEventListener('change', (ev) => {
    const item = getRhythmById(/** @type {HTMLSelectElement} */ (ev.target).value);
    state.rhythmId = item.id;
    state.steps = [...item.steps];
    state.bpm = item.defaultBpm;
    engine.setSteps(state.steps);
    engine.setBpm(state.bpm);
    renderAll();
  });
  document.getElementById('btn-pop-open-catalog')?.addEventListener('click', () => {
    closePopovers();
    state.deckCollapsed = false;
    /** @type {HTMLButtonElement | null} */ (document.querySelector('[data-deck-tab="catalog"]'))?.click();
    renderAll();
  });

  document.getElementById('btn-call-resp')?.addEventListener('click', () => {
    state.callRespActive = !state.callRespActive;
    state.callRespCycleIdx = 0;
    state.callRespPhase = 'CALL';
    const crBanner = document.getElementById('call-resp-banner');
    if (state.callRespActive) {
      if (!engine.isPlaying()) { engine.start(); ensureWheelRaf(); }
      if (crBanner) { crBanner.hidden = false; crBanner.textContent = 'OUÇA o ciclo de referência...'; }
    } else {
      engine.setTaqsimBreak(false);
      if (crBanner) crBanner.hidden = true;
    }
    renderAll();
  });

  document.getElementById('btn-cal-noise')?.addEventListener('click', async () => {
    const readout = document.getElementById('onset-readout');
    if (!state.micActive || !micStream) {
      if (readout) readout.textContent = 'Ative o microfone primeiro para calibrar o ruído.';
      return;
    }
    const c = engine.getContext();
    if (!c) return;
    if (readout) readout.textContent = 'Medindo ruído da sala (~0.7s)...';
    const src = c.createMediaStreamSource(micStream);
    const analyser = c.createAnalyser();
    src.connect(analyser);
    const res = await runLiveNoiseFloorCalibration(analyser, { durationMs: 700 });
    try { src.disconnect(analyser); } catch {}
    state.micSensitivity = Math.max(0.005, Math.min(0.05, Number(res.suggestedGate) || 0.012));
    const sensInp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-mic-sens'));
    if (sensInp) sensInp.value = String(state.micSensitivity);
    onsetHandle?.updateConfig?.({ minEnergy: state.micSensitivity });
    if (readout) readout.textContent = 'Calibrado (' + res.quality + ') · Sens ' + state.micSensitivity.toFixed(3);
  });

  document.getElementById('btn-onset-reset')?.addEventListener('click', () => {
    telemetry.reset();
    state.lessonHits = 0;
    state.lastOnsetText = '';
    const ptr = document.getElementById('onset-meter-pointer');
    if (ptr) ptr.style.left = '50%';
    renderAll();
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
    if (ev.key === 'Escape') { engine.panicStop(); renderAll(); return; }
    if (ev.key === ' ') { ev.preventDefault(); engine.toggle(); ensureWheelRaf(); renderAll(); return; }
    const pad = DRUM_PADS.find((p) => p.key === ev.key);
    if (pad) { engine.triggerVoice(pad.id, null, 1.0, true, true); registerPracticeHit(performance.now()); }
  });
}

const palette = createQuickCommandPalette({
  getCommands() {
    const out = [
      { title: 'Play / Stop', cat: 'Transport', keywords: 'tocar parar', run: () => { engine.toggle(); renderAll(); } },
      { title: 'Panic Stop (Esc)', cat: 'Transport', keywords: 'silencio stop', run: () => { engine.panicStop(); renderAll(); } },
      { title: 'Copiar Link de Sessao (#s=...)', cat: 'Session', keywords: 'share link hash', run: () => copySessionHash() },
      { title: 'Exportar .sayrpack', cat: 'Session', keywords: 'backup export', run: () => exportSayrpackFile() }
    ];
    RHYTHM_CATALOG.forEach((r) => {
      out.push({
        title: r.namePt,
        cat: 'Iqa / Cultura',
        keywords: r.id + ' ' + r.meter + ' ' + r.region,
        run: () => {
          state.rhythmId = r.id;
          state.steps = [...r.steps];
          state.bpm = r.defaultBpm;
          engine.setSteps(state.steps);
          engine.setBpm(state.bpm);
          renderAll();
        }
      });
    });
    THEMES.forEach((th) => {
      out.push({
        title: 'Tema: ' + (th.namePt || th.name),
        cat: 'Theme',
        keywords: th.id,
        run: () => { state.themeId = th.id; applyVisuals(); renderAll(); }
      });
    });
    return out;
  }
});

function copySessionHash() {
  const hash = encodeIqaSessionHash(state);
  const fullUrl = window.location.origin + window.location.pathname + hash;
  navigator.clipboard?.writeText?.(fullUrl).catch(() => {});
  const btn = document.getElementById('btn-copy-session');
  if (btn) {
    const prev = btn.textContent;
    btn.textContent = '#s=... OK';
    setTimeout(() => { btn.textContent = prev; }, 1400);
  }
}

function exportSayrpackFile() {
  const pack = buildIqaSayrpack({
    state,
    drumMatrix: engine.getDrumMatrix(),
    savedCycles: state.savedCycles,
    srsMap: state.srsMap
  });
  const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sayr-iqa-session.sayrpack';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function applyHashIfPresent(hashStr) {
  if (!hashStr) return;
  const dec = decodeIqaSessionHash(hashStr);
  if (!dec) {
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}
    return;
  }
  if (dec.rhythmId) {
    const r = getRhythmById(dec.rhythmId);
    state.rhythmId = r.id;
    state.steps = [...r.steps];
    engine.setSteps(state.steps);
  }
  if (dec.bpm) { state.bpm = engine.setBpm(dec.bpm); }
  if (dec.polyId) { state.polyId = dec.polyId; engine.setPolyPattern(getActivePolySteps()); }
  if (dec.zakhrafa !== null) { state.zakhrafa = dec.zakhrafa; engine.setZakhrafa(dec.zakhrafa); }
  if (dec.taqsimMaqamId) state.taqsimMaqamId = dec.taqsimMaqamId;
  if (dec.themeId) state.themeId = dec.themeId;
  if (dec.archId) state.archId = dec.archId;
  if (dec.sculptForm && SCULPTURAL_FORMS.includes(dec.sculptForm)) state.sculptForm = dec.sculptForm;
  if (dec.lang) state.lang = dec.lang;
  try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}
}

// Popovers mutuamente exclusivos (Temas & Menu ...)
const themePop = document.getElementById('theme-popover');
const menuPop = document.getElementById('menu-popover');
const btnThemePop = document.getElementById('btn-theme-popover');
const btnMenuPop = document.getElementById('btn-menu-popover');
const splitPop = document.getElementById('audio-split-popover');
const btnSplitPop = document.getElementById('btn-play-split-caret');

// Loop óptico 60 fps do ponteiro contínuo da Roda 360° (ativo apenas durante playback)
let rafId = 0;
function tickWheel60fps() {
  const ph = engine.getPlayheadPhase();
  updateWheelPlayheadAngle(document.getElementById('wheel-host'), ph.phase01, ph.playing && !ph.inCountIn);
  if (ph.playing) rafId = window.requestAnimationFrame(tickWheel60fps);
  else rafId = 0;
}
function ensureWheelRaf() {
  if (!rafId && engine.isPlaying()) rafId = window.requestAnimationFrame(tickWheel60fps);
}

// Injeta ícones SVG canônicos na Topbar e nas Abas do Deck
document.getElementById('btn-open-palette')?.replaceChildren(createAtelierIcon('search', 17));
document.getElementById('btn-theme-popover')?.replaceChildren(createAtelierIcon('palette', 17));
document.getElementById('btn-menu-popover')?.replaceChildren(createAtelierIcon('more', 18));
document.querySelectorAll('.tab-ico[data-ico]').forEach((slot) => {
  slot.replaceChildren(createAtelierIcon(slot.getAttribute('data-ico') || 'wheel', 15));
});

function closePopovers() {
  if (themePop) themePop.hidden = true;
  if (menuPop) menuPop.hidden = true;
  if (splitPop) splitPop.hidden = true;
  btnSplitPop?.setAttribute('aria-expanded', 'false');
  btnThemePop?.setAttribute('aria-expanded', 'false');
  btnMenuPop?.setAttribute('aria-expanded', 'false');
  document.querySelectorAll('.cmd-floating-pop').forEach((p) => { /** @type {HTMLElement} */ (p).hidden = true; });
  document.querySelectorAll('.atelier-cmd-seg').forEach((s) => s.classList.remove('is-active'));
}

// Popovers da Cápsula de 4 Segmentos
document.querySelectorAll('[data-cmd-pop]').forEach((seg) => {
  seg.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const key = seg.getAttribute('data-cmd-pop');
    // Todos os 4 segmentos da Cápsula abrem seu popover dedicado (#cmd-pop-*)
    const pop = document.getElementById('cmd-pop-' + key);
    const willOpen = Boolean(pop?.hidden);
    closePopovers();
    if (pop && willOpen) {
      pop.hidden = false;
      seg.classList.add('is-active');
    }
  });
});

btnThemePop?.addEventListener('click', (ev) => {
  ev.stopPropagation();
  const willOpen = Boolean(themePop?.hidden);
  closePopovers();
  if (themePop && willOpen) { themePop.hidden = false; btnThemePop.setAttribute('aria-expanded', 'true'); }
});
btnMenuPop?.addEventListener('click', (ev) => {
  ev.stopPropagation();
  const willOpen = Boolean(menuPop?.hidden);
  closePopovers();
  if (menuPop && willOpen) { menuPop.hidden = false; btnMenuPop.setAttribute('aria-expanded', 'true'); }
});
document.addEventListener('click', (ev) => {
  const t = /** @type {Element | null} */ (ev.target);
  if (!t?.closest?.('.popover-anchor') && !t?.closest?.('.atelier-cmd-wrap')) closePopovers();
});

// Abas do Studio Deck (Compartimentos)
document.querySelectorAll('[data-deck-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-deck-tab');
    document.querySelectorAll('[data-deck-tab]').forEach((b) => {
      const on = b.getAttribute('data-deck-tab') === target;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('[data-deck-pane]').forEach((p) => {
      /** @type {HTMLElement} */ (p).hidden = p.getAttribute('data-deck-pane') !== target;
    });
  });
});

document.getElementById('btn-open-palette')?.addEventListener('click', () => { closePopovers(); palette.open(); });
document.getElementById('btn-copy-session')?.addEventListener('click', () => copySessionHash());
document.getElementById('btn-export-pack')?.addEventListener('click', () => exportSayrpackFile());
document.getElementById('inp-import-pack')?.addEventListener('change', (ev) => {
  const file = /** @type {HTMLInputElement} */ (ev.target).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const res = parseIqaSayrpack(String(reader.result || ''));
    if (!res.ok) return;
    if (res.session.rhythmId) state.rhythmId = res.session.rhythmId;
    if (res.session.steps) { state.steps = [...res.session.steps]; engine.setSteps(state.steps); }
    if (res.session.bpm) state.bpm = engine.setBpm(res.session.bpm);
    if (res.session.polyId) { state.polyId = res.session.polyId; engine.setPolyPattern(getActivePolySteps()); }
    if (res.session.zakhrafa !== null) { state.zakhrafa = res.session.zakhrafa; engine.setZakhrafa(res.session.zakhrafa); }
    if (res.session.taqsimMaqamId) state.taqsimMaqamId = res.session.taqsimMaqamId;
    for (const cyc of res.savedCycles) saveCustomCycle(cyc);
    state.savedCycles = loadCustomCycles();
    renderAll();
  };
  reader.readAsText(file);
});

for (const key of ['portal', 'oud', 'melograph', 'fretlab', 'microlab']) {
  document.getElementById('btn-hub-' + key)?.addEventListener('click', () => {
    const url = buildSisterStudioUrl(key, state);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  });
}

window.addEventListener('keydown', (ev) => {
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
    ev.preventDefault();
    if (palette.isOpen()) palette.close();
    else palette.open();
  }
});

const helpModal = createStudioHelpModal({
  getLang: () => state.lang,
  getDiagnostics: () => {
    const audioCtx = engine.getContext();
    return {
      Version: 'v2.1.0 (Atelier Parity)',
      AudioContext: audioCtx ? (audioCtx.state + ' · ' + audioCtx.sampleRate + ' Hz') : 'idle',
      AudioWorklet: (typeof AudioWorkletNode !== 'undefined') ? 'supported' : 'fallback',
      WebMIDI: engine.getMidiStatus().connected ? 'connected' : (engine.getMidiStatus().supported ? 'ready' : 'unsupported'),
      Theme: state.themeId + ' · ' + state.archId + ' · ' + state.sculptForm,
      Language: state.lang.toUpperCase() + (state.lang === 'ar' ? ' (RTL)' : ' (LTR)'),
      ServiceWorker: ('serviceWorker' in navigator) ? 'capable' : 'unavailable'
    };
  }
});

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function applySetlistIndex(nextIdx) {
  if (!state.setlist.length) return;
  const idx = ((nextIdx % state.setlist.length) + state.setlist.length) % state.setlist.length;
  state.setlistIdx = idx;
  const item = state.setlist[idx];
  state.rhythmId = item.rhythmId;
  state.steps = [...item.steps];
  state.bpm = engine.setBpm(item.bpm);
  state.polyId = item.polyId;
  state.zakhrafa = item.zakhrafa;
  state.taqsimMaqamId = item.taqsimMaqamId;
  engine.setSteps(state.steps);
  engine.setPolyPattern(getActivePolySteps());
  engine.setZakhrafa(state.zakhrafa);
  renderAll();
}

function renderStageSetlist() {
  const host = document.getElementById('stage-setlist-rows');
  const zenHud = document.getElementById('zen-setlist-hud');
  const zenLbl = document.getElementById('zen-sl-label');
  if (zenHud) zenHud.hidden = !(state.zenMode && state.setlist.length > 0);
  if (zenLbl && state.setlist[state.setlistIdx]) {
    zenLbl.textContent = (state.setlistIdx + 1) + '/' + state.setlist.length + ' · ' + state.setlist[state.setlistIdx].title;
  }
  if (!host) return;
  const frag = document.createDocumentFragment();
  state.setlist.forEach((item, idx) => {
    const row = el('div', 'help-shortcut-row');
    const loadBtn = el('button', 'iqa-chip' + (idx === state.setlistIdx ? ' is-active' : ''), (idx + 1) + '. ' + item.title + ' (' + item.bpm + ' BPM)');
    loadBtn.type = 'button';
    loadBtn.addEventListener('click', () => applySetlistIndex(idx));
    const delBtn = el('button', 'matrix-mini-btn', 'X');
    delBtn.type = 'button';
    delBtn.addEventListener('click', () => {
      state.setlist = removeStageSetlistItem(item.id);
      if (state.setlistIdx >= state.setlist.length) state.setlistIdx = 0;
      renderStageSetlist();
    });
    row.append(loadBtn, delBtn);
    frag.append(row);
  });
  host.replaceChildren(frag);
}

document.getElementById('btn-add-setlist')?.addEventListener('click', () => {
  const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-setlist-title'));
  const curR = getRhythmById(state.rhythmId);
  const title = (inp?.value || '').trim() || (curR.namePt.split('—')[0].trim() + ' · ' + state.bpm);
  addStageSetlistItem({
    title,
    rhythmId: state.rhythmId,
    steps: state.steps,
    bpm: state.bpm,
    polyId: state.polyId,
    zakhrafa: state.zakhrafa,
    taqsimMaqamId: state.taqsimMaqamId
  });
  state.setlist = loadStageSetlist();
  if (inp) inp.value = '';
  renderStageSetlist();
});
document.getElementById('btn-zen-sl-prev')?.addEventListener('click', () => applySetlistIndex(state.setlistIdx - 1));
document.getElementById('btn-zen-sl-next')?.addEventListener('click', () => applySetlistIndex(state.setlistIdx + 1));

document.getElementById('btn-export-midi')?.addEventListener('click', () => {
  const bytes = buildGrooveMidiBytes({ steps: state.steps, bpm: state.bpm, drumMatrix: engine.getDrumMatrix(), repeats: 2 });
  downloadBlob(new Blob([bytes], { type: 'audio/midi' }), 'sayr-iqa-' + state.rhythmId + '.mid');
});
document.getElementById('btn-export-wav')?.addEventListener('click', () => {
  const m = getActiveTaqsimMaqam();
  const bytes = renderIqaCycleToWavBytes({
    steps: state.steps,
    bpm: state.bpm,
    repeats: 2,
    droneHz: m?.qararHz || 130.81,
    includeDrone: engine.isDroneActive()
  });
  downloadBlob(new Blob([bytes], { type: 'audio/wav' }), 'sayr-iqa-' + state.rhythmId + '.wav');
});
document.getElementById('btn-export-svg')?.addEventListener('click', () => {
  const svg = document.querySelector('#wheel-host svg');
  const txt = serializeWheelSvg(svg);
  if (txt) downloadBlob(new Blob([txt], { type: 'image/svg+xml;charset=utf-8' }), 'sayr-iqa-wheel-' + state.rhythmId + '.svg');
});
document.getElementById('btn-export-assignment')?.addEventListener('click', () => {
  const who = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-teacher-name'))?.value || 'Professor';
  const pack = buildIqaAssignmentPack({ state, title: 'Tarefa ' + state.rhythmId, teacher: who });
  downloadBlob(new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json;charset=utf-8' }), 'sayr-iqa-assignment.sayrpack');
});
document.getElementById('btn-export-report')?.addEventListener('click', () => {
  const who = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-teacher-name'))?.value || 'Aluno';
  const pack = buildIqaStudentReportPack({ state, studentName: who, srsMap: state.srsMap });
  downloadBlob(new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json;charset=utf-8' }), 'sayr-iqa-report.sayrpack');
});

// Pedal Bluetooth / HID Mãos-Livres (PageDown = próximo item, PageUp = anterior)
window.addEventListener('keydown', (ev) => {
  if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
  if (ev.key === 'PageDown' && state.setlist.length > 0) {
    ev.preventDefault();
    applySetlistIndex(state.setlistIdx + 1);
  } else if (ev.key === 'PageUp' && state.setlist.length > 0) {
    ev.preventDefault();
    applySetlistIndex(state.setlistIdx - 1);
  }
});

function setZenMode(on) {
  state.zenMode = Boolean(on);
  closePopovers();
  renderAll();
}

document.getElementById('btn-toggle-zen')?.addEventListener('click', () => setZenMode(!state.zenMode));
document.getElementById('btn-zen-exit')?.addEventListener('click', () => setZenMode(false));
document.getElementById('btn-toggle-colorblind')?.addEventListener('click', () => {
  state.colorblind = !state.colorblind;
  try { window.localStorage?.setItem('sayr_iqa_colorblind_v1', state.colorblind ? '1' : '0'); } catch {}
  renderAll();
});
document.getElementById('btn-open-help')?.addEventListener('click', () => { closePopovers(); helpModal.open('manual'); });
installFieldErrorTap();
async function exportIqaFieldReport(fmt) {
  closePopovers();
  const c = getCopy();
  const report = await collectFieldDiagnostics({
    appId: 'iqa',
    appName: "Sayr Iqa' Studio",
    appVersion: '2.1.0',
    lang: state.lang,
    audioContext: engine.ctx || null,
    probeAudioContext: !engine.ctx,
    probeMidi: true,
    extra: {
      rhythmId: state.rhythmId,
      bpm: state.bpm,
      micActive: Boolean(micStream),
      droneActive: Boolean(state.droneOn)
    }
  });
  downloadFieldReport(report, fmt);
  showToast(c.fieldReportSaved);
}
document.getElementById('btn-field-report-md')?.addEventListener('click', () => { void exportIqaFieldReport('md'); });
document.getElementById('btn-field-report-json')?.addEventListener('click', () => { void exportIqaFieldReport('json'); });
document.getElementById('sel-gap-click')?.addEventListener('change', (ev) => {
  const sel = /** @type {HTMLSelectElement} */ (ev.target);
  engine.setGapMode(sel.value);
});
document.getElementById('chk-auto-zakhrafa')?.addEventListener('change', (ev) => {
  const chk = /** @type {HTMLInputElement} */ (ev.target);
  engine.setAutoZakhrafa(chk.checked);
});

function syncStageModeButtons() {
  const bWheel = document.getElementById('btn-stage-wheel-focus');
  const bMatrix = document.getElementById('btn-stage-matrix-focus');
  const drumsActive = Boolean(document.querySelector('[data-deck-tab="drums"].is-active')) && !state.deckCollapsed;
  bWheel?.classList.toggle('is-active', !drumsActive);
  bWheel?.setAttribute('aria-pressed', String(!drumsActive));
  bMatrix?.classList.toggle('is-active', drumsActive);
  bMatrix?.setAttribute('aria-pressed', String(drumsActive));
}

document.getElementById('btn-stage-wheel-focus')?.addEventListener('click', () => {
  state.deckCollapsed = true;
  document.getElementById('btn-toggle-deck')?.setAttribute('aria-expanded', 'false');
  renderAll();
  syncStageModeButtons();
});

document.getElementById('btn-stage-matrix-focus')?.addEventListener('click', () => {
  state.deckCollapsed = false;
  document.getElementById('btn-toggle-deck')?.setAttribute('aria-expanded', 'true');
  /** @type {HTMLButtonElement | null} */ (document.querySelector('[data-deck-tab="drums"]'))?.click();
  renderAll();
  syncStageModeButtons();
  document.querySelector('.atelier-deck')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

document.getElementById('btn-toggle-deck')?.addEventListener('click', () => {
  state.deckCollapsed = !state.deckCollapsed;
  const b = document.getElementById('btn-toggle-deck');
  b?.setAttribute('aria-expanded', String(!state.deckCollapsed));
  renderAll();
  syncStageModeButtons();
});

window.addEventListener('keydown', (ev) => {
  if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement || ev.target instanceof HTMLSelectElement) return;
  if (ev.key === 'Escape') {
    if (helpModal.isOpen()) { helpModal.close(); return; }
    if (state.zenMode) { setZenMode(false); return; }
  }
  if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && ev.key.toLowerCase() === 'f') {
    ev.preventDefault();
    setZenMode(!state.zenMode);
  } else if (ev.key === '?') {
    ev.preventDefault();
    if (helpModal.isOpen()) helpModal.close();
    else helpModal.open('manual');
  }
});

const savedTheme = loadSavedThemePalette('dark');
state.themeId = savedTheme?.id || 'damascus_oud';
applyHashIfPresent(window.location.hash);
applyVisuals();
hydrateControls();
try {
  const savedStageMode = window.localStorage?.getItem('sayr_iqa_stage_mode_v1');
  if (savedStageMode === 'wheel') state.deckCollapsed = true;
  else if (savedStageMode === 'matrix') {
    state.deckCollapsed = false;
    /** @type {HTMLButtonElement | null} */ (document.querySelector('[data-deck-tab="drums"]'))?.click();
  }
} catch {}
renderAll();
syncStageModeButtons();

applyRuntimeProfileToDom();

initSayrTrailBanner({ studioId: 'iqa' });
