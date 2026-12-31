// Muestra cuánta gente usa el juego: npm run uso   (o npm run uso -- --local, con la base de prueba)
import { spawnSync } from 'node:child_process';
const donde = process.argv.includes('--local') ? '--local' : '--remote';
const suma = (e, n) => `SUM(CASE WHEN evento='${e}' THEN cantidad ELSE 0 END) AS "${n}"`;
const columnas = [suma('nueva', 'personas nuevas'), suma('visita', 'visitas'), suma('inicio', 'partidas'), suma('final', 'terminadas')].join(', ');
function consultar(sql) {
  const r = spawnSync('npx', ['wrangler@4', 'd1', 'execute', 'cronologia', donde, '--json', '--command', sql], { encoding: 'utf8', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } });
  try { return JSON.parse(r.stdout.slice(r.stdout.indexOf('[')))[0].results; } catch { console.error(r.stderr || r.stdout); process.exit(1); }
}
console.log('Total por dirección'); console.table(consultar(`SELECT sitio, MIN(dia) AS desde, ${columnas} FROM uso GROUP BY sitio ORDER BY desde`));
console.log('Últimos 30 días'); console.table(consultar(`SELECT dia, ${columnas} FROM uso GROUP BY dia ORDER BY dia DESC LIMIT 30`));
