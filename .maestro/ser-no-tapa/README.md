# El botón de SER no tapa contenido (issue #224)

- `01-el-final-de-la-lista-se-toca.yaml`: en Plan, Yo, Mi grupo y la ficha del aprendiz, el fénix de SER (y la burbuja de la guía) se
  esconden con la barra al bajar, vuelven al subir, y al final de la lista lo último se ve y se toca. **Corrido el 2026-12-29.** `E2E_GRUPO` tiene que ser un grupo activo: los de «Anteriores» no abren fichas.
  Se corre con `.maestro/correr.sh .maestro/ser-no-tapa/01-el-final-de-la-lista-se-toca.yaml`.
