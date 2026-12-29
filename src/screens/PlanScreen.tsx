import { useEspacioDeLaBarra } from '../navigation/barraAlDesplazar/espacioDeLaBarra';
import { ScrollBajoLaBarra } from '../navigation/barraAlDesplazar/ScrollBajoLaBarra';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Alert } from '../components/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BORDES_DE_UNA_PESTANA } from '../navigation/bordesDeUnaPestana';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useFormacionDeLaSesion } from '../features/formaciones/context/FormacionContext';
import { llaveDeLasVistas } from '../features/formaciones/utils/vistaDeFormacion';
import { PlazoDelObjetivoProvider } from '../features/objetivos/context/PlazoDelObjetivo';
import { plazoDelObjetivo } from '../features/objetivos/utils/nombreDelObjetivo';
import { ConPaleta, useTheme } from '../theme/ThemeContext';
import { esNavidadEnPlan, paletaDePlan } from '../features/objetivos/arte/paletaDePlan';
import { CabeceraDePlan } from '../features/objetivos/components/plan/CabeceraDePlan';
import { PestanasDeEje } from '../features/objetivos/components/plan/PestanasDeEje';
import { FranjaDeLaFase, HuecoDeLaFranja } from '../features/objetivos/components/plan/FranjaDeLaFase';
import { MiRecorrido } from '../features/objetivos/components/plan/MiRecorrido';
import type { FaseConDibujo } from '../features/objetivos/arte/dibujosDePlan';
import { faseEnCurso } from '../features/home/utils/faseEnCurso';
import { space } from '../theme/tokens';
import { useResponsive } from '../theme/responsive';
import { useSystemBackHandler } from '../hooks/useSystemBackHandler';
import { ScreenHeader } from '../components/ui';
import { ControlSegmentado } from '../components/ControlSegmentado';
import { ConfirmacionEnLinea } from '../components/ConfirmacionEnLinea';
import { tacto } from '../utils/tacto';
import { useReducedMotion } from 'react-native-reanimated';
import { CierreEnPlan } from '../features/cierre/components/CierreEnPlan';
import { ejeDeLasAcciones } from '../features/cierre/utils/ejeDeLasAcciones';
import { DIAS_DEL_PROGRAMA, useResumenHome } from '../features/home/hooks/useResumenHome';
import { FilaDelProgramaPropio } from '../features/programa/components/FilaDelProgramaPropio';
import { PlanSinPrograma } from '../features/programa/components/PlanSinPrograma';
import { useFilaDelProgramaPropio } from '../features/programa/hooks/useFilaDelProgramaPropio';
import type { DiaDelPlan } from '../features/habits/utils/semanaDelPlan';
import { cifraEscrita } from '../features/objetivos/api/planMensualApi';
import { EditarObjetivoDelMesModal } from '../features/objetivos/components/EditarObjetivoDelMesModal';
import { usePlanMensual } from '../features/objetivos/hooks/usePlanMensual';
import { BotonPlanificarMes } from '../features/objetivos/components/BotonPlanificarMes';
import { PlanDelEje } from '../features/objetivos/components/PlanDelEje';
import { PlanDelMesModal } from '../features/objetivos/components/PlanDelMesModal';
import { TarjetaDelObjetivo } from '../features/objetivos/components/TarjetasDelPlan';
import { useAccionesDeHoy } from '../features/objetivos/hooks/useAccionesDeHoy';
import { HojaDelObjetivo } from '../features/objetivos/components/HojaDelObjetivo';
import { HojaConfirmarObjetivos } from '../features/objetivos/components/HojaConfirmarObjetivos';
import { TarjetaRevisaTusObjetivos } from '../features/objetivos/components/TarjetaRevisaTusObjetivos';
import { useRocasMaestras } from '../features/objetivos/hooks/useRocasMaestras';
import type { DefinicionRocaMaestra, EjeObjetivo, RocaDiariaApi, RocaMaestraApi } from '../features/objetivos/types/objetivos.types';
import { EJES, ETIQUETA_CORTA_EJE, ETIQUETA_EJE } from '../features/objetivos/types/objetivos.types';
import { conPrincipalPrimero, usePrioridadPrincipal } from '../features/objetivos/hooks/usePrioridadPrincipal';
import { iconoDelEje } from '../features/objetivos/utils/iconoDelEje';
import { etiquetaDelMes, mesDe, semanaDe, semanasDelProgramaDe } from '../features/objetivos/utils/periodoDelPrograma';
import { useSemanaDespuesDelPrograma } from '../features/objetivos/hooks/useSemanaDespuesDelPrograma';
import { ultimoDiaDelPrograma } from '../features/objetivos/utils/despuesDelPrograma';
import { estaPorConfirmar, rocasPorConfirmar, type ObjetivoParaConfirmar } from '../features/objetivos/utils/objetivosPorConfirmar';
import { ESPACIO_PARA_LANZADOR } from '../features/renasia/components/RenasiaLauncher';
import { useOcultarBarraAlDesplazar } from '../navigation/barraAlDesplazar/BarraInferior';
import { useFuncionalidad } from '../features/plataforma/estado/useFuncionalidad';
import { useEstadoDeFuncionalidades, useLecturaDeFuncionalidadesTerminada } from '../features/plataforma/estado/contexto';
import { vistaDelPlanSegunLaRuta } from '../features/objetivos/utils/vistaDelPlanSegunLaRuta';
import { EsqueletoDeLaRuta } from '../features/objetivos/components/EsqueletoDeLaRuta';
import { CLAVES } from '../features/plataforma/utils/clavesDeLaApp';
import { accionQueAbreElToque } from '../features/widget/utils/accionQueAbreElToque';
import { PantallaDeCelebracion } from '../features/objetivos/celebracion/PantallaDeCelebracion';
import { useCelebracionDelFinal } from '../features/objetivos/celebracion/hooks/useCelebracionDelFinal';
import { EntradaDePantalla } from '../components/EntradaDePantalla';
import { LineaDeLaMeta } from '../features/objetivos/components/RutaDelPlan';

