import * as habitsApi from '../habits/api/habitsApi';
import type { PreferenciaHabitoApi } from '../habits/types/habits.types';
import { aFechaIso } from '../habits/utils/semanaDelPlan';
import { sinLosQueEstanEnPausa } from '../habits/notificaciones/alarmasDeLaPausa';
import {
  ajustarRecordatoriosAlServidor,
  completarCambiosDiferidos,
  HAY_RECORDATORIOS_LOCALES,
  recordatoriosPorHabito,
} from '../habits/notificaciones/recordatoriosDeHabito';
import { confirmarAlarmasAlServidor, type ResultadoDeConfirmacion } from './confirmacionDeAlarmas';
import { agruparAvisosQueCoinciden } from './avisosJuntos';
import {
  ponerLasAlarmasDeAccionesEnSuCanal,
  ponerLasAlarmasDeEventosEnSuCanal,
  ponerLasAlarmasDeHabitosEnSuCanal,
  ponerLosTonosEnIphoneUnaVez,
} from './cambioDeSonido';
import { ponerLosNombresEnLosAvisos } from './nombresEnLosAvisos';
import { agregarRutaALasAlarmasDeHabitos, rearmarAlarmasProgramadas, tocaRearmar } from './rearmarAlarmas';

/**
 * Al abrir la app y al volver a primer plano (como mucho cada 10 min), deja las alarmas de este
 * teléfono como tienen que estar y recién ahí se lo confirma al servidor (D-217, 2026-09-28). En orden:
 *
 * 1. **Rearmar** las ya programadas (Android): las de antes del permiso de alarmas exactas quedan
 *    exactas, y las que el sistema borró al detener la app vuelven (`rearmarAlarmas.ts`). Todo en silencio:
 *    desde el 2026-10-31 no hay hoja ni aviso que diga que el teléfono las había borrado; el push de respaldo
 *    del servidor cubre el primer aviso de cada hábito mientras tanto.
 * 2. **Cambios de hora con fecha** que ya pueden pasar a ser la diaria (`completarCambiosDiferidos`).
 * 3. **Lo que dice el servidor** (`GET /habit-preferences`): arma lo que falta (teléfono nuevo,
 *    reinstalación), cancela lo que se apagó y ajusta lo que cambió en otro dispositivo.
 * 4. **La ruta** en las alarmas de hábitos de antes de D-218, para que tocarlas abra Training.
 *    4 bis (E-641): las alarmas de hábitos que siguen en un canal de antes, que no vibra, pasan al canal `-vib`
 *    (`ponerLasAlarmasDeHabitosEnSuCanal`), con la misma hora y el mismo identificador. Spec 010: y lo mismo con las de las
 *    acciones de los objetivos (`ponerLasAlarmasDeAccionesEnSuCanal`). Spec 062 FR-025: y las de eventos de quien nunca
 *    eligió un tono dejan «El del teléfono» (`ponerLasAlarmasDeEventosEnSuCanal`).
 * 5. **Confirmar** al servidor: con esto el push de inicio deja de ir también a este teléfono.
 *
 * El paso 3 también deja al día cómo suena cada hábito (spec 009) y RENUEVA la ventana de 7 días de las repeticiones
 * de «Repetir si no la atiendo» (`habits/notificaciones/repeticiones.ts`): sin esa renovación, que corre cada vez que
 * la app se abre, las repeticiones se acabarían a la semana.
 *
 * Un paso que falla no impide los demás, salvo la confirmación: si no se pudo leer lo que el servidor
 * sabe (paso 3), no se confirma — mejor un aviso de más que uno de menos.
 */
export interface DependenciasDePuestaAlDia {
  rearmar: (ahoraMs: number) => Promise<number | null>;
  completarDiferidos: (userId: string, ahora: Date) => Promise<number>;
  preferencias: () => Promise<PreferenciaHabitoApi[]>;
  armarQueFaltan: (userId: string, preferencias: PreferenciaHabitoApi[]) => Promise<number>;
  agregarRutas: (userId: string, ahoraMs: number) => Promise<number>;
  confirmar: () => Promise<ResultadoDeConfirmacion>;
  /** E-410: los avisos que coinciden suenan una sola vez. Opcional para las pruebas de antes. */
  agrupar?: (userId: string, ahoraMs: number) => Promise<number>;
  /**
   * E-641: pasa al canal que vibra las alarmas de hábitos que siguen en un canal de antes. Va ANTES de agrupar (que
   * ordena los avisos con los canales ya nuevos). Opcional para las pruebas de antes.
   */
  canales?: (userId: string, ahoraMs: number) => Promise<number>;
}

export interface ResultadoDePuestaAlDia {
  rearmadas: number | null;
  convertidas: number;
  armadas: number | null;
  conRuta: number;
  confirmacion: ResultadoDeConfirmacion | 'sin_lectura_del_servidor';
}

