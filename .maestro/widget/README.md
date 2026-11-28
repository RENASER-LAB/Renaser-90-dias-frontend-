# Widget «Acciones de hoy» (spec 059)

- `datos.sh tres-ejes`: deja hoy tres acciones sin cumplir, una por eje (Cuerpo, Negocio, Relaciones). Solo la base local `renaser_e2e_*`.
- `01-tocar-la-fila-y-completar.yaml`: toca cada fila del widget ancho (abre directo la hoja), completa la acción con su evidencia y mira el widget (0 de 3 → Día cumplido).
- `02-enlaces-del-widget.yaml`: los mismos enlaces con `openLink`, sin pasar por el launcher.

**El launcher:** Maestro ve el texto de las filas del widget (están en la jerarquía del launcher) y puede tocarlas; si no llega, el toque se hace por
coordenadas con `adb shell input tap` (en el Pixel_6 con el widget 4×2 arriba: la fila de Cuerpo en x=800, y=714; Negocio y=780; Relaciones y=845;
el widget cuadrado, x=283, y=1587).

**Lo que hace el toque (FR-015, verificado el 2026-11-28):** la fila abre la hoja de evidencia, sobre Plan, de la primera acción pendiente de hoy en ese eje (Plan lee las acciones y abre la hoja de evidencia ENCIMA de Plan, sin navegar a Entrenar; #270); ya no hay que tocar la acción en Plan. `02` lo comprueba con `openLink` y con `plan.ruta` prendida y apagada. Si el eje no tiene pendientes, se queda en Plan en ese eje.
