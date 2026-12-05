---
name: nuevo-tema
description: Crea un tema nuevo de los apuntes de Ansible (concepto, ejemplo probado y ejercicio con solución) con el formato del proyecto. Úsala cuando pidan añadir, crear o redactar un tema, una lección o un apartado.
argument-hint: "<tema>"
---
# Nuevo tema: $ARGUMENTS

1. **Contexto.** Lee docs/requisitos.md (tabla de temas, formato y criterios) y un tema ya terminado como modelo.
2. **Alcance.** Si el tema no está en la tabla de temas, pregúntame antes de seguir.
3. **Ejemplo primero.** Escribe el YAML en `ejemplos/NN-tema.yml` y compruébalo con
   `ansible-playbook --syntax-check` y `ansible-lint`. Si falla, corrígelo antes de redactar.
4. **Redactar.** Añade a `index.html` las 5 partes del formato, en orden: portada del tema,
   concepto (máximo 3 ideas), ejemplo copiado de `ejemplos/`, ejercicio con solución
   desplegable y errores frecuentes.
5. **Enlazar.** Añade el tema al índice lateral y a la tabla de temas del README.
6. **Comprobar e iterar.** ✓/✗ por cada criterio de aceptación. Si algo falla o se puede mejorar, corrige y vuelve a comprobar (máximo 3 vueltas); si no se consigue, para y explica por qué. Dime cómo verlo en 3 pasos.
7. **Entregar.** Archivos tocados y mensaje de commit propuesto. No hagas commit.
