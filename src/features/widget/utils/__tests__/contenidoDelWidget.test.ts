import { describe, expect, it } from '@jest/globals';

import type { RocaDiariaApi } from '../../../objetivos/types/objetivos.types';
import {
  contenidoDelWidget,
  copiaParaElWidget,
  copiaSinPrograma,
  copiaSinSesion,
  copiaValida,
  datosDelPrograma,
  programaDelWidget,
  rutaDelEnlaceDelWidget,
  tituloDelDia,
  ventanaDeLaRuta,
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
  it('la ruta muestra la anterior, la siguiente y la que viene después', () => {
    const rocas = ['a', 'b', 'c', 'd', 'e'].map((id, i) => roca({ id, posicion: i + 1, horaInicio: `0${i + 6}:00:00`, completada: i < 2 }));
    const c = contenidoDelWidget(copiaParaElWidget(rocas, AHORA), AHORA);
    if (c.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect(c.visibles.map(v => v.id)).toEqual(['b', 'c', 'd']);
    expect(c.visibles[1].esSiguiente).toBe(true);
    expect(ventanaDeLaRuta(5, 0)).toBe(0);
    expect(ventanaDeLaRuta(5, 4)).toBe(2);
    expect(ventanaDeLaRuta(5, -1)).toBe(2);
    expect(ventanaDeLaRuta(2, 1)).toBe(0);
  });

  // spec 059 FR-011
  it('día cumplido: «3 de 3» y, si la copia sabe cuántas esperan mañana, el número', () => {
    const rocas = ['a', 'b', 'c'].map((id, i) => roca({ id, posicion: i + 1, completada: true }));
    const sin = contenidoDelWidget(copiaParaElWidget(rocas, AHORA), AHORA);
    const con = contenidoDelWidget({ ...copiaParaElWidget(rocas, AHORA), manana: 2 }, AHORA);
    if (sin.tipo !== 'CON_ACCIONES' || con.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect([sin.todoCumplido, sin.cumplidas, sin.total, sin.manana]).toEqual([true, 3, 3, null]);
    expect(con.manana).toBe(2);
    expect(con.visibles.every(v => v.cumplida)).toBe(true);
    expect(copiaValida({ ...copiaParaElWidget(rocas, AHORA), manana: -4 })?.manana).toBeUndefined();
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
    expect(rutaDelEnlaceDelWidget(c.visibles[0].enlace)).toBe('/objetivos/2026-11-25?eje=TRABAJO&completar=1');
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

  // spec 059 FR-012
  it('el día del programa lleva la duración de su formación y la racha; sin dato no se dice nada', () => {
    const rocas = [roca({ id: 'a' })];
    const programa = { diaPrograma: 12, duracionDias: 365, racha: 5, semaforo: { color: 'VERDE' as const, etiqueta: 'Va muy bien', porcentaje: 86 } };
    const c = contenidoDelWidget(copiaParaElWidget(rocas, AHORA, programa), AHORA);
    if (c.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect(c.programa).toEqual({ dia: 'Día 12 de 365', diaCorto: 'Día 12', racha: 'Racha de 5 días', semaforo: { estado: 'verde', palabra: 'En verde', porcentaje: 86 } });
    expect(programaDelWidget({ diaPrograma: 3, duracionDias: null, racha: 1 })).toMatchObject({ dia: 'Día 3', racha: 'Racha de 1 día' });
    // Día 0 (el programa no arrancó), racha 0 y sin semáforo: el widget no inventa nada.
    expect(programaDelWidget({ diaPrograma: 0, duracionDias: 90, racha: 0 })).toEqual({ dia: null, diaCorto: null, racha: null, semaforo: null });
    expect(programaDelWidget(undefined)).toEqual({ dia: null, diaCorto: null, racha: null, semaforo: null });
  });

  // spec 059 FR-012
  it('el semáforo tiene los cuatro estados y un color desconocido o roto se descarta (nunca verde por falta de datos)', () => {
    const palabras = (color: 'VERDE' | 'AMARILLO' | 'ROJO' | 'SIN_DATOS') =>
      programaDelWidget({ semaforo: { color, etiqueta: null, porcentaje: null } }).semaforo;
    expect([palabras('ROJO')?.estado, palabras('AMARILLO')?.estado, palabras('VERDE')?.estado, palabras('SIN_DATOS')?.estado]).toEqual(['rojo', 'ambar', 'verde', 'sinDatos']);
    expect(palabras('AMARILLO')?.palabra).toBe('En ámbar');
    const rota = copiaValida({ ...copiaParaElWidget([], AHORA), programa: { diaPrograma: 'doce', racha: -1, semaforo: { color: 'MORADO', porcentaje: 400 } } });
    expect(rota?.programa).toEqual({ diaPrograma: null, duracionDias: null, racha: null, semaforo: null });
    expect(copiaValida({ ...copiaParaElWidget([], AHORA), programa: { semaforo: { color: 'ROJO', etiqueta: '', porcentaje: 400 } } })?.programa?.semaforo).toEqual({ color: 'ROJO', etiqueta: null, porcentaje: null });
  });

  // spec 059 FR-012
  it('los datos del programa salen del resumen de Hoy que la app ya lee, sin pedir nada nuevo', () => {
    expect(datosDelPrograma(null)).toBeNull();
    expect(datosDelPrograma({ diaPrograma: 7, rachaActual: 2, semaforo: { color: 'ROJO', etiqueta: null, porcentaje: 30 } })).toEqual({
      diaPrograma: 7, duracionDias: 90, racha: 2, semaforo: { color: 'ROJO', etiqueta: null, porcentaje: 30 },
    });
    expect(datosDelPrograma({ diaPrograma: 7, duracionDias: 365, rachaActual: 0, semaforo: null })).toMatchObject({ duracionDias: 365, semaforo: null });
  });

  // spec 059 FR-012
  it('sin acciones hoy el widget sigue diciendo el día del programa para invitar a agendar', () => {
    const c = contenidoDelWidget(copiaParaElWidget([], AHORA, { diaPrograma: 12, duracionDias: 90, racha: 0 }), AHORA);
    expect(c).toMatchObject({ tipo: 'SIN_ACCIONES', texto: 'Agenda tus acciones de hoy', programa: { dia: 'Día 12 de 90' } });
  });

  // spec 059 FR-014
  it('los estados sin acciones traen título, detalle y botón: invitan a agendar o a entrar', () => {
    expect(contenidoDelWidget(copiaParaElWidget([], AHORA), AHORA)).toMatchObject({
      tipo: 'SIN_ACCIONES', titulo: 'Agenda tu día', detalle: 'Aún no eliges tus acciones de hoy', boton: 'Agendar en Plan', enlace: 'renaser://objetivos/2026-11-25',
    });
    expect(contenidoDelWidget(copiaSinSesion(AHORA), AHORA)).toMatchObject({
      titulo: 'Entra a NaSer', detalle: 'Para ver tu semáforo y tus acciones', boton: 'Abrir NaSer', enlace: 'renaser://entrar',
    });
    expect(contenidoDelWidget(copiaSinPrograma(AHORA), AHORA)).toMatchObject({ titulo: 'Activa tu programa', boton: 'Abrir Plan' });
    expect(contenidoDelWidget(null, AHORA)).toMatchObject({ tipo: 'SIN_DATOS', titulo: 'Abre NaSer', boton: 'Abrir NaSer' });
  });

  // spec 059 FR-014
  it('el título del día: empieza, cuánto falta o cumplido', () => {
    expect([tituloDelDia(0, 3), tituloDelDia(1, 3), tituloDelDia(2, 3), tituloDelDia(3, 3)]).toEqual(['Tu día empieza', 'Te faltan 2', 'Te falta 1', 'Día cumplido']);
    const rocas = [
      roca({ id: 'a', eje: 'CUERPO', titulo: 'Caminar', completada: true }),
      roca({ id: 'b', eje: 'TRABAJO', titulo: 'Llamar', posicion: 2 }),
      roca({ id: 'c', eje: 'RELACIONES', titulo: 'Cena', posicion: 3 }),
    ];
    const c = contenidoDelWidget(copiaParaElWidget(rocas, AHORA), AHORA);
    if (c.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect(c.titulo).toBe('Te faltan 2');
    expect(c.ejes).toBe('Cuerpo · Negocio · Relaciones');
    expect(c.visibles.map(v => [v.eje, v.esSiguiente])).toEqual([['Cuerpo', false], ['Negocio', true], ['Relaciones', false]]);
  });

  // spec 059 FR-005
  it('cada fila abre la hoja de SU eje y el resto del widget abre Plan del día', () => {
    const rocas = [roca({ id: 'a', eje: 'CUERPO' }), roca({ id: 'b', eje: 'TRABAJO', posicion: 2 }), roca({ id: 'c', eje: 'RELACIONES', posicion: 3 })];
    const c = contenidoDelWidget(copiaParaElWidget(rocas, AHORA), AHORA);
    if (c.tipo !== 'CON_ACCIONES') throw new Error('debía tener acciones');
    expect(c.visibles.map(v => v.enlace)).toEqual([
      'renaser://objetivos/2026-11-25?eje=CUERPO', 'renaser://objetivos/2026-11-25?eje=TRABAJO', 'renaser://objetivos/2026-11-25?eje=RELACIONES',
    ]);
    expect(c.enlaceDelPlan).toBe('renaser://objetivos/2026-11-25');
  });
});
