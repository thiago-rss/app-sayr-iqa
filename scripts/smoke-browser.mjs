#!/usr/bin/env node
// @ts-check
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);

const chromeBin = CHROME_CANDIDATES.find((p) => p && fs.existsSync(p));
if (!chromeBin) {
  console.error('✕ Google Chrome/Chromium não encontrado.');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  const filePath = path.join(ROOT, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = /** @type {any} */ (server.address());
const debugPort = 9320 + Math.floor(Math.random() * 400);
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sayr-iqa-e2e-'));

const chrome = spawn(chromeBin, [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  '--mute-audio',
  '--remote-debugging-address=127.0.0.1',
  '--remote-debugging-port=' + debugPort,
  '--remote-allow-origins=*',
  '--user-data-dir=' + userDataDir,
  'about:blank'
], { stdio: 'ignore' });

let ws = null;
try {
  let wsUrl = '';
  for (let i = 0; i < 80; i += 1) {
    try {
      const res = await fetch('http://127.0.0.1:' + debugPort + '/json/list');
      const list = await res.json();
      const page = Array.isArray(list) ? list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) : null;
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  assert.ok(wsUrl, 'Chrome CDP não respondeu');

  ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));

  let seq = 0;
  const pending = new Map();
  const runtimeErrors = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      runtimeErrors.push(msg.params?.exceptionDetails?.text || 'Runtime error');
    }
  });

  const send = (method, params = {}) => new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 840, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:' + port + '/' });
  await new Promise((r) => setTimeout(r, 700));

  const res = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const wheelNodes = document.querySelectorAll('#wheel-host .wheel-node').length;
      const matrixRows = document.querySelectorAll('#drum-matrix-host .matrix-row').length;
      const lessons = document.querySelectorAll('#lessons-grid .lesson-card').length;
      const themes = document.getElementById('sel-theme')?.options?.length || 0;
      const sculpts = document.getElementById('sel-sculpt')?.options?.length || 0;

      // Testar Arabe RTL + blindagem LTR no palco
      const arBtn = [...document.querySelectorAll('#lang-row button')].find((b) => b.textContent === 'AR');
      arBtn?.click();
      const rtlDoc = document.documentElement.dir === 'rtl';
      const wheelLtr = document.getElementById('wheel-host')?.getAttribute('dir') === 'ltr';
      const ptBtn = [...document.querySelectorAll('#lang-row button')].find((b) => b.textContent === 'PT');
      ptBtn?.click();

      // Testar Paleta Cmd+K
      document.getElementById('btn-open-palette')?.click();
      const palOpen = Boolean(document.getElementById('iqa-command-palette'));
      const palItems = document.querySelectorAll('#iqa-palette-list button').length;
      document.getElementById('iqa-palette-input')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      const palClosed = !document.getElementById('iqa-command-palette');

      // Onda P1: Modo Zen (F / Esc), Daltonismo, Recolher Deck e Modal de Ajuda (?)
      document.getElementById('btn-toggle-zen')?.click();
      const zenOn = document.body.dataset.zen === 'true';
      document.getElementById('btn-zen-exit')?.click();
      const zenOff = document.body.dataset.zen === 'false';
      document.getElementById('btn-toggle-colorblind')?.click();
      const cbOn = document.documentElement.dataset.colorblind === '1';
      document.getElementById('btn-toggle-colorblind')?.click();
      document.getElementById('btn-toggle-deck')?.click();
      const deckCol = document.querySelector('.atelier-deck')?.getAttribute('data-collapsed') === 'true';
      document.getElementById('btn-toggle-deck')?.click();
      document.getElementById('btn-open-help')?.click();
      const helpOpen = Boolean(document.getElementById('iqa-help-modal'));
      document.getElementById('btn-close-help-modal')?.click();
      const helpClosed = !document.getElementById('iqa-help-modal');
      document.querySelector('[data-cmd-pop="cycle"]')?.click();
      const cyclePopOpen = !document.getElementById('cmd-pop-cycle')?.hidden;
      const popRhyOpts = document.getElementById('sel-pop-rhythm')?.options?.length || 0;
      document.querySelector('[data-cmd-pop="cycle"]')?.click();
      const cyclePopClosed = Boolean(document.getElementById('cmd-pop-cycle')?.hidden);
      document.getElementById('btn-play-split-caret')?.click();
      const splitOpen = !document.getElementById('audio-split-popover')?.hidden;
      const kitsCount = document.getElementById('sel-sound-kit')?.options?.length || 0;
      const hasHand60 = Boolean(document.getElementById('wheel-hand-group'));
      document.getElementById('btn-play-split-caret')?.click();
      return { wheelNodes, matrixRows, lessons, themes, sculpts, rtlDoc, wheelLtr, palOpen, palItems, palClosed, zenWorks: zenOn && zenOff, cbOn, deckCol, helpWorks: helpOpen && helpClosed, splitKitOk: splitOpen && kitsCount === 4 && hasHand60, cyclePopOk: cyclePopOpen && popRhyOpts >= 19 && cyclePopClosed };
    })()`
  });

  const v = res?.result?.result?.value || {};
  assert.equal(runtimeErrors.length, 0, 'Erros de runtime: ' + runtimeErrors.join('; '));
  assert.ok(v.wheelNodes >= 8, 'Roda 360 deve renderizar nos');
  assert.equal(v.matrixRows, 8, 'Drum Matrix deve renderizar 8 pistas');
  assert.equal(v.lessons, 8, 'Deve renderizar 8 licoes');
  assert.equal(v.themes, 16, 'Deve listar 16 temas');
  assert.equal(v.sculpts, 16, 'Deve listar 16 formas escultoricas');
  assert.equal(v.rtlDoc, true, 'Arabe deve ativar dir=rtl');
  assert.equal(v.wheelLtr, true, 'Roda 360 deve permanecer dir=ltr');
  assert.equal(v.palOpen && v.palItems >= 15 && v.palClosed, true, 'Paleta Cmd+K deve abrir, listar itens e fechar com Esc');
  assert.equal(v.zenWorks && v.cbOn && v.deckCol && v.helpWorks && v.splitKitOk && v.cyclePopOk, true, 'Onda P1 (Zen/Daltonismo/Deck/Ajuda) falhou: ' + JSON.stringify(v));
  console.log('  ✓ Desktop 1366×840: Roda 360°, 8 pistas, 16×16, Árabe RTL, ⌘K, Zen, Daltonismo, Deck & Modal ? OK');

  // Mobile 390×844 sem overflow horizontal
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await new Promise((r) => setTimeout(r, 250));
  const mob = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: '({ sw: document.documentElement.scrollWidth, vw: window.innerWidth })'
  });
  const mv = mob?.result?.result?.value || {};
  assert.ok(mv.sw <= mv.vw + 2, 'Overflow horizontal no Mobile: ' + JSON.stringify(mv));
  console.log('  ✓ Mobile 390×844: zero overflow horizontal OK');
  console.log('\n✅ Smoke Test E2E do Sayr Iqa Studio & DrumLab passou 100%!');
} finally {
  try { ws?.close(); } catch {}
  try { chrome.kill('SIGTERM'); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch {}
}
