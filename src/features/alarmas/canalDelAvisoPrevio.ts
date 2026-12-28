import { combinacionEfectiva, type CombinacionDeAlarma } from '../habits/notificaciones/utils/combinacionDeAlarma';
import { CANAL_DEL_AVISO_PREVIO, canalDeAlarma, conVibracion, sinVibracion, type CanalDeAlarma } from './sonidoDeAlarma';

/** El canal del recordatorio. Respeta si la persona pidió vibración o nada de sonido. */
export function canalDelAvisoPrevio(combinacion: CombinacionDeAlarma): CanalDeAlarma {
  const { sonido, vibracion } = combinacionEfectiva(combinacion, 'campana');
  if (!sonido) return conVibracion(canalDeAlarma('habitos', 'vibrar'));
  return vibracion ? conVibracion(CANAL_DEL_AVISO_PREVIO) : sinVibracion(CANAL_DEL_AVISO_PREVIO);
}

/** El canal de un aviso: el del recordatorio si es de antes de la hora; si no, el de su alarma. */
export function canalSegunLaAntelacion(minutosAntes: number, deLaAlarma: CanalDeAlarma, combinacion: CombinacionDeAlarma): CanalDeAlarma {
  return minutosAntes > 0 ? canalDelAvisoPrevio(combinacion) : deLaAlarma;
}
