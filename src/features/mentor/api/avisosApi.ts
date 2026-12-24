import { z } from 'zod';

import { apiFetch } from '../../../services/http/apiClient';
import { validarRespuesta } from './mentorSchemas';
import { dimensionDeCategoria, type DimensionDeTraining } from '../../training/utils/dimensionDelHabito';
import { EJES, type EjeObjetivo } from '../../objetivos/types/objetivos.types';

/**
 * Los avisos de acompañamiento del mentor salen de la bandeja que YA existe
 * (`GET /api/v1/notifications`), filtrados por tipo.
 *
 * No hay endpoint propio ni tabla de alertas aparte: el SDD lo prohíbe explícitamente y con
 * razón — la bandeja ya resuelve preferencias, marcado de leído, deduplicación por origen y
 * purga a los 90 días. Duplicar eso para una feature es como se terminan teniendo dos
 * bandejas que no coinciden.
 */
const TIPO_ACOMPANAMIENTO = 'ACOMPANAMIENTO_ALUMNO';
/**
 * Spec 057 FR-034: el aviso de rojo del mismo día (`ROJO_DEL_DIA`) también es de acompañamiento: va a la misma bandeja y abrir la
 * ficha de ese aprendiz lo marca como leído, igual que `ACOMPANAMIENTO_ALUMNO`. Los dos llevan la ruta de la ficha del aprendiz.
 */
const TIPO_ROJO_DEL_DIA = 'ROJO_DEL_DIA';
const TIPOS_DE_ACOMPANAMIENTO: readonly string[] = [TIPO_ACOMPANAMIENTO, TIPO_ROJO_DEL_DIA];

const bandejaSchema = z
  .object({
    items: z.array(
      z
        .object({
          id: z.number(),
          type: z.string(),
          title: z.string(),
          body: z.string(),
          createdAt: z.string(),
          readAt: z.string().nullable(),
          /** `/mentor/groups/{grupo}/learners/{alumno}` cuando es un aviso de acompañamiento. */
          route: z.string().nullable(),
        })
        .passthrough(),
    ),
  })
  .passthrough();

export type AvisoApi = z.infer<typeof bandejaSchema>['items'][number];

/** La ficha de un alumno: `/mentor/groups/{grupoId}/learners/{alumnoId}` (RF-25). */
export interface DestinoDeAlumno {
  tipo: 'alumno';
  grupoId: string;
  alumnoId: string;
}

/**
 * El semáforo propio: `/semaforo`, la ruta del aviso del sábado «Tu semana ya cerró: mira tu
 * semáforo» (`SemanaDelSemaforoCerradaEvent.rutaApp()`, contrato del semáforo §1.2 y §4.5). No lleva
 * identificadores: es siempre el de quien recibe el aviso.
 */
export interface DestinoDelSemaforo {
  tipo: 'semaforo';
}

/**
 * El semáforo de un grupo, para su mentor: `/mentor/groups/{grupoId}/semaforo`, la ruta del
 * resumen del sábado «Grupo Fénix cerró la semana…» (`ResumenSemanalDelGrupoEvent.rutaApp()`,
 * contrato §1.2 y §4.5). Abre «Mi grupo» en la sección del semáforo.
 */
export interface DestinoDelSemaforoDeGrupo {
  tipo: 'semaforoGrupo';
  grupoId: string;
}

/**
 * El resumen por grupos: `/semaforo/grupos`, la ruta del resumen general del sábado para el líder
 * de mentores, administración y alquimista (`ResumenSemanalGeneralEvent.rutaApp()`, §1.2 y §4.5).
 * No lleva identificadores ni nombres: cada rol abre SU vista.
 */
export interface DestinoDelSemaforoPorGrupos {
  tipo: 'semaforoGrupos';
}

