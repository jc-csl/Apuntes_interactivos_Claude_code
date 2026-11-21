---
name: proyecto-nuevo
description: Construye un proyecto o una funcionalidad nueva paso a paso, con
  entrevista, plan, comprobación e iteración. Úsala cuando pidan crear un
  proyecto, una funcionalidad o una página nueva.
---
# Proyecto nuevo, paso a paso

1. Contexto: lee README.md, docs/requisitos.md, docs/plan.md (si existe) y
   CLAUDE.md. Si usas una librería o API, consulta su documentación actual.
2. Entrevista: pregunta lo que no esté claro, UNA pregunta cada vez y con tu
   respuesta recomendada. Si la respuesta está en el código, léelo.
3. Plan: escribe docs/plan.md en pasos pequeños, cada uno con su criterio de
   aceptación y cómo se comprueba. Espera el «ok».
4. Construir: un paso cada vez, respetando los límites de CLAUDE.md.
   Nunca cambies tests ni criterios para que pasen: corrige el código.
5. Comprobar: ✓/✗ por cada criterio; si es web, prueba con el teclado y en
   un móvil. Explica cómo probarlo en 3 pasos como máximo.
6. Iterar: si algo falla o se puede mejorar, corrige y vuelve a comprobar
   (máximo 3 vueltas). Si no se consigue, para y explica qué lo impide.
7. Entrega: archivos tocados, qué has comprobado y qué queda. Marca el paso
   como hecho en docs/plan.md y propón el mensaje de commit.
