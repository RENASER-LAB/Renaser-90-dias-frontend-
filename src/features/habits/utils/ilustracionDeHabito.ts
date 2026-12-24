/**
 * La ilustración de cada hábito (rediseño de Entrenar → hábitos, 2026-12-21, mockup `entrenar-nuevo-habito.html` del dueño).
 *
 * **Lógica pura**: no importa imágenes ni pantallas; devuelve el ID de la ilustración y `IlustracionDeHabito.tsx` la dibuja.
 *
 * ## Cómo se elige (en este orden)
 *
 * 1. La **clave de sistema** (`clave_sistema`): identifica al hábito del catálogo sin importar el nombre que la persona le puso.
 * 2. El **ícono** (`icono_clave`) si es de los que sirven a UN solo dibujo (`WALKING`, `COLD_SHOWER`…).
 * 3. Si el ícono lo comparten varios hábitos (`SLEEP`: Dormir, Despertar y Descanso profundo; `PODCAST`: Pastilla y Audioterapia;
 *    `WATER`; `RITUAL_MORNING`), se desempata por el **título** y, sin coincidencia, gana el dibujo principal de esa clave.
 * 4. El **título** normalizado (sin tildes, en minúsculas).
 * 5. El **emblema de su dimensión**.
 *
 * ## Qué clave se guarda al crear un hábito propio
 *
 * `icono_clave` tiene una FK a `iconos_habito(clave)`, así que solo valen las claves de ese catálogo (`ICONOS_VALIDOS_DEL_SERVIDOR`).
 * Cada ilustración tiene la suya (`CLAVE_QUE_SE_GUARDA`): lo que se elige es lo que se ve después. Cinco dibujos del mockup no tenían clave en el
 * servidor (Despertar, Descanso profundo, Audioterapia y los dos del domingo); las suma la migración V203 del backend. Contra un servidor
 * que todavía no la tiene, se guarda la más parecida (`CLAVE_PARECIDA`) para que el hábito se cree igual.
 */

export type IlustracionDePractica =
  | 'despertar'
  | 'agua-tibia-con-limon'
  | 'gimnasio'
  | 'jugo-verde'
  | 'primera-comida'
  | 'kilometros-diarios'
  | 'ultima-comida'
  | 'dormir'
  | 'dia-sin-celular'
  | 'clase-diaria'
  | 'meditar'
  | 'escritura-nocturna'
  | 'post-diario'
  | 'ritual-manana'
  | 'pastilla-renacer'
  | 'audioterapia'
  | 'ritual-mediodia'
  | 'ritual-noche'
  | 'ducha-fria'
  | 'descanso-profundo'
  | 'ritual-manana-domingo'
  | 'agua-hidratacion-domingo'
  | 'gratitud';

export type EmblemaDeDimension =
  | 'dimension-cuerpo'
  | 'dimension-mente'
  | 'dimension-emociones'
  | 'dimension-espiritu'
  | 'dimension-vida-y-negocio'
  | 'dimension-mis-habitos';

/**
 * `evento` (la sesión o reunión del calendario) y `accion` (una acción de los objetivos) van en la lista del día. No son prácticas: no están
 * en la galería ni se guardan en un hábito.
 */
export type IdDeIlustracion = IlustracionDePractica | EmblemaDeDimension | 'evento' | 'accion';

/** Las ilustraciones por dimensión, en el orden de la galería del mockup («Elige un ícono»). */
export const ILUSTRACIONES_POR_DIMENSION: Readonly<Record<string, readonly IlustracionDePractica[]>> = {
  CUERPO: [
    'despertar',
    'agua-tibia-con-limon',
    'ducha-fria',
    'gimnasio',
    'jugo-verde',
    'primera-comida',
    'kilometros-diarios',
    'ultima-comida',
    'dormir',
    'descanso-profundo',
    'agua-hidratacion-domingo',
  ],
  MENTE: ['dia-sin-celular', 'clase-diaria', 'meditar', 'escritura-nocturna'],
  EMOCIONES: ['post-diario', 'gratitud'],
  'ESPÍRITU': ['ritual-manana', 'pastilla-renacer', 'audioterapia', 'ritual-mediodia', 'ritual-noche', 'ritual-manana-domingo'],
};

