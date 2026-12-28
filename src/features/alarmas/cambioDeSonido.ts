import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import {
  asegurarCanal,
  cargarNotificaciones,
  fijarSonido,
  habitoDelAviso,
  recordatoriosPorHabito,
  sonidoDe,
  sonidoPropioDe,
} from '../habits/notificaciones/recordatoriosDeHabito';
import { idsDeRecordatoriosDeAcciones, instantesPorAviso } from '../objetivos/notificaciones/recordatoriosDeAcciones';
import { idsDeAlarmasDeEventos } from '../eventos/notificaciones/alarmasDeEventos';
import { idsDeRepeticionesDeAcciones } from '../objetivos/notificaciones/repeticionesDeAcciones';
import { agruparAvisosQueCoinciden } from './avisosJuntos';
import { antelacionDe } from './avisoPrevio';
import { canalSegunLaAntelacion } from './canalDelAvisoPrevio';
import { cambiarElSonidoDeLosMovidos, conElDisparadorPedido } from './pantalla/iphone/pedidosDeIos';
import { preferenciasDeAlarmas } from './preferenciasDeAlarmas';
import { planDeRearmado, type AlarmaProgramada, type PedidoDeRearmado } from './rearmarAlarmas';
import {
  canalDeAlarma,
  SONIDO_POR_DEFECTO,
  SUFIJO_CON_VIBRACION,
  SUFIJO_SIN_VIBRACION,
  type CanalDeAlarma,
  type SonidoDeAlarma,
} from './sonidoDeAlarma';
import {
  canalDeLaCombinacion,
  combinacionGuardada,
  COMBINACION_POR_DEFECTO,
} from '../habits/notificaciones/utils/combinacionDeAlarma';

/**
 * Pasa al sonido nuevo las alarmas ya programadas que se le indiquen, sin tocar su hora ni su texto
 * (2026-09-26, al sumar la voz).
 *
 * En Android el sonido es del canal, y el canal de una alarma se fija al programarla. Hasta ahora,
 * cambiar el sonido en Yo → Alarmas reprogramaba Despertar y los eventos, que saben rehacerse solos
 * (tienen su hora y su lista a mano). Los recordatorios del resto de los hábitos y los de las acciones
 * de los objetivos no: su hora está en el servidor o en la lista del día. Pero el teléfono ya tiene
 * todo lo necesario —identificador, contenido y disparador—, así que se vuelven a programar tal cual,
 * con el mismo identificador (la librería reemplaza, no duplica: ver `rearmarAlarmas.ts`) y el canal
 * del sonido nuevo. Los ids guardados siguen sirviendo para cancelarlas.
 *
 * Desde 2026-09-27 la «Voz» de un hábito del catálogo dice su nombre y sale por su propio canal: el
 * canal ya no es uno para todas, sino uno por alarma (`CanalPara`). El hábito de cada alarma sale del
 * id guardado (`recordatoriosPorHabito`) y su nombre, del título del aviso (`habitoDelAviso`).
 */

/** Un canal para todas, o el canal de cada alarma. */
export type CanalPara = CanalDeAlarma | ((alarma: AlarmaProgramada) => CanalDeAlarma);

function comoFuncion(canal: CanalPara): (alarma: AlarmaProgramada) => CanalDeAlarma {
  return typeof canal === 'function' ? canal : () => canal;
}

/** Pura: qué pedidos hacen falta para que las alarmas `ids` salgan por su canal. */
export function planDeCambioDeSonido(
  programadas: AlarmaProgramada[],
  ids: ReadonlySet<string>,
  canal: CanalPara,
  ahoraMs: number,
): PedidoDeRearmado[] {
  const canalDe = comoFuncion(canal);
  const propias = programadas.filter(p => ids.has(p?.identifier));
  const canalPorId = new Map(propias.map(p => [p.identifier, canalDe(p)]));
  // Margen 0: una diaria recién vencida también se pasa. Si se la saltara, quedaría con el sonido
  // viejo todos los días, no solo hoy.
  return planDeRearmado(propias, ahoraMs, 0).flatMap(p => {
    const nuevo = canalPorId.get(p.identifier);
    if (!nuevo || (p.trigger as { channelId?: string }).channelId === nuevo.id) return [];
    return [{
      identifier: p.identifier,
      content: { ...p.content, sound: nuevo.sonidoDelAviso },
      trigger: { ...p.trigger, channelId: nuevo.id } as PedidoDeRearmado['trigger'],
    }];
  });
}