/**
 * El detalle de un evento: `/eventos/{eventoId}`, la ruta del recordatorio de evento del servidor
 * (`RECORDATORIO_EVENTO`, D-182) y de la alarma local que programa «Voy» (26/09, E-5 y E-7). Abre
 * Comunidad → Eventos con ese evento. Si el evento ya no existe o no es para esta persona, el
 * servidor lo dice al pedirlo (404/403) y la pantalla lo muestra.
 */
export interface DestinoDelEvento {
  tipo: 'evento';
  eventoId: string;
}

/**
 * Un hábito: `/habitos/{habitoId}?dimension={BODY|MIND|CONSCIENCE|SPIRIT}` (D-218, 2026-09-28), la ruta
 * del aviso de hábito del servidor (`AvisoHabitoNotificationListener`, respaldo de D-217) y de la
 * alarma local del recordatorio. Abre Training con la dimensión de ese hábito. `dimension` es `null`
 * si no vino o no se conoce: Training la busca entre sus hábitos por el id.
 */
export interface DestinoDelHabito {
  tipo: 'habito';
  habitoId: string;
  dimension: DimensionDeTraining | null;
  /** Spec 062: la alarma apagada deslizando (`&registrar=1`) va directo al registro, no a la hoja. */
  registrar?: boolean;
}

/** Spec 062: `/entrenar`, la alarma de varios hábitos a la misma hora. */
export interface DestinoDeEntrenar {
  tipo: 'entrenar';
}

/**
 * Una acción de objetivo: `/objetivos/{YYYY-MM-DD}?eje={CUERPO|TRABAJO|RELACIONES}` (D-218), la ruta
 * de la alarma local de cada acción con hora. Abre Plan → Objetivos en el eje de la acción.
 */
export interface DestinoDelObjetivo {
  tipo: 'objetivo';
  fecha: string;
  eje: EjeObjetivo | null;
  /** Spec 059 FR-015: el toque de una fila del widget (`&completar=1`) abre la hoja «Marcar como hecha» de la acción de hoy de ese eje. */
  completar?: boolean;
  /** Spec 062: cuál de las acciones (`&accion=`). Sin ella, la primera pendiente del eje. */
  accionId?: string;
}

/**
 * La Caja Renaser del aprendiz: `/caja` (D-219, 2026-09-28), la ruta de los avisos de su caja («Tu caja
 * va en camino», «¿Ya te llegó?»). Abre Yo → «Tu Caja Renaser». Sin identificadores: es siempre la suya.
 */
export interface DestinoDeMiCaja {
  tipo: 'caja';
}

/**
 * Mi Radar: `/mi-radar` (spec 012, 2026-10-29), la ruta del aviso de cada hora elegida y de la invitación del día 8. Abre
 * Yo → Mi Radar; si la hora en curso es una de las elegidas y no tiene registro, además el formulario. Lo programa el
 * teléfono (`recordatoriosDeRadar`), no el servidor. Sin identificadores: es siempre el suyo.
 */
export interface DestinoDeMiRadar {
  tipo: 'miRadar';
}

/**
 * Mi ingreso: `/mi-ingreso` (spec 032, 2026-11-01), la ruta del recordatorio de pago de cada cuota pendiente. Abre Yo → «Mi ingreso». Lo programa
 * el teléfono (`alarmasDePagos`), no el servidor. Sin identificadores: es siempre el suyo.
 */
export interface DestinoDeMiIngreso {
  tipo: 'miIngreso';
}

/**
 * La caja de un aprendiz, para Administración: `/admin/caja/{aprendizId}` (D-219), la ruta de los
 * avisos al Admin («X está lista para su Caja», la caja enviada hace 5 días sin confirmar). Abre
 * Administración → Caja Renaser en esa caja. Quien no administra no abre nada: el servidor autoriza.
 */
export interface DestinoDeCajaAdmin {
  tipo: 'cajaAdmin';
  aprendizId: string;
}

