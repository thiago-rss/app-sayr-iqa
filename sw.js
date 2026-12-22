const CACHE_NAME = 'sayr-iqa-v2.2.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './styles/iqa-drumlab.css',
  './styles/sayrInstrumentarium.css',
  './js/main.js',
  './js/ui/sayrTrailBanner.js',
  './js/core/themes.js',
  './js/core/sayrSyncBridge.js',
  './js/core/iqaI18n.js',
  './js/core/rhythmCatalog.js',
  './js/core/rhythmLessons.js',
  './js/core/mobileAudioGuard.js',
  './js/core/customCyclesStore.js',
  './js/core/onsetTelemetry.js',
  './js/core/rhythmSrsStore.js',
  './js/core/iqaSessionCodec.js',
  './js/core/iqaSetlistStore.js',
  './js/core/iqaExporters.js',
  './js/core/iqaWavExporter.js',
  './js/audio/worklets/sayrSynthWorklet.js',
  './js/audio/workletSynthBridge.js',
  './js/audio/sayrWasmWorkletBridge.js',
  './js/security/securityGuard.js',
  './js/audio/audioSignalChain.js',
  './js/audio/instrumentAudioRegistry.js',
  './js/audio/midiMpeBridge.js',
  './js/audio/drumLabEngine.js',
  './js/audio/workletOnsetBridge.js',
  './js/audio/worklets/onsetDetectorWorklet.js',
  './js/ui/rhythmWheel360View.js',
  './js/ui/drumMatrixView.js',
  './js/ui/quickCommandPalette.js',
  './js/ui/atelierBrandMedallion.js',
  './js/ui/atelierIcons.js',
  './js/ui/studioHelpModal.js',
  './js/core/sayrpackCodec.js',
  './js/core/bibliographyRegistry.js',
  './js/audio/fieldReportEngine.js',
  './js/core/sayrUrlCodec.js',
  './js/audio/worklets/masterClockWorklet.js',
  './js/audio/workletClockBridge.js',
  './js/audio/sayrDspEngine.js',
  './js/audio/takeLabEngine.js',
  './js/audio/polyCqtEngine.js',
  './js/ui/workbookExporter.js',
  './js/ui/termPopover.js',
  './js/ui/runtimeProfile.js'
];
self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(CORE_ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
