// Revisa el formato de hechos.json. No comprueba si las fechas son ciertas: eso es `npm run cotejar`.
import { readFileSync } from 'node:fs';
import { REGIONES, REPARTO, eraDe } from '../public/js/logica.js';

const CATEGORIAS = ['politica', 'guerra', 'economia', 'sociedad', 'cultura', 'ciencia'];
const ESTADOS = ['borrador', 'verificado', 'dudoso'];
const hechos = JSON.parse(readFileSync(new URL('../public/datos/hechos.json', import.meta.url), 'utf8'));
const esWikipedia = f => { try { const u = new URL(f); return u.protocol === 'https:' && /(^|\.)wikipedia\.org$/.test(u.hostname); } catch { return false; } };
let sinFuente = 0;
const errores = [], ids = new Set(), textos = new Set(), cuenta = {}, estados = {};

for (const h of hechos) {
  const mal = m => errores.push(`#${h.id} ${m}: ${h.texto}`);
  const t = String(h.texto ?? '').trim().toLowerCase();
  if (!Number.isInteger(h.id) || ids.has(h.id)) mal('id inválido o repetido');
  if (!t || textos.has(t)) mal('texto vacío o repetido');
  if (t.length > 90) mal('texto demasiado largo');
  if (!Number.isInteger(h.anio) || h.anio === 0 || h.anio < -3500 || h.anio > new Date().getFullYear()) mal('año fuera de rango');
  if (!Number.isInteger(h.margen) || h.margen < 0) mal('margen inválido');
  if (!REGIONES.includes(h.region)) mal('región desconocida');
  if (!CATEGORIAS.includes(h.categoria)) mal('categoría desconocida');
  if (!ESTADOS.includes(h.estado)) mal('estado desconocido');
  if (h.wikidata !== undefined && !/^Q\d+$/.test(h.wikidata)) mal('wikidata inválido');
  if (/\b\d{3,4}\b|\bsiglo\b/i.test(t)) mal('el texto delata la fecha');
  if (!String(h.lugar ?? '').trim()) mal('falta el lugar');
  const palabras = String(h.resumen ?? '').trim().split(/\s+/).filter(Boolean).length;
  if (!palabras || palabras > 50) mal(`resumen de ${palabras} palabras (van de 1 a 50)`);
  if (h.fuente !== undefined && !esWikipedia(h.fuente)) mal('la fuente no es una dirección https de wikipedia.org');
  if (h.estado === 'verificado' && !h.fuente) sinFuente++;
  ids.add(h.id); textos.add(t);
  estados[h.estado] = (estados[h.estado] || 0) + 1;
  if (h.estado !== 'dudoso') (cuenta[eraDe(h.anio)] ??= Object.fromEntries(REGIONES.map(r => [r, 0])))[h.region]++;
}
for (const [era, cupos] of Object.entries(REPARTO)) if (era !== 'toda')
  cupos[20].forEach((c, i) => { if ((cuenta[era]?.[REGIONES[i]] ?? 0) < c) errores.push(`Faltan hechos de ${REGIONES[i]} en ${era}`); });

console.table(cuenta);
console.log(`${hechos.length} hechos`, estados);
if (errores.length) { console.error(errores.join('\n')); process.exit(1); }
if (sinFuente) console.log(`Aviso: ${sinFuente} hechos verificados sin fuente`);
const { homepage } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (/tu-subdominio/.test(homepage)) console.log('Aviso: falta poner la dirección real en "homepage" de package.json');
console.log('Formato correcto');
