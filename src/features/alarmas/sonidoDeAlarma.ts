import { Platform } from 'react-native';

import { enTemporada, type ClaveDeTemporada } from './temporadas';
import { ARCHIVO_VOZ_GENERICA, VOCES_DE_HABITOS, vozDelHabito, type HabitoConVoz } from './vozDeLosHabitos';

/**
 * El sonido de una alarma local y el canal de Android por el que sale (E-9 y E-10 de la
 * retroalimentación del 26/09).
 *
 * ## Por qué un canal por tipo Y por sonido
 *
 * En Android 8+ el sonido **es del canal, no de la notificación**, y un canal no se puede cambiar
 * después de creado: `setNotificationChannelAsync` sobre un id existente respeta el sonido viejo.
 * Así que «elegir el sonido» es elegir por qué canal sale la alarma. Cada tipo (hábitos, eventos,
 * objetivos) tiene su canal por sonido, y la persona puede silenciar cada uno desde los ajustes del
 * teléfono (E-9: «para silenciarlos por separado»). **Un sonido nuevo es siempre un canal nuevo**
 * (`<base>-<clave>`): nunca se reusa un id con otro archivo.
 *
 * El canal de hábitos con el sonido del teléfono conserva su id de siempre (`recordatorios-habitos`):
 * las alarmas ya programadas en los teléfonos siguen saliendo por ahí y nada cambia para quien no
 * toque la sección Alarmas. El sonido por defecto sigue siendo «El del teléfono».
 *
 * ## Los sonidos propios
 *
 * Van empaquetados en la app por el plugin de `expo-notifications` (`sounds` en `app.json`) y en
 * Android quedan en `res/raw/` (minúsculas, dígitos y guion bajo: nada de guiones). **Hace falta un
 * APK nuevo**: sin el archivo dentro, Android no tiene qué sonar. Como la app no se actualiza por
 * aire, este código y los archivos llegan siempre juntos. Si igual se creara un canal cuyo archivo
 * no está, `expo-notifications` lo crea con el sonido del sistema y ese id queda así para siempre.
 *
 * - `campana_renaser.wav`: la campana (2026-09-26).
 * - **Voz** (Dora, 2026-09-27): una campanita corta y una voz. En los hábitos **dice el nombre del
 *   hábito** (`voz_habito_<clave>.mp3`, uno por hábito del catálogo, ver `vozDeLosHabitos.ts`); en
 *   un hábito propio, «Tu hábito está por empezar»; en eventos, «Tu evento está por empezar»; en
 *   objetivos, «Tienes acciones de tus objetivos por hacer». Los hábitos con voz propia salen por su
 *   propio canal (`recordatorios-habitos-voz-<clave>`), porque el sonido es del canal.
 * - **Para alertar** y **para relajar** (2026-09-27): cuatro y cuatro, síntesis propia, aprobados
 *   por el dueño tal como estaban. Los de relajar arrancan casi en silencio y crecen despacio.
 * - **Los largos** (2026-12-22, 27 a 28 s, `sintetizar_tonos_largos.py`): «Arranque», «Nuevo día» e «Imparable» para
 *   alertar, y «Cascabeles» y «Noche de paz» de temporada (se ofrecen del 1 de diciembre al 6 de enero, `temporadas.ts`).
 *
 * Todos se regeneran con `scripts/sonidos/generar-sonidos.sh` (Kokoro-82M para la voz). Cambiar lo
 * que dice una voz no toca el código: el archivo conserva su nombre y el canal guarda el recurso por
 * NOMBRE (`android.resource://<paquete>/raw/voz_habito`, `SoundResolver.kt` de `expo-notifications`,
 * que además ignora la extensión), así que en un teléfono que ya tenía el canal suena lo nuevo en
 * cuanto se instala el APK.
 *
 * > **Cambiado 2026-09-27.** Decía que la voz era una sola frase por tipo («Tu hábito está por
 * > empezar» también para los hábitos del catálogo), con `espeak-ng` y PROVISIONAL, en
 * > `voz_habito.wav`, `voz_evento.wav` y `voz_objetivos.wav`. El dueño eligió la voz Dora de Kokoro y
 * > pidió que diga el nombre del hábito; los audios pasan a MP3 (Android los busca por nombre, sin
 * > extensión: `voz_habito` sigue siendo `voz_habito`) y `generar-voces-provisionales.sh` ya no existe.
 *
 * ## «Cómo suena» (spec 009, 2026-10-20)
 *
 * La vibración también es del canal, y un canal no se cambia después de creado. Los interruptores «Sonido»,
 * «Vibración» y «Voz» de Training → Planificar eligen POR CUÁL canal sale cada alarma (sin código nativo, sin archivos
 * nuevos): el mismo canal con el sufijo `-vib` (`enableVibrate: true`) cuando debe vibrar, con `-sinvib`
 * (`enableVibrate: false`) cuando no, el de «solo vibrar» (también con `-vib`) cuando no debe sonar, y el de voz del
 * hábito con «Voz». La tabla y las reglas están en `habits/notificaciones/utils/combinacionDeAlarma.ts`; acá solo
 * las variantes (`conVibracion`, `sinVibracion`) y que `archivoDelCanal` las conozca, para que el rearmado nombre el
 * archivo correcto.
 *
 * > **Corregido 2026-10-20 (E-641).** Decía que con vibración encendida la alarma salía por el canal de siempre.
 * > Medido en el emulador: los canales ya creados (`recordatorios-habitos`, `-campana`…) NO vibran —Android crea un
 * > canal sin vibración si no se le pide—, así que «Vibración: sí» no vibraba. Decisión del dueño: vibrar por defecto.
 * > Las alarmas de HÁBITOS pasan siempre por un canal `-vib` (nuevo, `enableVibrate: true`) o `-sinvib`; el canal base
 * > queda para eventos y el repaso del domingo, que no cambian.
 * >
 * > **Ampliado 2026-10-20 (spec 010, decisión del dueño: las acciones reciben lo mismo que los hábitos).** Las alarmas de las
 * > acciones de los objetivos también salen siempre por un canal `-vib` o `-sinvib` (`recordatorios-objetivos-vib`, etc.):
 * > no hizo falta ninguna función nueva, `conVibracion` y `sinVibracion` valen para cualquier tipo, y `ARCHIVO_POR_CANAL` ya
 * > nombra el archivo de cada variante. El canal base de objetivos (`recordatorios-objetivos`) queda solo para lo que ya
 * > estaba programado antes, que la puesta al día pasa al canal que vibra (`ponerLasAlarmasDeAccionesEnSuCanal`).
 *
 * ## iOS
 *
 * iOS solo acepta WAV, AIFF o CAF, de menos de 30 s, en un aviso (`UNNotificationSound`): con un MP3 suena el sonido
 * del sistema. Cada MP3 tiene su versión CAF en `assets/sonidos-ios/` (mismo nombre; la hace
 * `scripts/sonidos/convertir-para-ios.sh` y la mete en el build `plugins/withSonidosIos.js`). Cuál se nombra lo
 * decide SOLO `archivoDelAviso`, abajo. Los WAV (campana y mensaje) sirven en las dos. Android no cambia: mismos
 * archivos, canales e ids, y `sonidoDelCanal` sigue siendo el MP3.
 *
 * > **Cambiado 2026-12-22 (issue #340).** Decía que la app era solo Android y que los CAF habría que generarlos si
 * > algún día salía para iOS. Ya salió (1.8.0) y en iPhone ningún tono ni voz sonaba.
 */

