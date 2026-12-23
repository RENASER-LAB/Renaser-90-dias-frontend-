/**
 * La tira de la semana de Hoy (spec 063 FR-006): lunes a domingo, con las fechas reales del teléfono.
 *
 * Un día pasado se marca como completo SOLO con lo que el servidor ya dijo: el día del semáforo propio (`semaforo.dias` de `GET /home`) medido
 * al 100 %. Sin ese dato (no se mide, un backend anterior, hoy o un día que viene) queda el número y nada más: no se inventa.
 */
import type { DiaDelSemaforo } from '../../semaforo/types/semaforo.types';
import { fechaLocalISO } from '../../objetivos/utils/ventanasDePlanificacion';

const ROTULOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;
const NOMBRES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export type DiaDeLaSemana = {
  fecha: string;
  rotulo: string;
  numero: number;
  esHoy: boolean;
  completo: boolean;
  /** Lo que oye el lector de pantalla: el color nunca es la única señal. */
  etiqueta: string;
};

/** 0 = lunes … 6 = domingo. */
const diaDesdeElLunes = (fecha: Date) => (fecha.getDay() + 6) % 7;

/** «Lunes, 14 de diciembre». Los nombres van escritos aquí: Hermes no siempre trae `Intl` en español. */
export function fechaLarga(fecha: Date): string {
  return `${NOMBRES[diaDesdeElLunes(fecha)]}, ${fecha.getDate()} de ${MESES[fecha.getMonth()]}`;
}

/** «Mié 23 de dic.», para un teléfono angosto: la larga se partía en tres renglones al lado de la cifra del día. */
export function fechaCorta(fecha: Date): string {
  return `${ROTULOS[diaDesdeElLunes(fecha)]} ${fecha.getDate()} de ${MESES[fecha.getMonth()].slice(0, 3)}.`;
}

export function semanaDeHoy(
  ahora: Date,
  dias?: ReadonlyArray<Pick<DiaDelSemaforo, 'fecha' | 'estado' | 'porcentaje'>> | null,
): DiaDeLaSemana[] {
  const hoy = fechaLocalISO(ahora);
  return ROTULOS.map((rotulo, i) => {
    const fecha = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - diaDesdeElLunes(ahora) + i);
    const iso = fechaLocalISO(fecha);
    const esHoy = iso === hoy;
    const delServidor = iso < hoy ? dias?.find(d => d.fecha === iso) : undefined;
    const completo = delServidor?.estado === 'MEDIDO' && delServidor.porcentaje === 100;
    const etiqueta = `${fechaLarga(fecha)}${esHoy ? ', hoy' : completo ? ', todo cumplido' : ''}`;
    return { fecha: iso, rotulo, numero: fecha.getDate(), esHoy, completo, etiqueta };
  });
}