/** Todas, en el orden del mockup: Cuerpo, Mente, Emociones y Espíritu. */
export const TODAS_LAS_ILUSTRACIONES: readonly IlustracionDePractica[] = Object.values(ILUSTRACIONES_POR_DIMENSION).flat();

/** Lo que lee el lector de pantalla y lo que dice la galería junto al dibujo elegido. */
export const NOMBRE_DE_LA_ILUSTRACION: Readonly<Record<IlustracionDePractica, string>> = {
  despertar: 'Despertar',
  'agua-tibia-con-limon': 'Agua tibia con limón',
  gimnasio: 'Gimnasio',
  'jugo-verde': 'Jugo verde',
  'primera-comida': 'Primera comida',
  'kilometros-diarios': 'Kilómetros diarios',
  'ultima-comida': 'Última comida del día',
  dormir: 'Dormir',
  'dia-sin-celular': 'Día sin celular',
  'clase-diaria': 'Clase diaria',
  meditar: 'Meditar 10 minutos',
  'escritura-nocturna': 'Escritura libre nocturna',
  'post-diario': 'Post diario en comunidad',
  'ritual-manana': 'Ritual de la mañana',
  'pastilla-renacer': 'Pastilla Renacer',
  audioterapia: 'Audioterapia semanal',
  'ritual-mediodia': 'Ritual de mediodía',
  'ritual-noche': 'Ritual de la noche',
  'ducha-fria': 'Ducha fría',
  'descanso-profundo': 'Descanso profundo',
  'ritual-manana-domingo': 'Ritual de mañana (domingo)',
  'agua-hidratacion-domingo': 'Agua e hidratación (domingo)',
  gratitud: 'Gratitud',
};

/** El emblema de cada dimensión (la clave de la dimensión de Training → su dibujo). Una desconocida cae en «Mis hábitos». */
const EMBLEMA_POR_DIMENSION: Readonly<Record<string, EmblemaDeDimension>> = {
  CUERPO: 'dimension-cuerpo',
  MENTE: 'dimension-mente',
  EMOCIONES: 'dimension-emociones',
  'ESPÍRITU': 'dimension-espiritu',
  'VIDA Y NEGOCIO': 'dimension-vida-y-negocio',
  MIS_HABITOS: 'dimension-mis-habitos',
};

export function emblemaDeLaDimension(dimension: string | null | undefined): EmblemaDeDimension {
  return (dimension ? EMBLEMA_POR_DIMENSION[dimension] : undefined) ?? 'dimension-mis-habitos';
}

const POR_CLAVE_DE_SISTEMA: Readonly<Record<string, IlustracionDePractica>> = {
  AUDIO_THERAPY_WEEKLY: 'audioterapia',
  COMMUNITY_POST: 'post-diario',
  DAILY_CLASS: 'clase-diaria',
  DAILY_KM: 'kilometros-diarios',
  GREEN_JUICE: 'jugo-verde',
  GYM: 'gimnasio',
  PASTILLA_RENACER: 'pastilla-renacer',
  PHONE_FREE_DAY: 'dia-sin-celular',
  RITUAL_MIDDAY: 'ritual-mediodia',
  RITUAL_MORNING: 'ritual-manana',
  RITUAL_NIGHT: 'ritual-noche',
  SLEEP: 'dormir',
  WAKE_UP: 'despertar',
  WARM_LEMON_WATER: 'agua-tibia-con-limon',
};

