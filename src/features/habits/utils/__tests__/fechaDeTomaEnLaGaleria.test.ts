/**
 * #284: la foto de la galería trae su fecha de toma del EXIF. En el teléfono la entrega expo-image-picker; en la web no, y
 * se lee del `File` original (solo un JPG que la tenga). Sin fecha vale `null`: no se inventa (Ley VI).
 */
import { afterAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';

const mockLanzar = jest.fn<(...a: unknown[]) => Promise<unknown>>();
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: async () => ({ granted: true }),
  requestCameraPermissionsAsync: async () => ({ granted: true }),
  launchImageLibraryAsync: (...a: unknown[]) => mockLanzar(...a),
  launchCameraAsync: jest.fn(),
}));
jest.mock('../../../../utils/reducirFoto', () => ({
  reducirFoto: async (uri: string) => ({ uri, width: 100, height: 100 }),
}));
jest.mock('../../../../components/Alerta', () => ({ Alert: { alert: jest.fn() } }));

import { elegirFotoDeGaleria } from '../capturarEvidencia';

/** Un JPG mínimo con DateTimeOriginal (little endian). */
function jpegConFecha(fecha: string): Uint8Array {
  const ascii = [...fecha].map(c => c.charCodeAt(0)).concat(0);
  const tiff = [
    0x49, 0x49, 42, 0, 8, 0, 0, 0, // cabecera, IFD0 en 8
    1, 0, 0x69, 0x87, 4, 0, 1, 0, 0, 0, 26, 0, 0, 0, 0, 0, 0, 0, // IFD0: puntero EXIF -> 26
    1, 0, 0x03, 0x90, 2, 0, 20, 0, 0, 0, 44, 0, 0, 0, 0, 0, 0, 0, // IFD EXIF: DateTimeOriginal -> 44
    ...ascii,
  ];
  const cuerpo = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const largo = cuerpo.length + 2;
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, largo >> 8, largo & 255, ...cuerpo, 0xff, 0xda, 0, 2]);
}

const archivoDe = (bytes: Uint8Array) => new Blob([bytes as BlobPart]) as unknown as File;

describe('fecha de toma de la foto elegida en la galería (#284)', () => {
  const plataforma = Platform.OS;
  beforeEach(() => {
    jest.clearAllMocks();
  });
  const poner = (os: string) => Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });
  afterAll(() => { poner(plataforma); });

  it('web, JPG con fecha de toma: sale ese instante', async () => {
    poner('web');
    mockLanzar.mockResolvedValue({ canceled: false, assets: [{ uri: 'blob:a', width: 10, height: 10, file: archivoDe(jpegConFecha('2026:11:28 09:15:42')) }] });
    const foto = await elegirFotoDeGaleria();
    expect(foto?.tomadaEn).toBe(new Date(2026, 10, 28, 9, 15, 42).toISOString());
  });

  it('web, JPG sin fecha: null (no se inventa)', async () => {
    poner('web');
    const sinFecha = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0, 4, 0, 0, 0xff, 0xda, 0, 2]);
    mockLanzar.mockResolvedValue({ canceled: false, assets: [{ uri: 'blob:b', width: 10, height: 10, file: archivoDe(sinFecha) }] });
    expect((await elegirFotoDeGaleria())?.tomadaEn).toBeNull();
  });

  it('web, PNG: null', async () => {
    poner('web');
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
    mockLanzar.mockResolvedValue({ canceled: false, assets: [{ uri: 'blob:c', width: 10, height: 10, file: archivoDe(png) }] });
    expect((await elegirFotoDeGaleria())?.tomadaEn).toBeNull();
  });

  it('en el teléfono sigue usando el exif del picker, igual que antes', async () => {
    poner('android');
    mockLanzar.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///a.jpg', width: 10, height: 10, exif: { DateTimeOriginal: '2026:11:28 08:00:00' } }] });
    expect((await elegirFotoDeGaleria())?.tomadaEn).toBe(new Date(2026, 10, 28, 8, 0, 0).toISOString());
  });
});
