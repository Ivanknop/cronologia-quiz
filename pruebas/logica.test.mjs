import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AMBITOS, CANTIDADES, REGIONES, REPARTO, aciertos, ambito, choca, correcto, eraDe, fecha, pares, puntuar, sortear, textoCompartir, valorDe } from '../public/js/logica.js';
import { anioDe } from '../herramientas/wikidata.mjs';

const hechos = JSON.parse(readFileSync(new URL('../public/datos/hechos.json', import.meta.url), 'utf8'));

test('cada reparto suma la cantidad pedida', () => {
  for (const cupos of Object.values(REPARTO)) for (const n of CANTIDADES) assert.equal(cupos[n].reduce((a, b) => a + b), n);
});
test('el sorteo respeta región y época, y nunca junta fechas en disputa', () => {
  for (const epoca of Object.keys(REPARTO)) for (const n of CANTIDADES) {
    const vistos = new Set();
    for (let k = 0; k < 30; k++) {
      const r = sortear(hechos, vistos, epoca, n);
      assert.deepEqual(REGIONES.map(g => r.filter(h => h.region === g).length), REPARTO[epoca][n]);
      if (epoca !== 'toda') assert.ok(r.every(h => eraDe(h.anio) === epoca));
      r.forEach((a, i) => r.slice(i + 1).forEach(b => assert.ok(!choca(a, b), `${a.texto} / ${b.texto}`)));
    }
  }
});
test('no repite hechos mientras queden nuevos', () => {
  const vistos = new Set();
  sortear(hechos, vistos, 'contemporanea', 10); sortear(hechos, vistos, 'contemporanea', 10);
  assert.equal(vistos.size, 20);
});
test('puntaje', () => {
  const bien = correcto(sortear(hechos, new Set(), 'toda', 10));
  const todos = v => Object.fromEntries(bien.map(h => [h.id, v]));
  assert.deepEqual(puntuar(bien, 0, todos(100)), { pares: 1, exactos: 10, orden: 1000, rapidez: 600, extra: 500, descuento: 0, total: 2100 });
  assert.equal(puntuar(bien, 20.9, todos(100)).rapidez, 500);
  assert.equal(puntuar(bien, 9999, todos(75)).rapidez, 0);
  assert.equal(puntuar(bien, 0, todos(75)).orden, 750);
  assert.equal(puntuar([...bien].reverse(), 0, {}).orden, 0);
  assert.equal(puntuar([...bien].reverse(), 0, {}).rapidez, 0); // sin aciertos, la rapidez no paga
  assert.equal(puntuar([bien[1], bien[0], ...bien.slice(2)], 20, {}).rapidez, 400); // 8 de 10
  assert.deepEqual([valorDe(0, 0), valorDe(1, 0), valorDe(1, 1)], [100, 75, 50]);
  const uno = [...bien.slice(1), bien[0]]; // un solo hecho corrido: ninguno exacto, pero casi todo en orden
  assert.equal(aciertos(uno).filter(Boolean).length, 0);
  assert.equal(pares(uno), 36 / 45);
});
test('las pistas siempre cuestan', () => {
  const hs = correcto(sortear(hechos, new Set(), 'toda', 10)), val = Object.fromEntries(hs.map((h, i) => [h.id, i < 5 ? 100 : 50]));
  assert.deepEqual(puntuar(hs, 40, val, 0), puntuar(hs, 40, val));
  assert.equal(puntuar(hs, 40, val).total, 750 + 400);
  const sin = puntuar(hs, 130, val, 0).total;
  assert.equal(puntuar(hs, 150, val, 2).total, sin - 100); // el tiempo ya estaba en 0
  assert.equal(puntuar([...hs].reverse(), 300, {}, 4).total, 0);
});
test('el extra es solo por acertar todo en el primer análisis', () => {
  const hs = correcto(sortear(hechos, new Set(), 'toda', 10)), val = Object.fromEntries(hs.map(h => [h.id, 100]));
  assert.equal(puntuar(hs, 0, val).extra, 500);
  assert.equal(puntuar(hs, 0, { ...val, [hs[0].id]: 75 }).extra, 0);
  assert.equal(puntuar(hs, 0, { [hs[0].id]: 100 }).extra, 0);
});
test('ámbito', () => {
  assert.deepEqual(REGIONES.map(ambito), ['ar', 'latam', 'mundo', 'mundo']);
  assert.ok(REGIONES.every(r => AMBITOS[ambito(r)]));
});
test('la página usa la dirección de package.json', () => {
  const { homepage } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(`property="og:url" content="${homepage}/"`) && html.includes(`property="og:image" content="${homepage}/medios/compartir.jpg"`), 'corré npm run direccion');
});
test('textos', () => {
  assert.equal(fecha({ anio: -2560, margen: 30 }), 'c. 2560 a. C.');
  const r = { primeros: 7, n: 10, segundos: 92 };
  assert.equal(textoCompartir(r), 'Cronología Quiz: acerté 7 de 10 al primer intento y terminé en 1:32. ¿Podés superarme?');
  assert.equal(textoCompartir({ ...r, pistas: 2 }), 'Cronología Quiz: acerté 7 de 10 al primer intento y terminé en 1:32 con 2 pistas. ¿Podés superarme?');
  assert.equal(textoCompartir({ ...r, pistas: 1 }), 'Cronología Quiz: acerté 7 de 10 al primer intento y terminé en 1:32 con 1 pista. ¿Podés superarme?');
  assert.equal(textoCompartir({ primeros: 10, n: 10, segundos: 58 }), 'Cronología Quiz: acerté 10 de 10 al primer intento en 0:58. ¿Podés superarme?');
  assert.ok(textoCompartir({ ...r, enlace: 'https://x.org/' }).endsWith('¿Podés superarme? Jugá acá: https://x.org/'));
});
test('fechas de Wikidata', () => {
  assert.equal(anioDe({ time: '+1816-07-09T00:00:00Z', precision: 11 }), 1816);
  assert.equal(anioDe({ time: '-0044-03-15T00:00:00Z', precision: 11 }), -44);
  assert.equal(anioDe({ time: '+1500-00-00T00:00:00Z', precision: 7 }), null);
});
