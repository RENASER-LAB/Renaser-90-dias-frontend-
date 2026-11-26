import type { EjeObjetivo, RocaDiariaApi } from '../../objetivos/types/objetivos.types';

/**
 * Spec 059: lo que el widget de la pantalla de inicio guarda y lo que dibuja. Todo es lógica pura, sin React ni almacenamiento:
 * la app escribe una copia mínima (`copiaParaElWidget`) cada vez que lee las acciones de hoy, y el widget la convierte en lo que
 * se ve (`contenidoDelWidget`). El widget no hace pedidos ni guarda el token: muestra lo último que la app guardó.
 */

/** Cuántas acciones caben en el widget mediano. */
export const MAXIMO_DE_ACCIONES_VISIBLES = 3;

/** Esquema de la copia (si cambia su forma, se sube: una copia de otra versión se ignora y se muestra «sin datos»). */
export const VERSION_DE_LA_COPIA = 1;

/** Lo mínimo de cada acción que necesita el widget. Nada personal más allá del título que la persona ya escribió. */
export interface AccionDeLaCopia {
  id: string;
  titulo: string;
  /** `HH:mm` o `null` si la acción no tiene hora. */
  hora: string | null;
  eje: EjeObjetivo;
  cumplida: boolean;
}

export type EstadoDeLaCopia = 'SIN_SESION' | 'SIN_PROGRAMA' | 'CON_ACCIONES';

export interface CopiaDelWidget {
  version: number;
  estado: EstadoDeLaCopia;
  /** Día (`YYYY-MM-DD`, hora local) al que pertenecen las acciones. */
  fecha: string;
  /** Cuándo se escribió (ms desde 1970): es el «al 10:45» del widget. */
  escritaEn: number;
  acciones: AccionDeLaCopia[];
  /** Cuántas acciones hay mañana, si la app lo sabe (para «Mañana te esperan N»). Opcional: sin dato, el widget no lo dice. */
  manana?: number;
}

export type ContenidoDelWidget =
  | { tipo: 'SIN_SESION'; texto: string; enlace: string }
  | { tipo: 'SIN_PROGRAMA'; texto: string; enlace: string }
  | { tipo: 'SIN_ACCIONES'; texto: string; enlace: string; actualizadoA: string }
  | { tipo: 'SIN_DATOS'; texto: string; enlace: string }
  | {
      tipo: 'CON_ACCIONES';
      /** «NaSer · hoy · 1 de 3». */
      encabezado: string;
      cumplidas: number;
      total: number;
      /** Hasta tres, en el orden del día. */
      visibles: AccionVisible[];
      /** Cuántas no caben («+2 más»). */
      sobran: number;
      /** La que sigue (la primera sin cumplir), para el widget pequeño. */
      siguiente: AccionVisible | null;
      /** Todo cumplido: el widget lo celebra en vez de resaltar una. */
      todoCumplido: boolean;
      /** Solo con el día cumplido: cuántas acciones esperan mañana, si se sabe. */
      manana: number | null;
      actualizadoA: string;
      /** Toque en el resto del widget: abre Plan. */
      enlaceDelPlan: string;
    };

export interface AccionVisible {
  id: string;
  titulo: string;
  hora: string | null;
  cumplida: boolean;
  /** Resaltada: la primera sin cumplir. */
  esSiguiente: boolean;
  /** Toque: abre la hoja de esa acción en la app, donde se completa con evidencia. */
  enlace: string;
}

export const ESQUEMA_DEL_ENLACE = 'renaser';

/** `renaser://objetivos/{fecha}` abre Plan; con `?eje=` abre además la hoja de esa acción. La entiende `rutaDelEnlaceDelWidget`. */
export function enlaceDelWidget(fecha: string, eje?: EjeObjetivo): string {
  return `${ESQUEMA_DEL_ENLACE}://objetivos/${fecha}${eje ? `?eje=${eje}` : ''}`;
}

const dos = (n: number) => String(n).padStart(2, '0');

