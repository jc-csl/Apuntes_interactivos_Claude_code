# Apuntes interactivos de Ansible

Apuntes web para aprender Ansible desde cero: instalarlo en WSL, conectarse a servidores Linux y automatizarlos con playbooks.

## Para quién

Alumnado de ASIR o SMR que ya usa la terminal de Linux y SSH, pero no ha usado Ansible.

## Temas

| # | Tema | Al terminar sabrás… |
|---|---|---|
| 1 | Qué es Ansible | Qué son el nodo de control y los nodos gestionados, y por qué no necesita agente |
| 2 | Instalación en WSL | Instalar Ubuntu en WSL, crear un entorno virtual de Python e instalar Ansible con pip |
| 3 | Conexión SSH | Crear una clave, copiarla a los servidores y comprobar el acceso con sudo |
| 4 | Archivos básicos | Escribir `ansible.cfg` y un inventario con grupos |
| 5 | La línea de comandos | Usar `ansible`, `ansible-inventory` y `ansible-doc` con comandos ad hoc |
| 6 | Playbooks | Escribir y ejecutar un playbook, y probarlo con `--check` y `--diff` |
| 7 | Variables y handlers | Reutilizar valores y reiniciar un servicio solo cuando algo cambia |

## Cómo usarlos

- Abre `index.html` en el navegador: no necesita servidor ni conexión.
- Versión publicada: `https://TU-USUARIO.github.io/apuntes-ansible/`
- Modo presentación: <kbd>P</kbd> entrar · <kbd>←</kbd> <kbd>→</kbd> avanzar · <kbd>Esc</kbd> salir.

## Entorno para practicar

- **Nodo de control:** Windows con WSL 2 y Ubuntu, o cualquier Linux.
- **Ansible:** en un entorno virtual de Python (`~/ansible-venv`), instalado con `pip`.
- **Nodos gestionados:** dos servidores Linux (máquinas virtuales Ubuntu o Debian) con SSH. Windows no se usa como servidor gestionado.

## Estructura

```text
apuntes-ansible/
├── index.html          los apuntes
├── css/estilos.css
├── js/apuntes.js       índice, modo presentación, copiar y soluciones
├── ejemplos/           ansible.cfg, inventario y playbooks de cada tema
└── docs/
    ├── requisitos.md   alcance, formato, estilo y criterios de aceptación
    └── plan.md         lo escribe /proyecto-nuevo
```

## Cómo se comprueba

En WSL, con el entorno virtual activado:

```bash
source ~/ansible-venv/bin/activate
ansible-playbook --syntax-check ejemplos/*.yml
ansible-lint ejemplos/
```

`ansible-lint` es el revisor de Ansible: avisa de errores y malas prácticas en los playbooks.

## Créditos

Autor: TU NOMBRE · Uso de IA: redactado y programado con Claude Code; revisado por el autor.
