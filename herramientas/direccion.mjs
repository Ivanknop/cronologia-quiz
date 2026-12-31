// Escribe en index.html la dirección pública, que se define una sola vez en "homepage" de package.json
import { readFileSync, writeFileSync } from 'node:fs';
const { homepage } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (!/^https:\/\/[^/]+$/.test(homepage)) { console.error('homepage tiene que ser https://dominio, sin barra final'); process.exit(1); }
if (homepage.includes('tu-subdominio')) { console.error('Falta la dirección real: en "homepage" de package.json, cambiá tu-subdominio por tu subdominio de Cloudflare.'); process.exit(1); }
const pagina = new URL('../public/index.html', import.meta.url);
const poner = (html, prop, valor) => html.replace(new RegExp(`(property="${prop}" content=")[^"]*`), (_, a) => a + valor);
writeFileSync(pagina, poner(poner(readFileSync(pagina, 'utf8'), 'og:url', homepage + '/'), 'og:image', homepage + '/medios/compartir.jpg'));
console.log('Dirección pública: ' + homepage);
