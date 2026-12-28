import { Platform } from 'react-native';

import { ilustracionDeHabito } from '../habits/utils/ilustracionDeHabito';
import { leerDibujos } from './pantalla/dibujosDeHabito';
// SOLO tipos: cargar `expo-notifications` de verdad rompe Expo Go (ver `recordatoriosDeHabito.ts`).
import type * as TipoNotificaciones from 'expo-notifications';

import { antelacionDe, sinAntelacion } from './avisoPrevio';
import { canalDelAvisoPrevio, canalSegunLaAntelacion } from './canalDelAvisoPrevio';
import { alarmKit } from './pantalla/iphone/moduloDeAlarmKit';
import {
  DIBUJO_DE_LAS_ACCIONES,
  pantallaDelGrupo,
  rutaDeRegistroDeAccion,
  rutaDeRegistroDeHabito,
  type AvisoCandidato,
  type DatosDePantalla,
  type DuenoDelAviso,
} from './pantalla/datosDePantalla';
import { planDeRearmado, type AlarmaProgramada, type PedidoDeRearmado } from './rearmarAlarmas';
import type { CanalDeAlarma, SonidoDeAlarma, TipoDeAlarma } from './sonidoDeAlarma';
import {
  canalDeLaCombinacion,
  combinacionGuardada,
  COMBINACION_POR_DEFECTO,
  type CombinacionDeAlarma,
} from '../habits/notificaciones/utils/combinacionDeAlarma';

/**
 * Varios avisos a la misma hora: suena UNO que los nombra a todos (E-410, pedido del dueño del 28/09:
 * «si programa todos a esa hora, ¿cómo sería?»).
 *
 * ## El bug
 *
 * Cada hábito y cada acción con hora tiene su propia alarma. Con cuatro a las 12:00, Android las
 * entrega juntas y deja sonar solo la primera: a las demás las calla (`NotifAttentionHelper: Muting
 * recently noisy`, un sonido por segundo por app). Con «Voz», la persona oía «Agua tibia» y nada de
 * «Jugo verde», «Primera comida» ni «Última comida», aunque las cuatro quedaban en la bandeja. No se
 * pisan: se pierden. Y cuál suena lo decide el sistema, no la app.
 *
 * ## El arreglo
 *
 * Separarlas unos segundos no se puede: el disparador diario de `expo-notifications` solo lleva hora y
 * minuto. Entonces, en cada grupo que coincide (misma hora diaria, o mismo instante de fecha):
 *
 * - Una de ellas **lleva el aviso**: título «4 hábitos a las 12:00», los nombres en el cuerpo, y el
 *   sonido elegido (con «Voz», la frase genérica: la voz de un hábito solo sabe decir su nombre).
 * - Las demás siguen en la bandeja con su texto, **por un canal sin sonido**: un aviso sin sonido no
 *   gasta el límite de Android, así que el que suena es siempre el que nombra a todos.
 * - Una que queda sola vuelve a su texto y a su canal de siempre.
 *
 * El texto original se guarda en `data.avisoOriginal` para poder volver. Se aplica al abrir la app, al
 * cambiar el sonido y cada vez que se programa o cancela un hábito o una acción.
 *
 * Solo junta avisos del mismo tipo de disparador: una acción del martes a las 12:00 (de fecha) y un
 * hábito diario de las 12:00 no se juntan (los dos suenan por su lado y Android calla al segundo).
 */

export const CANAL_EN_SILENCIO: CanalDeAlarma = {
  id: 'avisos-juntos-sin-sonido',
  nombre: 'Avisos a la misma hora (sin sonido)',
  sonidoDelCanal: null,
  sonidoDelAviso: false,
};