/**
 * Un chat: `/chat/{conversacionId}` (D-221, 2026-09-29), la ruta del aviso de un mensaje nuevo
 * (`MENSAJE_CHAT`). Abre Comunidad → Tribu en esa conversación. Que la ruta llegue no autoriza nada:
 * si la persona ya no participa, el servidor responde 403 al pedir los mensajes.
 */
export interface DestinoDelChat {
  tipo: 'chat';
  conversacionId: string;
  /**
   * Spec 024: la formación del chat (`/chat/{id}?formacion=DIPLOMADO`). El servidor solo la pone cuando NO es la Escuela, así que
   * su ausencia significa «la Escuela». Solo la usa el personal con varias formaciones (para cambiar a la del chat antes de abrirlo);
   * para las demás cuentas se ignora. Ausente (no `null`) cuando la ruta no la trae.
   */
  formacion?: string;
  /** Spec 024: la línea que Comunidad dice al abrir el chat si hubo que cambiar de formación («Cambiamos a Diplomado Renaser.»). */
  aviso?: string;
}

/**
 * «Tu análisis está listo» (spec 031): `/plan/80-20?periodo=SEMANA|MES&inicio=…`. Abre Plan con la hoja «Tu 80/20» en esa vista. El
 * `inicio` no se usa para abrir: la hoja arranca en el periodo en curso y el análisis nuevo está a una flecha. Que la ruta llegue no
 * autoriza nada: el servidor lee solo a quien pregunta.
 */
export interface DestinoDelOchentaVeinte {
  tipo: 'ochentaVeinte';
  periodo: 'SEMANA' | 'MES';
}

/**
 * Destino de un aviso, extraído de su ruta. `null` si la ruta no tiene una forma que esta versión
 * de la app sepa abrir — entonces el toque solo abre la app, que es lo que el contrato espera de
 * una app instalada ante una ruta nueva (§4.5).
 */
export type DestinoDeAviso =
  | DestinoDeAlumno
  | DestinoDelSemaforo
  | DestinoDelSemaforoDeGrupo
  | DestinoDelSemaforoPorGrupos
  | DestinoDelEvento
  | DestinoDelHabito
  | DestinoDeEntrenar
  | DestinoDelObjetivo
  | DestinoDeMiCaja
  | DestinoDeMiRadar
  | DestinoDeMiIngreso
  | DestinoDeCajaAdmin
  | DestinoDelChat
  | DestinoDelOchentaVeinte;

export async function obtenerAvisosDeAcompanamiento(): Promise<AvisoApi[]> {
  const bandeja = validarRespuesta<z.infer<typeof bandejaSchema>>(
    bandejaSchema,
    await apiFetch<unknown>('/api/v1/notifications'),
    'GET /api/v1/notifications',
  );
  return bandeja.items.filter(n => TIPOS_DE_ACOMPANAMIENTO.includes(n.type));
}

export async function marcarAvisoLeido(id: number): Promise<void> {
  await apiFetch<unknown>(`/api/v1/notifications/${id}/read`, { method: 'PUT', deFondo: true });
}

