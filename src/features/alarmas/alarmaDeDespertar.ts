import * as habitsApi from '../habits/api/habitsApi';
import * as recordatorios from '../habits/notificaciones/recordatoriosDeHabito';
import { reprogramarLasAlarmasConElServidor } from '../training/utils/reprogramarLasAlarmas';

/**
 * Yo → Alarmas → Despertar: la alarma de un hábito desde fuera de Entrenar (2026-12-21).
 *
 * Es el MISMO dato que prende y apaga la fila de Despertar en la lista de Entrenar: el aviso del hábito entero (`fijarAvisoDelHabito`). Antes mandaba el
 * horario general con el `PATCH`: gastaba uno de los 3 cambios de la semana, y si los días tenían un aviso propio no los tocaba, así que decía «Suena
 * todos los días» y la siguiente puesta al día la callaba.
 */

/** ¿Este teléfono tiene alguna alarma puesta de ese hábito? Se mira lo programado, no lo que dice el servidor: sin permiso no hay ninguna. */
export async function alarmaPuestaEnEsteTelefono(userId: string, habitoId: string): Promise<boolean> {
  return ((await recordatorios.recordatoriosPorHabito(userId)).get(habitoId)?.length ?? 0) > 0;
}

/** Prende («A la hora») o apaga la alarma para todos los días. Devuelve si quedó sonando en este teléfono. Lanza si no se pudo guardar. */
export async function cambiarAlarmaDeDespertar(
  userId: string,
  despertar: { habitoId: string; titulo: string; hora: string },
  encender: boolean,
): Promise<boolean> {
  const avisos = encender ? [0] : [];
  await habitsApi.fijarAvisoDelHabito(despertar.habitoId, avisos, true);
  // Lo pidió la persona: es el momento de pedir el permiso de avisos (la puesta al día no lo pide).
  if (encender && !(await recordatorios.pedirPermiso())) return false;
  // Como lo dice el servidor: con la hora de cada día y respetando un cambio de hora con fecha (D-217).
  const { preferencias } = await reprogramarLasAlarmasConElServidor(userId, { habitoId: despertar.habitoId });
  if (!preferencias) await recordatorios.programar(userId, despertar.habitoId, despertar.titulo, despertar.hora, avisos);
  return alarmaPuestaEnEsteTelefono(userId, despertar.habitoId);
}
