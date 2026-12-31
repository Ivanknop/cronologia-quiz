// Solo atiende /api/*. Todo lo demás son archivos de public/, que Cloudflare entrega sin pasar por acá.
import { contar } from './uso.js';

export default {
  async fetch(pedido, env) {
    if (new URL(pedido.url).pathname === '/api/uso') return contar(pedido, env.BASE);
    return new Response('No encontrado', { status: 404 });
  },
};
