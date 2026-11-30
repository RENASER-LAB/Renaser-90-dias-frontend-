import { CORREO_DE_SOPORTE } from './motivosDeDenuncia';

/**
 * Las normas de la comunidad (spec 061, FR-030) y cuándo se piden. Sin React.
 *
 * El texto vigente lo manda el servidor (`GET /api/v1/community/rules`); este es el de respaldo (versión 1, para revisión del
 * dueño) por si el servidor no lo trae. La aceptación vale por cuenta y por versión: la subida de versión se pide una vez más.
 */
export const VERSION_DE_NORMAS_POR_OMISION = 1;

export const PUNTOS_DE_LAS_NORMAS: readonly string[] = [
  'Trata a las demás personas con respeto. No se permiten insultos, burlas ni acoso.',
  'No publiques contenido sexual, desnudos ni violencia.',
  'No amenaces ni compartas datos privados de otras personas sin su permiso.',
  'No uses la comunidad para vender, hacer spam ni promocionar cosas ajenas al programa.',
  'Esta app es para mayores de 18 años.',
  'Si ves algo que no cumple estas normas, denúncialo desde el menú «…». Revisamos las denuncias en un máximo de 24 horas y quien denuncia queda en reserva.',
  `Si no se cumplen, podemos ocultar el contenido y suspender la cuenta. Puedes bloquear a quien te incomode. Escríbenos a ${CORREO_DE_SOPORTE}.`,
];

export const INTRODUCCION_DE_LAS_NORMAS = 'En Renaser nos acompañamos para crecer. Para que esto sea seguro:';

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
 * ¿Hay que mostrar la hoja antes de publicar, comentar o escribir? Solo si la funcionalidad existe en el servidor y esta cuenta
 * no aceptó la versión vigente. Soporte y SER no pasan por acá (quien llama no pregunta).
 */
export function debePedirNormas(params: { disponible: boolean; aceptadaEnElServidor: boolean; aceptadaEnElTelefono: boolean }): boolean {
  if (!params.disponible) return false;
  return !(params.aceptadaEnElServidor || params.aceptadaEnElTelefono);
}
