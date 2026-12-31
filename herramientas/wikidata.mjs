// Lectura de fechas de Wikidata, separada para poder probarla sin red.
export const PROPIEDADES = { P585: 'fecha', P580: 'inicio', P571: 'fundación', P577: 'publicación', P1619: 'inauguración', P575: 'descubrimiento', P582: 'fin', P569: 'nacimiento', P570: 'muerte' };

// "+1816-07-09T00:00:00Z" -> 1816 ; "-0044-03-15T00:00:00Z" -> -44. Precisión 9 = año; menos que eso no sirve para cotejar
export function anioDe(valor) {
  if (!valor || valor.precision < 9) return null;
  const m = /^([+-])0*(\d+)-/.exec(valor.time);
  return m ? (m[1] === '-' ? -1 : 1) * m[2] : null;
}

export function fechasDe(entidad) {
  const r = [];
  for (const [p, nombre] of Object.entries(PROPIEDADES)) for (const c of entidad.claims?.[p] ?? []) {
    const anio = c.rank === 'deprecated' ? null : anioDe(c.mainsnak?.datavalue?.value);
    if (anio !== null) r.push({ nombre, anio });
  }
  return r;
}
