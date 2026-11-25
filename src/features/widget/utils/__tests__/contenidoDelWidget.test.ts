import { describe, expect, it } from '@jest/globals';

import type { RocaDiariaApi } from '../../../objetivos/types/objetivos.types';
import {
  contenidoDelWidget,
  copiaParaElWidget,
  copiaSinPrograma,
  copiaSinSesion,
  copiaValida,
  rutaDelEnlaceDelWidget,
} from '../contenidoDelWidget';

const AHORA = new Date(2026, 10, 25, 10, 45); // 25/11/2026 10:45 local

function roca(p: Partial<RocaDiariaApi>): RocaDiariaApi {
  return {
    id: 'r1', fecha: '2026-11-25', posicion: 1, titulo: 'Caminar', descripcion: null, color: 'VERDE' as never, puntajeImpacto: 5,
    esDelegable: false, eje: 'CUERPO', rocaSemanalId: null, horaInicio: null, horaFin: null, completada: false, completadaEn: null,
    puntosOtorgados: 0, bloqueada: false, acciones: [], ...p,
  };
}

describe('contenidoDelWidget (spec 059)', () => {
  // spec 059 FR-001
  it('sin sesión pide entrar', () => {
    const c = contenidoDelWidget(copiaSinSesion(AHORA), AHORA);
    expect(c).toMatchObject({ tipo: 'SIN_SESION', texto: 'Entra a NaSer para ver tus acciones' });
  });

  // spec 059 FR-002
  it('sin programa o Día 0 no muestra acciones y abre Plan', () => {
    const c = contenidoDelWidget(copiaSinPrograma(AHORA), AHORA);
    expect(c.tipo).toBe('SIN_PROGRAMA');
    expect(c.tipo === 'SIN_PROGRAMA' && c.enlace).toBe('renaser://objetivos/2026-11-25');
  });

  // spec 059 FR-003
  it('sin acciones hoy dice «Agenda tus acciones de hoy» y abre Plan', () => {
    const c = contenidoDelWidget(copiaParaElWidget([], AHORA), AHORA);
    expect(c).toMatchObject({ tipo: 'SIN_ACCIONES', texto: 'Agenda tus acciones de hoy', enlace: 'renaser://objetivos/2026-11-25' });
  });

  // spec 059 FR-004
  it('con acciones: contador «N de M», cumplidas con check y la siguiente resaltada', () => {
    const copia = copiaParaElWidget(
      [
        roca({ id: 'a', titulo: 'Caminar', horaInicio: '06:30:00', completada: true, eje: 'CUERPO' }),
        roca({ id: 'b', titulo: 'Llamar a un cliente', horaInicio: '10:00:00', eje: 'TRABAJO', posicion: 1 }),
        roca({ id: 'c', titulo: 'Cenar con mi familia', horaInicio: '20:30:00', eje: 'RELACIONES', posicion: 1 }),
      ],
      AHORA,
    );
    const c = contenidoDelWidget(copia, AHORA);
    if (c.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect(c.encabezado).toBe('NaSer · hoy · 1 de 3');
    expect(c.visibles.map(v => [v.id, v.cumplida, v.esSiguiente])).toEqual([['a', true, false], ['b', false, true], ['c', false, false]]);
    expect(c.visibles[1].hora).toBe('10:00');
    expect(c.siguiente?.id).toBe('b');
    expect(c.actualizadoA).toBe('al 10:45');
  });

  // spec 059 FR-004
  it('con más de tres acciones muestra tres, sin perder la siguiente, y cuenta las que sobran', () => {
    const rocas = ['a', 'b', 'c', 'd', 'e'].map((id, i) =>
      roca({ id, posicion: i + 1, horaInicio: `0${i + 6}:00:00`, completada: i < 4 }),
    );
    const c = contenidoDelWidget(copiaParaElWidget(rocas, AHORA), AHORA);
    if (c.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect(c.visibles).toHaveLength(3);
    expect(c.visibles.some(v => v.esSiguiente)).toBe(true);
    expect(c.sobran).toBe(2);
  });

  // spec 059 FR-004
  it('todo cumplido: sin siguiente y lo marca', () => {
    const c = contenidoDelWidget(copiaParaElWidget([roca({ completada: true })], AHORA), AHORA);
    if (c.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect(c.todoCumplido).toBe(true);
    expect(c.siguiente).toBeNull();
    expect(c.encabezado).toBe('NaSer · hoy · 1 de 1');
  });

  // spec 059 FR-005
  it('tocar una acción lleva a su hoja; el resto, a Plan', () => {
    const c = contenidoDelWidget(copiaParaElWidget([roca({ id: 'b', eje: 'TRABAJO' })], AHORA), AHORA);
    if (c.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect(c.visibles[0].enlace).toBe('renaser://objetivos/2026-11-25?eje=TRABAJO');
    expect(c.enlaceDelPlan).toBe('renaser://objetivos/2026-11-25');
    expect(rutaDelEnlaceDelWidget(c.visibles[0].enlace)).toBe('/objetivos/2026-11-25?eje=TRABAJO');
    expect(rutaDelEnlaceDelWidget(c.enlaceDelPlan)).toBe('/objetivos/2026-11-25');
    expect(rutaDelEnlaceDelWidget('https://malo.example/objetivos/2026-11-25')).toBeNull();
    expect(rutaDelEnlaceDelWidget('renaser://entrar')).toBeNull();
  });

  // spec 059 FR-006
  it('una copia de otro día nunca se muestra como de hoy', () => {
    const ayer = copiaParaElWidget([roca({ id: 'a' })], new Date(2026, 10, 24, 22, 0));
    const c = contenidoDelWidget(ayer, AHORA);
    expect(c.tipo).toBe('SIN_ACCIONES');
    expect(c).toMatchObject({ actualizadoA: '' });
  });

  // spec 059 FR-006
  it('las acciones de otra fecha no entran en la copia de hoy', () => {
    const copia = copiaParaElWidget([roca({ id: 'a' }), roca({ id: 'x', fecha: '2026-11-26' })], AHORA);
    expect(copia.acciones.map(a => a.id)).toEqual(['a']);
  });

  // spec 059 FR-007
  it('sin copia o con una copia rota o de otra versión, pide abrir la app', () => {
    expect(contenidoDelWidget(null, AHORA).tipo).toBe('SIN_DATOS');
    expect(copiaValida({ version: 99 })).toBeNull();
    expect(copiaValida('basura')).toBeNull();
    expect(contenidoDelWidget(copiaValida(copiaSinSesion(AHORA)), AHORA).tipo).toBe('SIN_SESION');
  });
});
