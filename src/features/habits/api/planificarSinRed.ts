import { escribirOEncolar, escriturasEsperando, type MetodoDeEscritura } from '../../sinRed/escrituraSinRed';
import { horaReal } from '../../sinRed/horaReal';
import { registrarAjusteDeLectura } from '../../sinRed/lecturasGuardadas';
import { fechaLocal } from '../notificaciones/utils/alarmasPorDia';
import type { DesbloqueoHabitoApi, DiaDelHabitoApi, DiaDeLaSemanaApi, PlanDesbloqueosApi, PreferenciaHabitoApi } from '../types/habits.types';
import { conElAvisoDelHabito, conElAvisoGeneral } from '../utils/avisoDelHabito';

/**
 * Spec 048, fase 3 (FR-019, D13, D14): planificar hábitos y alarmas sin señal.
 *
 * Todas las escrituras de planificar (hora, aviso y alarma de un día o general, apagar un día, plan de la semana, pausar, quitar o
 * agregar un hábito al plan) pasan por `escribirOEncolar`: sin señal se guardan con la hora real y se ven al instante. La hoja
 * reprograma las alarmas del teléfono con lo elegido apenas termina la llamada, así que suenan a la hora nueva sin esperar al servidor.
 *
 * - El aviso de «rige mañana» (D-91) se calcula con la hora real: el cambio de hora siempre rige desde mañana, y el servidor lo corrige al
 *   llegar. Si cambió algo en su cuenta después de lo que hiciste (otro teléfono, tu mentora), gana lo suyo y se avisa (D13).
 * - Los ajustes de lectura dibujan lo pendiente sobre las preferencias, los días de la semana y el plan de desbloqueos guardados.
 * - **Un hábito propio nuevo (`POST /habits`) necesita señal**: el servidor le pone el `id` con el que se planifica todo lo demás.
 */
export function escribirDeHabito(
  etiqueta: string,
  metodo: MetodoDeEscritura,
  ruta: string,
  cuerpo?: unknown,
  resumen?: string | null,
): Promise<void> {
  return escribirOEncolar<void>(
    { area: 'habitos', etiqueta, metodo, ruta, ...(cuerpo !== undefined ? { cuerpo } : {}), ...(resumen ? { resumen } : {}) },
    { validar: () => undefined, optimista: () => undefined },
  );
}

/** El cambio de hora de un hábito siempre rige desde mañana (D-91): lo mismo que responde el servidor, con la hora real. */
export function cambioDeHoraDeMananaEnEspera(): { deferred: boolean; deferredEffectiveDate: string } {
  const ahora = horaReal().instante;
  return { deferred: true, deferredEffectiveDate: fechaLocal(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1)) };
}

const hora = (t: unknown): string | null => (typeof t === 'string' ? t.slice(0, 5) : null);

export function resumenDeHora(triggerTime: unknown, limitTime?: unknown): string | null {
  const desde = hora(triggerTime);
  if (!desde) return null;
  const hasta = hora(limitTime);
  return hasta ? `Hora: ${desde} a ${hasta}` : `Hora: ${desde}`;
}

const RUTA_PREFERENCIAS = '/api/v1/habit-preferences';

type EscrituraEsperando = Awaited<ReturnType<typeof escriturasEsperando>>[number];

type CuerpoDelPatch = {
  triggerTime?: string | null; limitTime?: string | null;
  reminderEnabled?: boolean; reminderMinutesBefore?: number | null; reminderMinutesList?: number[];
};

/** La hora general que espera la señal (`PATCH /habit-preferences/{id}`), o `null` si esa escritura es otra cosa. */
function horaGeneralQueEspera(e: EscrituraEsperando): { habitoId: string; cuerpo: CuerpoDelPatch } | null {
  const m = /^\/api\/v1\/habit-preferences\/([^/]+)$/.exec(e.ruta);
  return m && e.metodo === 'PATCH' ? { habitoId: m[1], cuerpo: (e.cuerpo ?? {}) as CuerpoDelPatch } : null;
}

/** El aviso general que espera la señal: el del hábito entero (`PUT …/reminder`, D-373) o el que lleva un cambio de hora. `null` si no trae ninguno. */
function avisoGeneralQueEspera(e: EscrituraEsperando): { habitoId: string; avisos: number[]; todosLosDias: boolean } | null {
  const conHora = horaGeneralQueEspera(e);
  const m = /^\/api\/v1\/habit-preferences\/([^/]+)\/reminder$/.exec(e.ruta);
  const habitoId = conHora?.habitoId ?? (m && e.metodo === 'PUT' ? m[1] : null);
  const c = (e.cuerpo ?? {}) as CuerpoDelPatch & { allWeekdays?: boolean };
  if (habitoId === null || c.reminderEnabled === undefined) return null;
  const avisos = c.reminderMinutesList ?? (c.reminderMinutesBefore == null ? [] : [c.reminderMinutesBefore]);
  return { habitoId, avisos: c.reminderEnabled ? avisos : [], todosLosDias: c.allWeekdays === true };
}

