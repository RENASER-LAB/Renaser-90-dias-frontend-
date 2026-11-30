/** Issue #303: la sesión guardada no se pierde por una falla pasajera del almacén ni por escrituras fuera de orden. */
import { beforeEach, expect, it, jest } from '@jest/globals';

const mockLeer = jest.fn<(k: string) => Promise<string | null>>();
const mockGuardar = jest.fn<(k: string, v: string) => Promise<void>>();
const mockBorrar = jest.fn<(k: string) => Promise<void>>();
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: (k: string) => mockLeer(k),
  setItemAsync: (k: string, v: string) => mockGuardar(k, v),
  deleteItemAsync: (k: string) => mockBorrar(k),
}));

import { almacenamientoSeguro } from '../almacenamientoSeguro';

beforeEach(() => {
  jest.useRealTimers();
  mockLeer.mockReset();
  mockGuardar.mockReset();
  mockBorrar.mockReset();
});

it('si el almacén falla un instante, se lee otra vez y la sesión aparece', async () => {
  mockLeer.mockRejectedValueOnce(new Error('keystore')).mockRejectedValueOnce(new Error('keystore')).mockResolvedValueOnce('tok');
  await expect(almacenamientoSeguro.leerToken()).resolves.toBe('tok');
});

it('si no hay sesión guardada, responde al toque sin reintentar', async () => {
  mockLeer.mockResolvedValueOnce(null);
  await expect(almacenamientoSeguro.leerToken()).resolves.toBeNull();
  expect(mockLeer).toHaveBeenCalledTimes(1);
});

it('si nunca se puede leer, no revienta ni borra nada', async () => {
  mockLeer.mockRejectedValue(new Error('keystore'));
  await expect(almacenamientoSeguro.leerToken()).resolves.toBeNull();
  expect(mockBorrar).not.toHaveBeenCalled();
});

it('un borrado lento no pisa la sesión que se guardó después', async () => {
  let guardado: string | null = 'vieja';
  mockBorrar.mockImplementation(() => new Promise(listo => setTimeout(() => { guardado = null; listo(); }, 30)));
  mockGuardar.mockImplementation(async (_k, v) => { guardado = v; });
  void almacenamientoSeguro.borrarToken();
  await almacenamientoSeguro.guardarToken('nueva');
  expect(guardado).toBe('nueva');
});

it('una escritura que falla no traba a las siguientes', async () => {
  mockBorrar.mockRejectedValueOnce(new Error('x'));
  mockGuardar.mockResolvedValueOnce(undefined);
  void almacenamientoSeguro.borrarToken();
  await almacenamientoSeguro.guardarToken('t');
  expect(mockGuardar).toHaveBeenCalledTimes(1);
});