/**
 * Pura: el canal de una alarma de hábito ya programada. El hábito sale de su id guardado; su nombre,
 * del título del aviso. Sin hábito conocido, la frase genérica (lo mismo que un hábito propio).
 */
export function canalDelHabitoProgramado(
  habitoDeLaAlarma: ReadonlyMap<string, string>,
  sonido: SonidoDeAlarma | ((habitoId: string | undefined) => SonidoDeAlarma),
): (alarma: AlarmaProgramada) => CanalDeAlarma {
  return alarma => {
    const habitoId = habitoDeLaAlarma.get(alarma.identifier);
    // Un aviso que lleva a un grupo guarda el texto original en `data.avisoOriginal`: de ahí sale el nombre del hábito.
    const datos = alarma.content?.data as Record<string, unknown> | null | undefined;
    const original = datos?.avisoOriginal as { title?: string | null } | undefined;
    const titulo = habitoDelAviso(original?.title ?? alarma.content?.title ?? '');
    const habito = habitoId ? { id: habitoId, titulo } : undefined;
    // Spec 009: cómo suena la alarma (sin vibración, solo vibrar, voz) viaja en el aviso: el sonido nuevo de Yo →
    // Alarmas cambia el tono, no si vibra o habla. E-641: sin combinación propia es la de siempre (sonido y
    // vibración), que sale por el canal `-vib`: los canales base de hábitos no vibran.
    const combinacion = combinacionGuardada(datos?.alarma) ?? COMBINACION_POR_DEFECTO;
    const tono = typeof sonido === 'function' ? sonido(habitoId) : sonido;
    return canalSegunLaAntelacion(
      antelacionDe(original?.title ?? alarma.content?.title ?? ''), canalDeLaCombinacion('habitos', tono, combinacion, habito), combinacion,
    );
  };
}

/**
 * Pura: el canal de una alarma de las acciones de los objetivos ya programada (spec 010). Cómo suena (sin vibración, solo
 * vibrar, voz) viaja en el aviso (`data.alarma`): el tono nuevo de Yo → Alarmas cambia el sonido, no si vibra o habla. Sin
 * combinación propia es la de siempre (sonido y vibración), que sale por el canal `-vib`: el canal base de objetivos no
 * vibra (E-641).
 */
export function canalDelObjetivoProgramado(sonido: SonidoDeAlarma): (alarma: AlarmaProgramada) => CanalDeAlarma {
  return alarma => {
    const datos = alarma.content?.data as Record<string, unknown> | null | undefined;
    const original = datos?.avisoOriginal as { title?: string | null } | undefined;
    const combinacion = combinacionGuardada(datos?.alarma) ?? COMBINACION_POR_DEFECTO;
    return canalSegunLaAntelacion(
      antelacionDe(original?.title ?? alarma.content?.title ?? ''), canalDeLaCombinacion('objetivos', sonido, combinacion), combinacion,
    );
  };
}

/**
 * Los canales base de objetivos —los de antes de la spec 010 (E-641)— no vibran. Toda alarma de las acciones sale ahora por
 * un canal `-vib` o `-sinvib`; este es el que ya no corresponde. Los de hábitos, eventos y `avisos-juntos-sin-sonido` no
 * son de acá.
 */
export function esCanalAnteriorDeObjetivos(canalId: unknown): boolean {
  return typeof canalId === 'string'
    && canalId.startsWith('recordatorios-objetivos')
    && !canalId.endsWith(SUFIJO_CON_VIBRACION)
    && !canalId.endsWith(SUFIJO_SIN_VIBRACION);
}

