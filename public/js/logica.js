// Reglas del juego, sin nada de pantalla. Se prueban con `npm test`.

// nombre, aclaración y, si el nombre es largo, uno corto para la barra
export const EPOCAS = {
  toda: ['Desde las primeras ciudades hasta hoy', 'toda la historia', 'Toda la historia'],
  antigua: ['Edad Antigua', 'hasta 476'],
  media: ['Edad Media', '476 a 1492'],
  moderna: ['Edad Moderna', '1492 a 1789'],
  contemporanea: ['Edad Contemporánea', '1789 a hoy'],
};
export const CANTIDADES = [5, 10, 15, 20];
export const REGIONES = ['AR', 'LATAM', 'EU_NA', 'RESTO'];

// Reparto por región [AR, LATAM, EU_NA, RESTO] según época y cantidad
export const REPARTO = {
  toda: { 5: [1, 1, 2, 1], 10: [2, 2, 4, 2], 15: [3, 3, 6, 3], 20: [4, 4, 8, 4] },
  antigua: { 5: [0, 1, 2, 2], 10: [0, 1, 5, 4], 15: [0, 2, 7, 6], 20: [0, 2, 10, 8] },
  media: { 5: [0, 1, 2, 2], 10: [0, 2, 4, 4], 15: [0, 3, 6, 6], 20: [0, 4, 8, 8] },
  moderna: { 5: [1, 1, 2, 1], 10: [1, 3, 4, 2], 15: [2, 4, 6, 3], 20: [2, 6, 8, 4] },
  contemporanea: { 5: [1, 1, 2, 1], 10: [2, 2, 4, 2], 15: [3, 3, 6, 3], 20: [4, 4, 8, 4] },
};

export const PENA = 10; // segundos que suma cada pista
export const COSTO_PISTA = 50; // puntos que resta cada pista
export const PERFECTO = 500; // extra por acertar todo en el primer análisis
export const BASE = 600; // puntos por tiempo al empezar
export const PIERDE = 5; // puntos que se van con cada segundo

export const eraDe = a => (a <= 476 ? 'antigua' : a < 1492 ? 'media' : a < 1789 ? 'moderna' : 'contemporanea');
export const fecha = h => (h.margen ? 'c. ' : '') + Math.abs(h.anio) + (h.anio < 0 ? ' a. C.' : '');
export const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
export const romano = n => {
  let r = '';
  for (const [v, s] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { r += s; n -= v; }
  return r;
};

const azar = n => Math.floor(Math.random() * n);
export const mezclar = v => {
  for (let i = v.length - 1; i > 0; i--) { const j = azar(i + 1); [v[i], v[j]] = [v[j], v[i]]; }
  return v;
};

// ---- Sorteo ----

// Dos hechos no pueden salir juntos si no hay un orden indiscutible entre ellos
export const choca = (a, b) => a.anio === b.anio || Math.abs(a.anio - b.anio) <= a.margen + b.margen;

function intento(hechos, vistos, epoca, n, soloNuevos) {
  const elegidos = [], tope = Math.ceil(n * 0.3), siglos = {};
  const siglo = h => Math.floor(h.anio / 100);
  const lugares = mezclar(REPARTO[epoca][n].flatMap((c, i) => Array(c).fill(REGIONES[i])));
  for (const region of lugares) {
    let c = hechos.filter(h => h.region === region
      && (epoca === 'toda' || eraDe(h.anio) === epoca)
      && (!soloNuevos || !vistos.has(h.id))
      && !elegidos.some(x => choca(x, h)));
    if (epoca === 'toda') { // sortea primero la época, para que no todo caiga en los siglos XIX y XX
      c = c.filter(h => (siglos[siglo(h)] || 0) < tope);
      const eras = [...new Set(c.map(h => eraDe(h.anio)))], era = eras[azar(eras.length)];
      c = c.filter(h => eraDe(h.anio) === era);
    }
    if (!c.length) return null;
    const h = c[azar(c.length)];
    siglos[siglo(h)] = (siglos[siglo(h)] || 0) + 1;
    elegidos.push(h);
  }
  return elegidos;
}

// Devuelve n hechos desordenados y los anota en `vistos` (Set de ids)
export function sortear(hechos, vistos, epoca, n) {
  let r = null;
  for (let i = 0; i < 60 && !r; i++) r = intento(hechos, vistos, epoca, n, true);
  if (!r) { // se agotaron los no vistos de esta época: vuelven a la bolsa
    for (const h of hechos) if (epoca === 'toda' || eraDe(h.anio) === epoca) vistos.delete(h.id);
    for (let i = 0; i < 500 && !r; i++) r = intento(hechos, vistos, epoca, n, false);
  }
  if (!r) throw new Error(`No alcanzan los hechos para ${epoca} con ${n}`);
  r.forEach(h => vistos.add(h.id));
  do mezclar(r); while (pares(r) > 0.7);
  return r;
}

// ---- Evaluación (reciben la lista de hechos en el orden del jugador) ----

export const correcto = hs => [...hs].sort((a, b) => a.anio - b.anio);
export const aciertos = hs => { const c = correcto(hs); return hs.map((h, i) => h === c[i]); };

// Proporción de pares bien ordenados entre sí
export function pares(hs) {
  let ok = 0, total = 0;
  for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { total++; if (hs[i].anio < hs[j].anio) ok++; }
  return ok / total;
}

// Lo que vale un hecho según cuándo quedó en su lugar: en el primer análisis, después, o después de usar una pista
export const valorDe = (intento, pistas) => (!intento ? 100 : !pistas ? 75 : 50);

// `valores` es {id: puntos} de los hechos acertados. El tiempo ya incluye los segundos de las pistas.
// Los puntos por tiempo se cobran en proporción a los aciertos: si no, convendría analizar al azar y rápido.
// Cada pista descuenta además un monto fijo, porque cuando el tiempo llega a 0 los segundos ya no cuestan nada
export function puntuar(hs, segundos, valores, pistas = 0) {
  const exactos = aciertos(hs).filter(Boolean).length;
  const orden = hs.reduce((t, h) => t + (valores[h.id] ?? 0), 0);
  const rapidez = Math.round(Math.max(0, BASE - PIERDE * Math.floor(segundos)) * exactos / hs.length);
  const extra = hs.every(h => valores[h.id] === valorDe(0, 0)) ? PERFECTO : 0;
  const descuento = pistas * COSTO_PISTA;
  return { pares: pares(hs), exactos, orden, rapidez, extra, descuento, total: Math.max(0, orden + rapidez + extra - descuento) };
}

// Dirección para compartir. Vacía, se usa la de la página donde se está jugando
export const ENLACE = '';

// `primeros`: cuántos acertó en el primer análisis
export function textoCompartir({ primeros, n, segundos, pistas = 0, enlace = '' }) {
  const ayuda = pistas ? ` con ${pistas} ${pistas === 1 ? 'pista' : 'pistas'}` : '';
  return `Cronología Quiz: acerté ${primeros} de ${n} al primer intento ${primeros === n ? '' : 'y terminé '}en ${mmss(segundos)}${ayuda}. ¿Podés superarme?`
    + (enlace && ' Jugá acá: ' + enlace);
}

// ---- Ámbito: el color de la ficha ----
export const AMBITOS = { mundo: 'Mundo', latam: 'Latinoamérica', ar: 'Argentina' };
export const ambito = region => (region === 'AR' ? 'ar' : region === 'LATAM' ? 'latam' : 'mundo');
