import { describe, expect, it } from '@jest/globals';

import { destinoDeRuta } from '../../../mentor/api/avisosApi';
import { pestanaDelDestino } from '../../../../navigation/abrirAviso';
import type { RocaDiariaApi } from '../../../objetivos/types/objetivos.types';
import { accionQueAbreElToque } from '../accionQueAbreElToque';
import { crearAtendedorDeUrls } from '../atendedorDeUrls';
import { rutaDelEnlaceDelWidget } from '../contenidoDelWidget';

function roca(p: Partial<RocaDiariaApi>): RocaDiariaApi {
  return {
    id: 'r1', fecha: '2026-11-27', posicion: 1, titulo: 'Caminar', descripcion: null, color: 'VERDE' as never, puntajeImpacto: 5,
    esDelegable: false, eje: 'CUERPO', rocaSemanalId: null, horaInicio: null, horaFin: null, completada: false, completadaEn: null,
    puntosOtorgados: 0, bloqueada: false, acciones: [], ...p,
  };
}

// spec 059 FR-015
describe('tocar la fila del widget lleva directo a completar', () => {
  it('el enlace de una fila pide completar; la alarma local y el enlace de Plan no', () => {
    expect(rutaDelEnlaceDelWidget('renaser://objetivos/2026-11-27?eje=CUERPO')).toBe('/objetivos/2026-11-27?eje=CUERPO&completar=1');
    expect(rutaDelEnlaceDelWidget('renaser://objetivos/2026-11-27')).toBe('/objetivos/2026-11-27');
    const alarma = destinoDeRuta('/objetivos/2026-11-27?eje=CUERPO');
    expect(alarma).toEqual({ tipo: 'objetivo', fecha: '2026-11-27', eje: 'CUERPO' });
    if (!alarma || alarma.tipo !== 'objetivo') throw new Error('debía ser un objetivo');
    expect(pestanaDelDestino(alarma).params).not.toHaveProperty('abrirObjetivosCompletar');
  });

  it('la ruta del widget llega a Plan con abrirObjetivosCompletar', () => {
    const destino = destinoDeRuta('/objetivos/2026-11-27?eje=CUERPO&completar=1');
    if (!destino || destino.tipo !== 'objetivo') throw new Error('debía ser un objetivo');
    expect(pestanaDelDestino(destino)).toEqual({
      pestana: 'Plan',
      params: { abrirObjetivosFecha: '2026-11-27', abrirObjetivosEje: 'CUERPO', abrirObjetivosCompletar: true },
    });
  });

  it('abre la primera pendiente del eje de hoy: por hora, y salta las hechas', () => {
    const rocas = [
      roca({ id: 'hecha', horaInicio: '06:00:00', completada: true }),
      roca({ id: 'tarde', horaInicio: '18:00:00', posicion: 1 }),
      roca({ id: 'temprano', horaInicio: '08:00:00', posicion: 2 }),
      roca({ id: 'otro-eje', eje: 'TRABAJO', horaInicio: '07:00:00' }),
      roca({ id: 'ayer', fecha: '2026-11-26', horaInicio: '05:00:00' }),
    ];
    expect(accionQueAbreElToque(rocas, 'CUERPO', '2026-11-27')?.id).toBe('temprano');
  });

  it('sin pendientes (o bloqueadas, o sin eje, o sin lectura) no abre nada: Plan queda en el eje', () => {
    expect(accionQueAbreElToque([roca({ completada: true })], 'CUERPO', '2026-11-27')).toBeNull();
    expect(accionQueAbreElToque([roca({ bloqueada: true })], 'CUERPO', '2026-11-27')).toBeNull();
    expect(accionQueAbreElToque([roca({})], 'TRABAJO', '2026-11-27')).toBeNull();
    expect(accionQueAbreElToque([roca({})], null, '2026-11-27')).toBeNull();
    expect(accionQueAbreElToque(null, 'CUERPO', '2026-11-27')).toBeNull();
  });

  it('la URL de arranque repetida se anota una sola vez (un toque, una hoja)', () => {
    const anotadas: string[] = [];
    const a = crearAtendedorDeUrls(r => anotadas.push(r));
    a.inicial('renaser://objetivos/2026-11-27?eje=CUERPO');
    a.inicial('renaser://objetivos/2026-11-27?eje=CUERPO');
    expect(anotadas).toEqual(['/objetivos/2026-11-27?eje=CUERPO&completar=1']);
  });
});
