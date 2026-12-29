/** El modo oscuro es negro puro y neutro (dueño, 2026-12-29: el amarronado «no hace ver lo elegante que es la app en modo claro»). */
import { describe, expect, it } from '@jest/globals';

import { dark, light, type Palette } from '../tokens';

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const luz = (hex: string) => {
  const [r, g, b] = rgb(hex).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [clara, oscura] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (oscura + 0.05);
};
const TEXTOS = ['text', 'textSoft', 'goldInk', 'micro', 'success', 'danger', 'tabInactive', 'chevron'] as const satisfies readonly (keyof Palette)[];
const FONDOS = ['bg', 'cardBg', 'cardBgAlt', 'discoNeutro', 'goldWash'] as const satisfies readonly (keyof Palette)[];

describe('el modo oscuro', () => {
  it('el fondo es negro puro, como en claro es blanco puro', () => {
    expect(dark.bg).toBe('#000000');
    expect(light.bg).toBe('#FFFFFF');
  });

  it('las superficies, las líneas y el texto son neutros: nada de marrón', () => {
    for (const clave of ['canvas', 'cardBg', 'cardBgAlt', 'border', 'divider', 'text', 'textSoft', 'discoNeutro', 'rielApagado'] as const) {
      const [r, , b] = rgb(dark[clave]);
      // El marrón tiene más rojo que azul.
      expect([clave, r - b <= 0]).toEqual([clave, true]);
    }
  });

  it('todo texto se lee sobre cualquier superficie: 4,5 : 1 o más', () => {
    for (const t of TEXTOS) for (const f of FONDOS) expect([t, f, contraste(dark[t], dark[f]) >= 4.5]).toEqual([t, f, true]);
  });
});
