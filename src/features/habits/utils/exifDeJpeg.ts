/**
 * Lee las fechas de toma que un JPG guarda en su EXIF, sin librerías. Sirve en la web, donde expo-image-picker no entrega
 * el EXIF (`getImageMetadata` en `ExponentImagePicker.web.ts` solo lee el ancho y el alto) pero sí el `File` original.
 *
 * Solo lee lo que el archivo dice: si no trae fecha (un PNG, una captura de pantalla, una foto reenviada por WhatsApp), devuelve
 * `null`. **Nunca inventa una fecha** (ni la hora actual ni la de modificación del archivo): la acción del día la compara
 * con la subida (±15 min, Ley VI) y es antifraude.
 */

/** Con la misma forma que el `exif` que entrega expo-image-picker en el teléfono, para pasarlo por el mismo `instanteDelExif`. */
export interface FechasDelExif {
  DateTimeOriginal?: string;
  DateTimeDigitized?: string;
  DateTime?: string;
}

const ETIQUETA_DATETIME = 0x0132;
const ETIQUETA_PUNTERO_EXIF = 0x8769;
const ETIQUETA_DATETIME_ORIGINAL = 0x9003;
const ETIQUETA_DATETIME_DIGITALIZADA = 0x9004;
const TIPO_ASCII = 2;

/** El EXIF vive en el primer segmento APP1 (máx. 64 KB) al comienzo del archivo: no hace falta leer la foto entera. */
export const BYTES_QUE_BASTAN_PARA_EL_EXIF = 131072;

export function fechasDeExifDeJpeg(buffer: ArrayBuffer): FechasDelExif | null {
  try {
    const vista = new DataView(buffer);
    if (vista.byteLength < 4 || vista.getUint16(0) !== 0xffd8) return null;
    let posicion = 2;
    while (posicion + 4 <= vista.byteLength) {
      if (vista.getUint8(posicion) !== 0xff) return null;
      const marcador = vista.getUint8(posicion + 1);
      if (marcador === 0xda || marcador === 0xd9) return null; // empieza la imagen: ya no hay metadatos
      const largo = vista.getUint16(posicion + 2);
      if (marcador === 0xe1 && vista.getUint32(posicion + 4) === 0x45786966 && vista.getUint16(posicion + 8) === 0) {
        return fechasDelBloqueTiff(vista, posicion + 10, Math.min(posicion + 2 + largo, vista.byteLength));
      }
      posicion += 2 + largo;
    }
    return null;
  } catch {
    return null;
  }
}

function fechasDelBloqueTiff(vista: DataView, inicio: number, fin: number): FechasDelExif | null {
  const bigEndian = vista.getUint16(inicio) === 0x4d4d;
  if (!bigEndian && vista.getUint16(inicio) !== 0x4949) return null;
  const le = !bigEndian;
  if (vista.getUint16(inicio + 2, le) !== 42) return null;

  const texto = (entrada: number): string | null => {
    if (vista.getUint16(entrada + 2, le) !== TIPO_ASCII) return null;
    const cuenta = vista.getUint32(entrada + 4, le);
    const desde = cuenta <= 4 ? entrada + 8 : inicio + vista.getUint32(entrada + 8, le);
    if (cuenta === 0 || desde + cuenta > fin) return null;
    let salida = '';
    for (let i = 0; i < cuenta; i++) {
      const caracter = vista.getUint8(desde + i);
      if (caracter === 0) break;
      salida += String.fromCharCode(caracter);
    }
    return salida;
  };

  const resultado: FechasDelExif = {};
  let punteroExif: number | null = null;
  const recorrer = (directorio: number, alEntrada: (etiqueta: number, entrada: number) => void) => {
    if (directorio + 2 > fin) return;
    const cuenta = vista.getUint16(directorio, le);
    for (let i = 0; i < cuenta; i++) {
      const entrada = directorio + 2 + i * 12;
      if (entrada + 12 > fin) return;
      alEntrada(vista.getUint16(entrada, le), entrada);
    }
  };

  recorrer(inicio + vista.getUint32(inicio + 4, le), (etiqueta, entrada) => {
    if (etiqueta === ETIQUETA_DATETIME) resultado.DateTime = texto(entrada) ?? undefined;
    if (etiqueta === ETIQUETA_PUNTERO_EXIF) punteroExif = vista.getUint32(entrada + 8, le);
  });
  if (punteroExif !== null) {
    recorrer(inicio + punteroExif, (etiqueta, entrada) => {
      if (etiqueta === ETIQUETA_DATETIME_ORIGINAL) resultado.DateTimeOriginal = texto(entrada) ?? undefined;
      if (etiqueta === ETIQUETA_DATETIME_DIGITALIZADA) resultado.DateTimeDigitized = texto(entrada) ?? undefined;
    });
  }
  return resultado.DateTimeOriginal || resultado.DateTimeDigitized || resultado.DateTime ? resultado : null;
}
