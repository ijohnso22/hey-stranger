// Turns `expo export -p web` output into a folder that works from any sub-path (relative URLs, only used assets).
import fs from 'node:fs';
import path from 'node:path';
const dist = 'dist', out = 'preview';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const jsDir = path.join(dist, '_expo/static/js/web');
const js = fs.readdirSync(jsDir).map((f) => ({ f, size: fs.statSync(path.join(jsDir, f)).size })).sort((a, b) => b.size - a.size);
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const used = new Set();
for (const { f } of js) {
  let code = fs.readFileSync(path.join(jsDir, f), 'utf8');
  code = code.replace(/"\/assets\/([^"]+)"/g, (_, p) => {
    const flat = p.replace(/[^A-Za-z0-9.]+/g, '_');
    used.add(JSON.stringify([p, flat]));
    return `"assets/${flat}"`;
  });
  fs.writeFileSync(path.join(out, f.replace(/^index-/, 'app-')), code);
  html = html.replace(`/_expo/static/js/web/${f}`, f.replace(/^index-/, 'app-'));
}
fs.mkdirSync(path.join(out, 'assets'));
const keep = /Newsreader_(400Regular|400Regular_Italic|500Medium)\.|Feather\.|assets\/icon\.|react-navigation/;
for (const u of used) {
  const [p, flat] = JSON.parse(u);
  if (keep.test(p) && fs.existsSync(path.join(dist, 'assets', p))) fs.copyFileSync(path.join(dist, 'assets', p), path.join(out, 'assets', flat));
}
html = html
  .replace('<link rel="icon" href="/favicon.ico"/>', '')
  .replace('httpEquiv="X-UA-Compatible"', 'http-equiv="X-UA-Compatible"')
  .replace('</title>', '</title>\n    <meta name="claude:search" content="Hey Stranger is a mobile app preview for staying in touch with friends and family. Pick how much free time you have and it suggests who to call, shows what you last talked about, and lets you log the conversation. Cream and red-orange phone-sized interface with sample contacts; a relationship reminder and personal CRM prototype." />');
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log(fs.readdirSync(out), fs.readdirSync(path.join(out, 'assets')));
