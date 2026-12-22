import { aFechaIso, DIAS_DEL_PLAN, type DiaDelPlan } from '../../habits/utils/semanaDelPlan';
import {
  ILUSTRACIONES_POR_DIMENSION,
  TODAS_LAS_ILUSTRACIONES,
  type IlustracionDePractica,
} from '../../habits/utils/ilustracionDeHabito';

/**
 * Las reglas del formulario «Nuevo hábito» (rediseño de Entrenar, 2026-12-21). Lógica pura.
 */

export const TODOS_LOS_DIAS: readonly DiaDelPlan[] = DIAS_DEL_PLAN;
export const DIAS_DE_TRABAJO: readonly DiaDelPlan[] = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE'];
export const FIN_DE_SEMANA: readonly DiaDelPlan[] = ['SÁB', 'DOM'];

export const ERROR_SIN_NOMBRE = 'Escribe el nombre de tu hábito.';
export const ERROR_SIN_DIAS = 'Elige al menos un día.';

/** Las tres repeticiones de atajo de la hoja «Repetir». */
export const REPETICIONES_RAPIDAS: readonly { etiqueta: string; dias: readonly DiaDelPlan[] }[] = [
  { etiqueta: 'Todos los días', dias: TODOS_LOS_DIAS },
  { etiqueta: 'De lunes a viernes', dias: DIAS_DE_TRABAJO },
  { etiqueta: 'Fin de semana', dias: FIN_DE_SEMANA },
];

const NOMBRE_CORTO: Readonly<Record<DiaDelPlan, string>> = {
  LUN: 'Lun', MAR: 'Mar', 'MIÉ': 'Mié', JUE: 'Jue', VIE: 'Vie', 'SÁB': 'Sáb', DOM: 'Dom',
};

const NOMBRE_LARGO: Readonly<Record<DiaDelPlan, string>> = {
  LUN: 'Lunes', MAR: 'Martes', 'MIÉ': 'Miércoles', JUE: 'Jueves', VIE: 'Viernes', 'SÁB': 'Sábado', DOM: 'Domingo',
};

export function nombreLargoDelDia(dia: DiaDelPlan): string {
  return NOMBRE_LARGO[dia];
}

export function nombreCortoDelDia(dia: DiaDelPlan): string {
  return NOMBRE_CORTO[dia];
}

function mismosDias(a: ReadonlySet<DiaDelPlan>, b: readonly DiaDelPlan[]): boolean {
  return a.size === b.length && b.every(d => a.has(d));
}

/**
 * Lo que dice el botón de repetición, como el mockup: «Todos los días», «De lunes a viernes», «Fin de semana», un día por su nombre, hasta tres
 * abreviados («Lun · Mié · Vie») y más de tres contados («4 días por semana»), que es lo que cabe en la tarjeta. Sin días, «Elige los días».
 * Con `exacta` (lo que oye el lector de pantalla) los nombra siempre.
 */
export function etiquetaDeRepeticion(dias: ReadonlySet<DiaDelPlan>, exacta = false): string {
  if (dias.size === 0) return 'Elige los días';
  const rapida = REPETICIONES_RAPIDAS.find(r => mismosDias(dias, r.dias));
  if (rapida) return rapida.etiqueta;
  const elegidos = TODOS_LOS_DIAS.filter(d => dias.has(d));
  if (elegidos.length === 1) return NOMBRE_LARGO[elegidos[0]];
  return exacta || elegidos.length <= 3 ? elegidos.map(nombreCortoDelDia).join(' · ') : `${elegidos.length} días por semana`;
}

/** Lo que falta para crear el hábito, o `null` si ya se puede. El nombre va primero. */
export function errorDelNuevoHabito(titulo: string, dias: ReadonlySet<DiaDelPlan>): { campo: 'nombre' | 'dias'; texto: string } | null {
  if (!titulo.trim()) return { campo: 'nombre', texto: ERROR_SIN_NOMBRE };
  if (dias.size === 0) return { campo: 'dias', texto: ERROR_SIN_DIAS };
  return null;
}

/** La galería de «Elige un ícono»: primero las ilustraciones de la dimensión elegida y luego las demás, en el orden del mockup. */
export function ordenDeLaGaleria(dimension: string): readonly IlustracionDePractica[] {
  const propias = ILUSTRACIONES_POR_DIMENSION[dimension] ?? [];
  return [...propias, ...TODAS_LAS_ILUSTRACIONES.filter(id => !propias.includes(id))];
}

/** Un hábito propio recién creado: lo que muestra la fila «Hábito creado · Ver en Entrenar». */
export interface HabitoCreado {
  habitoId: string;
  titulo: string;
  /** `HH:mm`. */
  hora: string;
  /** La dimensión de Training en la que quedó. */
  dimension: string;
  /** El primer día en que toca, desde hoy (`YYYY-MM-DD`). */
  fecha: string;
  /** Ese día cae en la semana que muestra Entrenar: si no, no hay a dónde llevar a la persona y solo se dice cuándo empieza. */
  seVeEnEntrenar: boolean;
  /** «De lunes a viernes»: lo que dice su fila mientras es el recién creado. */
  repeticion: string;
}

/**
 * El primer día en que toca un hábito nuevo. Hoy cuenta: si es uno de sus días, el servidor lo suma a la lista de hoy al crearlo (issue #76 del backend).
 * En el Día 0 no: el programa todavía no empezó y el servidor recién lo crea para el Día 1, así que se busca desde mañana.
 */
export function primerDiaDelHabito(dias: ReadonlySet<DiaDelPlan>, hoy: Date, esElDiaCero = false): string {
  const desde = esElDiaCero ? 1 : 0;
  for (let i = desde; i < desde + 7; i++) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    if (dias.has(DIAS_DEL_PLAN[(fecha.getDay() + 6) % 7])) return aFechaIso(fecha);
  }
  return aFechaIso(hoy);
}

/** ¿Entrenar muestra ese día? Dibuja la semana en curso, de lunes a domingo: un hábito «De lunes a viernes» creado un sábado empieza en la siguiente. */
export function seVeEnEntrenar(fecha: string, hoy: Date): boolean {
  const domingo = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + (6 - ((hoy.getDay() + 6) % 7)));
  return fecha <= aFechaIso(domingo);
}

const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];

/** «Martes 22 dic · 06:00». */
export function cuandoTocaElHabitoNuevo({ fecha, hora }: Pick<HabitoCreado, 'fecha' | 'hora'>): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const nombre = NOMBRE_LARGO[DIAS_DEL_PLAN[(new Date(anio, mes - 1, dia).getDay() + 6) % 7]];
  return `${nombre} ${dia} ${MES_CORTO[mes - 1]} · ${hora}`;
}