/** Las claves de ícono que sirven a UN solo dibujo, y el dibujo principal de las que se comparten. */
const POR_CLAVE_DE_ICONO: Readonly<Record<string, IlustracionDePractica>> = {
  SLEEP: 'dormir',
  WATER: 'agua-tibia-con-limon',
  COLD_SHOWER: 'ducha-fria',
  RITUAL_MORNING: 'ritual-manana',
  WORKOUT: 'gimnasio',
  WALKING: 'kilometros-diarios',
  NUTRITION: 'jugo-verde',
  FAST_END: 'primera-comida',
  FAST_START: 'ultima-comida',
  READING: 'clase-diaria',
  PODCAST: 'pastilla-renacer',
  JOURNALING: 'escritura-nocturna',
  GRATITUDE: 'gratitud',
  RITUAL_MIDDAY: 'ritual-mediodia',
  RITUAL_NIGHT: 'ritual-noche',
  PHONE_OFF: 'dia-sin-celular',
  COMMUNITY_POST: 'post-diario',
  MEDITATION: 'meditar',
  LEARNING: 'clase-diaria',
  // Las de V203 (2026-12-21): un dibujo cada una.
  WAKE_UP: 'despertar',
  DEEP_REST: 'descanso-profundo',
  AUDIO_THERAPY: 'audioterapia',
  RITUAL_SUNDAY: 'ritual-manana-domingo',
  HYDRATION: 'agua-hidratacion-domingo',
};

/** Las claves de ícono que usan varios hábitos del catálogo: ahí manda el título antes que el dibujo principal. */
const CLAVES_COMPARTIDAS: ReadonlySet<string> = new Set(['SLEEP', 'PODCAST', 'WATER', 'RITUAL_MORNING']);

/** Título normalizado (sin tildes, minúsculas, sin el paréntesis final) → dibujo. */
const POR_TITULO: Readonly<Record<string, IlustracionDePractica>> = {
  despertar: 'despertar',
  'agua tibia con limon': 'agua-tibia-con-limon',
  gimnasio: 'gimnasio',
  'jugo verde': 'jugo-verde',
  'primera comida': 'primera-comida',
  'kilometros diarios': 'kilometros-diarios',
  'ultima comida': 'ultima-comida',
  'ultima comida del dia': 'ultima-comida',
  dormir: 'dormir',
  'dia sin celular': 'dia-sin-celular',
  'clase diaria': 'clase-diaria',
  meditar: 'meditar',
  'meditar 10 minutos': 'meditar',
  'escritura libre nocturna': 'escritura-nocturna',
  'post diario': 'post-diario',
  'post diario en comunidad': 'post-diario',
  'ritual de la manana': 'ritual-manana',
  'pastilla renacer': 'pastilla-renacer',
  'pastilla renaser': 'pastilla-renacer',
  audioterapia: 'audioterapia',
  'audioterapia semanal': 'audioterapia',
  'ritual de mediodia': 'ritual-mediodia',
  'ritual de la noche': 'ritual-noche',
  'ducha fria': 'ducha-fria',
  'ducha fria diaria': 'ducha-fria',
  'descanso profundo': 'descanso-profundo',
  'agua e hidratacion': 'agua-hidratacion-domingo',
  gratitud: 'gratitud',
};

/** «RITUAL DE MAÑANA (domingo)» → el dibujo del domingo; el resto lo decide el título sin paréntesis. */
const DOMINGO = /\(\s*domingo\s*\)/i;