export type TipoDeAlarma = 'habitos' | 'eventos' | 'objetivos';
export type GrupoDeSonidos = 'basicos' | 'alertar' | 'relajar' | 'temporada';

interface EntradaDelCatalogo {
  clave: string;
  nombre: string;
  detalle: string;
  grupo: GrupoDeSonidos;
  /** Solo los sonidos propios: el MP3 de `assets/sonidos/`, el mismo para hábitos, eventos y objetivos. */
  archivo?: string;
  /** Solo se ofrece en esas fechas (`temporadas.ts`). */
  temporada?: ClaveDeTemporada;
  /**
   * Ya no se ofrece (2026-12-23, los cuatro primeros; 2026-12-24, los de relajar: arrancan casi en silencio y una alarma tiene que despertar), pero su
   * archivo y su canal siguen: a quien lo eligió le suena
   * igual y lo sigue viendo marcado.
   */
  retirado?: true;
}

/**
 * Todos los sonidos, en el orden en que se ven. Un sonido propio son su línea aquí, su MP3 (con su CAF de iPhone) y su
 * línea en `sounds` de `app.json`: quitarlo es borrar esas tres cosas.
 */
const CATALOGO = [
  { clave: 'sistema', nombre: 'El del teléfono', detalle: 'El sonido de siempre de tus avisos', grupo: 'basicos' },
  { clave: 'campana', nombre: 'Campana Renaser', detalle: 'Una campana suave', grupo: 'basicos' },
  { clave: 'voz', nombre: 'Voz', detalle: 'Una campanita y una voz que dice el nombre de tu hábito', grupo: 'basicos' },
  { clave: 'vibrar', nombre: 'Solo vibrar', detalle: 'Sin sonido', grupo: 'basicos' },
  { clave: 'alertar-amanecer', nombre: 'Amanecer', detalle: 'Notas que suben de a poco, como un amanecer', grupo: 'alertar', archivo: 'alertar_amanecer.mp3', retirado: true },
  { clave: 'alertar-marimba', nombre: 'Marimba', detalle: 'Una melodía alegre de madera', grupo: 'alertar', archivo: 'alertar_marimba.mp3', retirado: true },
  { clave: 'alertar-campana', nombre: 'Campanas', detalle: 'Tres campanas claras que suben', grupo: 'alertar', archivo: 'alertar_campana.mp3', retirado: true },
  { clave: 'alertar-kalimba', nombre: 'Kalimba', detalle: 'Una melodía corta y juguetona', grupo: 'alertar', archivo: 'alertar_kalimba.mp3', retirado: true },
  { clave: 'alertar-arranque', nombre: 'Arranque', detalle: 'Piano con ritmo de baile', grupo: 'alertar', archivo: 'alertar_arranque.mp3' },
  { clave: 'alertar-nuevo-dia', nombre: 'Nuevo día', detalle: 'Marimba y campanas que van sumando ritmo', grupo: 'alertar', archivo: 'alertar_nuevo_dia.mp3' },
  { clave: 'alertar-imparable', nombre: 'Imparable', detalle: 'Sintetizadores con ritmo marcado', grupo: 'alertar', archivo: 'alertar_imparable.mp3' },
  { clave: 'relajar-cuenco', nombre: 'Cuenco', detalle: 'Un cuenco tibetano que vibra largo', grupo: 'relajar', archivo: 'relajar_cuenco.mp3', retirado: true },
  { clave: 'relajar-campanitas', nombre: 'Campanitas', detalle: 'Campanitas de viento, muy suaves', grupo: 'relajar', archivo: 'relajar_campanitas.mp3', retirado: true },
  { clave: 'relajar-lluvia', nombre: 'Lluvia', detalle: 'Lluvia suave que crece despacio', grupo: 'relajar', archivo: 'relajar_lluvia.mp3', retirado: true },
  { clave: 'relajar-ruido-marron', nombre: 'Ruido marrón', detalle: 'Un soplido suave, como el mar a lo lejos', grupo: 'relajar', archivo: 'relajar_ruido_marron.mp3', retirado: true },
  { clave: 'navidad-cascabeles', nombre: 'Cascabeles', detalle: 'Jingle Bells con cascabeles', grupo: 'temporada', archivo: 'navidad_cascabeles.mp3', temporada: 'navidad' },
  { clave: 'navidad-noche-de-paz', nombre: 'Noche de paz', detalle: 'El villancico, con campanas suaves', grupo: 'temporada', archivo: 'navidad_noche_de_paz.mp3', temporada: 'navidad' },
] as const satisfies ReadonlyArray<EntradaDelCatalogo>;

