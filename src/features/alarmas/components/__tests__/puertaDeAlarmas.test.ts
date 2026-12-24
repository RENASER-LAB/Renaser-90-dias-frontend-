/** Spec 062 FR-029: la puerta aparece si falta un permiso, no tiene cómo saltarse y se abre sola al darlo. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { AppState, BackHandler } from 'react-native';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const renderer = require('react-test-renderer') as { act: (f: () => Promise<unknown>) => Promise<void>; create: (e: React.ReactElement) => Arbol };
const { act } = renderer;
type Nodo = { props: Record<string, any> };
type Arbol = { root: { find: (f: (n: Nodo) => boolean) => Nodo; findAll: (f: (n: Nodo) => boolean) => Nodo[] }; toJSON: () => unknown };

const mockFaltan = jest.fn<() => Promise<string[]>>();
const mockActivar = jest.fn(async (_p: string) => undefined);
const mockPonerAlDia = jest.fn(async (_id: string) => null);
let mockSesion = { isAuthenticated: true, isOnboardingCompleted: true, user: { id: 'u1' } };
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
  it('falta uno: tapa la app, activa ese y no ofrece dejarlo para después; el gesto de volver sale de la app', async () => {
    mockFaltan.mockResolvedValue(['encima']);
    const salir = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => true as never);
    const arbol = await montar();
    expect(puerta(arbol).props.visible).toBe(true);
    const textos = JSON.stringify(arbol.toJSON());
    expect(textos).toContain('Mostrar sobre otras apps');
    expect(textos).not.toMatch(/Ahora no|Más tarde|Omitir/);
    await act(async () => arbol.root.findAll(n => n.props.accessibilityLabel === 'Activar Mostrar sobre otras apps' && !!n.props.onPress)[0].props.onPress());
    expect(mockActivar).toHaveBeenCalledWith('encima');
    puerta(arbol).props.onRequestClose();
    expect(salir).toHaveBeenCalled();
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
