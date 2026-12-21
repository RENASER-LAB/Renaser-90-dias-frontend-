import { fuentes } from '../../../theme/fuentes';
import { alVolverLaConexion } from '../../sinRed/estadoDeConexion';
import { useSinConexion } from '../../sinRed/useSinConexion';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Alert } from '../../../components/Alerta';
import { ConfirmacionEnLinea } from '../../../components/ConfirmacionEnLinea';
import { GoldButton } from '../../../components/GoldButton';
import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Interruptor } from '../../../components/Interruptor';
import { Presionable } from '../../../components/Presionable';
import { MicroLabel } from '../../../components/ui';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { PantallaCompleta } from '../../../components/PantallaCompleta';
import { PestanasDeTexto } from '../../../components/PestanasDeTexto';
import { OpcionDeHoja } from '../../../components/hojaDesdeAbajo/HojaDeOpciones';
import { useTheme } from '../../../theme/ThemeContext';
import { useResponsive } from '../../../theme/responsive';
import { CURVA_SALIDA } from '../../../theme/movimiento';
import { tacto } from '../../../utils/tacto';
import { ApiError, mensajeDeError } from '../../../services/http/apiClient';
import { useAuth } from '../../auth/context/AuthContext';
import * as habitsApi from '../../habits/api/habitsApi';
import { FilaDeDiasDelPlan } from '../../habits/components/FilaDeDiasDelPlan';
import { RenombrarHabitoModal } from '../../habits/components/RenombrarHabitoModal';
import type { useRenombreLocal } from '../../habits/hooks/useRenombreDeHabito';
import { RuedaHoraPicker } from '../../habits/components/RuedaHoraPicker';
import {
  combinacionALaApi,
  combinacionDeLaApi,
  COMBINACION_POR_DEFECTO,
  mismaCombinacion,
  type CombinacionDeAlarma,
} from '../../habits/notificaciones/utils/combinacionDeAlarma';
import type { SonidoDeAlarma } from '../../alarmas/sonidoDeAlarma';
import { IlustracionDeHabito } from '../../habits/components/IlustracionDeHabito';
import {
  CLAVE_QUE_SE_GUARDA,
  NOMBRE_DE_LA_ILUSTRACION,
  emblemaDeLaDimension,
  type IdDeIlustracion,
  type IlustracionDePractica,
} from '../../habits/utils/ilustracionDeHabito';
import { escucharSonido } from '../../alarmas/probarSonido';
import { SONIDOS } from '../../alarmas/sonidoDeAlarma';
import { dimensionesDeTraining, nombreDeLaDimension } from '../data/dimensiones';
import {
  estadoDeLaFila as textoDelEstado,
  horaDelAviso,
  momentoDelDia,
  vecinoDe,
  type MomentoDelDia,
} from '../utils/filaDeLaDimension';
import {
  REPETICIONES_RAPIDAS,
  errorDelNuevoHabito,
  etiquetaDeRepeticion,
  nombreCortoDelDia,
  ordenDeLaGaleria,
} from '../utils/nuevoHabito';
import { DialDeLaHora } from './DialDeLaHora';
import { esRenombrable } from '../../habits/utils/renombreDeHabito';
import { tituloEnTipoOracion, tituloParaMostrar } from '../../habits/utils/tituloEnTipoOracion';
import * as recordatorios from '../../habits/notificaciones/recordatoriosDeHabito';
import { formatearFechaLarga } from '../../programa/hooks/useArranqueDelPrograma';
import {
  aFechaIso,
  DIAS_DEL_PLAN,
  INDICE_DE_HOY,
  MOSTRAR_SEMANA_SIGUIENTE,
  NOMBRE_ISO_DEL_DIA,
  esPlanificable,
  fechasIsoDeLaSemana,
  type DiaDelPlan,
} from '../../habits/utils/semanaDelPlan';
// De `momentosDelDia` ya solo se usa el parseo de horas: los bloques del día salieron de la
// pantalla el 2026-09-08 y con ellos las etiquetas, los cortes y el "momento esperado".
import { aMinutos } from '../../habits/utils/momentosDelDia';
import type { PreferenciaHabitoApi } from '../../habits/types/habits.types';
import { categoriaDeDimension } from '../utils/dimensionDelHabito';
import type { HabitItem } from '../../../screens/TrainingScreen';
import {
  antelacionesAMostrar,
  etiquetaDeAntelacion,
} from '../../habits/utils/etiquetaDeAntelacion';
import {
  abrirPermisoDeAlarmasExactas,
  anotarQueSePidioAlarmaExacta,
  hayQuePedirAlarmaExactaAlGuardar,
  hayQueRecordarAlarmaExacta,
  LINEA_ALARMA_EXACTA_PENDIENTE,
  TEXTO_PEDIDO_ALARMA_EXACTA,
} from '../../alarmas/pedirAlarmaExacta';
import { horaDelEditor, preferenciaTrasGuardar, textoDelCambioProgramado } from '../utils/horaDelEditor';
import {
  abrirOtra,
  desplazamientoParaVerLaFila,
  moverAvisoDeOtra,
  sePuedeMover,
  type SentidoDeOtra,
} from '../utils/avisoOtra';
import {
  avisoInicialDeLosMarcados,
  avisoOrdenado,
  diasDelEditor,
  diasEnFrase,
  diasPropiosDelEditor,
  mismoAviso,
  queGuardarConAlarma,
  resumenDelAvisoDelDia,
  servidorInformaAlarmaPorDia,
  servidorInformaAvisosPorDia,
  textoDelBoton,
  type DiaDelEditor,
  type QueGuardarConAlarma,
} from '../utils/avisoDeLosDias';
import {
  alTocarUnaFila,
  combinacionResultante,
  estadosIniciales,
  estadosMostrados,
  hayCambios,
  MENSAJE_SONIDO_O_VIBRACION_EN_AVISOS,
  mensajesEnLinea,
  motivoDeAtenuacion,
  reglaIncumplidaDeLaSeleccion,
  resumenDeLaCombinacion,
  type Tocados,
} from '../utils/comoSuena';
import {
  OPCIONES_DE_ALCANCE,
  alternarDiaDeLaSemana,
  apagadoPorElPlanDeSiempre,
  cambiosDeLaSemana,
  cambiosParaApagar,
  cambiosParaVolverAlPlanDeSiempre,
  confirmacionDeLaSemana,
  diasConCambioSoloEstaSemana,
  diasDelEditorDeLaSemana,
  diasQueSePuedenMarcar,
  elServidorSabeDeLaSemana,
  hayAlgoQueGuardarEnLaSemana,
  textoDelBotonDeLaSemana,
  type AlcanceDelCambio,
} from '../utils/alcanceDeLaSemana';
import {
  diasDelMesDeLaSemana,
  fechasDeLaSemana as fechasDeUnaSemana,
  hoyDesdeLaPrimeraSemana,
  lunesDeLasSemanas,
  primeraSemanaConCambiosPropios,
  rangoCortoDeLaSemana,
  rotuloDeLaSemana,
  ultimoDiaDelPrograma,
  type CambioDeSemana,
} from '../utils/semanasDelEditor';
import { reprogramarLasAlarmasConElServidor } from '../utils/reprogramarLasAlarmas';
import { SeccionComoSuena } from './SeccionComoSuena';
import { SelectorDeSemana } from './SelectorDeSemana';

/**
 * PLANIFICAR los hábitos de una dimensión: a qué hora va cada uno, y prenderlo o apagarlo.
 *
 * ## POR QUÉ ESTA PANTALLA SE REHIZO (2026-09-07)
 *
 * La primera versión pedía marcar varios hábitos y aplicarles UNA hora a todos. Reporte del dueño
 * después de probarla con aprendices: *"se les hace difícil, no saben cómo hacerlo o se pierden y
 * no quieren hacerlo"* — y él mismo se perdía. Al revisarla, los motivos eran concretos y ninguno
 * era de redacción:
 *
 *  1. **Pedía cuatro decisiones antes de que pasara nada** (bloque, hora, días, qué hábitos), y
 *     abría con cero marcados y el botón apagado. Si no descubrías que había que tocar las filas,
 *     la pantalla no hacía nada, nunca.
 *  2. **Las 7 pastillas de días no hacían nada**: el guardado las ignoraba por completo.
 *  3. **Nadie decía el alcance real** de guardar: no era "el lunes", era todos los días en que ese
 *     hábito corre, desde mañana.
 *
 * El fondo es que "marcá varios y aplicá una hora" es un modelo de administrador. Un aprendiz
 * quiere mover UN hábito de hora. Así que la hoja tiene dos pasos y el principal es ese:
 *
 *   **Paso 1 — la lista.** Cada hábito con su icono, su hora, su bloque y su interruptor. Las
 *   pastillas de arriba filtran por bloque para encontrarlo rápido.
 *   **Paso 2 — un hábito.** Se toca una fila y se abre SU hora, ya cargada. Se guarda y se vuelve.
 *
 * Una decisión por pantalla, y en el paso 2 no hay nada que marcar: el hábito ya es el que tocaste.
 *
 * ## LAS DOS REGLAS QUE SOSTIENEN EL RESTO
 *
 * **Sin bloques del día (2026-09-08).** Esta pantalla mostraba madrugada / mañana / tarde / noche,
 * con un "✎ AJUSTAR" para mover dónde empieza cada uno, y agrupaba la lista por ellos. **El cliente
 * pidió no verlos más.** Lo que quedó: la rueda elige la hora, la lista va en orden de reloj, y el
 * único grupo aparte es el de los hábitos que todavía no tienen hora — que es un estado real, no
 * una caja horaria. Se fue también el aviso de "despertarse de tarde": nombraba un bloque que ya
 * no está en pantalla, y contradecía la libertad total de configuración que se pidió para quien
 * trabaja de noche o de madrugada.
 *
 * ## LO QUE EL BACKEND SÍ Y NO PUEDE
 *
 * Escribe con los endpoints que ya usa Plan:
 *   - hora   -> `PATCH /api/v1/habit-preferences/{id}`, preservando el `limitTime` del hábito;
 *   - estado -> `PUT` + `PATCH /api/v1/habit-unlocks/{id}` (el PUT primero: el PATCH exige que el
 *               hábito ya esté en el plan del aprendiz — D-99).
 *
 * **"Pausar solo hoy" es real y "pausar solo el jueves" no.** La pausa termina en `pausedUntil`:
 * mandar la fecha de HOY lo apaga hoy y lo devuelve mañana, que es lo que hace falta en una
 * pantalla del día. Un día suelto a futuro necesitaría un `pausadoDesde` (ver `PlanScreen`).
 *
 * **La hora puede ser distinta por día de la semana** desde V39 (`.../weekdays/{weekday}`). La fila
 * de días es el control: tocar un día pasa a editar SU hora, tocarlo de nuevo vuelve al horario
 * general, y cada pastilla muestra la hora que rige ese día. Un día en que el hábito no corre no se
 * puede tocar — eso lo decide el catálogo, no el aprendiz.
 *
 * Lo que se guarda rige **desde mañana**: el día en curso no se reacomoda (D-91), y por eso esta
 * pantalla organiza la semana y no el día de hoy.
 *
 * ## «SOLO ESTA SEMANA» (spec 028, decisión del dueño 028-1 A, 2026-10-31)
 *
 * El alcance de un cambio es «Todas las semanas» (el de siempre y el valor por defecto: nada de lo de arriba cambia) o «Solo esta
 * semana». En el segundo los siete días salen de `GET …/{habitId}/week` (el plan de siempre con lo de esta semana encima), todos los
 * días que faltan vienen marcados (y nunca puede quedar ninguno sin marcar: en este alcance «sin días» no significa «general») y guardar
 * escribe por FECHA con `PUT …/week`, SOLO lo tocado (la hora si se movió la rueda, el aviso si se tocó, «Cómo suena» si se tocó), sin tocar
 * el plan de siempre. Los días con cambio propio de la fecha llevan un punto y una línea («Cambiado solo esta semana: sáb, dom»), y
 * «Volver al plan de siempre» los devuelve. Hoy y los días pasados siguen con candado. Solo se ofrece si el servidor sabe de esto
 * (manda `dateOverrides`); tras escribir se relee la semana y las alarmas de este teléfono se ponen al día con lo que dice el servidor.
 * La lógica pura vive en `utils/alcanceDeLaSemana.ts`.
 *
 * ## LA HOJA DE SIEMPRE (rediseño de Training, 2026-10-05)
 *
 * Era una hoja hecha a mano (agarradera decorativa, borde dorado, «× CERRAR» y «← VOLVER» en
 * versalitas de 11). Ahora es `HojaDesdeAbajo` (`completa` desde la spec 011: todo el alto disponible, hasta debajo
 * de la barra de estado, en la lista y en el editor, para que la hoja no cambie de alto al entrar a un hábito): se
 * arrastra para cerrarla, la ✕ y la ‹ son de 44, y el atrás de Android vuelve un paso (la ‹) antes de cerrar. Los textos van en tipo oración a
 * 15–17 px, los emojis de hábito pasaron a íconos de línea, «Pausar…» es una hoja de opciones y los
 * avisos de éxito son una línea que se va sola (`ConfirmacionEnLinea`); los errores siguen en diálogo.
 */

interface Props {
  visible: boolean;
  /**
   * La dimensión abierta, en versales (`CUERPO`): la clave que entienden la categoría del hábito
   * nuevo y los recordatorios.
   */
  dimension: string;
  /** Cómo se lee en el título (`Cuerpo`). Sin él, la clave tal cual. */
  nombreDimension?: string;
  /** Los hábitos de esa dimensión, tal cual los tiene `TrainingScreen`. */
  habits: HabitItem[];
  onCerrar: () => void;
  /** Hubo cambios: Training recarga. Con texto, lo confirma en línea (el hábito recién creado). */
  onGuardado: (confirmacion?: string) => void;
  /**
   * **Opcional.** El renombre de las dos bebidas (D-127: Agua tibia con limón y Jugo verde): con él, el editor de esos
   * dos hábitos suma «Cambiar nombre» y la lista y el editor muestran el nombre propio. Sin él la hoja es la de siempre.
   * Es el mismo `useRenombreLocal` que usa Training; renombrar guarda en el servidor y el espejo local, y el nombre
   * nuevo se ve al instante porque `titulos` es estado del hook.
   */
  renombre?: Pick<ReturnType<typeof useRenombreLocal>, 'titulos' | 'renombrar' | 'quitarRenombre'>;
  /**
   * **Opcional.** El día del programa de la persona y cuánto dura (`/home`: 90, o 365 en el Diplomado de un año). Con ellos «Por semana»
   * deja pasar de semana hasta la última del programa; sin ellos solo se ve la primera semana.
   */
  diaPrograma?: number | null;
  duracionDias?: number | null;
}

/** Los botones de la hoja, en tipo oración y a tamaño de lectura (no las versalitas de 11 del botón). */
const TEXTO_DE_BOTON = { fontSize: 16, letterSpacing: 0 } as const;

/** La fila de «Otra» entra con un fundido corto (spec 011); con «reducir movimiento» del sistema, al instante. */
const ENTRADA_DE_OTRA = FadeIn.duration(160).easing(CURVA_SALIDA).reduceMotion(ReduceMotion.System);

/** Un hábito de catálogo: los únicos que se pueden planificar. */
type HabitoPlanificable = HabitItem & { habitoId: string };

/**
 * Las antelaciones SUGERIDAS. `[]` = sin aviso; `0` = a la hora exacta.
 *
 * > **Corregido el 2026-09-14.** Acá decía que cuatro fijas bastaban, con el argumento de que
 * > "si alguien necesita 7 minutos, no necesita 7 minutos". El dueño pidió lo contrario: que se
 * > pueda elegir la propia. Así que estas dejan de ser el límite y pasan a ser el atajo — el que
 * > las quiera usa un toque, el que necesita 45 los busca en "Otra".
 *
 * > **Corregido el 2026-09-21.** La antelación propia se ESCRIBÍA, en un campo con teclado
 * > numérico, y el teclado del sistema se abría encima tapando el propio campo: se escribía a
 * > ciegas. Ahora "Otra" despliega una rueda de 1 a 60 minutos, la misma de la hora de arriba. El
 * > rango de la rueda no recorta lo guardado — un aviso viejo de 90 minutos sigue en la fila y
 * > sigue sonando, solo que la rueda no puede volver a fabricarlo.
 *
 * Nada cambia aguas abajo: el conjunto siempre viajó como `number[]` hasta el programador de
 * alarmas, que calcula `(hora - minutos) mod 1440` y **ya aceptaba cualquier valor**.
 */
const ANTELACIONES_SUGERIDAS: readonly number[] = [30, 10];

/**
 * Los hábitos sin hora van en su propia sección, arriba de todo. No se reparten en un bloque
 * porque no están en ninguno todavía, y esconderlos abajo dejaría lo único que hay que hacer —
 * ponerles hora — en el último lugar donde se mira.
 */
/**
 * Ya no es un bloque del día: son los dos únicos grupos que quedan tras sacarlos (2026-09-08).
 * "Sin hora" es un estado real del hábito; el resto va junto, en orden de reloj.
 */

/** El orden de los grupos al agrupar por hora. */
const MOMENTOS_EN_ORDEN: readonly MomentoDelDia[] = ['Sin hora', 'Mañana', 'Tarde', 'Noche', 'En pausa'];

/** El ancho de la ilustración en una fila de la lista y en el dial del Horario (el alto sale de la proporción). */
const ANCHO_DE_LA_ILUSTRACION_DE_LA_FILA = 52;
const ANCHO_DEL_DIAL = 210;
const ANCHO_DE_LA_ILUSTRACION_DEL_DIAL = 118;

/** El borde y el aviso de un campo con error (regla §5 de `.arnes/AGENTS.md`). */
const ERROR_DE_CAMPO = '#E06A66';

const COLUMNAS_DE_LA_GALERIA = 6;
const GAP_DE_LA_GALERIA = 8;

const NOMBRE_LARGO_DEL_DIA: Readonly<Record<DiaDelPlan, string>> = {
  LUN: 'Lunes', MAR: 'Martes', 'MIÉ': 'Miércoles', JUE: 'Jueves', VIE: 'Viernes', 'SÁB': 'Sábado', DOM: 'Domingo',
};

/** ¿Los días en que corre el hábito no tienen todos la misma hora? (la fila dice «Según el día»). */
function horasDistintasPorDia(p: PreferenciaHabitoApi | undefined): boolean {
  const horas = new Set((p?.weekdays ?? []).filter(d => d.active !== false).map(d => d.triggerTime?.slice(0, 5)).filter(Boolean));
  return horas.size > 1;
}

/** Dónde arranca la jornada cuando un hábito todavía no tiene hora. Antes salía del bloque
 *  "mañana", que el aprendiz podía mover; sin bloques es un default y nada más. */
const INICIO_DE_JORNADA_MIN = 6 * 60;


function aDosDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

/** En «Solo esta semana» un día que el plan de siempre apaga se trata como un día en que el hábito no corre. */
function diasQueCorrenEstaSemana(
  corre: Record<DiaDelPlan, boolean>,
  horarios: Readonly<Record<string, DiaDelEditor>>,
): Record<DiaDelPlan, boolean> {
  return Object.fromEntries(DIAS_DEL_PLAN.map(d => [d, corre[d] && !apagadoPorElPlanDeSiempre(horarios[d])])) as Record<DiaDelPlan, boolean>;
}

function todosLosDias(): Record<DiaDelPlan, boolean> {
  return Object.fromEntries(DIAS_DEL_PLAN.map(d => [d, true])) as Record<DiaDelPlan, boolean>;
}

/**
 * Los avisos que el servidor tiene para un hábito (E-408): todos si los conoce (V81), si no el único
 * número de siempre, y nada si el recordatorio está apagado.
 */
function avisosDelServidor(p: PreferenciaHabitoApi | undefined): number[] {
  if (!p?.reminderEnabled) return [];
  if (p.reminderMinutesList && p.reminderMinutesList.length > 0) return [...p.reminderMinutesList];
  return [p.reminderMinutesBefore ?? 0];
}