export type SonidoDeAlarma = (typeof CATALOGO)[number]['clave'];

export interface OpcionDeSonido extends EntradaDelCatalogo {
  clave: SonidoDeAlarma;
}

export const SONIDOS: ReadonlyArray<OpcionDeSonido> = CATALOGO;

/**
 * Los sonidos que se ofrecen para elegir hoy: los de siempre, sin los retirados, y los de las temporadas en curso. `elegido` se incluye
 * aunque esté fuera de fecha, para que quien lo eligió lo siga viendo marcado. No decide qué suena.
 */
export function sonidosQueSeOfrecen(elegido: SonidoDeAlarma, ahora: Date = new Date()): ReadonlyArray<OpcionDeSonido> {
  return SONIDOS.filter(s => s.clave === elegido || (!s.retirado && (!s.temporada || enTemporada(s.temporada, ahora))));
}

/** Cómo se agrupan en Yo → Alarmas. Los básicos van primero y sin título, como antes. */
export const GRUPOS_DE_SONIDOS: ReadonlyArray<{ clave: GrupoDeSonidos; titulo: string | null; detalle: string | null }> = [
  { clave: 'basicos', titulo: null, detalle: null },
  { clave: 'alertar', titulo: 'Para alertar', detalle: 'Más vivos, para que no se te pase.' },
  { clave: 'relajar', titulo: 'Para relajar', detalle: 'Suaves: empiezan bajito y suben despacio.' },
  { clave: 'temporada', titulo: 'De temporada', detalle: 'Se ofrecen solo en su época del año. Si eliges uno, se queda hasta que lo cambies.' },
];

