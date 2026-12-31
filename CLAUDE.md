# Cronología Quiz

Juego web en español: se arrastran hechos históricos hasta dejarlos en orden cronológico. Es estático, sin dependencias y sin paso de compilación. Lo único que corre en el servidor es el contador de uso.

## Comandos

- `npm run dev`: juego en http://localhost:8080
- `npm run validar`: formato de los hechos y cantidad por época y región
- `npm test`: reglas del juego
- `npm run cotejar -- 50`: compara borradores con Wikidata y escribe `informes/cotejo.csv`
- `npm run empaquetar`: todo en un único HTML, en `dist/`
- `npm run direccion`: copia a `index.html` la dirección pública de `homepage` (`package.json`)
- `npm run uso`: personas, visitas y partidas registradas en Cloudflare. Pide haber hecho `npx wrangler@4 login`
- `npm run publicar`: copia la dirección, valida, prueba y publica en Cloudflare; se detiene si `homepage` es la provisoria. Lo corre Iván

Después de tocar datos, corré `validar`. Después de tocar reglas, `npm test`.

## Dónde está cada cosa

- `public/datos/hechos.json`: los hechos, uno por línea para que el diff se lea bien. Mantené ese formato.
- `public/js/logica.js`: sorteo, repartos y puntaje. Sin acceso a la pantalla.
- `public/js/juego.js`: pantalla, arrastre y compartir.
- `public/medios/`: fondos, textura de cuero, música e imagen para compartir.
- `servidor/`: Worker que atiende `/api/uso` y suma visitas y partidas en la base D1 `cronologia`. Tablas en `migrations/`.
- `wrangler.jsonc`: publicación en Cloudflare Workers.
- `herramientas/`: scripts de Node, sin paquetes.

## Reglas del juego

- Los hechos se arrastran. Nada se evalúa hasta tocar Analizar, y se evalúan todos juntos.
- El primer análisis es gratis: marca verde o rojo, sin fechas, y la partida sigue. Los acertados quedan fijos y no se pueden mover. El segundo es el definitivo. Si el primero sale perfecto, termina ahí.
- Las pistas se habilitan después del primer análisis. Marcan lo mismo, fijan los acertados, y cada una resta 50 puntos y suma 10 segundos.
- Puntaje: 100 por hecho acertado en el primer análisis, 75 después, 50 si se acertó después de usar una pista. Más el tiempo: 600 menos 5 por segundo, sin bajar de 0, multiplicado por la proporción de aciertos para que no convenga jugar al azar. Acertar los 10 en el primer análisis suma otros 500. El total no baja de 0.
- Al cambiar el puntaje, cambiá también la clave de récords (`crono-records-N`) en `juego.js`.
- Las marcas valen por hecho y lugar: al mover una ficha solo se muestra lo que ya se reveló. No agregues nada que dé información de más.
- Reparto cada 10 hechos: 2 de Argentina, 2 de Latinoamérica, 4 de Europa y EEUU, 2 del resto. Las épocas sin hechos argentinos suficientes tienen su propio reparto en `REPARTO`.
- Va de las primeras ciudades (3500 a. C.) a hoy. No incluye prehistoria.
- Estética: las fichas son libros acostados, vistos por el lomo (cuero, nervios con filete dorado, esquinas casi rectas, título siempre horizontal en una etiqueta de papel, ícono a la izquierda y rayas para arrastrar a la derecha), sobre una biblioteca antigua de fondo (`biblioteca.jpg` en vertical, `alejandria.jpg` en apaisado), con un velo ámbar cálido; cuero en barras y botones, filetes dorados y tipografía de libro antiguo.
- Color por ámbito, en el cuero de toda la ficha y en la leyenda: Mundo azul (`EU_NA` y `RESTO`), Latinoamérica ocre, Argentina celeste. Lo calcula `ambito()` en `logica.js` a partir de `region` y va como clase de la ficha (`mundo`, `latam`, `ar`), que define `--cuero` y `--grabado`. Verde y rojo están reservados para bien y mal, que van en un borde de 3 px alrededor de la ficha y siempre con el texto ✓ o ✗. El foco del teclado es dorado.
- La música suena en bucle solo durante la partida, arranca con el toque en Comenzar y se apaga con ♪; el juego recuerda la elección.
- Registro de uso anónimo: solo sumas por día y por dirección. Nunca guardes IP, user-agent, identificadores ni nada que una dos visitas de la misma persona.
- Interfaz en voseo rioplatense.
- Tiene que poder jugarse con el dedo en un celular de 360 px de ancho.

## Hechos

```json
{"id": 1, "texto": "...", "anio": -1600, "margen": 50, "region": "EU_NA", "categoria": "ciencia", "estado": "borrador", "lugar": "Isla de Santorini, Grecia", "resumen": "..."}
```

- `id`: nunca se reutiliza ni se cambia; los nuevos siguen al último.
- `anio`: entero, negativo para a. C. En procesos largos va el inicio, y el texto lo dice ("Comienza...").
- `margen`: años de incertidumbre. Dos hechos cuyos márgenes se tocan no salen juntos.
- `region`: `AR`, `LATAM`, `EU_NA` o `RESTO`, según el territorio actual donde ocurrió. Canadá va en `EU_NA`. Excepciones: en obras y hechos biográficos cuenta el origen de la persona (Cien años de soledad es `LATAM` aunque se publicó en Buenos Aires); en el deporte, el equipo que se representa (Maradona con la selección es `AR`, con el Napoli sería `EU_NA`). La muerte de Alejandro Magno va por el lugar (`RESTO`) y el Pacto Roca-Runciman es `AR` aunque se firmó en Londres; el Sputnik es `EU_NA`, por la URSS, aunque Baikonur está en Kazajistán: lo decidió Iván.
- `categoria`: `politica`, `guerra`, `economia`, `sociedad`, `cultura` o `ciencia`.
- `estado`: `borrador`, `verificado` o `dudoso`. Los dudosos no se juegan.
- `wikidata`: opcional, el Q de la entidad que respalda la fecha.
- `lugar` y `resumen`: se ven al tocar un hecho cuando la partida terminó. El lugar es donde ocurrió, con el nombre actual, aunque no coincida con `region`. El resumen va en español neutro, con 50 palabras como máximo.
- `fuente`: opcional, dirección https del artículo de Wikipedia que respalda la fecha, en español si existe. Se carga después de abrir el artículo y leer la fecha, nunca de memoria. En el juego aparece como enlace al abrir el hecho.
- El texto no puede delatar la fecha; el resumen sí puede.

**Las fechas del lote inicial las escribió una IA y después se cotejaron con Wikipedia, que Iván aceptó como fuente suficiente por el momento.** `verificado` vale para la fecha y el hecho, no para el resumen, que también escribió una IA. No pases un hecho a `verificado` por conocimiento propio: hace falta una fuente externa o que Iván lo confirme. Ante una diferencia, mostrala y no la corrijas en silencio.
