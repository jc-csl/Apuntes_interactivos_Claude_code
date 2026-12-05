---
name: proyecto-nuevo
description: Arranca un proyecto nuevo en una carpeta vacía o recién clonada. Entrevista, README, requisitos con criterios de aceptación, CLAUDE.md con las normas de trabajo, plan por pasos, comprobación e iteración. Úsala cuando pidan empezar, crear o arrancar un proyecto nuevo.
argument-hint: "<idea del proyecto>"
---
# Proyecto nuevo: $ARGUMENTS

Vamos a dejar el proyecto listo para programar. En esta skill **no escribas código de la aplicación**: solo documentación y plan.

## 1. Mira qué hay
- Lista la carpeta y lee **todo `docs/`** (enunciado, especificaciones, bocetos…) y los archivos que te nombre con `@`.
- Si ya hay README.md, docs/requisitos.md o CLAUDE.md, complétalos: no los sustituyas. Nunca cambies mis especificaciones originales.
- Resume en pocas líneas lo que ya sabes por los documentos.
- Si ya hay código de la aplicación, para y propón `/init` en su lugar.

## 2. Entrevístame
- UNA pregunta cada vez, con tu respuesta recomendada y por qué.
- Cubre: objetivo, para quién, tecnología y límites, funcionalidades, cómo se comprueba que funciona y qué queda fuera.
- Pregunta solo lo que los documentos no respondan.
- Termina con un resumen de lo acordado y espera mi «ok».

## 3. Escribe los documentos
Usa como modelo las plantillas de la carpeta de esta skill: [plantillas/README.md](plantillas/README.md), [plantillas/requisitos.md](plantillas/requisitos.md) y [plantillas/CLAUDE.md](plantillas/CLAUDE.md).
- `README.md`: para personas. Qué es, para quién, cómo se usa y cómo se prueba.
- `docs/requisitos.md`: funcionalidades y **criterios de aceptación** que se puedan comprobar con un sí o un no. Si hay especificaciones en `docs/`, sácalos de ellas.
- `CLAUDE.md`: para Claude. Corto (menos de 60 líneas) y solo con lo que vale para todas las tareas: comandos, estructura, normas y la sección «Cómo trabajamos» de la plantilla.
- Enséñame cada archivo antes de guardarlo.

## 4. Planifica
- Escribe `docs/plan.md`: pasos pequeños, cada uno con su criterio y cómo se comprueba.
- Espera mi «ok».

## 5. Comprueba
- Repasa cada documento contra lo acordado en la entrevista: ✓/✗ por punto.
- ¿Cada criterio de aceptación se comprueba con un sí o un no? ¿CLAUDE.md tiene menos de 60 líneas? ¿El plan cubre todos los requisitos?

## 6. Itera
- Si algo falla o se puede mejorar, corrígelo y vuelve a comprobar: **máximo 3 vueltas**. Si no se consigue, para y explica qué lo impide.
- Dime qué has cambiado en cada vuelta.

## 7. Entrega
- Archivos creados, qué has comprobado, el primer paso del plan y un mensaje de commit en español.
