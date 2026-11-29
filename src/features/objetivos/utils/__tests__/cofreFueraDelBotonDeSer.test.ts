/**
 * Issue #224 (caso de Plan, 28/11): al final de la ruta el cofre y su texto «Tu revisión abre el cofre» caían en la esquina de
 * abajo a la derecha, justo donde flota el botón de SER. Según cuántos niveles hubiera, el zigzag ponía el cofre a la derecha
 * (círculo bajo el botón) o a la izquierda con el texto corriendo hasta el borde derecho.
 *
 * Los números son los de un Pixel 6: 1080×2400 px a 3x = 360×800 dp, con el margen de 18 de una pantalla de 360 a 440.
 */
import { describe, expect, it } from '@jest/globals';

import { ANCHO_PARA_LANZADOR } from '../../../renasia/components/lugarDelLanzador';
import { DESPLAZAMIENTOS_DEL_ZIGZAG, anchoDeLaEtiqueta, posicionarLosNiveles, type NivelDeLaRuta } from '../rutaDelPlan';

const PANTALLA = 360;
const MARGEN = 18;
const RUTA = PANTALLA - 2 * MARGEN;
/** Desde dónde, contado desde el borde izquierdo de la pantalla, está la franja que ocupa el botón de SER. */
const FRANJA_DEL_BOTON = PANTALLA - ANCHO_PARA_LANZADOR;

const nivel = (clave: string, tipo: NivelDeLaRuta['tipo'], titulo = clave): NivelDeLaRuta =>
  ({ clave, tipo, titulo, detalle: '', icono: 'check', grande: false, alTocar: null, abierto: false }) as unknown as NivelDeLaRuta;

describe('el cofre al final de la ruta no cae bajo el botón de SER', () => {
  // Con 1 a 2×11 niveles delante del cofre se prueban todos los lugares del zigzag en los que podía caer.
  it.each(Array.from({ length: 2 * DESPLAZAMIENTOS_DEL_ZIGZAG.length }, (_, i) => i + 1))(
    'con %i niveles antes del cofre, su círculo y su texto quedan a la izquierda de la franja del botón',
    antes => {
      const niveles = [...Array.from({ length: antes }, (_, i) => nivel(`n${i}`, 'porHacer')), nivel('cofre', 'cofre', 'Revisión de la semana')];
      const { items } = posicionarLosNiveles(niveles);
      const cofre = items[items.length - 1];
      const centro = MARGEN + (cofre.xPorCiento / 100) * RUTA;
      const derechaDelCirculo = centro + cofre.ancho / 2;
      const anchoTexto = anchoDeLaEtiqueta(cofre, RUTA);
      const derechaDelTexto = cofre.etiquetaALaIzquierda ? centro - cofre.ancho / 2 - 8 : centro + cofre.ancho / 2 + 8 + anchoTexto;
      const izquierdaDelTexto = cofre.etiquetaALaIzquierda ? centro - cofre.ancho / 2 - 8 - anchoTexto : centro + cofre.ancho / 2 + 8;
      expect(derechaDelCirculo).toBeLessThanOrEqual(FRANJA_DEL_BOTON);
      expect(derechaDelTexto).toBeLessThanOrEqual(FRANJA_DEL_BOTON);
      // Y el texto no se sale por el otro lado.
      expect(izquierdaDelTexto).toBeGreaterThanOrEqual(MARGEN);
    }
  );

  it('el resto de los niveles sigue el zigzag de siempre', () => {
    const { items } = posicionarLosNiveles([nivel('a', 'porHacer'), nivel('b', 'porHacer'), nivel('c', 'porHacer')]);
    expect(items.map(i => i.xPorCiento)).toEqual([30, 54, 72]);
  });
});
