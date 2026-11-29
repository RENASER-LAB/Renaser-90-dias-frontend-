/**
 * #284: en la web la foto de la galería llegaba sin fecha de toma porque expo-image-picker no entrega el EXIF allí. De un JPG se
 * lee de sus bytes; un PNG o un JPG sin fecha dan `null` (no se inventa nada: Ley VI).
 */
import { describe, expect, it } from '@jest/globals';
import { fechasDeExifDeJpeg } from '../exifDeJpeg';

type Orden = 'II' | 'MM';

/** Un JPG mínimo (SOI + APP1 con EXIF + SOS). `original`/`modificada` se omiten para armar un JPG sin esa fecha. */
function jpegConExif(orden: Orden, fechas: { original?: string; modificada?: string }): ArrayBuffer {
  const le = orden === 'II';
  const tiff: number[] = [];
  const u16 = (n: number) => (le ? [n & 255, n >> 8] : [n >> 8, n & 255]);
  const u32 = (n: number) => (le ? [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >>> 24] : [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]);
  const ascii = (t: string) => [...t].map(c => c.charCodeAt(0)).concat(0);

  const entradasIfd0 = (fechas.modificada ? 1 : 0) + 1; // DateTime + puntero EXIF
  const tamanoIfd0 = 2 + entradasIfd0 * 12 + 4;
  const inicioIfdExif = 8 + tamanoIfd0;
  const entradasExif = fechas.original ? 1 : 0;
  const tamanoExif = 2 + entradasExif * 12 + 4;
  let libre = inicioIfdExif + tamanoExif;
  const datos: number[] = [];

  tiff.push(...(orden === 'II' ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8));
  tiff.push(...u16(entradasIfd0));
  if (fechas.modificada) {
    tiff.push(...u16(0x0132), ...u16(2), ...u32(20), ...u32(libre));
    datos.push(...ascii(fechas.modificada));
    libre += 20;
  }
  tiff.push(...u16(0x8769), ...u16(4), ...u32(1), ...u32(inicioIfdExif), ...u32(0));
  tiff.push(...u16(entradasExif));
  if (fechas.original) {
    tiff.push(...u16(0x9003), ...u16(2), ...u32(20), ...u32(libre));
    datos.push(...ascii(fechas.original));
  }
  tiff.push(...u32(0), ...datos);

  const cuerpo = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const largo = cuerpo.length + 2;
  const bytes = [0xff, 0xd8, 0xff, 0xe1, largo >> 8, largo & 255, ...cuerpo, 0xff, 0xda, 0, 2];
  return new Uint8Array(bytes).buffer;
}

describe('fechasDeExifDeJpeg (#284)', () => {
  it.each<Orden>(['II', 'MM'])('JPG con fecha de toma (%s): la devuelve', orden => {
    const r = fechasDeExifDeJpeg(jpegConExif(orden, { original: '2026:11:28 09:15:42', modificada: '2026:11:28 10:00:00' }));
    expect(r?.DateTimeOriginal).toBe('2026:11:28 09:15:42');
    expect(r?.DateTime).toBe('2026:11:28 10:00:00');
  });

  it('JPG con EXIF pero sin fecha de toma: no inventa DateTimeOriginal', () => {
    const r = fechasDeExifDeJpeg(jpegConExif('II', { modificada: '2026:11:28 10:00:00' }));
    expect(r?.DateTimeOriginal).toBeUndefined();
  });

  it('JPG sin EXIF: null', () => {
    const sinExif = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0, 4, 0, 0, 0xff, 0xda, 0, 2]).buffer;
    expect(fechasDeExifDeJpeg(sinExif)).toBeNull();
  });

  it('PNG: null', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).buffer;
    expect(fechasDeExifDeJpeg(png)).toBeNull();
  });

  it('un archivo cortado o roto no lanza: null', () => {
    const entero = new Uint8Array(jpegConExif('II', { original: '2026:11:28 09:15:42' }));
    expect(fechasDeExifDeJpeg(entero.slice(0, 20).buffer)).toBeNull();
    expect(fechasDeExifDeJpeg(new ArrayBuffer(0))).toBeNull();
  });
});
