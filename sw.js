const CACHE_NAME = 'sayr-iqa-v2.1.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './styles/iqa-drumlab.css',
  './js/main.js',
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
  './js/ui/studioHelpModal.js'
];
self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(CORE_ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (ev) => {
  if (ev.request.method !== 'GET') return;
  ev.respondWith(caches.match(ev.request).then((hit) => hit || fetch(ev.request)));
});