/** El archivo empaquetado por el plugin. Mismo nombre en `app.json` y en el canal. */
export const ARCHIVO_CAMPANA = 'campana_renaser.wav';

/** La frase genérica de cada tipo (hábitos propios, eventos, objetivos). Ver «Voz» arriba. */
export const ARCHIVO_VOZ: Record<TipoDeAlarma, string> = ARCHIVO_VOZ_GENERICA;

/** El de quien nunca eligió. «Nuevo día» desde el 2026-12-23 (decisión del dueño); antes, el del teléfono. */
export const SONIDO_POR_DEFECTO: SonidoDeAlarma = 'alertar-nuevo-dia';

/**
 * Lo que dura cada tono, en milisegundos (medido con `ffprobe` sobre `assets/sonidos/`, redondeado hacia arriba): el sistema no avisa cuándo termina de
 * sonar un aviso. El del teléfono no se puede saber: se usa un valor corto típico.
 */
const DURACION: Record<SonidoDeAlarma, number> = {
  sistema: 2500,
  campana: 2500,
  voz: 1900,
  vibrar: 1000,
  'alertar-amanecer': 8200,
  'alertar-marimba': 5400,
  'alertar-campana': 7200,
  'alertar-kalimba': 5700,
  'alertar-arranque': 28200,
  'alertar-nuevo-dia': 27400,
  'alertar-imparable': 27500,
  'relajar-cuenco': 12000,
  'relajar-campanitas': 11200,
  'relajar-lluvia': 12000,
  'relajar-ruido-marron': 12000,
  'navidad-cascabeles': 28100,
  'navidad-noche-de-paz': 27500,
};

export function duracionDelTono(sonido: SonidoDeAlarma): number {
  return DURACION[sonido];
}

const CLAVES = new Set<string>(SONIDOS.map(s => s.clave));

export function esSonido(valor: unknown): valor is SonidoDeAlarma {
  return typeof valor === 'string' && CLAVES.has(valor);
}

const NOMBRE_DEL_TIPO: Record<TipoDeAlarma, string> = {
  habitos: 'Recordatorios de hábitos',
  eventos: 'Eventos y clases',
  objetivos: 'Acciones de tus objetivos',
};

/** Id de canal de siempre, por tipo. El de hábitos NO cambia (ver arriba). */
const CANAL_BASE: Record<TipoDeAlarma, string> = {
  habitos: 'recordatorios-habitos',
  eventos: 'recordatorios-eventos',
  objetivos: 'recordatorios-objetivos',
};