/** Sin tildes, en minúsculas, espacios simples. */
export function normalizarTitulo(titulo: string | null | undefined): string {
  return (titulo ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function porTitulo(titulo: string | null | undefined): IlustracionDePractica | null {
  const bruto = titulo ?? '';
  const sinParentesis = normalizarTitulo(bruto.replace(/\([^)]*\)/g, ' '));
  if (DOMINGO.test(bruto)) {
    if (sinParentesis === 'ritual de manana') return 'ritual-manana-domingo';
    if (sinParentesis === 'agua e hidratacion') return 'agua-hidratacion-domingo';
  }
  return POR_TITULO[sinParentesis] ?? POR_TITULO[normalizarTitulo(bruto)] ?? null;
}

export interface DatosDeLaIlustracion {
  systemKey?: string | null;
  iconKey?: string | null;
  titulo?: string | null;
  /** La clave de la dimensión de Training (`CUERPO`, `ESPÍRITU`, `MIS_HABITOS`…), para el emblema de respaldo. */
  dimension?: string | null;
}

/** La ilustración que le toca a un hábito (ver el orden en la cabecera del archivo). */
export function ilustracionDeHabito(habito: DatosDeLaIlustracion): IdDeIlustracion {
  const deSistema = habito.systemKey ? POR_CLAVE_DE_SISTEMA[habito.systemKey] : undefined;
  if (deSistema) return deSistema;
  const clave = habito.iconKey ?? null;
  if (clave && !CLAVES_COMPARTIDAS.has(clave)) {
    const propia = POR_CLAVE_DE_ICONO[clave];
    if (propia) return propia;
  }
  const deTitulo = porTitulo(habito.titulo);
  if (deTitulo) return deTitulo;
  const principal = clave ? POR_CLAVE_DE_ICONO[clave] : undefined;
  return principal ?? emblemaDeLaDimension(habito.dimension);
}

/** Las claves que acepta el servidor en `icono_clave` (`iconos_habito`: V1 y, las cinco últimas, V203). Lo prueba `ilustracionDeHabito.test.ts`. */
export const ICONOS_VALIDOS_DEL_SERVIDOR: ReadonlySet<string> = new Set([
  'WATER', 'FAST_START', 'FAST_END', 'RITUAL_MORNING', 'RITUAL_MIDDAY', 'RITUAL_NIGHT', 'SLEEP', 'PHONE_OFF', 'SCREEN_LIMIT',
  'PODCAST', 'COMMUNITY_POST', 'JOURNALING', 'LEARNING', 'READING', 'WORKOUT', 'COLD_SHOWER', 'MEDITATION', 'WALKING',
  'NUTRITION', 'GRATITUDE',
  'WAKE_UP', 'DEEP_REST', 'AUDIO_THERAPY', 'RITUAL_SUNDAY', 'HYDRATION',
]);

/** La clave de `iconos_habito` que se guarda al elegir cada ilustración: una distinta para cada una. */
export const CLAVE_QUE_SE_GUARDA: Readonly<Record<IlustracionDePractica, string>> = {
  despertar: 'WAKE_UP',
  'agua-tibia-con-limon': 'WATER',
  gimnasio: 'WORKOUT',
  'jugo-verde': 'NUTRITION',
  'primera-comida': 'FAST_END',
  'kilometros-diarios': 'WALKING',
  'ultima-comida': 'FAST_START',
  dormir: 'SLEEP',
  'dia-sin-celular': 'PHONE_OFF',
  'clase-diaria': 'READING',
  meditar: 'MEDITATION',
  'escritura-nocturna': 'JOURNALING',
  'post-diario': 'COMMUNITY_POST',
  'ritual-manana': 'RITUAL_MORNING',
  'pastilla-renacer': 'PODCAST',
  audioterapia: 'AUDIO_THERAPY',
  'ritual-mediodia': 'RITUAL_MIDDAY',
  'ritual-noche': 'RITUAL_NIGHT',
  'ducha-fria': 'COLD_SHOWER',
  'descanso-profundo': 'DEEP_REST',
  'ritual-manana-domingo': 'RITUAL_SUNDAY',
  'agua-hidratacion-domingo': 'HYDRATION',
  gratitud: 'GRATITUDE',
};

/** Con qué se guardan los cinco dibujos nuevos si el servidor todavía no tiene la V203: la clave más parecida de las de siempre. */
export const CLAVE_PARECIDA: Readonly<Partial<Record<IlustracionDePractica, string>>> = {
  despertar: 'SLEEP',
  audioterapia: 'PODCAST',
  'descanso-profundo': 'SLEEP',
  'ritual-manana-domingo': 'RITUAL_MORNING',
  'agua-hidratacion-domingo': 'WATER',
};

/** La clave con la que se guarda una ilustración. */
export function claveDeLaIlustracion(id: IlustracionDePractica): string {
  return CLAVE_QUE_SE_GUARDA[id];
}

/** La ilustración con la que se relee una clave guardada (el dibujo principal de esa clave), o `null` si no es conocida. */
export function ilustracionDeLaClave(clave: string | null | undefined): IlustracionDePractica | null {
  return clave ? POR_CLAVE_DE_ICONO[clave] ?? null : null;
}