const RUTA_DE_ALUMNO = /^\/mentor\/groups\/([^/]+)\/learners\/([^/]+)$/;
/** Exacta: `/semaforo/grupos` es otra pantalla (la del líder y la de administración). */
const RUTA_DEL_SEMAFORO = /^\/semaforo\/?$/;
/** Con la barra final tolerada, igual que `/semaforo`. */
const RUTA_DEL_SEMAFORO_DE_GRUPO = /^\/mentor\/groups\/([^/]+)\/semaforo\/?$/;
const RUTA_DEL_SEMAFORO_POR_GRUPOS = /^\/semaforo\/grupos\/?$/;
const RUTA_DEL_EVENTO = /^\/eventos\/([^/]+)\/?$/;
/** El `?` separa la consulta: un id de hábito no lo lleva nunca (es un UUID, o va codificado). */
/** Spec 062: varios hábitos a la misma hora; al apagar su pantalla se abre Entrenar. */
const RUTA_DE_ENTRENAR = /^\/entrenar\/?$/;
const RUTA_DEL_HABITO = /^\/habitos\/([^/?]+)\/?(?:\?(.*))?$/;
const RUTA_DEL_OBJETIVO = /^\/objetivos\/(\d{4}-\d{2}-\d{2})\/?(?:\?(.*))?$/;
/** Con la barra final tolerada, como `/semaforo`. */
const RUTA_DE_MI_CAJA = /^\/caja\/?$/;
/** Spec 012: Mi Radar. Con la barra final tolerada. */
const RUTA_DE_MI_RADAR = /^\/mi-radar\/?$/;
/** Spec 032: Mi ingreso (el aviso de pago). Con la barra final tolerada. */
const RUTA_DE_MI_INGRESO = /^\/mi-ingreso\/?$/;
const RUTA_DE_LA_CAJA_ADMIN = /^\/admin\/caja\/([^/?]+)\/?$/;
/** D-221: el chat de un aviso de mensaje. Con la barra final tolerada; desde la spec 024 puede traer `?formacion=…`. */
const RUTA_DEL_CHAT = /^\/chat\/([^/?]+)\/?(?:\?(.*))?$/;
/** Spec 031: el aviso de «tu análisis está listo»: Plan → Tu 80/20, en la semana o el mes. */
const RUTA_DEL_OCHENTA_VEINTE = /^\/plan\/80-20\/?(?:\?(.*))?$/;
/** Un código de formación tal como lo manda el servidor (`DIPLOMADO`, `CERTIFICACION`); cualquier otra cosa se ignora. */
const CODIGO_DE_FORMACION = /^[A-Z][A-Z0-9_]{1,31}$/;

/**
 * Saca el destino de la ruta de un aviso: la ficha de un alumno
 * (`/mentor/groups/{grupoId}/learners/{alumnoId}`, `AvisoDeAcompanamientoEvent.rutaApp()`), el
 * semáforo propio (`/semaforo`), el semáforo de un grupo (`/mentor/groups/{grupoId}/semaforo`) o el
 * resumen por grupos (`/semaforo/grupos`).
 *
 * Está acá y no en cada quien la necesita porque hay DOS caminos hacia la misma pantalla: la
 * bandeja dentro de la app y el toque sobre un push del sistema. Con una copia de la expresión
 * en cada lado, el día que el backend cambie la ruta uno de los dos deja de abrir y nadie se
 * entera — el que falla es justo el que casi nunca se prueba a mano.
 *
 * Se parsea en vez de confiar: un aviso viejo puede apuntar a un grupo que el mentor ya no
 * acompaña. Que la ruta exista no autoriza nada — al abrirla, el servidor revalida y devuelve
 * 403 si corresponde. Acá solo se decide si hay adónde ir.
 *
 * Acepta `unknown` porque desde el push llega el `data` crudo de una notificación, que no pasó
 * por Zod. `decodeURIComponent` puede lanzar con un `%` suelto, y un identificador vacío pasaría
 * la expresión y produciría una URL con `//` que el servidor no sabría interpretar.
 */
