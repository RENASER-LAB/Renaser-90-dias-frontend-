import { CORREO_DE_SOPORTE } from './motivosDeDenuncia';

/**
 * Las normas de la comunidad (spec 061, FR-030) y cuándo se piden. Sin React.
 *
 * El texto y la versión vigentes los manda el servidor (`GET /api/v1/community/rules`: `texto`, `version`). El texto de acá abajo es
 * solo el RESPALDO LOCAL (versión 1): se usa únicamente cuando el servidor no mandó un texto legible. La aceptación vale por cuenta y por
 * versión: la subida de versión se pide una vez más.
 */
export const VERSION_DE_NORMAS_POR_OMISION = 1;

/** RESPALDO LOCAL: solo si el servidor no manda el texto de las normas (falló la lectura o vino vacío). */
export const INTRODUCCION_DE_RESPALDO = 'En Renaser nos acompañamos para crecer. Para que esto sea seguro:';

/** RESPALDO LOCAL: solo si el servidor no manda el texto de las normas (falló la lectura o vino vacío). */
export const PUNTOS_DE_RESPALDO: readonly string[] = [
  'Trata a las demás personas con respeto. No se permiten insultos, burlas ni acoso.',
  'No publiques contenido sexual, desnudos ni violencia.',
  'No amenaces ni compartas datos privados de otras personas sin su permiso.',
  'No uses la comunidad para vender, hacer spam ni promocionar cosas ajenas al programa.',
  'Esta app es para mayores de 18 años.',
  'Si ves algo que no cumple estas normas, denúncialo desde el menú «…». Revisamos las denuncias en un máximo de 24 horas y no mostraremos tu nombre a la otra persona.',
  `Si no se cumplen, podemos ocultar el contenido y suspender la cuenta. Puedes bloquear a quien te incomode. Escríbenos a ${CORREO_DE_SOPORTE}.`,
];

export type NormasParaMostrar = { introduccion: string; puntos: readonly string[]; delServidor: boolean };

/**
 * Lee el texto del servidor (`normas.md`): las líneas que empiezan con «<!--» no se muestran, las numeradas («1. …») son los puntos y lo
 * demás, en orden, la introducción. Sin ningún punto numerado (texto vacío o con otra forma) se usa el respaldo local.
 */
export function normasParaMostrar(textoDelServidor: string | null | undefined): NormasParaMostrar {
  const lineas = (textoDelServidor ?? '')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0 && !l.startsWith('<!--'));
  const puntos: string[] = [];
  const introduccion: string[] = [];
  for (const linea of lineas) {
    const punto = /^\d+[.)]\s+(.*)$/.exec(linea);
    if (punto) puntos.push(punto[1]);
    else if (puntos.length === 0) introduccion.push(linea);
  }
  if (puntos.length === 0) return { introduccion: INTRODUCCION_DE_RESPALDO, puntos: PUNTOS_DE_RESPALDO, delServidor: false };
  return { introduccion: introduccion.join(' '), puntos, delServidor: true };
}

export const TEXTOS_DE_NORMAS = {
  titulo: 'Normas de la comunidad',
  aceptar: 'Acepto las normas',
  ahoraNo: 'Ahora no',
  aceptando: 'Guardando…',
  sinConexion: 'Necesitas conexión para aceptar las normas. Inténtalo de nuevo.',
  noSePudo: 'No se pudo guardar. Inténtalo de nuevo.',
  entrada: 'Normas y contacto',
  entradaDetalle: 'Qué se permite y cómo escribirnos',
  escribirASoporte: 'Escribir a soporte',
  bloqueadas: 'Personas bloqueadas',
} as const;

/** La clave con la que se recuerda en el teléfono que esta cuenta aceptó esta versión. */
export function claveDeNormasAceptadas(usuarioId: string, version: number): string {
  return `renaser.normas.${usuarioId}.v${version}`;
}

/** Lo guardado es `'1'` o nada; cualquier otra cosa (ilegible, vacío) cuenta como «sin aceptar». */
export function leerNormasAceptadas(valorGuardado: string | null | undefined): boolean {
  return valorGuardado === '1';
}

/**
 * ¿Hay que mostrar la hoja antes de publicar, comentar o escribir? Solo si el servidor las ofrece, las EXIGE (`exigidas`, el interruptor
 * `muro.normas`) y esta cuenta no aceptó la versión vigente. Con `exigidas` en falso no se interrumpe a nadie; `borrador` ya no decide nada
 * (el dueño aprobó el texto el 30/11).
 */
export function debePedirNormas(params: {
  disponible: boolean;
  aceptadaEnElServidor: boolean;
  aceptadaEnElTelefono: boolean;
  exigidas?: boolean;
}): boolean {
  if (!params.disponible) return false;
  if (!params.exigidas) return false;
  return !(params.aceptadaEnElServidor || params.aceptadaEnElTelefono);
}
