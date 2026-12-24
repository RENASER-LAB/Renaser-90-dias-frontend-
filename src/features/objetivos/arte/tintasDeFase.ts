import type { FaseConDibujo } from './dibujosDePlan';

/**
 * Los colores del texto sobre el dibujo de cada fase (franja y tarjetas de «Mi recorrido»), medidos en el mockup. Son del dibujo, no del
 * tema: de día el fondo es claro y de noche oscuro.
 */
export const TINTAS_DE_FASE: Record<FaseConDibujo, { dia: { rotulo: string; titulo: string }; noche: { rotulo: string; titulo: string } }> = {
  1: { dia: { rotulo: '#5E3011', titulo: '#5E3011' }, noche: { rotulo: '#FFEDC0', titulo: '#FFFEF9' } },
  2: { dia: { rotulo: '#245979', titulo: '#163E56' }, noche: { rotulo: '#FFEDC0', titulo: '#FFFEF9' } },
  3: { dia: { rotulo: '#0D483E', titulo: '#0D483E' }, noche: { rotulo: '#FFEDC0', titulo: '#FFFEF9' } },
  4: { dia: { rotulo: '#482F63', titulo: '#482F63' }, noche: { rotulo: '#FFEDC0', titulo: '#FFFEF9' } },
};