/**
 * Los canales base de hábitos —los de antes de E-641— no vibran. Toda alarma de hábito sale ahora por un canal `-vib` o
 * `-sinvib` (vibración dicha de forma explícita); este es el que ya no corresponde. `avisos-juntos-sin-sonido` no es
 * de acá: lo ordena `avisosJuntos`.
 */
export function esCanalAnteriorDeHabitos(canalId: unknown): boolean {
  return typeof canalId === 'string'
    && canalId.startsWith('recordatorios-habitos')
    && !canalId.endsWith(SUFIJO_CON_VIBRACION)
    && !canalId.endsWith(SUFIJO_SIN_VIBRACION);
}

/** Devuelve cuántas pasó a su canal nuevo. En web y Expo Go no hace nada. */
export async function cambiarSonidoDeLasProgramadas(
  ids: string[],
  canal: CanalPara,
  ahoraMs: number = Date.now(),
  /** Solo iPhone: cuándo suena cada una de fecha, para las programadas antes de que se anotaran. */
  instantes?: ReadonlyMap<string, number>,
): Promise<number> {
  const N = cargarNotificaciones();
  if (!N || ids.length === 0) return 0;
  try {
    // Issue #341: en iPhone, con el disparador que se pidió; el que iOS devuelve no sirve para volver a programar.
    const programadas = await conElDisparadorPedido((await N.getAllScheduledNotificationsAsync()) as AlarmaProgramada[], instantes);
    const propias = new Set(ids);
    const canalDe = comoFuncion(canal);
    await cambiarElSonidoDeLosMovidos(propias, p => canalDe(p as AlarmaProgramada).sonidoDelAviso);
    // Cada canal tiene que existir antes de programar contra él (uno por sonido y, con «Voz», por hábito).
    const canales = new Map(programadas.filter(p => propias.has(p?.identifier)).map(p => {
      const c = canalDe(p);
      return [c.id, c] as const;
    }));
    for (const c of canales.values()) await asegurarCanal(c);
    let cambiadas = 0;
    for (const pedido of planDeCambioDeSonido(programadas, propias, canalDe, ahoraMs)) {
      try {
        await N.scheduleNotificationAsync(pedido);
        cambiadas++;
      } catch {
        // Una que falla no impide las demás: se queda con el sonido anterior.
      }
    }
    return cambiadas;
  } catch {
    return 0;
  }
}

/**
 * E-641 (decisión del dueño: vibrar por defecto): pasa al canal que vibra (`-vib`, o `-sinvib` si la combinación del
 * día lo pide) las alarmas de hábitos que siguen en un canal base de antes, que no vibra. Cada una conserva su
 * identificador, su hora y su texto: es el mismo pedido con otro canal, como el cambio de sonido. Alcanza a los
 * recordatorios de cada hábito y a sus repeticiones. El tono de cada hábito es el suyo (`sonidoDe`: el de Yo → Alarmas
 * o el que se le fijó, como Despertar).
 *
 * Idempotente y barata: con todo ya migrado, es una lectura de lo programado y nada más. Corre en cada puesta al día
 * (`ponerAlDiaLasAlarmas`), antes de ordenar los avisos que coinciden. Devuelve cuántas pasó.
 */
