import type { TextStyle } from 'react-native';

import { fuentes } from '../../../../theme/fuentes';
import { esNavidadEnPlan } from '../../arte/paletaDePlan';
import type { EjeObjetivo } from '../../types/objetivos.types';

/**
 * El estilo de las hojas de Plan (2026-12-22, mockup `renaser-inicio.html`): Nunito, filas sin tarjeta separadas por una línea y
 * cifras grandes. Los colores salen del tema; solo son propios los puntos de cada eje y el texto de las franjas (que se ven igual en
 * claro y en oscuro, porque el dibujo de fondo es el mismo).
 */
export const letra = {
  seccion: { fontFamily: fuentes.redondaFuerte, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  grande: { fontFamily: fuentes.redondaFuerte, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  cifra: { fontFamily: fuentes.redondaFuerte, fontSize: 32, lineHeight: 38, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  fila: { fontFamily: fuentes.redondaFuerte, fontSize: 16, lineHeight: 20, letterSpacing: -0.3 },
  texto: { fontFamily: fuentes.redonda, fontSize: 15, lineHeight: 21, letterSpacing: 0 },
  detalle: { fontFamily: fuentes.redonda, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  boton: { fontFamily: fuentes.redondaFuerte, fontSize: 16, letterSpacing: 0 },
} satisfies Record<string, TextStyle>;

/** El punto de cada eje en las tiras de días. Nunca va solo: el lector de pantalla oye el nombre del eje. */
export const COLOR_DEL_EJE: Record<EjeObjetivo, string> = { CUERPO: '#E8951E', TRABAJO: '#2A8C84', RELACIONES: '#A96A98' };

/** El texto sobre cada franja (fondo claro fijo, salvo la del cierre, que es de noche). */
export const TINTA_DE_LA_FRANJA = { meta: '#593315', mes: '#0F4E46', 'semana-que-viene': '#14334A', cierre: '#FFFFFF' } as const;

/** Si hoy toca el juego de Navidad de Plan (1 de diciembre a 6 de enero). */
export function usarNavidad(ahora: Date = new Date()): boolean {
  return esNavidadEnPlan(ahora);
}
