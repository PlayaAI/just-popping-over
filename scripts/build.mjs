// Bundles the client into one self-contained HTML file, plus the Node server. No dev server, no magic.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
mkdirSync('dist/tests', { recursive: true });
const tests = process.argv.includes('--tests');
const node = { bundle: true, platform: 'node', format: 'esm', target: 'node20', packages: 'external', logLevel: 'warning' };
if (existsSync('src/client/main.ts')) {
  const r = await build({ entryPoints: ['src/client/main.ts'], bundle: true, format: 'iife', target: 'es2022', minify: true, write: false, legalComments: 'none', logLevel: 'warning' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const font = (w) => readFileSync(`node_modules/@fontsource/pixelify-sans/files/pixelify-sans-latin-${w}-normal.woff2`).toString('base64');
  const css = readFileSync('src/client/style.css', 'utf8').replace('FONT400', () => font(400)).replace('FONT600', () => font(600));
  const html = readFileSync('src/client/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
  writeFileSync('dist/index.html', html);
  console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
  // The guest version is the same page with its edition written on it, so a fix to one reaches both.
  const swap = (h, a, b) => { if (!h.includes(a)) throw new Error('index.html no longer contains ' + a); return h.replace(a, () => b); };
  let guest = swap(html, '<html lang="en">', '<html lang="en" data-edition="guest">');
  guest = swap(guest, '<title>Just popping over to 9:00</title>', '<title>Just popping over to 9:00: She Has a Mind Now</title>');
  guest = guest.replace(/<meta name="claude:search"[^>]*>/, () => '<meta name="claude:search" content="A second version of Just popping over to 9:00, built on the Burner AI Constitution working draft. The octopus has a mind, you answer for her by name, her eye shuts where people keep no records, and her show can only use what people agreed to.">');
  writeFileSync('dist/guest.html', guest);
  writeFileSync('dist/versions.html', readFileSync('src/client/versions.html', 'utf8').replace('FONT400', () => font(400)).replace('FONT600', () => font(600)).replace(/PIC:([\w-]+)/g, (_, n) => 'data:image/webp;base64,' + readFileSync(`src/client/pics/${n}.webp`).toString('base64')));
}
// ws is bundled so the built server runs with plain Node and no npm install.
if (existsSync('src/server/index.ts')) await build({ ...node, packages: 'bundle', external: ['bufferutil', 'utf-8-validate'], banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" }, entryPoints: ['src/server/index.ts'], outfile: 'dist/server.js' });
if (tests) for (const t of ['sim', 'guest', 'net', 'story', 'browser']) if (existsSync(`tests/${t}.ts`)) await build({ ...node, entryPoints: [`tests/${t}.ts`], outfile: `dist/tests/${t}.js` });

if (tests) await build({ entryPoints: ['tests/tour.ts'], bundle: true, format: 'iife', outfile: 'dist/tests/tour.js', logLevel: 'warning' });
