# Requisitos · Inscripción a la Jornada de Robótica e IA

## Campos del formulario
| Campo | Tipo | Obligatorio | Validación |
|---|---|---|---|
| Nombre y apellidos | texto | sí | mínimo 3 caracteres |
| Correo electrónico | email | sí | formato de correo válido |
| Curso | lista: ESO, Bachillerato, FP, Familia | sí | — |
| Taller | botones de opción: Robots, IA creativa, Drones | sí | uno solo |
| Nivel | deslizador: iniciación, intermedio, avanzado | no | por defecto iniciación |
| Acepto la política de privacidad | casilla | sí | marcada |

## Funcionalidades
1. **Acreditación en vivo**: al escribir el nombre o elegir taller, la tarjeta
   se actualiza sin recargar: nombre, iniciales en un círculo, taller y nivel.
2. **Color por taller**: cada taller tiene su color, que se aplica a la tarjeta.
3. **Validación amable**: el error aparece bajo el campo al salir de él, con un
   texto que explica cómo corregirlo; el campo se marca con `aria-invalid`.
4. **Envío**: el botón «Inscribirme» solo envía si todo es válido. Al enviar:
   confeti (canvas, sin librerías), mensaje de confirmación y la inscripción se
   guarda en `localStorage`.
5. **Imprimir**: botón «Imprimir acreditación» que imprime solo la tarjeta.
6. **Contador**: «Ya hay N inscritos en este taller» leyendo `localStorage`.

## Criterios de aceptación
1. Al escribir «Lucía Martín» en el nombre, la tarjeta muestra «Lucía Martín» y «LM».
2. Al cambiar de taller, el color de la tarjeta cambia en menos de medio segundo.
3. Si el correo no tiene @, al salir del campo se marca en rojo y aparece
   «Escribe un correo válido, por ejemplo nombre@dominio.com».
4. Con algún campo obligatorio vacío, «Inscribirme» no envía y el foco va al
   primer campo con error.
5. Tras enviar, al recargar la página el contador del taller ha aumentado en 1.
6. Todo el formulario se puede completar solo con el teclado (Tab, flechas, Enter).
7. En un móvil de 360 px de ancho no hay desplazamiento horizontal.
8. Con «reducir movimiento» activado en el sistema no se muestra el confeti.

## Fuera de alcance
- Servidor, base de datos o envío de correos.
- Inicio de sesión o panel de administración.
- Librerías externas (ni CSS ni JavaScript).
