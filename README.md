# Cronología universal

Juego web para ordenar hechos históricos en una línea del tiempo.

## Primera vez

Hace falta Docker, VS Code con la extensión Dev Containers, y Git.

1. Descomprimí la carpeta y creá el repositorio:

   ```bash
   cd cronologia-universal
   git init -b main
   git add .
   git commit -m "Primera versión de Cronología universal"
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

Para subirlo a GitHub desde el contenedor (crea un repositorio privado):

```bash
gh auth login
gh repo create cronologia-universal --private --source=. --push
```

## Validar las fechas

De los 444 hechos iniciales, 443 están en `verificado`: sus fechas se cotejaron con Wikipedia. Queda en `borrador` el 36 (Uruk), porque la fuente no fija el año. Los resúmenes no pasaron por ese cotejo completo.

Para los hechos nuevos:

1. `npm run cotejar -- 50` busca cada borrador en Wikidata y escribe `informes/cotejo.csv`. No modifica los hechos.
2. Sin el campo `wikidata`, el informe solo **propone candidatos**: que uno tenga la misma fecha no prueba que sea el mismo hecho.
3. Cuando el candidato es el correcto, se carga su Q en el campo `wikidata` del hecho. Desde ahí, el cotejo responde `coincide` o `DIFIERE`.
4. Lo confirmado pasa a `verificado`. Lo discutible pasa a `dudoso` y deja de aparecer en el juego.

Claude Code puede hacer los pasos 2 y 3 y dejarte solo las dudas.

## Publicar

Es un sitio estático: alcanza con subir la carpeta `public/` a cualquier hosting. `npm run empaquetar` arma además una versión en un solo archivo HTML.

Las reglas del juego y el formato de los datos están en [CLAUDE.md](CLAUDE.md).
