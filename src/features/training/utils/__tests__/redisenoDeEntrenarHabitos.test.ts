import { describe, expect, it } from '@jest/globals';
import { DIAS_DEL_PLAN, type DiaDelPlan } from '../../../habits/utils/semanaDelPlan';
import { momentoDelDia, estadoDeLaFila, horaDeMinutos, horaDelAviso, posicionEnElDial, vecinoDe } from '../filaDeLaDimension';
import {
  ERROR_SIN_DIAS,
  ERROR_SIN_NOMBRE,
  REPETICIONES_RAPIDAS,
  errorDelNuevoHabito,
  etiquetaDeRepeticion,
} from '../nuevoHabito';
import { subtituloDeLaDimension } from '../../data/dimensiones';

const dias = (...d: DiaDelPlan[]) => new Set<DiaDelPlan>(d);

describe('vista de una dimensión: el estado de cada fila', () => {
  const base = { pausado: false, pausaSoloHoy: false, tieneHora: true, avisos: 1, horasDistintasPorDia: false };
  it('con aviso → «Con alarma»; sin aviso → «Sin alarma»', () => {
    expect(estadoDeLaFila(base)).toBe('Con alarma');
    expect(estadoDeLaFila({ ...base, avisos: 0 })).toBe('Sin alarma');
  });
  it('lo pausado se dice como pausa, «solo hoy» aparte', () => {
    expect(estadoDeLaFila({ ...base, pausado: true })).toBe('En pausa');
    expect(estadoDeLaFila({ ...base, pausado: true, pausaSoloHoy: true })).toBe('Pausa por hoy');
  });
  it('sin hora → «Elegir hora» (aunque tenga avisos); la pausa manda sobre todo', () => {
    expect(estadoDeLaFila({ ...base, tieneHora: false })).toBe('Elegir hora');
    expect(estadoDeLaFila({ ...base, tieneHora: false, pausado: true })).toBe('En pausa');
  });
  it('horas distintas según el día → «Según el día»', () => {
    expect(estadoDeLaFila({ ...base, horasDistintasPorDia: true })).toBe('Según el día');
  });
});

describe('agrupar por hora', () => {
  it('Mañana antes de las 12, Tarde antes de las 18, Noche después', () => {
    expect(momentoDelDia(5 * 60, false)).toBe('Mañana');
    expect(momentoDelDia(11 * 60 + 59, false)).toBe('Mañana');
    expect(momentoDelDia(12 * 60, false)).toBe('Tarde');
    expect(momentoDelDia(17 * 60 + 59, false)).toBe('Tarde');
    expect(momentoDelDia(18 * 60, false)).toBe('Noche');
    expect(momentoDelDia(23 * 60, false)).toBe('Noche');
  });
  it('sin hora y en pausa van aparte', () => {
    expect(momentoDelDia(null, false)).toBe('Sin hora');
    expect(momentoDelDia(6 * 60, true)).toBe('En pausa');
    expect(momentoDelDia(null, true)).toBe('En pausa');
  });
});

describe('Horario: avisos y dial', () => {
  it('la hora del aviso es la del hábito menos su antelación, dando la vuelta al día', () => {
    expect(horaDelAviso(7 * 60, 10)).toBe('06:50');
    expect(horaDelAviso(7 * 60, 0)).toBe('07:00');
    expect(horaDelAviso(10, 30)).toBe('23:40');
    expect(horaDeMinutos(1440 + 5)).toBe('00:05');
  });
  it('el dial es de 12 horas: a las 06:00 el punto va abajo; a las 18:00, igual', () => {
    expect(posicionEnElDial(0, 0)).toEqual({ grados: 0, rayasEncendidas: 0 });
    expect(posicionEnElDial(6, 0)).toEqual({ grados: 180, rayasEncendidas: 30 });
    expect(posicionEnElDial(18, 0)).toEqual({ grados: 180, rayasEncendidas: 30 });
    expect(posicionEnElDial(3, 30).grados).toBeCloseTo(105);
    expect(posicionEnElDial(12, 0).grados).toBe(0);
  });
  it('‹ › pasan al hábito anterior o siguiente y dan la vuelta; con uno solo no hay a dónde ir', () => {
    expect(vecinoDe(['a', 'b', 'c'], 0, 1)).toBe('b');
    expect(vecinoDe(['a', 'b', 'c'], 2, 1)).toBe('a');
    expect(vecinoDe(['a', 'b', 'c'], 0, -1)).toBe('c');
    expect(vecinoDe(['a'], 0, 1)).toBeNull();
    expect(vecinoDe([], -1, 1)).toBeNull();
    expect(vecinoDe(['a', 'b'], -1, 1)).toBeNull();
  });
});

describe('Nuevo hábito', () => {
  it('las etiquetas de repetición', () => {
    expect(etiquetaDeRepeticion(dias(...DIAS_DEL_PLAN))).toBe('Todos los días');
    expect(etiquetaDeRepeticion(dias('LUN', 'MAR', 'MIÉ', 'JUE', 'VIE'))).toBe('De lunes a viernes');
    expect(etiquetaDeRepeticion(dias('SÁB', 'DOM'))).toBe('Fin de semana');
    expect(etiquetaDeRepeticion(dias('VIE', 'LUN', 'MIÉ'))).toBe('Lun, Mié, Vie');
    expect(etiquetaDeRepeticion(dias())).toBe('Elige los días');
  });
  it('los atajos producen exactamente su etiqueta', () => {
    for (const r of REPETICIONES_RAPIDAS) expect(etiquetaDeRepeticion(new Set(r.dias))).toBe(r.etiqueta);
  });
  it('valida el nombre primero y luego los días, con los textos del mockup', () => {
    expect(errorDelNuevoHabito('   ', dias('LUN'))).toEqual({ campo: 'nombre', texto: ERROR_SIN_NOMBRE });
    expect(errorDelNuevoHabito('', dias())).toEqual({ campo: 'nombre', texto: 'Escribe el nombre de tu hábito.' });
    expect(errorDelNuevoHabito('Caminar 30 minutos', dias())).toEqual({ campo: 'dias', texto: ERROR_SIN_DIAS });
    expect(ERROR_SIN_DIAS).toBe('Elige al menos un día.');
    expect(errorDelNuevoHabito('Caminar 30 minutos', dias('LUN'))).toBeNull();
  });
});

describe('Tus prácticas: la línea de cada dimensión', () => {
  it('son los textos del mockup; una dimensión de otra formación conserva la suya', () => {
    expect(subtituloDeLaDimension({ key: 'CUERPO', sub: 'x' })).toBe('Fuerza, movilidad y energía');
    expect(subtituloDeLaDimension({ key: 'MENTE', sub: 'x' })).toBe('Enfoque y aprendizaje');
    expect(subtituloDeLaDimension({ key: 'EMOCIONES', sub: 'x' })).toBe('Relaciones y propósito');
    expect(subtituloDeLaDimension({ key: 'ESPÍRITU', sub: 'x' })).toBe('Fe y gratitud');
    expect(subtituloDeLaDimension({ key: 'VIDA Y NEGOCIO', sub: 'x' })).toBe('Hábitos y estrategia');
    expect(subtituloDeLaDimension({ key: 'DIPLOMADO_ESTUDIO', sub: 'Lo suyo' })).toBe('Lo suyo');
  });
});
