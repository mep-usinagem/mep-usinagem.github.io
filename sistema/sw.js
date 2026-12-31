/* Guarda a tela do operador no tablet, para abrir mesmo sem internet. Não guarda dados nem toca no painel.
   O número muda sozinho com: node testes/versao.js (rode antes de publicar). */
const V = 'mep-op-10af5225de';
const F = ['operador.html', 'operador.js', 'operador.css', 'manifest.webmanifest', 'icones/maquinas-192.png', 'shared/config.js', 'shared/visual.js', 'shared/instalar.js', 'shared/nuvem.js', 'shared/entrada.js', 'shared/estilo.css'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('mep-op-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
