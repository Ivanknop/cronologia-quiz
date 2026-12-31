import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CANTIDADES, REGIONES, REPARTO, aciertos, choca, correcto, eraDe, fecha, pares, puntuar, sortear, textoCompartir, valorDe } from '../public/js/logica.js';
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
  assert.deepEqual(puntuar(bien, 0, todos(100)), { pares: 1, exactos: 10, orden: 1000, rapidez: 600 });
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
test('textos', () => {
  assert.equal(fecha({ anio: -2560, margen: 30 }), 'c. 2560 a. C.');
  assert.equal(textoCompartir(8, 10, 92), 'Cronología Quiz: acerté 8 de 10 en 1:32. ¿Podés superarme?');
  assert.equal(textoCompartir(8, 10, 92, 'https://x.org/'), 'Cronología Quiz: acerté 8 de 10 en 1:32. ¿Podés superarme? Jugá acá: https://x.org/');
});
test('fechas de Wikidata', () => {
  assert.equal(anioDe({ time: '+1816-07-09T00:00:00Z', precision: 11 }), 1816);
  assert.equal(anioDe({ time: '-0044-03-15T00:00:00Z', precision: 11 }), -44);
  assert.equal(anioDe({ time: '+1500-00-00T00:00:00Z', precision: 7 }), null);
});