export async function ponerLasAlarmasDeHabitosEnSuCanal(userId: string, ahoraMs: number = Date.now()): Promise<number> {
  const N = cargarNotificaciones();
  if (!N) return 0;
  try {
    const programadas = (await N.getAllScheduledNotificationsAsync()) as AlarmaProgramada[];
    const anteriores = programadas.filter(p => esCanalAnteriorDeHabitos((p?.trigger as { channelId?: unknown } | null)?.channelId));
    if (anteriores.length === 0) return 0;
    const habitoDeLaAlarma = new Map<string, string>();
    for (const [habitoId, ids] of await recordatoriosPorHabito(userId)) {
      for (const id of ids) habitoDeLaAlarma.set(id, habitoId);
    }
    try {
      // Se carga acá adentro: ese módulo importa al de hábitos, igual que este.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { repeticionesProgramadas } = require('../habits/notificaciones/repeticiones') as typeof import('../habits/notificaciones/repeticiones');
      for (const [id, habitoId] of await repeticionesProgramadas()) habitoDeLaAlarma.set(id, habitoId);
    } catch {
      // Sin repeticiones que pasar, lo demás sigue igual.
    }
    const ids = anteriores.map(p => p.identifier).filter(id => habitoDeLaAlarma.has(id));
    if (ids.length === 0) return 0;
    const tonos = new Map<string, SonidoDeAlarma>();
    for (const habitoId of new Set(ids.map(id => habitoDeLaAlarma.get(id) as string))) {
      tonos.set(habitoId, await sonidoDe(userId, habitoId));
    }
    return await cambiarSonidoDeLasProgramadas(
      ids,
      canalDelHabitoProgramado(habitoDeLaAlarma, habitoId => (habitoId && tonos.get(habitoId)) || SONIDO_POR_DEFECTO),
      ahoraMs,
    );
  } catch {
    return 0;
  }
}

/**
 * E-641 para las acciones de los objetivos (spec 010, decisión del dueño: vibrar por defecto también en objetivos): pasa al
 * canal que vibra (`-vib`, o `-sinvib` si su combinación lo pide) las alarmas de las acciones —el recordatorio diario y el
 * aviso de cada acción— que siguen en un canal base de antes. Cada una conserva su identificador, su hora y su texto: es el
 * mismo pedido con otro canal, como en los hábitos. Es lo que hace que, al actualizar sin tocar nada, suenen a la misma
 * hora de siempre y ahora vibren (SC-003).
 *
 * Idempotente y barata: con todo ya migrado, es una lectura de lo programado y nada más. Corre en cada puesta al día
 * (`ponerAlDiaLasAlarmas`). Devuelve cuántas pasó.
 */
export async function ponerLasAlarmasDeAccionesEnSuCanal(userId: string, ahoraMs: number = Date.now()): Promise<number> {
  const N = cargarNotificaciones();
  if (!N) return 0;
  try {
    const programadas = (await N.getAllScheduledNotificationsAsync()) as AlarmaProgramada[];
    const anteriores = new Set(
      programadas
        .filter(p => esCanalAnteriorDeObjetivos((p?.trigger as { channelId?: unknown } | null)?.channelId))
        .map(p => p.identifier),
    );
    if (anteriores.size === 0) return 0;
    const ids = (await idsDeRecordatoriosDeAcciones(userId)).filter(id => anteriores.has(id));
    if (ids.length === 0) return 0;
    const tono = (await preferenciasDeAlarmas(userId)).sonido;
    return await cambiarSonidoDeLasProgramadas(ids, canalDelObjetivoProgramado(tono), ahoraMs);
  } catch {
    return 0;
  }
}

/**
 * Las alarmas de eventos que siguen con «El del teléfono» sin que la persona lo haya elegido (2026-12-23, spec 062 FR-025) pasan a su tono, con la
 * misma fecha y el mismo texto. Las de hábitos y acciones ya las pasa `agruparAvisosQueCoinciden` en cada puesta al día; las de eventos no se
 * rehacen solas (`planDeSincronizacion` solo mira la fecha), así que sin esto seguirían con el de antes. A quien eligió «El del teléfono» no se
 * le toca nada. Devuelve cuántas pasó.
 */
export async function ponerLasAlarmasDeEventosEnSuCanal(userId: string, ahoraMs: number = Date.now()): Promise<number> {
  const N = cargarNotificaciones();
  if (!N) return 0;
  try {
    const tono = (await preferenciasDeAlarmas(userId)).sonido;
    const delTelefono = canalDeAlarma('eventos', 'sistema').id;
    const nuevo = canalDeAlarma('eventos', tono);
    if (nuevo.id === delTelefono) return 0;
    const guardados = new Set(await idsDeAlarmasDeEventos(userId));
    if (guardados.size === 0) return 0;
    const programadas = (await N.getAllScheduledNotificationsAsync()) as AlarmaProgramada[];
    const ids = programadas
      .filter(p => guardados.has(p?.identifier) && (p.trigger as { channelId?: unknown } | null)?.channelId === delTelefono)
      .map(p => p.identifier);
    return await cambiarSonidoDeLasProgramadas(ids, nuevo, ahoraMs);
  } catch {
    return 0;
  }
}

