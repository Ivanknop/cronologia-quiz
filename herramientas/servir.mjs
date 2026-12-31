// Servidor estático mínimo para desarrollo: npm run dev
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const RAIZ = resolve(import.meta.dirname, '../public'), PUERTO = +process.env.PORT || 8080;
const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };

createServer(async (req, res) => {
  try {
    const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const archivo = resolve(join(RAIZ, ruta.endsWith('/') ? ruta + 'index.html' : ruta));
    if (!archivo.startsWith(RAIZ + sep)) throw new Error('fuera de public');
    const cuerpo = await readFile(archivo);
    res.writeHead(200, { 'content-type': (TIPOS[extname(archivo)] ?? 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' }).end(cuerpo);
  } catch { res.writeHead(404).end('No encontrado'); }
}).listen(PUERTO, () => console.log(`Juego en http://localhost:${PUERTO}`));
