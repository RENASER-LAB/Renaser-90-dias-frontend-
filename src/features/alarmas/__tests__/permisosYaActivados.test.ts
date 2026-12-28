/** «Ya lo activé» (issue #362): se le cree a la persona, hasta que el sistema diga que está y después que ya no. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

let mockEnElSistema: string[] = [];
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: async () => ({ granted: true }),
}));
jest.mock('../alarmaExactaNativa', () => ({ estadoDeAlarmaExacta: () => 'concedido' }));
jest.mock('../pantalla/pantallaCompleta', () => ({ permisosQueFaltan: () => [...mockEnElSistema], abrirAjusteDe: () => true }));

import { darPorActivado, olvidarImposibles, permisosDeAlarmaQueFaltan } from '../permisosDeLasAlarmas';

beforeEach(async () => {
  await AsyncStorage.clear();
  olvidarImposibles();
  mockEnElSistema = ['encima'];
  jest.replaceProperty(Platform, 'OS', 'android');
});

describe('dar un permiso por activado', () => {
  // spec 062 FR-033
  it('no se vuelve a pedir, aunque el teléfono siga diciendo que falta; los demás sí', async () => {
    mockEnElSistema = ['encima', 'pantalla'];
    await darPorActivado('encima');
    expect(await permisosDeAlarmaQueFaltan()).toEqual(['pantalla']);
    expect(await permisosDeAlarmaQueFaltan()).toEqual(['pantalla']);
  });

  // spec 062 FR-033
  it('si el sistema llega a verlo activo y después no, se vuelve a pedir', async () => {
    await darPorActivado('encima');
    expect(await permisosDeAlarmaQueFaltan()).toEqual([]);
    mockEnElSistema = [];
    expect(await permisosDeAlarmaQueFaltan()).toEqual([]);
    mockEnElSistema = ['encima'];
    expect(await permisosDeAlarmaQueFaltan()).toEqual(['encima']);
  });
});
