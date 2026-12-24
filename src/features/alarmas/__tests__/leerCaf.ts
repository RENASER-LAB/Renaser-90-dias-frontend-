import * as fs from 'fs';

/**
 * Lo mínimo de un CAF para probar los sonidos de iPhone sin decodificarlos: recorre sus bloques y lee `desc` (formato)
 * y `data` (tamaño). No es una prueba: lo usan las pruebas. Solo sirve para formatos de paquete fijo, como IMA4.
 */
export interface InfoCaf {
  formato: string;
  tasa: number;
  canales: number;
  segundos: number;
}

export function leerCaf(ruta: string): InfoCaf {
  const caf = fs.readFileSync(ruta);
  if (caf.toString('ascii', 0, 4) !== 'caff') throw new Error(`${ruta} no es un CAF`);
  let desc: { tasa: number; formato: string; bytes: number; cuadros: number; canales: number } | null = null;
  let datos = 0;
  for (let i = 8; i + 12 <= caf.length; ) {
    const tipo = caf.toString('ascii', i, i + 4);
    const tamano = Number(caf.readBigInt64BE(i + 4));
    const inicio = i + 12;
    if (tipo === 'desc') {
      desc = {
        tasa: caf.readDoubleBE(inicio),
        formato: caf.toString('ascii', inicio + 8, inicio + 12),
        bytes: caf.readUInt32BE(inicio + 16),
        cuadros: caf.readUInt32BE(inicio + 20),
        canales: caf.readUInt32BE(inicio + 24),
      };
    }
    // Los primeros 4 bytes de `data` son el contador de ediciones, no audio.
    if (tipo === 'data') datos = (tamano < 0 ? caf.length - inicio : tamano) - 4;
    if (tamano < 0) break;
    i = inicio + tamano;
  }
  if (!desc || !desc.bytes || !datos) throw new Error(`${ruta}: CAF sin formato de paquete fijo o sin datos`);
  return {
    formato: desc.formato,
    tasa: desc.tasa,
    canales: desc.canales,
    segundos: ((datos / desc.bytes) * desc.cuadros) / desc.tasa,
  };
}
