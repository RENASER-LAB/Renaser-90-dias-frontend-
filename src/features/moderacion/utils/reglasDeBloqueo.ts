import { ApiError } from '../../../services/http/apiClient';
import type { DestinoDeModeracion, TipoDeBloqueo } from '../types/moderacion.types';
import { etiquetaDeDenunciar } from './motivosDeDenuncia';

/**
 * Qué se ofrece en el «…» y cómo se clasifica lo que contesta el servidor (spec 061). Sin React.
 *
 * **Esto decide qué se MUESTRA, nunca qué se puede hacer:** el servidor vuelve a validar todo. La relación protegida (mentor, guía,
 * líder, Administración) la decide él: si el bloqueo es `409 RELACION_PROTEGIDA`, la app ofrece silenciar o denunciar.
 */

export const CODIGO_RELACION_PROTEGIDA = 'RELACION_PROTEGIDA';
export const CODIGO_TOPE_DE_DENUNCIAS = 'TOPE_DE_DENUNCIAS';

export type OpcionDelMenu =
  | { clave: 'denunciar'; etiqueta: string; yaDenunciada: boolean }
  | { clave: 'bloquear'; etiqueta: string };

/**
 * Las filas del «…» para una persona que no modera. En lo propio no hay nada (`esMio`); sin `autorId` no se ofrece bloquear;
 * con la funcionalidad apagada, tampoco denunciar ni bloquear.
 */
export function opcionesDelMenu(params: {
  destino: DestinoDeModeracion;
  esMio: boolean;
  denunciasDisponibles: boolean;
  bloqueosDisponibles: boolean;
  yaDenunciada: boolean;
}): OpcionDelMenu[] {
  const { destino, esMio, denunciasDisponibles, bloqueosDisponibles, yaDenunciada } = params;
  if (esMio) return [];
  const filas: OpcionDelMenu[] = [];
  if (denunciasDisponibles) {
    filas.push({ clave: 'denunciar', etiqueta: etiquetaDeDenunciar(destino.tipo), yaDenunciada });
  }
  if (bloqueosDisponibles && destino.autorId) {
    filas.push({ clave: 'bloquear', etiqueta: `Bloquear a ${destino.autorNombre}` });
  }
  return filas;
}

export type FalloDeModeracion = 'sin_red' | 'protegida' | 'tope' | 'no_existe' | 'sin_permiso' | 'otro';

export function clasificarFalloDeModeracion(error: unknown): FalloDeModeracion {
  if (!(error instanceof ApiError)) return 'otro';
  if (error.esDeRed) return 'sin_red';
  if (error.status === 409 && (error.codigo === CODIGO_RELACION_PROTEGIDA || error.codigo === null)) return 'protegida';
  if (error.status === 429) return 'tope';
  if (error.status === 404) return 'no_existe';
  if (error.status === 403) return 'sin_permiso';
  return 'otro';
}

export const TEXTOS_DE_BLOQUEO = {
  titulo: (nombre: string) => `¿Bloquear a ${nombre}?`,
  mensaje:
    'No verás sus publicaciones, comentarios ni mensajes, y no podrá escribirte. No se enterará. Puedes deshacerlo en Normas y contacto → Personas bloqueadas.',
  confirmar: 'Bloquear',
  cancelar: 'Cancelar',
  protegidaTitulo: 'Esta persona te acompaña',
  protegidaMensaje:
    'No se puede bloquear del todo porque te acompaña en el programa. Puedes silenciar sus publicaciones o denunciarla.',
  silenciar: 'Silenciar publicaciones',
  denunciar: 'Denunciar',
  sinConexion: 'Necesitas conexión para bloquear. Inténtalo cuando vuelva la señal.',
  noSePudo: 'No se pudo completar. Inténtalo de nuevo.',
  bloqueada: (nombre: string) => `Ya no ves a ${nombre}.`,
  silenciada: (nombre: string) => `Silenciaste las publicaciones de ${nombre}.`,
  desbloqueada: 'Lo deshiciste.',
} as const;

/** Qué tipo de bloqueo pide cada botón. */
export const TIPO_BLOQUEO: TipoDeBloqueo = 'BLOQUEO';
export const TIPO_SILENCIO: TipoDeBloqueo = 'SILENCIO';

/** Lo que dice la fila de «Personas bloqueadas» bajo el nombre. */
export function detalleDeLaPersonaBloqueada(estado: string): string {
  if (estado === 'EN_PAUSA') return 'En pausa: te acompaña en el programa';
  if (estado === 'SILENCIADA') return 'Publicaciones silenciadas';
  return 'Bloqueada';
}

export const BOTON_DESBLOQUEAR = 'Desbloquear';
export const SIN_BLOQUEADAS = 'No tienes personas bloqueadas.';

/** El texto de un fallo al denunciar o bloquear: el motivo del servidor si lo hay, y lo de siempre si no. Nada de quien pide. */
export function textoDelFallo(
  fallo: FalloDeModeracion,
  textos: { sinConexion: string; tope?: string; yaNoEsta?: string },
  delServidor: string,
): string {
  if (fallo === 'sin_red') return textos.sinConexion;
  if (fallo === 'tope' && textos.tope) return textos.tope;
  if (fallo === 'no_existe' && textos.yaNoEsta) return textos.yaNoEsta;
  return delServidor;
}

/**
 * ¿Se dibuja el «…» de «Más opciones» en algo de otra persona? Solo con la funcionalidad ofrecida, en lo que ya tiene id del
 * servidor y NUNCA en lo propio. A quien modera (ADMIN y ALCHEMIST) le queda su «…» de moderación de siempre.
 */
export function veMasOpciones(params: {
  ofrecida: boolean | undefined;
  puedeModerar: boolean | undefined;
  miId: string | null | undefined;
  autorId: string | null | undefined;
  pendiente?: boolean;
}): boolean {
  if (!params.ofrecida || params.puedeModerar || params.pendiente) return false;
  if (!params.autorId) return false;
  return !!params.miId && params.autorId !== params.miId;
}
