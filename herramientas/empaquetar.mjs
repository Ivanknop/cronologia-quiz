// Junta todo en dist/cronologia.html, un único archivo que se abre sin servidor.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const leer = p => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');

const hechos = JSON.parse(leer('datos/hechos.json')).filter(h => h.estado !== 'dudoso')
  .map(({ id, texto, anio, margen, region, categoria, lugar, resumen, fuente }) => JSON.stringify({ id, texto, anio, margen, region, categoria, lugar, resumen, fuente }).replaceAll('<', '\\u003c')).join(',\n');
const logica = leer('js/logica.js').replace(/^export /gm, '');
const juego = leer('js/juego.js').replace(/^import .* from '\.\/logica\.js';\n/m, '');
const estilos = leer('estilos.css').replace(/url\((medios\/[^)]+\.jpg)\)/g, (_, p) => `url(data:image/jpeg;base64,${readFileSync(new URL('../public/' + p, import.meta.url), 'base64')})`);
const html = leer('index.html')
  .replace('<link rel="stylesheet" href="estilos.css">', () => `<style>\n${estilos}</style>`)
  .replace('href="favicon.svg"', () => `href="data:image/svg+xml,${encodeURIComponent(leer('favicon.svg'))}"`)
  .replace('src="medios/musica.mp3"', () => `src="data:audio/mpeg;base64,${readFileSync(new URL('../public/medios/musica.mp3', import.meta.url), 'base64')}"`)
  .replace('<script type="module" src="js/juego.js"></script>', () => `<script>window.HECHOS_INCRUSTADOS=[\n${hechos}\n]</script>\n<script type="module">\n${logica}\n${juego}</script>`);
if (/src="(js|medios)\/|href="estilos|url\(medios|^import /m.test(html)) throw new Error('Quedó algo sin incrustar');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/cronologia.html', import.meta.url), html);
console.log(`dist/cronologia.html, ${Math.round(html.length / 1024)} KB`);
