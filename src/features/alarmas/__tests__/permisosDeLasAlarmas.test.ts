/** Spec 062 FR-029: qué falta para dejar entrar, y que nadie quede afuera por algo que su teléfono no tiene. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Linking, Platform } from 'react-native';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockGetPermisos = jest.fn(async () => ({ granted: true }));
const mockPedir = jest.fn(async () => true);
jest.mock('../../habits/notificaciones/recordatoriosDeHabito', () => ({
  HAY_RECORDATORIOS_LOCALES: true,
  cargarNotificaciones: () => ({ getPermissionsAsync: mockGetPermisos }),
  pedirPermiso: () => mockPedir(),
}));

import { usarModuloDeAlarmas } from '../alarmaExactaNativa';
import { usarModuloDePantalla } from '../pantalla/pantallaCompleta';
import { activarPermisoDeAlarma, olvidarImposibles, permisosDeAlarmaQueFaltan } from '../permisosDeLasAlarmas';

const sistema = Platform.OS;
const version = Platform.Version;
const abrirEncima = jest.fn(() => true);
const telefono = (exactas: boolean | null, pantalla: boolean | null, encima: boolean | null) => {
  usarModuloDeAlarmas({ puedeProgramarAlarmasExactas: () => exactas, abrirAjusteDeAlarmasExactas: () => true });
  usarModuloDePantalla({ puedeUsarPantallaCompleta: () => pantalla, puedeSobreponerse: () => encima, abrirAjusteDeSobreponerse: abrirEncima });
};

beforeEach(() => {
  Platform.OS = 'android';
  Object.defineProperty(Platform, 'Version', { value: 35, configurable: true });
  mockGetPermisos.mockResolvedValue({ granted: true });
  mockPedir.mockResolvedValue(true);
  abrirEncima.mockReturnValue(true);
  olvidarImposibles();
});

afterEach(() => {
  Platform.OS = sistema;
  Object.defineProperty(Platform, 'Version', { value: version, configurable: true });
  usarModuloDeAlarmas(null);
  usarModuloDePantalla(undefined);
});

describe('los permisos de las alarmas', () => {
  // spec 062 FR-029
  it('nombra todos los que faltan, en orden; con todo dado, ninguno', async () => {
    mockGetPermisos.mockResolvedValue({ granted: false });
    telefono(false, false, false);
    expect(await permisosDeAlarmaQueFaltan()).toEqual(['avisos', 'exactas', 'pantalla', 'encima']);
    mockGetPermisos.mockResolvedValue({ granted: true });
    telefono(true, true, true);
    expect(await permisosDeAlarmaQueFaltan()).toEqual([]);
  });

  // spec 062 FR-029
  it('lo que no se puede saber o el teléfono no permite no deja a nadie afuera (Android Go, APK anterior, iPhone)', async () => {
    telefono(null, null, null);
    expect(await permisosDeAlarmaQueFaltan()).toEqual([]);
    usarModuloDeAlarmas(null);
    usarModuloDePantalla(null);
    expect(await permisosDeAlarmaQueFaltan()).toEqual([]);
    telefono(false, false, false);
    Platform.OS = 'ios';
    expect(await permisosDeAlarmaQueFaltan()).toEqual([]);
  });

  // spec 062 FR-029
  it('si el teléfono no tiene ese ajuste, deja de exigirlo; si lo tiene, lo sigue exigiendo', async () => {
    telefono(true, true, false);
    await activarPermisoDeAlarma('encima');
    expect(await permisosDeAlarmaQueFaltan()).toEqual(['encima']);
    abrirEncima.mockReturnValue(false);
    await activarPermisoDeAlarma('encima');
    expect(await permisosDeAlarmaQueFaltan()).toEqual([]);
  });

  // spec 062 FR-029
  it('negadas las notificaciones, Android ya no pregunta: lleva a los ajustes de la app', async () => {
    const ajustes = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    await activarPermisoDeAlarma('avisos');
    expect(ajustes).not.toHaveBeenCalled();
    mockPedir.mockResolvedValue(false);
    await activarPermisoDeAlarma('avisos');
    expect(ajustes).toHaveBeenCalledTimes(1);
  });
});
