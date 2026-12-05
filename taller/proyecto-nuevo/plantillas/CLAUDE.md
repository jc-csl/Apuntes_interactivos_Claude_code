# Nombre del proyecto

Una frase: qué es.
Contexto: @README.md · Alcance y criterios: @docs/requisitos.md

## Comandos
- Ejecutar: …
- Comprobar: … (tests, linter, validador)

## Estructura
- `carpeta/`: qué hay y qué no.

## Normas
- Tecnología permitida y prohibida.
- Idioma del código, los comentarios y la interfaz.
- Convenciones que Claude no puede deducir leyendo el código.

## Cómo trabajamos
- Antes de un cambio grande: pregúntame lo que no esté claro (UNA pregunta cada vez, con tu recomendación) y propón un plan en docs/plan.md. Espera mi «ok».
- Un paso del plan cada vez, con cambios pequeños.
- Si usas una librería o herramienta, comprueba su documentación actual: no inventes opciones.
- Al terminar: ejecuta las comprobaciones y ✓/✗ por cada criterio afectado.
- Si algo falla o se puede mejorar: corrige y vuelve a comprobar, máximo 3 vueltas. Si no se consigue, para y explica qué lo impide.
- Entrega: cómo lo pruebo yo en 3 pasos y un mensaje de commit en español.

## Nunca
- Cambiar los tests o los criterios para que «pasen»: corrige el código.
- Tocar docs/requisitos.md sin preguntarme.
- Hacer `git push` sin mi visto bueno.
