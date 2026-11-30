import { CORREO_DE_CONTACTO } from '../../legal/enlacesLegales';
import type { TipoDeObjetivo } from '../types/moderacion.types';

/**
 * Denunciar (spec 061, FR-002): la lista cerrada de motivos y los textos que ve la persona. Sin React.
 *
 * `codigo` es lo que viaja al servidor; `etiqueta`, lo que se lee. Los textos son los aprobados por el dueño el 30/11.
 */
export const MOTIVOS_DE_DENUNCIA = [
  { codigo: 'ACOSO', etiqueta: 'Acoso o insultos' },
  { codigo: 'SEXUAL', etiqueta: 'Contenido sexual o desnudez' },
  { codigo: 'VIOLENCIA', etiqueta: 'Violencia o amenazas' },
  { codigo: 'SPAM', etiqueta: 'Spam o venta no permitida' },
  { codigo: 'PRIVACIDAD', etiqueta: 'Comparte información privada' },
  { codigo: 'MENOR_DE_EDAD', etiqueta: 'Sospecho que es menor de edad' },
  { codigo: 'SEGURIDAD', etiqueta: 'Me preocupa su seguridad' },
  { codigo: 'OTRO', etiqueta: 'Otro' },
] as const;

export type CodigoDeMotivo = (typeof MOTIVOS_DE_DENUNCIA)[number]['codigo'];

export const DETALLE_MAXIMO = 500;
export const CORREO_DE_SOPORTE = CORREO_DE_CONTACTO;

export const TEXTOS_DE_DENUNCIA = {
  titulo: '¿Por qué quieres denunciar esto?',
  tituloDetalle: 'Cuéntanos más (opcional)',
  marcaDelDetalle: 'Escribe aquí',
  enviar: 'Enviar denuncia',
  enviando: 'Enviando…',
  volver: 'Volver',
  avisoDelMensaje: 'Se enviarán este mensaje y los 5 anteriores a Administración para revisarlos.',
  gracias: 'Gracias por avisarnos',
  graciasDetalle: 'Revisaremos esto en las próximas 24 horas y no mostraremos tu nombre a la otra persona',
  listo: 'Listo',
  yaDenunciada: 'Ya la denunciaste. La estamos revisando.',
  sinConexion: 'Necesitas conexión para enviar la denuncia. Tu texto se guarda.',
  tope: `Hoy ya enviaste muchas denuncias. Si es urgente, escribe a ${CORREO_DE_SOPORTE}.`,
  noSePudo: 'No se pudo enviar la denuncia. Inténtalo de nuevo.',
  yaNoEsta: 'Esto ya no está disponible, así que no se puede denunciar.',
} as const;

/** Si hay un riesgo ahora: la línea extra tras denunciar con «Me preocupa su seguridad». Números por confirmar con el dueño. */
export const LINEA_DE_SEGURIDAD = 'Si hay un riesgo ahora, llama al 113 (opción 5, salud mental) o al 105 (Policía).';

/** Acepta el código (`ACOSO`) o la etiqueta que manda la bandeja («Acoso o insultos»); algo desconocido se dice como «Otro». */
export function etiquetaDelMotivo(codigoOEtiqueta: string): string {
  const porCodigo = MOTIVOS_DE_DENUNCIA.find(m => m.codigo === codigoOEtiqueta);
  if (porCodigo) return porCodigo.etiqueta;
  return MOTIVOS_DE_DENUNCIA.find(m => m.etiqueta === codigoOEtiqueta)?.etiqueta ?? 'Otro';
}

/** «Denunciar publicación», «Denunciar comentario», «Denunciar mensaje» o «Denunciar a esta persona». */
export function etiquetaDeDenunciar(tipo: TipoDeObjetivo): string {
  switch (tipo) {
    case 'PUBLICACION':
      return 'Denunciar publicación';
    case 'COMENTARIO':
      return 'Denunciar comentario';
    case 'MENSAJE':
      return 'Denunciar mensaje';
    case 'PERSONA':
      return 'Denunciar a esta persona';
  }
}

/** Recorta el detalle al máximo y quita los espacios de los bordes; vacío = no se manda. */
export function detalleParaEnviar(texto: string): string | undefined {
  const limpio = texto.trim().slice(0, DETALLE_MAXIMO);
  return limpio.length > 0 ? limpio : undefined;
}

export function leQuedanCaracteres(texto: string): number {
  return Math.max(0, DETALLE_MAXIMO - texto.length);
}