/** Las alarmas de hábitos ya programadas en este teléfono: id de la alarma → hábito. Con `soloDe`, las de ese hábito. */
async function alarmasDeLosHabitos(userId: string, soloDe?: string): Promise<Map<string, string>> {
  const habitoDeLaAlarma = new Map<string, string>();
  const sumar = (id: string, habitoId: string) => {
    if (soloDe === undefined || habitoId === soloDe) habitoDeLaAlarma.set(id, habitoId);
  };
  for (const [habitoId, ids] of await recordatoriosPorHabito(userId)) {
    for (const id of ids) sumar(id, habitoId);
  }
  // Spec 009: las repeticiones («Repetir si no la atiendo») no están entre los ids guardados del hábito, pero también
  // suenan con el tono elegido. Se cargan acá adentro: ese módulo importa al de hábitos, igual que este.
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { repeticionesProgramadas } = require('../habits/notificaciones/repeticiones') as typeof import('../habits/notificaciones/repeticiones');
    for (const [id, habitoId] of await repeticionesProgramadas()) sumar(id, habitoId);
  } catch {
    // Sin repeticiones que pasar, el resto del cambio de sonido sigue igual.
  }
  return habitoDeLaAlarma;
}

/**
 * Los recordatorios de todos los hábitos de la persona: cada uno a su canal del sonido nuevo.
 *
 * > **Cambiado 2026-12-21.** Un hábito con tono PROPIO (Horario → Tono) lo conserva: el sonido de Yo → Alarmas es el de los que no eligieron
 * > uno. Antes el único con tono propio era Despertar, que lo llevaba siempre igual al general (ver `pasarAlarmasAlSonido`).
 */
export async function cambiarSonidoDeLosHabitos(
  userId: string,
  sonido: SonidoDeAlarma,
  ahoraMs: number = Date.now(),
): Promise<number> {
  const habitoDeLaAlarma = await alarmasDeLosHabitos(userId);
  const propios = new Map<string, SonidoDeAlarma>();
  for (const habitoId of new Set(habitoDeLaAlarma.values())) {
    const propio = await sonidoPropioDe(userId, habitoId);
    if (propio) propios.set(habitoId, propio);
  }
  return cambiarSonidoDeLasProgramadas(
    [...habitoDeLaAlarma.keys()],
    canalDelHabitoProgramado(habitoDeLaAlarma, habitoId => (habitoId && propios.get(habitoId)) || sonido),
    ahoraMs,
  );
}

/**
 * Horario → «Tono ‹ Amanecer ›» (rediseño de Entrenar, 2026-12-21): el tono de UN hábito, sin tocar los demás. Lo recuerda el teléfono —como el de
 * Yo → Alarmas— y pasa en el acto las alarmas que ese hábito ya tiene programadas, con la misma hora y el mismo texto. Elegir el mismo tono
 * que el general le quita el propio: vuelve a seguir a Yo → Alarmas. No llama al servidor.
 */
export async function cambiarSonidoDeUnHabito(
  userId: string,
  habitoId: string,
  sonido: SonidoDeAlarma,
  ahoraMs: number = Date.now(),
): Promise<number> {
  const general = (await preferenciasDeAlarmas(userId)).sonido;
  await fijarSonido(userId, habitoId, sonido === general ? null : sonido);
  const habitoDeLaAlarma = await alarmasDeLosHabitos(userId, habitoId);
  if (habitoDeLaAlarma.size === 0) return 0;
  const cambiadas = await cambiarSonidoDeLasProgramadas(
    [...habitoDeLaAlarma.keys()],
    canalDelHabitoProgramado(habitoDeLaAlarma, sonido),
    ahoraMs,
  );
  await agruparAvisosQueCoinciden(userId, ahoraMs);
  return cambiadas;
}