export interface MiembroDeAviso {
  tipo: Extract<TipoDeAlarma, 'habitos' | 'objetivos'>;
  /** El canal que le toca cuando suena sola: su sonido y, con «Voz», su propia voz. */
  canalNormal: CanalDeAlarma;
  /**
   * Spec 009: «cómo suena» este aviso, si no es lo de siempre (lo lleva el aviso en `data.alarma`). Con él, el grupo
   * que lo incluye suena si ALGUNO de sus miembros quiere sonido o vibración, en vez de callarlo por ser el primero.
   */
  combinacion?: CombinacionDeAlarma;
  /** El tono que la persona le puso a ESTE hábito (Horario → Tono, 2026-12-21). El grupo suena con el de quien tenga uno; sin ninguno, con el general. */
  tonoPropio?: SonidoDeAlarma | null;
  /** Spec 062: con esto el aviso puede ser pantalla completa. Sin esto (diario de acciones, iPhone) sale como siempre. */
  dueno?: DuenoDelAviso;
}

interface TextoDelAviso {
  title: string | null;
  body: string | null;
}

type Datos = Record<string, unknown>;

function textoOriginal(content: TipoNotificaciones.NotificationContentInput): TextoDelAviso {
  const guardado = (content.data as Datos | undefined)?.avisoOriginal as Partial<TextoDelAviso> | undefined;
  if (guardado && typeof guardado === 'object') return { title: guardado.title ?? null, body: guardado.body ?? null };
  return { title: content.title ?? null, body: content.body ?? null };
}

const dosCifras = (n: number) => String(n).padStart(2, '0');

/** Spec 062: el aviso con la pantalla que le toca, o sin ninguna. */
function conPantalla(
  content: TipoNotificaciones.NotificationContentInput,
  pantalla: DatosDePantalla | null,
): TipoNotificaciones.NotificationContentInput {
  const { pantalla: _anterior, ...datos } = (content.data as Datos | undefined) ?? {};
  return { ...content, data: pantalla ? { ...datos, pantalla } : datos };
}

/** Qué avisos suenan juntos, y a qué hora (`HH:mm`). `null` si el disparador no se junta. */
export function momentoDe(trigger: PedidoDeRearmado['trigger']): { clave: string; hora: string } | null {
  const t = trigger as Datos;
  if (t.type === 'daily' && typeof t.hour === 'number' && typeof t.minute === 'number') {
    return { clave: `diaria-${t.hour}:${t.minute}`, hora: `${dosCifras(t.hour)}:${dosCifras(t.minute)}` };
  }
  if (t.type === 'weekly' && typeof t.hour === 'number' && typeof t.minute === 'number') {
    return { clave: `semanal-${t.weekday}-${t.hour}:${t.minute}`, hora: `${dosCifras(t.hour)}:${dosCifras(t.minute)}` };
  }
  if (t.type === 'date' && typeof t.date === 'number') {
    const d = new Date(t.date);
    return { clave: `fecha-${t.date}`, hora: `${dosCifras(d.getHours())}:${dosCifras(d.getMinutes())}` };
  }
  return null;
}

const MAXIMO_DE_NOMBRES = 4;

/** Pura: el texto del aviso que lleva al grupo. */
export function textoDelGrupo(tipos: ReadonlyArray<MiembroDeAviso['tipo']>, nombres: string[], hora: string): TextoDelAviso {
  const n = nombres.length;
  const que = tipos.every(t => t === 'habitos') ? 'hábitos' : tipos.every(t => t === 'objetivos') ? 'acciones' : 'avisos';
  const visibles = nombres.slice(0, MAXIMO_DE_NOMBRES).join(' · ');
  const resto = n > MAXIMO_DE_NOMBRES ? ` y ${n - MAXIMO_DE_NOMBRES} más` : '';
  return { title: `${n} ${que} a las ${hora}`, body: `${visibles}${resto}` };
}

