import { afterAll, afterEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';

jest.mock('expo-image-picker', () => ({}));
jest.mock('../../../../utils/reducirFoto', () => ({ reducirFoto: async (uri: string) => ({ uri, width: 100, height: 100 }) }));
jest.mock('../../../../components/Alerta', () => ({ Alert: { alert: jest.fn() } }));

import { archivoDeResultadoDeCamara } from '../capturarEvidencia';

/** «Tomar foto» en la web de una computadora es un selector de archivos: no vale la hora actual, solo la fecha del propio archivo. */
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]);
const resultado = (extra: object = {}) =>
  ({ canceled: false, assets: [{ uri: 'blob:a', width: 10, height: 10, file: new Blob([png as BlobPart]), ...extra }] }) as never;
const original = Platform.OS;
const g = globalThis as unknown as { navigator?: unknown; matchMedia?: unknown };
const navegador = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const poner = (os: string, toques: number) => {
  Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: toques }, configurable: true, writable: true });
  g.matchMedia = () => ({ matches: toques > 0 });
};
afterEach(() => { delete g.matchMedia; });
afterAll(() => {
  Object.defineProperty(Platform, 'OS', { get: () => original, configurable: true });
  if (navegador) Object.defineProperty(globalThis, 'navigator', navegador);
});

describe('foto de «Tomar foto»', () => {
  it('computadora, archivo sin fecha: no recibe la hora actual', async () => {
    poner('web', 0);
    expect((await archivoDeResultadoDeCamara(resultado()))?.tomadaEn).toBeNull();
  });
  it('navegador de un teléfono: sigue valiendo el instante de la captura', async () => {
    poner('web', 5);
    expect((await archivoDeResultadoDeCamara(resultado()))?.tomadaEn).toEqual(expect.any(String));
  });
  it('app de Android: igual que antes', async () => {
    poner('android', 5);
    expect((await archivoDeResultadoDeCamara(resultado()))?.tomadaEn).toEqual(expect.any(String));
  });
  it('el EXIF que entrega la cámara manda', async () => {
    poner('android', 5);
    const foto = await archivoDeResultadoDeCamara(resultado({ exif: { DateTimeOriginal: '2026:11:28 09:15:42' } }));
    expect(foto?.tomadaEn).toBe(new Date(2026, 10, 28, 9, 15, 42).toISOString());
  });
});