export interface CanalDeAlarma {
  id: string;
  nombre: string;
  /** Lo que va en el canal: `undefined` = el del sistema; `null` = sin sonido; texto = archivo propio. */
  sonidoDelCanal: string | null | undefined;
  /** Lo que va en el contenido de la notificación (iOS y Android viejos). */
  sonidoDelAviso: boolean | string;
  /**
   * Spec 009: si el canal vibra, DICHO de forma explícita al crearlo. `undefined` = el canal de siempre, del que no
   * se dice nada: los de eventos y objetivos, el del repaso del domingo y los que ya existían en los teléfonos. Esos
   * NO vibran (Android crea un canal sin vibración si no se le pide; medido en el emulador, E-641). `true` = canal
   * `-vib`, creado con `enableVibrate: true`; `false` = canal `-sinvib`, creado con `enableVibrate: false`. Es del
   * canal y no se puede cambiar después de creado: por eso cada una es un canal con su propio id.
   */
  vibra?: boolean;
}

/** Spec 009: el sufijo del id de un canal que no vibra. El mismo sonido, otro canal. */
export const SUFIJO_SIN_VIBRACION = '-sinvib';
/** Spec 009, E-641: el sufijo del id de un canal que SÍ vibra (creado con `enableVibrate: true`). */
export const SUFIJO_CON_VIBRACION = '-vib';

/**
 * Spec 009 («Cómo suena»): el mismo canal, pero sin vibración. En Android la vibración es del canal, igual que el
 * sonido, y un canal no se puede cambiar después de creado: se crea otro con `enableVibrate: false` y este id.
 * Idempotente. Se aplica al canal BASE (el de `canalDeAlarma`). El canal de «solo vibrar» no tiene variante: sin
 * sonido y sin vibración no avisaría nada.
 */
export function sinVibracion(canal: CanalDeAlarma): CanalDeAlarma {
  if (canal.vibra === false) return canal;
  return { ...canal, id: `${canal.id}${SUFIJO_SIN_VIBRACION}`, nombre: `${canal.nombre} (sin vibración)`, vibra: false };
}

/**
 * Spec 009, E-641: el mismo canal, pero que vibra DE VERDAD. Los canales de hábitos que ya estaban en los teléfonos
 * (`recordatorios-habitos`, `-campana`, `-voz-…`) se crearon sin pedir vibración y no vibran; como un canal no se
 * puede cambiar, la vibración encendida es siempre un canal NUEVO con el sufijo `-vib` y `enableVibrate: true`.
 * Idempotente. Se aplica al canal BASE (el de `canalDeAlarma`).
 *
 * Decisión del dueño (2026-10-20): vibrar por defecto. Por eso toda alarma de hábito sale por un canal `-vib` o
 * `-sinvib`, nunca por el base: ningún canal de hábitos depende del valor por defecto de Android.
 */
export function conVibracion(canal: CanalDeAlarma): CanalDeAlarma {
  if (canal.vibra === true) return canal;
  return { ...canal, id: `${canal.id}${SUFIJO_CON_VIBRACION}`, nombre: `${canal.nombre} (con vibración)`, vibra: true };
}

/** El nombre con que un aviso pide ese sonido en este teléfono: en iPhone, el CAF en lugar del MP3 (ver «iOS»). */
export function archivoDelAviso(archivo: string): string {
  return Platform.OS === 'ios' ? archivo.replace(/\.mp3$/, '.caf') : archivo;
}

function conArchivo(id: string, nombre: string, archivo: string): CanalDeAlarma {
  return { id, nombre, sonidoDelCanal: archivo, sonidoDelAviso: archivoDelAviso(archivo) };
}

function idDelCanalDeVoz(clave: string): string {
  return `${CANAL_BASE.habitos}-voz-${clave}`;
}

/** «Voz»: la del hábito si tiene una propia; si no, la frase genérica del tipo. */
function canalDeVoz(tipo: TipoDeAlarma, habito: HabitoConVoz | undefined): CanalDeAlarma {
  const nombre = NOMBRE_DEL_TIPO[tipo];
  const propia = tipo === 'habitos' ? vozDelHabito(habito) : null;
  if (propia) return conArchivo(idDelCanalDeVoz(propia.clave), `${nombre} (voz: ${propia.dice})`, propia.archivo);
  return conArchivo(`${CANAL_BASE[tipo]}-voz`, `${nombre} (voz)`, ARCHIVO_VOZ[tipo]);
}

