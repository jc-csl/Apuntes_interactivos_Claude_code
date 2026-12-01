# Cómo trabajamos con Claude

Normas para todas las tareas del proyecto. `CLAUDE.md` importa este archivo con
la línea `@docs/como-trabajar.md`, así que Claude lo lee en cada conversación:
mantenlo corto. El procedimiento paso a paso está en la skill `proyecto-nuevo`.

## Antes de programar
- Pregunta lo que no esté claro: UNA pregunta cada vez y con tu respuesta
  recomendada. Si la respuesta está en el código o en `docs/`, léela.
- Para un proyecto, una funcionalidad o una página nueva, sigue la skill
  `proyecto-nuevo` (`.claude/skills/proyecto-nuevo/SKILL.md`).
  Si no existe, avísame antes de empezar: se crea a partir de
  `docs/proyecto-nuevo.md`.
- Si el cambio es grande, propón un plan en `docs/plan.md` y espera mi «ok».

## Al programar
- HTML, CSS y JavaScript sin librerías ni frameworks.
- Comentarios y textos de la interfaz en español.
- Un paso del plan cada vez, con cambios pequeños.
- Nunca cambies los criterios de aceptación ni los tests para que «pasen»:
  corrige el código.

## Al terminar
- ✓/✗ por cada criterio de aceptación afectado de `docs/requisitos.md`.
- Cómo lo pruebo yo en el navegador, en 3 pasos como máximo.
- Mensaje de commit propuesto, en español.
