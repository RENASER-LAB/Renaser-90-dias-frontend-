/** Qué gesto toca en cada momento (28/12) y que la duración declarada sea la de los dibujos. */
import { describe, expect, it, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';

import { ayerCumplio, comentarioDeLaBienvenida, duracionDelGesto, gestoDelCamino, gestoDeLaRonda } from '../utils/gestosDeAureo';

/** Lo que dura un AVIF animado: la caja `mdhd` de su primera pista (escala y duración, versión 0 o 1). */
function duracionDe(archivo: string): number {
  const d = fs.readFileSync(archivo);
  const i = d.indexOf('mdhd', 0, 'latin1') + 4;
  if (i < 4) throw new Error(`${archivo}: no es una animación`);
  const larga = d[i] === 1;
  const escala = d.readUInt32BE(i + (larga ? 20 : 12));
  return ((larga ? Number(d.readBigUInt64BE(i + 24)) : d.readUInt32BE(i + 16)) * 1000) / escala;
}

/** Ancho y alto: en AVIF, la caja `ispe`; en WebP, el lienzo (`VP8X`). */
function medidasDe(archivo: string): { ancho: number; alto: number; kb: number } {
  const d = fs.readFileSync(archivo);
  const kb = Math.round(d.length / 1024);
  if (archivo.endsWith('.avif')) {
    const i = d.indexOf('ispe', 0, 'latin1') + 8;
    return { ancho: d.readUInt32BE(i), alto: d.readUInt32BE(i + 4), kb };
  }
  if (d.toString('latin1', 12, 16) !== 'VP8X') throw new Error(`${archivo}: sin cabecera VP8X (¿perdió la transparencia?)`);
  return { ancho: d.readUIntLE(24, 3) + 1, alto: d.readUIntLE(27, 3) + 1, kb };
}

describe('los gestos de Áureo', () => {
  it('ningún dibujo se estira en un teléfono: miden 640 px (213 dp a densidad 3) sin pasarse de peso (#371)', () => {
    const carpeta = path.join(__dirname, '../../../../assets/aureo');
    const dibujos = fs.readdirSync(carpeta).filter(f => /\.(avif|webp)$/.test(f));
    expect(dibujos).toHaveLength(26);
    let total = 0;
    for (const f of dibujos) {
      const { ancho, alto, kb } = medidasDe(path.join(carpeta, f));
      const lado = f.startsWith('llega') ? 738 : 640; // la llegada usa un lienzo más ancho, a la misma escala
      expect([f, ancho, alto]).toEqual([f, lado, lado]);
      expect([f, kb <= (f.includes('quieto') ? 60 : 650)]).toEqual([f, true]);
      total += kb;
    }
    // Todos bajan al teléfono con cada actualización que los cambie, también con mala señal: llegaron a pesar 17 MB (dueño, 29/12).
    expect(total).toBeLessThan(5.5 * 1024);
  });

  it('la vuelta declarada es la de cada dibujo animado, y la llegada se ve una sola vez', () => {
    const carpeta = path.join(__dirname, '../../../../assets/aureo');
    const animados = fs.readdirSync(carpeta).filter(f => f.endsWith('.avif'));
    expect(animados).toHaveLength(14);
    for (const f of animados) {
      const gesto = f.replace(/(-navidad)?\.avif$/, '') as Parameters<typeof duracionDelGesto>[0];
      // El último cuadro de la llegada dura 2960 ms de más: nunca se la ve empezar otra vez.
      const deMas = gesto === 'llega' ? 2960 : 0;
      expect([f, duracionDe(path.join(carpeta, f))]).toEqual([f, duracionDelGesto(gesto) + deMas]);
    }
  });

  it('en la Bienvenida celebra si ayer cumplió; si no, piensa con el día sin armar; si no, nada', () => {
    expect(comentarioDeLaBienvenida({ ayerCumplio: true, sinArmarElDia: true })).toBe('celebra');
    expect(comentarioDeLaBienvenida({ ayerCumplio: false, sinArmarElDia: true })).toBe('piensa');
    expect(comentarioDeLaBienvenida({ ayerCumplio: false, sinArmarElDia: false })).toBeNull();
  });

  it('«ayer cumplió» es solo el día de ayer medido al 100 %', () => {
    const hoy = new Date(2027, 0, 1, 9);
    expect(ayerCumplio(hoy, [{ fecha: '2026-12-31', estado: 'MEDIDO', porcentaje: 100 }])).toBe(true);
    expect(ayerCumplio(hoy, [{ fecha: '2026-12-31', estado: 'MEDIDO', porcentaje: 99 }])).toBe(false);
    expect(ayerCumplio(hoy, [{ fecha: '2026-12-30', estado: 'MEDIDO', porcentaje: 100 }])).toBe(false);
    expect(ayerCumplio(hoy, null)).toBe(false);
  });

  it('en el camino de Plan piensa si falta armar, celebra lo recién cumplido y si no está en reposo', () => {
    expect(gestoDelCamino('arma', false)).toBe('piensa');
    expect(gestoDelCamino('metas', false)).toBe('piensa');
    expect(gestoDelCamino('siguiente', false)).toBe('reposo');
    expect(gestoDelCamino('siguiente', true)).toBe('celebra');
  });
});
