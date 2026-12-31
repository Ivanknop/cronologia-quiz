// Cuenta visitas y partidas. Guarda solo sumas por día: nada que identifique a quien juega.
export const EVENTOS = ['nueva', 'visita', 'inicio', 'final'];

const formato = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' });
export const diaArgentino = fecha => formato.format(fecha); // "2026-12-31"

export async function contar(pedido, base, ahora = new Date()) {
  const { hostname, host } = new URL(pedido.url);
  if (pedido.method !== 'POST') return new Response(null, { status: 405 });
  // Solo cuenta lo que manda la propia página
  let origen; try { origen = new URL(pedido.headers.get('origin')).host; } catch { origen = null; }
  if (origen !== host) return new Response(null, { status: 403 });
  if (Number(pedido.headers.get('content-length')) > 20) return new Response(null, { status: 413 });
  const evento = (await pedido.text()).trim();
  if (!EVENTOS.includes(evento)) return new Response(null, { status: 400 });
  try {
    await base.prepare('INSERT INTO uso (dia, sitio, evento, cantidad) VALUES (?, ?, ?, 1) ON CONFLICT (dia, sitio, evento) DO UPDATE SET cantidad = cantidad + 1')
      .bind(diaArgentino(ahora), hostname, evento).run();
  } catch { return new Response(null, { status: 503 }); } // el juego sigue igual
  return new Response(null, { status: 204 });
}
