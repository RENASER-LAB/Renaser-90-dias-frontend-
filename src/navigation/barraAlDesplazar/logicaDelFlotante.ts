/**
 * Dónde queda un botón flotante (el fénix de SER, la burbuja de la guía) según lo escondida que esté la barra de
 * pestañas (issue #224). Sin React ni Reanimated, para probarla con números.
 *
 * Antes el botón solo bajaba con la barra y seguía encima del texto que se leía. Ahora, mientras la barra está
 * escondida (se baja por una lista), el botón se sale por su borde y se vuelve transparente; vuelve junto con la
 * barra al subir o al llegar arriba. Al final de la lista queda el hueco `ESPACIO_PARA_LANZADOR`, para que lo último
 * se vea y se toque con el botón de vuelta.
 */

/** Cuánto sale hacia su borde: más que el ancho del botón de SER más su margen y su sombra, y que el ancho de la burbuja. */
export const RECORRIDO_PARA_SALIR = 160;

export interface EntradaDelFlotante {
  /** 0 = barra a la vista, 1 = escondida (la misma cifra que anima `BarraInferior`). */
  escondida: number;
  /** Lo que la barra le devuelve a la pantalla al esconderse. */
  altoQueGana: number;
  /** De qué borde de la pantalla cuelga el botón. */
  lado: 'derecha' | 'izquierda';
  /** «Reducir movimiento» del sistema: solo se desvanece, sin deslizarse. */
  reducirMovimiento: boolean;
}

export function posicionDelFlotante({ escondida, altoQueGana, lado, reducirMovimiento }: EntradaDelFlotante) {
  'worklet';
  const signo = lado === 'derecha' ? 1 : -1;
  return {
    translateX: reducirMovimiento ? 0 : signo * escondida * RECORRIDO_PARA_SALIR,
    translateY: reducirMovimiento ? 0 : escondida * altoQueGana,
    opacity: 1 - escondida,
  };
}
