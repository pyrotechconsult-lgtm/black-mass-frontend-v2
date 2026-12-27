// Bundles src/ into dist/.  API_BASE_URL is a PUBLIC build-time setting: never put secrets here.
import { build, context } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { apiBase } from './src/config-util.js';

const serve = process.argv.includes('--serve');
const api = apiBase(process.env.API_BASE_URL || 'http://localhost:8000');
const opts = {
  entryPoints: { app: 'src/main.js', style: 'styles/main.css' }, bundle: true, minify: !serve, sourcemap: serve, format: 'esm', target: 'es2022', outdir: 'dist/assets',
  loader: { '.woff2': 'file', '.woff': 'file' }, define: { __API_BASE__: JSON.stringify(api), __APP_VERSION__: JSON.stringify('1.0.0') }, logLevel: 'info', legalComments: 'linked',
};
await rm('dist', { recursive: true, force: true }); await mkdir('dist', { recursive: true });
let html = await readFile('index.html', 'utf8');
const v = Date.now().toString(36);
html = html.replace('%STYLE%', `assets/style.css?v=${v}`).replace('%APP%', `assets/app.js?v=${v}`);
await writeFile('dist/index.html', html); await cp('public', 'dist', { recursive: true });
if (serve) { const c = await context(opts); await c.watch(); const s = await c.serve({ servedir: 'dist', port: 5173 }); console.log(`http://localhost:${s.port}  (API ${api})`); }
else { await build(opts); console.log(`Built dist/ for API ${api}`); }
