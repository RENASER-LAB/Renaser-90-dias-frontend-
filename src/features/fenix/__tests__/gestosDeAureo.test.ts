/** Qué gesto toca en cada momento (28/12) y que la duración declarada sea la de los dibujos. */
import { describe, expect, it, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';

import { ayerCumplio, comentarioDeLaBienvenida, DURACION_DEL_GESTO_MS, gestoDelCamino } from '../utils/gestosDeAureo';

/** Suma lo que dura cada cuadro (`ANMF`) de un webp animado. */
function duracionDe(archivo: string): number {
  const d = fs.readFileSync(archivo);
  let total = 0;
  for (let i = 12; i + 8 <= d.length; ) {
    const largo = d.readUInt32LE(i + 4);
    if (d.toString('latin1', i, i + 4) === 'ANMF') total += d.readUIntLE(i + 20, 3);
    i += 8 + largo + (largo % 2);
  }
  return total;
}

describe('los gestos de Áureo', () => {
  it('la vuelta declarada es la de los doce dibujos animados', () => {
    const carpeta = path.join(__dirname, '../../../../assets/aureo');
    const animados = fs.readdirSync(carpeta).filter(f => !f.includes('quieto'));
    expect(animados).toHaveLength(12);
    for (const f of animados) expect([f, duracionDe(path.join(carpeta, f))]).toEqual([f, DURACION_DEL_GESTO_MS]);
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