/** El hábito de Despertar tal como lo muestra Yo → Alarmas. */
export interface DespertarDeYo {
  habitoId: string;
  titulo: string;
  hora: string;
  alarmaPuesta: boolean;
}

/**
 * Yo → Alarmas → Sonido: pasa al sonido nuevo TODO lo que ya está programado —hábitos, Despertar y
 * acciones de los objetivos— y vuelve a juntar los avisos que coinciden (E-410). No toca horas.
 */
export async function pasarAlarmasAlSonido(
  userId: string,
  sonido: SonidoDeAlarma,
  despertar: DespertarDeYo | null,
  ahoraMs: number = Date.now(),
  /** El sonido que estaba elegido antes de este cambio. */
  anterior?: SonidoDeAlarma,
): Promise<void> {
  // Despertar guarda su sonido (lo respeta todo `programar` posterior) y se pasa con los demás hábitos.
  //
  // > **Corregido 2026-09-28 (E-412).** Se reprogramaba aparte con `despertar.hora`, la hora de HOY, y
  // > eso borraba un cambio de hora con fecha (D-217): con «12:00 desde mañana», elegir otro sonido lo
  // > dejaba en «06:00 todos los días». `cambiarSonidoDeLosHabitos` conserva cada disparador tal cual.
  //
  // > **Cambiado 2026-12-21.** Cada hábito puede tener su tono (Horario → Tono). Hasta hoy Despertar llevaba guardado el general como si fuera suyo: si es
  // > el de antes del cambio, lo estaba siguiendo y se le quita para que lo siga de verdad; si es otro, lo eligió la persona y se respeta.
  if (despertar) {
    const propio = await sonidoPropioDe(userId, despertar.habitoId);
    const loEligio = propio !== null && anterior !== undefined && propio !== anterior;
    if (!loEligio) await fijarSonido(userId, despertar.habitoId, null);
  }
  await cambiarSonidoDeLosHabitos(userId, sonido, ahoraMs);
  // Spec 010: cada alarma de las acciones conserva SU combinación (sin vibración, solo vibrar, voz); las repeticiones
  // («Repetir si no la atiendo») no están entre los ids guardados, pero también suenan con el tono elegido.
  await cambiarSonidoDeLasProgramadas(
    [...(await idsDeRecordatoriosDeAcciones(userId)), ...(await idsDeRepeticionesDeAcciones())],
    canalDelObjetivoProgramado(sonido),
    ahoraMs,
    await instantesPorAviso(userId),
  );
  await agruparAvisosQueCoinciden(userId, ahoraMs);
}

const CLAVE_DE_LOS_TONOS_EN_IPHONE = 'renaser.alarmas.iphone.tonos.';

/**
 * Una sola vez por cuenta, en iPhone (issue #341): lo programado antes de esta versión nombra un MP3 —que iOS no toca (#340)— o el tono de fábrica de antes,
 * y ningún cambio lo reescribía. Se vuelve a programar con el tono que le toca a cada uno, a la misma hora. Devuelve si le tocó correr.
 */
export async function ponerLosTonosEnIphoneUnaVez(
  userId: string,
  ahoraMs: number = Date.now(),
  plataforma: string = Platform.OS,
): Promise<boolean> {
  if (plataforma !== 'ios' || !cargarNotificaciones()) return false;
  try {
    const clave = `${CLAVE_DE_LOS_TONOS_EN_IPHONE}${userId}`;
    if (await AsyncStorage.getItem(clave)) return false;
    await pasarAlarmasAlSonido(userId, (await preferenciasDeAlarmas(userId)).sonido, null, ahoraMs);
    await AsyncStorage.setItem(clave, '1');
    return true;
  } catch {
    return false;
  }
}
