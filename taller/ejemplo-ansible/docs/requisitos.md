# Requisitos · Apuntes interactivos de Ansible

## Objetivo
Una web de apuntes que se usa de dos formas: **proyectada en clase** (modo presentación) y **para repasar** en casa o en el móvil.

## Contexto de uso
- Proyector de 1920×1080 en el aula: el texto se debe leer desde el fondo.
- Móvil de 360 px de ancho para repasar.
- Sin conexión: se abre `index.html` con doble clic.

## Temas (alcance)
| id | Tema | Contenido mínimo |
|---|---|---|
| t1 | Qué es Ansible | Sin agente, por SSH, idempotencia, nodo de control y nodos gestionados |
| t2 | Inventario | Formato INI, grupos, `ansible-inventory --graph` |
| t3 | Comandos *ad hoc* | `ansible all -m ping`, `-m ansible.builtin.apt`, `--become` |
| t4 | Playbooks | *play*, *tasks*, módulos, `ansible-playbook`, `--check` |
| t5 | Variables y *facts* | `vars`, `group_vars/`, `ansible_facts` |
| t6 | *Handlers* y plantillas | `notify`, `handlers`, `ansible.builtin.template` con Jinja2 |
| t7 | Roles | `ansible-galaxy init`, estructura de un rol |
| t8 | Ansible Vault | `ansible-vault create/edit`, `--ask-vault-pass` |

## Formato de cada tema (obligatorio)
1. **Portada del tema**: número, título y qué sabrás hacer al terminar (una frase).
2. **Concepto**: como mucho 3 ideas, cada una con una frase y un esquema o tabla.
3. **Ejemplo**: el YAML real de `ejemplos/`, su comando y la salida esperada.
4. **Ejercicio**: situación, 2 a 4 tareas y **solución desplegable** con comandos y salida.
5. **Errores frecuentes**: tabla «síntoma → causa → solución» (2 a 4 filas).

## Funcionalidades
- **F1 Índice lateral** con los temas; el tema visible se resalta.
- **F2 Modo presentación**: una diapositiva por pantalla; <kbd>P</kbd>, flechas, <kbd>Esc</kbd>.
- **F3 Soluciones**: desplegables; un botón abre o cierra todas; <kbd>S</kbd> en presentación.
- **F4 Copiar código**: botón «Copiar» en cada bloque; no copia la salida.
- **F5 Resaltado de YAML** (claves, valores, comentarios) sin librerías.
- **F6 Tema claro y oscuro**; el claro por defecto; se recuerda la elección.

## Criterios de aceptación
1. Cada tema de la tabla tiene las 5 partes del formato, en ese orden.
2. Todo YAML que aparece en un tema está en `ejemplos/` y pasa `ansible-playbook --syntax-check` y `ansible-lint` sin errores.
3. Los módulos se escriben con su nombre completo (FQCN): `ansible.builtin.copy`, no `copy`.
4. Al pulsar <kbd>P</kbd> se ve una sola diapositiva; con <kbd>→</kbd> pasa a la siguiente; con <kbd>Esc</kbd> vuelve.
5. «Copiar» deja en el portapapeles solo los comandos, sin las líneas de salida.
6. A 1920×1080 en modo presentación ninguna diapositiva necesita desplazamiento.
7. A 360 px de ancho no hay desplazamiento horizontal.
8. Todo se puede usar solo con el teclado; contraste AA en los dos temas.
9. Funciona abriendo `index.html` sin conexión: sin CDN ni librerías externas.

## Fuera de alcance
- Ejecutar Ansible desde la web o simular una terminal.
- Usuarios, notas o servidor.
- Temas avanzados: colecciones propias, AWX/Automation Platform, Windows.
