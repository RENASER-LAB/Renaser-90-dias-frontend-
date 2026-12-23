/**
 * Qué dice la tarjeta «Siguiente acción» de Hoy (spec 063 FR-007; textos del mockup). Pura: qué caso es lo decide `vistaDeLaAccionDeHoy`;
 * aquí solo se redacta.
 */
import { ETIQUETA_CORTA_EJE } from '../../objetivos/types/objetivos.types';
import { horaCortaDeLaAccion } from '../../objetivos/utils/accionesDeHoy';
import { minutosDeLaHora } from '../../training/utils/listaDelDia';
import type { VistaDeLaAccionDeHoy } from './vistaDeLaAccionDeHoy';

export type DestinoDeLaTarjeta = 'empezar' | 'plan';

export type ContenidoDeSiguienteAccion = {
  encabezado: 'Siguiente acción' | 'Tu plan' | 'Día cumplido';
  titulo: string;
  /** «30 min · Negocio» en una acción; la explicación en los demás casos. */
  detalle: string;
  /** «09:30», o `null` si no es una acción o no tiene hora. */
  hora: string | null;
  /** «Meta · …», o `null`. */
  meta: string | null;
  boton: string;
  destino: DestinoDeLaTarjeta;
};

export function contenidoDeSiguienteAccion({
  vista,
  meta,
  plazo,
  accionesDeHoy = 0,
  empiezaManana = false,
}: {
  vista: VistaDeLaAccionDeHoy | null;
  meta: string | null;
  /** El de SU formación («90 días», «1 año»). */
  plazo: string;
  /** Cuántas acciones había hoy, para el día cumplido. */
  accionesDeHoy?: number;
  /** Inscrita y en el día 0: el programa todavía no corre. */
  empiezaManana?: boolean;
}): ContenidoDeSiguienteAccion | null {
  const sinAccion = (encabezado: ContenidoDeSiguienteAccion['encabezado'], titulo: string, detalle: string, boton: string) =>
    ({ encabezado, titulo, detalle, boton, hora: null, meta: null, destino: 'plan' }) as const;

  if (vista?.tipo === 'accion') {
    const { accion } = vista;
    const inicio = minutosDeLaHora(accion.horaInicio);
    const fin = minutosDeLaHora(accion.horaFin);
    const duracion = inicio !== null && fin !== null && fin > inicio ? `${fin - inicio} min` : null;
    const hora = horaCortaDeLaAccion(accion);
    return {
      encabezado: 'Siguiente acción',
      titulo: accion.titulo,
      detalle: [hora === null ? 'Sin hora' : duracion, ETIQUETA_CORTA_EJE[accion.eje]].filter(Boolean).join(' · '),
      hora,
      meta: meta ? `Meta · ${meta}` : null,
      boton: 'Empezar ahora',
      destino: 'empezar',
    };
  }
  if (empiezaManana) return sinAccion('Tu plan', 'Empiezas mañana', 'Hoy puedes preparar tu primera semana.', 'Preparar mi semana');
  if (!vista) return null;
  switch (vista.tipo) {
    case 'sin-acciones':
      return sinAccion('Tu plan', 'Tu día está libre', 'Elige la hora de tu primera acción.', 'Agendar acciones');
    case 'todo-cumplido':
      return sinAccion(
        'Día cumplido',
        'Cumpliste tus acciones',
        accionesDeHoy === 1 ? 'Ya registraste tu acción de hoy.' : `Ya registraste las ${accionesDeHoy} acciones de hoy.`,
        'Ver mi plan',
      );
    case 'por-confirmar':
      return sinAccion(
        'Tu plan',
        'Revisa tus objetivos',
        vista.cantidad === 1 ? 'Tienes una propuesta de tu diagnóstico.' : `Tienes ${vista.cantidad} propuestas de tu diagnóstico.`,
        'Ver objetivos',
      );
    case 'sin-objetivos':
      return sinAccion('Tu plan', `Define tu objetivo de ${plazo}`, 'Escríbelo en Plan.', 'Escribir mi objetivo');
  }
}
