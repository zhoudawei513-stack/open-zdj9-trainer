import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const exportsDir = path.join(projectRoot, 'exports');
fs.mkdirSync(exportsDir, { recursive: true });

const outHtmlPath = path.join(exportsDir, 'open-zdj9-trainer-offline.html');

console.log('[1/3] Bundling Three.js + trainer modules into single IIFE script...');
const bundleRes = await esbuild.build({
  entryPoints: [path.join(projectRoot, 'src/main.js')],
  bundle: true,
  format: 'iife',
  target: ['chrome108', 'edge108'],
  minify: true,
  write: false
});
const jsCode = bundleRes.outputFiles[0].text;

console.log('[2/3] Inlining trainer.css and print.css...');
const trainerCss = fs.readFileSync(path.join(projectRoot, 'src/styles/trainer.css'), 'utf8');
const printCss = fs.readFileSync(path.join(projectRoot, 'src/styles/print.css'), 'utf8');

console.log('[3/3] Assembling standalone offline HTML...');
let html = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
html = html.replace(
  /<link\s+rel="stylesheet"\s+href="\.\/src\/styles\/trainer\.css"\s*\/?>/i,
  () => `<style>\n${trainerCss}\n</style>`
);
html = html.replace(
  /<link\s+rel="stylesheet"\s+href="\.\/src\/styles\/print\.css"\s*\/?>/i,
  () => `<style>\n${printCss}\n</style>`
);
html = html.replace(
  /<script\s+type="module"\s+src="\.\/src\/main\.js"\s*><\/script>/i,
  () => `<script>\n${jsCode}\n</script>`
);

fs.writeFileSync(outHtmlPath, html, 'utf8');
const kb = (fs.statSync(outHtmlPath).size / 1024).toFixed(1);
console.log(`Done! Offline bundle saved: ${outHtmlPath} (${kb} KB)`);