// =========================================================================
// TIPOS DEL PLAN DE HÁBITOS
// =========================================================================
/**
 * `PlanHabit`, `DayOfWeek` y `DayMoment` siguen viviendo acá porque los importan `habitsMappers`,
 * `usePlanHabitos`, `useTraining`, `cargarEntrenamiento` y `TrainingScreen`: son la forma del
 * inventario de hábitos que hoy se planifica desde Training.
 *
 * > **Corregido 2026-10-05 (rediseño de Plan, decisión del dueño).** Esta pantalla tenía además una
 * > sub-vista «Hábitos 7 días» (~700 líneas: semana LUN–DOM, interruptor por día, crear hábito,
 * > reubicar en mañana/tarde/noche, cambiar hora y renombrar bebidas) a la que **nada llevaba desde
 * > el commit 8b78a00 (2026-09-08)**: ningún `setActiveSubView('habitos')`, ningún parámetro de
 * > ruta, ningún aviso (los de hábitos abren Training). Se borró entera. Todo lo que hacía existe en
 * > Training (`PlanificarDimensionModal`, renombre de bebidas, cambio de hora con su alarma). Los
 * > tipos se quedan para no mover medio módulo de hábitos en el mismo cambio.
 */
export type DayOfWeek = DiaDelPlan;
export type DayMoment = 'mañana' | 'tarde' | 'noche';

export interface PlanHabit {
  id: string;
  title: string;
  icon: string;
  /** El recordatorio guardado, para poder preservarlo al cambiar la hora. */
  recordatorio: { activo: boolean; minutosAntes: number | null };
  tag: string;
  tagColor: string;
  time: string;
  duration: string;
  moment: DayMoment;
  desc: string;
  days: Record<DayOfWeek, boolean>;
  /** Los días del hábito según el catálogo, sin apagar los de la pausa. Lo usa el Horario de Entrenar. */
  diasSinPausa?: Record<DayOfWeek, boolean>;
  /** `HH:mm:ss` crudo del backend. `null` = el hábito no vence dentro del día. */
  limitTime: string | null;
  /**
   * Posición del hábito en el catálogo curado del panel admin (`habitos.orden`, V28/V30). Es el
   * orden en que el dueño del producto los acomodó y el que manda en la lista del plan.
   */
  ordenCatalogo: number;
  /**
   * `true` = el hábito todavía no se desbloqueó para este aprendiz (su `dia_inicio` es posterior
   * al día de programa en que está). Se muestra con candado, sin poder marcarlo ni pausarlo.
   */
  locked: boolean;
  /** Día de programa en que se desbloquea. */
  unlockDay: number;
  /** Días que faltan para eso. 0 cuando ya está disponible. */
  daysUntilUnlock: number;
  /** `false` = obligatorio: el interruptor de activar/pausar se muestra bloqueado en ON. */
  isOptional: boolean;
  /** false = el aprendiz no puede sacarlo de su plan; el interruptor queda en ON y bloqueado. */
  isDeactivatable: boolean;
  /**
   * Horario ya guardado que empieza a regir MAÑANA, no hoy. `null` = nada pendiente.
   *
   * Existe porque el backend nunca rechaza un cambio sobre un hábito cuya ventana ya arrancó:
   * lo difiere (D-90/D-91).
   */
  cambioProgramado: { time: string; desde: string } | null;
  /**
   * `Habito.claveSistema` del backend (`DAILY_CLASS`, `GREEN_JUICE`…), `null` en los personales.
   * Sirve para reconocer un hábito sin mirar su título, que es editable (`utils/renombreDeHabito.ts`).
   */
  systemKey?: string | null;
}

/**
 * Con qué eje se abre la vista de Objetivos cuando nadie eligió todavía.
 *
 * > **Corregido 2026-09-08.** Acá había un `EJE_DE_ESTA_PANTALLA = 'TRABAJO'` fijo: la vista servía
 * > solo para "Diseñar libertad financiera" y los otros dos ejes no tenían por dónde entrar. El eje
 * > entra por estado, lo fija la tarjeta que se toca (o el selector de arriba), y esto queda solo
 * > como valor inicial.
 */
const EJE_POR_DEFECTO: EjeObjetivo = 'CUERPO';

