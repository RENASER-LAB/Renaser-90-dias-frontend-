import { describe, expect, it } from '@jest/globals';

import type { SpiritDayApi, SpiritStatusApi } from '../../types/spirit.types';
import { motivoSinPastilla } from '../motivoSinPastilla';

const estado = (actual: number | null): SpiritStatusApi => ({
  currentDay: actual,
  days: [28, 29, 30, 31].map(day => ({ day, state: actual !== null && day <= actual ? 'missed' : 'locked' }) as SpiritDayApi),
});
const a = (hora: number) => new Date(2026, 11, 24, hora);

describe('motivoSinPastilla (#358)', () => {
  it('quien ya tuvo audios no lee «a partir del día 8»: vuelve mañana', () => {
    expect(motivoSinPastilla(estado(30), a(11))).toBe('Hoy no hay Pastilla nueva. Vuelve mañana desde las 7:00.');
  });

  it('antes de las 7:00 dice que la de hoy todavía no sale', () => {
    expect(motivoSinPastilla(estado(30), a(6))).toBe('La Pastilla de hoy sale a las 7:00.');
  });

  it('con el último del catálogo no promete otra', () => {
    expect(motivoSinPastilla(estado(31), a(11))).toBe('Ya recorriste todas las Pastillas.');
  });

  it('quien nunca tuvo una sí lee desde qué día aparece', () => {
    expect(motivoSinPastilla(estado(null), a(11))).toMatch(/a partir del día 8/);
    expect(motivoSinPastilla(null, a(11))).toMatch(/a partir del día 8/);
  });
});
