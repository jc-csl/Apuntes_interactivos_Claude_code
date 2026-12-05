# Requisitos: apuntes interactivos de Ansible

## Objetivo

Una web de apuntes para aprender Ansible desde cero y practicarlo con servidores Linux reales, desde WSL.

## Entorno que enseñan los apuntes

- **Nodo de control:** Ubuntu en WSL 2 (Windows) o Linux.
- **Ansible en un entorno virtual de Python**, instalado con `pip` (no con `apt`), junto con `ansible-lint`.
- **Nodos gestionados: solo Linux remoto por SSH** (Ubuntu o Debian). Nada de Windows ni WinRM.
- Un proyecto de prácticas con `ansible.cfg`, un inventario y los playbooks en una carpeta.

## Temas y contenido mínimo

| # | Tema | Contenido mínimo |
|---|---|---|
| 1 | Qué es Ansible | Nodo de control y nodos gestionados · sin agente, por SSH · idempotencia |
| 2 | Instalación en WSL | `wsl --install -d Ubuntu` · `sudo apt install python3-venv python3-pip` · `python3 -m venv ~/ansible-venv` · `source ~/ansible-venv/bin/activate` · `pip install ansible ansible-lint` · `ansible --version` |
| 3 | Conexión SSH | `ssh-keygen -t ed25519` · `ssh-copy-id usuario@IP` · `ssh usuario@IP` · usuario con sudo |
| 4 | Archivos básicos | `ansible.cfg` (inventario y usuario remoto) · `inventory.ini` con los grupos `[web]` y `[db]` |
| 5 | La línea de comandos | `ansible all -m ansible.builtin.ping` · `ansible web -a "uptime"` · `ansible web -b -m ansible.builtin.apt -a "name=htop state=present"` · `ansible-inventory --graph` · `ansible-doc ansible.builtin.apt` |
| 6 | Playbooks | `hosts`, `become`, `tasks`, `name` · `ansible-playbook site.yml` · `--check` y `--diff` · leer `ok` y `changed` |
| 7 | Variables y handlers | `vars` y `group_vars/` · `notify` y `handlers` para reiniciar nginx solo si cambia su configuración |

## Formato de cada tema (5 partes, en este orden)

1. **Portada:** el objetivo en una frase.
2. **Concepto:** como máximo 3 ideas, con un esquema.
3. **Ejemplo probado:** el comando o archivo, copiado de `ejemplos/`, con su salida real.
4. **Ejercicio** con la solución desplegable.
5. **Errores frecuentes** y cómo resolverlos.

## Estilo: como los apuntes de Git

Modelo: [Apuntes_interactivos_git_github](https://github.com/jc-csl/Apuntes_interactivos_git_github).

- Fondo blanco y color de acento azul `#0769ad`.
- Bloques de código en azul marino (`#0b2742`) con texto claro y un botón **Copiar**.
- Fuentes del sistema, sin Google Fonts.
- Índice lateral fijo a la izquierda que marca el tema actual.
- Cada apartado es una diapositiva (`<section class="slide">`).
- Tema claro por defecto y botón para el oscuro.

## Funcionalidades

- **F1** Índice lateral con todos los temas.
- **F2** Modo presentación: <kbd>P</kbd>, <kbd>←</kbd> <kbd>→</kbd> y <kbd>Esc</kbd>.
- **F3** Botón Copiar en cada bloque de código.
- **F4** Soluciones desplegables.
- **F5** Tema claro y oscuro.
- **F6** Funciona sin conexión: `index.html`, `css/` y `js/`, sin librerías ni CDN.

## Criterios de aceptación (se comprueban con sí o no)

1. Los 7 temas tienen las 5 partes del formato.
2. Todo playbook está en `ejemplos/` y pasa `ansible-playbook --syntax-check` y `ansible-lint` sin errores.
3. Los módulos se escriben con su nombre completo (FQCN), por ejemplo `ansible.builtin.apt`.
4. Ningún ejemplo usa servidores Windows ni WinRM.
5. Los comandos de instalación funcionan en Ubuntu en WSL, dentro del entorno virtual.
6. No hay librerías ni CDN: la web se abre sin conexión.
7. Se lee en un proyector de 1920×1080 y en un móvil de 360 px sin scroll horizontal.
8. Todo se puede usar con el teclado y el foco es visible.
9. El contraste del texto es AA o mejor.
10. Sigue el estilo de los apuntes de Git: blanco, azul `#0769ad`, código en azul marino y fuentes del sistema.

## Fuera de alcance

- Windows como servidor gestionado (WinRM).
- Roles, Ansible Galaxy y colecciones de nube.
- Ansible Vault, AWX y Automation Platform.