export function destinoDeRuta(ruta: unknown): DestinoDeAviso | null {
  if (typeof ruta !== 'string') return null;
  if (RUTA_DEL_SEMAFORO.test(ruta)) return { tipo: 'semaforo' };
  if (RUTA_DEL_SEMAFORO_POR_GRUPOS.test(ruta)) return { tipo: 'semaforoGrupos' };
  if (RUTA_DE_MI_CAJA.test(ruta)) return { tipo: 'caja' };
  if (RUTA_DE_MI_RADAR.test(ruta)) return { tipo: 'miRadar' };
  if (RUTA_DE_MI_INGRESO.test(ruta)) return { tipo: 'miIngreso' };
  const delOchentaVeinte = RUTA_DEL_OCHENTA_VEINTE.exec(ruta);
  if (delOchentaVeinte) {
    return { tipo: 'ochentaVeinte', periodo: parametro(delOchentaVeinte[1], 'periodo') === 'MES' ? 'MES' : 'SEMANA' };
  }
  const deLaCaja = RUTA_DE_LA_CAJA_ADMIN.exec(ruta);
  if (deLaCaja) {
    const aprendizId = decodificar(deLaCaja[1]);
    return aprendizId ? { tipo: 'cajaAdmin', aprendizId } : null;
  }
  const delChat = RUTA_DEL_CHAT.exec(ruta);
  if (delChat) {
    const conversacionId = decodificar(delChat[1]);
    if (!conversacionId) return null;
    const formacion = parametro(delChat[2], 'formacion')?.trim().toUpperCase();
    return formacion && CODIGO_DE_FORMACION.test(formacion)
      ? { tipo: 'chat', conversacionId, formacion }
      : { tipo: 'chat', conversacionId };
  }
  const delEvento = RUTA_DEL_EVENTO.exec(ruta);
  if (delEvento) {
    const eventoId = decodificar(delEvento[1]);
    return eventoId ? { tipo: 'evento', eventoId } : null;
  }
  if (RUTA_DE_ENTRENAR.test(ruta)) return { tipo: 'entrenar' };
  const delHabito = RUTA_DEL_HABITO.exec(ruta);
  if (delHabito) {
    const habitoId = decodificar(delHabito[1]);
    if (!habitoId) return null;
    const delAviso = { tipo: 'habito' as const, habitoId, dimension: dimensionDeCategoria(parametro(delHabito[2], 'dimension')) };
    return parametro(delHabito[2], 'registrar') === '1' ? { ...delAviso, registrar: true } : delAviso;
  }
  const delObjetivo = RUTA_DEL_OBJETIVO.exec(ruta);
  if (delObjetivo) {
    const eje = parametro(delObjetivo[2], 'eje');
    const base = { tipo: 'objetivo' as const, fecha: delObjetivo[1], eje: EJES.find(e => e === eje) ?? null };
    if (parametro(delObjetivo[2], 'completar') !== '1') return base;
    const accionId = parametro(delObjetivo[2], 'accion');
    return accionId ? { ...base, completar: true, accionId } : { ...base, completar: true };
  }
  const delGrupo = RUTA_DEL_SEMAFORO_DE_GRUPO.exec(ruta);
  if (delGrupo) {
    const grupoId = decodificar(delGrupo[1]);
    return grupoId ? { tipo: 'semaforoGrupo', grupoId } : null;
  }
  const partes = RUTA_DE_ALUMNO.exec(ruta);
  if (!partes) return null;
  const grupoId = decodificar(partes[1]);
  const alumnoId = decodificar(partes[2]);
  return grupoId && alumnoId ? { tipo: 'alumno', grupoId, alumnoId } : null;
}

/** Un parámetro de la consulta de la ruta, decodificado, o `null`. Sin `URLSearchParams`: Hermes lo trae a medias. */
function parametro(consulta: string | undefined, nombre: string): string | null {
  if (!consulta) return null;
  for (const par of consulta.split('&')) {
    const [clave, valor] = par.split('=');
    if (clave === nombre && valor !== undefined) return decodificar(valor);
  }
  return null;
}

/** Un tramo de la ruta, decodificado. `null` si viene vacío o con un `%` suelto (que haría lanzar). */
function decodificar(tramo: string): string | null {
  try {
    return decodeURIComponent(tramo) || null;
  } catch {
    return null;
  }
}

/**
 * El alumno al que lleva un aviso de la bandeja de acompañamiento. Solo alumnos: esa bandeja se
 * filtra por `ACOMPANAMIENTO_ALUMNO` y cada fila abre una ficha; una ruta de otra clase no abre nada.
 */
export function destinoDe(aviso: AvisoApi): DestinoDeAlumno | null {
  const destino = destinoDeRuta(aviso.route);
  return destino?.tipo === 'alumno' ? destino : null;
}
