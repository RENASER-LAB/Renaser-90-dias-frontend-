import { Platform } from 'react-native';

import { laCarreraCorreEn } from '../utils/plataformaDeLaCarrera';
import { cargarCarrera, carreraActual, laCarreraEstaSoltada, recibirPuntos, resumenParaLaNotificacion, soltarLaCarrera } from './carreraEnVivo';
import { borrarCentroGuardadoDelMapa, ponerLecturaDelMapa } from './centroDelMapa';
import { leerCarreraEnCurso } from './almacenCarrera';
import { mostrarNotificacionDeCarrera, quitarNotificacionDeCarrera } from './notificacionDeCarrera';
import { laCarreraYaEmpezo } from '../utils/notificacionUnica';
import { puntosDeLaUbicacion } from '../utils/puntosDeLaUbicacion';
import { TEXTOS_DE_LA_NOTIFICACION } from '../utils/textosDeLaCarrera';

/**
 * El GPS de la carrera en un servicio en primer plano (FR-011, FR-030): `expo-location` con `foregroundService`, iniciado con la
 * app visible. Así NO hace falta el permiso de ubicación en segundo plano (`ACCESS_BACKGROUND_LOCATION`): lo confirma el código
 * del módulo (`startLocationUpdatesAsync`, «a user-initiated foreground service with notification does NOT require the background
 * location permission»). La revisión de Play queda en la declaración del servicio de tipo ubicación, sin la de segundo plano.
 *
 * La tarea se DEFINE al cargar la app (`definirTareaDeLaCarrera`, desde `index.ts`): Android la vuelve a llamar aunque la pantalla
 * de la carrera no esté montada. Si el proceso arrancó sin la carrera en memoria (Android lo mató y el servicio siguió), la carga
 * del teléfono antes de aplicar los puntos.
 *
 * Android e iPhone (FR-001, FR-047). En la web y en las pruebas, todo esto no hace nada. En iPhone no hay servicio en primer plano:
 * la tarea sigue en segundo plano por el modo de fondo `location` (FR-048), con la barra azul del sistema como aviso, y alcanza el
 * permiso «mientras se usa» (FR-049).
 */

export const TAREA_GPS_DE_LA_CARRERA = 'renaser-carrera-gps';

type ModuloUbicacion = typeof import('expo-location');
type ModuloTareas = typeof import('expo-task-manager');

/**
 * Solo para las pruebas: los módulos nativos del GPS que se usan en vez de `require('expo-location')` y `require('expo-task-manager')`.
 * Mismo motivo y mismo estilo que `usarUbicacionParaPruebas` de `centroDelMapa` (#237): Jest recuerda, por archivo y por proceso, cómo
 * resolvió cada `require`, y una prueba anterior del mismo proceso que lo corrió con el módulo de verdad deja a la siguiente, que lo
 * simula con `jest.mock`, también con el de verdad. Inyectarlos no depende del orden. `null` lo quita.
 */
let modulosParaPruebas: { Location: ModuloUbicacion; TaskManager: ModuloTareas } | null = null;

export function usarModulosDelGpsParaPruebas(modulos: { Location: ModuloUbicacion; TaskManager: ModuloTareas } | null): void {
  modulosParaPruebas = modulos;
}

function cargar(): { Location: ModuloUbicacion; TaskManager: ModuloTareas } | null {
  if (modulosParaPruebas) return modulosParaPruebas;
  if (!laCarreraCorreEn(Platform.OS)) return null;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const Location = require('expo-location') as ModuloUbicacion;
    const TaskManager = require('expo-task-manager') as ModuloTareas;
    /* eslint-enable @typescript-eslint/no-require-imports */
    return { Location, TaskManager };
  } catch {
    return null;
  }
}

let definida = false;

/** Define la tarea del GPS. Se llama UNA vez al cargar la app; nunca lanza. */
export function definirTareaDeLaCarrera(): void {
  if (definida) return;
  const m = cargar();
  if (!m) return;
  definida = true;
  try {
    m.TaskManager.defineTask(TAREA_GPS_DE_LA_CARRERA, async ({ data, error }) => {
      if (error || !data) return;
      const { locations } = data as { locations?: Parameters<typeof puntosDeLaUbicacion>[0] };
      if (!locations || locations.length === 0) return;
      if (!carreraActual()) {
        const guardada = await leerCarreraEnCurso();
        if (!guardada) return;
        // Su cuenta ya no tiene la sesión (cerró, venció, entró otra): un lote que llega tarde no la vuelve a poner a contar (#241).
        if (laCarreraEstaSoltada(guardada.cuentaId)) return;
        // Proceso nuevo sin la pantalla, levantado por el GPS: la carrera siguió (#172), el rato sin latidos es un hueco y no una pausa.
        await cargarCarrera(guardada.cuentaId, Date.now(), { desdeLaTareaDelGps: true });
      }
      const puntos = puntosDeLaUbicacion(locations);
      // Solo para dónde mira el mapa y su círculo de precisión (también en la cuenta 3, 2, 1, cuando el motor descarta el punto por
      // estar en pausa). Todas las lecturas del lote entran al promedio de la persona quieta; el motor las filtra aparte.
      for (const p of puntos) ponerLecturaDelMapa(p, 'gps');
      recibirPuntos(puntos);
      // La notificación única (FR-011) se pone al día también con la app abierta: es la que se ve en la barra.
      const r = resumenParaLaNotificacion();
      const e = carreraActual();
      if (r && e && laCarreraYaEmpezo(e)) void mostrarNotificacionDeCarrera({ ...r, enPausa: e.fase === 'pausa' });
    });
  } catch {
    definida = false;
  }
}