export function PlanificarDimensionModal({ visible, dimension, nombreDimension, habits, onCerrar, onGuardado, renombre, diaPrograma, duracionDias }: Props) {
  const { c, t } = useTheme();
  const { horizontalPadding } = useResponsive();
  const nombre = nombreDimension ?? dimension;
  /** El hábito al que se le está eligiendo hasta cuándo pausarlo (hoja de opciones). */
  const [pausando, setPausando] = useState<HabitoPlanificable | null>(null);
  /** El hábito al que se le está cambiando el nombre (D-127), desde su editor. */
  const [renombrando, setRenombrando] = useState<HabitoPlanificable | null>(null);
  /** El nombre que se LEE: el propio si la persona puso uno; el del catálogo si no, en tipo oración (2026-10-31, `tituloParaMostrar`).
   *  Las alarmas siguen con el del catálogo, tal cual. */
  const nombreDe = (h: HabitoPlanificable): string =>
    renombre ? tituloParaMostrar({ id: h.habitoId, title: h.title }, renombre.titulos) : tituloEnTipoOracion(h.title);
  /**
   * Lo que se acaba de guardar, en una línea que se va sola (2026-10-05). Antes cada guardado abría
   * un diálogo («Horario guardado», «Listo») que había que cerrar para seguir.
   */
  const [confirmacion, setConfirmacion] = useState<{ clave: number; texto: string } | null>(null);
  const confirmar = (texto: string) => {
    tacto.logro();
    setConfirmacion({ clave: Date.now(), texto });
  };
  const { user } = useAuth();
  const claveUsuario = user?.id ?? 'anon';

  /**
   * Solo los hábitos REALES del catálogo. Las rocas de VIDA Y NEGOCIO no traen `habitoId`: no son
   * hábitos de este módulo y no hay nada que planificarles por acá.
   */
  const planificables = useMemo(
    () => habits.filter((h): h is HabitoPlanificable => Boolean(h.habitoId)),
    [habits],
  );

  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  /**
   * Qué bloque mueven los − / +. Estado propio y NO derivado de la hora: mover un corte puede
   * hacer que la hora cambie de bloque, y si los botones siguieran a la hora, a mitad de un ajuste
   * pasarían a mover OTRO corte sin que la persona hiciera nada.
   */

  /**
   * EL PASO EN QUE ESTAMOS. `null` = la lista; con hábito = su editor de hora.
   *
   * Un solo estado y no un booleano más el hábito: así no existe el estado imposible de "estamos
   * editando pero no se sabe qué".
   */
  const [habitoEnEdicion, setHabitoEnEdicion] = useState<HabitoPlanificable | null>(null);
  /**
   * Los días en que va a correr el hábito que se está creando. **Los siete por defecto**: es lo que
   * hacían todos los hábitos propios hasta el 2026-09-08, así que quien no toque nada obtiene el
   * mismo resultado de siempre. Se sacó del modal en E-137 porque el backend fijaba `TipoDia.TODOS`
   * y el selector era un campo muerto — un campo que el servidor no guarda es un bug esperando.
   * Vuelve ahora que `POST /api/v1/habits` acepta `activeWeekdays`.
   */
  const [diasNuevo, setDiasNuevo] = useState<Set<DiaDelPlan>>(new Set(DIAS_DEL_PLAN));
  /** `true` = el formulario de hábito nuevo (paso 3). */
  const [creando, setCreando] = useState(false);
  const [tituloNuevo, setTituloNuevo] = useState('');
  const [iconoNuevo, setIconoNuevo] = useState<IlustracionDePractica | null>(null);
  /** La dimensión del hábito nuevo (la abierta, mientras no se elija otra en el chip). */
  const [dimensionNueva, setDimensionNueva] = useState(dimension);
  const [hojaDeDimension, setHojaDeDimension] = useState(false);
  const [hojaDeHora, setHojaDeHora] = useState(false);
  const [hojaDeRepetir, setHojaDeRepetir] = useState(false);
  /** Lo que falta para crear el hábito: «Escribe el nombre de tu hábito.» o «Elige al menos un día.» (en línea, bajo el campo). */
  const [errorNuevo, setErrorNuevo] = useState<{ campo: 'nombre' | 'dias'; texto: string } | null>(null);
  /** Rediseño del 2026-12-21: la lista agrupa por hora (Mañana, Tarde, Noche) con el reloj de arriba. */
  const [agruparPorHora, setAgruparPorHora] = useState(false);
  /** Horario: la rueda de la hora (se abre tocando la hora grande) y el panel para sumar o quitar avisos (el «+»). */
  const [ruedaAbierta, setRuedaAbierta] = useState(false);
  const [panelDeAvisos, setPanelDeAvisos] = useState(false);
  /**
   * QUÉ DÍAS se están editando. Vacío = el horario general, que rige todos los días; con días = la
   * hora propia de ESOS días, todas las semanas (V39).
   *
   * **Sí es selección múltiple, y no contradice lo de sacarla del paso 1.** Allá se marcaban
   * HÁBITOS, que es el modelo de administrador que hacía perder a la gente. Acá son días del mismo
   * hábito, y "lunes, miércoles y viernes a las 6" es una sola decisión: obligar a repetirla tres
   * veces sería el trabajo tonto que la pantalla tiene que evitar.
   */
  const [diasEnEdicion, setDiasEnEdicion] = useState<DiaDelPlan[]>([]);
  /** La hora de cada día, tal cual la resolvió el servidor. `propio` = tiene hora propia. */
  const [horarioSemanal, setHorarioSemanal] = useState<Record<string, DiaDelEditor>>({});
  /**
   * Spec 028: el alcance del cambio. «Todas las semanas» es el de siempre; en «Solo esta semana» los siete días salen de
   * `GET …/{habitId}/week` (`horarioDeLaSemana`, el plan de siempre con lo de esta semana encima) y guardar escribe por FECHA.
   */
  const [alcance, setAlcance] = useState<AlcanceDelCambio>('siempre');
  const [horarioDeLaSemana, setHorarioDeLaSemana] = useState<Record<string, DiaDelEditor>>({});
  /** «Por semana»: el lunes (`YYYY-MM-DD`) de la semana que se ve. `null` = todavía ninguna (se usa la primera). */
  const [semanaVista, setSemanaVista] = useState<string | null>(null);
  /**
   * Las semanas ya leídas del hábito abierto, por lunes: ir y volver entre semanas no repite el pedido (una lectura por semana). Se vacía
   * al abrir otro hábito y cuando cambia el plan de siempre (lo que rige cada fecha sale de él); tras guardar una semana se vuelve a leer.
   */
  const semanasLeidas = useRef(new Map<string, Record<string, DiaDelEditor>>());
  /** La semana que se pidió por última vez: una lectura que llega tarde no pisa a la que se está viendo. */
  const semanaPedidaRef = useRef<string | null>(null);
  /**
   * El aviso GENERAL ya guardado del hábito abierto: el que usan los días sin aviso propio (spec 008). Aparte de
   * `antelaciones`, que es lo que se está editando sin días marcados y puede no estar guardado todavía.
   */
  const [avisoGeneral, setAvisoGeneral] = useState<number[]>([]);
  /**
   * Con días marcados: el aviso que la persona eligió para ellos, o `null` si no tocó nada (se muestra el que
   * tienen en común). Solo si lo tocó se guarda el aviso: «solo lo que se tocó».
   */
  const [avisoDiasTocado, setAvisoDiasTocado] = useState<number[] | null>(null);
  /**
   * «Cómo suena» (spec 009). `alarmaGeneral`: la combinación general ya guardada del hábito abierto (`null` = el
   * servidor no la informa, backend anterior: no se ofrece «Cómo suena»). `alarmaTocada`: los interruptores que la
   * persona tocó para lo que está editando (los días marcados, o el hábito entero): lo único que se guarda.
   */
  const [alarmaGeneral, setAlarmaGeneral] = useState<CombinacionDeAlarma | null>(null);
  const [alarmaTocada, setAlarmaTocada] = useState<Tocados>({});
  /** El tono de Yo → Alarmas: manda sobre «Sonido» y explica la fila de «Voz» (ver `combinacionDeAlarma`). */
  const [tonoDeYo, setTonoDeYo] = useState<SonidoDeAlarma>('sistema');
  /** El scroll de la hoja, para llevar a la vista la regla que impide guardar. */
  const desplazableRef = useRef<ScrollView>(null);
  /** Los minutos en que arrancó la rueda de la hora: moverla es lo que hace que se guarde la hora de los días. */
  const [arranqueDeLaRueda, setArranqueDeLaRueda] = useState<number | null>(null);
  /**
   * Los avisos del hábito abierto, en minutos antes. Vacío = sin aviso.
   *
   * Es un conjunto porque se puede querer más de uno — "30 min antes Y a la hora" —, y cada uno es
   * una alarma diaria propia en el teléfono.
   */
  const [antelaciones, setAntelaciones] = useState<number[]>([]);
  /** E-408: qué hábito está abierto y si la persona ya tocó sus avisos (ver `abrirHabito`). */
  const abiertoRef = useRef<string | null>(null);
  const avisosTocadosRef = useRef(false);
  /**
   * Si la fila de "Otra" («−  15 min antes  +») está abierta. Va DENTRO de lo que se desliza, justo debajo de las
   * opciones (spec 011): antes era una rueda fuera del desplazamiento que se montaba encima del contenido.
   */
  const [filaOtraAbierta, setFilaOtraAbierta] = useState(false);
  /**
   * El aviso que SUMÓ "Otra" en este hábito o estos días (`null` = todavía no sumó ninguno). Es el único que mueven «−» y
   * «+». Mientras siga marcado, volver a tocar "Otra" solo abre o cierra la fila: no suma otro.
   */
  const [minutosOtra, setMinutosOtra] = useState<number | null>(null);
  /** Cuánto se desplazó lo que se desliza y cuánto alto se ve: para llevar a la vista la fila cuando se abre. */
  const desplazamientoY = useRef(0);
  const alturaVisible = useRef(0);
  const [hora, setHora] = useState(6);
  const [minuto, setMinuto] = useState(0);
  /**
   * `RuedaHoraPicker` es no controlada: arranca donde le digan y después la maneja el dedo. Subir
   * este contador la vuelve a montar, que es la única forma de reposicionarla cuando el salto lo
   * pide la pantalla (abrir un hábito, tocar un bloque) y no el dedo.
   */
  const [semillaRueda, setSemillaRueda] = useState(0);

  const [guardando, setGuardando] = useState(false);
  /** `habitoId` -> hora que YA se guardó en esta sesión de la hoja. Es la marca de "listo". */
  const [guardados, setGuardados] = useState<Record<string, string>>({});
  const [preferencias, setPreferencias] = useState<Map<string, PreferenciaHabitoApi>>(new Map());
  const [pausados, setPausados] = useState<Set<string>>(new Set());
  /** De los pausados, los que vuelven mañana («Pausa por hoy»). */
  const [pausadosSoloHoy, setPausadosSoloHoy] = useState<Set<string>>(new Set());
  /** Hábitos con el interruptor en vuelo, para no disparar dos PATCH sobre el mismo. */
  const [enVuelo, setEnVuelo] = useState<Set<string>>(new Set());
  /**
   * `true` en cuanto UNA escritura salió bien, para que cerrar con la ✕ refresque Training igual:
   * si no, la pantalla de atrás seguiría mostrando los horarios viejos.
   */
  const [huboEscritura, setHuboEscritura] = useState(false);

  const hoyIso = aFechaIso(new Date());

  /**
   * Las semanas de «Por semana»: desde la primera (la en curso; el domingo, la que empieza) hasta la última del programa de la persona. El
   * lunes de la primera y el «hoy» salen de `semanaDelPlan`, la única cuenta de la semana que dibuja el editor; el resto es puro
   * (`semanasDelEditor`).
   */
  const lunesInicial = useMemo(() => fechasIsoDeLaSemana().LUN, [visible]);
  const hoyDelEditor = useMemo(
    () => hoyDesdeLaPrimeraSemana(lunesInicial, INDICE_DE_HOY, MOSTRAR_SEMANA_SIGUIENTE),
    [lunesInicial],
  );
  const semanasDelEditor = useMemo(
    () => lunesDeLasSemanas(lunesInicial, ultimoDiaDelPrograma(hoyDelEditor, diaPrograma, duracionDias)),
    [lunesInicial, hoyDelEditor, diaPrograma, duracionDias],
  );
  /** Hoy y los días pasados solo existen en la primera semana; las que vienen después son todas futuras. */
  const planificableEn = (lunes: string) => (dia: DiaDelPlan): boolean => (lunes === lunesInicial ? esPlanificable(dia) : true);

  // Spec 048: si la hoja quedó en error sin señal (nunca se guardaron sus horarios en este teléfono), al volver la señal se pide de
  // nuevo (solo en error: nunca pisa una edición en curso).
  const [vueltaDeLaSenal, setVueltaDeLaSenal] = useState(0);
  const sinSenal = useSinConexion();
  useEffect(() => {
    if (!visible || estado !== 'error') return;
    return alVolverLaConexion(() => setVueltaDeLaSenal(v => v + 1));
  }, [visible, estado]);

  useEffect(() => {
    if (!visible) return;
    setEstado('cargando');
    setHabitoEnEdicion(null);
    setCreando(false);
    setDimensionNueva(dimension);
    setRuedaAbierta(false);
    setPanelDeAvisos(false);
    setTituloNuevo('');
    setIconoNuevo(null);
    setGuardados({});
    setHuboEscritura(false);
    setConfirmacion(null);
    setPausando(null);
    setRenombrando(null);
    (async () => {
      try {
        const [prefs, desbloqueos] = await Promise.all([
          habitsApi.obtenerPreferencias(),
          habitsApi.obtenerPlanDesbloqueos(),
        ]);
        setPreferencias(new Map<string, PreferenciaHabitoApi>(prefs.map(p => [p.habitId, p])));
        // Una pausa VENCIDA no es una pausa: `paused` queda en true aunque `pausedUntil` ya haya
        // pasado, así que sin comparar contra hoy el interruptor mostraría apagado un hábito que
        // el generador del día ya vuelve a crear.
        setPausados(
          new Set(
            desbloqueos.items
              .filter(d => d.paused && (d.pausedUntil === null || d.pausedUntil >= hoyIso))
              .map(d => d.habitId),
          ),
        );
        setPausadosSoloHoy(new Set(desbloqueos.items.filter(d => d.paused && d.pausedUntil === hoyIso).map(d => d.habitId)));
        setEstado('listo');
      } catch (e) {
        setEstado('error');
        // Spec 048: sin señal la hoja ya lo dice en su cuerpo; el diálogo encima repetía lo mismo (E2E 09/11).
        if (!(e instanceof ApiError && e.esDeRed)) {
          Alert.alert('No pudimos cargar los horarios', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, dimension, vueltaDeLaSenal]);

  /**
   * La hora de la LISTA para un hábito: la recién guardada en esta hoja, la del backend, o la de la
   * lista de Training.
   *
   * > **Corregido 2026-09-27 (PLN-02).** Decía «La hora que rige HOY», y el editor la usaba para su
   * > «Ahora:». Con D-91 la recién guardada rige recién mañana: al reabrir el hábito decía «Ahora:
   * > 09:30» el mismo día en que todavía iba a las 09:00. Lo de hoy y lo pendiente del editor salen
   * > ahora de `horaDelEditor`; esta queda para la lista, que marca lo guardado con «✓ GUARDADO».
   */
  const horaDe = (habitoId: string, porDefecto: string) =>
    guardados[habitoId] ?? preferencias.get(habitoId)?.triggerTime?.slice(0, 5) ?? porDefecto;

  /** Minutos desde medianoche de la hora de la lista (`horaDe`). `null` = todavía no tiene hora. */
  const minutosDe = (habitoId: string, porDefecto: string): number | null =>
    aMinutos(horaDe(habitoId, porDefecto));

  const horaTexto = `${aDosDigitos(hora)}:${aDosDigitos(minuto)}`;

  const cerrar = () => (huboEscritura ? onGuardado() : onCerrar());

  /** Volver de un hábito a la lista sin guardar nada. */
  const volverALaLista = () => setHabitoEnEdicion(null);

  /**
   * Pide los siete días del hábito y los deja en pantalla: la hora de cada uno, si está apagado y, desde la
   * spec 008, su aviso. Devuelve lo leído, o `null` si no se pudo (sin horario semanal la pantalla sigue
   * sirviendo para el horario general, que es el caso de siempre) o si el servidor no trajo ningún día
   * (`soloSiHayDatos`: no se pisa lo que hay con nada).
   *
   * Si mientras tanto se abrió otro hábito, devuelve lo leído sin ponerlo en pantalla.
   */
  const cargarSemana = async (
    habitoId: string,
    general: number[],
    soloSiHayDatos = false,
  ): Promise<Record<string, DiaDelEditor> | null> => {
    try {
      const dias = await habitsApi.obtenerHorarioSemanal(habitoId);
      if (soloSiHayDatos && dias.length === 0) return null;
      const leidos = diasDelEditor(dias, general);
      if (abiertoRef.current === habitoId) setHorarioSemanal(leidos);
      return leidos;
    } catch {
      return null;
    }
  };

  /**
   * Abre el editor de UN hábito con su hora ya cargada. Ese es el camino principal.
   *
   * La rueda arranca en la hora que rige DE MAÑANA EN ADELANTE: si hay un cambio guardado que todavía
   * no rige, la de ese cambio (PLN-02). Lo que se guarda desde acá rige desde mañana, así que arrancar
   * en la de hoy y guardar sin mover la rueda deshacía el cambio.
   */
  const abrirHabito = (h: HabitoPlanificable) => {
    const minutos = aMinutos(horaDelEditor(preferencias.get(h.habitoId), h.time).arranqueDeLaRueda);
    // Sin hora todavía: se propone el comienzo de la mañana, que es donde arranca la jornada.
    const inicial = minutos ?? INICIO_DE_JORNADA_MIN;
    setHora(Math.floor(inicial / 60));
    setMinuto(inicial % 60);
    setSemillaRueda(n => n + 1);
    setRuedaAbierta(false);
    setPanelDeAvisos(false);
    setArranqueDeLaRueda(inicial);
    setDiasEnEdicion([]);
    setHorarioSemanal({});
    setAlcance('siempre');
    setSemanaVista(null);
    semanaPedidaRef.current = null;
    semanasLeidas.current.clear();
    setHorarioDeLaSemana({});
    setAvisoDiasTocado(null);
    setAlarmaTocada({});
    // La fila de "Otra" y su aviso son del hábito que se estaba mirando: abrir otro con ella abierta
    // mostraría los minutos del anterior sobre un recordatorio que todavía no terminó de cargar.
    setFilaOtraAbierta(false);
    setMinutosOtra(null);
    const previa = preferencias.get(h.habitoId);
    // E-408: lo que muestra el recordatorio sale YA de lo que dice el servidor, no de lo que quedó del
    // hábito abierto antes. Después, si el teléfono tiene sus avisos guardados, se usan esos, pero solo
    // si sigue abierto este mismo hábito y la persona todavía no tocó nada: una lectura que llega tarde
    // no puede pisar lo que se eligió (se veía «A la hora» y se guardaba sin recordatorio).
    const delServidor = avisosDelServidor(previa);
    setAntelaciones(delServidor);
    setAvisoGeneral(delServidor);
    // Spec 009: «cómo suena» de siempre del hábito, tal como lo dice el servidor (`null` si no lo informa).
    setAlarmaGeneral(combinacionDeLaApi(previa?.alarm));
    abiertoRef.current = h.habitoId;
    avisosTocadosRef.current = false;
    // Se pide DESPUÉS de abrir, no antes: el toque tiene que responder ya. Mientras llega, las
    // pastillas muestran el día sin hora, que es lo honesto.
    void cargarSemana(h.habitoId, delServidor);
    // Lo que ya se guardó por semana sale marcado (2026-11-02): si una semana por venir tiene cambios propios de este hábito, el editor abre
    // en «Por semana», en esa semana, con sus días marcados. Sin cambios propios abre en «Siempre», como siempre.
    const conCambios = primeraSemanaConCambiosPropios(previa?.dateOverrides, semanasDelEditor, hoyDelEditor);
    if (conCambios !== null) {
      setAlcance('semana');
      setSemanaVista(conCambios);
      semanaPedidaRef.current = conCambios;
      void cargarLaSemanaDelHabito(h, conCambios, { marcar: true, alFallar: 'volver-a-siempre', avisar: false, avisoDeSiempre: delServidor });
    }
    // El tono de Yo → Alarmas, para no ofrecer lo que no suena. Si no se puede leer, el de siempre.
    void Promise.resolve()
      .then(() => recordatorios.sonidoDe(claveUsuario, h.habitoId))
      .then(tono => {
        if (abiertoRef.current === h.habitoId) setTonoDeYo(tono);
      })
      .catch(() => undefined);
    void recordatorios.antelacionesDe(claveUsuario, h.habitoId).then(locales => {
      if (abiertoRef.current !== h.habitoId || avisosTocadosRef.current) return;
      if (locales.length > 0 && previa?.reminderEnabled !== false) {
        setAntelaciones(locales);
        setAvisoGeneral(locales);
      }
    });
    setHabitoEnEdicion(h);
  };

  /** Cambiar el alcance conserva la hora elegida, tanto al añadir días como al volver a todos. */
  const volverATodos = () => setDiasEnEdicion(enSemana ? marcablesDeLaSemana : []);

  const alternarDia = (dia: DiaDelPlan) => {
    tacto.seleccion();
    if (enSemana) {
      // «Solo esta semana» nunca queda sin días: sin marcados no significaría «general», significaría nada.
      setDiasEnEdicion(prev => alternarDiaDeLaSemana(prev, dia, marcablesDeLaSemana));
      return;
    }
    setDiasEnEdicion(prev => prev.includes(dia)
      ? prev.filter(d => d !== dia)
      : DIAS_DEL_PLAN.filter(d => d === dia || prev.includes(d)));
  };

  /* ------------------------------------------------------------------------------------------------
   * «Solo esta semana» (spec 028, decisión del dueño 028-1 A)
   * ---------------------------------------------------------------------------------------------- */

  /**
   * Los días que se pueden marcar en una semana: el hábito corre, la fecha no pasó (ni es hoy) y el plan de siempre no la apaga. Solo la
   * primera semana tiene hoy y días pasados; las que vienen después son todas futuras.
   */
  const marcablesEn = (h: HabitoPlanificable, lunes: string, leidos: Readonly<Record<string, DiaDelEditor>>): DiaDelPlan[] =>
    diasQueSePuedenMarcar(h.diasCatalogo ?? todosLosDias(), planificableEn(lunes), leidos);

  /**
   * Lee la semana del hábito que empieza ese lunes (el plan de siempre con lo de esa semana encima) y la deja en pantalla si es la que se
   * está viendo. Cada semana se pide una sola vez (`semanasLeidas`); `forzar` la vuelve a pedir (tras guardar). Con `marcar`, deja marcados
   * todos los días que se pueden cambiar.
   *
   * Si no se pudo leer: `alFallar` dice a dónde volver ('volver-a-siempre' al abrir «Por semana»; 'semana-anterior' al pasar de semana) y
   * `avisar` si se dice en un diálogo (al abrir solo porque ya había cambios no hace falta: se queda en «Siempre»).
   */
  const cargarLaSemanaDelHabito = async (
    h: HabitoPlanificable,
    lunes: string,
    {
      marcar,
      forzar = false,
      alFallar = 'nada',
      avisar = true,
      semanaAnterior = null,
      avisoDeSiempre = avisoGeneral,
    }: {
      marcar: boolean;
      forzar?: boolean;
      alFallar?: 'nada' | 'volver-a-siempre' | 'semana-anterior';
      avisar?: boolean;
      semanaAnterior?: string | null;
      /** El aviso de siempre del hábito, si todavía no está en el estado (al abrir el editor). */
      avisoDeSiempre?: readonly number[];
    },
  ): Promise<Record<string, DiaDelEditor> | null> => {
    const guardada = forzar ? undefined : semanasLeidas.current.get(lunes);
    if (guardada) {
      if (abiertoRef.current === h.habitoId && semanaPedidaRef.current === lunes) {
        setHorarioDeLaSemana(guardada);
        if (marcar) setDiasEnEdicion(marcablesEn(h, lunes, guardada));
      }
      return guardada;
    }
    try {
      const semana = await habitsApi.obtenerSemanaDelHabito(h.habitoId, lunes);
      if (abiertoRef.current !== h.habitoId) return null;
      const leidos = diasDelEditorDeLaSemana(semana, avisoDeSiempre);
      semanasLeidas.current.set(lunes, leidos);
      // Una lectura que llega tarde (la persona ya pasó a otra semana) queda guardada, pero no pisa lo que se ve.
      if (semanaPedidaRef.current === lunes) {
        setHorarioDeLaSemana(leidos);
        if (marcar) setDiasEnEdicion(marcablesEn(h, lunes, leidos));
      }
      return leidos;
    } catch (e) {
      if (alFallar !== 'nada' && abiertoRef.current === h.habitoId && semanaPedidaRef.current === lunes) {
        if (alFallar === 'semana-anterior' && semanaAnterior !== null) {
          semanaPedidaRef.current = semanaAnterior;
          setSemanaVista(semanaAnterior);
          const previa = semanasLeidas.current.get(semanaAnterior) ?? {};
          setHorarioDeLaSemana(previa);
          setDiasEnEdicion(marcablesEn(h, semanaAnterior, previa));
        } else {
          setAlcance('siempre');
          setSemanaVista(null);
          semanaPedidaRef.current = null;
          setHorarioDeLaSemana({});
          setDiasEnEdicion([]);
        }
        if (avisar) Alert.alert('No pudimos cargar esta semana', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
      }
      return null;
    }
  };

  /** Lo tocado en una semana no se lleva a otra: aviso, «Cómo suena», la fila de «Otra» y la rueda vuelven a donde arrancaron. */
  const soltarLoTocado = () => {
    setAvisoDiasTocado(null);
    setAlarmaTocada({});
    setFilaOtraAbierta(false);
    setMinutosOtra(null);
    if (arranqueDeLaRueda !== null && hora * 60 + minuto !== arranqueDeLaRueda) {
      setHora(Math.floor(arranqueDeLaRueda / 60));
      setMinuto(arranqueDeLaRueda % 60);
      setSemillaRueda(n => n + 1);
    }
  };

  /** Cambia entre «Siempre» y «Por semana». Lo tocado para un alcance no se lleva al otro. */
  const cambiarAlcance = (nuevo: AlcanceDelCambio) => {
    if (nuevo === alcance || !habitoEnEdicion || guardando) return;
    soltarLoTocado();
    if (nuevo === 'siempre') {
      setAlcance('siempre');
      setDiasEnEdicion([]);
      return;
    }
    /* Issue #106: «Por semana» abre en la primera semana editable QUE TENGA un cambio guardado de este hábito, para que lo guardado salga marcado (como al abrir
       el hábito, issue #95); sin ninguno, en la primera semana editable. Antes abría siempre en la primera y, al pasar de «Siempre» a «Por semana», el cambio
       guardado en otra semana no se veía. */
    const conCambios = primeraSemanaConCambiosPropios(preferencias.get(habitoEnEdicion.habitoId)?.dateOverrides, semanasDelEditor, hoyDelEditor);
    const primera = conCambios ?? semanasDelEditor[0] ?? lunesInicial;
    setAlcance('semana');
    setSemanaVista(primera);
    semanaPedidaRef.current = primera;
    setHorarioDeLaSemana(semanasLeidas.current.get(primera) ?? {});
    void cargarLaSemanaDelHabito(habitoEnEdicion, primera, { marcar: true, alFallar: 'volver-a-siempre' });
  };

  /** Pasa a otra semana (flechas o deslizando la fila): cambio instantáneo, con el tic de selección. Cada semana se lee una sola vez. */
  const cambiarDeSemana = (cambio: CambioDeSemana) => {
    if (!habitoEnEdicion || guardando || !semanaLista) return;
    const destino = semanasDelEditor[indiceDeLaSemana + (cambio === 'siguiente' ? 1 : -1)];
    if (destino === undefined) return;
    tacto.seleccion();
    soltarLoTocado();
    const desde = lunesDeLaSemana;
    const guardada = semanasLeidas.current.get(destino);
    semanaPedidaRef.current = destino;
    setSemanaVista(destino);
    setHorarioDeLaSemana(guardada ?? {});
    setDiasEnEdicion(guardada ? marcablesEn(habitoEnEdicion, destino, guardada) : []);
    if (!guardada) {
      void cargarLaSemanaDelHabito(habitoEnEdicion, destino, { marcar: true, alFallar: 'semana-anterior', semanaAnterior: desde });
    }
  };

  /* ------------------------------------------------------------------------------------------------
   * El recordatorio de cada día (spec 008, D-282)
   * ---------------------------------------------------------------------------------------------- */

  const enModoDias = diasEnEdicion.length > 0;
  /** Spec 028: ¿se está editando solo esta semana? */
  const enSemana = alcance === 'semana';
  /** Los siete días que se dibujan y se editan: los de siempre, o los de esta semana en «Solo esta semana». */
  const horariosEnEdicion = enSemana ? horarioDeLaSemana : horarioSemanal;
  /** La semana que se ve en «Por semana» (la primera mientras no se elija otra), con su lunes, sus fechas y su lugar entre las que se pueden ver. */
  const lunesDeLaSemana = semanaVista ?? semanasDelEditor[0] ?? lunesInicial;
  const fechasDeLaSemana = useMemo(() => fechasDeUnaSemana(lunesDeLaSemana), [lunesDeLaSemana]);
  const diasDelMesVista = useMemo(() => diasDelMesDeLaSemana(lunesDeLaSemana), [lunesDeLaSemana]);
  const indiceDeLaSemana = Math.max(0, semanasDelEditor.indexOf(lunesDeLaSemana));
  /** Los días que se pueden marcar en la semana que se ve (el hábito corre, no pasó, el plan de siempre no lo apaga). */
  const marcablesDeLaSemana = habitoEnEdicion ? marcablesEn(habitoEnEdicion, lunesDeLaSemana, horarioDeLaSemana) : [];
  /** La semana que se ve ya se leyó (siete días): hasta entonces la fila se ve atenuada. */
  const semanaLista = !enSemana || Object.keys(horarioDeLaSemana).length > 0;
  /**
   * ¿Se ofrece «Por semana»? Solo si el servidor sabe de esto (manda `dateOverrides`), hay un hábito abierto y todavía queda alguna semana del
   * programa por delante.
   */
  const ofreceElAlcance = habitoEnEdicion !== null
    && semanasDelEditor.length > 0
    && elServidorSabeDeLaSemana(preferencias.get(habitoEnEdicion.habitoId));
  /** Los días con cambio por semana: todos los que se pueden cambiar, y los marcados entre ellos. */
  const diasConCambioDeLaSemana = diasConCambioSoloEstaSemana(marcablesDeLaSemana, horarioDeLaSemana);
  const diasConCambioMarcados = diasConCambioDeLaSemana.filter(d => diasEnEdicion.includes(d));
  /**
   * `true` si el servidor informa el aviso de cada día (desde la spec 008). Con un backend anterior no se
   * ofrece elegirlo con días marcados y la pantalla se comporta como siempre (FR-014).
   */
  const avisoPorDiaDisponible = servidorInformaAvisosPorDia(horariosEnEdicion);
  const inicialDeLosMarcados = avisoInicialDeLosMarcados(diasEnEdicion.map(d => horariosEnEdicion[d]?.aviso ?? []));
  /** Con días de avisos distintos, y mientras no se elija uno: no se muestra ninguno elegido. */
  const avisosDistintos = enModoDias && avisoDiasTocado === null && inicialDeLosMarcados === 'distintos';
  /**
   * El aviso que muestra la sección Recordatorio: sin días, el general que se está editando; con días, lo que se
   * eligió para ellos o, si no se tocó nada, lo que tienen en común.
   */
  const avisoMostrado: number[] = enModoDias
    ? (avisoDiasTocado ?? (Array.isArray(inicialDeLosMarcados) ? inicialDeLosMarcados : []))
    : antelaciones;
  /** Un cambio de aviso: va a los días marcados si los hay, y si no al general (como siempre). */
  const cambiarAviso = (siguiente: (previo: number[]) => number[]) => {
    if (enModoDias) {
      setAvisoDiasTocado(siguiente(avisoMostrado));
      return;
    }
    avisosTocadosRef.current = true;
    setAntelaciones(siguiente);
  };
  /**
   * La fila de «Otra» se ve mientras está abierta Y el aviso que mueve sigue marcado: si se desmarca ese aviso, se
   * pasa a «Sin aviso» o se cambian los días marcados, ya no hay nada que mover y la fila no queda colgada.
   */
  const filaOtraVisible = filaOtraAbierta && minutosOtra !== null && avisoMostrado.includes(minutosOtra);
  /**
   * Al pasar de «todos los días» a días marcados (y de vuelta) el alcance del recordatorio cambia: lo que se
   * había elegido para unos días no se lleva al general, ni la fila de «Otra» abierta de uno al otro.
   */
  useEffect(() => {
    setAvisoDiasTocado(null);
    setAlarmaTocada({});
  }, [enModoDias]);
  /**
   * El aviso de «Otra» es de los días que se están editando: al cambiar cuáles están marcados (o pasar a todos los días y
   * volver) el recordatorio que se ve es otro, y el aviso que sumó «Otra» ya no es "el suyo". Cierra la fila y suelta el
   * aviso; el siguiente toque en «Otra» suma uno nuevo.
   */
  const clavePorLosDias = diasEnEdicion.join(',');
  useEffect(() => {
    setFilaOtraAbierta(false);
    setMinutosOtra(null);
  }, [clavePorLosDias]);
  /** La hora de la rueda cambió respecto de donde arrancó: lo que hace que se guarde la hora de los días. */
  const movioLaRueda = arranqueDeLaRueda !== null && hora * 60 + minuto !== arranqueDeLaRueda;

  /* ------------------------------------------------------------------------------------------------
   * Cómo suena (spec 009)
   * ---------------------------------------------------------------------------------------------- */

  /**
   * `true` si se ofrece «Cómo suena»: solo en el teléfono (en la web no hay alarmas locales) y solo si el servidor la
   * informa —la general sin días marcados; la de cada uno de los siete días con días marcados—. Contra un backend
   * anterior la hoja es la de siempre (FR-011).
   */
  const alarmaPorDiaDisponible = servidorInformaAlarmaPorDia(horariosEnEdicion);
  const comoSuenaDisponible = recordatorios.HAY_RECORDATORIOS_LOCALES && (enModoDias ? alarmaPorDiaDisponible : alarmaGeneral !== null);
  /** La combinación de siempre del hábito, para los días que no tienen la suya. */
  const generalDeComoSuena = alarmaGeneral ?? COMBINACION_POR_DEFECTO;
  /** La combinación de cada día que se está editando (o la general, sin días marcados). */
  const combinacionesEnEdicion: CombinacionDeAlarma[] = enModoDias
    ? diasEnEdicion.map(d => horariosEnEdicion[d]?.alarma ?? generalDeComoSuena)
    : [generalDeComoSuena];
  const inicialesDeComoSuena = estadosIniciales(combinacionesEnEdicion);
  const mostradosDeComoSuena = estadosMostrados(inicialesDeComoSuena, alarmaTocada);
  /**
   * Sin aviso (o el hábito apagado ese día) no hay alarma que decidir: «Cómo suena» NO se dibuja (2026-11-02, menos texto: antes se veía
   * atenuada con «Este hábito no tiene aviso / Elige un aviso en Recordatorio…»). Lo que se había tocado ahí no se guarda: no se ve.
   */
  const motivoDeAtenuarComoSuena = comoSuenaDisponible
    ? motivoDeAtenuacion({
      sinAviso: avisoMostrado.length === 0 && !avisosDistintos,
      todosApagados: enModoDias && diasEnEdicion.every(d => horariosEnEdicion[d]?.activo === false),
      conDias: enModoDias,
      cuantosDias: diasEnEdicion.length,
    })
    : null;
  /** «Cómo suena» está a la vista: se ofrece y vale lo que se toque en ella. */
  const hayComoSuena = comoSuenaDisponible && motivoDeAtenuarComoSuena === null;
  /** Se tocó algo que cambia lo que ya estaba (tocar y dejarlo como estaba no cuenta). */
  const cambioLaAlarma = hayComoSuena && hayCambios(combinacionesEnEdicion, alarmaTocada);
  const reglaDeComoSuena = hayComoSuena ? reglaIncumplidaDeLaSeleccion(combinacionesEnEdicion, alarmaTocada) : null;
  /** Los mensajes en línea de «Cómo suena», con «Avisos» donde la hoja de antes decía «Recordatorio». */
  const mensajesDelHorario = (() => {
    const m = mensajesEnLinea({ mostrados: mostradosDeComoSuena, regla: reglaDeComoSuena, tonoDeYo });
    return m.sonidoOVibracion ? { ...m, sonidoOVibracion: MENSAJE_SONIDO_O_VIBRACION_EN_AVISOS } : m;
  })();
  /** Qué se guardaría ahora con los días marcados. Sin avisos por día en el servidor, la hora, como siempre. */
  const queSeGuarda: QueGuardarConAlarma = enModoDias && avisoPorDiaDisponible
    ? queGuardarConAlarma({ movioLaRueda, cambioElAviso: avisoDiasTocado !== null, cambioLaAlarma })
    : 'hora';
  /** Sin días marcados: ¿solo se tocó «Cómo suena»? Entonces no se toca la hora ni el aviso general (ni su cupo). */
  const soloLaAlarmaGeneral = !enModoDias && cambioLaAlarma && !movioLaRueda && mismoAviso(antelaciones, avisoGeneral);
  /** Un toque en un interruptor de «Cómo suena». */
  const tocarComoSuena = (clave: Parameters<typeof alTocarUnaFila>[2]) => {
    tacto.seleccion();
    setAlarmaTocada(prev => alTocarUnaFila(inicialesDeComoSuena, prev, clave));
  };

  /**
   * El interruptor de UN hábito. Escribe en el acto y se refleja de forma optimista; si el backend
   * lo rechaza se vuelve al valor anterior, para que nunca quede mostrando algo que no se guardó.
   */
  const aplicarEstado = async (habitoId: string, activo: boolean, pausadoHasta?: string) => {
    const estabaPausado = pausados.has(habitoId);
    setPausadosSoloHoy(prev => {
      const siguiente = new Set(prev);
      if (activo || pausadoHasta === undefined) siguiente.delete(habitoId);
      else siguiente.add(habitoId);
      return siguiente;
    });
    setEnVuelo(prev => new Set(prev).add(habitoId));
    setPausados(prev => {
      const siguiente = new Set(prev);
      if (activo) siguiente.delete(habitoId);
      else siguiente.add(habitoId);
      return siguiente;
    });
    try {
      await habitsApi.agregarHabitoAlPlan(habitoId);
      await habitsApi.cambiarEstadoHabito(habitoId, activo, pausadoHasta);
      setHuboEscritura(true);
    } catch (e) {
      setPausados(prev => {
        const siguiente = new Set(prev);
        if (estabaPausado) siguiente.add(habitoId);
        else siguiente.delete(habitoId);
        return siguiente;
      });
      Alert.alert('No pudimos guardar el cambio', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
    } finally {
      setEnVuelo(prev => {
        const siguiente = new Set(prev);
        siguiente.delete(habitoId);
        return siguiente;
      });
    }
  };

  const alternarActivo = (h: HabitoPlanificable) => {
    if (enVuelo.has(h.habitoId)) return;
    if (pausados.has(h.habitoId)) {
      void aplicarEstado(h.habitoId, true);
      return;
    }
    if (h.isDeactivatable === false) {
      Alert.alert('Hábito obligatorio', 'Este hábito es parte del programa y no se puede pausar.');
      return;
    }
    // Dos plazos y nada más, porque son los dos que el backend sabe cumplir de verdad. Se eligen en
    // una hoja de opciones (2026-10-05; antes, un diálogo de tres botones). Cancelar es cerrarla.
    setPausando(h);
  };

  /**
   * El interruptor de la fila es la ALARMA del hábito (mockup de Entrenar, 2026-12-21): prendido = tiene aviso («Con alarma»; al prenderlo,
   * «A la hora»), apagado = «Sin aviso». Es lo mismo que «Avisos» del Horario, y la pausa ya no vive acá sino en el Horario («Pausar este hábito»).
   * Escribe el recordatorio con la misma hora que ya tenía (`cambiarHorario`) y rehace la alarma de este teléfono; si algo falla, se avisa
   * y el interruptor vuelve a su sitio porque el estado solo cambia al confirmarse. Un hábito sin hora abre su Horario para ponérsela.
   */
  const alternarAlarma = async (h: HabitoPlanificable) => {
    if (enVuelo.has(h.habitoId) || pausados.has(h.habitoId)) return;
    const hora = horaDe(h.habitoId, h.time);
    if (aMinutos(hora) === null) {
      abrirHabito(h);
      return;
    }
    const previa = preferencias.get(h.habitoId);
    const nuevas = avisosDelServidor(previa).length > 0 ? [] : [0];
    setEnVuelo(prev => new Set(prev).add(h.habitoId));
    try {
      const webPushPreparado = nuevas.length > 0 && recordatorios.HAY_RECORDATORIOS_WEB ? await recordatorios.prepararWebPush() : null;
      const recordatorio = {
        activo: nuevas.length > 0,
        minutosAntes: nuevas.length > 0 ? Math.max(...nuevas) : null,
        lista: nuevas.length > 0 ? nuevas : null,
      };
      await habitsApi.cambiarHorario(h.habitoId, `${hora}:00`, previa?.limitTime ?? null, recordatorio);
      const ok = recordatorios.HAY_RECORDATORIOS_WEB
        ? (nuevas.length === 0 || webPushPreparado === true)
        : await recordatorios.programar(claveUsuario, h.habitoId, h.title, hora, nuevas, {
          dimension,
          alarma: combinacionDeLaApi(previa?.alarm) ?? undefined,
        });
      setPreferencias(prev => {
        const siguiente = new Map(prev);
        const actual = prev.get(h.habitoId);
        if (actual) {
          siguiente.set(h.habitoId, {
            ...actual,
            reminderEnabled: recordatorio.activo,
            reminderMinutesBefore: recordatorio.minutosAntes,
            reminderMinutesList: recordatorio.lista,
          });
        }
        return siguiente;
      });
      setHuboEscritura(true);
      if (nuevas.length > 0 && !ok) {
        Alert.alert('Alarma guardada', `${recordatorios.HAY_RECORDATORIOS_WEB ? 'Este navegador no tiene el permiso Web Push' : 'Este teléfono no tiene permiso para avisarte'}. Habilita las notificaciones para que suene.`);
      }
    } catch (e) {
      Alert.alert('No pudimos guardar la alarma', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
    } finally {
      setEnVuelo(prev => {
        const siguiente = new Set(prev);
        siguiente.delete(h.habitoId);
        return siguiente;
      });
    }
  };

  const pausarHasta = (h: HabitoPlanificable, soloHoy: boolean) => {
    tacto.seleccion();
    setPausando(null);
    void aplicarEstado(h.habitoId, false, soloHoy ? hoyIso : undefined);
  };

  /**
   * Las alarmas de ESTE teléfono para el hábito, con lo propio de cada día (spec 008, E-640).
   *
   * Hasta la spec 008 guardar la hora de un día no tocaba la alarma del teléfono, que seguía sonando a la hora
   * general todos los días. Ahora, tras cualquier cambio de los días, las alarmas del hábito se vuelven a armar
   * con la hora y el aviso de cada uno (`dias`), a la hora general que rige (y a la del cambio que espera su
   * fecha, D-91) y con el aviso general ya guardado.
   *
   * Solo en el teléfono (en la web las manda el servidor) y solo si el servidor ya informa los avisos por día:
   * contra un backend anterior las alarmas siguen siendo diarias, como siempre. Devuelve `true` si quedaron
   * puestas, `false` si no se pudo (sin permiso de avisos) y `null` si no correspondía.
   */
  const reprogramarAlarmas = async (
    h: HabitoPlanificable,
    semana: Record<string, DiaDelEditor> | null,
    /** Spec 009: la combinación general que acaba de quedar (si no se pasa, la que tiene la pantalla). */
    alarmaDelHabito: CombinacionDeAlarma | null = alarmaGeneral,
  ): Promise<boolean | null> => {
    if (!recordatorios.HAY_RECORDATORIOS_LOCALES || !semana || !servidorInformaAvisosPorDia(semana)) return null;
    try {
      const horas = horaDelEditor(preferencias.get(h.habitoId), h.time);
      const dias = diasPropiosDelEditor(semana);
      // `undefined` y no `null` cuando el servidor no informa «cómo suena»: que el teléfono conserve la que tenía.
      const alarma = alarmaDelHabito ?? undefined;
      if (horas.programado) {
        return await recordatorios.programarConCambioDiferido(claveUsuario, h.habitoId, h.title, {
          horaDeHoy: horas.ahora,
          horaNueva: horas.programado.hora,
          desde: horas.programado.desde,
        }, avisoGeneral, { dimension, dias, alarma });
      }
      return await recordatorios.programar(claveUsuario, h.habitoId, h.title, horas.ahora, avisoGeneral, { dimension, dias, alarma });
    } catch {
      return null;
    }
  };

  /** Los días ya cambiados en el servidor: se vuelven a leer (la verdad es la suya) y las alarmas se rehacen. */
  const releerYReprogramar = async (
    h: HabitoPlanificable,
    alarmaDelHabito: CombinacionDeAlarma | null = alarmaGeneral,
  ): Promise<boolean | null> => {
    const semana = await cargarSemana(h.habitoId, avisoGeneral, true);
    return reprogramarAlarmas(h, semana ?? (servidorInformaAvisosPorDia(horarioSemanal) ? horarioSemanal : null), alarmaDelHabito);
  };

  /** «30 min antes y a la hora»: el aviso dicho en una frase. */
  const avisoEnFrase = (aviso: readonly number[]): string =>
    aviso.length === 0 ? 'sin aviso' : avisoOrdenado(aviso).map(m => etiquetaDeAntelacion(m).toLowerCase()).join(' y ');

  /**
   * Guarda lo que se tocó de UNOS días de la semana (V39, V111 para el aviso y V112 para «cómo suena») y se queda en
   * la pantalla: lo normal es configurar varios días seguidos, y volver a la lista despues de cada uno seria hacerlo
   * entrar de nuevo.
   *
   * - `'hora'`: la hora de la rueda para cada día (lo de siempre).
   * - `'aviso'`: solo el aviso; cada día conserva su hora y no se gasta cupo semanal.
   * - `'ambos'`: las dos.
   * - `'ninguno'`: ni la hora ni el aviso; solo «cómo suena» (`alarma`).
   *
   * `alarma` suma «cómo suena» a lo que se guarde: cada día recibe SU combinación (lo que ya tenía, con los
   * interruptores tocados encima) y no se gasta cupo semanal.
   */
  const guardarDias = async (h: HabitoPlanificable, dias: DiaDelPlan[], que: QueGuardarConAlarma, alarma: boolean) => {
    setGuardando(true);
    const limite = preferencias.get(h.habitoId)?.limitTime ?? null;
    const guardaHora = que === 'hora' || que === 'ambos';
    const aviso = que === 'aviso' || que === 'ambos' ? avisoMostrado : null;
    const fallidos: DiaDelPlan[] = [];
    const guardados: DiaDelPlan[] = [];
    /** Lo que quedó de «cómo suena» en cada día guardado, para reflejarlo en la pantalla. */
    const alarmaDeCadaDia: Partial<Record<DiaDelPlan, CombinacionDeAlarma>> = {};
    // En serie y no en paralelo: son escrituras sobre las mismas filas del aprendiz, y así un
    // fallo suelto queda identificado por día en vez de tumbar la tanda entera.
    for (const dia of dias) {
      try {
        if (guardaHora) {
          await habitsApi.fijarHorarioDelDia(h.habitoId, NOMBRE_ISO_DEL_DIA[dia], `${horaTexto}:00`, limite);
        }
        if (aviso) {
          await habitsApi.fijarAvisoDelDia(h.habitoId, NOMBRE_ISO_DEL_DIA[dia], aviso.length > 0, aviso);
        }
        if (alarma) {
          const nueva = combinacionResultante(horarioSemanal[dia]?.alarma ?? generalDeComoSuena, alarmaTocada);
          await habitsApi.fijarAlarmaDelDia(h.habitoId, NOMBRE_ISO_DEL_DIA[dia], nueva);
          alarmaDeCadaDia[dia] = nueva;
        }
        guardados.push(dia);
      } catch {
        fallidos.push(dia);
      }
    }
    let alarmaPuesta: boolean | null = null;
    if (guardados.length > 0) {
      setHorarioSemanal(prev => ({
        ...prev,
        ...Object.fromEntries(guardados.map(d => {
          const nueva = alarmaDeCadaDia[d];
          return [d, {
            ...prev[d],
            hora: guardaHora ? horaTexto : (prev[d]?.hora ?? null),
            propio: guardaHora ? true : (prev[d]?.propio ?? false),
            activo: guardaHora ? true : (prev[d]?.activo ?? true),
            aviso: aviso ?? prev[d]?.aviso ?? null,
            avisoPropio: aviso ? !mismoAviso(aviso, avisoGeneral) : (prev[d]?.avisoPropio ?? false),
            // El servidor deja el día heredando si la combinación es igual a la general; se relee enseguida.
            ...(nueva ? { alarma: nueva, alarmaPropia: !mismaCombinacion(nueva, generalDeComoSuena) } : {}),
          }];
        })),
      }));
      setHuboEscritura(true);
      semanasLeidas.current.clear();
      if (guardaHora) setArranqueDeLaRueda(hora * 60 + minuto);
      alarmaPuesta = await releerYReprogramar(h);
    }
    setGuardando(false);
    // Quedan marcados SOLO los que fallaron: reintentar es volver a tocar el botón. El aviso elegido se
    // conserva para ese reintento; si todo salió bien, vuelve a mostrarse el que tienen los días.
    setDiasEnEdicion(fallidos);
    if (fallidos.length === 0) {
      setAvisoDiasTocado(null);
      setAlarmaTocada({});
    }

    // Confirmar SIEMPRE, no solo cuando algo sale mal.
    //
    // > Reportado por el dueño: guardó cinco días, la pantalla no dijo nada y tuvo que ir a mirar
    // > la base para saber si había pasado algo. Guardar el horario general sí avisaba; guardar
    // > días era mudo. Un guardado silencioso se siente igual que uno que falló.
    if (fallidos.length > 0) {
      const queSeGuardo = que === 'ninguno'
        ? 'quedó con su alarma nueva'
        : que === 'aviso' ? 'quedó con el aviso nuevo' : `quedaron a las ${horaTexto}`;
      Alert.alert(
        'Se guardó a medias',
        `${guardados.join(', ') || 'Ninguno'} ${queSeGuardo}. No pudimos con ${fallidos.join(', ')}.`,
      );
      return;
    }
    const cuales = diasEnFrase(guardados);
    const sumaAlarma = alarma && que !== 'ninguno' ? ' Cómo suena también quedó guardado.' : '';
    const corto = que === 'ninguno'
      ? `Cómo suena quedó guardado los ${cuales}.`
      : que === 'aviso'
        ? (aviso && aviso.length > 0 ? `Queda con aviso ${avisoEnFrase(aviso)} los ${cuales}.` : `Queda sin aviso los ${cuales}.`) + sumaAlarma
        : que === 'ambos' && aviso
          ? `Queda a las ${horaTexto}, ${aviso.length > 0 ? `con aviso ${avisoEnFrase(aviso)}` : 'sin aviso'}, los ${cuales}, desde mañana.` + sumaAlarma
          : `Queda a las ${horaTexto} los ${cuales}, desde mañana.` + sumaAlarma;
    // El aviso nuevo se oye con la alarma del teléfono: igual que al guardar la hora general, la primera vez se
    // pide «Alarmas y recordatorios». Sin alarma puesta (sin permiso de avisos) se dice, en un diálogo: es algo
    // que hay que leer.
    // Solo «cómo suena»: el aviso que suena es el que ya estaba (la sección se atenúa sin aviso).
    const hayAviso = aviso ? aviso.length > 0 : que === 'ninguno';
    const conAviso = hayAviso && alarmaPuesta === true;
    if (hayAviso && alarmaPuesta === false) {
      Alert.alert('Aviso guardado', `${corto}\n\nEl aviso quedó guardado, pero este teléfono no tiene permiso para avisarte. Habilita las notificaciones para recibirlo.`);
      return;
    }
    if (conAviso && (await hayQuePedirAlarmaExactaAlGuardar(claveUsuario))) {
      await anotarQueSePidioAlarmaExacta(claveUsuario);
      Alert.alert('Listo', `${corto}\n\n${TEXTO_PEDIDO_ALARMA_EXACTA}`, [
        { text: 'Ahora no', style: 'cancel' },
        { text: 'Permitir', onPress: () => void abrirPermisoDeAlarmasExactas() },
      ]);
    } else if (conAviso && (await hayQueRecordarAlarmaExacta(claveUsuario))) {
      confirmar(`${corto} ${LINEA_ALARMA_EXACTA_PENDIENTE}`);
    } else {
      confirmar(corto);
    }
  };

  /** Devuelve un día al horario general: sin hora, aviso ni «cómo suena» propios. */
  const quitarDias = async (h: HabitoPlanificable, dias: DiaDelPlan[]) => {
    setGuardando(true);
    try {
      for (const dia of dias) {
        await habitsApi.quitarHorarioDelDia(h.habitoId, NOMBRE_ISO_DEL_DIA[dia]);
      }
      const general = horaDe(h.habitoId, h.time);
      setHorarioSemanal(prev => ({
        ...prev,
        ...Object.fromEntries(dias.map(d => [d, {
          hora: general || null,
          propio: false,
          activo: true,
          // Sin aviso propio el día vuelve al general (el servidor borra la fila entera).
          aviso: prev[d]?.aviso === null || prev[d]?.aviso === undefined ? null : [...avisoGeneral],
          avisoPropio: false,
          // Spec 009: el servidor borra también la combinación del día (FR-010): vuelve a la general.
          ...(prev[d]?.alarma === undefined || prev[d]?.alarma === null
            ? {}
            : { alarma: { ...generalDeComoSuena }, alarmaPropia: false }),
        }])),
      }));
      setHuboEscritura(true);
      semanasLeidas.current.clear();
      volverATodos();
      void releerYReprogramar(h);
    } catch (e) {
      Alert.alert('No pudimos quitarlo', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
    } finally {
      setGuardando(false);
    }
  };

  /**
   * "Los martes no": apaga el hábito esos días de la semana, todas las semanas (V40).
   *
   * NO le toca la hora: el día queda apagado, no sin horario, así que volver a encenderlo lo
   * devuelve a la que regía.
   */
  const apagarDias = async (h: HabitoPlanificable, dias: DiaDelPlan[]) => {
    setGuardando(true);
    try {
      for (const dia of dias) {
        await habitsApi.apagarDiaDeLaSemana(h.habitoId, NOMBRE_ISO_DEL_DIA[dia]);
      }
      setHorarioSemanal(prev => ({
        ...prev,
        ...Object.fromEntries(dias.map(d => [d, { ...prev[d], propio: true, activo: false }])),
      }));
      setHuboEscritura(true);
      semanasLeidas.current.clear();
      setDiasEnEdicion([]);
      confirmar(`No va los ${diasEnFrase(dias)}. El resto de la semana sigue igual.`);
      // Un día apagado no suena: las alarmas del teléfono se rehacen sin él.
      void releerYReprogramar(h);
    } catch (e) {
      Alert.alert(
        'No pudimos apagarlo',
        mensajeDeError(e, 'Si es un hábito obligatorio del programa, no se puede sacar.'),
      );
    } finally {
      setGuardando(false);
    }
  };

  /**
   * Prende o apaga un aviso. El conjunto se mantiene ordenado de la antelación mayor a la menor,
   * que es el orden en que los avisos llegan y también en el que el programador los recorre.
   */
  const alternarAntelacion = (minutos: number) => {
    tacto.seleccion();
    // Desmarcar el aviso que mueve la fila de «Otra» la cierra: el aviso ya no está y no hay nada que mover.
    if (filaOtraVisible && minutos === minutosOtra && avisoMostrado.includes(minutos)) setFilaOtraAbierta(false);
    cambiarAviso(prev =>
      prev.includes(minutos) ? prev.filter(x => x !== minutos) : [...prev, minutos].sort((a, b) => b - a),
    );
  };

  /** «Sin aviso» es exclusivo: vacía el conjunto y, con él, la fila de «Otra». */
  const elegirSinAviso = () => {
    tacto.seleccion();
    setFilaOtraAbierta(false);
    cambiarAviso(() => []);
  };

  /**
   * Toca «Otra» (spec 011). SUMA un aviso nuevo y lo deja marcado —los que había quedan—, y abre debajo la fila
   * «−  15 min antes  +» para ajustarlo. Arranca en 15, o en el siguiente valor libre si 15 ya está; sin ningún valor
   * libre no suma nada. Si el aviso de «Otra» ya está en este hábito o estos días y sigue marcado, solo abre o cierra la
   * fila (el aviso queda); para quitarlo se toca su pastilla, como cualquier otro.
   */
  const alternarOtra = () => {
    tacto.seleccion();
    if (minutosOtra !== null && avisoMostrado.includes(minutosOtra)) {
      setFilaOtraAbierta(!filaOtraAbierta);
      return;
    }
    const nueva = abrirOtra(avisoMostrado);
    if (nueva === null) return;
    cambiarAviso(() => nueva.avisos);
    setMinutosOtra(nueva.minutos);
    setFilaOtraAbierta(true);
  };

  /**
   * «−» o «+»: cambia SOLO el aviso de «Otra», por múltiplos de 5 entre 5 y 60 y saltando los avisos que ya existen, en su pastilla y
   * en la lista. Los demás avisos no se tocan.
   */
  const moverOtra = (sentido: SentidoDeOtra) => {
    if (minutosOtra === null || !sePuedeMover(minutosOtra, sentido, avisoMostrado)) return;
    tacto.seleccion();
    const desde = minutosOtra;
    setMinutosOtra(moverAvisoDeOtra(avisoMostrado, desde, sentido).minutos);
    cambiarAviso(prev => moverAvisoDeOtra(prev, desde, sentido).avisos);
  };

  /** Al abrirse, lleva la fila a la vista si nació debajo de lo que se ve (un teléfono bajo). */
  const alAbrirseLaFilaOtra = (evento: LayoutChangeEvent) => {
    const { y, height } = evento.nativeEvent.layout;
    const destino = desplazamientoParaVerLaFila(y, height, desplazamientoY.current, alturaVisible.current);
    if (destino !== null) desplazableRef.current?.scrollTo({ y: destino, animated: true });
  };

  /**
   * Después de cambiar la semana del hábito: se vuelve a leer lo de esta semana, las preferencias (con sus `dateOverrides`) y se ponen
   * al día las alarmas de este teléfono con lo que dice el servidor (spec 028, R5). Nunca lanza.
   */
  const refrescarTrasCambiarLaSemana = async (h: HabitoPlanificable): Promise<boolean | null> => {
    await cargarLaSemanaDelHabito(h, lunesDeLaSemana, { marcar: false, forzar: true });
    const { preferencias: leidas, alarmas } = await reprogramarLasAlarmasConElServidor(claveUsuario, {
      habitoId: h.habitoId,
      dimensionDe: () => dimension,
    });
    if (leidas) setPreferencias(new Map<string, PreferenciaHabitoApi>(leidas.map(p => [p.habitId, p])));
    return alarmas;
  };

  /** Guarda un pedido de «Solo esta semana» (todo o nada) y lo deja a la vista. Devuelve `true` si salió bien. */
  const escribirLaSemana = async (h: HabitoPlanificable, cambios: ReturnType<typeof cambiosDeLaSemana>, textoOk: string): Promise<boolean> => {
    setGuardando(true);
    try {
      await habitsApi.guardarSemanaDelHabito(h.habitoId, lunesDeLaSemana, cambios);
      setHuboEscritura(true);
      setAvisoDiasTocado(null);
      setAlarmaTocada({});
      await refrescarTrasCambiarLaSemana(h);
      confirmar(textoOk);
      return true;
    } catch (e) {
      Alert.alert(
        'No pudimos guardar esta semana',
        mensajeDeError(e, 'Si es un hábito obligatorio del programa, no se puede sacar.'),
      );
      return false;
    } finally {
      setGuardando(false);
    }
  };

  /** Guarda SOLO lo tocado de los días marcados, solo para esta semana: el plan de siempre no cambia. */
  const guardarSemana = async (h: HabitoPlanificable) => {
    const guardaHora = queSeGuarda === 'hora' || queSeGuarda === 'ambos';
    const alarmaPorDia = cambioLaAlarma
      ? Object.fromEntries(diasEnEdicion.map(d => [d, combinacionResultante(horariosEnEdicion[d]?.alarma ?? generalDeComoSuena, alarmaTocada)]))
      : null;
    const cambios = cambiosDeLaSemana({
      dias: diasEnEdicion,
      fechas: fechasDeLaSemana,
      que: queSeGuarda,
      hora: horaTexto,
      limite: preferencias.get(h.habitoId)?.limitTime ?? null,
      aviso: avisoMostrado,
      alarmaPorDia,
    });
    const ok = await escribirLaSemana(h, cambios, confirmacionDeLaSemana({
      que: queSeGuarda,
      hora: horaTexto,
      aviso: queSeGuarda === 'aviso' || queSeGuarda === 'ambos' ? avisoMostrado : null,
      dias: diasEnEdicion,
      alarma: cambioLaAlarma,
      semana: rangoCortoDeLaSemana(lunesDeLaSemana),
    }));
    if (ok && guardaHora) setArranqueDeLaRueda(hora * 60 + minuto);
  };

  /** «No hacerlo los sáb, dom» solo en la semana que se ve. */
  const apagarEstaSemana = async (h: HabitoPlanificable, dias: DiaDelPlan[]) => {
    await escribirLaSemana(h, cambiosParaApagar(dias, fechasDeLaSemana), `No va los ${diasEnFrase(dias)} de la semana ${rangoCortoDeLaSemana(lunesDeLaSemana)}.`);
  };

  /**
   * «Volver al plan de siempre» para esos días de esta semana (también vuelve a encender un día apagado solo esta semana). Si se
   * devuelven todos los días con cambio de la semana se usa el DELETE de la semana entera del hábito; si no, el `reset` de cada fecha.
   */
  const volverAlPlanDeSiempreDeLaSemana = async (h: HabitoPlanificable, dias: DiaDelPlan[]) => {
    const conCambio = diasConCambioSoloEstaSemana(marcablesDeLaSemana, horarioDeLaSemana);
    const todosLosConCambio = conCambio.length > 0 && conCambio.every(d => dias.includes(d));
    const texto = `Vuelve al plan de siempre los ${diasEnFrase(dias)} de la semana ${rangoCortoDeLaSemana(lunesDeLaSemana)}.`;
    if (!todosLosConCambio) {
      await escribirLaSemana(h, cambiosParaVolverAlPlanDeSiempre(dias, fechasDeLaSemana), texto);
      return;
    }
    setGuardando(true);
    try {
      await habitsApi.volverAlPlanDeSiempreDelHabito(h.habitoId, lunesDeLaSemana);
      setHuboEscritura(true);
      setAvisoDiasTocado(null);
      setAlarmaTocada({});
      await refrescarTrasCambiarLaSemana(h);
      confirmar(texto);
    } catch (e) {
      Alert.alert('No pudimos volver al plan de siempre', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
    } finally {
      setGuardando(false);
    }
  };

  /** Guarda la hora GENERAL del hábito —todos los días— y vuelve a la lista. */
  const guardarHora = async (h: HabitoPlanificable) => {
    setGuardando(true);
    // Spec 008: las alarmas del hábito respetan lo propio de cada día (un día con hora o aviso propio no sigue
    // el cambio general). Solo si el servidor ya informa los días; si no, diarias como siempre.
    const diasParaLasAlarmas = servidorInformaAvisosPorDia(horarioSemanal) ? diasPropiosDelEditor(horarioSemanal) : undefined;
    // Spec 009: si además se tocó «Cómo suena», se guarda primero (no gasta cupo y, si falla, no se toca nada más).
    const alarmaNueva = hayComoSuena && cambioLaAlarma ? combinacionResultante(generalDeComoSuena, alarmaTocada) : null;
    try {
      if (alarmaNueva) await habitsApi.fijarAlarmaGeneral(h.habitoId, alarmaNueva);
      // El navegador solo permite abrir el permiso Web Push dentro de una accion del usuario.
      // Se hace antes del PATCH para conservar ese gesto; el backend se actualiza igual aunque
      // la persona rechace el permiso y la alerta final lo deja claro.
      const webPushPreparado = antelaciones.length > 0 && recordatorios.HAY_RECORDATORIOS_WEB
        ? await recordatorios.prepararWebPush()
        : null;
      // El `limitTime` que ya tenía: el PATCH reemplaza los dos campos a la vez y mandar `null`
      // le borraría la hora límite a hábitos que sí vencen dentro del día.
      const previa = preferencias.get(h.habitoId);
      // Al servidor va la antelación MÁS TEMPRANA: es lo que ese campo puede representar, y la
      // que mejor describe "cuándo hay que empezar a avisar" si algún día el push sale de ahí.
      const recordatorio = {
        activo: antelaciones.length > 0,
        minutosAntes: antelaciones.length > 0 ? Math.max(...antelaciones) : null,
        // D-217: y todos, para que otro teléfono (o este reinstalado) los reconstruya.
        lista: antelaciones.length > 0 ? antelaciones : null,
      };
      const resultado = await habitsApi.cambiarHorario(
        h.habitoId,
        `${horaTexto}:00`,
        previa?.limitTime ?? null,
        recordatorio,
      );
      // Android programa la alarma en el dispositivo. Web registra la suscripción del navegador
      // y los dos avisos los envía el scheduler del backend para esta misma persona.
      const ok = recordatorios.HAY_RECORDATORIOS_WEB
        ? (antelaciones.length === 0 || webPushPreparado === true)
        : resultado.deferred && resultado.deferredEffectiveDate
          // D-217: el cambio rige desde su fecha (D-91), y la alarma también: hoy suena a la hora de
          // hoy y la nueva empieza ese día. Antes la diaria se movía en el acto y hoy sonaba a la nueva.
          ? await recordatorios.programarConCambioDiferido(claveUsuario, h.habitoId, h.title, {
            horaDeHoy: horaDelEditor(previa, h.time).ahora,
            horaNueva: horaTexto,
            desde: resultado.deferredEffectiveDate,
          }, antelaciones, { dimension, dias: diasParaLasAlarmas, alarma: (alarmaNueva ?? alarmaGeneral) ?? undefined })
          : await recordatorios.programar(claveUsuario, h.habitoId, h.title, horaTexto, antelaciones, {
            dimension,
            // E-642: la hora general cambió en el acto, así que los días sin hora propia pasan a ella (la que traían
            // resuelta del servidor es la de antes del cambio).
            dias: diasParaLasAlarmas?.map(d => (d.hora === null ? { ...d, horaResuelta: horaTexto } : d)),
            alarma: (alarmaNueva ?? alarmaGeneral) ?? undefined,
          });
      const avisoImposible = antelaciones.length > 0 && !ok;
      // El horario local se actualiza acá y no recargando todo: recargar con la hoja abierta
      // reordenaría la lista debajo del dedo. Diferido (D-91), la hora de hoy no cambia y el cambio
      // queda pendiente, como lo devolverá el servidor al reabrir la hoja (PLN-02).
      setPreferencias(prev => {
        const siguiente = new Map(prev);
        const guardada = preferenciaTrasGuardar(prev.get(h.habitoId), {
          habitoId: h.habitoId,
          titulo: h.title,
          horaDeLaTarjeta: h.time,
          horaNueva: horaTexto,
          recordatorio,
          resultado,
        });
        siguiente.set(h.habitoId, alarmaNueva ? { ...guardada, alarm: combinacionALaApi(alarmaNueva) } : guardada);
        return siguiente;
      });
      if (alarmaNueva) {
        // Los días que no tienen la suya la siguen: lo que muestra el editor al reabrir sale de acá y de la semana.
        setAlarmaGeneral(alarmaNueva);
        setAlarmaTocada({});
      }
      setGuardados(prev => ({ ...prev, [h.habitoId]: horaTexto }));
      // El aviso general ya guardado es el nuevo; los días sin aviso propio lo siguen.
      setAvisoGeneral([...antelaciones]);
      setHorarioSemanal(prev => Object.fromEntries(Object.entries(prev).map(([dia, d]) => [
        dia, d.aviso !== null && !d.avisoPropio ? { ...d, aviso: [...antelaciones] } : d,
      ])));
      setHuboEscritura(true);
      setHabitoEnEdicion(null);
      const cuando = resultado.deferredEffectiveDate
        ? `el ${formatearFechaLarga(resultado.deferredEffectiveDate)}`
        : 'mañana';
      const corto = `«${nombreDe(h)}» queda a las ${horaTexto}` + (resultado.deferred ? ` desde ${cuando}.` : '.');
      const mensaje = corto +
        (avisoImposible
          ? `\n\nEl recordatorio quedó guardado, pero ${recordatorios.HAY_RECORDATORIOS_WEB ? 'este navegador no tiene el permiso Web Push' : 'este teléfono no tiene permiso para avisarte'}. Habilita las notificaciones para recibir las dos alertas.`
          : '');
      // D-217: con el primer recordatorio, si Android no deja alarmas exactas, se pide acá mismo —una
      // sola vez— en vez de dejar que suene hasta 40 min tarde sin que nadie lo sepa.
      // Después, si sigue negado, solo una línea corta; el diálogo no vuelve a abrirse (dueño, 28/09).
      const conAviso = antelaciones.length > 0 && ok;
      if (conAviso && (await hayQuePedirAlarmaExactaAlGuardar(claveUsuario))) {
        await anotarQueSePidioAlarmaExacta(claveUsuario);
        Alert.alert('Listo', `${mensaje}\n\n${TEXTO_PEDIDO_ALARMA_EXACTA}`, [
          { text: 'Ahora no', style: 'cancel' },
          { text: 'Permitir', onPress: () => void abrirPermisoDeAlarmasExactas() },
        ]);
      } else if (avisoImposible) {
        // Sin permiso el aviso no va a sonar: eso hay que leerlo, así que va en diálogo.
        Alert.alert('Hora guardada', mensaje);
      } else if (conAviso && (await hayQueRecordarAlarmaExacta(claveUsuario))) {
        confirmar(`${corto} ${LINEA_ALARMA_EXACTA_PENDIENTE}`);
      } else {
        confirmar(corto);
      }
    } catch (e) {
      Alert.alert('No pudimos guardar la hora', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
    } finally {
      setGuardando(false);
    }
  };

  /**
   * Guarda SOLO «cómo suena» del hábito entero (sin días marcados y sin tocar la hora ni el aviso): no hay motivo para
   * volver a mandar la hora, que además podría gastar el cupo semanal. Rehace las alarmas del teléfono con la
   * combinación nueva y vuelve a la lista, como al guardar la hora.
   */
  const guardarAlarmaGeneral = async (h: HabitoPlanificable) => {
    setGuardando(true);
    try {
      const nueva = combinacionResultante(generalDeComoSuena, alarmaTocada);
      await habitsApi.fijarAlarmaGeneral(h.habitoId, nueva);
      setAlarmaGeneral(nueva);
      setAlarmaTocada({});
      setPreferencias(prev => {
        const previa = prev.get(h.habitoId);
        return previa ? new Map(prev).set(h.habitoId, { ...previa, alarm: combinacionALaApi(nueva) }) : prev;
      });
      setHuboEscritura(true);
      // Los días sin «cómo suena» propio siguen a la general: se relee la semana y se rehacen las alarmas.
      const alarmaPuesta = await releerYReprogramar(h, nueva);
      setHabitoEnEdicion(null);
      const resumen = resumenDeLaCombinacion(nueva);
      const corto = `«${nombreDe(h)}» suena así: ${resumen}.`;
      if (alarmaPuesta === false) {
        Alert.alert('Guardado', `${corto}\n\nEl teléfono no tiene permiso para avisarte. Habilita las notificaciones para que suene.`);
      } else {
        confirmar(corto);
      }
    } catch (e) {
      Alert.alert('No pudimos guardar cómo suena', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
    } finally {
      setGuardando(false);
    }
  };

  /**
   * Guarda, y nada más.
   *
   * **Sacado el 2026-09-08 junto con los bloques del día**: acá había un aviso —"despertarse de
   * tarde", "dormir de mañana"— que nombraba el bloque en el que caía la hora elegida. Con los
   * bloques fuera de la pantalla, el aviso hablaba de algo que el aprendiz ya no ve; y era además
   * lo contrario de lo que se pidió, que es **libertad total para configurar los hábitos**: quien
   * trabaja de noche duerme a las 09:00 y no tiene por qué justificarse ante un diálogo.
   */
  const intentarGuardar = (h: HabitoPlanificable) => {
    // Spec 009: sonido y vibración no pueden quedar los dos apagados. La regla ya se lee en línea bajo la fila; acá
    // solo se frena el guardado, con el «tic» de error, y se lleva a la vista (es el último bloque de la hoja).
    if (cambioLaAlarma && reglaDeComoSuena) {
      tacto.error();
      desplazableRef.current?.scrollToEnd({ animated: true });
      return;
    }
    if (enSemana) {
      if (hayAlgoQueGuardarEnLaSemana({ movioLaRueda, cambioElAviso: avisoDiasTocado !== null, cambioLaAlarma })) {
        void guardarSemana(h);
      }
      return;
    }
    if (diasEnEdicion.length > 0) {
      void guardarDias(h, diasEnEdicion, queSeGuarda, cambioLaAlarma);
      return;
    }
    if (soloLaAlarmaGeneral) {
      void guardarAlarmaGeneral(h);
      return;
    }
    void guardarHora(h);
  };

  /** Los días en que corre ESTE hábito — informativo: es el alcance del cambio. */
  const diasDe = (h: HabitoPlanificable) => h.diasCatalogo ?? todosLosDias();

  /**
   * La lista en orden de reloj, con los que todavía no tienen hora arriba de todo (lo único que hay que hacer con ellos es ponerles hora, y
   * esconderlos abajo lo dejaría en el último lugar donde se mira). Antes eran dos secciones plegables («Sin hora todavía» y «Tu día»); desde el
   * rediseño del 2026-12-21 es una sola lista, y «Agrupar por hora» (el reloj de arriba) la parte en Mañana, Tarde y Noche.
   */
  const ordenDeLaLista = (() => {
    const sinHora: HabitoPlanificable[] = [];
    const conHora: HabitoPlanificable[] = [];
    for (const h of planificables) (minutosDe(h.habitoId, h.time) === null ? sinHora : conHora).push(h);
    conHora.sort((x, y) => (minutosDe(x.habitoId, x.time) ?? 0) - (minutosDe(y.habitoId, y.time) ?? 0));
    return [...sinHora, ...conHora];
  })();

  /* Spec 023: la categoría del servidor de esta dimensión (BODY, DIPLOMADO_ESTUDIO…); en «Vida y negocio» y «Mis hábitos» no hay: ahí no se crea. */
  const categoriaDeLaDimension = categoriaDeDimension(dimension) ?? undefined;

  /**
   * Da de alta un hábito PROPIO del aprendiz, en el backend.
   *
   * > Ojo con el antecedente: el "➕ Crear Hábito" de Training arma hoy un objeto en memoria con un
   * > id inventado y anuncia que lo creó. El hábito no existe en ninguna parte y desaparece al
   * > recargar — es el mismo bug que E-137 ya corrigió en Plan llamando a este endpoint. Acá se
   * > llama de entrada.
   */
  /**
   * Prender y apagar un día del hábito que se está creando. Se puede dejar sin ninguno mientras se elige, pero **no se puede crear así**: un
   * hábito que no corre ningún día no es un hábito, es una fila que no genera nada («Elige al menos un día.»).
   */
  const alternarDiaNuevo = (dia: DiaDelPlan) => {
    tacto.seleccion();
    setDiasNuevo(prev => {
      const siguiente = new Set(prev);
      if (siguiente.has(dia)) siguiente.delete(dia);
      else siguiente.add(dia);
      return siguiente;
    });
    if (errorNuevo?.campo === 'dias') setErrorNuevo(null);
  };

  /** Abre el formulario «Nuevo hábito» en la dimensión que está abierta, con la hora en que arranca la jornada y los siete días. */
  const abrirNuevoHabito = () => {
    const inicio = INICIO_DE_JORNADA_MIN;
    setHora(Math.floor(inicio / 60));
    setMinuto(inicio % 60);
    setSemillaRueda(n => n + 1);
    setTituloNuevo('');
    setIconoNuevo(null);
    setDimensionNueva(dimension);
    setErrorNuevo(null);
    setDiasNuevo(new Set(DIAS_DEL_PLAN));
    setConfirmacion(null);
    setCreando(true);
  };

  /**
   * Da de alta un hábito PROPIO del aprendiz, en el backend.
   *
   * > Ojo con el antecedente: el "➕ Crear Hábito" de Training armaba un objeto en memoria con un id inventado y anunciaba que lo creó. El hábito
   * > no existía en ninguna parte y desaparecía al recargar — es el mismo bug que E-137 ya corrigió en Plan llamando a este endpoint. Acá se
   * > llama de entrada. Mismo endpoint y mismo cuerpo de siempre: solo cambia que la clave del ícono sale de la ilustración elegida
   * > (`CLAVE_QUE_SE_GUARDA`, una de `iconos_habito`) y la categoría, de la dimensión del chip.
   */
  const crearHabito = async () => {
    const titulo = tituloNuevo.trim();
    const falta = errorDelNuevoHabito(titulo, diasNuevo);
    if (falta) {
      setErrorNuevo(falta);
      return;
    }
    if (!categoriaDeNueva) return;
    setErrorNuevo(null);
    setGuardando(true);
    try {
      await habitsApi.crearHabitoPersonal({
        title: titulo,
        habitType: 'CHECKBOX',
        category: categoriaDeNueva,
        template: 'OTRO',
        goalLabel: null,
        iconKey: iconoNuevo ? CLAVE_QUE_SE_GUARDA[iconoNuevo] : null,
        triggerTime: `${horaTexto}:00`,
        // Un hábito propio no vence dentro del día: sin hora límite.
        limitTime: null,
        // Los siete no se mandan: omitirlo ya significa "todos" del lado del servidor, y así el
        // cuerpo dice lo mismo que decía antes cuando el aprendiz no eligió nada.
        activeWeekdays: diasNuevo.size === DIAS_DEL_PLAN.length
          ? undefined
          : DIAS_DEL_PLAN.filter(d => diasNuevo.has(d)).map(d => NOMBRE_ISO_DEL_DIA[d]),
      });
      setHuboEscritura(true);
      setCreando(false);
      setTituloNuevo('');
      setIconoNuevo(null);
      setDiasNuevo(new Set(DIAS_DEL_PLAN));
      // Acá SÍ se recarga todo: el hábito nuevo no está en `habits`, que viene de la pantalla de
      // atrás, así que la única forma de verlo es que Training vuelva a pedir su lista. La pantalla se
      // cierra y Training lo confirma en línea, arriba de la lista (2026-10-05; antes, un diálogo).
      const cuando = diasNuevo.size === DIAS_DEL_PLAN.length
        ? 'todos los días'
        : `los ${diasEnFrase(DIAS_DEL_PLAN.filter(d => diasNuevo.has(d)))}`;
      onGuardado(`Hábito creado: «${titulo}», a las ${horaTexto}, ${cuando}.`);
    } catch (e) {
      Alert.alert('No pudimos crear el hábito', mensajeDeError(e, 'Intenta de nuevo en unos segundos.'));
    } finally {
      setGuardando(false);
    }
  };

  /** Con qué se elige la ilustración de un hábito de esta lista (ver `ilustracionDeHabito`). */
  const datosDeLaIlustracion = (h: HabitoPlanificable) => ({ systemKey: h.systemKey, iconKey: h.iconKey, titulo: h.title, dimension: h.dimension });

  /**
   * Una fila de la vista de la dimensión (rediseño de Entrenar, 2026-12-21, mockup `entrenar-nuevo-habito.html`): la ilustración, el nombre
   * (con un candadito si es obligatorio), «06:00 · Con alarma» y el chevron; a la derecha, el interruptor VERDE. Tocar la fila abre su
   * Horario; el interruptor queda AL LADO de lo que lo abre, no adentro (PLN-03, e2e web del 2026-09-27: el clic del `Switch` subía hasta el
   * `Pressable` de la fila y abría también el editor).
   *
   * **El interruptor es la alarma del hábito** (prendido ⇔ «Con alarma»); en pausa queda apagado y deshabilitado. La pausa se hace desde el Horario.
   */
  const filaDeHabito = (h: HabitoPlanificable, conHoraAlLado: boolean) => {
    const horaGuardada = guardados[h.habitoId];
    const horaActual = horaDe(h.habitoId, h.time);
    const tieneHora = minutosDe(h.habitoId, h.time) !== null;
    const activo = !pausados.has(h.habitoId);
    const preferencia = preferencias.get(h.habitoId);
    const estadoDeLaFila = textoDelEstado({
      pausado: !activo,
      pausaSoloHoy: pausadosSoloHoy.has(h.habitoId),
      tieneHora,
      avisos: avisosDelServidor(preferencia).length,
      horasDistintasPorDia: horasDistintasPorDia(preferencia),
    });
    return (
      <View key={h.habitoId} style={[styles.filaHabito, { borderBottomColor: c.divider, opacity: activo ? 1 : 0.6 }]}>
        <Presionable
          onPress={() => abrirHabito(h)}
          accessibilityRole="button"
          accessibilityLabel={`${nombreDe(h)}, ${tieneHora ? `a las ${horaActual}` : 'sin hora'}${activo ? '' : ', pausado'}`}
          contenedorStyle={styles.filaHabitoAbrirArea}
          style={styles.filaHabitoAbrir}
        >
          {conHoraAlLado ? (
            <Text style={[t.small, styles.horaAlLado, { color: c.textSoft }]} numberOfLines={1}>
              {tieneHora ? horaActual : '—'}
            </Text>
          ) : null}
          <View style={styles.ilustracionDeLaFila} accessible={false} importantForAccessibility="no-hide-descendants">
            <IlustracionDeHabito habito={datosDeLaIlustracion(h)} ancho={ANCHO_DE_LA_ILUSTRACION_DE_LA_FILA} />
          </View>

          <View style={{ flex: 1, flexShrink: 1, gap: 2 }}>
            <View style={styles.filaDelTitulo}>
              <Text style={[styles.tituloDeLaFila, { color: c.textStrong, flexShrink: 1 }]} numberOfLines={2}>
                {nombreDe(h)}
              </Text>
              {h.isDeactivatable === false ? (
                <View accessible accessibilityLabel="Obligatorio del programa">
                  <Icon name="lock" size={TAMANO_ICONO.chico} color={c.tabInactive} />
                </View>
              ) : null}
            </View>
            <Text style={[t.small, { color: c.textSoft }]} numberOfLines={1}>
              {tieneHora && !conHoraAlLado ? <Text style={[styles.hora, { color: c.goldInk, fontFamily: fuentes.seminegrita }]}>{horaActual}</Text> : null}
              {tieneHora && !conHoraAlLado ? ' · ' : ''}
              {estadoDeLaFila}
              {horaGuardada ? ' · Guardado' : ''}
            </Text>
          </View>

          <Icon name="chevron" size={TAMANO_ICONO.normal} color={c.chevron} />
        </Presionable>

        {/* `Interruptor` y no el `Switch` con colores a mano (prueba en Android, 2026-10-05): en oscuro el pulgar casi desaparecía. */}
        <Interruptor
          valor={activo && avisosDelServidor(preferencia).length > 0}
          deshabilitado={enVuelo.has(h.habitoId) || !activo}
          onCambiar={() => void alternarAlarma(h)}
          etiqueta={`Alarma de ${nombreDe(h)}`}
          verde
        />
      </View>
    );
  };

  /** Las horas del hábito abierto en el paso 2: la de hoy, la del cambio pendiente (PLN-02). */
  const horasDelHabitoAbierto = habitoEnEdicion
    ? horaDelEditor(preferencias.get(habitoEnEdicion.habitoId), habitoEnEdicion.time)
    : null;

  /** Una pastilla de recordatorio: elegida = borde dorado y relleno, como antes; texto a 14. */
  const pastilla = (on: boolean) => [
    styles.pastillaAntelacion,
    { borderColor: on ? c.gold : c.border, backgroundColor: on ? c.cardBgAlt : 'transparent' },
  ];
  // 16 px: las opciones del recordatorio se leen de un vistazo, sin acercar el teléfono (spec 008).
  const textoPastilla = (on: boolean) => [t.small, styles.textoPastilla, styles.textoDeOpcion, { color: on ? c.goldInk : c.textSoft }];
  const rotulo = [t.body, styles.rotulo, { color: c.goldInk }];

  /**
   * La fila de los siete días (la misma de siempre, `FilaDeDiasDelPlan`): en «Siempre» los del plan de todas las semanas; en «Por semana» los
   * de la semana que se ve, con el número del día de ESA semana, sin candado en las que vienen y con un punto en los días que ya tienen
   * cambios propios. Con el aviso por día (spec 008) suma la campana de los días con aviso propio; un día que el plan de siempre apaga se ve
   * como un día en que el hábito no corre.
   */
  const filaDeDias = habitoEnEdicion ? (
    <FilaDeDiasDelPlan
      corre={enSemana ? diasQueCorrenEstaSemana(diasDe(habitoEnEdicion), horarioDeLaSemana) : diasDe(habitoEnEdicion)}
      horarios={horariosEnEdicion}
      enEdicion={diasEnEdicion}
      onAlternarDia={alternarDia}
      avisoDelDia={recordatorios.HAY_RECORDATORIOS && avisoPorDiaDisponible
        ? (dia => {
          const d = horariosEnEdicion[dia];
          return d && d.avisoPropio && d.activo ? resumenDelAvisoDelDia(d.aviso, avisoGeneral) : null;
        })
        : undefined}
      alarmaDelDia={recordatorios.HAY_RECORDATORIOS_LOCALES && alarmaPorDiaDisponible
        ? (dia => {
          const d = horariosEnEdicion[dia];
          return d && d.alarmaPropia && d.alarma && d.activo
            ? { largo: `Alarma propia: ${resumenDeLaCombinacion(d.alarma)}` }
            : null;
        })
        : undefined}
      marcaDelDia={enSemana
        ? (dia => (horarioDeLaSemana[dia]?.propioDeLaFecha ? { largo: 'Cambiado solo esta semana' } : null))
        : undefined}
      diasDelMes={enSemana ? diasDelMesVista : undefined}
      planificable={enSemana ? planificableEn(lunesDeLaSemana) : undefined}
      simple={!enSemana}
    />
  ) : null;

  const lineaConfirmacion = confirmacion ? (
    <ConfirmacionEnLinea key={confirmacion.clave} texto={confirmacion.texto} onTerminar={() => setConfirmacion(null)} />
  ) : null;

  const paso: 'lista' | 'habito' | 'nuevo' = creando ? 'nuevo' : habitoEnEdicion ? 'habito' : 'lista';
  const tituloDeLaPantalla = paso === 'habito' ? 'Horario' : paso === 'nuevo' ? 'Nuevo hábito' : nombre;

  /** Los hábitos de la dimensión en el orden de la lista: las ‹ › del Horario pasan de uno a otro. */
  const indiceEnLaLista = habitoEnEdicion ? ordenDeLaLista.findIndex(h => h.habitoId === habitoEnEdicion.habitoId) : -1;
  /** Lo que se tocó en el Horario abierto y todavía no se guardó: pasar a otro hábito lo perdería. */
  const hayCambiosSinGuardar = habitoEnEdicion !== null
    && (movioLaRueda || avisoDiasTocado !== null || cambioLaAlarma || !mismoAviso(antelaciones, avisoGeneral));
  const irAlVecino = (sentido: 1 | -1) => {
    const vecino = vecinoDe(ordenDeLaLista, indiceEnLaLista, sentido);
    if (!vecino) return;
    tacto.seleccion();
    if (hayCambiosSinGuardar) {
      Alert.alert('Tienes cambios sin guardar', 'Si pasas a otro hábito, se pierden.', [
        { text: 'Seguir aquí', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => abrirHabito(vecino) },
      ]);
      return;
    }
    abrirHabito(vecino);
  };

  /** Sonar el tono vigente (el de Yo → Alarmas) por el mismo canal de una alarma de verdad. */
  const escucharElTono = async () => {
    if (!(await escucharSonido(tonoDeYo))) {
      Alert.alert('No se pudo reproducir', 'Este teléfono no tiene permiso para avisarte. Actívalo en los ajustes del teléfono.');
    }
  };

  /* El formulario «Nuevo hábito». */
  const categoriaDeNueva = categoriaDeDimension(dimensionNueva);
  const nombreDeLaDimensionNueva = nombreDeLaDimension(dimensionNueva);
  const dimensionesParaCrear = dimensionesDeTraining().filter(d => categoriaDeDimension(d.key) !== null);
  const ilustracionDeLaVistaPrevia: IdDeIlustracion = iconoNuevo ?? emblemaDeLaDimension(dimensionNueva);
  const galeria = ordenDeLaGaleria(dimensionNueva);
  /** Seis columnas de celdas cuadradas iguales; la última fila queda alineada a la izquierda, sin estirarse. */
  const { width: anchoDeLaVentana } = useWindowDimensions();
  const ladoDeLaCelda = Math.floor((Math.min(anchoDeLaVentana, 560) - horizontalPadding * 2 - GAP_DE_LA_GALERIA * (COLUMNAS_DE_LA_GALERIA - 1)) / COLUMNAS_DE_LA_GALERIA);

  const pie =
    estado === 'listo' && paso === 'habito' && habitoEnEdicion ? (
      <GoldButton
        label={enSemana
          ? textoDelBotonDeLaSemana({
            guardando,
            marcados: diasEnEdicion,
            marcables: marcablesDeLaSemana,
            que: queSeGuarda,
            hora: horaTexto,
            alarma: cambioLaAlarma,
            semana: rangoCortoDeLaSemana(lunesDeLaSemana),
          })
          : textoDelBoton({
            guardando,
            dias: diasEnEdicion,
            que: soloLaAlarmaGeneral ? 'ninguno' : queSeGuarda,
            hora: horaTexto,
            alarma: cambioLaAlarma,
          })}
        onPress={() => intentarGuardar(habitoEnEdicion)}
        disabled={guardando || (enSemana && (!semanaLista || diasEnEdicion.length === 0
          || !hayAlgoQueGuardarEnLaSemana({ movioLaRueda, cambioElAviso: avisoDiasTocado !== null, cambioLaAlarma })))}
        textStyle={TEXTO_DE_BOTON}
        style={{ width: '100%' }}
      />
    ) : estado === 'listo' && paso === 'nuevo' ? (
      <GoldButton
        label={guardando ? 'Creando…' : 'Crear hábito'}
        onPress={() => void crearHabito()}
        disabled={guardando}
        textStyle={TEXTO_DE_BOTON}
        style={{ width: '100%' }}
      />
    ) : estado === 'listo' && paso === 'lista' && categoriaDeLaDimension ? (
      // Crear un hábito propio, en la dimensión que está abierta. Solo en las que son categorías de verdad: VIDA Y NEGOCIO son rocas, de otro módulo.
      <GoldButton
        label="Crear un hábito"
        onPress={abrirNuevoHabito}
        textStyle={TEXTO_DE_BOTON}
        style={{ width: '100%' }}
      />
    ) : undefined;

  const botonDeAgrupar = (
    <Presionable
      onPress={() => setAgruparPorHora(v => !v)}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityState={{ selected: agruparPorHora }}
      accessibilityLabel={agruparPorHora ? 'Ver por hábito' : 'Agrupar por hora'}
      style={styles.botonDeAgrupar}
    >
      <Icon name={agruparPorHora ? 'stack' : 'clock'} size={TAMANO_ICONO.normal} color={c.textStrong} />
    </Presionable>
  );

  /** La lista, con o sin grupos de hora. */
  const grupos: { clave: string; titulo: string | null; habitos: HabitoPlanificable[] }[] = agruparPorHora
    ? MOMENTOS_EN_ORDEN
      .map(momento => ({
        clave: momento,
        titulo: momento as string,
        habitos: ordenDeLaLista.filter(h => momentoDelDia(minutosDe(h.habitoId, h.time), pausados.has(h.habitoId)) === momento),
      }))
      .filter(g => g.habitos.length > 0)
    : [{ clave: 'todos', titulo: null, habitos: ordenDeLaLista }];

  return (
    <>
      <PantallaCompleta
        visible={visible}
        alCerrar={cerrar}
        alVolver={paso === 'nuevo' ? () => setCreando(false) : paso === 'habito' ? volverALaLista : undefined}
        variante={paso === 'nuevo' ? 'formulario' : 'serifa'}
        etiquetaVolver={paso === 'nuevo' ? 'Cerrar Nuevo hábito' : paso === 'habito' ? 'Volver a la lista' : 'Volver a Tus prácticas'}
        titulo={tituloDeLaPantalla}
        derecha={estado === 'listo' && paso === 'lista' && planificables.length > 1 ? botonDeAgrupar : undefined}
        pie={pie}
      >
        {/* Spec 048 fase 3 (FR-019): planificar hábitos y alarmas también se hace sin señal (se guarda en la cola con la hora real). */}
        {estado === 'cargando' && (
          <Text style={[t.body, styles.estadoCentrado, { color: c.textSoft }]}>Cargando horarios…</Text>
        )}

        {estado === 'error' && (
          <Text style={[t.body, styles.estadoCentrado, { color: c.textSoft }]}>
            {sinSenal
              ? 'Todavía no hay horarios guardados de esta dimensión en este teléfono. Se cargarán solos cuando vuelva la señal.'
              : 'No pudimos cargar los horarios de esta dimensión.'}
          </Text>
        )}

        {/* =================================================================== */}
        {/* PASO 1 — LA LISTA («Tu día»). Encontrar el hábito y, si hace falta,  */}
        {/* pausarlo con su interruptor.                                         */}
        {/* =================================================================== */}
        {estado === 'listo' && paso === 'lista' && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }}
            contentContainerStyle={[styles.cuerpoLista, { paddingBottom: 24, paddingHorizontal: horizontalPadding }]}
            showsVerticalScrollIndicator={false}
          >
            {lineaConfirmacion}

            {planificables.length === 0 && (
              // Vida y negocio no tiene hábitos de catálogo: sus acciones son las de los objetivos y se planifican en Plan.
              <Text style={[t.body, { color: c.textSoft, paddingVertical: 16 }]}>
                {dimension === 'VIDA Y NEGOCIO'
                  ? 'Las acciones de tus objetivos se planifican en Plan, al agendarlas.'
                  : 'Todavía no hay hábitos en esta dimensión.'}
              </Text>
            )}

            {planificables.length > 0 ? (
              <View style={[styles.encabezadoDeLaLista, { borderBottomColor: c.divider }]}>
                <Text accessibilityRole="header" style={[t.body, styles.rotulo, { color: c.textStrong }]}>
                  {agruparPorHora ? 'Por hora' : 'Tu día'}
                </Text>
                {/* Es el rótulo de la columna de interruptores de la derecha. */}
                <View style={styles.rotuloDeAlarmas} accessible={false} importantForAccessibility="no-hide-descendants">
                  <Icon name="alarmClock" size={TAMANO_ICONO.chico} color={c.goldInk} />
                  <Text style={[t.small, { color: c.goldInk, fontFamily: fuentes.seminegrita }]}>Alarmas</Text>
                </View>
              </View>
            ) : null}

            {grupos.map(g => (
              <View key={g.clave}>
                {g.titulo ? (
                  <Text accessibilityRole="header" style={[t.small, styles.tituloDelGrupo, { color: c.textSoft }]}>
                    {g.titulo}
                  </Text>
                ) : null}
                {g.habitos.map(h => filaDeHabito(h, agruparPorHora))}
              </View>
            ))}
          </ScrollView>
        )}

        {/* =================================================================== */}
        {/* PASO 2 — EL HORARIO DE UN HÁBITO. La ilustración con el dial, la hora, */}
        {/* «Siempre / Por semana», los días, los avisos y cómo suena (spec 008). */}
        {/* El botón de guardar va fijo en el pie.                               */}
        {/* =================================================================== */}
        {estado === 'listo' && paso === 'habito' && habitoEnEdicion && (
          <View style={styles.cuerpo}>
            <ScrollView
              ref={desplazableRef}
              style={styles.cuerpoDesplazable}
              contentContainerStyle={[styles.contenidoDesplazable, { paddingHorizontal: horizontalPadding }]}
              keyboardShouldPersistTaps="handled"
              // La barra queda visible mientras hay algo más abajo (el recordatorio): quien no desliza no se
              // entera de que sigue, y las personas mayores no suelen probar si la hoja se mueve.
              persistentScrollbar
              // Cuánto se ve y cuánto se desplazó, solo para llevar a la vista la fila de «Otra» al abrirla (refs, no estado).
              onLayout={(e: LayoutChangeEvent) => { alturaVisible.current = e.nativeEvent.layout.height; }}
              onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => { desplazamientoY.current = e.nativeEvent.contentOffset.y; }}
              scrollEventThrottle={32}
            >
              {/* «Cambiar nombre» (D-127): solo en Agua tibia con limón y Jugo verde. */}
              {renombre && esRenombrable(habitoEnEdicion.systemKey) && (
                <Presionable
                  onPress={() => setRenombrando(habitoEnEdicion)}
                  accessibilityRole="button"
                  accessibilityLabel={`Cambiarle el nombre a ${nombreDe(habitoEnEdicion)}`}
                  contenedorStyle={{ alignSelf: 'flex-start' }}
                  style={styles.cambiarNombre}
                >
                  <Icon name="pencil" size={18} color={c.goldInk} />
                  <Text style={[t.body, { color: c.goldInk, fontFamily: fuentes.media, fontSize: 16 }]}>
                    {renombre.titulos[habitoEnEdicion.habitoId] ? 'Cambiar o quitar el nombre' : 'Cambiar nombre'}
                  </Text>
                </Presionable>
              )}

              {lineaConfirmacion}

              {/* El cambio ya guardado que todavía no rige (D-91), con la misma frase que la tarjeta del hábito en Plan. Solo aparece cuando hay uno. */}
              {horasDelHabitoAbierto?.programado && (
                <View style={[styles.cambioProgramado, { backgroundColor: c.goldWash }]}>
                  <Icon name="clock" size={TAMANO_ICONO.chico} color={c.goldInk} />
                  <Text style={[t.body, { color: c.goldInk, fontSize: 16, lineHeight: 22, flexShrink: 1 }]}>
                    {textoDelCambioProgramado(horasDelHabitoAbierto.programado)}
                  </Text>
                </View>
              )}

              {/* La ilustración con el dial de rayas y, a los lados, ‹ › para pasar al hábito anterior o siguiente de la dimensión. */}
              <View style={styles.heroe}>
                <Presionable
                  onPress={() => irAlVecino(-1)}
                  disabled={ordenDeLaLista.length < 2}
                  accessibilityRole="button"
                  accessibilityLabel="Hábito anterior"
                  style={[styles.flechaDelHeroe, ordenDeLaLista.length < 2 && { opacity: 0.3 }]}
                >
                  <View style={{ transform: [{ rotate: '180deg' }] }}>
                    <Icon name="chevron" size={TAMANO_ICONO.normal} color={c.textSoft} />
                  </View>
                </Presionable>
                <DialDeLaHora hora={hora} minuto={minuto} lado={ANCHO_DEL_DIAL}>
                  <IlustracionDeHabito habito={datosDeLaIlustracion(habitoEnEdicion)} ancho={ANCHO_DE_LA_ILUSTRACION_DEL_DIAL} />
                </DialDeLaHora>
                <Presionable
                  onPress={() => irAlVecino(1)}
                  disabled={ordenDeLaLista.length < 2}
                  accessibilityRole="button"
                  accessibilityLabel="Hábito siguiente"
                  style={[styles.flechaDelHeroe, ordenDeLaLista.length < 2 && { opacity: 0.3 }]}
                >
                  <Icon name="chevron" size={TAMANO_ICONO.normal} color={c.textSoft} />
                </Presionable>
              </View>
              <Text accessibilityRole="header" style={[styles.nombreDelHabito, { color: c.textStrong }]} numberOfLines={2}>
                {nombreDe(habitoEnEdicion)}
              </Text>

              {/* La hora grande. Tocarla abre la rueda de siempre (`RuedaHoraPicker`) debajo; volver a tocarla la cierra. */}
              <Presionable
                onPress={() => setRuedaAbierta(v => !v)}
                accessibilityRole="button"
                accessibilityState={{ expanded: ruedaAbierta }}
                accessibilityLabel={`Hora ${horaTexto}. Toca para cambiarla`}
                contenedorStyle={{ alignSelf: 'center' }}
                style={styles.horaGrande}
              >
                <Text style={[styles.digitosDeLaHora, { color: c.textStrong }]} maxFontSizeMultiplier={1.1}>{horaTexto}</Text>
              </Presionable>
              {horasDelHabitoAbierto?.ahora && horasDelHabitoAbierto.ahora !== horaTexto ? (
                <Text style={[t.small, { color: c.textSoft, textAlign: 'center' }]}>
                  Ahora: {horasDelHabitoAbierto.ahora}
                </Text>
              ) : null}
              {ruedaAbierta ? (
                <View style={styles.bloqueDeLaHora}>
                  <RuedaHoraPicker
                    key={`rueda-${semillaRueda}`}
                    horaInicial={hora}
                    minutoInicial={minuto}
                    onCambiar={(h, m) => {
                      setHora(h);
                      setMinuto(m);
                    }}
                  />
                </View>
              ) : null}

              {/* ALCANCE (spec 028, decisión del dueño 028-1 A). «Siempre» es el de siempre y el valor por defecto; «Por semana» guarda por FECHA los
                  días que faltan de la semana que se ve, sin tocar el plan de siempre. Solo se ofrece si el servidor sabe de esto (manda `dateOverrides`).
                  Rediseño del 2026-12-21: dos textos, el elegido subrayado, no un control segmentado. */}
              {ofreceElAlcance && (
                <PestanasDeTexto
                  opciones={OPCIONES_DE_ALCANCE.map(o => ({ valor: o.valor, etiqueta: o.etiqueta, accessibilityLabel: o.accessibilityLabel }))}
                  valor={alcance}
                  onCambiar={cambiarAlcance}
                  rol="radio"
                  accessibilityLabel="Desde cuándo vale el cambio"
                />
              )}

              {enSemana ? (
                <SelectorDeSemana
                  rotulo={rotuloDeLaSemana(lunesDeLaSemana)}
                  puedeAnterior={indiceDeLaSemana > 0}
                  puedeSiguiente={indiceDeLaSemana < semanasDelEditor.length - 1}
                  alCambiar={cambiarDeSemana}
                  ocupado={!semanaLista}
                >
                  {filaDeDias}
                </SelectorDeSemana>
              ) : (
                <>
                  {/* DÍAS, tocables (V39). Tocar uno pasa a editar SU hora y su aviso; tocarlo de nuevo vuelve al horario general. Cada pastilla
                      muestra la hora que rige ese día y, si su aviso es distinto del general, la campana. */}
                  <View style={styles.filaTituloCompacta}>
                    <View style={styles.rotuloDeLosDias}>
                      <MicroLabel>
                        {diasEnEdicion.length === 0 ? 'Todos los días' : `Solo ${diasEnFrase(diasEnEdicion)}`}
                      </MicroLabel>
                    </View>
                    {diasEnEdicion.length > 0 && (
                      <Presionable
                        onPress={volverATodos}
                        accessibilityRole="button"
                        accessibilityLabel="Volver a todos los días"
                        style={styles.enlaceTodos}
                      >
                        <Icon name="arrowLeft" size={TAMANO_ICONO.chico} color={c.goldInk} />
                        <Text style={[t.small, styles.textoDelEnlace, { color: c.goldInk }]}>Todos</Text>
                      </Presionable>
                    )}
                  </View>
                  {filaDeDias}
                </>
              )}
              {enSemana && semanaLista && marcablesDeLaSemana.length === 0 && (
                <Text style={[t.body, styles.ayuda, { color: c.textSoft }]}>Sin días por cambiar esta semana.</Text>
              )}

              {(!enSemana || (semanaLista && marcablesDeLaSemana.length > 0)) && (
              <>

              {/* Apagar esos días, o volver a encenderlos. Se ofrece una cosa o la otra según cómo
                  estén los marcados: mostrar las dos sería pedir que la persona adivine cuál aplica.
                  "No hacer" es una decisión de peso: botón con borde y alto de toque cómodo
                  (regla §4 de .arnes/AGENTS.md). En un hábito OBLIGATORIO no aparece: esos se pueden mover de hora
                  pero no sacar. 2026-10-05: ⊘ y ↺ de texto pasan a íconos de línea. */}
              {diasEnEdicion.length > 0
                && habitoEnEdicion.isDeactivatable !== false
                && diasEnEdicion.every(d => horariosEnEdicion[d]?.activo !== false) && (
                <Presionable
                  onPress={() => void (enSemana
                    ? apagarEstaSemana(habitoEnEdicion, diasEnEdicion)
                    : apagarDias(habitoEnEdicion, diasEnEdicion))}
                  accessibilityRole="button"
                  style={[styles.accionApagar, { borderColor: c.danger }]}
                >
                  <Icon name="ban" size={TAMANO_ICONO.normal} color={c.danger} />
                  <Text style={[t.body, styles.textoAccion, { color: c.danger }]}>
                    {enSemana
                      ? `No hacerlo los ${diasEnFrase(diasEnEdicion)} · semana ${rangoCortoDeLaSemana(lunesDeLaSemana)}`
                      : `No hacerlo los ${diasEnFrase(diasEnEdicion)}`}
                  </Text>
                </Presionable>
              )}

              {diasEnEdicion.length > 0 && diasEnEdicion.every(d => horariosEnEdicion[d]?.activo === false) && (
                <Presionable
                  onPress={() => void (enSemana
                    ? volverAlPlanDeSiempreDeLaSemana(habitoEnEdicion, diasEnEdicion)
                    : quitarDias(habitoEnEdicion, diasEnEdicion))}
                  accessibilityRole="button"
                  style={[styles.accionApagar, { borderColor: c.gold, backgroundColor: c.cardBgAlt }]}
                >
                  <Icon name="rotateCcw" size={TAMANO_ICONO.normal} color={c.goldInk} />
                  <Text style={[t.body, styles.textoAccion, { color: c.goldInk }]}>
                    {enSemana
                      ? `Volver a hacerlo los ${diasEnFrase(diasEnEdicion)} · semana ${rangoCortoDeLaSemana(lunesDeLaSemana)}`
                      : `Volver a hacerlo los ${diasEnFrase(diasEnEdicion)}`}
                  </Text>
                </Presionable>
              )}

              {/* Los obligatorios se pueden mover de hora, no sacar. Decirlo evita que alguien
                  busque un botón que no está. */}
              {diasEnEdicion.length > 0 && habitoEnEdicion.isDeactivatable === false && (
                <View style={[styles.accionApagar, { borderColor: c.border }]}>
                  <Icon name="lock" size={TAMANO_ICONO.chico} color={c.tabInactive} />
                  <Text style={[t.small, styles.ayudaDeLaAccion, { color: c.textSoft }]}>
                    Obligatorio del programa: puedes cambiarle la hora, no sacarlo
                  </Text>
                </View>
              )}

              {/* Solo cuando TODOS los marcados tienen hora o aviso propios Y están encendidos: ofrecer
                  «quitar» de un día apagado no significa nada. Devuelve el día al horario general: sin hora
                  ni aviso propios (FR-006). */}
              {!enSemana && diasEnEdicion.length > 0
                && diasEnEdicion.every(d => (horarioSemanal[d]?.propio || horarioSemanal[d]?.avisoPropio || horarioSemanal[d]?.alarmaPropia) && horarioSemanal[d]?.activo !== false) && (
                <Presionable
                  onPress={() => void quitarDias(habitoEnEdicion, diasEnEdicion)}
                  accessibilityRole="button"
                  hitSlop={8}
                  style={styles.enlaceQuitar}
                >
                  <Text style={[t.small, styles.textoDelEnlace, { color: c.textSoft, textDecorationLine: 'underline' }]}>
                    {avisoPorDiaDisponible || alarmaPorDiaDisponible
                      ? `Dejar ${diasEnFrase(diasEnEdicion)} como los demás días`
                      : `Quitar la hora propia de ${diasEnFrase(diasEnEdicion)}`}
                  </Text>
                </Presionable>
              )}

              {/* «Volver al plan de siempre» (spec 028): los marcados que tienen un cambio de esa semana y siguen encendidos. */}
              {enSemana && diasConCambioMarcados.length > 0 && diasEnEdicion.every(d => horarioDeLaSemana[d]?.activo !== false) && (
                <Presionable
                  onPress={() => void volverAlPlanDeSiempreDeLaSemana(habitoEnEdicion, diasConCambioMarcados)}
                  accessibilityRole="button"
                  hitSlop={8}
                  style={styles.enlaceQuitar}
                >
                  <Text style={[t.small, styles.textoDelEnlace, { color: c.textSoft, textDecorationLine: 'underline' }]}>
                    {`Volver al plan de siempre los ${diasEnFrase(diasConCambioMarcados)}`}
                  </Text>
                </Presionable>
              )}

              {/* AVISOS. En Android es alarma local; en web es Web Push y los avisos salen del scheduler del backend. Con el interruptor apagado
                  no hay aviso («Sin aviso»); encendido, las horas a las que suena cada uno y «+» para sumar o quitar. Sin días marcados es el
                  general; con días marcados es el de ESOS días (spec 008). Contra un backend anterior, que no informa avisos por día, guardar días
                  no guarda el aviso: no se ofrece (E-408). */}
              {recordatorios.HAY_RECORDATORIOS && enModoDias && !avisoPorDiaDisponible && (
                <Text style={[t.small, styles.ayuda, { color: c.textSoft, marginTop: 12 }]}>
                  El recordatorio se elige sin días marcados.
                </Text>
              )}
              {recordatorios.HAY_RECORDATORIOS && (!enModoDias || avisoPorDiaDisponible) && (
                <View style={[styles.bloqueDeAvisos, { borderTopColor: c.divider }]}>
                  <View style={styles.filaDeAvisos}>
                    <Icon name="alarmClock" size={TAMANO_ICONO.normal} color={c.goldInk} />
                    <Text style={[t.body, styles.rotuloDeAvisos, { color: c.textStrong }]}>
                      {enModoDias ? `Avisos de ${diasEnFrase(diasEnEdicion)}` : 'Avisos'}
                    </Text>
                    <Interruptor
                      valor={avisoMostrado.length > 0 && !avisosDistintos}
                      onCambiar={encendido => {
                        if (encendido) {
                          if (!avisoMostrado.includes(0)) alternarAntelacion(0);
                        } else {
                          elegirSinAviso();
                          setPanelDeAvisos(false);
                        }
                      }}
                      etiqueta="Avisos"
                      verde
                    />
                    <View style={styles.horasDeLosAvisos}>
                      {avisoMostrado.length > 0 ? (
                        <>
                          {[...avisoMostrado].sort((a, b) => b - a).map(min => (
                            <Text
                              key={min}
                              style={[t.body, styles.horaDelAviso, { color: c.textStrong }]}
                              accessibilityLabel={`Aviso a las ${horaDelAviso(hora * 60 + minuto, min)}`}
                            >
                              {horaDelAviso(hora * 60 + minuto, min)}
                            </Text>
                          ))}
                          {!avisoMostrado.includes(0) ? <Text style={[t.body, styles.horaDelAviso, { color: c.textSoft }]}>{horaTexto}</Text> : null}
                        </>
                      ) : null}
                      <Presionable
                        onPress={() => setPanelDeAvisos(v => !v)}
                        hitSlop={4}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: panelDeAvisos }}
                        accessibilityLabel="Añadir o quitar avisos"
                        style={styles.sumarAviso}
                      >
                        <Icon name={panelDeAvisos ? 'check' : 'plus'} size={TAMANO_ICONO.normal} color={c.goldInk} />
                      </Presionable>
                    </View>
                  </View>
                  {avisosDistintos && (
                    <Text style={[t.small, styles.lineaDeAvisosDistintos, { color: c.text }]}>
                      Estos días tienen avisos distintos
                    </Text>
                  )}
                  {panelDeAvisos || filaOtraVisible ? (
                    <>
                  <View style={styles.filaAntelaciones}>
                    {/* "Sin aviso" no es una opción más: es el conjunto vacío, y por eso va aparte
                        y no compite con las otras tres. Con avisos distintos no hay ninguno elegido,
                        tampoco este. */}
                    <Presionable
                      onPress={elegirSinAviso}
                      accessibilityRole="button"
                      accessibilityState={{ selected: avisoMostrado.length === 0 && !avisosDistintos }}
                      contenedorStyle={styles.pastillaArea}
                      style={pastilla(avisoMostrado.length === 0 && !avisosDistintos)}
                    >
                      <Text style={textoPastilla(avisoMostrado.length === 0 && !avisosDistintos)}>Sin aviso</Text>
                    </Presionable>
                    {/* Las sugeridas MAS las que la persona haya escrito, en orden de tiempo:
                        primero el aviso que llega antes. "A la hora" va al final, aparte, porque
                        no es una antelacion sino el momento exacto. */}
                    {antelacionesAMostrar(ANTELACIONES_SUGERIDAS, avisoMostrado).map(minutos => {
                      const on = avisoMostrado.includes(minutos);
                      return (
                        <Presionable
                          key={minutos}
                          onPress={() => alternarAntelacion(minutos)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          accessibilityLabel={`${etiquetaDeAntelacion(minutos)}${on ? ', activado' : ''}`}
                          contenedorStyle={styles.pastillaArea}
                          style={pastilla(on)}
                        >
                          <Text style={textoPastilla(on)}>{etiquetaDeAntelacion(minutos)}</Text>
                        </Presionable>
                      );
                    })}
                    <Presionable
                      onPress={() => alternarAntelacion(0)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: avisoMostrado.includes(0) }}
                      accessibilityLabel={`A la hora exacta${avisoMostrado.includes(0) ? ', activado' : ''}`}
                      contenedorStyle={styles.pastillaArea}
                      style={pastilla(avisoMostrado.includes(0))}
                    >
                      <Text style={textoPastilla(avisoMostrado.includes(0))}>A la hora</Text>
                    </Presionable>
                    {/* "Otra" SUMA un aviso nuevo (15, o el siguiente libre), lo marca y abre debajo la fila «−  15 min antes  +» (spec 011).
                        Antes abría una rueda fuera de lo que se desliza (2026-09-21 reemplazó un campo con teclado, que
                        tapaba el propio campo); la rueda se montaba encima del contenido. */}
                    <Presionable
                      onPress={alternarOtra}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: filaOtraVisible }}
                      accessibilityLabel="Otra antelación, elegir los minutos con más o menos"
                      contenedorStyle={styles.pastillaArea}
                      style={pastilla(filaOtraVisible)}
                    >
                      <Text style={textoPastilla(filaOtraVisible)}>Otra</Text>
                    </Presionable>
                  </View>
                  {/* La fila de «Otra», dentro de lo que se desliza y debajo de las opciones: nada queda encima de
                      nada. Entra con un fundido corto (con «reducir movimiento», al instante). */}
                  {filaOtraVisible && minutosOtra !== null && (
                    <Animated.View
                      entering={ENTRADA_DE_OTRA}
                      onLayout={alAbrirseLaFilaOtra}
                      testID="fila-otra-antelacion"
                      style={styles.filaOtra}
                    >
                      <Presionable
                        onPress={() => moverOtra(-1)}
                        disabled={!sePuedeMover(minutosOtra, -1, avisoMostrado)}
                        accessibilityRole="button"
                        accessibilityLabel="Cinco minutos menos"
                        accessibilityState={{ disabled: !sePuedeMover(minutosOtra, -1, avisoMostrado) }}
                        style={[styles.botonDeOtra, { borderColor: c.gold, opacity: sePuedeMover(minutosOtra, -1, avisoMostrado) ? 1 : 0.35 }]}
                      >
                        <Text maxFontSizeMultiplier={1.2} style={[styles.signoDeOtra, { color: c.goldInk }]}>−</Text>
                      </Presionable>
                      <Text
                        accessibilityLiveRegion="polite"
                        maxFontSizeMultiplier={1.3}
                        style={[styles.minutosDeOtra, { color: c.textStrong }]}
                      >
                        {etiquetaDeAntelacion(minutosOtra)}
                      </Text>
                      <Presionable
                        onPress={() => moverOtra(1)}
                        disabled={!sePuedeMover(minutosOtra, 1, avisoMostrado)}
                        accessibilityRole="button"
                        accessibilityLabel="Cinco minutos más"
                        accessibilityState={{ disabled: !sePuedeMover(minutosOtra, 1, avisoMostrado) }}
                        style={[styles.botonDeOtra, { borderColor: c.gold, opacity: sePuedeMover(minutosOtra, 1, avisoMostrado) ? 1 : 0.35 }]}
                      >
                        <Text maxFontSizeMultiplier={1.2} style={[styles.signoDeOtra, { color: c.goldInk }]}>+</Text>
                      </Presionable>
                    </Animated.View>
                  )}
                    </>
                  ) : null}
                </View>
              )}

              {/* CÓMO SUENA (spec 009): el tono, y Sonido, Vibración, Voz y Repetir como cuatro botones que se prenden y se apagan; con días marcados
                  valen para esos días, y sin días marcados para el hábito entero. Contra un backend anterior, que no la informa, el espacio queda vacío. */}
              <View testID="espacio-para-tipos-de-alarma" style={hayComoSuena ? undefined : styles.espacioParaTiposDeAlarma}>
                {/* Sin aviso (o el hábito apagado ese día) no hay nada que decidir y la sección no se dibuja. */}
                {hayComoSuena ? (
                  <SeccionComoSuena
                    variante="botones"
                    titulo={enModoDias ? `Cómo suena de ${diasEnFrase(diasEnEdicion)}` : 'Cómo suena'}
                    habito={habitoEnEdicion ? { id: habitoEnEdicion.habitoId, titulo: habitoEnEdicion.title } : undefined}
                    mostrados={mostradosDeComoSuena}
                    mensajes={mensajesDelHorario}
                    vozPorElTono={tonoDeYo === 'voz'}
                    atenuada={null}
                    alTocar={tocarComoSuena}
                    tono={{ nombre: SONIDOS.find(s => s.clave === tonoDeYo)?.nombre ?? 'El del teléfono', onEscuchar: () => void escucharElTono() }}
                  />
                ) : null}
              </View>
              </>
              )}

              {/* La pausa vive acá desde el 2026-12-21 (el interruptor de la lista es la alarma). Los obligatorios del programa no se pausan. */}
              {habitoEnEdicion.isDeactivatable !== false ? (
                <Presionable
                  onPress={() => alternarActivo(habitoEnEdicion)}
                  disabled={enVuelo.has(habitoEnEdicion.habitoId)}
                  accessibilityRole="button"
                  contenedorStyle={{ alignSelf: 'center' }}
                  style={styles.enlaceDePausa}
                >
                  <Text style={[t.body, { color: c.textSoft, fontFamily: fuentes.media, textDecorationLine: 'underline' }]}>
                    {pausados.has(habitoEnEdicion.habitoId) ? 'Reactivar este hábito' : 'Pausar este hábito'}
                  </Text>
                </Presionable>
              ) : null}
            </ScrollView>
          </View>
        )}

        {/* =================================================================== */}
        {/* PASO 3 — HÁBITO NUEVO. La dimensión, el nombre, el ícono, la hora y   */}
        {/* los días; abajo, cómo se verá.                                       */}
        {/* =================================================================== */}
        {estado === 'listo' && paso === 'nuevo' && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }}
            contentContainerStyle={[styles.cuerpoNuevo, { paddingHorizontal: horizontalPadding }]}
            showsVerticalScrollIndicator={false}
          >
            {/* La dimensión del hábito nuevo: un chip que abre la lista de dimensiones (solo las que son categorías de verdad). */}
            <Presionable
              onPress={() => setHojaDeDimension(true)}
              accessibilityRole="button"
              accessibilityLabel={`Dimensión: ${nombreDeLaDimensionNueva}. Toca para cambiarla`}
              contenedorStyle={{ alignSelf: 'flex-start' }}
              style={styles.chipDeDimension}
            >
              <IlustracionDeHabito id={emblemaDeLaDimension(dimensionNueva)} ancho={34} />
              <Text style={[t.body, { color: c.goldInk, fontFamily: fuentes.seminegrita }]}>{nombreDeLaDimensionNueva}</Text>
              <View style={{ transform: [{ rotate: '90deg' }] }}>
                <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.goldInk} />
              </View>
            </Presionable>

            <Text style={[t.body, styles.rotuloDelFormulario, { color: c.textStrong }]}>¿Qué vas a hacer?</Text>
            <TextInput
              value={tituloNuevo}
              onChangeText={texto => {
                setTituloNuevo(texto);
                if (errorNuevo?.campo === 'nombre') setErrorNuevo(null);
              }}
              placeholder="Ej. Caminar 30 minutos"
              placeholderTextColor={c.tabInactive}
              accessibilityLabel="Nombre del hábito"
              style={[styles.campoTitulo, { borderColor: errorNuevo?.campo === 'nombre' ? ERROR_DE_CAMPO : c.border, color: c.text, backgroundColor: c.cardBgAlt }]}
              maxLength={80}
              returnKeyType="done"
            />
            {errorNuevo?.campo === 'nombre' ? (
              <Text style={[t.small, { color: ERROR_DE_CAMPO }]} accessibilityLiveRegion="polite">{errorNuevo.texto}</Text>
            ) : null}

            <View style={styles.filaDelIcono}>
              <Text style={[t.body, styles.rotuloDelFormulario, { color: c.textStrong }]}>Elige un ícono</Text>
              {iconoNuevo ? <Text style={[t.small, { color: c.goldInk, fontFamily: fuentes.seminegrita, flexShrink: 1 }]} numberOfLines={1}>{NOMBRE_DE_LA_ILUSTRACION[iconoNuevo]}</Text> : null}
            </View>
            {/* Las ilustraciones de la dimensión primero y luego el resto. Lo que se guarda es la CLAVE de `iconos_habito` más cercana
                (`CLAVE_QUE_SE_GUARDA`); sin elegir ninguna se guarda `null` y el hábito hereda el emblema de su dimensión. */}
            <View style={styles.galeria}>
              {galeria.map(id => {
                const elegido = iconoNuevo === id;
                return (
                  <Presionable
                    key={id}
                    onPress={() => {
                      tacto.seleccion();
                      setIconoNuevo(elegido ? null : id);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: elegido }}
                    accessibilityLabel={NOMBRE_DE_LA_ILUSTRACION[id]}
                    contenedorStyle={{ width: ladoDeLaCelda }}
                    style={[styles.opcionIcono, { width: ladoDeLaCelda, height: ladoDeLaCelda, borderColor: elegido ? c.gold : c.border, borderWidth: elegido ? 2 : 1 }]}
                  >
                    <IlustracionDeHabito id={id} ancho={Math.min(44, ladoDeLaCelda - 8)} />
                    {elegido ? (
                      <View style={[styles.marcaDeElegido, { backgroundColor: c.gold }]}>
                        <Icon name="check" size={12} color={c.onGold} />
                      </View>
                    ) : null}
                  </Presionable>
                );
              })}
            </View>

            <Text style={[t.body, styles.rotuloDelFormulario, { color: c.textStrong }]}>Así se verá</Text>
            <View style={[styles.vistaPrevia, { borderColor: c.border, backgroundColor: c.cardBg }]}>
              <View style={styles.filaDeLaVistaPrevia}>
                <IlustracionDeHabito id={ilustracionDeLaVistaPrevia} ancho={64} />
                <View style={{ flex: 1, flexShrink: 1, gap: 2 }}>
                  <Text style={[styles.tituloDeLaFila, { color: tituloNuevo.trim() ? c.textStrong : c.textSoft, fontSize: 18 }]} numberOfLines={2}>
                    {tituloNuevo.trim() || 'Tu hábito'}
                  </Text>
                  <Text style={[t.small, { color: c.textSoft }]}>{nombreDeLaDimensionNueva}</Text>
                </View>
              </View>
              <View style={[styles.cuandoDelNuevo, { borderTopColor: c.divider }]}>
                <Presionable
                  onPress={() => setHojaDeHora(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`Hora del hábito: ${horaTexto}. Toca para cambiarla`}
                  contenedorStyle={{ flexShrink: 0 }}
                  style={styles.opcionDelNuevo}
                >
                  <Icon name="clock" size={TAMANO_ICONO.chico} color={c.goldInk} />
                  <Text style={[t.body, { color: c.textStrong, fontFamily: fuentes.seminegrita, fontVariant: ['tabular-nums'] }]}>{horaTexto}</Text>
                  <Icon name="chevron" size={14} color={c.textSoft} />
                </Presionable>
                <View style={[styles.separadorDelNuevo, { backgroundColor: c.divider }]} />
                <Presionable
                  onPress={() => setHojaDeRepetir(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`Repetir: ${etiquetaDeRepeticion(diasNuevo)}. Toca para cambiarlo`}
                  contenedorStyle={{ flex: 1 }}
                  style={styles.opcionDelNuevo}
                >
                  <Icon name="rotateCcw" size={TAMANO_ICONO.chico} color={c.goldInk} />
                  <Text style={[t.body, { color: c.textStrong, fontFamily: fuentes.seminegrita, flexShrink: 1 }]} numberOfLines={1}>
                    {etiquetaDeRepeticion(diasNuevo)}
                  </Text>
                  <Icon name="chevron" size={14} color={c.textSoft} />
                </Presionable>
              </View>
            </View>
            {errorNuevo?.campo === 'dias' ? (
              <Text style={[t.small, { color: ERROR_DE_CAMPO }]} accessibilityLiveRegion="polite">{errorNuevo.texto}</Text>
            ) : null}
            <Text style={[t.small, { color: c.textSoft }]}>Un hábito propio no vence: puedes pausarlo cuando quieras.</Text>
          </ScrollView>
        )}
      </PantallaCompleta>

      {/* La dimensión del hábito nuevo. */}
      <HojaDesdeAbajo
        visible={hojaDeDimension}
        alCerrar={() => setHojaDeDimension(false)}
        titulo="Dimensión"
        etiquetaCerrar="Cerrar"
      >
        <View style={{ paddingBottom: 4 }}>
          {dimensionesParaCrear.map(d => (
            <OpcionDeHoja
              key={d.key}
              etiqueta={d.nombre}
              elegida={d.key === dimensionNueva}
              alTocar={() => {
                tacto.seleccion();
                setDimensionNueva(d.key);
                setHojaDeDimension(false);
              }}
            />
          ))}
        </View>
      </HojaDesdeAbajo>

      {/* La hora del hábito nuevo: la misma rueda de siempre. */}
      <HojaDesdeAbajo
        visible={hojaDeHora}
        alCerrar={() => setHojaDeHora(false)}
        titulo="Hora del hábito"
        etiquetaCerrar="Cerrar"
        pie={<GoldButton label="Listo" onPress={() => setHojaDeHora(false)} textStyle={TEXTO_DE_BOTON} style={{ width: '100%' }} />}
      >
        <View style={{ paddingTop: 4, paddingBottom: 8 }}>
          <RuedaHoraPicker
            key={`rueda-nuevo-${semillaRueda}`}
            horaInicial={hora}
            minutoInicial={minuto}
            onCambiar={(h, m) => {
              setHora(h);
              setMinuto(m);
            }}
          />
        </View>
      </HojaDesdeAbajo>

      {/* Repetir: tres atajos y los siete días. */}
      <HojaDesdeAbajo
        visible={hojaDeRepetir}
        alCerrar={() => setHojaDeRepetir(false)}
        titulo="Repetir"
        etiquetaCerrar="Cerrar"
      >
        <View style={{ paddingBottom: 8 }}>
          {REPETICIONES_RAPIDAS.map(r => (
            <OpcionDeHoja
              key={r.etiqueta}
              etiqueta={r.etiqueta}
              elegida={etiquetaDeRepeticion(diasNuevo) === r.etiqueta}
              alTocar={() => {
                tacto.seleccion();
                setDiasNuevo(new Set(r.dias));
                if (errorNuevo?.campo === 'dias') setErrorNuevo(null);
              }}
            />
          ))}
          <View style={styles.filaDias}>
            {DIAS_DEL_PLAN.map(dia => {
              const corre = diasNuevo.has(dia);
              return (
                <Presionable
                  key={dia}
                  onPress={() => alternarDiaNuevo(dia)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: corre }}
                  accessibilityLabel={NOMBRE_LARGO_DEL_DIA[dia]}
                  contenedorStyle={{ flex: 1 }}
                  style={[
                    styles.pastillaDia,
                    {
                      borderColor: corre ? c.gold : c.border,
                      backgroundColor: corre ? c.cardBgAlt : 'transparent',
                    },
                  ]}
                >
                  <Text style={[t.small, styles.textoPastilla, { color: corre ? c.goldInk : c.textSoft }]}>
                    {nombreCortoDelDia(dia)}
                  </Text>
                </Presionable>
              );
            })}
          </View>
        </View>
      </HojaDesdeAbajo>

      {/* «Cambiar nombre» (D-127): la hoja de siempre, encima del editor. Guarda en el servidor y recién después en el
          teléfono (`renombre.renombrar`); el nombre nuevo se ve en el título del editor y en la lista sin recargar. */}
      {renombre && renombrando ? (
        <RenombrarHabitoModal
          visible
          tituloCatalogo={tituloEnTipoOracion(renombrando.title)}
          tituloActual={renombre.titulos[renombrando.habitoId] ?? null}
          onGuardar={(titulo, motivo) => renombre.renombrar(renombrando.habitoId, titulo, motivo)}
          onQuitar={
            renombre.titulos[renombrando.habitoId]
              ? () => renombre.quitarRenombre(renombrando.habitoId)
              : undefined
          }
          onCerrar={() => setRenombrando(null)}
        />
      ) : null}

      {/* «¿Hasta cuándo lo pausamos?» (2026-10-05): una hoja con las dos opciones que el backend sabe
          cumplir, encima de la de Planificar. Era un diálogo de tres botones; cancelar es cerrarla. */}
      <HojaDesdeAbajo
        visible={pausando !== null}
        alCerrar={() => setPausando(null)}
        titulo={pausando ? `Pausar «${nombreDe(pausando)}»` : 'Pausar'}
        subtitulo="¿Hasta cuándo?"
        etiquetaCerrar="No pausar"
      >
        <View style={{ paddingBottom: 4 }}>
          {pausando && (
            <>
              <OpcionDeHoja etiqueta="Solo hoy" detalle="Vuelve mañana" elegida={false} alTocar={() => pausarHasta(pausando, true)} />
              <OpcionDeHoja etiqueta="Hasta que yo lo reactive" elegida={false} alTocar={() => pausarHasta(pausando, false)} />
            </>
          )}
        </View>
      </HojaDesdeAbajo>
    </>
  );
}


const styles = StyleSheet.create({
  cambiarNombre: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 2 },
  estadoCentrado: {
    textAlign: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  cuerpoLista: {
    paddingTop: 4,
  },
  cuerpo: {
    flex: 1,
  },
  /** Rótulo de un bloque de la hoja: tipo oración a 15 (eran versalitas de 10,5–11). */
  rotulo: {
    fontSize: 15,
    lineHeight: 20,
    fontFamily: fuentes.media,
  },
  // La fila tiene dos partes (PLN-03): lo que abre el editor y, al lado, el interruptor o el candado.
  // El relleno de siempre (10 por lado) quedó repartido: el derecho acá, el resto en `filaHabitoAbrir`.
  filaHabito: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 76,
  },
  filaHabitoAbrirArea: {
    flex: 1,
    flexShrink: 1,
    alignSelf: 'stretch',
  },
  // Se estira al alto de la fila y lleva su relleno: tocar arriba o abajo del título sigue abriendo.
  filaHabitoAbrir: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  ilustracionDeLaFila: { width: ANCHO_DE_LA_ILUSTRACION_DE_LA_FILA, alignItems: 'center', justifyContent: 'center' },
  filaDelTitulo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tituloDeLaFila: { fontFamily: fuentes.seminegrita, fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  horaAlLado: { width: 44, fontFamily: fuentes.media, fontVariant: ['tabular-nums'] },
  botonDeAgrupar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  encabezadoDeLaLista: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth },
  rotuloDeAlarmas: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tituloDelGrupo: { fontFamily: fuentes.seminegrita, paddingTop: 12, paddingBottom: 2 },
  heroe: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  flechaDelHeroe: { width: 48, height: 64, alignItems: 'center', justifyContent: 'center' },
  nombreDelHabito: { fontFamily: fuentes.seminegrita, fontSize: 20, lineHeight: 26, letterSpacing: -0.4, textAlign: 'center', marginTop: 6 },
  horaGrande: { minHeight: 72, minWidth: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  digitosDeLaHora: { fontFamily: fuentes.seminegrita, fontSize: 60, lineHeight: 68, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  bloqueDeAvisos: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 14, paddingTop: 4 },
  filaDeAvisos: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
  rotuloDeAvisos: { fontFamily: fuentes.seminegrita },
  horasDeLosAvisos: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 10 },
  horaDelAviso: { fontVariant: ['tabular-nums'], fontFamily: fuentes.media },
  sumarAviso: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  enlaceDePausa: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, marginTop: 8 },
  cuerpoNuevo: { gap: 10, paddingTop: 4, paddingBottom: 24 },
  chipDeDimension: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  rotuloDelFormulario: { fontFamily: fuentes.seminegrita, marginTop: 8 },
  filaDelIcono: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  galeria: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP_DE_LA_GALERIA },
  marcaDeElegido: { position: 'absolute', top: -2, right: -2, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  vistaPrevia: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingTop: 12 },
  filaDeLaVistaPrevia: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 10 },
  cuandoDelNuevo: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth },
  opcionDelNuevo: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 52 },
  separadorDelNuevo: { width: StyleSheet.hairlineWidth, height: 28 },
  iconoHabito: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filaMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  hora: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  marca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  marcaTexto: {
    fontSize: 14,
    fontFamily: fuentes.media,
  },
  // 48×48 y no 44: es el mínimo cómodo de la regla §4 de .arnes/AGENTS.md, y hace innecesario el `hitSlop` que le
  // robaba el toque al chevron de la fila. Crece 2px por lado, que caben en el `gap` de 8.
  // `marginVertical: 10` es el relleno vertical que la fila le daba antes de partirse (PLN-03): sin
  // él, las filas de los obligatorios quedaban 12 px más bajas que antes (de 70 a 58).
  candado: {
    width: 48,
    height: 48,
    marginVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cabezaSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 44,
    gap: 10,
  },
  crearHabito: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 56,
    paddingHorizontal: 10,
    marginTop: 4,
  },
  // «Desde el lunes 28 de septiembre: 09:30» (PLN-02): el mismo lavado dorado que la tarjeta del
  // hábito en Plan, a lo ancho de la hoja para que entre en un renglón a 16 px.
  cambioProgramado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 4,
  },
  filaTituloCompacta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 6,
    gap: 10,
    minHeight: 44,
  },
  enlaceTodos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 48,
    paddingHorizontal: 4,
  },
  textoDelEnlace: {
    fontSize: 16,
    fontFamily: fuentes.media,
  },
  rotuloDeLosDias: {
    flexShrink: 1,
  },
  enlaceQuitar: {
    marginTop: 8,
    minHeight: 48,
    justifyContent: 'center',
  },
  // La rueda de la hora con su rótulo, fija arriba: lo demás se desliza debajo.
  bloqueDeLaHora: {
    paddingTop: 4,
    paddingBottom: 2,
    gap: 2,
  },
  cuerpoDesplazable: {
    flex: 1,
  },
  // Aire de sobra al final (spec 011): «Cómo suena» se lee entero por encima del botón fijo de guardar, que no lo tapa.
  contenidoDesplazable: {
    paddingBottom: 32,
  },
  ayuda: {
    fontSize: 16,
    lineHeight: 22,
    marginTop: 6,
  },
  ayudaDeLaAccion: {
    fontSize: 16,
    lineHeight: 22,
    flexShrink: 1,
  },
  rotuloDelRecordatorio: {
    marginTop: 18,
    minHeight: 24,
    justifyContent: 'center',
  },
  // «Estos días tienen avisos distintos»: a 15 px y con el color del texto, nunca el gris tenue (pedido del dueño).
  lineaDeAvisosDistintos: {
    fontSize: 15,
    lineHeight: 21,
    fontFamily: fuentes.media,
    marginTop: 2,
  },
  // Reservado para los tipos de alarma: sin alto ni margen, no se ve ni mueve nada.
  espacioParaTiposDeAlarma: {
    height: 0,
  },
  textoDeOpcion: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  // Alto de toque cómodo y borde propio: "no hacerlo" es una decisión de peso y tiene que verse
  // como una acción, no como una nota al pie (regla §4 de .arnes/AGENTS.md).
  accionApagar: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    borderWidth: 1.2,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginTop: 10,
  },
  textoAccion: {
    fontFamily: fuentes.media,
    flexShrink: 1,
  },
  filaAntelaciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  /* 31 % y no 47 %: desde que se puede elegir una antelación propia hay hasta seis elementos en
     esta fila, y a dos por renglón el botón de guardar quedaba fuera de la hoja —que no tiene
     scroll a propósito—. A tres por renglón entran en el mismo alto de antes. La altura de 44 no
     se toca: es el mínimo cómodo para el dedo (regla §4 de .arnes/AGENTS.md). El ancho va en el área táctil
     (`Presionable`), el dibujo la llena. */
  pastillaArea: {
    flexGrow: 1,
    minWidth: '31%',
  },
  pastillaAntelacion: {
    minHeight: 48,
    borderWidth: 1.2,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  textoPastilla: {
    fontSize: 14,
    fontFamily: fuentes.media,
  },
  conIcono: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
  },
  /* La fila de "Otra" (spec 011): «−  15 min antes  +» centrada, debajo de las opciones y dentro de lo que se
     desliza. Botones redondos de 48 (regla §4 de .arnes/AGENTS.md) con borde dorado; los minutos, a 18 en negrita. */
  filaOtra: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 12,
  },
  botonDeOtra: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signoDeOtra: {
    fontFamily: fuentes.negrita,
    fontSize: 26,
    lineHeight: 30,
    includeFontPadding: false,
  },
  minutosDeOtra: {
    flexShrink: 1,
    minWidth: 128,
    textAlign: 'center',
    fontFamily: fuentes.negrita,
    fontSize: 18,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  campoTitulo: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 52,
    fontSize: 16,
    fontFamily: fuentes.regular,
  },
  // Tira HORIZONTAL y no una grilla que envuelve: 17 iconos en dos o tres filas empujaban la rueda
  // fuera de la hoja, y un ScrollView vertical acá adentro se pelearía con las ruedas por el dedo
  // (regla §2 de .arnes/AGENTS.md). En horizontal no compiten: cada uno se lleva su propio eje.
  grillaIconos: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
    paddingRight: 8,
  },
  opcionIcono: {
    borderRadius: 13,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filaDias: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  pastillaDia: {
    minHeight: 44,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
