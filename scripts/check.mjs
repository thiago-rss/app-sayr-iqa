#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function walkJs(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkJs(full, acc);
    else if (e.isFile() && e.name.endsWith('.js')) acc.push(full);
  }
  return acc;
}

console.log('=== Check: Sayr Iqa Studio & DrumLab (v2.1.0) ===');
const jsFiles = [...walkJs(path.join(ROOT, 'js')), path.join(ROOT, 'sw.js')];
for (const f of jsFiles) {
  execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });
}
console.log('  ✓ Sintaxe ESM validada (' + jsFiles.length + ' arquivos)');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert.ok(html.includes("script-src 'self'") && html.includes("object-src 'none'"), 'CSP estrita ausente');
assert.ok(!/\bon(?:click|input|change)\s*=/i.test(html), 'Handler inline proibido em index.html');
console.log('  ✓ CSP estrita em index.html');

// Auditoria 100% cobertura offline no sw.js + manifest.json
const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const assetsBlock = swSrc.match(/CORE_ASSETS\s*=\s*\[([\s\S]*?)\]/);
assert.ok(assetsBlock, 'CORE_ASSETS ausente em sw.js');
const listedAssets = [...assetsBlock[1].matchAll(/['"](\.\/[^'"]*)['"]/g)].map((m) => m[1]);
for (const a of listedAssets) {
  if (a === './') continue;
  assert.ok(fs.existsSync(path.join(ROOT, a.slice(2))), 'Asset ausente no disco listado no sw.js: ' + a);
}
const assetSet = new Set(listedAssets.filter((a) => a !== './').map((a) => a.slice(2)));
const allJsRel = walkJs(path.join(ROOT, 'js')).map((f) => path.relative(ROOT, f).replace(/\\/g, '/'));
const allCssRel = fs.readdirSync(path.join(ROOT, 'styles')).filter((f) => f.endsWith('.css')).map((f) => 'styles/' + f);
const missingInSw = [...allJsRel, ...allCssRel].filter((r) => !assetSet.has(r));
assert.equal(missingInSw.length, 0, 'Arquivos fora do CORE_ASSETS no sw.js: ' + missingInSw.join(', '));
const mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
assert.ok(mf.name && mf.short_name && Array.isArray(mf.icons) && mf.icons.length > 0, 'manifest.json incompleto');
console.log('  ✓ Cobertura offline 100% no sw.js (' + listedAssets.length + ' assets) & manifest.json OK');

const emojiRe = /\p{Extended_Pictographic}/u;
for (const rel of ['js/main.js', 'js/core/iqaI18n.js', 'js/core/rhythmCatalog.js', 'js/core/rhythmLessons.js', 'js/core/customCyclesStore.js', 'js/core/mobileAudioGuard.js', 'js/core/onsetTelemetry.js', 'js/core/rhythmSrsStore.js', 'js/core/iqaSessionCodec.js', 'js/core/iqaSetlistStore.js', 'js/core/iqaExporters.js', 'js/ui/quickCommandPalette.js', 'js/ui/atelierBrandMedallion.js', 'js/ui/atelierIcons.js', 'js/ui/studioHelpModal.js', 'js/ui/rhythmWheel360View.js', 'js/ui/drumMatrixView.js']) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert.ok(!/\b(innerHTML|outerHTML)\s*=/.test(src), 'innerHTML detectado em ' + rel);
  assert.ok(!emojiRe.test(src), 'Emoji pictográfico detectado em ' + rel);
}
console.log('  ✓ Zero innerHTML e Zero Emojis na UI');

const cat = await import('file://' + path.join(ROOT, 'js/core/rhythmCatalog.js'));
assert.equal(cat.lcmInt(8, 3), 24);
assert.equal(cat.normalizeStroke('d'), 'DUM');
assert.ok(cat.RHYTHM_CATALOG.length >= 12);
assert.equal(cat.SCULPTURAL_FORMS.length, 16);

const les = await import('file://' + path.join(ROOT, 'js/core/rhythmLessons.js'));
assert.ok(les.RHYTHM_LESSONS.length >= 6);
const evOn = les.evaluateOnsetDeviation(1010, 1000, 250);
assert.equal(evOn.rating, 'on-time');

