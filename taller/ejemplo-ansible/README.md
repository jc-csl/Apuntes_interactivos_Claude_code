# Apuntes interactivos de Ansible

Apuntes en formato presentación para aprender **Ansible desde cero**. Cada tema explica un concepto, muestra un ejemplo que funciona y propone un ejercicio con su solución.

**Versión online:** https://TU-USUARIO.github.io/apuntes-ansible/

## Para quién

Alumnado de ciclos de informática (ASIR, SMR) que ya maneja la terminal de Linux y SSH, pero no ha usado Ansible.

## Temas

| # | Tema | Al terminar sabrás… |
|---|---|---|
| 1 | Qué es Ansible | Qué problema resuelve y qué son el nodo de control y los nodos gestionados |
| 2 | Inventario | Declarar servidores y grupos en `inventario.ini` |
| 3 | Comandos *ad hoc* | Lanzar una orden en muchos servidores con `ansible` |
| 4 | Playbooks | Escribir y ejecutar tu primer playbook |
| 5 | Variables y *facts* | Reutilizar valores y leer datos de cada servidor |
| 6 | *Handlers* y plantillas | Reiniciar un servicio solo si cambia su configuración |
| 7 | Roles | Organizar un proyecto en piezas reutilizables |
| 8 | Ansible Vault | Guardar contraseñas cifradas |

## Cómo usar los apuntes

1. Abre `index.html` en el navegador. No necesita servidor ni conexión.
2. <kbd>P</kbd> modo presentación · <kbd>←</kbd> <kbd>→</kbd> avanzar · <kbd>S</kbd> ver la solución · <kbd>Esc</kbd> salir.
3. Practica cada ejercicio en tu laboratorio: un nodo de control Linux con `ansible-core` y dos máquinas accesibles por SSH.

## Estructura

```text
apuntes-ansible/
├── index.html          todas las diapositivas
├── css/estilos.css
├── js/apuntes.js       índice, presentación, soluciones y copiar código
├── ejemplos/           playbooks e inventarios de los temas (probados)
├── docs/
│   ├── requisitos.md   alcance, formato de cada tema y criterios de aceptación
│   └── plan.md         plan de trabajo (lo escribe /proyecto-nuevo)
├── CLAUDE.md           instrucciones para Claude Code
└── .claude/skills/nuevo-tema/SKILL.md   skill /nuevo-tema
```

## Comprobar los ejemplos

Todos los ejemplos del texto salen de `ejemplos/` y deben pasar:

```bash
ansible-playbook --syntax-check -i ejemplos/inventario.ini ejemplos/*.yml
ansible-lint ejemplos/
```

## Añadir un tema

Con Claude Code: `/nuevo-tema handlers`. La skill sigue el formato de [docs/requisitos.md](docs/requisitos.md), escribe y comprueba el ejemplo y añade el tema al índice y a esta tabla.

## Documentación

- [docs/requisitos.md](docs/requisitos.md): qué debe tener la web y cómo se comprueba.
- [CLAUDE.md](CLAUDE.md): cómo trabaja Claude Code en este proyecto.

## Créditos

Autor: TU NOMBRE · curso 2026-27. **Declaración de uso de IA:** redactado con ayuda de Claude Code; ejemplos ejecutados y contenido revisado por el autor.