export type ResultadoDelPermiso = 'concedido' | 'denegado' | 'gps-apagado' | 'no-disponible';

/** Pide la ubicación precisa (solo «mientras se usa la app»). Lo llama el toque en «Correr con GPS», nunca solo. */
export async function pedirPermisoDeUbicacion(): Promise<ResultadoDelPermiso> {
  const m = cargar();
  if (!m) return 'no-disponible';
  try {
    if (!(await m.Location.hasServicesEnabledAsync())) return 'gps-apagado';
    const actual = await m.Location.getForegroundPermissionsAsync();
    if (actual.granted) return 'concedido';
    const pedido = await m.Location.requestForegroundPermissionsAsync();
    return pedido.granted ? 'concedido' : 'denegado';
  } catch {
    return 'denegado';
  }
}

/**
 * ¿Este proceso arrancó el GPS? Si el proceso murió (Android, el sistema o «forzar detención»), al volver `expo-task-manager`
 * restaura la tarea ANTES de que la app esté al frente y `expo-location` no puede levantar el servicio en primer plano
 * («Foreground location task cannot be started while the app is in the background»): el GPS queda sin servicio y sin su
 * notificación, y moriría al irse a segundo plano. Por eso, la primera vez de cada proceso se detiene y se vuelve a empezar.
 */
let arrancadoEnEsteProceso = false;

/** Arranca el GPS con el servicio en primer plano. Con la app al frente (la regla de Android para empezar un servicio). */
export async function empezarGps(): Promise<boolean> {
  const m = cargar();
  if (!m) return false;
  try {
    if (await m.Location.hasStartedLocationUpdatesAsync(TAREA_GPS_DE_LA_CARRERA)) {
      if (arrancadoEnEsteProceso) return true;
      await m.Location.stopLocationUpdatesAsync(TAREA_GPS_DE_LA_CARRERA);
    }
    const comunes = {
      accuracy: m.Location.Accuracy.BestForNavigation,
      timeInterval: 1000,
      distanceInterval: 0,
      pausesUpdatesAutomatically: false,
      activityType: m.Location.ActivityType.Fitness,
    };
    await m.Location.startLocationUpdatesAsync(
      TAREA_GPS_DE_LA_CARRERA,
      Platform.OS === 'ios'
        ? // iPhone (FR-048): sin servicio en primer plano; la barra azul avisa que la app usa la ubicación en segundo plano.
          { ...comunes, showsBackgroundLocationIndicator: true }
        : {
            ...comunes,
            foregroundService: {
              notificationTitle: TEXTOS_DE_LA_NOTIFICACION.titulo,
              notificationBody: TEXTOS_DE_LA_NOTIFICACION.cuerpoDelServicio,
              notificationColor: '#B2924F',
              killServiceOnDestroy: false,
            },
          },
    );
    arrancadoEnEsteProceso = true;
    return true;
  } catch {
    return false;
  }
}

/**
 * Detiene el GPS y su servicio. `recienArrancado`: se acaba de arrancar (la carrera se canceló en la cuenta mientras arrancaba) y
 * `hasStartedLocationUpdatesAsync` todavía puede decir que no, aunque el servicio ya esté en primer plano (visto el 2026-11-06):
 * se detiene sin preguntar.
 */
export async function detenerGps(recienArrancado = false): Promise<void> {
  const m = cargar();
  if (!m) return;
  try {
    arrancadoEnEsteProceso = false;
    if (recienArrancado || (await m.Location.hasStartedLocationUpdatesAsync(TAREA_GPS_DE_LA_CARRERA))) {
      await m.Location.stopLocationUpdatesAsync(TAREA_GPS_DE_LA_CARRERA);
    }
  } catch {
    // Ya estaba detenido.
  }
}

/** El rumbo de la brújula, solo con la pantalla de la carrera a la vista. Devuelve cómo dejar de escuchar. */
export async function escucharRumbo(alCambiar: (grados: number) => void): Promise<() => void> {
  const m = cargar();
  if (!m) return () => undefined;
  try {
    const sub = await m.Location.watchHeadingAsync(h => {
      const g = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
      if (Number.isFinite(g)) alCambiar(g);
    });
    return () => sub.remove();
  } catch {
    return () => undefined;
  }
}

/**
 * Cuando la cuenta de la carrera deja de ser la activa —cierra sesión, la sesión vence, entra otra cuenta—: la carrera sale de la memoria
 * y se apaga el GPS y la notificación fija, para que nada siga corriendo sin sesión ni se le muestre a quien entra después (issue #241).
 * La carrera en curso (con lo último que se supo y su cuenta adentro) y la cola de lo ya terminado (esa sí, una por cuenta) quedan
 * guardadas en el teléfono: nunca salen con la sesión de otra persona y vuelven si la misma persona entra de nuevo (falta el aviso
 * «tienes una carrera sin enviar» antes de cerrar sesión: queda anotado en el informe).
 *
 * Se llama desde todos los caminos (`AuthContext`): cerrar sesión, sesión vencida, cambio de cuenta y arranque con la sesión muerta.
 * Se puede llamar más de una vez seguida: lo que ya está apagado no se vuelve a tocar.
 */
export async function apagarLaCarreraAlSalir(): Promise<void> {
  // Primero lo que no espera: la carrera sale de la memoria YA, antes de que un lote tardío del GPS o un latido la sigan contando.
  const guardada = soltarLaCarrera();
  // Privacidad (2026-11-06): dónde se vio el mapa por última vez es de quien se va.
  await borrarCentroGuardadoDelMapa();
  await detenerGps();
  await quitarNotificacionDeCarrera();
  await guardada;
}