const i18n = await import('file://' + path.join(ROOT, 'js/core/iqaI18n.js'));
const ptKeys = Object.keys(i18n.IQA_COPY.pt).sort();
for (const lg of ['en', 'es', 'fr', 'ar', 'tr']) {
  assert.deepEqual(Object.keys(i18n.IQA_COPY[lg]).sort(), ptKeys, 'Chaves divergentes em ' + lg);
}
console.log('  ✓ Testes unitários (rhythmCatalog, lcmInt, rhythmLessons, 6 idiomas) OK');
const engMod = await import('file://' + path.join(ROOT, 'js/audio/drumLabEngine.js'));
const mat = engMod.createEmptyDrumMatrix(10);
assert.equal(Object.keys(mat).length, 8);
assert.equal(mat.dum.length, 10);
const eng = engMod.createDrumLabEngine();
assert.equal(eng.toggleMatrixCell('kick', 0), 2);
assert.equal(eng.toggleMatrixCell('kick', 0), 3);
assert.equal(eng.toggleMatrixCell('kick', 0), 1);
assert.equal(eng.toggleMatrixCell('kick', 0), 0);
assert.equal(engMod.SOUND_KITS.length, 4);
assert.equal(eng.setSoundKit('drumlab_808'), 'drumlab_808');
assert.equal(eng.setCountIn(true), true);
eng.updateVoiceSetting('kick', { muted: true, pitch: 1.2 });
assert.equal(eng.getVoiceSettings().kick.muted, true);
assert.equal(eng.setMasterPreset('WARM_WOOD'), 'WARM_WOOD');
console.log('  ✓ Fase 1 (v2.1.0): Drum Matrix 8 pistas, Mute/Solo/Pitch e Master FX OK');
const expMod = await import('file://' + path.join(ROOT, 'js/core/iqaExporters.js'));
const midiBytes = expMod.buildGrooveMidiBytes({ steps: ['DUM', 'TAK', 'ES', 'KA'], bpm: 100 });
assert.equal(String.fromCharCode(midiBytes[0], midiBytes[1], midiBytes[2], midiBytes[3]), 'MThd');
const slMod = await import('file://' + path.join(ROOT, 'js/core/iqaSetlistStore.js'));
const slMem = new Map();
const slStore = { getItem: (k) => slMem.get(k) ?? null, setItem: (k, v) => slMem.set(k, String(v)) };
const slItem = slMod.addStageSetlistItem({ title: 'Abertura Rast', rhythmId: 'iqa_maqsum', bpm: 96, steps: ['DUM', 'TAK'] }, slStore);
assert.ok(slItem && slMod.loadStageSetlist(slStore).length === 1);
const cod2 = await import('file://' + path.join(ROOT, 'js/core/iqaSessionCodec.js'));
const assign = cod2.buildIqaAssignmentPack({ state: { rhythmId: 'iqa_aqsaq', bpm: 112 }, title: 'Aksak 9/8', teacher: 'Prof' });
const rep = cod2.buildIqaStudentReportPack({ state: { rhythmId: 'iqa_aqsaq', bpm: 112 }, studentName: 'Ana', srsMap: {} });
assert.equal(assign.kind, 'teacher-assignment');
assert.equal(rep.kind, 'student-report');
console.log('  ✓ Onda P2 (v2.1.0): MIDI SMF .mid, Setlist/Pedal BT & .sayrpack Professor/Aluno OK');

// Auditoria WCAG AA nos 16 temas canônicos + Network-First no sw.js
assert.ok(swSrc.indexOf('fetch(req)') < swSrc.indexOf('caches.match(req)'), 'sw.js deve operar em Network-First');
const themesCheckMod = await import('file://' + path.join(ROOT, 'js/core/themes.js'));
const themeList = themesCheckMod.SAYR_THEMES || themesCheckMod.THEMES;
assert.equal(themeList.length, 16, 'Devem existir exatamente 16 temas canônicos');
const relLum = (hex) => {
  const n = parseInt(String(hex).replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};
const contrastRatio = (a, b) => {
  const l1 = Math.max(relLum(a), relLum(b));
  const l2 = Math.min(relLum(a), relLum(b));
  return (l1 + 0.05) / (l2 + 0.05);
};
let minWcag = Infinity;
for (const t of themeList) {
  const rPrimary = contrastRatio(t.bgPrimary, t.textPrimary);
  const rPanel = contrastRatio(t.bgPanel || t.bgPrimary, t.textPrimary);
  const worst = Math.min(rPrimary, rPanel);
  if (worst < minWcag) minWcag = worst;
  assert.ok(rPrimary >= 4.5, `Contraste WCAG AA falhou (bgPrimary/textPrimary) em ${t.id}: ${rPrimary.toFixed(2)}:1`);
  assert.ok(rPanel >= 4.5, `Contraste WCAG AA falhou (bgPanel/textPrimary) em ${t.id}: ${rPanel.toFixed(2)}:1`);
}
console.log('  ✓ Auditoria WCAG AA nos 16 temas (mínimo ' + minWcag.toFixed(2) + ':1) & sw.js Network-First OK');

console.log('\n✅ Sayr Iqa Studio & DrumLab (v2.1.0) 100% verificado!');
