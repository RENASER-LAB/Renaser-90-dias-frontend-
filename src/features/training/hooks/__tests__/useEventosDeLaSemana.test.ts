/**
 * `useEventosDeLaSemana` (spec 014, condición del dueño: ningún endpoint «se ejecuta 1000 veces»). Volver a la pestaña
 * no repite el pedido mientras la lectura es reciente; cambiar de semana o de cuenta sí pide.
 */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import type { Ocurrencia } from '../../../eventos/types/eventos.types';
import { olvidarEventosDeLaSemana, useEventosDeLaSemana, VIGENCIA_DE_LOS_EVENTOS_MS } from '../useEventosDeLaSemana';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const leer = jest.fn(async (_desde: Date, _hasta: Date): Promise<Ocurrencia[]> => []);
let raiz: ReactTestRenderer | null = null;

function Sonda({ cuenta = 'c1', lunes = '2026-10-26', activa = true }: { cuenta?: string; lunes?: string; activa?: boolean }) {
  useEventosDeLaSemana({ cuentaId: cuenta, activa, habilitado: true, lunes, leer });
  return null;
}
const montar = (props: Parameters<typeof Sonda>[0] = {}) => act(async () => { raiz = TestRenderer.create(React.createElement(Sonda, props)); });
const actualizar = (props: Parameters<typeof Sonda>[0]) => act(async () => { raiz!.update(React.createElement(Sonda, props)); });

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  leer.mockClear();
  olvidarEventosDeLaSemana();
  jest.restoreAllMocks();
});

describe('useEventosDeLaSemana', () => {
  it('perder y recuperar el foco varias veces hace un solo pedido', async () => {
    await montar({ activa: true });
    for (let i = 0; i < 5; i++) {
      await actualizar({ activa: false });
      await actualizar({ activa: true });
    }
    expect(leer).toHaveBeenCalledTimes(1);
  });

  it('volver a montar Training dentro de la vigencia no pide otra vez', async () => {
    await montar();
    act(() => raiz?.unmount());
    raiz = null;
    await montar();
    expect(leer).toHaveBeenCalledTimes(1);
  });

  it('pasada la vigencia, al volver a la pestaña sí vuelve a leer', async () => {
    const ahora = Date.now();
    const reloj = jest.spyOn(Date, 'now').mockReturnValue(ahora);
    await montar();
    await actualizar({ activa: false });
    reloj.mockReturnValue(ahora + VIGENCIA_DE_LOS_EVENTOS_MS + 1);
    await actualizar({ activa: true });
    expect(leer).toHaveBeenCalledTimes(2);
  });

  it('otra semana u otra cuenta piden lo suyo', async () => {
    await montar({ lunes: '2026-10-26' });
    await actualizar({ lunes: '2026-11-02' });
    await actualizar({ lunes: '2026-11-02', cuenta: 'c2' });
    expect(leer).toHaveBeenCalledTimes(3);
  });
});

describe('#368 · al volver a leer, la lista solo cambia si cambian los eventos', () => {
  const sesion = (iniciaEn: string) => ({ evento: { id: 'e', titulo: 'Sesión' }, inicioOcurrencia: iniciaEn, iniciaEn, duracionMinutos: 60, titulo: 'Sesión', asistencia: null }) as unknown as Ocurrencia;
  /** Monta con una lectura, deja vencer su vigencia, vuelve a la pestaña con otra y devuelve las dos listas que entregó el hook. */
  async function releer(primera: Ocurrencia[], segunda: Ocurrencia[]) {
    const vistas: Ocurrencia[][] = [];
    const pedir = jest.fn(async () => segunda).mockImplementationOnce(async () => primera);
    function Lista({ activa }: { activa: boolean }) {
      vistas.push(useEventosDeLaSemana({ cuentaId: 'c1', activa, habilitado: true, lunes: '2026-10-26', leer: pedir }));
      return null;
    }
    const ahora = jest.spyOn(Date, 'now').mockReturnValue(1_000);
    await act(async () => { raiz = TestRenderer.create(React.createElement(Lista, { activa: true })); });
    const antes = vistas[vistas.length - 1];
    ahora.mockReturnValue(1_000 + VIGENCIA_DE_LOS_EVENTOS_MS + 1);
    await act(async () => { raiz!.update(React.createElement(Lista, { activa: false })); });
    await act(async () => { raiz!.update(React.createElement(Lista, { activa: true })); });
    expect(pedir).toHaveBeenCalledTimes(2);
    return { antes, despues: vistas[vistas.length - 1] };
  }

  it('los mismos eventos: es la misma lista, nada se dibuja', async () => {
    const { antes, despues } = await releer([sesion('2026-10-29T15:00:00Z')], [sesion('2026-10-29T15:00:00Z')]);
    expect(despues).toBe(antes);
  });
  it('un evento movido se ve en su hora nueva', async () => {
    const { despues } = await releer([sesion('2026-10-29T15:00:00Z')], [sesion('2026-10-29T18:00:00Z')]);
    expect(despues[0].iniciaEn).toBe('2026-10-29T18:00:00Z');
  });
  it('un evento cancelado sale de la lista', async () => {
    const { despues } = await releer([sesion('2026-10-29T15:00:00Z')], []);
    expect(despues).toEqual([]);
  });
});
