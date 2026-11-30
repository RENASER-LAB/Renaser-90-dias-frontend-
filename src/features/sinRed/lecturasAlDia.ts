import { semanaDe } from '../objetivos/utils/periodoDelPrograma';

/**
 * Issue #298 (spec 048, FR-004): lo guardado para ver sin señal es de un día. Sin mirar de cuál, la semana pasada se mostraba como la actual
 * y sus acciones dejaban entrar a subir algo que después se rechazaba. Acá se decide, para cada lectura que habla de «hoy» o de «esta
 * semana», qué se puede mostrar otro día: lo que siga siendo cierto, corrido a hoy, o nada (`undefined`: la pantalla dice que todavía no está
 * guardado). Lo demás (objetivos de la formación, mes, categorías…) no cambia con el día.
 */
const UN_DIA_MS = 24 * 60 * 60 * 1000;

type Roca = { fecha?: unknown };
type Agenda = { desde: string; hasta: string; rocas: Roca[] };
export type Guardada = { datos: unknown; fecha: string | null };
type LeerOtra = (ruta: string) => Promise<Guardada | undefined>;

export function fechaLocalDe(instante: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${instante.getFullYear()}-${dos(instante.getMonth() + 1)}-${dos(instante.getDate())}`;
}

/** Mediodía, para que un cambio de hora no mueva el día. */
function aFecha(fecha: string): Date {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / UN_DIA_MS);
}

function sumarDias(fecha: string, dias: number): string {
  const d = aFecha(fecha);
  d.setDate(d.getDate() + dias);
  return fechaLocalDe(d);
}

function lunesDe(fecha: string): string {
  return sumarDias(fecha, -((aFecha(fecha).getDay() + 6) % 7));
}

function esAgenda(datos: unknown): datos is Agenda {
  const a = datos as Partial<Agenda> | null;
  return !!a && typeof a === 'object' && typeof a.desde === 'string' && typeof a.hasta === 'string' && Array.isArray(a.rocas);
}

/** Las acciones de un día, si alguna lectura guardada lo conoce entero. Una lista vacía solo se da si se sabe que ese día no tenía nada. */
async function accionesDe(dia: string, leer: LeerOtra): Promise<Roca[] | undefined> {
  const agenda = await leer('/api/v1/rocks/upcoming');
  if (agenda && esAgenda(agenda.datos) && dia >= agenda.datos.desde && dia <= agenda.datos.hasta) {
    return agenda.datos.rocas.filter(r => r.fecha === dia);
  }
  const deManana = await leer('/api/v1/rocks/tomorrow');
  if (deManana?.fecha && Array.isArray(deManana.datos) && sumarDias(deManana.fecha, 1) === dia) return deManana.datos as Roca[];
  return undefined;
}

/** El plan de la semana que empezó, si se armó (o se vio) el domingo: se guardó con su número. */
async function semanaQueEmpezo(hoy: string, leer: LeerOtra): Promise<unknown> {
  const home = (await ponerAlDia('/api/v1/home', await leer('/api/v1/home'), hoy, leer)) as { diaPrograma?: unknown; duracionDias?: unknown } | undefined;
  if (typeof home?.diaPrograma !== 'number' || home.diaPrograma < 1) return undefined;
  const numero = semanaDe(home.diaPrograma, aFecha(hoy), typeof home.duracionDias === 'number' ? home.duracionDias : null);
  return (await leer(`/api/v1/rocks/weekly?semana=${numero}`))?.datos;
}

/** Hoy (`GET /home`) corrido a otro día: el día del programa avanza y lo que era de aquel día ya no se afirma. */
function homeDe(datos: unknown, dias: number): unknown {
  if (!datos || typeof datos !== 'object') return undefined;
  const h = datos as { diaPrograma?: unknown; duracionDias?: unknown };
  const dia = typeof h.diaPrograma === 'number' ? h.diaPrograma : null;
  const tope = typeof h.duracionDias === 'number' && h.duracionDias > 0 ? h.duracionDias : 90;
  return {
    ...h,
    // El día 0 no arrancó todavía: no se inventa que ya empezó.
    ...(dia !== null && dia >= 1 ? { diaPrograma: Math.max(dia, Math.min(dia + dias, tope)) } : {}),
    habitosHoy: null,
    rocasHoy: null,
    semaforo: null,
  };
}

/**
 * Lo guardado de `ruta`, como se puede mostrar HOY. Con la misma fecha, tal cual. `fecha` nula es una copia de una versión anterior de la app:
 * no se sabe de cuándo es y lo que habla de hoy no se muestra.
 */
export async function ponerAlDia(ruta: string, guardada: Guardada | undefined, hoy: string, leer: LeerOtra): Promise<unknown> {
  const limpia = ruta.split('?')[0];
  const conConsulta = ruta.includes('?');
  const deHoy = guardada?.fecha === hoy;
  switch (limpia) {
    case '/api/v1/rocks/today':
      return deHoy ? guardada?.datos : accionesDe(hoy, leer);
    case '/api/v1/rocks/tomorrow':
      return deHoy ? guardada?.datos : accionesDe(sumarDias(hoy, 1), leer);
    case '/api/v1/rocks/upcoming': {
      if (deHoy || !guardada) return guardada?.datos;
      const { datos } = guardada;
      if (!esAgenda(datos) || hoy < datos.desde || hoy > datos.hasta) return undefined;
      return { ...datos, desde: hoy, rocas: datos.rocas.filter(r => typeof r.fecha === 'string' && r.fecha >= hoy) };
    }
    case '/api/v1/rocks/weekly':
      // Con `?semana=N` la lectura dice de qué semana es; sin él, es «la de ahora».
      if (conConsulta || deHoy || !guardada) return guardada?.datos;
      if (guardada.fecha !== null && lunesDe(guardada.fecha) === lunesDe(hoy)) return guardada.datos;
      return semanaQueEmpezo(hoy, leer);
    case '/api/v1/home':
      if (deHoy || !guardada) return guardada?.datos;
      return guardada.fecha === null || guardada.fecha > hoy ? undefined : homeDe(guardada.datos, diasEntre(guardada.fecha, hoy));
    case '/api/v1/habit-tracks/today':
    case '/api/v1/habit-tracks/today/snapshot':
      // Los registros de otro día ya no se pueden marcar.
      return deHoy ? guardada?.datos : undefined;
    default:
      return guardada?.datos;
  }
}
