# Inscripción · Jornada de Robótica e IA

## Visión
Web de una sola página para inscribirse en una jornada de talleres.
Mientras la persona rellena el formulario, se genera en vivo una
**acreditación** con su nombre, sus iniciales en un avatar de color y el
taller elegido. Al enviar, una animación de confeti celebra la inscripción
y la acreditación se puede imprimir.

## Público
Alumnado de secundaria y FP y sus familias. Se usará sobre todo en el móvil.

## Tecnología
- HTML5, CSS3 y JavaScript sin librerías ni frameworks.
- Sin servidor: las inscripciones se guardan en `localStorage` del navegador.
- Publicable tal cual en GitHub Pages.

## Estructura de archivos
```
index.html        página única
css/styles.css    estilos
js/app.js         lógica: acreditación en vivo, validación, envío
docs/             requisitos, cómo trabajar, plan y decisiones
.claude/skills/   skill proyecto-nuevo (se lanza con /proyecto-nuevo)
```

## Estilo
- Colores vivos sobre fondo oscuro, tipografía grande y animaciones suaves.
- Accesible: contraste AA, todo usable con teclado, etiquetas en cada campo.
- Respeta `prefers-reduced-motion` (sin confeti si el usuario reduce animaciones).

## Cómo probar
Abrir `index.html` en el navegador (o con la extensión Live Server de VS Code)
y comprobar los criterios de aceptación de `docs/requisitos.md`.

## Documentación
- Requisitos y criterios de aceptación: [docs/requisitos.md](docs/requisitos.md)
- Cómo trabajamos con Claude (lo importa `CLAUDE.md`): [docs/como-trabajar.md](docs/como-trabajar.md)
- Plan de trabajo (lo genera Claude en modo Plan): `docs/plan.md`
- Skill para construir paso a paso: `.claude/skills/proyecto-nuevo/SKILL.md`, creada a partir de [docs/proyecto-nuevo.md](docs/proyecto-nuevo.md). Se lanza con `/proyecto-nuevo`.