/** Pura: el recordatorio de varias cosas a la vez, por su nombre: «En 30 min: Jugo verde y 2 más». */
export function textoDelRecordatorio(titulos: readonly string[]): TextoDelAviso {
  // Primero lo que toca antes.
  const orden = [...titulos].sort((a, b) => antelacionDe(a) - antelacionDe(b));
  const nombres = orden.map(sinAntelacion);
  const resto = nombres.length > MAXIMO_DE_NOMBRES ? ` y ${nombres.length - MAXIMO_DE_NOMBRES} más` : '';
  return {
    title: `En ${antelacionDe(orden[0])} min: ${nombres[0]} y ${nombres.length - 1} más`,
    body: `${nombres.slice(0, MAXIMO_DE_NOMBRES).join(' · ')}${resto}`,
  };
}

/** Cómo suena un grupo: con sonido, vibración o voz si alguno de los suyos lo pide. */
function combinacionDelGrupo(combinaciones: ReadonlyArray<CombinacionDeAlarma | undefined>): CombinacionDeAlarma {
  const todas = (combinaciones.length > 0 ? combinaciones : [undefined]).map(c => c ?? COMBINACION_POR_DEFECTO);
  return { sonido: todas.some(c => c.sonido), vibracion: todas.some(c => c.vibracion), voz: todas.some(c => c.voz), repetir: false };
}

/**
 * El canal del aviso que lleva al grupo: el sonido elegido; con «Voz», la frase genérica del tipo.
 *
 * Spec 009: si algún miembro tiene «cómo suena» propio, el grupo suena si alguno quiere sonido (y vibra si alguno
 * quiere vibrar; con voz si alguno la pide, con la frase genérica). Sin ninguno propio, lo de siempre.
 */
export function canalDelGrupo(
  tipos: ReadonlyArray<MiembroDeAviso['tipo']>,
  sonido: SonidoDeAlarma,
  combinaciones: ReadonlyArray<CombinacionDeAlarma | undefined> = [],
): CanalDeAlarma {
  const tipo = tipos.every(t => t === 'objetivos') ? 'objetivos' : 'habitos';
  // E-641: un grupo con hábitos sale por un canal `-vib` o `-sinvib` (el base de hábitos no vibra), aunque ningún
  // miembro tenga «cómo suena» propio: ahí es la combinación de siempre. Spec 010: lo mismo para un grupo de acciones de
  // los objetivos (su canal base tampoco vibra).
  return canalDeLaCombinacion(tipo, sonido, combinacionDelGrupo(combinaciones));
}

function conTexto(
  content: TipoNotificaciones.NotificationContentInput,
  texto: TextoDelAviso,
  canal: CanalDeAlarma,
  guardarOriginal: TextoDelAviso | null,
): TipoNotificaciones.NotificationContentInput {
  const { avisoOriginal: _viejo, ...datos } = (content.data as Datos | undefined) ?? {};
  const data = guardarOriginal ? { ...datos, avisoOriginal: guardarOriginal } : datos;
  return { ...content, title: texto.title, body: texto.body, sound: canal.sonidoDelAviso, data };
}

function igual(pedido: PedidoDeRearmado, content: TipoNotificaciones.NotificationContentInput, canal: CanalDeAlarma): boolean {
  const original = (pedido.content.data as Datos | undefined)?.avisoOriginal;
  const deseado = (content.data as Datos | undefined)?.avisoOriginal;
  return (pedido.trigger as Datos).channelId === canal.id
    && pedido.content.title === content.title
    && pedido.content.body === content.body
    && JSON.stringify(original ?? null) === JSON.stringify(deseado ?? null)
    && JSON.stringify((pedido.content.data as Datos | undefined)?.pantalla ?? null)
      === JSON.stringify((content.data as Datos | undefined)?.pantalla ?? null);
}

/**
 * Pura: qué avisos hay que reprogramar (mismo id, mismo disparador) para que cada grupo que coincide
 * suene una sola vez y nombre a todos. Idempotente: con todo al día, no pide nada.
 */
