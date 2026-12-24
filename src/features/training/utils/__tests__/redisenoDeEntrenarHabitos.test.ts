import { describe, expect, it } from '@jest/globals';
import { DIAS_DEL_PLAN, type DiaDelPlan } from '../../../habits/utils/semanaDelPlan';
import { tonosDelHorario, tonoVecino } from '../comoSuena';
import { momentoDelDia, estadoDeLaFila, horaDeMinutos, horaDelAviso, posicionEnElDial, vecinoDe, centroDelPunto, minutosDesdeElDial, tocaElPunto, RAYAS_DEL_DIAL } from '../filaDeLaDimension';
import {
  ERROR_SIN_DIAS,
  ERROR_SIN_NOMBRE,
  REPETICIONES_RAPIDAS,
  errorDelNuevoHabito,
  cuandoTocaElHabitoNuevo,
  etiquetaDeRepeticion,
  primerDiaDelHabito,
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
  it('el dial es un reloj de 24 horas: la medianoche arriba, las 06:00 a la derecha y el mediodía abajo', () => {
    expect(posicionEnElDial(0, 0)).toEqual({ grados: 0, rayasEncendidas: 1 });
    expect(posicionEnElDial(6, 0)).toEqual({ grados: 90, rayasEncendidas: 25 });
    expect(posicionEnElDial(12, 0)).toEqual({ grados: 180, rayasEncendidas: 49 });
    expect(posicionEnElDial(23, 59).rayasEncendidas).toBe(RAYAS_DEL_DIAL);
  });
  it('arrastrar el punto: de 5 en 5 minutos, la misma hora ida y vuelta, y nada cerca del centro', () => {
    for (const minutos of [0, 5, 6 * 60, 7 * 60 + 35, 12 * 60, 18 * 60, 23 * 60 + 40]) {
      const { x, y } = centroDelPunto(minutos, 188);
      expect(minutosDesdeElDial(x, y, 188)).toBe(minutos);
    }
    expect(minutosDesdeElDial(188 / 2, 4, 188)).toBe(0); // arriba del todo es la medianoche, no las 24:00
    const casiMedianoche = centroDelPunto(23 * 60 + 55, 188);
    expect(minutosDesdeElDial(casiMedianoche.x, casiMedianoche.y, 188)).toBe(23 * 60 + 40); // el servidor no acepta más tarde (D-122)
    expect(minutosDesdeElDial(96, 90, 188)).toBeNull();
  });
  it('solo se agarra desde el punto: el resto del dial sigue desplazando la pantalla', () => {
    const punto = centroDelPunto(7 * 60, 188);
    expect(tocaElPunto(punto.x + 12, punto.y - 10, 7 * 60, 188)).toBe(true);
    const enfrente = centroDelPunto(19 * 60, 188);
    expect(tocaElPunto(enfrente.x, enfrente.y, 7 * 60, 188)).toBe(false);
    expect(tocaElPunto(94, 94, 7 * 60, 188)).toBe(false);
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
    expect(etiquetaDeRepeticion(dias('VIE', 'LUN', 'MIÉ'))).toBe('Lun · Mié · Vie');
    expect(etiquetaDeRepeticion(dias('JUE'))).toBe('Jueves');
    // Más de tres no cabe en la tarjeta: se cuentan, y el lector de pantalla los oye todos.
    expect(etiquetaDeRepeticion(dias('LUN', 'MAR', 'JUE', 'SÁB'))).toBe('4 días por semana');
    expect(etiquetaDeRepeticion(dias('LUN', 'MAR', 'JUE', 'SÁB'), true)).toBe('Lun · Mar · Jue · Sáb');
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

describe('Hábito creado', () => {
  const lunes = new Date(2026, 11, 21, 16, 30);
  it('el primer día en que toca: hoy cuenta (el servidor lo suma a la lista de hoy) y, si no es de hoy, el próximo', () => {
    expect(primerDiaDelHabito(dias(...DIAS_DEL_PLAN), lunes)).toBe('2026-12-21');
    expect(primerDiaDelHabito(dias('MIÉ', 'VIE'), lunes)).toBe('2026-12-23');
    expect(primerDiaDelHabito(dias('DOM'), lunes)).toBe('2026-12-27');
    expect(primerDiaDelHabito(dias('LUN'), new Date(2026, 11, 22))).toBe('2026-12-28');
  });
  it('dice cuándo, en castellano y con el mes corto', () => {
    expect(cuandoTocaElHabitoNuevo({ fecha: '2026-12-23', hora: '06:00' })).toBe('Miércoles 23 dic · 06:00');
    expect(cuandoTocaElHabitoNuevo({ fecha: '2027-01-02', hora: '21:15' })).toBe('Sábado 2 ene · 21:15');
  });
});

describe('Tono ‹ ›', () => {
  it('recorre los tonos de melodía y da la vuelta; «Voz» y «Solo vibrar» son botones de al lado, no tonos', () => {
    const TONOS_DEL_HORARIO = tonosDelHorario('sistema');
    expect(TONOS_DEL_HORARIO).toContain('alertar-nuevo-dia');
    expect(TONOS_DEL_HORARIO).not.toContain('alertar-amanecer');
    expect(TONOS_DEL_HORARIO).not.toContain('voz');
    expect(TONOS_DEL_HORARIO).not.toContain('vibrar');
    const ultimo = TONOS_DEL_HORARIO[TONOS_DEL_HORARIO.length - 1];
    expect(tonoVecino(TONOS_DEL_HORARIO[0], -1)).toBe(ultimo);
    expect(tonoVecino(ultimo, 1)).toBe(TONOS_DEL_HORARIO[0]);
    expect(tonoVecino(tonoVecino('alertar-imparable', 1), -1)).toBe('alertar-imparable');
    // Quien venía con «Voz» entra por el primero.
    expect(tonoVecino('voz', 1)).toBe(TONOS_DEL_HORARIO[0]);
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