/**
 * El canal de una alarma. `habito` solo cuenta para la «Voz» de un hábito: con él, la voz dice su
 * nombre (si es del catálogo y no fue renombrado); sin él, la frase genérica.
 */
export function canalDeAlarma(tipo: TipoDeAlarma, sonido: SonidoDeAlarma, habito?: HabitoConVoz): CanalDeAlarma {
  const base = CANAL_BASE[tipo];
  const nombre = NOMBRE_DEL_TIPO[tipo];
  if (sonido === 'campana') return conArchivo(`${base}-campana`, `${nombre} (campana)`, ARCHIVO_CAMPANA);
  if (sonido === 'voz') return canalDeVoz(tipo, habito);
  if (sonido === 'vibrar') {
    return { id: `${base}-vibrar`, nombre: `${nombre} (solo vibrar)`, sonidoDelCanal: null, sonidoDelAviso: false };
  }
  const propio = SONIDOS.find(s => s.clave === sonido);
  if (propio?.archivo) return conArchivo(`${base}-${sonido}`, `${nombre} (${propio.nombre.toLowerCase()})`, propio.archivo);
  // SIN `sound` en el canal: en Android ese campo es el NOMBRE DE UN ARCHIVO, y omitirlo es lo que
  // deja el sonido del sistema (ver `asegurarCanal` en `recordatoriosDeHabito.ts`).
  return { id: base, nombre, sonidoDelCanal: undefined, sonidoDelAviso: true };
}

/** El canal de los recordatorios de ANTES de la hora (2026-12-28): la campana corta, sea cual sea el tono de la alarma. Ver `avisoPrevio.ts`. */
export const CANAL_DEL_AVISO_PREVIO: CanalDeAlarma = conArchivo('aviso-previo', 'Recordatorios antes de la hora', ARCHIVO_CAMPANA);

/** Cada canal que lleva un archivo propio → su archivo. Todas las combinaciones que la app puede crear. */
const ARCHIVO_POR_CANAL: ReadonlyMap<string, string> = (() => {
  const mapa = new Map<string, string>();
  for (const tipo of Object.keys(CANAL_BASE) as TipoDeAlarma[]) {
    for (const { clave } of SONIDOS) {
      const canal = canalDeAlarma(tipo, clave);
      if (typeof canal.sonidoDelCanal === 'string') mapa.set(canal.id, canal.sonidoDelCanal);
    }
  }
  for (const voz of VOCES_DE_HABITOS) mapa.set(idDelCanalDeVoz(voz.clave), voz.archivo);
  mapa.set(CANAL_DEL_AVISO_PREVIO.id, ARCHIVO_CAMPANA);
  // Spec 009: cada canal con archivo tiene su variante «sin vibración» y su variante «con vibración» (mismo archivo,
  // otro id): el rearmado nombra el archivo correcto por cualquiera de los tres ids.
  for (const [id, archivo] of [...mapa]) {
    mapa.set(`${id}${SUFIJO_SIN_VIBRACION}`, archivo);
    mapa.set(`${id}${SUFIJO_CON_VIBRACION}`, archivo);
  }
  return mapa;
})();

/** Todos los archivos que la app puede nombrar: cada uno tiene que ir en `sounds` de `app.json`. */
export const ARCHIVOS_DE_SONIDO: ReadonlyArray<string> = [...new Set(ARCHIVO_POR_CANAL.values())];

/**
 * El archivo propio que suena por un canal, a partir de su id. Lo usa el rearmado: la librería
 * devuelve el sonido de una alarma ya programada como `'custom'`, sin decir cuál, y al volver a
 * programarla hay que nombrarlo (iOS y Android viejos lo toman del aviso, no del canal).
 * `null` si el canal no lleva un archivo propio (o es de una versión que ya no existe).
 */
export function archivoDelCanal(canalId: unknown): string | null {
  return typeof canalId === 'string' ? ARCHIVO_POR_CANAL.get(canalId) ?? null : null;
}