export function planDeAvisosJuntos(
  programadas: AlarmaProgramada[],
  miembros: ReadonlyMap<string, MiembroDeAviso>,
  sonido: SonidoDeAlarma,
  ahoraMs: number,
): { pedidos: PedidoDeRearmado[]; canales: CanalDeAlarma[] } {
  const propias = programadas.filter(p => miembros.has(p?.identifier));
  // Margen 0, como el cambio de sonido: una diaria recién vencida también se ordena.
  const grupos = new Map<string, { hora: string; pedidos: PedidoDeRearmado[] }>();
  for (const pedido of planDeRearmado(propias, ahoraMs, 0)) {
    const momento = momentoDe(pedido.trigger);
    if (!momento) continue;
    const grupo = grupos.get(momento.clave) ?? { hora: momento.hora, pedidos: [] };
    grupo.pedidos.push(pedido);
    grupos.set(momento.clave, grupo);
  }

  const candidato = (p: PedidoDeRearmado): AvisoCandidato | null => {
    const dueno = miembros.get(p.identifier)!.dueno;
    return dueno
      ? { identifier: p.identifier, titulo: textoOriginal(p.content).title ?? '', trigger: p.trigger as AvisoCandidato['trigger'], dueno }
      : null;
  };
  const candidatos = (lista: PedidoDeRearmado[]) => lista.map(candidato).filter((c): c is AvisoCandidato => c !== null);

  const pedidos: PedidoDeRearmado[] = [];
  const canales = new Map<string, CanalDeAlarma>();
  const pedir = (pedido: PedidoDeRearmado, content: TipoNotificaciones.NotificationContentInput, canal: CanalDeAlarma) => {
    canales.set(canal.id, canal);
    if (igual(pedido, content, canal)) return;
    pedidos.push({ identifier: pedido.identifier, content, trigger: { ...pedido.trigger, channelId: canal.id } as PedidoDeRearmado['trigger'] });
  };

  for (const { hora, pedidos: delGrupo } of grupos.values()) {
    const orden = [...delGrupo].sort((a, b) => a.identifier.localeCompare(b.identifier));
    if (orden.length === 1) {
      const [solo] = orden;
      const { canalNormal, combinacion } = miembros.get(solo.identifier)!;
      const canal = canalSegunLaAntelacion(antelacionDe(textoOriginal(solo.content).title ?? ''), canalNormal, combinacion ?? COMBINACION_POR_DEFECTO);
      const content = conTexto(solo.content, textoOriginal(solo.content), canal, null);
      pedir(solo, conPantalla(content, pantallaDelGrupo(candidatos(orden))), canal);
      continue;
    }
    const tipos = orden.map(p => miembros.get(p.identifier)!.tipo);
    const originales = orden.map(p => textoOriginal(p.content));
    const [lleva, ...resto] = orden;
    const tono = orden.map(p => miembros.get(p.identifier)!.tonoPropio).find(propio => propio != null) ?? sonido;
    const combinaciones = orden.map(p => miembros.get(p.identifier)!.combinacion);
    const titulos = originales.map(o => o.title ?? '');
    // Si todos son de antes de la hora, el grupo también es un recordatorio: suena una vez y dice qué viene.
    const antelacion = Math.min(...titulos.map(antelacionDe));
    const canal = antelacion > 0 ? canalDelAvisoPrevio(combinacionDelGrupo(combinaciones)) : canalDelGrupo(tipos, tono, combinaciones);
    const texto = antelacion > 0 ? textoDelRecordatorio(titulos) : textoDelGrupo(tipos, titulos, hora);
    // Una sola pantalla por grupo, en el aviso que suena.
    pedir(lleva, conPantalla(conTexto(lleva.content, texto, canal, originales[0]), pantallaDelGrupo(candidatos(orden))), canal);
    resto.forEach((p, i) =>
      pedir(p, conPantalla(conTexto(p.content, originales[i + 1], CANAL_EN_SILENCIO, null), null), CANAL_EN_SILENCIO));
  }
  return { pedidos, canales: [...canales.values()] };
}

