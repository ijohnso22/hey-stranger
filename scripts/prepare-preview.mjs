// Turns `expo export -p web` output into `preview/`: a static, installable web app (PWA) that works from any
// sub-path (relative URLs, only the assets actually used, offline via a service worker).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const dist = 'dist', out = 'preview';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
const jsDir = path.join(dist, '_expo/static/js/web');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const used = new Set();
const files = ['index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
for (const f of fs.readdirSync(jsDir)) {
  let code = fs.readFileSync(path.join(jsDir, f), 'utf8');
  code = code.replace(/"\/assets\/([^"]+)"/g, (_, p) => {
    const flat = p.replace(/[^A-Za-z0-9.]+/g, '_');
    used.add(JSON.stringify([p, flat]));
    return `"assets/${flat}"`;
  });
  const name = f.replace(/^index-/, 'app-');
  fs.writeFileSync(path.join(out, name), code);
  files.push(name);
  html = html.replace(`/_expo/static/js/web/${f}`, name);
}
const keep = /Newsreader_(400Regular|400Regular_Italic|500Medium)\.|Feather\.|assets\/icon\.|react-navigation/;
for (const u of used) {
  const [p, flat] = JSON.parse(u);
  if (keep.test(p) && fs.existsSync(path.join(dist, 'assets', p))) {
    fs.copyFileSync(path.join(dist, 'assets', p), path.join(out, 'assets', flat));
    files.push(`assets/${flat}`);
  }
}
fs.mkdirSync(path.join(out, 'icons'));
for (const f of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) fs.copyFileSync(path.join('assets/web', f), path.join(out, 'icons', f));
fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Hey Stranger', short_name: 'Hey Stranger', description: 'Life gets busy. Stay connected.',
  start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
  background_color: '#FDF7E7', theme_color: '#FDF7E7',
  icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
}, null, 2));
html = html
  .replace('<link rel="icon" href="/favicon.ico"/>', '')
  .replace('httpEquiv="X-UA-Compatible"', 'http-equiv="X-UA-Compatible"')
  .replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"', 'content="width=device-width, initial-scale=1, viewport-fit=cover"')
  .replace('</title>', `</title>
    <meta name="claude:search" content="Hey Stranger is a mobile app for staying in touch with friends and family. Pick how much free time you have and it suggests who to call, shows what you last talked about, and lets you log the conversation. Cream and red-orange phone-sized interface; a relationship reminder and personal CRM." />
    <link rel="manifest" href="manifest.webmanifest" />
    <meta name="theme-color" content="#FDF7E7" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#1A1210" media="(prefers-color-scheme: dark)" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="Hey Stranger" />
    <link rel="apple-touch-icon" href="icons/apple-touch-icon.png" />
    <link rel="icon" type="image/png" href="icons/icon-192.png" />`)
  .replace('</body>', `  <script>if ('serviceWorker' in navigator && window.self === window.top) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });</script>\n</body>`);
fs.writeFileSync(path.join(out, 'index.html'), html);
// Service worker: precache the app shell so it opens with no connection; a new build gets a new cache name.
const hash = crypto.createHash('sha1');
for (const f of files) if (fs.existsSync(path.join(out, f))) hash.update(fs.readFileSync(path.join(out, f)));
fs.writeFileSync(path.join(out, 'sw.js'), `const CACHE = 'hey-stranger-${hash.digest('hex').slice(0, 10)}';
const FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const req = e.request.mode === 'navigate' ? './' : e.request;
  // Network first for the page itself so updates arrive; cache first for hashed assets.
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then((r) => { caches.open(CACHE).then((c) => c.put('./', r.clone())); return r; }).catch(() => caches.match('./')));
  else e.respondWith(caches.match(req).then((hit) => hit || fetch(e.request)));
});
`);
console.log(files.length + ' files + sw.js →', out);
