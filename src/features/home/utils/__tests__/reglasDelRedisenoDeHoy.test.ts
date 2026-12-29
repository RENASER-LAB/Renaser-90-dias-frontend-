import { describe, expect, it } from '@jest/globals';

import type { RocaDiariaApi } from '../../../objetivos/types/objetivos.types';
import { adornoDeLaHora, alSoltarElDeslizador, esUnaLlegadaPorEnlace, tocaLaBienvenida } from '../bienvenida';
import { contenidoDeSiguienteAccion } from '../contenidoDeSiguienteAccion';
import { fechaCorta, fechaLarga, semanaDeHoy } from '../semanaDeHoy';
import { gestoDeLaVoz } from '../vozEnHoy';

const accion = (extra: Partial<RocaDiariaApi> = {}): RocaDiariaApi => ({
  id: 'r1', fecha: '2026-12-14', posicion: 1, titulo: 'Escribir dos páginas', descripcion: null, color: 'VERDE', puntajeImpacto: 5,
  esDelegable: false, eje: 'CUERPO', rocaSemanalId: 's1', horaInicio: '09:30:00', horaFin: '10:00:00', completada: false,
  completadaEn: null, puntosOtorgados: 0, bloqueada: false, acciones: [], ...extra,
});

// spec 063 FR-006
describe('la tira de la semana', () => {
  const miercoles = new Date(2026, 11, 16, 10, 0);

  it('va de lunes a domingo con las fechas reales y marca hoy', () => {
    const semana = semanaDeHoy(miercoles);
    expect(semana.map(d => d.rotulo)).toEqual(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']);
    expect(semana.map(d => d.numero)).toEqual([14, 15, 16, 17, 18, 19, 20]);
    expect(semana.filter(d => d.esHoy).map(d => d.numero)).toEqual([16]);
    expect(semana[2].etiqueta).toBe('Miércoles, 16 de diciembre, hoy');
  });

  it('un domingo sigue siendo el final de su semana, también cruzando de mes', () => {
    const semana = semanaDeHoy(new Date(2026, 10, 1, 10, 0));
    expect(semana[0].fecha).toBe('2026-10-26');
    expect(semana[6]).toMatchObject({ fecha: '2026-11-01', esHoy: true });
  });

  it('completo solo con un día pasado medido al 100 % por el servidor; nada se inventa', () => {
    const dias = [
      { fecha: '2026-12-14', estado: 'MEDIDO' as const, porcentaje: 100 },
      { fecha: '2026-12-15', estado: 'MEDIDO' as const, porcentaje: 80 },
      { fecha: '2026-12-16', estado: 'MEDIDO' as const, porcentaje: 100 },
      { fecha: '2026-12-17', estado: 'MEDIDO' as const, porcentaje: 100 },
    ];
    expect(semanaDeHoy(miercoles, dias).map(d => d.completo)).toEqual([true, false, false, false, false, false, false]);
    expect(semanaDeHoy(miercoles, null).some(d => d.completo)).toBe(false);
  });

  it('la fecha se escribe en español', () => {
    expect(fechaLarga(new Date(2026, 11, 14))).toBe('Lunes, 14 de diciembre');
    // En un teléfono angosto, la larga se partía en tres renglones.
    expect(fechaCorta(new Date(2026, 11, 23))).toBe('Mié 23 dic');
  });
});

// spec 063 FR-007
describe('qué dice «Siguiente acción»', () => {
  const base = { meta: null, plazo: '90 días' };

  it('la acción que sigue: hora, duración, eje, meta y «Empezar ahora»', () => {
    const c = contenidoDeSiguienteAccion({ ...base, meta: 'Terminar mi libro', vista: { tipo: 'accion', accion: accion() } });
    expect(c).toEqual({
      encabezado: 'Siguiente acción', titulo: 'Escribir dos páginas', detalle: '30 min · Cuerpo', hora: '09:30',
      meta: 'Meta · Terminar mi libro', boton: 'Empezar ahora', destino: 'empezar',
    });
  });

  it('sin hora lo dice y no inventa duración', () => {
    const c = contenidoDeSiguienteAccion({ ...base, vista: { tipo: 'accion', accion: accion({ horaInicio: null, horaFin: null }) } });
    expect(c).toMatchObject({ detalle: 'Sin hora · Cuerpo', hora: null });
  });

  it('cada caso sin acción tiene su texto y su paso', () => {
    const de = (vista: Parameters<typeof contenidoDeSiguienteAccion>[0]['vista'], extra = {}) =>
      contenidoDeSiguienteAccion({ ...base, ...extra, vista });
    expect(de({ tipo: 'sin-acciones' })).toMatchObject({ titulo: 'Tu día está libre', boton: 'Agendar acciones', destino: 'plan' });
    expect(de({ tipo: 'todo-cumplido' }, { accionesDeHoy: 3 })).toMatchObject({
      encabezado: 'Día cumplido', titulo: 'Cumpliste tus acciones', detalle: 'Ya registraste las 3 acciones de hoy.', boton: 'Ver mi plan',
    });
    expect(de({ tipo: 'por-confirmar', cantidad: 3 })).toMatchObject({ titulo: 'Revisa tus objetivos', detalle: 'Tienes 3 propuestas de tu diagnóstico.' });
    expect(de({ tipo: 'sin-objetivos' }, { plazo: '1 año' })).toMatchObject({ titulo: 'Define tu objetivo de 1 año', boton: 'Escribir mi objetivo' });
    expect(de(null, { empiezaManana: true })).toMatchObject({ titulo: 'Empiezas mañana', boton: 'Preparar mi semana' });
  });

  it('sin saber todavía qué pasa, no dice nada', () => {
    expect(contenidoDeSiguienteAccion({ ...base, vista: null })).toBeNull();
  });
});

// spec 063 FR-004
describe('cuándo sale la Bienvenida', () => {
  it('una vez al día, y nunca si la app la abrió otra cosa', () => {
    expect(tocaLaBienvenida({ vistaEl: null, hoy: '2026-12-14', llegoPorOtroLado: false })).toBe(true);
    expect(tocaLaBienvenida({ vistaEl: '2026-12-13', hoy: '2026-12-14', llegoPorOtroLado: false })).toBe(true);
    expect(tocaLaBienvenida({ vistaEl: '2026-12-14', hoy: '2026-12-14', llegoPorOtroLado: false })).toBe(false);
    expect(tocaLaBienvenida({ vistaEl: null, hoy: '2026-12-14', llegoPorOtroLado: true })).toBe(false);
  });

  it('un enlace o el widget cuentan; el arranque normal, el cliente de desarrollo y la raíz web no', () => {
    for (const url of ['renaser://objetivos/2026-12-14', 'https://app.ejemplo.pe/habitos/h1', 'https://app.ejemplo.pe/?aviso=1']) {
      expect({ url, llego: esUnaLlegadaPorEnlace(url) }).toEqual({ url, llego: true });
    }
    for (const url of [null, undefined, 'https://app.ejemplo.pe/', 'http://localhost:8081', 'exp+renaser://expo-development-client/?url=x']) {
      expect({ url, llego: esUnaLlegadaPorEnlace(url) }).toEqual({ url, llego: false });
    }
  });

  it('el deslizador empieza por distancia o por velocidad; si no, vuelve', () => {
    expect(alSoltarElDeslizador({ x: 200, max: 280, vx: 0 })).toBe('empezar');
    expect(alSoltarElDeslizador({ x: 40, max: 280, vx: 0.9 })).toBe('empezar');
    expect(alSoltarElDeslizador({ x: 40, max: 280, vx: 0.1 })).toBe('volver');
    expect(alSoltarElDeslizador({ x: 0, max: 0, vx: 2 })).toBe('volver');
  });

  it('el adorno sigue la hora del día, no el clima', () => {
    expect([6, 13, 20, 2].map(adornoDeLaHora)).toEqual(['ritual-manana', 'ritual-mediodia', 'ritual-noche', 'ritual-noche']);
  });
});

// spec 063 FR-009
it('Áureo refleja la fase de la voz', () => {
  expect((['reposo', 'escuchando', 'pensando', 'hablando'] as const).map(gestoDeLaVoz)).toEqual(['reposo', 'escucha', 'piensa', 'habla']);
});
