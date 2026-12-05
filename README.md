# Claude Code en Visual Studio Code · apuntes prácticos

<img src="img/logo-sanluis.png" alt="Centro San Luis" width="200">

**Formación inicial · Centro San Luis · curso 2026-27 · Juan Carlos San Román**

> <img src="img/ia-naranja.png" alt="Semáforo IA: nivel naranja" width="28" align="left"> **Declaración de uso de IA** · Guía de uso de la IA en el aula, Centro San Luis (nivel naranja). La IA se ha usado para redactar y organizar contenidos y ejercicios, el formateo y el simulador. El profesorado ha revisado y validado todo el material.

Apuntes en formato presentación para programar con un **agente de IA** en VS Code, de lo más fácil a lo más avanzado. Tres partes:

| Parte | Qué es | Abrir |
|---|---|---|
| 📘 Conceptos | 15 unidades, de lo fácil a lo difícil: del chat al agente, entorno (modelo, esfuerzo, modos y flujo de trabajo), primer proyecto, CLAUDE.md, comandos slash y ahorro de tokens, skills (crear /subir), proyecto nuevo con /proyecto-nuevo, la terminal `claude`, plugins (ponytail, frontend-design, impeccable, grill-me), permisos, hooks, MCP, subagentes y referencias. Cada concepto con un ejemplo práctico. | [Web](https://jc-csl.github.io/Apuntes_interactivos_Claude_code/#indice) |
| 🛠️ Taller | Unidad 13: unos **apuntes interactivos de Ansible** desde cero, con la skill `/proyecto-nuevo`. Material en [taller/](taller/). | [Web](https://jc-csl.github.io/Apuntes_interactivos_Claude_code/#u13) |
| 🧪 Ejercicios | 28 con Claude Code simulado, **al final de cada unidad**. Cada uno muestra solo las cajas que usa (chat, terminal o archivos), con **Comprobar**, **Solución** y un resumen. | [Web](https://jc-csl.github.io/Apuntes_interactivos_Claude_code/#e-primera) |

Portada publicada: **<https://jc-csl.github.io/Apuntes_interactivos_Claude_code/>**

## Usarlo en local

```bash
git clone https://github.com/jc-csl/Apuntes_interactivos_Claude_code.git
```

Abre `index.html` en el navegador: no necesita servidor ni conexión.

- <kbd>P</kbd> modo presentación · <kbd>←</kbd> <kbd>→</kbd> avanzar · <kbd>F</kbd> pantalla completa · <kbd>S</kbd> solución · <kbd>Esc</kbd> salir
- **🧪 Laboratorio** en la barra superior abre el ejercicio más cercano

## Estructura

```text
Apuntes_interactivos_Claude_code/
├── index.html              diapositivas, estilos y lógica de la presentación
├── lab.js                  simulador: respuestas de guion, cajas por ejercicio (UI) y comprobaciones (SPECS)
├── taller/
│   ├── proyecto-nuevo/     skill personal /proyecto-nuevo con sus plantillas (se copia a ~/.claude/skills)
│   └── ejemplo-ansible/    el proyecto del taller ya documentado: README, requisitos, CLAUDE.md y /nuevo-tema
├── img/                    logotipo y semáforo de uso de IA
└── .claude/skills/subir/   skill del repositorio: commit y push
```

## Mantenimiento

- **Comprobar el simulador** tras tocar `lab.js` (necesita Node.js): ejecuta una solución modelo por ejercicio y exige que pasen todas sus comprobaciones.

  ```bash
  node -e "globalThis.document={readyState:'loading',addEventListener(){}};let f=0;console.assert=(c,...m)=>{if(!c){f++;console.log('FALLA',...m)}};require('./lab.js');console.log(f?f+' fallos':'OK')"
  ```

  En el navegador, la misma autocomprobación escribe en la consola al cargar la página.
- **Nuevo ejercicio:** la ficha en `index.html` (`<section class="slide ex" id="e-…">`), su escenario y comprobaciones en `SPECS`, su resumen en `SUM` y sus cajas en `UI` (si no está, se ve VS Code completo).
- **GitHub Pages** publica la rama `main` desde la raíz; `.nojekyll` sirve los archivos tal cual.