/** Lo que espera la señal de UN día de la semana, puesto sobre los siete días de ese hábito. Vale para `/weekdays` y para `weekdays` de la lista. */
function semanaConLoQueEspera<T extends DiaDelHabitoApi>(habitoId: string, semana: T[], e: EscrituraEsperando): T[] {
  const m = /^\/api\/v1\/habit-preferences\/([^/]+)\/weekdays\/([A-Z]+)(\/reminder|\/active)?$/.exec(e.ruta);
  if (!m || m[1] !== habitoId) return semana;
  const c = (e.cuerpo ?? {}) as { triggerTime?: string; limitTime?: string | null; reminderEnabled?: boolean; reminderMinutesList?: number[] };
  return semana.map(d => {
    if (d.weekday !== m[2]) return d;
    if (m[3] === '/reminder' && e.metodo === 'PUT') return { ...d, reminderEnabled: c.reminderEnabled, reminderMinutesList: c.reminderMinutesList ?? [], customReminder: true };
    if (m[3] === '/active' && e.metodo === 'DELETE') return { ...d, active: false };
    if (!m[3] && e.metodo === 'PUT') {
      const limite = (d as { limitTime?: string | null }).limitTime;
      return { ...d, triggerTime: c.triggerTime ?? d.triggerTime, ...(limite === undefined && c.limitTime === undefined ? {} : { limitTime: c.limitTime === undefined ? limite : c.limitTime }), custom: true, customTime: true };
    }
    return d;
  });
}

registrarAjusteDeLectura(async (ruta, datos) => {
  const limpia = ruta.split('?')[0];
  const esLista = limpia === RUTA_PREFERENCIAS;
  const dias = /^\/api\/v1\/habit-preferences\/([^/]+)\/weekdays$/.exec(limpia);
  const esDesbloqueos = limpia === '/api/v1/habit-unlocks';
  if (!esLista && !dias && !esDesbloqueos) return datos;
  const esperando = await escriturasEsperando('habitos');
  if (esperando.length === 0) return datos;

  // `GET /habit-preferences` envuelve las preferencias en `{ habits: [...] }`.
  const envuelta = esLista && datos && typeof datos === 'object' && Array.isArray((datos as { habits?: unknown }).habits);
  if (esLista && envuelta) {
    let prefs = (datos as { habits: PreferenciaHabitoApi[] }).habits;
    for (const e of esperando) {
      const hora = horaGeneralQueEspera(e);
      const aviso = avisoGeneralQueEspera(e);
      prefs = prefs.map(p => {
        const conHora = hora?.habitoId === p.habitId
          ? {
              ...p,
              triggerTime: hora.cuerpo.triggerTime ?? p.triggerTime,
              limitTime: hora.cuerpo.limitTime === undefined ? p.limitTime : hora.cuerpo.limitTime,
              customized: true,
            }
          : p;
        const conAviso = aviso?.habitoId === p.habitId ? conElAvisoDelHabito(conHora, aviso.avisos, aviso.todosLosDias) : conHora;
        // La fila de la lista dice «Con alarma» mirando sus siete días: lo que espera de un día también va acá, no solo en el Horario.
        return conAviso.weekdays ? { ...conAviso, weekdays: semanaConLoQueEspera(p.habitId, conAviso.weekdays, e) } : conAviso;
      });
    }
    return { ...(datos as object), habits: prefs };
  }

  if (dias && Array.isArray(datos)) {
    let semana = datos as DiaDeLaSemanaApi[];
    for (const e of esperando) {
      const aviso = avisoGeneralQueEspera(e);
      semana = aviso?.habitoId === dias[1]
        ? semana.map(d => (aviso.todosLosDias || d.customReminder !== true ? conElAvisoGeneral(d, aviso.avisos) : d))
        : semanaConLoQueEspera(dias[1], semana, e);
    }
    return semana;
  }

  if (esDesbloqueos && datos && typeof datos === 'object' && Array.isArray((datos as PlanDesbloqueosApi).items)) {
    const plan = datos as PlanDesbloqueosApi;
    let items: DesbloqueoHabitoApi[] = plan.items;
    for (const e of esperando) {
      const m = /^\/api\/v1\/habit-unlocks\/([^/]+)$/.exec(e.ruta);
      if (!m) continue;
      if (e.metodo === 'DELETE') items = items.filter(i => i.habitId !== m[1]);
      else if (e.metodo === 'PATCH') {
        const c = e.cuerpo as { active: boolean; pausedUntil?: string };
        items = items.map(i => (i.habitId === m[1] ? { ...i, paused: !c.active, pausedUntil: c.active ? null : c.pausedUntil ?? null } : i));
      } else if (e.metodo === 'PUT' && !items.some(i => i.habitId === m[1])) {
        items = [...items, { habitId: m[1], unlockDay: 1, chosenAt: e.hechoEn, paused: false, pausedUntil: null }];
      }
    }
    return { ...plan, items };
  }
  return datos;
});
