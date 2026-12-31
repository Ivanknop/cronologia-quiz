# Cronología Quiz

Juego web para ordenar hechos históricos en una línea del tiempo.

## Primera vez

Hace falta Docker, VS Code con la extensión Dev Containers, y Git.

1. Cloná el repositorio:

   ```bash
   git clone git@github.com:Ivanknop/cronologia-quiz.git
   ```

2. Abrí la carpeta en VS Code y elegí **Dev Containers: Reopen in Container**. La primera vez tarda, porque baja la imagen. Al final corre solo la validación y las pruebas.
3. En la terminal del contenedor, iniciá Claude Code e ingresá a tu cuenta:

   ```bash
   claude
   ```

   La sesión queda en un volumen de Docker, así que no se pierde al reconstruir el contenedor.
4. En otra terminal, levantá el juego y abrí http://localhost:8080:

   ```bash
   npm run dev
   ```

## Validar las fechas

De los 944 hechos, 443 están en `verificado`: sus fechas se cotejaron con Wikipedia. Los otros 501 están en `borrador`: el 36 (Uruk), porque la fuente no fija el año, y del 445 al 944, agregados después, con un artículo de Wikipedia que respalda la fecha pero sin revisión de Iván. Los resúmenes no pasaron por ese cotejo completo.

Para los hechos nuevos:

1. `npm run cotejar -- 50` busca cada borrador en Wikidata y escribe `informes/cotejo.csv`. No modifica los hechos.
2. Sin el campo `wikidata`, el informe solo **propone candidatos**: que uno tenga la misma fecha no prueba que sea el mismo hecho.
3. Cuando el candidato es el correcto, se carga su Q en el campo `wikidata` del hecho. Desde ahí, el cotejo responde `coincide` o `DIFIERE`.
4. Lo confirmado pasa a `verificado`. Lo discutible pasa a `dudoso` y deja de aparecer en el juego.

Claude Code puede hacer los pasos 2 y 3 y dejarte solo las dudas.

La dirección del artículo que respalda cada fecha va en el campo `fuente`. `npm run validar` avisa cuántos verificados todavía no la tienen.

## Publicar

El juego se publica como sitio estático en Cloudflare Workers.

1. La primera vez, ingresá a tu cuenta: `npx wrangler@4 login`.
2. Poné tu dirección en `homepage`, en `package.json`, sin barra final. Es `https://cronologia-quiz.TU-SUBDOMINIO.workers.dev`; el subdominio figura en el panel de Cloudflare, en Workers.
3. Corré `npm run publicar`: copia la dirección a `index.html` para la vista previa al compartir, valida, prueba y publica. Si `homepage` todavía dice `tu-subdominio`, se detiene y avisa.

### Registro de uso

Se guardan sumas por día en una base D1 de tu cuenta de Cloudflare. Se crea una sola vez:

```bash
npx wrangler@4 d1 create cronologia
```

Copiá el `database_id` que muestra en `wrangler.jsonc`, sin aceptar que lo agregue solo, y creá la tabla:

```bash
npx wrangler@4 d1 migrations apply cronologia --remote
```

`npm run uso` muestra los números:

- **personas nuevas**: navegadores que entraron por primera vez. Quien juega en el celular y en la computadora cuenta dos veces.
- **visitas**: navegadores que entraron cada día.
- **partidas** y **terminadas**.

La base no depende de la dirección: al cambiar de dominio sigue sumando, y cada dirección se ve por separado.

### Pasar a cronologia.knopgames.com.ar

1. El dominio `knopgames.com.ar` tiene que estar activo en la misma cuenta de Cloudflare.
2. En `wrangler.jsonc`, descomentá la línea `routes`.
3. Cambiá `homepage` por `https://cronologia.knopgames.com.ar` y corré `npm run publicar`.

Los récords se guardan en el navegador y quedan atados a la dirección: al cambiarla, cada jugador empieza de cero.

### En un solo archivo

`npm run empaquetar` arma `dist/cronologia.html`, que se abre sin servidor.

## Créditos

- Fondos generados con Gemini.
- Música original.

Las reglas del juego y el formato de los datos están en [CLAUDE.md](CLAUDE.md).
