/** Spec 062: la alarma apagada deslizando abre el registro; tocada como notificación, lo de siempre. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';

const mockRespuesta: { actual: ((r: unknown) => void) | null } = { actual: null };
jest.mock('expo-notifications', () => ({
  addNotificationResponseReceivedListener: (oyente: (r: unknown) => void) => {
    mockRespuesta.actual = oyente;
    return { remove: () => undefined };
  },
  getLastNotificationResponseAsync: async () => null,
  setNotificationCategoryAsync: async () => null,
}));
jest.mock('../pushNativo', () => ({ HAY_PUSH_NATIVO: true }));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { usarModuloDePantalla } from '../../../alarmas/pantalla/pantallaCompleta';
import { consumirRutaPendiente, escucharAperturaDeAviso } from '../rutaDeAviso';

const apagadas = new Set<string>();

function tocar(id: string, date: number, data: Record<string, unknown>) {
  mockRespuesta.actual?.({ actionIdentifier: 'default', notification: { date, request: { identifier: id, content: { data } } } });
}

const datos = { route: '/habitos/h1', pantalla: { ruta: '/habitos/h1?registrar=1' } };

beforeEach(() => {
  Platform.OS = 'android';
  usarModuloDePantalla({ seApagoDeslizando: id => apagadas.delete(id) });
  escucharAperturaDeAviso();
});

describe('cómo se abre el aviso', () => {
  // spec 062 FR-008
  it('deslizando, al registro', () => {
    apagadas.add('habito-h1-inicio');
    tocar('habito-h1-inicio', 1, datos);
    expect(consumirRutaPendiente('habito')).toMatchObject({ registrar: true });
  });

  // spec 062 FR-016
  it('como notificación, o una alarma vieja sin el dato, como siempre; y la de mañana también se atiende', () => {
    tocar('habito-h1-inicio', 2, datos);
    expect(consumirRutaPendiente('habito')).not.toHaveProperty('registrar');
    tocar('habito-h1-inicio', 3, { route: '/habitos/h1' });
    expect(consumirRutaPendiente('habito')).toMatchObject({ habitoId: 'h1' });
  });
});
