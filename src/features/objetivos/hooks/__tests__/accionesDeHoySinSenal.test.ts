/** Issue #298: con la app abierta de un día a otro y sin señal, las acciones de ayer no quedan como las de hoy. */
import { expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

const mockLeer = jest.fn<() => Promise<unknown>>();
jest.mock('../../api/objetivosApi', () => ({ obtenerRocasDeHoy: () => mockLeer() }));
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: () => undefined }));

import { useAccionesDeHoy } from '../useAccionesDeHoy';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it.each([
  ['sin señal suelta las que había', Object.assign(new Error('sin red'), { esDeRed: true, status: 0 }), null],
  ['un error del servidor conserva lo que se veía', Object.assign(new Error('500'), { esDeRed: false, status: 500 }), [{ id: 'r' }]],
])('%s', async (_n, error, queda) => { // spec 048 FR-004
  let hook!: ReturnType<typeof useAccionesDeHoy>;
  function Sonda() {
    hook = useAccionesDeHoy();
    return null;
  }
  let arbol!: ReturnType<typeof TestRenderer.create>;
  await act(async () => {
    arbol = TestRenderer.create(React.createElement(Sonda));
  });
  mockLeer.mockResolvedValueOnce([{ id: 'r' }]);
  await act(async () => void (await hook.recargar()));
  mockLeer.mockRejectedValueOnce(error);
  await act(async () => void (await hook.recargar()));
  expect(hook.rocas).toEqual(queda);
  await act(async () => arbol.unmount());
});
