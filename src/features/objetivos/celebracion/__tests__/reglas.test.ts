import { describe, expect, it } from '@jest/globals';

import type { RocaMaestraApi } from '../../types/objetivos.types';
import { contenidoDeLaSemana, contenidoDelFinal, metaDelFinal, terminoElPrograma, todasLasMetasCumplidas } from '../utils/reglas';

const ahora = new Date('2027-01-05T10:00:00-05:00');
const sinAcciones = { leidas: true, total: 0, pendientes: 0 };
const fin = (completadoEn: string, diasDespues = 0) => ({ completado: true, completadoEn, diasDespues });
const roca = (extra: Partial<RocaMaestraApi> = {}) =>
  ({ id: 'm1', eje: 'CUERPO', objetivo: 'Bajar', meta: 78, avance: 78, lineaBase: 84, unidad: 'kg', porcentaje: 100, ...extra }) as RocaMaestraApi;
const datos = { nombre: 'Camila Rojas', duracionDias: 120, plazo: '120 días', mejorRacha: 23, puntos: 1826, todasCumplidas: true };

// spec 058 FR-028
describe('cuándo terminó el programa', () => {
  it('el último día todavía se vive: con acciones pendientes (o sin ninguna) no terminó', () => {
    const hoy = fin('2027-01-05T00:30:00-05:00');
    expect(terminoElPrograma(hoy, ahora, sinAcciones)).toBe(false);
    expect(terminoElPrograma(hoy, ahora, { leidas: true, total: 3, pendientes: 1 })).toBe(false);
    expect(terminoElPrograma(hoy, ahora, { leidas: false, total: 3, pendientes: 0 })).toBe(false);
  });

  it('terminó al no quedar nada pendiente, al día siguiente o con `postProgramDay` ≥ 1', () => {
    const hoy = fin('2027-01-05T00:30:00-05:00');
    expect(terminoElPrograma(hoy, ahora, { leidas: true, total: 3, pendientes: 0 })).toBe(true);
    expect(terminoElPrograma(fin('2027-01-04T00:30:00-05:00'), ahora, sinAcciones)).toBe(true);
    expect(terminoElPrograma(fin('2027-01-05T00:30:00-05:00', 1), ahora, sinAcciones)).toBe(true);
    expect(terminoElPrograma({ completado: false, completadoEn: null, diasDespues: 0 }, ahora, sinAcciones)).toBe(false);
  });
});

// spec 058 FR-028
describe('qué dice al final', () => {
  it('meta cumplida: nombre, plazo real y las cifras que hay', () => {
    const c = contenidoDelFinal({ ...datos, meta: roca() });
    expect(c).toMatchObject({ escena: 'final', ceja: 'Día 120 de 120', titulo: 'Llegaste a tu meta, Camila', linea: 'Bajaste de 84 a 78 kg.' });
    expect(c.cifras).toEqual([{ valor: '120', rotulo: 'Días' }, { valor: '23', rotulo: 'Mejor racha' }, { valor: '1\u00A0826', rotulo: 'Puntos' }]);
    expect(contenidoDelFinal({ ...datos, meta: roca(), mejorRacha: 0, puntos: null }).cifras).toEqual([{ valor: '120', rotulo: 'Días' }]);
  });

  it('sin llegar al 100 %: cuánto avanzó y la barra Inicio · Hoy · Meta', () => {
    const c = contenidoDelFinal({ ...datos, todasCumplidas: false, meta: roca({ avance: 80, porcentaje: 67 }) });
    expect(c).toMatchObject({ escena: 'casi', titulo: 'Terminaste tus 120 días, Camila', linea: 'Avanzaste 4 de los 6 kg de tu meta.' });
    expect(c.barra).toEqual({ porcentaje: 67, extremos: ['Inicio · 84', 'Hoy · 80', 'Meta · 78'] });
  });

  it('la escena grande es solo con TODAS las metas al 100 %; las que no tienen número no cuentan', () => {
    const cualitativa = roca({ eje: 'RELACIONES', meta: null, porcentaje: null });
    expect(todasLasMetasCumplidas([roca(), roca({ eje: 'TRABAJO' }), cualitativa])).toBe(true);
    expect(todasLasMetasCumplidas([roca(), roca({ eje: 'TRABAJO', porcentaje: 80 })])).toBe(false);
    expect(todasLasMetasCumplidas([cualitativa])).toBe(false);
    expect(contenidoDelFinal({ ...datos, todasCumplidas: false, meta: roca() }).escena).toBe('casi');
  });

  it('sin meta medible no se inventa ni frase ni barra, y «1 año» se dice bien', () => {
    const c = contenidoDelFinal({ ...datos, plazo: '1 año', meta: null });
    expect(c).toMatchObject({ escena: 'casi', titulo: 'Terminaste tu año, Camila', linea: null, barra: null });
  });

  it('la meta es la del primer eje de la persona con un porcentaje', () => {
    const rocas = [roca({ id: 'a', eje: 'CUERPO' }), roca({ id: 'b', eje: 'TRABAJO' }), roca({ id: 'c', eje: 'RELACIONES', meta: null, porcentaje: null })];
    expect(metaDelFinal(rocas, ['RELACIONES', 'TRABAJO', 'CUERPO'])?.id).toBe('b');
  });
});

// spec 058 FR-029
describe('qué dice al cerrar la semana', () => {
  const base = { numeroSemana: 3, ejes: ['CUERPO' as const], nota: 9, correccion: 'Empezar antes' };

  it('con todas las acciones', () => {
    const c = contenidoDeLaSemana({ ...base, acciones: { hechas: 5, total: 5 } });
    expect(c).toMatchObject({ escena: 'semana', ceja: 'Semana 3 · Cuerpo', titulo: 'Semana cerrada', linea: 'Cumpliste todas tus acciones.' });
    expect(c.cifras).toEqual([{ valor: '5/5', rotulo: 'Acciones' }, { valor: '9/10', rotulo: 'Tu nota' }]);
  });

  it('con varias áreas, el título va sin el área y la nota es el promedio', () => {
    const c = contenidoDeLaSemana({ ...base, ejes: ['CUERPO', 'TRABAJO'], nota: 7.5, acciones: { hechas: 6, total: 6 } });
    expect(c.ceja).toBe('Semana 3');
    expect(c.cifras[1]).toEqual({ valor: '7.5/10', rotulo: 'Tu nota' });
  });

  it('a medias, sin reproche; y sin saber las acciones no se dibujan', () => {
    expect(contenidoDeLaSemana({ ...base, acciones: { hechas: 3, total: 5 } }).linea).toBe('Cumpliste 3 de 5. La próxima: empezar antes.');
    const c = contenidoDeLaSemana({ ...base, acciones: null });
    expect(c.linea).toBeNull();
    expect(c.cifras).toEqual([{ valor: '9/10', rotulo: 'Tu nota' }]);
  });
});
