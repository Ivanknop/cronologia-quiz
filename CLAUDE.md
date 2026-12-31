# Cronología universal

Juego web en español: se arrastran hechos históricos hasta dejarlos en orden cronológico. Es estático, sin backend, sin dependencias y sin paso de compilación.

## Comandos

- `npm run dev`: juego en http://localhost:8080
- `npm run validar`: formato de los hechos y cantidad por época y región
- `npm test`: reglas del juego
- `npm run cotejar -- 50`: compara borradores con Wikidata y escribe `informes/cotejo.csv`
- `npm run empaquetar`: todo en un único HTML, en `dist/`

Después de tocar datos, corré `validar`. Después de tocar reglas, `npm test`.

## Dónde está cada cosa

- `public/datos/hechos.json`: los hechos, uno por línea para que el diff se lea bien. Mantené ese formato.
- `public/js/logica.js`: sorteo, repartos y puntaje. Sin acceso a la pantalla.
- `public/js/juego.js`: pantalla, arrastre y compartir.
- `herramientas/`: scripts de Node, sin paquetes.

## Reglas del juego

- Los hechos se arrastran. Nada se evalúa hasta tocar Analizar, y se evalúan todos juntos.
- El primer análisis es gratis: marca verde o rojo, sin fechas, y la partida sigue. Los acertados quedan fijos y no se pueden mover. El segundo es el definitivo. Si el primero sale perfecto, termina ahí.
- Las pistas se habilitan después del primer análisis. Marcan lo mismo, fijan los acertados y suman 10 segundos cada una.
- Puntaje: 100 por hecho acertado en el primer análisis, 75 después, 50 si se acertó después de usar una pista. Más el tiempo: 600 menos 5 por segundo, sin bajar de 0, multiplicado por la proporción de aciertos para que no convenga jugar al azar.
- Las marcas valen por hecho y lugar: al mover una ficha solo se muestra lo que ya se reveló. No agregues nada que dé información de más.
- Reparto cada 10 hechos: 2 de Argentina, 2 de Latinoamérica, 4 de Europa y EEUU, 2 del resto. Las épocas sin hechos argentinos suficientes tienen su propio reparto en `REPARTO`.
- Va de las primeras ciudades (3500 a. C.) a hoy. No incluye prehistoria.
- Estética de enciclopedia ilustrada del siglo XIX.
- Tiene que poder jugarse con el dedo en un celular de 360 px de ancho.

## Hechos

```json
{"id": 1, "texto": "...", "anio": -1600, "margen": 50, "region": "EU_NA", "categoria": "ciencia", "estado": "borrador", "lugar": "Isla de Santorini, Grecia", "resumen": "..."}
```

- `id`: nunca se reutiliza ni se cambia; los nuevos siguen al último.
- `anio`: entero, negativo para a. C. En procesos largos va el inicio, y el texto lo dice ("Comienza...").
- `margen`: años de incertidumbre. Dos hechos cuyos márgenes se tocan no salen juntos.
- `region`: `AR`, `LATAM`, `EU_NA` o `RESTO`, según el territorio actual donde ocurrió. Canadá va en `EU_NA`. Excepciones: en obras y hechos biográficos cuenta el origen de la persona (Cien años de soledad es `LATAM` aunque se publicó en Buenos Aires); en el deporte, el equipo que se representa (Maradona con la selección es `AR`, con el Napoli sería `EU_NA`). La muerte de Alejandro Magno va por el lugar (`RESTO`) y el Pacto Roca-Runciman es `AR` aunque se firmó en Londres: lo decidió Iván.
- `categoria`: `politica`, `guerra`, `economia`, `sociedad`, `cultura` o `ciencia`.
- `estado`: `borrador`, `verificado` o `dudoso`. Los dudosos no se juegan.
- `wikidata`: opcional, el Q de la entidad que respalda la fecha.
- `lugar` y `resumen`: se ven al tocar un hecho cuando la partida terminó. El lugar es donde ocurrió, con el nombre actual, aunque no coincida con `region`. El resumen va en español neutro, con 50 palabras como máximo.
- El texto no puede delatar la fecha; el resumen sí puede.

**Las fechas del lote inicial las escribió una IA y después se cotejaron con Wikipedia, que Iván aceptó como fuente suficiente por el momento.** `verificado` vale para la fecha y el hecho, no para el resumen, que también escribió una IA. No pases un hecho a `verificado` por conocimiento propio: hace falta una fuente externa o que Iván lo confirme. Ante una diferencia, mostrala y no la corrijas en silencio.
