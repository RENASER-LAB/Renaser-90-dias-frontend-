/** Qué parte del dibujo entra en el cuadrado que pide la pantalla, y cuánto se sale el lienzo para que saltar o saludar no se corte. */
export const LADO_DEL_DIBUJO = 1062;
export const ORIGEN = { x: -41, y: -59 };
/** En proporción del lado: lo que el lienzo vivo se extiende a cada costado, hacia arriba y hacia abajo. No ocupa lugar en la pantalla. */
export const SOBRA = { lado: 0.22, arriba: 0.3, abajo: 0.03 };
/** Tope de cuadros por segundo: en una pantalla de 90 o 120 Hz no hace falta gastar más. */
export const CUADROS_POR_SEGUNDO = 60;