/* ------------------------------------------------------------------------------------------------
 * Aplicarlo en el teléfono
 * ---------------------------------------------------------------------------------------------- */

let cola: Promise<unknown> = Promise.resolve();

/**
 * Ordena los avisos de hábitos y de acciones de esta persona que coinciden. Devuelve cuántos
 * reprogramó. En web y Expo Go no hace nada. Una corrida por vez (se encolan).
 *
 * Los módulos de hábitos y de objetivos se cargan acá adentro, no arriba: ellos llaman a esta función
 * después de programar o cancelar, y un import de ida y vuelta dejaría uno de los dos sin cargar.
 */
export function agruparAvisosQueCoinciden(userId: string, ahoraMs: number = Date.now()): Promise<number> {
  const turno = cola.then(() => agruparAhora(userId, ahoraMs), () => agruparAhora(userId, ahoraMs));
  cola = turno.catch(() => undefined);
  return turno;
}

/** De qué hábito o acción es cada aviso y cómo suena. Lo usan el agrupado y, en iPhone, AlarmKit. */
async function miembrosDeLosAvisos(
  userId: string,
  porId: ReadonlyMap<string, AlarmaProgramada>,
  sonido: SonidoDeAlarma,
  conDueno: boolean,
): Promise<Map<string, MiembroDeAviso>> {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const habitos = require('../habits/notificaciones/recordatoriosDeHabito') as typeof import('../habits/notificaciones/recordatoriosDeHabito');
  const acciones = require('../objetivos/notificaciones/recordatoriosDeAcciones') as typeof import('../objetivos/notificaciones/recordatoriosDeAcciones');
  /* eslint-enable @typescript-eslint/no-require-imports */
  const miembros = new Map<string, MiembroDeAviso>();
  const dibujos: Record<string, string> = conDueno ? await leerDibujos() : {};
  for (const [habitoId, ids] of await habitos.recordatoriosPorHabito(userId)) {
    const tonoPropio = await habitos.sonidoPropioDe(userId, habitoId);
    const sonidoDelHabito = tonoPropio ?? sonido;
    for (const id of ids) {
      const alarma = porId.get(id);
      if (!alarma) continue;
      const original = (alarma.content?.data as Datos | undefined)?.avisoOriginal as TextoDelAviso | undefined;
      const titulo = habitos.habitoDelAviso(original?.title ?? alarma.content?.title ?? '');
      // Spec 009: cómo suena esta alarma, si no es lo de siempre; sin eso, el canal de siempre.
      const combinacion = combinacionGuardada((alarma.content?.data as Datos | undefined)?.alarma) ?? undefined;
      miembros.set(id, {
        tipo: 'habitos',
        // E-641: sin combinación propia, la de siempre, que sale por el canal `-vib` (el base no vibra).
        canalNormal: canalDeLaCombinacion('habitos', sonidoDelHabito, combinacion ?? COMBINACION_POR_DEFECTO, { id: habitoId, titulo }),
        combinacion,
        tonoPropio,
        dueno: conDueno
          ? {
            clave: `habito:${habitoId}`,
            dibujo: dibujos[habitoId] ?? ilustracionDeHabito({ titulo }),
            rutaDeRegistro: rutaDeRegistroDeHabito(habitoId, (alarma.content?.data as Datos | undefined)?.route),
          }
          : undefined,
      });
    }
  }
  const accionDeCadaAviso = conDueno ? await acciones.accionesPorAviso(userId) : new Map<string, string>();
  for (const id of await acciones.idsDeRecordatoriosDeAcciones(userId)) {
    const alarma = porId.get(id);
    if (!alarma) continue;
    // Spec 010: cómo suena esta alarma de las acciones, si no es lo de siempre; sin eso, la de siempre, que sale por el
    // canal `-vib` (el base de objetivos no vibra, E-641).
    const combinacion = combinacionGuardada((alarma.content?.data as Datos | undefined)?.alarma) ?? undefined;
    const rocaId = accionDeCadaAviso.get(id);
    const registro = rocaId ? rutaDeRegistroDeAccion(rocaId, (alarma.content?.data as Datos | undefined)?.route) : null;
    miembros.set(id, {
      tipo: 'objetivos',
      dueno: rocaId && registro
        ? { clave: `accion:${rocaId}`, dibujo: DIBUJO_DE_LAS_ACCIONES, rutaDeRegistro: registro }
        : undefined,
      canalNormal: canalDeLaCombinacion('objetivos', sonido, combinacion ?? COMBINACION_POR_DEFECTO),
      combinacion,
    });
  }
  return miembros;
}

