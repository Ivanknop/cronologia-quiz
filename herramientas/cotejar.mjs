// Coteja las fechas con Wikidata y escribe informes/cotejo.csv. Nunca modifica hechos.json.
//   npm run cotejar            -> primeros 50 borradores
//   npm run cotejar -- 200     -> primeros 200
//   npm run cotejar -- todos
// Con `wikidata` cargado en el hecho, compara contra esa entidad. Sin él, solo propone candidatos para revisar.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fechasDe } from './wikidata.mjs';

const arg = process.argv[2] ?? '50', limite = arg === 'todos' ? Infinity : +arg;
if (!(limite > 0)) { console.error('Uso: npm run cotejar -- [cantidad|todos]'); process.exit(1); }
const hechos = JSON.parse(readFileSync(new URL('../public/datos/hechos.json', import.meta.url), 'utf8'));
const pausa = ms => new Promise(r => setTimeout(r, ms));

async function api(params, intentos = 3) {
  const url = 'https://www.wikidata.org/w/api.php?' + new URLSearchParams({ format: 'json', maxlag: '5', ...params });
  for (let i = 1; ; i++) {
    const r = await fetch(url, { headers: { 'user-agent': 'cronologia-universal/0.1 (juego educativo; cotejo de fechas)' } });
    const d = r.ok ? await r.json() : null;
    if (d && !d.error) return d;
    if (i >= intentos) throw new Error(d?.error?.info ?? 'HTTP ' + r.status);
    await pausa(3000 * i);
  }
}
async function buscar(texto) {
  const d = await api({ action: 'query', list: 'search', srsearch: texto, srlimit: '5' });
  return d.query.search.map(x => x.title).filter(t => /^Q\d+$/.test(t));
}

const filas = [['id', 'resultado', 'anio', 'margen', 'texto', 'wikidata']], total = {};
for (const h of hechos.filter(h => h.estado === 'borrador').slice(0, limite)) {
  let resultado, detalle = '';
  try {
    const qs = h.wikidata ? [h.wikidata] : await buscar(h.texto);
    const ent = qs.length ? (await api({ action: 'wbgetentities', ids: qs.join('|'), props: 'claims|labels', languages: 'es|en' })).entities : {};
    const lista = Object.entries(ent).map(([q, e]) => ({ q, nombre: (e.labels?.es ?? e.labels?.en)?.value ?? '', fechas: fechasDe(e) }));
    const cerca = lista.some(e => e.fechas.some(f => Math.abs(f.anio - h.anio) <= h.margen));
    const hay = lista.some(e => e.fechas.length);
    resultado = h.wikidata ? (cerca ? 'coincide' : hay ? 'DIFIERE' : 'sin fecha') : cerca ? 'candidato con la misma fecha' : lista.length ? 'candidatos sin coincidencia' : 'sin candidatos';
    detalle = lista.map(e => `${e.q} ${e.nombre} [${e.fechas.map(f => `${f.nombre} ${f.anio}`).join(', ')}]`).join(' / ');
  } catch (e) { resultado = 'error'; detalle = e.message; }
  total[resultado] = (total[resultado] || 0) + 1;
  filas.push([h.id, resultado, h.anio, h.margen, h.texto, detalle]);
  process.stdout.write(`\r${filas.length - 1} cotejados`);
  await pausa(150);
}
mkdirSync(new URL('../informes/', import.meta.url), { recursive: true });
writeFileSync(new URL('../informes/cotejo.csv', import.meta.url), '\ufeff' + filas.map(f => f.map(c => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n'));
console.log('\n', total, '\nDetalle en informes/cotejo.csv');
