import { mensajeDeError } from '../../../services/http/apiClient';
import { RechazoParaMostrar } from './destinoDeFoto';

export const FALLO_GENERICO_DE_EVIDENCIA = 'No se pudo registrar tu evidencia. Intenta de nuevo.';

/**
 * Qué lee la persona en la hoja de evidencia cuando algo falla. Un `RechazoParaMostrar` (p. ej. la foto sin fecha de toma, que
 * en la web llega siempre así) ya trae su texto escrito para ella y se ve tal cual. Un `ApiError` pasa por `mensajeDeError`
 * (el motivo del servidor). Cualquier otro `Error` es técnico y no se muestra: sale el genérico (#284).
 */
export function mensajeDelFalloDeEvidencia(error: unknown): string {
  if (error instanceof RechazoParaMostrar) return error.message;
  return mensajeDeError(error, FALLO_GENERICO_DE_EVIDENCIA);
}
