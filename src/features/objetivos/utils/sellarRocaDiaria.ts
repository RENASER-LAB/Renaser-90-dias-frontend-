import {
  ALMACENAMIENTO_SIN_CONFIGURAR,
  almacenamientoSinConfigurar,
  subirArchivoAS3,
} from '../../habits/api/evidenciaHabitoApi';
import { esNavegadorDeComputadora } from '../../habits/utils/navegadorDeComputadora';
import { RechazoParaMostrar } from '../../habits/utils/destinoDeFoto';
import type { ArchivoEvidencia } from '../../habits/utils/capturarEvidencia';
import { ApiError } from '../../../services/http/apiClient';
import { registrarEvidenciaRoca, solicitarUrlSubidaEvidenciaRoca } from '../api/objetivosApi';
import { AVISO_TODAVIA_NO_LLEGO, encolarAccionMarcada, estaEnEspera } from '../api/planSinRed';

/**
 * Cierra una acción del día con su evidencia. Devuelve los puntos que otorgó el servidor.
 *
 * **El bug que esto arregla.** Training abría el modal de evidencia de hábitos para las tarjetas de
 * VIDA Y NEGOCIO, y ese modal pega siempre contra `/api/v1/habit-tracks/{id}/...`. A una roca se le
 * pasaba su **id de roca**, que no existe en `habit_tracks`: 404. No se notaba porque hasta ahora
 * esa dimensión estaba siempre vacía y no había ninguna tarjeta que tocar.
 *
 * **Tres pasos, no cuatro.** Un hábito necesita `/evidence` y después `/complete`, y es el segundo
 * el que da los puntos. Una roca se cierra y se premia en la misma llamada, así que repetirla da
 * `409 ALREADY_COMPLETED`.
 *
 * Se reusan `subirArchivoAS3` y la guardia de almacenamiento de `habits` en vez de duplicarlas: son
 * el PUT genérico a una URL prefirmada, no tienen nada de hábitos, y `objetivos` ya depende de ese
 * módulo (la rueda de hora). La dependencia inversa —`habits` sabiendo de rocas— sí estaría mal, y
 * es la que se evitó dejando el modal con un parámetro `sellarPersonalizado`.
 */
export async function sellarRocaDiaria(
  rocaId: string,
  datos: { archivo: Pick<ArchivoEvidencia, 'uri' | 'mimeType' | 'tipo' | 'tomadaEn'> | null; texto: string }
): Promise<number> {
  const { archivo, texto } = datos;
  // Spec 048 fase 3 (P6): una acción agendada sin señal todavía no tiene su `id` del servidor; no se marca hasta que llegue.
  if (estaEnEspera(rocaId)) throw new Error(AVISO_TODAVIA_NO_LLEGO);
  let bucket: string | null = null;
  let rutaStorage: string | null = null;

  // Ley VI: una FOTO tiene que traer cuándo fue tomada, y el servidor lo compara con el instante
  // de subida (±15 min). El backend rechaza el null con un 400 correcto pero ilegible para el
  // aprendiz ("timestampExif es obligatorio..."), así que se corta acá diciendo qué hacer.
  if (archivo && archivo.tipo === 'FOTO' && !archivo.tomadaEn) {
    // Es un `RechazoParaMostrar`: el texto está escrito para la persona y la hoja de evidencia lo muestra tal cual (#284).
    throw new RechazoParaMostrar(
      'Esta imagen no guarda la fecha en que fue tomada, y tus acciones del día la necesitan como prueba. ' +
        (esNavegadorDeComputadora()
          ? 'Entra desde tu teléfono y saca la foto ahí, o deja tu evidencia por escrito.'
          : 'Saca la foto con la cámara desde aquí, o deja tu evidencia por escrito.')
    );
  }
  try {
    if (archivo) {
      const url = await solicitarUrlSubidaEvidenciaRoca(rocaId, archivo.mimeType);
      if (almacenamientoSinConfigurar(url.uploadUrl)) {
        throw new Error(ALMACENAMIENTO_SIN_CONFIGURAR);
      }
      await subirArchivoAS3(url.uploadUrl, archivo.uri, archivo.mimeType);
      bucket = url.bucket;
      rutaStorage = url.ruta;
    }

    const roca = await registrarEvidenciaRoca(rocaId, {
      tipo: archivo ? archivo.tipo : 'TEXTO',
      bucket,
      rutaStorage,
      contenidoTexto: texto || null,
      timestampExif: archivo?.tomadaEn ?? null,
    });
    await dejarDeRepetirLaAccion(rocaId);
    return roca.puntosOtorgados;
  } catch (error) {
    // Spec 048 fase 3 (FR-019): sin señal se guarda con la hora real (la foto, en la carpeta sin red) y sale hecha al instante: sus
    // alarmas se apagan ya; los puntos salen con la respuesta del servidor al llegar.
    if (!(error instanceof ApiError && error.esDeRed)) throw error;
    const puntos = await encolarAccionMarcada(rocaId, archivo, texto, error);
    await dejarDeRepetirLaAccion(rocaId);
    return puntos;
  }
}

/**
 * La acción quedó sellada: las repeticiones de su alarma («Repetir si no la atiendo», spec 010) dejan de sonar y no se
 * vuelven a poner, y su aviso «antes de la acción» que todavía no sonó también se cancela (issue #33, 2026-10-27). Pasan
 * por acá todos los cierres de una acción (Training, el registro con foto, el acompañante). Se carga acá adentro para no
 * arrastrar las alarmas locales a quien solo sube una evidencia, y un fallo no puede deshacer una acción que el servidor
 * ya selló. El recordatorio diario general no se toca.
 */
async function dejarDeRepetirLaAccion(rocaId: string): Promise<void> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { atenderLaAccion } = require('../notificaciones/repeticionesDeAcciones') as typeof import('../notificaciones/repeticionesDeAcciones');
    await atenderLaAccion(rocaId);
  } catch {
    // Las repeticiones de hoy sonarían una vez más; la acción ya quedó sellada.
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { cancelarElAvisoDeLaAccion } = require('../notificaciones/recordatoriosDeAcciones') as typeof import('../notificaciones/recordatoriosDeAcciones');
    await cancelarElAvisoDeLaAccion(rocaId);
  } catch {
    // El aviso se quita en la próxima lectura de la lista, como antes; la acción ya quedó sellada.
  }
}
