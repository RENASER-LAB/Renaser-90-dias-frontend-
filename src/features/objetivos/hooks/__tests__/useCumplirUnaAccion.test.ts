import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

/**
 * «Cumplir sin salir» (spec 058 FR-005, #270, 2026-11-28): la hoja de evidencia se abre encima de la pantalla, con el cerrojo de Pareto
 * comprobado antes, un solo pedido por toque y lo confirmado por el servidor devuelto a quien la usa para que relea.
 */

jest.mock('../../../../theme/ThemeContext', () => ({ useTheme: () => ({ c: {} }) }));
const mockAlerta = jest.fn();
jest.mock('../../../../components/Alerta', () => ({ Alert: { alert: (...a: unknown[]) => mockAlerta(...a) } }));
let mockAviso: () => Promise<{ titulo: string; mensaje: string } | null>;
const mockSellar = jest.fn<(id: string, datos: unknown) => Promise<number>>();
jest.mock('../../utils/registroDeAccionConFoto', () => ({
  avisoDeAccionBloqueada: (id: string) => mockAviso().then(r => { void id; return r; }),
  sellarAccionDeTraining: (id: string, datos: unknown) => mockSellar(id, datos),
}));
let mockHoja: Record<string, any> = {};
jest.mock('../../../habits/components/EvidenciaHabitoModal', () => ({
  EvidenciaHabitoModal: (p: Record<string, unknown>) => {
    mockHoja = p;
    return null;
  },
}));

import { useCumplirUnaAccion } from '../useCumplirUnaAccion';
import type { AccionParaCumplir } from '../../utils/cumplirUnaAccion';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ACCION: AccionParaCumplir = { id: 'r1', titulo: 'Caminar 40 minutos', eje: 'CUERPO', esDelegable: false };
const alCumplida = jest.fn<(a: AccionParaCumplir, p: number) => void>();
let api: ReturnType<typeof useCumplirUnaAccion>;
let raiz: ReactTestRenderer | null = null;
let mockVariante: 'plan' | undefined;
function Probe() {
  api = useCumplirUnaAccion({ alCumplida, variante: mockVariante });
  return api.hoja;
}
const vaciarPromesas = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

beforeEach(() => {
  mockAlerta.mockReset();
  mockSellar.mockReset();
  alCumplida.mockReset();
  mockHoja = {};
  mockAviso = () => Promise.resolve(null);
  mockVariante = undefined;
  act(() => { raiz = TestRenderer.create(React.createElement(Probe)); });
});
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
});

describe('useCumplirUnaAccion', () => {
  // spec 058 FR-025
  it('desde Plan pide la piel de Plan; sin variante (Hoy) no', async () => {
    act(() => api.cumplir(ACCION));
    await vaciarPromesas();
    expect(mockHoja.presentacion).toBeNull();
    mockVariante = 'plan';
    act(() => raiz!.update(React.createElement(Probe)));
    expect(mockHoja.presentacion).toMatchObject({ titulo: 'Registrar evidencia', etiquetaDelBoton: 'Completar acción' });
  });

  // spec 058 FR-005
  it('abre la hoja con el título y el contexto de la acción, sin navegar a ningún lado', async () => {
    expect(mockHoja.registroId).toBeNull();
    act(() => api.cumplir(ACCION));
    await vaciarPromesas();
    expect(mockHoja.registroId).toBe('r1');
    expect(mockHoja.titulo).toBe('Caminar 40 minutos');
    expect(mockHoja.contexto).toBe('Cuerpo · Innegociable');
  });

  // spec 058 FR-005: el sellado es el mismo de Entrenar para las acciones
  it('la hoja sella con el camino de las acciones (sellarAccionDeTraining)', async () => {
    mockSellar.mockResolvedValue(7);
    act(() => api.cumplir(ACCION));
    await vaciarPromesas();
    await expect(mockHoja.sellarPersonalizado({ archivo: null, texto: 'listo' })).resolves.toBe(7);
    expect(mockSellar).toHaveBeenCalledWith('r1', { archivo: null, texto: 'listo' });
  });

  // «un toque, un pedido»
  it('dos toques seguidos comprueban el cerrojo UNA vez', async () => {
    let n = 0;
    mockAviso = () => { n += 1; return Promise.resolve(null); };
    act(() => { api.cumplir(ACCION); api.cumplir(ACCION); });
    await vaciarPromesas();
    expect(n).toBe(1);
  });

  it('una acción con candado de Pareto avisa el motivo y NO abre la hoja', async () => {
    mockAviso = () => Promise.resolve({ titulo: 'Primero la verde', mensaje: 'Cumple primero «Caminar»' });
    act(() => api.cumplir(ACCION));
    await vaciarPromesas();
    expect(mockAlerta).toHaveBeenCalledWith('Primero la verde', 'Cumple primero «Caminar»');
    expect(mockHoja.registroId).toBeNull();
  });

  // spec 058 FR-005 / FR-014: lo que el servidor confirmó vuelve a quien relee y hace el pop
  it('al completar cierra la hoja y avisa con la acción y los puntos que dio el servidor', async () => {
    act(() => api.cumplir(ACCION));
    await vaciarPromesas();
    await act(async () => { await mockHoja.onCompletado(5); });
    expect(alCumplida).toHaveBeenCalledWith(ACCION, 5);
    expect(mockHoja.registroId).toBeNull();
  });

  it('cerrar la hoja sin entregar no avisa nada', async () => {
    act(() => api.cumplir(ACCION));
    await vaciarPromesas();
    act(() => mockHoja.onCerrar());
    expect(mockHoja.registroId).toBeNull();
    expect(alCumplida).not.toHaveBeenCalled();
  });
});
