---
name: agregar-hechos
description: Agrega una tanda de hechos históricos nuevos a hechos.json. Usar cuando se pidan más hechos de una época, región o categoría.
---

1. Corré `npm run validar` y mirá qué época y región tienen menos hechos. Si no se pidió una en particular, proponé la más floja.
2. Leé los hechos que ya existen de esa época y región. No repitas un hecho con otras palabras.
3. Escribí tandas de hasta 50, con categorías variadas, no solo guerras y política. Seguí las reglas de "Hechos" en `CLAUDE.md`. Van todos en `borrador`.
4. Si dudás de una fecha o hay versiones enfrentadas, poné el `margen` que corresponda o dejá el hecho afuera.
5. Sumá `lugar`, `resumen` (hasta 50 palabras) y, si abriste el artículo de Wikipedia y confirmaste que dice la fecha, `fuente` con su dirección, en español si existe. No armes direcciones de memoria: sin confirmar, dejá el campo afuera.
6. Agregalos al final de `public/datos/hechos.json`, uno por línea, con ids correlativos.
7. Corré `npm run validar` y `npm test`.
8. Contá cuántos agregaste y listá aparte los que más convenga revisar.
