// Gera os ícones PNG do app a partir da logo "Impacto laranja" (BI/ZU, Bungee, branco sobre #FF5A1F).
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = join(root, 'assets', 'Bungee-Regular.ttf');
// cantos retos: o iOS arredonda sozinho
const svg = (pad = 0) => {
  const s = 160 - pad * 2, k = s / 160;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" fill="#FF5A1F"/>
  <g transform="translate(${pad} ${pad}) scale(${k})">
  <text x="80" y="76" text-anchor="middle" font-family="Bungee" font-size="54" textLength="96" lengthAdjust="spacingAndGlyphs" fill="#fff">BI</text>
  <text x="80" y="128" text-anchor="middle" font-family="Bungee" font-size="54" textLength="96" lengthAdjust="spacingAndGlyphs" fill="#fff">ZU</text></g></svg>`;
};
const out = [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['apple-touch-icon.png', 180, 0], ['icon-512-maskable.png', 512, 22]];
for (const [nome, w, pad] of out) {
  const r = new Resvg(svg(pad), { fitTo: { mode: 'width', value: w }, font: { fontFiles: [font], loadSystemFonts: false, defaultFontFamily: 'Bungee' } });
  writeFileSync(join(root, 'public', 'icons', nome), r.render().asPng());
  console.log('ok', nome);
}
