import { EJES, ETIQUETA_CORTA_EJE, type EjeObjetivo, type RocaDiariaApi } from '../../objetivos/types/objetivos.types';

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

/** El semáforo de cumplimiento (D-168) tal como lo manda `GET /home`: color, palabra y porcentaje, sin recalcular nada. */
export interface SemaforoDeLaCopia {
  color: 'VERDE' | 'AMARILLO' | 'ROJO' | 'SIN_DATOS';
  /** La palabra que manda el servidor; `null` si no vino (se usa la del color). */
  etiqueta: string | null;
  /** Entero 0..100 o `null` (sin días medidos). */
  porcentaje: number | null;
}

/** Lo que `GET /home` ya devuelve a la app y el widget sube: el día del programa, su duración, la racha y el semáforo. Todo opcional. */
export interface DatosDelProgramaEnLaCopia {
  diaPrograma?: number | null;
  duracionDias?: number | null;
  racha?: number | null;
  semaforo?: SemaforoDeLaCopia | null;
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
  /** Día del programa, racha y semáforo (spec 059, rediseño 27/11). Sin ellos el widget no los dice ni los inventa. */
  programa?: DatosDelProgramaEnLaCopia;
}

/** Lo que el widget dice del programa de la persona, ya listo para pintar. */
export interface ProgramaDelWidget {
  /** «Día 12 de 90» (la duración es la de su formación); solo «Día 12» si no se sabe; `null` si no hay día (Día 0 o sin dato). */
  dia: string | null;
  /** «Día 12» (sin la duración), para la línea «Hoy · Día 12»; `null` si no hay día. */
  diaCorto: string | null;
  /** «Racha de 5 días»; `null` si no hay racha. */
  racha: string | null;
  /** El semáforo con su palabra; `null` si el servidor no lo manda (la persona no se mide). */
  semaforo: { estado: 'rojo' | 'ambar' | 'verde' | 'sinDatos'; palabra: string; porcentaje: number | null } | null;
}

/** Lo que dicen los estados sin acciones: título, detalle y botón (los mismos en Android y en iPhone). */
export interface MensajeDelWidget {
  texto: string;
  enlace: string;
  titulo: string;
  detalle: string;
  boton: string;
}

export type ContenidoDelWidget =
  | ({ tipo: 'SIN_SESION' } & MensajeDelWidget)
  | ({ tipo: 'SIN_PROGRAMA' } & MensajeDelWidget)
  | ({ tipo: 'SIN_ACCIONES'; actualizadoA: string; programa: ProgramaDelWidget } & MensajeDelWidget)
  | ({ tipo: 'SIN_DATOS' } & MensajeDelWidget)
  | {
      tipo: 'CON_ACCIONES';
      /** «NaSer · hoy · 1 de 3». */
      encabezado: string;
      /** «Tu día empieza» (0 cumplidas), «Te falta 1» / «Te faltan 2» o «Día cumplido». */
      titulo: string;
      /** Los ejes de las acciones de hoy, en orden y sin repetir: «Cuerpo · Negocio · Relaciones». */
      ejes: string;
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
      programa: ProgramaDelWidget;
    }