export function fechaLocalDelWidget(d: Date): string {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** `HH:mm:ss` del servidor a `HH:mm`; cualquier otra cosa, `null`. */
export function horaCorta(hora: string | null | undefined): string | null {
  const m = /^(\d{2}):(\d{2})/.exec(hora ?? '');
  return m ? `${m[1]}:${m[2]}` : null;
}

/** Las acciones de hoy que lee la app, convertidas en la copia mínima del widget. */
export function copiaParaElWidget(rocas: RocaDiariaApi[], ahora: Date): CopiaDelWidget {
  const fecha = fechaLocalDelWidget(ahora);
  const acciones = rocas
    .filter(r => r.fecha === fecha)
    .sort(
      (a, b) =>
        (horaCorta(a.horaInicio) ?? '99:99').localeCompare(horaCorta(b.horaInicio) ?? '99:99') || a.posicion - b.posicion,
    )
    .map(r => ({ id: r.id, titulo: r.titulo, hora: horaCorta(r.horaInicio), eje: r.eje, cumplida: r.completada }));
  return { version: VERSION_DE_LA_COPIA, estado: 'CON_ACCIONES', fecha, escritaEn: ahora.getTime(), acciones };
}

export function copiaSinSesion(ahora: Date): CopiaDelWidget {
  return { version: VERSION_DE_LA_COPIA, estado: 'SIN_SESION', fecha: fechaLocalDelWidget(ahora), escritaEn: ahora.getTime(), acciones: [] };
}

export function copiaSinPrograma(ahora: Date): CopiaDelWidget {
  return { version: VERSION_DE_LA_COPIA, estado: 'SIN_PROGRAMA', fecha: fechaLocalDelWidget(ahora), escritaEn: ahora.getTime(), acciones: [] };
}

/** Lee lo que llegó del almacenamiento sin fiarse de su forma: una copia rota o de otra versión es `null`. */
export function copiaValida(crudo: unknown): CopiaDelWidget | null {
  if (!crudo || typeof crudo !== 'object') return null;
  const c = crudo as Partial<CopiaDelWidget>;
  if (c.version !== VERSION_DE_LA_COPIA) return null;
  if (c.estado !== 'SIN_SESION' && c.estado !== 'SIN_PROGRAMA' && c.estado !== 'CON_ACCIONES') return null;
  if (typeof c.fecha !== 'string' || typeof c.escritaEn !== 'number' || !Array.isArray(c.acciones)) return null;
  const acciones = c.acciones.filter(
    (a): a is AccionDeLaCopia =>
      !!a && typeof a.id === 'string' && typeof a.titulo === 'string' && typeof a.cumplida === 'boolean' && typeof a.eje === 'string',
  );
  const manana = typeof c.manana === 'number' && c.manana > 0 ? Math.floor(c.manana) : undefined;
  return { ...(c as CopiaDelWidget), acciones, manana };
}

/** «10:45», la hora local en que se escribió la copia. */
export function horaDeLaCopia(escritaEn: number): string {
  const d = new Date(escritaEn);
  return `${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/**
 * Desde qué acción se dibuja la ruta (máximo tres nodos): la anterior a la siguiente, la siguiente y la que viene después. Si no hay
 * siguiente (día cumplido), las tres últimas. La siguiente nunca queda fuera.
 */
export function ventanaDeLaRuta(total: number, iSiguiente: number): number {
  const tope = Math.max(0, total - MAXIMO_DE_ACCIONES_VISIBLES);
  if (iSiguiente < 0) return tope;
  return Math.max(0, Math.min(iSiguiente - 1, tope));
}

/**
 * Qué muestra el widget. `ahora` decide si la copia sigue siendo de hoy: una copia de otro día NUNCA se muestra como de hoy (a la
 * medianoche el widget pasa a «Agenda tus acciones de hoy» hasta que la app lea las nuevas).
 */
export function contenidoDelWidget(copia: CopiaDelWidget | null, ahora: Date): ContenidoDelWidget {
  const hoy = fechaLocalDelWidget(ahora);
  if (!copia) return { tipo: 'SIN_DATOS', texto: 'Abre NaSer para ver tus acciones', enlace: enlaceDelWidget(hoy) };
  if (copia.estado === 'SIN_SESION') return { tipo: 'SIN_SESION', texto: 'Entra a NaSer para ver tus acciones', enlace: `${ESQUEMA_DEL_ENLACE}://entrar` };
  if (copia.estado === 'SIN_PROGRAMA') {
    return { tipo: 'SIN_PROGRAMA', texto: 'Activa tu programa en NaSer para ver tus acciones', enlace: enlaceDelWidget(hoy) };
  }
  const deHoy = copia.fecha === hoy ? copia.acciones : [];
  const actualizadoA = copia.fecha === hoy ? `al ${horaDeLaCopia(copia.escritaEn)}` : '';
  if (deHoy.length === 0) {
    return { tipo: 'SIN_ACCIONES', texto: 'Agenda tus acciones de hoy', enlace: enlaceDelWidget(hoy), actualizadoA };
  }
  const iSiguiente = deHoy.findIndex(a => !a.cumplida);
  const cumplidas = deHoy.filter(a => a.cumplida).length;
  const todas: AccionVisible[] = deHoy.map((a, i) => ({
    id: a.id,
    titulo: a.titulo,
    hora: a.hora,
    cumplida: a.cumplida,
    esSiguiente: i === iSiguiente,
    enlace: enlaceDelWidget(copia.fecha, a.eje),
  }));
  const desde = ventanaDeLaRuta(deHoy.length, iSiguiente);
  const visibles = todas.slice(desde, desde + MAXIMO_DE_ACCIONES_VISIBLES);
  return {
    tipo: 'CON_ACCIONES',
    encabezado: `NaSer · hoy · ${cumplidas} de ${deHoy.length}`,
    cumplidas,
    total: deHoy.length,
    visibles,
    sobran: deHoy.length - visibles.length,
    siguiente: iSiguiente >= 0 ? todas[iSiguiente] : null,
    todoCumplido: iSiguiente < 0,
    manana: iSiguiente < 0 && copia.fecha === hoy && copia.manana ? copia.manana : null,
    actualizadoA,
    enlaceDelPlan: enlaceDelWidget(copia.fecha),
  };
}

/**
 * De la URL con que el widget abrió la app a la ruta que ya entiende `anotarRutaDeAviso` (la misma de los avisos de acciones,
 * D-218). `renaser://objetivos/2026-11-25?eje=CUERPO` → `/objetivos/2026-11-25?eje=CUERPO`. Otra cosa (o `entrar`): `null`.
 */
export function rutaDelEnlaceDelWidget(url: string | null | undefined): string | null {
  const m = /^renaser:\/\/(objetivos\/\d{4}-\d{2}-\d{2}(?:\?eje=[A-Z]+)?)$/.exec(url ?? '');
  return m ? `/${m[1]}` : null;
}
