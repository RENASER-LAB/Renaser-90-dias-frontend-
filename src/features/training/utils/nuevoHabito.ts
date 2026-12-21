import { DIAS_DEL_PLAN, type DiaDelPlan } from '../../habits/utils/semanaDelPlan';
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

export function nombreCortoDelDia(dia: DiaDelPlan): string {
  return NOMBRE_CORTO[dia];
}

function mismosDias(a: ReadonlySet<DiaDelPlan>, b: readonly DiaDelPlan[]): boolean {
  return a.size === b.length && b.every(d => a.has(d));
}

/** Lo que dice el botón de repetición: «Todos los días», «De lunes a viernes», «Fin de semana» o «Lun, Mié, Vie»; sin días, «Elige los días». */
export function etiquetaDeRepeticion(dias: ReadonlySet<DiaDelPlan>): string {
  if (dias.size === 0) return 'Elige los días';
  const rapida = REPETICIONES_RAPIDAS.find(r => mismosDias(dias, r.dias));
  if (rapida) return rapida.etiqueta;
  return TODOS_LOS_DIAS.filter(d => dias.has(d)).map(nombreCortoDelDia).join(', ');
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
