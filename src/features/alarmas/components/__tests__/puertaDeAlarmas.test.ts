/** Spec 062 FR-029: la pantalla sale cada vez que se abre la app si falta un permiso, «Ahora no» vale solo esa vez y se cierra sola al darlo. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { AppState } from 'react-native';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const renderer = require('react-test-renderer') as { act: (f: () => Promise<unknown>) => Promise<void>; create: (e: React.ReactElement) => Arbol };
const { act } = renderer;
type Nodo = { props: Record<string, any> };
type Arbol = { root: { find: (f: (n: Nodo) => boolean) => Nodo; findAll: (f: (n: Nodo) => boolean) => Nodo[] }; toJSON: () => unknown };

const mockFaltan = jest.fn<() => Promise<string[]>>();
const mockActivar = jest.fn(async (_p: string) => undefined);
const mockPonerAlDia = jest.fn(async (_id: string) => null);
let mockSesion = { isAuthenticated: true, isOnboardingCompleted: true, user: { id: 'u1' } };
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../../../context/AuthContext', () => ({ useAuth: () => mockSesion }));
jest.mock('../../permisosDeLasAlarmas', () => ({
  NOMBRE_DEL_PERMISO: { encima: 'Mostrar sobre otras apps', exactas: 'Alarmas y recordatorios' },
  permisosDeAlarmaQueFaltan: () => mockFaltan(),
  activarPermisoDeAlarma: (p: string) => mockActivar(p),
}));
jest.mock('../../ponerAlDiaLasAlarmas', () => ({ olvidarUltimaPuestaAlDia: jest.fn(), ponerAlDiaLasAlarmas: (id: string) => mockPonerAlDia(id) }));
jest.mock('../../rearmarAlarmas', () => ({ olvidarUltimaCorrida: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

import { ThemeProvider } from '../../../../theme/ThemeContext';
import { PuertaDeAlarmas } from '../PuertaDeAlarmas';

let volver: (estado: string) => void;
const montar = async () => {
  let arbol!: Arbol;
  await act(async () => {
    arbol = renderer.create(React.createElement(ThemeProvider, { initial: 'light', children: React.createElement(PuertaDeAlarmas) }));
  });
  return arbol;
};
const puerta = (arbol: Arbol) => arbol.root.find(n => n.props.onRequestClose !== undefined && n.props.visible !== undefined);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockSesion = { isAuthenticated: true, isOnboardingCompleted: true, user: { id: 'u1' } };
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_e: string, f: (s: string) => void) => {
    volver = f;
    return { remove: () => undefined };
  }) as never);
});

describe('PuertaDeAlarmas', () => {
  // spec 062 FR-029
  it('falta uno: tapa la app y activa ese', async () => {
    mockFaltan.mockResolvedValue(['encima']);
    const arbol = await montar();
    expect(puerta(arbol).props.visible).toBe(true);
    expect(JSON.stringify(arbol.toJSON())).toContain('Mostrar sobre otras apps');
    await act(async () => arbol.root.findAll(n => n.props.accessibilityLabel === 'Activar Mostrar sobre otras apps' && !!n.props.onPress)[0].props.onPress());
    expect(mockActivar).toHaveBeenCalledWith('encima');
  });

  // spec 062 FR-029
  it('«Ahora no» deja entrar esa vez: no vuelve al regresar de la cámara, sí a la media hora y al abrir de nuevo', async () => {
    mockFaltan.mockResolvedValue(['encima']);
    const arbol = await montar();
    await act(async () => puerta(arbol).props.onRequestClose());
    expect(puerta(arbol).props.visible).toBe(false);
    const irse = async (minutos: number) => {
      await act(async () => volver('background'));
      jest.setSystemTime(Date.now() + minutos * 60_000);
      await act(async () => volver('active'));
    };
    await irse(2);
    expect(puerta(arbol).props.visible).toBe(false);
    await irse(31);
    expect(puerta(arbol).props.visible).toBe(true);
    expect(puerta(await montar()).props.visible).toBe(true);
  });

  // spec 062 FR-029
  it('al volver con el permiso dado se abre sola y programa lo que faltaba; si después lo quitan, vuelve a salir', async () => {
    mockFaltan.mockResolvedValue(['exactas']);
    const arbol = await montar();
    mockFaltan.mockResolvedValue([]);
    await act(async () => volver('active'));
    expect(puerta(arbol).props.visible).toBe(false);
    expect(mockPonerAlDia).toHaveBeenCalledWith('u1');
    mockFaltan.mockResolvedValue(['exactas']);
    await act(async () => volver('active'));
    expect(puerta(arbol).props.visible).toBe(true);
  });

  // spec 062 FR-029
  it('sin sesión o a mitad del registro no aparece', async () => {
    mockFaltan.mockResolvedValue(['encima']);
    mockSesion = { ...mockSesion, isOnboardingCompleted: false };
    expect(puerta(await montar()).props.visible).toBe(false);
    expect(mockFaltan).not.toHaveBeenCalled();
  });
});
