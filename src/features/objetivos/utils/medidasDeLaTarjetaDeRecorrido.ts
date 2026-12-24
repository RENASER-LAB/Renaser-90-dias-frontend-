import { escalaDeLetra } from '../../../theme/topeDeLetra';

/**
 * Cuánto mide el texto de una tarjeta de «Mi recorrido» (spec 058 FR-020), como `medidasDeLaTarjetaDeFase` en Yo: **el texto no pisa al
 * animal ni se sale**. El animal va dibujado desde el 64 % del ancho, así que la columna termina antes; y el nombre baja de tamaño hasta que
 * entra en el alto de la tarjeta (a 320 dp con letra 1,2, «Sistema de Alto Rendimiento»).
 */
const PROPORCION = 357 / 975;
const COMIENZO_DEL_TEXTO = 16;
const FIN_DEL_TEXTO = 0.63;
/** Ancho medio de una letra de Nunito 800, como fracción de su tamaño (redondeado hacia arriba). */
const ANCHO_DE_LETRA = 0.58;
const TAMANOS = [20, 18, 16.5, 15.5] as const;
/** Rótulo (15), los dos aires (4 + 4) y el estado (22); todo crece con la letra. */
const RESTO = 45;
const AIRE_DE_ARRIBA_Y_ABAJO = 4;

function lineasDe(texto: string, ancho: number, tamano: number): number {
  const porLinea = Math.max(1, Math.floor(ancho / (tamano * ANCHO_DE_LETRA)));
  let lineas = 1;
  let usadas = 0;
  for (const palabra of texto.split(' ')) {
    const largo = usadas === 0 ? palabra.length : usadas + 1 + palabra.length;
    if (largo <= porLinea || usadas === 0) usadas = largo;
    else {
      lineas += 1;
      usadas = palabra.length;
    }
  }
  return lineas;
}

export function medidasDeLaTarjetaDeRecorrido(anchoDeLaTarjeta: number, fontScale: number, nombre: string) {
  const escala = escalaDeLetra(fontScale);
  const altoDeLaTarjeta = anchoDeLaTarjeta * PROPORCION;
  const anchoDelTexto = Math.floor(anchoDeLaTarjeta * FIN_DEL_TEXTO) - COMIENZO_DEL_TEXTO;
  const probar = (tamanoDelNombre: number) => {
    const lineas = lineasDe(nombre, anchoDelTexto, tamanoDelNombre * escala);
    const interlinea = tamanoDelNombre + 1.5;
    return { tamanoDelNombre, interlinea, lineas, altoNecesario: AIRE_DE_ARRIBA_Y_ABAJO + (RESTO + lineas * interlinea) * escala };
  };
  const elegido = TAMANOS.map(probar).find(m => m.altoNecesario <= altoDeLaTarjeta) ?? probar(TAMANOS[TAMANOS.length - 1]);
  return { ...elegido, anchoDelTexto, altoDeLaTarjeta };
}
