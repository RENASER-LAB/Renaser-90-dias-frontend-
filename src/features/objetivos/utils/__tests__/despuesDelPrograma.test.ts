import { describe, expect, it } from '@jest/globals';

import { llegoAlUltimoDia, semanaQueSeArmaDespues, ultimoDiaDelPrograma, fechasDeLaSemanaEnCurso } from '../despuesDelPrograma';
import { estadoDeLaSemana, sePuedeOrganizar } from '../mesDelPrograma';
import { loQueViene } from '../rutaDelPlan';

// 2026-12-28 es lunes; 2026-12-27, domingo.
const LUNES = new Date(2026, 11, 28, 12);
const DOMINGO = new Date(2026, 11, 27, 12);
const SEMANA = { numero: 18, inicio: '2026-12-28', fin: '2027-01-03', diaUno: '2026-09-01' };

const entrada = (diaPrograma: number, numeroSemana: number, duracionDias = 90) => ({
  numeroSemana,
  numeroMes: 3,
  diaPrograma,
  duracionDias,
  armaLaQueEmpieza: false,
  queEmpiezaArmada: false,
  hoy: LUNES,
  objetivoDelMes: () => null,
  meta: null,
});

describe('después del último día (spec 065)', () => {
  it('spec 065 FR-015: solo desde el último día, con la duración de cada persona', () => {
    expect(llegoAlUltimoDia(89, 90)).toBe(false);
    expect(llegoAlUltimoDia(90, 90)).toBe(true);
    expect(llegoAlUltimoDia(90, 365)).toBe(false);
    expect(llegoAlUltimoDia(30, 30)).toBe(true);
    expect(llegoAlUltimoDia(0, undefined)).toBe(false);
  });

  it('spec 065 FR-012: el domingo se arma la semana siguiente; el resto de la semana, la de hoy', () => {
    expect(semanaQueSeArmaDespues(17, DOMINGO)).toBe(18);
    expect(semanaQueSeArmaDespues(18, LUNES)).toBe(18);
    expect(semanaQueSeArmaDespues(53, DOMINGO)).toBe(53);
  });

  it('spec 065 FR-010: las fechas salen del servidor y las del programa no se corren', () => {
    expect(fechasDeLaSemanaEnCurso(SEMANA)).toEqual({ desde: LUNES, hasta: new Date(2027, 0, 3, 12) });
    expect(ultimoDiaDelPrograma(SEMANA, 90)).toEqual(new Date(2026, 10, 29, 12));
  });

  it('spec 065 FR-013: en el plan del mes las semanas del programa quedan como pasadas', () => {
    expect(estadoDeLaSemana(13, 90, LUNES, null, 90, 18)).toBe('pasada-sin-objetivo');
    expect(sePuedeOrganizar(13, 90, LUNES, 90, 18)).toBe(false);
  });

  it('spec 065 FR-014: el camino sigue mostrando la semana que viene; en curso, la última sigue siendo la última', () => {
    expect(loQueViene(entrada(90, 18)).map(i => i.clave)).toEqual(['semana-19', 'meta']);
    expect(loQueViene(entrada(89, 13)).map(i => i.clave)).toEqual(['meta']);
  });
});