export default function PlanScreen() {
  const { c: coloresDeLaApp, t, mode } = useTheme();
  const { isTablet, horizontalPadding, contentMaxWidth } = useResponsive();
  /* Spec 058: Plan como ruta de niveles solo si `plan.ruta` está prendida Y disponible para esta persona (nace apagada). Si no, Plan es el de siempre (FR-002). */
  const planRuta = useFuncionalidad(CLAVES.planRuta);
  /* #269: mientras no se sabe si `plan.ruta` está prendida (la primera lectura de los interruptores no terminó) no se dibuja ninguna de las dos
     interfaces: se ve el esqueleto de la ruta. Lo de abajo se queda montado pero escondido, para que sus lecturas ya viajen en paralelo. */
  const lecturaDeInterruptoresTerminada = useLecturaDeFuncionalidadesTerminada();
  const { origen: origenDeInterruptores } = useEstadoDeFuncionalidades();
  const vistaDelPlan = vistaDelPlanSegunLaRuta({
    prendida: planRuta.prendida,
    disponible: planRuta.disponible,
    lecturaTerminada: lecturaDeInterruptoresTerminada,
    origen: origenDeInterruptores,
  });
  const rutaActiva = vistaDelPlan === 'ruta';
  const cargandoLaVista = vistaDelPlan === 'cargando';
  /* La noche de Navidad de Plan (2026-12-22): otra paleta sobre el modo oscuro elegido en Yo, solo en la ruta. Fuera de eso, la de la app. */
  const paleta = rutaActiva ? paletaDePlan(mode, esNavidadEnPlan()) : null;
  const c = paleta ?? coloresDeLaApp;
  const [enRecorrido, setEnRecorrido] = useState(false);
  /* El engranaje de la cabecera: sube el contador y `PlanDelEje` abre «Planifica tus objetivos». */
  const [pedidoDeAjustes, setPedidoDeAjustes] = useState(0);

  // =========================================================================
  // ESTADOS DE NAVEGACIÓN
  // =========================================================================
  /* Plan es una sola pantalla desde el 2026-10-31: la sub-vista «Objetivos» (con su flecha de volver) se integró aquí. */
  const barraAlDesplazar = useOcultarBarraAlDesplazar();
  const espacioDeLaBarra = useEspacioDeLaBarra();

  /**
   * Día real del programa y fase: antes el 37, el arco y la fase estaban escritos a mano.
   *
   * > **Corregido 2026-10-06 (pedido del dueño: «en Yo las fases deben ser iguales que en Plan»).** Esto
   * > venía de `useProgramaDia`, que lee `/home` una sola vez al montar la pestaña; Yo lo relee cada vez
   * > que vuelve al foco (`useResumenHome`). Con la app abierta al cambiar el día, Plan se quedaba en el
   * > de ayer: en el paso del 34 al 35, Yo decía «Fase 3 · El Maestro Interno» y Plan seguía en «02 ·
   * > El Ciclo Alquímico». Ahora las dos pestañas leen el mismo hook y la misma cuenta (`faseEnCurso`).
   */
  const { resumen, cargando: cargandoElResumen } = useResumenHome();
  /* El plazo con el que se nombra el objetivo de ESTA persona («90 días», «3 meses», «1 año»); el resto de Plan lo lee del contexto. */
  const plazo = plazoDelObjetivo(resumen?.duracionDias, resumen?.formacion);
  const diaPrograma = resumen?.diaPrograma ?? 0;
  /* La franja de la fase (2026-12-22): la fase la dice el servidor, igual que en Yo. Sin día o sin una fase conocida no se dibuja. */
  const faseActual = faseEnCurso(resumen?.fase, resumen?.diaPrograma, resumen?.duracionDias);
  const duracionDelPrograma = resumen?.duracionDias ?? DIAS_DEL_PROGRAMA;
  /* Quien ya llegó a su último día sigue usando Plan (2026-12-24): su semana la dice el servidor. Para el resto es `null`. */
  const despuesDelPrograma = useSemanaDespuesDelPrograma(diaPrograma, resumen?.duracionDias);
  const numeroSemana = despuesDelPrograma?.numero ?? semanaDe(diaPrograma, undefined, resumen?.duracionDias);
  /* Memorizado: la hoja del mes recalcula sus semanas cuando cambia este «hoy». */
  const hoyDelMes = useMemo(
    () => (despuesDelPrograma ? ultimoDiaDelPrograma(despuesDelPrograma, resumen?.duracionDias) : undefined),
    [despuesDelPrograma, resumen?.duracionDias],
  );
  const semanaPasadaElPrograma = despuesDelPrograma && despuesDelPrograma.numero > semanasDelProgramaDe(resumen?.duracionDias) ? despuesDelPrograma.numero : undefined;
  /* La misma fila compacta de Hoy (2026-11-01): quien no tiene programa («Haz tu programa de 90 días»), no empezó su programa o ya lo eligió y
     espera («Tu programa empieza el martes 3 de noviembre») lo ve arriba de Plan. Un solo hook y una sola función pura para las dos
     pantallas (`useFilaDelProgramaPropio`). Para quien ya está en su programa no existe y Plan es el de siempre. */
  const programaPropio = useFilaDelProgramaPropio({
    inscrito: resumen?.inscrito,
    diaPrograma: resumen?.diaPrograma,
    duracionDias: resumen?.duracionDias,
    formacion: resumen?.formacion,
  });

  /**
   * La fase del aprendiz, **la que dice el backend**, no una calculada acá.
   *
   * > **Corregido 2026-09-08.** Esto derivaba del día contra un arreglo local de TRES fases
   * > (FUNDACIÓN 1-30 / ACELERACIÓN 31-60 / EXPANSIÓN 61-90) inventado en esta pantalla. El
   * > programa tiene **cuatro**, con contrato firmado cada una, y Hoy y Yo ya las mostraban.
   *
   * Es `null` mientras la respuesta viaja, y también ante una fase que esta versión de la app no
   * conozca. En los dos casos no se dibuja el rótulo: mejor nada que un dato inventado.
   */
  /* `null` mientras la carga no termina o el programa no arranco (dia 0): la arquitectura de
     tiempo no debe mostrar avance inventado, igual que Hoy no muestra un dia que no sabe. */
  // Modal / hoja del objetivo de 90 días
  const [editGoalModalVisible, setEditGoalModalVisible] = useState(false);

  /**
   * «Guardado» en una línea que se va sola, junto al objetivo (2026-10-05). Antes era un diálogo
   * («¡Objetivo actualizado! 🎯», «¡Avance anotado! 🎯») que había que cerrar para seguir, cuando lo
   * que decía ya se veía en la tarjeta. Los errores siguen en diálogo.
   */
  const [confirmacion, setConfirmacion] = useState<{ clave: number; texto: string } | null>(null);
  const confirmar = (texto: string) => {
    setConfirmacion({ clave: Date.now(), texto });
    tacto.logro();
  };

  /**
   * El objetivo de 90 días real del aprendiz, traído del backend, de los tres ejes: el selector de
   * arriba de Objetivos (o la tarjeta que se toca en Prioridades clave) fija cuál se está mirando.
   */
  const objetivos = useRocasMaestras();

  /**
   * El eje de la prioridad principal de la persona, y los tres con ese adelante (pedido del cliente el 2026-09-14; desde la
   * spec 026 sale de su diagnóstico). Sin prioridad —ficha estándar, sin diagnóstico o sin red—, `conPrincipalPrimero` devuelve el
   * orden de siempre.
   */
  const { ejePrincipal, primeraAccion } = usePrioridadPrincipal();
  const ejesOrdenados = useMemo(() => conPrincipalPrimero(EJES, ejePrincipal), [ejePrincipal]);
  /* La primera acción del diagnóstico se sugiere al agendar, en el eje de la prioridad principal (no se agenda sola). */
  const accionSugerida = useMemo(
    () => (ejePrincipal && primeraAccion ? { eje: ejePrincipal, texto: primeraAccion } : null),
    [ejePrincipal, primeraAccion],
  );
  /**
   * **«Cierra tu día»** (spec 033, 2026-10-31, pedido del dueño: «Cerrar el día se mueve a Plan»). Está siempre
   * (decisión 033-3 A): bajo «Acciones que mueven la meta». Desde la spec 026 ya no hay Mapa de Renacimiento que la esconda.
   * El eje de cada acción pendiente de la hoja sale de las acciones de hoy (el servidor no lo manda en el cierre).
   */
  const { user } = useAuth();
  /* Sin programa propio andando no hay objetivos que operar. El servidor responde a todo `/rocks/*`: 404 «Participante no encontrado: <id>» a quien
     no tiene fila (issues #81 y #82) y 403 «Solo un aprendiz opera sus propias rocas» al PERSONAL que tiene la fila pero todavía no empezó su programa
     (#83, `AccesoARocas`); se veía ese texto en rojo en dos tarjetas. Plan muestra entonces su estado vacío con el botón «Empezar mañana». El
     aprendiz con la fila y sin Día 1 sí opera sus rocas (el servidor lo deja): ve Plan como siempre. */
  const sinProgramaPropio = resumen?.inscrito === false || (programaPropio.vista?.tipo === 'elegir' && programaPropio.delPersonal);
  /* La memoria de las lecturas del cierre (hoy y días anteriores) se separa por cuenta Y formación: el cierre de una no es el de la otra (spec 022). */
  const { formacion: formacionDeLaSesion } = useFormacionDeLaSesion();
  const { rocas: rocasDeHoy, fallo: falloLasAccionesDeHoy, leidoEn: accionesLeidasEn, recargar: recargarLasAccionesDeHoy } = useAccionesDeHoy();
  const ejeDeLaAccion = useMemo(() => ejeDeLasAcciones(rocasDeHoy), [rocasDeHoy]);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const accionesRef = useRef<View>(null);
  const interiorRef = useRef<View>(null);
  const movimientoReducido = useReducedMotion();
  /** «Ver mañana en Plan» (decisión 033-2 A, solo mover): lleva el scroll hasta «Acciones que mueven la meta», que ya muestra lo que viene. */
  const verMananaEnPlan = useCallback(() => {
    const scroll = scrollRef.current;
    const destino = accionesRef.current;
    const interior = interiorRef.current;
    if (!scroll || !destino || !interior) return;
    destino.measureLayout(
      interior,
      (_x, y) => scroll.scrollTo({ y: Math.max(0, y - 12), animated: !movimientoReducido }),
      () => undefined,
    );
  }, [movimientoReducido]);

  /**
   * El eje que se está mirando: el que la persona tocó, o —mientras no haya tocado ninguno— el primero del selector, que es el de
   * su prioridad principal (antes arrancaba siempre en Cuerpo aunque la prioridad fuera otra).
   */
  const [ejeElegido, setEjeElegido] = useState<EjeObjetivo | null>(null);
  const ejeAbierto: EjeObjetivo = ejeElegido ?? ejesOrdenados[0] ?? EJE_POR_DEFECTO;
  /**
   * Si se está leyendo la explicación de los tres niveles.
   *
   * Arranca cerrada (2026-09-21, pedido del dueño): lo primero que tiene que verse al entrar es el
   * objetivo y su avance, no cómo funciona el sistema. La explicación no se borró — está a un toque.
   */
  const rocaDeEje = (eje: EjeObjetivo) => objetivos.deEje(eje);
  const rocaAbierta = objetivos.deEje(ejeAbierto);
  /**
   * D-234: una vez definido, el objetivo de 90 días queda fijo (nace del Mapa y no se cambia). La
   * hoja lo muestra de solo lectura y lo único que se escribe es cuánto lleva la persona.
   */
  const objetivoFijo = rocaAbierta != null;
  /** Fijo y sin número (Relaciones, por ejemplo): no hay nada que anotar, así que no hay botón. */
  const sinAvanceQueAnotar = objetivoFijo && rocaAbierta.meta == null;
  /** Spec 026: un objetivo del diagnóstico sin confirmar no pide «anotar avance» sino revisarlo y confirmarlo (una vez). */
  const abiertaPorConfirmar = estaPorConfirmar(rocaAbierta);

  /* El objetivo de ESTE MES para el eje abierto, calculado por el servidor (ver la cabecera de
     `api/planMensualApi.ts`). */
  const planMensual = usePlanMensual();
  const mesDelEjeAbierto = planMensual.mesEnCursoDe(ejeAbierto);
  const planDelEjeAbierto = planMensual.porEje.get(ejeAbierto);
  /* El mes del separador de la ruta: el mismo bloque de cuatro semanas que ya nombra «Planificar mi mes». */
  const numeroMesDeLaRuta = mesDe(diaPrograma, undefined, resumen?.duracionDias);
  const [editandoMes, setEditandoMes] = useState(false);
  /* «Planificar mi mes» (spec 028): una hoja opcional con los tres meses del programa. `pedidoDeOrganizar` le avisa a `PlanDelEje` que la
     persona tocó su semana ahí adentro: abre «Organizar mi semana» de siempre cuando la hoja ya se fue. */
  const [planificandoMes, setPlanificandoMes] = useState(false);
  const [pedidoDeOrganizar, setPedidoDeOrganizar] = useState(0);

  /* Los objetivos que nacieron del diagnóstico y esperan confirmación (spec 026): tarjeta arriba y hoja para revisarlos. */
  const pendientes = useMemo(() => rocasPorConfirmar(objetivos.rocas, ejesOrdenados), [objetivos.rocas, ejesOrdenados]);
  const [revisando, setRevisando] = useState(false);
  /* Lo que abre «la meta» del eje, con el mismo criterio que su línea: por confirmar, la revisión; fija y sin número, nada. */
  const alTocarLaMeta = abiertaPorConfirmar ? () => setRevisando(true) : sinAvanceQueAnotar ? undefined : () => openEditGoalModal();
  /* Lo que las hojas de la ruta se piden entre sí (spec 058): la semana de ahora para «Mi meta» y el mes con el que se abre su plan. */
  const [semanaDelEje, setSemanaDelEje] = useState<{ numero: number; titulo: string | null; alAbrir: () => void } | null>(null);
  const [mesPedido, setMesPedido] = useState<number | undefined>(undefined);
  const planificarElMes = (mes?: number) => {
    setMesPedido(mes);
    setPlanificandoMes(true);
  };
  const confirmarObjetivos = async (items: ObjetivoParaConfirmar[]) => {
    const resultado = await objetivos.confirmar(items);
    if (resultado.ok) {
      setRevisando(false);
      confirmar(`Tus objetivos de ${plazo} quedaron confirmados.`);
    }
    return resultado;
  };

  const cifraDelMesAbierto =
    mesDelEjeAbierto?.cifra != null && planDelEjeAbierto
      ? cifraEscrita(mesDelEjeAbierto.cifra, planDelEjeAbierto.unidad, planDelEjeAbierto.unidadAdelante)
      : null;

  /* La misma cifra, un escalón más abajo: lo que falta del mes repartido entre las semanas que
     quedan, recalculado contra el avance real. */
  const cifraDeLaSemanaAbierta =
    planDelEjeAbierto?.semana
      ? cifraEscrita(planDelEjeAbierto.semana.cifra, planDelEjeAbierto.unidad, planDelEjeAbierto.unidadAdelante)
      : null;

  /**
   * Cambiar de eje sin salir de Objetivos (2026-10-05, decisión del dueño). Antes, para pasar de
   * Cuerpo a Negocio había que volver a Plan y tocar la otra tarjeta. La confirmación de un guardado
   * se va con el eje: hablaba del otro objetivo.
   */
  const cambiarEje = (eje: EjeObjetivo) => {
    setEjeElegido(eje);
    setConfirmacion(null);
  };

  /**
   * Entrada desde la alarma de una acción con hora (D-218, 2026-09-28): la deja `AbridorDeAvisos` con
   * `abrirObjetivosEje` (y la fecha de la acción). Se consume una vez, como `abrirEventoId` en
   * Comunidad. Sin eje, se abre el que estaba.
   */
  const route = useRoute();
  const navigation = useNavigation();
  /* «Mi recorrido» se cierra al salir de Plan o si llega un aviso que abre algo de Plan. */
  useEffect(() => (navigation as unknown as { addListener?: (e: string, f: () => void) => () => void }).addListener?.('blur', () => setEnRecorrido(false)), [navigation]);
  useEffect(() => {
    if (route.params) setEnRecorrido(false);
  }, [route.params]);
  /* Spec 031: el aviso «tu análisis está listo» deja `abrirOchentaVeinte` (SEMANA o MES). Se consume una vez; la hoja se abre en cuanto
     el Plan del eje está montado (con el Mapa activo). */
  const [ochentaVeinteAlAbrir, setOchentaVeinteAlAbrir] = useState<'SEMANA' | 'MES' | null>(null);
  useEffect(() => {
    const params = route.params as { abrirOchentaVeinte?: 'SEMANA' | 'MES' } | undefined;
    if (!params?.abrirOchentaVeinte) return;
    setOchentaVeinteAlAbrir(params.abrirOchentaVeinte === 'MES' ? 'MES' : 'SEMANA');
    (navigation as unknown as { setParams: (p: Record<string, unknown>) => void }).setParams({ abrirOchentaVeinte: undefined });
  }, [route.params, navigation]);
  useEffect(() => {
    const params = route.params as { abrirObjetivosFecha?: string; abrirObjetivosEje?: EjeObjetivo | null; abrirObjetivosCompletar?: boolean; abrirObjetivosAccion?: string } | undefined;
    if (!params?.abrirObjetivosFecha) return;
    if (params.abrirObjetivosEje) setEjeElegido(params.abrirObjetivosEje);
    // Spec 059 FR-015: el toque de una fila del widget quiere COMPLETAR; se espera una lectura de las acciones de hoy posterior al toque.
    if (params.abrirObjetivosCompletar && params.abrirObjetivosEje) {
      setCompletarPedido({ eje: params.abrirObjetivosEje, fecha: params.abrirObjetivosFecha, accionId: params.abrirObjetivosAccion, desde: Date.now() });
      // Con Plan ya enfocado el foco no vuelve a llegar y nadie relee: sin este pedido, el segundo toque del widget esperaba para siempre (#280).
      void recargarLasAccionesDeHoy();
    }
    (navigation as unknown as { setParams: (p: Record<string, unknown>) => void })
      .setParams({ abrirObjetivosFecha: undefined, abrirObjetivosEje: undefined, abrirObjetivosCompletar: undefined, abrirObjetivosAccion: undefined });
  }, [route.params, navigation, recargarLasAccionesDeHoy]);
  /* Spec 059 FR-015: con la lectura fresca se abre la hoja «Marcar como hecha» de la primera acción pendiente de hoy en ese eje, por el
     mismo camino que tocarla en «Acciones que mueven la meta» (la hoja de evidencia sobre Plan, #270). Se consume una vez; sin pendiente, o con la
     lectura caída, Plan queda en el eje. */
  /* La acción cuya hoja de evidencia se abre sobre Plan (la atiende `PlanDelEje`); `n` distingue dos pedidos de la misma acción. */
  const [accionACumplir, setAccionACumplir] = useState<{ accion: RocaDiariaApi; n: number } | null>(null);
  const [completarPedido, setCompletarPedido] = useState<{ eje: EjeObjetivo; fecha: string; accionId?: string; desde: number } | null>(null);
  useEffect(() => {
    if (!completarPedido) return;
    if (falloLasAccionesDeHoy) {
      setCompletarPedido(null);
      return;
    }
    if (accionesLeidasEn < completarPedido.desde) return;
    setCompletarPedido(null);
    const accion = accionQueAbreElToque(rocasDeHoy, completarPedido.eje, completarPedido.fecha, completarPedido.accionId);
    // 2026-11-28 (#270): la hoja de evidencia se abre ENCIMA de Plan (la pide `PlanDelEje`), ya no se navega a Entrenar.
    if (accion) setAccionACumplir({ accion, n: Date.now() });
  }, [completarPedido, accionesLeidasEn, falloLasAccionesDeHoy, rocasDeHoy]);

  /* Spec 058 FR-028: la celebración del fin del programa, una sola vez; desde «Mi recorrido» se vuelve a ver. */
  const celebracion = useCelebracionDelFinal({
    userId: user?.id,
    nombre: user?.name,
    resumen,
    ejes: ejesOrdenados,
    rocas: objetivos.rocas,
    rocasListas: !objetivos.cargando && !objetivos.error,
    accionesDeHoy: { leidas: accionesLeidasEn > 0 && !falloLasAccionesDeHoy && rocasDeHoy !== null, rocas: rocasDeHoy ?? [] },
  });

  // =========================================================================
  // GESTOS TÁCTILES DEL SISTEMA (BACKHANDLER)
  // =========================================================================
  useSystemBackHandler(() => {
    if (revisando) {
      setRevisando(false);
      return true;
    }
    return false;
  }, revisando);
  useSystemBackHandler(
    useCallback(() => {
      setEnRecorrido(false);
      return true;
    }, []),
    enRecorrido,
  );

  // =========================================================================
  // HANDLERS
  // =========================================================================
  /**
   * Abre el editor del objetivo de 90 días del eje que se está mirando. Prellena con lo guardado; si
   * el aprendiz todavía no lo definió, los campos arrancan vacíos.
   */
  const openEditGoalModal = (_eje: EjeObjetivo = ejeAbierto) => {
    setEditGoalModalVisible(true);
  };

  /**
   * «Escribir mis objetivos» (la semana está bloqueada hasta tener los tres de 90 días): abre el editor del primer eje, en el
   * orden de la pantalla, que todavía no tiene objetivo. Sin Mapa ni diagnóstico, así se llega a ellos (spec 026).
   */
  const definirObjetivos = () => {
    const faltante = ejesOrdenados.find(eje => rocaDeEje(eje) == null);
    if (!faltante) return;
    if (faltante !== ejeAbierto) cambiarEje(faltante);
    openEditGoalModal(faltante);
  };

  /** Un guardado que el servidor rechazó: su mensaje tal cual (el de `ROCA_MAESTRA_FIJA` incluido). */
  const avisarGuardadoFallido = (resultado: { mensaje: string }) => {
    Alert.alert('No se pudo guardar', resultado.mensaje);
  };

  /**
   * Guarda lo que armó `HojaDelObjetivo` con el mismo pedido de siempre (`PUT /api/v1/rocks/master/{eje}`): el objetivo nuevo en tres pasos
   * o, con el objetivo ya fijo (D-234), solo el avance nuevo. Si el servidor lo rechaza (`409 ROCA_MAESTRA_FIJA`, un 400), su mensaje se
   * muestra tal cual. Dice si quedó guardado.
   */
  const guardarDesdeLaHoja = async (definicion: DefinicionRocaMaestra): Promise<boolean> => {
    const eraFijo = objetivoFijo;
    const resultado = await objetivos.definir(ejeAbierto, definicion);
    if (!resultado.ok) {
      avisarGuardadoFallido(resultado);
      return false;
    }
    setEditGoalModalVisible(false);
    confirmar(eraFijo ? 'Tu avance quedó anotado.' : `Tu objetivo de ${plazo} quedó guardado.`);
    return true;
  };

  // `principalPercent` se eliminó: el porcentaje lo calcula el backend y viaja en la respuesta, para
  // que no haya dos versiones de la misma regla (incluido el tope al 100 %).

  const cierreDelDia = user?.id ? (
    <CierreEnPlan
      cuentaId={llaveDeLasVistas(user.id, formacionDeLaSesion)}
      diaPrograma={diaPrograma > 0 ? diaPrograma : null}
      habitosHoy={resumen?.habitosHoy ?? null}
      ejeDe={ejeDeLaAccion}
      puedeVerManana
      onVerManana={verMananaEnPlan}
      comoRuta={vistaDelPlan !== 'anterior'}
    />
  ) : null;

  const estiloDelContenido = [
    styles.content,
    {
      paddingHorizontal: horizontalPadding,
      maxWidth: contentMaxWidth,
      alignSelf: isTablet ? ('center' as const) : ('stretch' as const),
      width: isTablet ? ('100%' as const) : undefined,
    },
  ];
  return (
    <ConPaleta paleta={paleta}>
    <PlazoDelObjetivoProvider duracionDias={resumen?.duracionDias} formacion={resumen?.formacion}>
    {/* El fondo llega hasta el borde del teléfono, por detrás de la barra: de noche en Navidad Plan tiene su propio azul y ahí abajo se veía el de la app. */}
    <SafeAreaView edges={BORDES_DE_UNA_PESTANA} style={{ flex: 1, backgroundColor: c.bg, marginBottom: -espacioDeLaBarra, paddingBottom: espacioDeLaBarra }}>
      {/* Cabecera (2026-10-31, pedido del dueño: «en Plan replica este formato»): «Plan» grande y debajo, en dorado, la dirección
          de los 90 días. La maqueta traía una diana arriba a la derecha: no se dibuja, no tiene una acción clara. */}
      {rutaActiva ? (
        /* Como ruta: «Plan» con el engranaje, sin subtítulo (FR-003). */
        enRecorrido ? null : (
          <CabeceraDePlan onPressRight={() => setPedidoDeAjustes(n => n + 1)} rotuloRight="Planificar" etiquetaRight="Planificar: tus objetivos, tus acciones y tus recordatorios" />
        )
      ) : cargandoLaVista ? (
        <ScreenHeader title="Plan" />
      ) : (
        <>
          <ScreenHeader title="Plan" />
          <Text style={[t.body, { color: c.goldInk, paddingHorizontal: horizontalPadding, marginTop: -2 }]}>{`Tu dirección en ${plazo}`}</Text>
        </>
      )}

      {enRecorrido && rutaActiva ? (
        <MiRecorrido fase={resumen?.fase} dia={diaPrograma} duracionDias={duracionDelPrograma} numeroSemana={numeroSemana} alVolver={() => setEnRecorrido(false)} alVerCelebracion={celebracion.terminado ? celebracion.abrir : undefined} />
      ) : null}

      {/* Plan sigue montado detrás de «Mi recorrido»: al volver está como se dejó y no se relee. */}
      <ScrollBajoLaBarra
        {...barraAlDesplazar}
        ref={scrollRef}
        innerViewRef={interiorRef as React.RefObject<View>}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={estiloDelContenido}
        style={enRecorrido && rutaActiva ? styles.escondido : undefined}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pantalla}>
          {cargandoLaVista ? <EsqueletoDeLaRuta /> : null}
          <View style={cargandoLaVista ? styles.escondido : styles.contenidoDelPlan}>
          {/* El programa propio, arriba de todo y sin hueco cuando no hay nada que decir (el hook ya sabe si hay fila). Sin programa propio el
              estado vacío ya trae su botón «Empezar mañana»: la fila solo queda si hubo un fallo al comprobar y hay que reintentar. */}
          {programaPropio.visible && (!sinProgramaPropio || programaPropio.error !== null) ? <FilaDelProgramaPropio programa={programaPropio} /> : null}

          {sinProgramaPropio ? (
            <PlanSinPrograma alElegirDiaUno={programaPropio.alElegirDiaUno} />
          ) : (
            <>
          {/* Spec 026: mientras haya objetivos del diagnóstico por confirmar, lo primero es revisarlos. Al confirmarlos desaparece. */}
          {pendientes.length > 0 ? <TarjetaRevisaTusObjetivos cantidad={pendientes.length} alRevisar={() => setRevisando(true)} /> : null}

          {/* El eje elegido manda sobre todo lo de abajo; el de la prioridad principal de la persona va primero. */}
          <EntradaDePantalla pantalla="plan" indice={0} lista={!cargandoLaVista}>
            {rutaActiva ? (
              <PestanasDeEje ejes={ejesOrdenados} valor={ejeAbierto} onCambiar={cambiarEje} />
            ) : (
            <ControlSegmentado
              opciones={ejesOrdenados.map(eje => ({
                valor: eje,
                etiqueta: ETIQUETA_CORTA_EJE[eje],
                accessibilityLabel: ETIQUETA_EJE[eje],
                icono: iconoDelEje(eje),
              }))}
              valor={ejeAbierto}
              onCambiar={cambiarEje}
              achicarTexto
              accessibilityLabel="Eje de tu plan"
            />
            )}
          </EntradaDePantalla>

          <EntradaDePantalla pantalla="plan" indice={1} lista={!cargandoLaVista} style={styles.contenidoDelPlan}>
            {!rutaActiva ? (
            <>
            {/* c. El objetivo de 90 días. Los «…» abren la hoja de siempre: escribir el objetivo (si falta) o anotar el avance
                (si ya quedó fijo, D-234). Sin avance que anotar no se dibujan. */}
            <TarjetaDelObjetivo
              roca={rocaAbierta}
              cargando={objetivos.cargando}
              error={objetivos.error}
              cifraDelMes={cifraDelMesAbierto}
              alAbrirOpciones={abiertaPorConfirmar ? () => setRevisando(true) : sinAvanceQueAnotar ? undefined : () => openEditGoalModal()}
              alCambiarElMes={() => setEditandoMes(true)}
            />

            <BotonPlanificarMes mesEnCurso={resumen ? etiquetaDelMes(mesDe(diaPrograma, undefined, resumen?.duracionDias), resumen?.duracionDias) : null} onPress={() => setPlanificandoMes(true)} />
            </>
            ) : (
            <>
            <LineaDeLaMeta
              roca={rocaAbierta}
              cargando={objetivos.cargando}
              error={objetivos.error}
              plazo={plazo}
              alTocar={alTocarLaMeta}
            />
            {/* 2026-11-28: sin separador del mes; «Planificar mi mes» se abre desde el engranaje (HojaPlanificaTusObjetivos). */}
            {faseActual && diaPrograma > 0 ? (
              <FranjaDeLaFase
                numero={faseActual.numero as FaseConDibujo}
                nombre={faseActual.nombre}
                dia={diaPrograma}
                duracionDias={duracionDelPrograma}
                alTocar={() => setEnRecorrido(true)}
              />
            ) : !resumen && cargandoElResumen ? (
              <HuecoDeLaFranja />
            ) : null}
            </>
            )}
          </EntradaDePantalla>

          {confirmacion && (
            <ConfirmacionEnLinea key={confirmacion.clave} texto={confirmacion.texto} onTerminar={() => setConfirmacion(null)} />
          )}

          {/* d a g: «Esta semana», «Acciones que mueven la meta», «Tu 80/20» y «Organizar mi semana ›». */}
          <EntradaDePantalla pantalla="plan" indice={2} lista={!cargandoLaVista}>
            <PlanDelEje
              maestras={objetivos.rocas}
              cargandoMetas={objetivos.cargando && objetivos.rocas.length === 0}
              numeroSemana={numeroSemana}
              diaPrograma={diaPrograma}
              duracionDias={resumen?.duracionDias}
              despuesDelPrograma={despuesDelPrograma}
              ejeAbierto={ejeAbierto}
              objetivoSugeridoDe={planMensual.objetivoSugeridoDe}
              accionSugerida={accionSugerida}
              onDefinirObjetivos={definirObjetivos}
              pedidoDeOrganizar={pedidoDeOrganizar}
              cierre={cierreDelDia}
              registrarLasAcciones={accionesRef}
              abrirOchentaVeinte={ochentaVeinteAlAbrir}
              alAbrirOchentaVeinte={() => setOchentaVeinteAlAbrir(null)}
              pedidoDeAjustes={pedidoDeAjustes}
              accionACumplir={accionACumplir}
              alAtenderLaAccion={() => setAccionACumplir(null)}
              alCumplirUna={() => void recargarLasAccionesDeHoy()}
              metaDelMes={mesDelEjeAbierto?.cifra ?? null}
              ruta={
                vistaDelPlan !== 'anterior'
                  ? {
                      numeroMes: numeroMesDeLaRuta,
                      planDelEje: planDelEjeAbierto,
                      onPlanificarMes: () => planificarElMes(),
                      onVerElMes: planificarElMes,
                      onVerLaMeta: alTocarLaMeta,
                      onActualizarAvance: rocaAbierta?.meta != null && !abiertaPorConfirmar ? () => openEditGoalModal() : undefined,
                      alSaberLaSemana: setSemanaDelEje,
                    }
                  : undefined
              }
            />
          </EntradaDePantalla>

                      </>
          )}
          </View>
        </View>
      </ScrollBajoLaBarra>

      {celebracion.contenido ? (
        <PantallaDeCelebracion
          contenido={celebracion.contenido}
          alCerrar={celebracion.cerrar}
          acciones={{
            compartir: celebracion.contenido.escena === 'final',
            alVerMiRecorrido: rutaActiva ? () => { celebracion.cerrar(); setEnRecorrido(true); } : undefined,
            alAnotarMiAvance:
              celebracion.contenido.escena === 'casi' && celebracion.meta && !estaPorConfirmar(celebracion.meta)
                ? () => {
                    const eje = celebracion.meta?.eje;
                    celebracion.cerrar();
                    if (!eje) return;
                    cambiarEje(eje);
                    openEditGoalModal(eje);
                  }
                : undefined,
          }}
        />
      ) : null}

      {/* HOJA: REVISAR Y CONFIRMAR LOS OBJETIVOS QUE NACIERON DEL DIAGNÓSTICO (spec 026) */}
      <HojaConfirmarObjetivos
        visible={revisando && pendientes.length > 0}
        pendientes={pendientes}
        guardando={objetivos.guardando}
        alCerrar={() => setRevisando(false)}
        alConfirmar={confirmarObjetivos}
      />

      {/* HOJA: EL OBJETIVO DE 90 DÍAS en tres pasos, o «Anota tu avance» si ya quedó fijo (spec 058 FR-015). */}
      <HojaDelObjetivo
        visible={editGoalModalVisible}
        alCerrar={() => setEditGoalModalVisible(false)}
        eje={ejeAbierto}
        roca={rocaAbierta}
        plazo={plazo}
        duracionDias={resumen?.duracionDias}
        guardando={objetivos.guardando}
        alGuardar={guardarDesdeLaHoja}
        alPlanificarElMes={rutaActiva ? () => planificarElMes() : undefined}
        semana={rutaActiva ? (semanaDelEje ?? undefined) : undefined}
      />

      {/* HOJA: PLANIFICAR MI MES (spec 028): el objetivo de cada mes del programa y sus semanas */}
      <PlanDelMesModal
        visible={planificandoMes}
        alCerrar={() => setPlanificandoMes(false)}
        eje={ejeAbierto}
        diaPrograma={diaPrograma}
        duracionDias={resumen?.duracionDias}
        maestras={objetivos.rocas}
        planMensual={planMensual}
        onOrganizarSemana={() => setPedidoDeOrganizar(n => n + 1)}
        mesInicial={mesPedido}
        semanaActual={semanaPasadaElPrograma}
        hoy={hoyDelMes}
        conSelector={!rutaActiva}
        onVerLaMeta={rutaActiva ? alTocarLaMeta : undefined}
      />

      {/* HOJA: CORREGIR A MANO EL OBJETIVO DEL MES */}
      <EditarObjetivoDelMesModal
        visible={editandoMes}
        mes={mesDelEjeAbierto}
        unidad={planDelEjeAbierto?.unidad ?? ''}
        guardando={planMensual.guardando}
        onCerrar={() => setEditandoMes(false)}
        onGuardar={async cifra => {
          if (!mesDelEjeAbierto) return;
          /* El título es obligatorio en el servidor y acá no se pide: este tramo es un número, no
             una frase. Se arma con el rótulo que ya usa la tarjeta. */
          const resultado = await planMensual.guardarMes(ejeAbierto, mesDelEjeAbierto.numeroMes, {
            titulo: `Objetivo del mes ${mesDelEjeAbierto.numeroMes}`,
            cifra,
            unidad: planDelEjeAbierto?.unidad ?? '',
          });
          setEditandoMes(false);
          if (!resultado.ok) Alert.alert('El objetivo de este mes', resultado.mensaje);
        }}
      />
    </SafeAreaView>
    </PlazoDelObjetivoProvider>
    </ConPaleta>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: space.screenX,
    paddingBottom: ESPACIO_PARA_LANZADOR,
  },
  /** El eje elegido, su objetivo y lo de la semana: tarjetas una debajo de otra, con aire entre ellas. */
  pantalla: { gap: 14, paddingTop: 12, paddingBottom: 28 },
  contenidoDelPlan: { gap: 14 },
  /** #269: lo que se está leyendo pero todavía no se muestra (queda montado para que sus pedidos ya viajen). */
  escondido: { display: 'none' },
});