async function agruparAhora(userId: string, ahoraMs: number): Promise<number> {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const habitos = require('../habits/notificaciones/recordatoriosDeHabito') as typeof import('../habits/notificaciones/recordatoriosDeHabito');
  const acciones = require('../objetivos/notificaciones/recordatoriosDeAcciones') as typeof import('../objetivos/notificaciones/recordatoriosDeAcciones');
  const { preferenciasDeAlarmas } = require('./preferenciasDeAlarmas') as typeof import('./preferenciasDeAlarmas');
  /* eslint-enable @typescript-eslint/no-require-imports */
  if (!habitos.HAY_RECORDATORIOS_LOCALES) return 0;
  const N = habitos.cargarNotificaciones();
  if (!N) return 0;
  try {
    const programadas = (await N.getAllScheduledNotificationsAsync()) as AlarmaProgramada[];
    if (!Array.isArray(programadas)) return 0;
    const sonido = (await preferenciasDeAlarmas(userId)).sonido;
    // Spec 062 FR-019: en iPhone con AlarmKit, el último aviso de cada hábito o acción suena como alarma del sistema.
    // Va antes del corte de abajo: con todo ya en AlarmKit no queda ninguna notificación programada.
    if (alarmKit()) {
      const { sincronizarAlarmKit } = require('./pantalla/iphone/sincronizarAlarmKit') as typeof import('./pantalla/iphone/sincronizarAlarmKit'); // eslint-disable-line @typescript-eslint/no-require-imports
      await sincronizarAlarmKit({
        userId,
        N,
        programadas,
        miembrosDe: porId => miembrosDeLosAvisos(userId, porId as Map<string, AlarmaProgramada>, sonido, true),
        sonido,
        instantesPorAviso: await acciones.instantesPorAviso(userId),
        ahoraMs,
      });
      // iOS devuelve sus disparadores de otra forma y el agrupado de abajo nunca los tocó.
      return 0;
    }
    // Aun con una sola: si quedó sola de un grupo, tiene que volver a su texto y a su sonido.
    if (programadas.length === 0) return 0;
    const porId = new Map(programadas.map(p => [p?.identifier, p]));
    // Spec 062: en Android el aviso lleva su pantalla completa; en iPhone las notificaciones quedan como estaban.
    const miembros = await miembrosDeLosAvisos(userId, porId, sonido, Platform.OS === 'android');
    const { pedidos, canales } = planDeAvisosJuntos(programadas, miembros, sonido, ahoraMs);
    if (pedidos.length === 0) return 0;
    for (const canal of canales) {
      if (canal.id === CANAL_EN_SILENCIO.id) {
        // Importancia normal y sin sonido: aparece en la bandeja sin saltar encima de la pantalla.
        await N.setNotificationChannelAsync(canal.id, {
          name: canal.nombre,
          importance: N.AndroidImportance.DEFAULT,
          sound: null,
          enableVibrate: false,
        });
      } else {
        await habitos.asegurarCanal(canal);
      }
    }
    let hechos = 0;
    for (const pedido of pedidos) {
      try {
        await N.scheduleNotificationAsync(pedido);
        hechos++;
      } catch {
        // Una que falla conserva su canal: en el peor caso suena sola, como antes.
      }
    }
    return hechos;
  } catch {
    return 0;
  }
}