const porDefecto: DependenciasDePuestaAlDia = {
  rearmar: ahoraMs => rearmarAlarmasProgramadas(ahoraMs),
  completarDiferidos: (userId, ahora) => completarCambiosDiferidos(userId, ahora),
  // Issue #335: sin los que están en pausa. Para el paso 3 es como si el servidor no los listara: sus alarmas se retiran, y al volver se arman otra vez.
  preferencias: async () => sinLosQueEstanEnPausa(await habitsApi.obtenerPreferencias(), aFechaIso(new Date())),
  // Spec 023, FR-018: con la lista COMPLETA y leída bien (si falló, `armadas` queda en null y no se llega aquí), lo que el
  // servidor ya no lista —los hábitos de la formación anterior— deja de sonar.
  // Issue #344: y los que quedan como estaban llevan el nombre que se lee en la app.
  armarQueFaltan: async (userId, preferencias) => {
    const armadas = await ajustarRecordatoriosAlServidor(userId, preferencias, { retirarLosQueYaNoEstan: true });
    await ponerLosNombresEnLosAvisos(userId, new Map(preferencias.map(p => [p.habitId, p.title])));
    return armadas;
  },
  agregarRutas: async (userId, ahoraMs) => agregarRutaALasAlarmasDeHabitos(await recordatoriosPorHabito(userId), ahoraMs),
  confirmar: () => confirmarAlarmasAlServidor(),
  agrupar: (userId, ahoraMs) => agruparAvisosQueCoinciden(userId, ahoraMs),
  // E-641: hábitos y, desde la spec 010, las acciones de los objetivos (el recordatorio diario y el aviso de cada acción).
  // Spec 062 FR-025: y los eventos.
  // Issue #341: en iPhone no hay canales; lo de una versión anterior se reescribe una vez con su tono.
  canales: async (userId, ahoraMs) =>
    Number(await ponerLosTonosEnIphoneUnaVez(userId, ahoraMs)) +
    (await ponerLasAlarmasDeHabitosEnSuCanal(userId, ahoraMs)) +
    (await ponerLasAlarmasDeAccionesEnSuCanal(userId, ahoraMs)) +
    (await ponerLasAlarmasDeEventosEnSuCanal(userId, ahoraMs)),
};

let ultima: number | null = null;
/** Con quién corrió la última vez: al entrar alguien (o cambiar de cuenta) se corre ya, sin intervalo. */
let ultimoUsuario: string | null = null;
let corriendo = false;
let otraVuelta: { userId: string | null; deps: DependenciasDePuestaAlDia } | null = null;

/** Solo para las pruebas. */
export function olvidarUltimaPuestaAlDia(): void {
  ultima = null;
  ultimoUsuario = null;
  corriendo = false;
  otraVuelta = null;
}

/** `null` si no correspondía correr (sin alarmas locales, intervalo mínimo, o ya había una en curso). */
export async function ponerAlDiaLasAlarmas(
  userId: string | null,
  ahoraMs: number = Date.now(),
  deps: DependenciasDePuestaAlDia = porDefecto,
): Promise<ResultadoDePuestaAlDia | null> {
  if (!HAY_RECORDATORIOS_LOCALES) return null;
  if (corriendo) {
    // Entró alguien mientras corría la vuelta sin sesión del arranque: se corre al terminar esa.
    if (userId !== ultimoUsuario) otraVuelta = { userId, deps };
    return null;
  }
  if (userId === ultimoUsuario && !tocaRearmar(ultima, ahoraMs)) return null;
  corriendo = true;
  ultima = ahoraMs;
  ultimoUsuario = userId;
  try {
    const rearmadas = await deps.rearmar(ahoraMs).catch(() => null);
    if (!userId) {
      return { rearmadas, convertidas: 0, armadas: null, conRuta: 0, confirmacion: 'sin_token' };
    }
    const convertidas = await deps.completarDiferidos(userId, new Date(ahoraMs)).catch(() => 0);
    const armadas = await deps.preferencias()
      .then(preferencias => deps.armarQueFaltan(userId, preferencias))
      .catch(() => null);
    const conRuta = await deps.agregarRutas(userId, ahoraMs).catch(() => 0);
    // 4 bis (E-641). Las alarmas de hábitos que seguían en un canal de antes (sin vibración) pasan al que vibra.
    await deps.canales?.(userId, ahoraMs).catch(() => 0);
    // 4 ter. Los que coinciden a la misma hora: suena uno que nombra a todos (E-410).
    await deps.agrupar?.(userId, ahoraMs).catch(() => 0);
    const confirmacion = armadas === null ? 'sin_lectura_del_servidor' : await deps.confirmar();
    return { rearmadas, convertidas, armadas, conRuta, confirmacion };
  } finally {
    corriendo = false;
    const siguiente = otraVuelta;
    otraVuelta = null;
    if (siguiente) void ponerAlDiaLasAlarmas(siguiente.userId, Date.now(), siguiente.deps).catch(() => {});
  }
}
