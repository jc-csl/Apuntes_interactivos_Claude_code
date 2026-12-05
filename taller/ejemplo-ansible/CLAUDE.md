# Apuntes interactivos de Ansible

Web estática de apuntes de Ansible para clase (presentación) y repaso (móvil).
Contexto: @README.md · Alcance y criterios: @docs/requisitos.md

## Comandos
- Ver la web: abrir `index.html` (sin servidor).
- Comprobar ejemplos: `ansible-playbook --syntax-check -i ejemplos/inventario.ini ejemplos/*.yml` y `ansible-lint ejemplos/`

## Estructura
- `index.html`: todas las diapositivas; un `<section>` por diapositiva.
- `css/estilos.css` · `js/apuntes.js`: sin librerías.
- `ejemplos/`: el YAML de cada tema, `NN-tema.yml`.

## Normas
- HTML, CSS y JavaScript sin librerías ni CDN.
- Textos en español. Los términos de Ansible (playbook, handler) van en `code` y se explican la primera vez.
- Cada tema sigue el formato de docs/requisitos.md. Para crear uno, usa la skill `nuevo-tema`.
- El YAML del texto se copia de `ejemplos/`: nunca se escribe solo en el HTML. Módulos con FQCN.

## Cómo trabajamos
- Antes de un cambio grande: pregúntame lo que no esté claro (UNA pregunta cada vez, con tu recomendación) y propón un plan en docs/plan.md. Espera mi «ok».
- Un paso del plan cada vez, con cambios pequeños.
- No inventes parámetros de módulos: si dudas, consulta docs.ansible.com.
- Al terminar: ejecuta las comprobaciones y ✓/✗ por cada criterio afectado.
- Si algo falla o se puede mejorar: corrige y vuelve a comprobar, máximo 3 vueltas. Si no se consigue, para y explica qué lo impide.
- Entrega: cómo lo veo yo en 3 pasos y un mensaje de commit en español.

## Nunca
- Cambiar los criterios de aceptación o los ejemplos para que «pasen»: corrige el contenido.
- Editar `docs/requisitos.md` sin preguntarme.
- Hacer `git push` sin mi visto bueno.
