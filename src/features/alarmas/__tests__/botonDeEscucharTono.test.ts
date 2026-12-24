/**
 * El botón de escuchar un tono cambia de signo (2026-12-23, pedido del dueño: «cuando reproduzco el tono no cambia el signo»): ▶ pasa a ⏸ mientras
 * suena, tocarlo otra vez lo calla y al terminar el audio vuelve solo a ▶. Contra el código anterior falla: el botón era siempre ▶.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

const mockEscuchar = jest.fn<(s: string) => Promise<boolean>>();
const mockCallar = jest.fn<() => Promise<void>>();
const mockAlerta = jest.fn();
jest.mock('../probarSonido', () => ({ escucharSonido: (s: string) => mockEscuchar(s), callarSonido: () => mockCallar() }));
jest.mock('../../../components/Alerta', () => ({ Alert: { alert: (...a: unknown[]) => mockAlerta(...a) } }));

import { useEscucharTono } from '../hooks/useEscucharTono';
import { duracionDelTono, SONIDOS } from '../sonidoDeAlarma';

let tono: ReturnType<typeof useEscucharTono>;
function Sonda() {
  tono = useEscucharTono();
  return null;
}
let arbol: ReactTestRenderer;

beforeEach(() => {
  jest.useFakeTimers();
  mockEscuchar.mockReset().mockResolvedValue(true);
  mockCallar.mockReset().mockResolvedValue(undefined);
  mockAlerta.mockReset();
  act(() => { arbol = TestRenderer.create(React.createElement(Sonda)); });
});
afterEach(() => {
  act(() => arbol.unmount());
  jest.useRealTimers();
});

describe('el botón de escuchar un tono', () => {
  it('dice cuál suena y vuelve solo a ▶ cuando el audio termina', async () => {
    await act(async () => { await tono.alternar('alertar-nuevo-dia'); });
    expect(tono.sonando).toBe('alertar-nuevo-dia');
    act(() => { jest.advanceTimersByTime(27000); });
    expect(tono.sonando).toBe('alertar-nuevo-dia');
    act(() => { jest.advanceTimersByTime(1000); });
    expect(tono.sonando).toBeNull();
    expect(mockCallar).not.toHaveBeenCalled();
  });

  it('tocarlo mientras suena lo calla', async () => {
    await act(async () => { await tono.alternar('alertar-arranque'); });
    await act(async () => { await tono.alternar('alertar-arranque'); });
    expect(tono.sonando).toBeNull();
    expect(mockCallar).toHaveBeenCalledTimes(1);
    expect(mockEscuchar).toHaveBeenCalledTimes(1);
  });

  it('escuchar otro deja marcado solo el último, y el reloj del primero no lo apaga', async () => {
    await act(async () => { await tono.alternar('campana'); });
    await act(async () => { await tono.alternar('navidad-cascabeles'); });
    act(() => { jest.advanceTimersByTime(5000); });
    expect(tono.sonando).toBe('navidad-cascabeles');
  });

  it('callarlo antes de que el aviso salga no lo deja sonando solo', async () => {
    let salir: (v: boolean) => void = () => undefined;
    mockEscuchar.mockReturnValueOnce(new Promise<boolean>(r => { salir = r; }));
    let viaje: Promise<void> = Promise.resolve();
    act(() => { viaje = tono.alternar('alertar-imparable'); });
    act(() => tono.callar());
    mockCallar.mockClear();
    await act(async () => { salir(true); await viaje; });
    expect(tono.sonando).toBeNull();
    expect(mockCallar).toHaveBeenCalledTimes(1);
  });

  it('sin permiso vuelve a ▶ y lo dice', async () => {
    mockEscuchar.mockResolvedValueOnce(false);
    await act(async () => { await tono.alternar('campana'); });
    expect(tono.sonando).toBeNull();
    expect(mockAlerta).toHaveBeenCalledTimes(1);
  });

  it('salir de la pantalla lo calla', async () => {
    await act(async () => { await tono.alternar('alertar-arranque'); });
    act(() => arbol.update(React.createElement(React.Fragment)));
    expect(mockCallar).toHaveBeenCalledTimes(1);
  });

  it('todo tono tiene su duración, y cabe en un aviso', () => {
    for (const s of SONIDOS) {
      expect(duracionDelTono(s.clave)).toBeGreaterThan(0);
      expect(duracionDelTono(s.clave)).toBeLessThan(30000);
    }
  });
});