export interface AccionVisible {
  id: string;
  titulo: string;
  /** Nombre corto de su eje: «Cuerpo», «Negocio» o «Relaciones». */
  eje: string;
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
export function copiaParaElWidget(rocas: RocaDiariaApi[], ahora: Date, programa?: DatosDelProgramaEnLaCopia | null): CopiaDelWidget {
  const fecha = fechaLocalDelWidget(ahora);
  const acciones = rocas
    .filter(r => r.fecha === fecha)
    .sort(
      (a, b) =>
        (horaCorta(a.horaInicio) ?? '99:99').localeCompare(horaCorta(b.horaInicio) ?? '99:99') || a.posicion - b.posicion || EJES.indexOf(a.eje) - EJES.indexOf(b.eje),
    )
    .map(r => ({ id: r.id, titulo: r.titulo, hora: horaCorta(r.horaInicio), eje: r.eje, cumplida: r.completada }));
  return {
    version: VERSION_DE_LA_COPIA,
    estado: 'CON_ACCIONES',
    fecha,
    escritaEn: ahora.getTime(),
    acciones,
    ...(programa ? { programa } : {}),
  };
}

export function copiaSinSesion(ahora: Date): CopiaDelWidget {
  return { version: VERSION_DE_LA_COPIA, estado: 'SIN_SESION', fecha: fechaLocalDelWidget(ahora), escritaEn: ahora.getTime(), acciones: [] };
}

export function copiaSinPrograma(ahora: Date): CopiaDelWidget {
  return { version: VERSION_DE_LA_COPIA, estado: 'SIN_PROGRAMA', fecha: fechaLocalDelWidget(ahora), escritaEn: ahora.getTime(), acciones: [] };
}

const COLORES = ['VERDE', 'AMARILLO', 'ROJO', 'SIN_DATOS'];
const entero = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? Math.floor(v) : null;

/** Los datos del programa también se leen sin fiarse de su forma: lo que no cuadra se descarta (no se inventa). */
function programaValido(crudo: unknown): DatosDelProgramaEnLaCopia | undefined {
  if (!crudo || typeof crudo !== 'object') return undefined;
  const p = crudo as DatosDelProgramaEnLaCopia;
  const sem = p.semaforo as Partial<SemaforoDeLaCopia> | null | undefined;
  const semaforo: SemaforoDeLaCopia | null =
    sem && typeof sem === 'object' && typeof sem.color === 'string' && COLORES.includes(sem.color)
      ? { color: sem.color, etiqueta: typeof sem.etiqueta === 'string' && sem.etiqueta ? sem.etiqueta : null, porcentaje: entero(sem.porcentaje, 0, 100) }
      : null;
  return { diaPrograma: entero(p.diaPrograma, 0, 1000), duracionDias: entero(p.duracionDias, 1, 1000), racha: entero(p.racha, 0, 10000), semaforo };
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
  return { ...(c as CopiaDelWidget), acciones, manana, programa: programaValido(c.programa) };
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

const PALABRA_DEL_SEMAFORO = { rojo: 'En rojo', ambar: 'En ámbar', verde: 'En verde', sinDatos: 'Sin dato' } as const;
const ESTADO_DEL_COLOR = { ROJO: 'rojo', AMARILLO: 'ambar', VERDE: 'verde', SIN_DATOS: 'sinDatos' } as const;

/** El título de la cuenta del día: empieza, cuánto falta o cumplido. */
export function tituloDelDia(cumplidas: number, total: number): string {
  if (total > 0 && cumplidas >= total) return 'Día cumplido';
  if (cumplidas === 0) return 'Tu día empieza';
  const falta = total - cumplidas;
  return falta === 1 ? 'Te falta 1' : `Te faltan ${falta}`;
}

/** Del día, la racha y el semáforo de la copia a lo que se pinta. Sin dato no se dice nada: nunca verde por falta de datos. */
export function programaDelWidget(p: DatosDelProgramaEnLaCopia | undefined): ProgramaDelWidget {
  const dia = p?.diaPrograma ?? null;
  const duracion = p?.duracionDias ?? null;
  const racha = p?.racha ?? null;
  const estado = p?.semaforo ? ESTADO_DEL_COLOR[p.semaforo.color] : null;
  return {
    dia: dia && dia > 0 ? (duracion ? `Día ${dia} de ${duracion}` : `Día ${dia}`) : null,
    diaCorto: dia && dia > 0 ? `Día ${dia}` : null,
    racha: racha && racha > 0 ? `Racha de ${racha} ${racha === 1 ? 'día' : 'días'}` : null,
    semaforo: p?.semaforo && estado ? { estado, palabra: PALABRA_DEL_SEMAFORO[estado], porcentaje: p.semaforo.porcentaje } : null,
  };
}

/**
 * Qué muestra el widget. `ahora` decide si la copia sigue siendo de hoy: una copia de otro día NUNCA se muestra como de hoy (a la
 * medianoche el widget pasa a «Agenda tus acciones de hoy» hasta que la app lea las nuevas).
 */
export function contenidoDelWidget(copia: CopiaDelWidget | null, ahora: Date): ContenidoDelWidget {
  const hoy = fechaLocalDelWidget(ahora);
  if (!copia) {
    return { tipo: 'SIN_DATOS', texto: 'Abre NaSer para ver tus acciones', enlace: enlaceDelWidget(hoy), titulo: 'Abre NaSer', detalle: 'Para ver tus acciones', boton: 'Abrir NaSer' };
  }
  if (copia.estado === 'SIN_SESION') {
    return {
      tipo: 'SIN_SESION',
      texto: 'Entra a NaSer para ver tus acciones',
      enlace: `${ESQUEMA_DEL_ENLACE}://entrar`,
      titulo: 'Entra a NaSer',
      detalle: 'Para ver tu semáforo y tus acciones',
      boton: 'Abrir NaSer',
    };
  }
  if (copia.estado === 'SIN_PROGRAMA') {
    return {
      tipo: 'SIN_PROGRAMA',
      texto: 'Activa tu programa en NaSer para ver tus acciones',
      enlace: enlaceDelWidget(hoy),
      titulo: 'Activa tu programa',
      detalle: 'Para ver tus acciones',
      boton: 'Abrir Plan',
    };
  }
  const deHoy = copia.fecha === hoy ? copia.acciones : [];
  const actualizadoA = copia.fecha === hoy ? `al ${horaDeLaCopia(copia.escritaEn)}` : '';
  if (deHoy.length === 0) {
    return {
      tipo: 'SIN_ACCIONES',
      texto: 'Agenda tus acciones de hoy',
      enlace: enlaceDelWidget(hoy),
      titulo: 'Agenda tu día',
      detalle: 'Aún no eliges tus acciones de hoy',
      boton: 'Agendar en Plan',
      actualizadoA, programa: programaDelWidget(copia.programa) };
  }
  const iSiguiente = deHoy.findIndex(a => !a.cumplida);
  const cumplidas = deHoy.filter(a => a.cumplida).length;
  const todas: AccionVisible[] = deHoy.map((a, i) => ({
    id: a.id,
    titulo: a.titulo,
    eje: ETIQUETA_CORTA_EJE[a.eje] ?? '',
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
    titulo: tituloDelDia(cumplidas, deHoy.length),
    ejes: [...new Set(todas.map(a => a.eje).filter(Boolean))].join(' · '),
    cumplidas,
    total: deHoy.length,
    visibles,
    sobran: deHoy.length - visibles.length,
    siguiente: iSiguiente >= 0 ? todas[iSiguiente] : null,
    todoCumplido: iSiguiente < 0,
    manana: iSiguiente < 0 && copia.fecha === hoy && copia.manana ? copia.manana : null,
    actualizadoA,
    enlaceDelPlan: enlaceDelWidget(copia.fecha),
    programa: programaDelWidget(copia.programa),
  };
}

/**
 * De la URL con que el widget abrió la app a la ruta que ya entiende `anotarRutaDeAviso` (la misma de los avisos de acciones,
 * D-218). `renaser://objetivos/2026-11-25?eje=CUERPO` → `/objetivos/2026-11-25?eje=CUERPO`. Otra cosa (o `entrar`): `null`.
 */
export function rutaDelEnlaceDelWidget(url: string | null | undefined): string | null {
  const m = /^renaser:\/\/(objetivos\/\d{4}-\d{2}-\d{2})(\?eje=[A-Z]+)?$/.exec(url ?? '');
  if (!m) return null;
  // Spec 059 FR-015: tocar la fila de un eje lleva directo a completar la acción; `completar=1` lo distingue de la alarma local (que sigue abriendo solo el eje).
  return `/${m[1]}${m[2] ? `${m[2]}&completar=1` : ''}`;
}

/** Del resumen de Hoy (`GET /home`) a lo que guarda la copia. Sin resumen, nada: el widget no inventa el día ni el semáforo. */
export function datosDelPrograma(
  resumen: {
    diaPrograma: number;
    duracionDias?: number | null;
    rachaActual: number;
    semaforo: { color: SemaforoDeLaCopia['color']; etiqueta: string | null; porcentaje: number | null } | null;
  } | null,
): DatosDelProgramaEnLaCopia | null {
  if (!resumen) return null;
  return {
    diaPrograma: resumen.diaPrograma,
    duracionDias: resumen.duracionDias ?? 90,
    racha: resumen.rachaActual,
    semaforo: resumen.semaforo ? { color: resumen.semaforo.color, etiqueta: resumen.semaforo.etiqueta, porcentaje: resumen.semaforo.porcentaje } : null,
  };
}
