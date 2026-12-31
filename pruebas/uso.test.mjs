import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contar, diaArgentino } from '../servidor/uso.js';

const base = () => { const filas = []; return { filas, prepare: () => ({ bind: (...v) => ({ run: async () => { filas.push(v); } }) }) }; };
const pedido = (body, o = {}) => new Request('https://x.org/api/uso', { method: 'POST', body, headers: { origin: 'https://x.org' }, ...o });

test('cuenta un evento conocido en el día argentino', async () => {
  const b = base(), r = await contar(pedido('visita'), b, new Date('2027-01-01T01:30:00Z'));
  assert.equal(r.status, 204);
  assert.deepEqual(b.filas, [['2026-12-31', 'x.org', 'visita']]);
  assert.equal(diaArgentino(new Date('2027-01-01T03:00:00Z')), '2027-01-01');
});
test('rechaza lo que no corresponde', async () => {
  const b = base();
  assert.equal((await contar(pedido('otra cosa'), b)).status, 400);
  assert.equal((await contar(pedido('visita', { headers: { origin: 'https://otro.org' } }), b)).status, 403);
  assert.equal((await contar(pedido('visita', { headers: {} }), b)).status, 403);
  assert.equal((await contar(new Request('https://x.org/api/uso'), b)).status, 405);
  assert.equal(b.filas.length, 0);
});
test('si la base falla, responde sin romperse', async () => {
  assert.equal((await contar(pedido('inicio'), { prepare() { throw new Error(); } })).status, 503);
});
test('la base de datos está configurada', () => {
  assert.doesNotMatch(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'), /PEGAR_ID/, 'falta el database_id en wrangler.jsonc');
});
