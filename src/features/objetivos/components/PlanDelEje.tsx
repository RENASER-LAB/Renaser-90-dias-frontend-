import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Alert } from '../../../components/Alerta';
import { GoldButton } from '../../../components/GoldButton';
import { useAuth } from '../../../context/AuthContext';
import { useRocasDiarias } from '../hooks/useRocasDiarias';
import { useRocasSemanales } from '../hooks/useRocasSemanales';
import { useCumplirUnaAccion } from '../hooks/useCumplirUnaAccion';
import type { CierreRocaSemanal, EjeObjetivo, ItemPlanDiario, ItemPlanSemanal, RocaDiariaApi, RocaMaestraApi } from '../types/objetivos.types';
import { EJES, ETIQUETA_EJE } from '../types/objetivos.types';
import { accionesDelEje, agendadasDeDiasQueVienen, avanceDeLasAcciones, unirAcciones } from '../utils/planPrincipal';
import type { SugerenciaDeAccion } from '../utils/accionesPropias';
import { ventanaSemanalAbierta } from '../utils/ventanasDePlanificacion';
import { semanaAPlanificar } from '../utils/periodoDelPrograma';
import { fechasDeLaSemanaEnCurso, semanaQueSeArmaDespues, type SemanaDespuesDelPrograma } from '../utils/despuesDelPrograma';
import { AgendarAccionesModal } from './AgendarAccionesModal';
import { HojaSemanaQueViene } from './HojaSemanaQueViene';
import { PlanSemanalModal } from './PlanSemanalModal';
import { RecordatoriosDeLasAcciones, SincronizadorDeAlarmasDeLaRuta } from './RecordatoriosDeLasAcciones';
import { RevisionSemanalModal } from './RevisionSemanalModal';
import { AccionesQueMuevenLaMeta, HojaOchentaVeinte, TarjetaEstaSemana, TarjetaOchentaVeinte } from './TarjetasDelPlan';
import { ContenidoDeLaRuta } from './ContenidoDeLaRuta';
import { useVistaDeLaSemana } from '../preferencias/vistaDeLaSemana';
import { HojaPlanificaTusObjetivos } from './HojaPlanificaTusObjetivos';
import { PantallaDeCelebracion } from '../celebracion/PantallaDeCelebracion';
import { useCelebracionDeSemana } from '../celebracion/hooks/useCelebracionDeSemana';
import type { PlanMensualDelEje } from '../api/planMensualApi';
import { usePlazoDelObjetivo } from '../context/PlazoDelObjetivo';
import { fechasDeLaSemanaDelPrograma, rangoDeFechas, rangoDeLaHoja } from '../utils/mesDelPrograma';
import { loQueViene, metaEnPocasPalabras, motivoDelCandado, objetivoCortoDelMes, type ItemDeLoQueViene, type NivelDeLaRuta } from '../utils/rutaDelPlan';

/** Lo que `PlanScreen` le da a `PlanDelEje` solo cuando Plan se dibuja como ruta (spec 058). */
export interface DatosDeLaRuta {
  numeroMes: number;
  planDelEje?: PlanMensualDelEje;
  onPlanificarMes: () => void;
  /** El plan del mes abierto en ese mes (una fila de «Lo que viene»). */
  onVerElMes: (mes: number) => void;
  /** «Mi meta» del eje (o su revisión); `undefined` si no hay nada que abrir (mismo criterio que la línea de la meta). */
  onVerLaMeta?: () => void;
  /** «Mi meta» solo si el eje tiene un avance que anotar. */
  onActualizarAvance?: () => void;
  /** La semana de ahora del eje, para «Mi meta»; `null` mientras no se sabe (nunca se dice «Sin armar» sin haberla leído). */
  alSaberLaSemana: (semana: { numero: number; titulo: string | null; alAbrir: () => void } | null) => void;
}

/**
 * Lo de DEBAJO del objetivo de 90 días en la pantalla principal de Plan (2026-10-31): «Esta semana», «Acciones que mueven la
 * meta», «Tu 80/20» y el botón «Organizar mi semana ›». Reemplaza a `NivelesDelPlan` (que armaba `TarjetaPlanSemanal` y
 * `TarjetaAccionesDelDia`): conserva TODAS sus funciones —armar la semana, revisarla, agendar, los recordatorios de las
 * acciones— con otro formato.
 *
 * Qué abre cada cosa:
 *  - «Arma tu semana» y, sin objetivo semanal en este eje, «Organizar mi semana ›`: el asistente de la semana (`PlanSemanalModal`).
 *    El domingo arma la semana que empieza (D-203), con la misma regla de antes.
 *  - Con el eje ya armado, «Organizar mi semana ›» abre «Agendar» (`AgendarAccionesModal`): organizar la semana es repartir sus acciones.
 *  - Tocar una acción de HOY abre la hoja de evidencia ENCIMA de Plan (`useCumplirUnaAccion`, la misma de Entrenar; 2026-11-28, #270): no se
 *    navega, y al entregar la lista se relee y el nivel hace su pop. Una que viene abre «Agendar».
 *  - «Cerrar este objetivo con mi revisión»: `RevisionSemanalModal`.
 *
 * Se monta una sola vez por visita a Plan: antes cada tarjeta leía por su cuenta (`GET /rocks/weekly` dos veces, `today` dos
 * veces); ahora son `weekly`, `today`, `tomorrow` y `upcoming`, una vez por foco.
 */
export function PlanDelEje({
  maestras,
  cargandoMetas = false,
  numeroSemana,
  diaPrograma,
  duracionDias,
  despuesDelPrograma,
  ejeAbierto,
  objetivoSugeridoDe,
  pedidoDeOrganizar = 0,
  cierre,
  registrarLasAcciones,
  abrirOchentaVeinte = null,
  alAbrirOchentaVeinte,
  accionSugerida = null,
  onDefinirObjetivos,
  ruta,
  pedidoDeAjustes = 0,
  metaDelMes = null,
  accionACumplir = null,
  alAtenderLaAccion,
  alCumplirUna,
}: {
  /** El toque del widget (spec 059 FR-015): una acción de hoy cuya hoja de evidencia se abre sobre Plan, una vez por pedido (`n`). */
  accionACumplir?: { accion: RocaDiariaApi; n: number } | null;
  alAtenderLaAccion?: () => void;
  /** Se cumplió una acción desde la hoja: quien lee aparte las acciones de hoy (y el widget) las relee. */
  alCumplirUna?: () => void;
  /** La cifra del objetivo de ESTE mes para el eje abierto (la del servidor): la vista Mes de «Tu 80/20» la compara con tu ritmo. */
  metaDelMes?: number | null;
  /** Con datos, Plan se dibuja como ruta de niveles (spec 058, `plan.ruta`); sin ellos, como siempre. */
  ruta?: DatosDeLaRuta;
  /** Un contador: cada vez que sube, se abre «Planifica tus objetivos» (el engranaje de la cabecera). */
  pedidoDeAjustes?: number;
  maestras: RocaMaestraApi[];
  /** Las metas se están leyendo y todavía no hay ninguna. */
  cargandoMetas?: boolean;
  numeroSemana: number;
  diaPrograma: number;
  /** La duración del programa de esta persona (90 o 365): de ella sale la última semana. Sin dato, la de siempre. */
  duracionDias?: number | null;
  /** La semana según el servidor, solo para quien ya llegó a su último día (2026-12-24). */
  despuesDelPrograma?: SemanaDespuesDelPrograma | null;
  ejeAbierto: EjeObjetivo;
  objetivoSugeridoDe: (eje: EjeObjetivo) => string;
  /**
   * Un contador: cada vez que sube, se abre «Organizar mi semana» como si se hubiera tocado el botón (spec 028: «Planificar mi mes» lo
   * pide al tocar la semana de ahora). Sin él, o en 0, no hace nada.
   */
  pedidoDeOrganizar?: number;
  /**
   * «Cierra tu día» (spec 033): una tarjeta del día completo que Plan dibuja justo bajo «Acciones que mueven la meta», porque
   * cerrar es lo último que se hace con ellas. No depende del eje elegido.
   */
  cierre?: React.ReactNode;
  /** El lugar de «Acciones que mueven la meta», para que «Ver mañana en Plan» lleve el scroll hasta ahí. */
  registrarLasAcciones?: React.Ref<View>;
  /** Spec 031: el aviso «tu análisis está listo» pide abrir «Tu 80/20» en la semana o el mes. Se consume una vez (`alAbrirOchentaVeinte`). */
  abrirOchentaVeinte?: 'SEMANA' | 'MES' | null;
  alAbrirOchentaVeinte?: () => void;
  /** La primera acción del diagnóstico de la persona, para ofrecerla al agendar (eje de su prioridad principal). */
  accionSugerida?: SugerenciaDeAccion | null;
  /** «Escribir mis objetivos»: la semana está bloqueada hasta tener los tres de 90 días. Abre el editor del primero que falta. */
  onDefinirObjetivos?: () => void;
}) {
  const { user } = useAuth();
  /* Lista o camino (2026-12-22): se recuerda por cuenta. */
  const [vistaDeLaSemana, alternarVista] = useVistaDeLaSemana(user?.id);
  const semanal = useRocasSemanales(maestras);
  // El domingo se arma la semana que EMPIEZA (D-203): se lee aparte, y solo ese día.
  const semanaQueSeArma = despuesDelPrograma
    ? semanaQueSeArmaDespues(despuesDelPrograma.numero)
    : semanaAPlanificar(diaPrograma, undefined, duracionDias);
  const armaLaQueEmpieza = semanaQueSeArma !== numeroSemana;
  const queEmpieza = useRocasSemanales(maestras, semanaQueSeArma, armaLaQueEmpieza);
  const diaria = useRocasDiarias();
  /* Issue #298: con la app abierta de una semana a otra, el plan se vuelve a leer; antes quedaba el de la semana pasada. */
  const recargarSemana = semanal.recargar;
  const semanaLeida = useRef(numeroSemana);
  useEffect(() => {
    if (semanaLeida.current === numeroSemana) return;
    semanaLeida.current = numeroSemana;
    void recargarSemana();
  }, [numeroSemana, recargarSemana]);

  const [armando, setArmando] = useState(false);
  const [revisando, setRevisando] = useState<EjeObjetivo | null>(null);
  const [agendando, setAgendando] = useState(false);
  /** Spec 048 (#183): el día en que se abre «Agendar» (el de la acción que se tocó); `null` = el último que estaba. */
  const [diaAlAgendar, setDiaAlAgendar] = useState<string | null>(null);
  const abrirAgendar = (fecha: string | null = null) => {
    setDiaAlAgendar(fecha);
    setAgendando(true);
    // #185: si lo agendado de la semana no se pudo leer, se vuelve a pedir al abrir la hoja (agendar sin verlo lo borraría).
    if (diaria.agendadasLeidas === false) void diaria.recargar();
  };
  const [ochentaVeinte, setOchentaVeinte] = useState(false);
  /* Spec 058: «Planifica tus objetivos» (engranaje). Se abre cada vez que sube `pedidoDeAjustes`. */
  const [ajustes, setAjustes] = useState(false);
  const ajustesAtendidos = useRef(pedidoDeAjustes);
  useEffect(() => {
    if (pedidoDeAjustes === ajustesAtendidos.current) return;
    ajustesAtendidos.current = pedidoDeAjustes;
    setAjustes(true);
  }, [pedidoDeAjustes]);
  const plazo = usePlazoDelObjetivo();
  const [vistaInicialDeLaHoja, setVistaInicialDeLaHoja] = useState<'SEMANA' | 'MES' | undefined>(undefined);
  useEffect(() => {
    if (!abrirOchentaVeinte) return;
    setVistaInicialDeLaHoja(abrirOchentaVeinte);
    setOchentaVeinte(true);
    alAbrirOchentaVeinte?.();
  }, [abrirOchentaVeinte, alAbrirOchentaVeinte]);

  const seArma = armaLaQueEmpieza ? queEmpieza : semanal;
  const paraAgendar = armaLaQueEmpieza ? queEmpieza : semanal;
  const puedeAgendar = estaArmada(paraAgendar);
  const hayPlanSemanal = estaArmada(semanal) || puedeAgendar;

  const todas = useMemo(() => unirAcciones(diaria.hoy, diaria.manana, diaria.agendadas), [diaria.hoy, diaria.manana, diaria.agendadas]);
  const delEje = useMemo(() => accionesDelEje(todas, ejeAbierto), [todas, ejeAbierto]);
  const hoyIso = diaria.hoyDelServidor;
  /* Spec 048 (#183): lo agendado sin señal que todavía no llegó, para que «Agendar» lo cuente y lo muestre. */
  const enEsperaDeAgendar = useMemo(() => todas.filter(a => a.pendienteDeEnvio === true), [todas]);
  /* #185: lo que el servidor ya tiene en los días que vienen, para que «Agendar» lo muestre y lo mande otra vez (agendar reemplaza el día). */
  const delServidorDeAgendar = useMemo(() => agendadasDeDiasQueVienen(todas, diaria.hoy, hoyIso), [todas, diaria.hoy, hoyIso]);
  const deHoyDelEje = delEje.filter(a => hoyIso !== null && a.fecha === hoyIso);
  const avance = avanceDeLasAcciones(delEje, hoyIso);
  // Con error de lectura no se pasa la lista: una vacía por falla quitaría alarmas que siguen valiendo.
  const rocasParaAlarmas = useMemo(
    () => (diaria.cargando || diaria.error ? undefined : [...diaria.hoy, ...diaria.manana]),
    [diaria.cargando, diaria.error, diaria.hoy, diaria.manana],
  );

  const rocaDeLaSemana = semanal.deEje(ejeAbierto);
  const rocaQueEmpieza = armaLaQueEmpieza ? queEmpieza.deEje(ejeAbierto) : null;
  const ejeSinObjetivoDeLaSemana =
    seArma.estado !== 'bloqueada' && seArma.estado !== 'cargando' && seArma.deEje(ejeAbierto) == null;

  const guardarPlan = async (items: ItemPlanSemanal[]) => {
    const resultado = await seArma.planificar(items);
    setArmando(false);
    if (!resultado.ok) Alert.alert('Tu plan de la semana', resultado.mensaje);
  };
  /* Spec 058 FR-029: una vez por semana, al cerrar la última área armada; no al volver a editarla. */
  const celebracionDeSemana = useCelebracionDeSemana();
  const guardarRevision = async (cierre: CierreRocaSemanal) => {
    const roca = revisando ? semanal.deEje(revisando) : null;
    if (!roca) return;
    /* Las otras áreas armadas y su nota, antes de guardar. */
    const otras = semanal.porEje.filter(x => x.roca.id !== roca.id);
    const esLaUltima = roca.autoevaluacionFin == null && otras.every(x => x.roca.autoevaluacionFin != null);
    const resultado = await semanal.cerrar(roca.id, cierre);
    if (resultado.ok && revisando && esLaUltima) {
      const notas = [...otras.map(x => x.roca.autoevaluacionFin as number), cierre.autoevaluacionFin];
      celebracionDeSemana.preparar({
        numeroSemana: roca.numeroSemana,
        ejes: [...otras.map(x => x.eje), revisando],
        nota: notas.reduce((suma, n) => suma + n, 0) / notas.length,
        correccion: cierre.correccion,
      });
    }
    setRevisando(null);
    if (!resultado.ok) Alert.alert('Tu revisión', resultado.mensaje);
  };
  const guardarAcciones = async (items: ItemPlanDiario[], fecha: string) => {
    const resultado = await diaria.planificar(fecha, items);
    setAgendando(false);
    if (!resultado.ok) Alert.alert('Tus acciones del día', resultado.mensaje);
  };

  /** «Organizar mi semana ›»: lo que ya existía para armarla; y con el eje armado, repartir sus acciones. */
  const organizarMiSemana = () => {
    if (semanal.estado === 'bloqueada') {
      onDefinirObjetivos?.();
      return;
    }
    if (ejeSinObjetivoDeLaSemana || !puedeAgendar) setArmando(true);
    else abrirAgendar();
  };

  /* El pedido de afuera se atiende una vez por cada subida del contador, con el estado de ese momento. */
  const organizarRef = useRef(organizarMiSemana);
  organizarRef.current = organizarMiSemana;
  const pedidoAtendido = useRef(pedidoDeOrganizar);
  useEffect(() => {
    if (pedidoDeOrganizar === pedidoAtendido.current) return;
    pedidoAtendido.current = pedidoDeOrganizar;
    organizarRef.current();
  }, [pedidoDeOrganizar]);

  /* #270: cumplir una acción de hoy sin salir de Plan. Con lo que el servidor ya confirmó se relee la lista: el nivel pasa a cumplido y la ruta avanza ahí mismo. */
  const cumplirAqui = useCumplirUnaAccion({
    variante: ruta ? 'plan' : undefined,
    alCumplida: async () => { alCumplirUna?.(); await diaria.recargar(); },
  });

  /* Un pedido de afuera (el widget) se atiende una vez: abre la misma hoja que tocar el nivel. */
  const cumplirRef = useRef(cumplirAqui.cumplir);
  cumplirRef.current = cumplirAqui.cumplir;
  useEffect(() => {
    if (!accionACumplir) return;
    cumplirRef.current(accionACumplir.accion);
    alAtenderLaAccion?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accionACumplir]);

  const tocarUna = (accion: RocaDiariaApi, esDeHoy: boolean) => {
    if (esDeHoy) {
      cumplirAqui.cumplir(accion);
      return;
    }
    // Una acción que viene abre «Agendar» en SU día: ahí se ve (y cuenta) lo que ya espera señal (#183).
    abrirAgendar(accion.fecha);
  };

  /* ------------------------------------------------------------------------------------------------
   * Plan como ruta (spec 058): lo mismo de arriba, dibujado como niveles. Nada de esto abre algo nuevo.
   * ---------------------------------------------------------------------------------------------- */
  const hoy = useMemo(() => new Date(), [diaPrograma, hoyIso]);
  const errorDeLaRuta = diaria.error ?? (hayPlanSemanal || semanal.estado === 'bloqueada' ? null : semanal.error);
  const sinLecturaDeLaRuta = (errorDeLaRuta !== null && delEje.length === 0) || (semanal.error !== null && semanal.estado === 'sin_planificar' && delEje.length === 0);
  const rangoDeLaSemana = useMemo(() => {
    const fechas = despuesDelPrograma
      ? fechasDeLaSemanaEnCurso(despuesDelPrograma)
      : fechasDeLaSemanaDelPrograma(numeroSemana, diaPrograma, hoy, duracionDias);
    return fechas ? rangoDeFechas(fechas) : null;
  }, [numeroSemana, diaPrograma, hoy, duracionDias, despuesDelPrograma]);
  /* El de la hoja del cierre va escrito como en el mockup: «21 – 27 de diciembre». */
  const rangoDelCierre = useMemo(() => {
    const fechas = despuesDelPrograma
      ? fechasDeLaSemanaEnCurso(despuesDelPrograma)
      : fechasDeLaSemanaDelPrograma(numeroSemana, diaPrograma, hoy, duracionDias);
    return fechas ? rangoDeLaHoja(fechas) : null;
  }, [numeroSemana, diaPrograma, hoy, duracionDias, despuesDelPrograma]);
  const itemsDeLoQueViene: ItemDeLoQueViene[] = useMemo(() => {
    if (!ruta) return [];
    const maestra = maestras.find(m => m.eje === ejeAbierto);
    return loQueViene({
      numeroSemana,
      numeroMes: ruta.numeroMes,
      diaPrograma,
      duracionDias,
      armaLaQueEmpieza,
      queEmpiezaArmada: rocaQueEmpieza != null,
      hoy,
      objetivoDelMes: mes => objetivoCortoDelMes(ruta.planDelEje?.meses.find(m => m.numeroMes === mes), ruta.planDelEje),
      meta: metaEnPocasPalabras(maestra?.objetivo),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruta, maestras, ejeAbierto, numeroSemana, diaPrograma, duracionDias, armaLaQueEmpieza, rocaQueEmpieza, hoy]);

  /** Tocar un nivel abre lo mismo que hoy: la acción de hoy abre la hoja de evidencia sobre Plan (FR-005, #270), una que viene abre «Agendar» en su día. */
  const tocarNivel = (nivel: NivelDeLaRuta) => {
    switch (nivel.alTocar) {
      case 'accion':
        if (nivel.accion) tocarUna(nivel.accion, true);
        break;
      case 'agendarDia':
        if (nivel.accion) tocarUna(nivel.accion, false);
        break;
      case 'armar':
        setArmando(true);
        break;
      case 'metas':
        onDefinirObjetivos?.();
        break;
      case 'mas':
        // La única entrada para agendar en la ruta (2026-11-28): conserva los dos caminos del botón dorado de antes (semana sin objetivo →
        // asistente de la semana; sin las tres metas → escribir los objetivos).
        organizarMiSemana();
        break;
      case 'cofre':
        setRevisando(ejeAbierto);
        break;
      default:
        // #271: un nivel que no abre nada dice por qué (el candado: «Cumple primero la 1.ª acción de Cuerpo»).
        if (nivel.motivo) Alert.alert('Todavía no', nivel.motivo);
        break;
    }
  };
  const editarMiSemana = () => {
    if (semanal.estado === 'bloqueada') onDefinirObjetivos?.();
    else setArmando(true);
  };

  /* «Ver acción» y las filas pendientes del 80/20 abren lo mismo que tocar esa acción en la semana: nada nuevo (Ley IV incluida). */
  const abrirDesdeElOchenta = (accion: RocaDiariaApi) => {
    if (accion.bloqueada) Alert.alert('Todavía no', motivoDelCandado(accion.eje));
    else tocarUna(accion, accion.fecha === hoyIso);
  };

  /* La semana de ahora del eje, para «Mi meta» (spec 058): solo cuando de verdad se leyó. */
  const semanaConocida = !sinLecturaDeLaRuta && (semanal.estado === 'sin_planificar' || estaArmada(semanal));
  const tituloDeAhora = rocaDeLaSemana?.titulo ?? null;
  const editarRef = useRef(editarMiSemana);
  editarRef.current = editarMiSemana;
  const contarRef = useRef(ruta?.alSaberLaSemana);
  contarRef.current = ruta?.alSaberLaSemana;
  useEffect(() => {
    contarRef.current?.(semanaConocida ? { numero: numeroSemana, titulo: tituloDeAhora, alAbrir: () => editarRef.current() } : null);
  }, [semanaConocida, numeroSemana, tituloDeAhora]);

  /* «La semana que viene», la hoja de su fila en «Lo que viene». Armarla solo con la ventana del domingo abierta. */
  const [viendoLaQueViene, setViendoLaQueViene] = useState(false);
  const sePuedeArmarLaQueViene = armaLaQueEmpieza && rocaQueEmpieza == null && queEmpieza.estado !== 'cargando' && ventanaSemanalAbierta();

  return (
    <View style={estilos.columna}>
      {ruta ? (
        <ContenidoDeLaRuta
          eje={ejeAbierto}
          acciones={delEje}
          hoyIso={hoyIso}
          /* Mientras las metas viajan no se sabe si faltan: sin esto, quien ya las tiene veía «Escribe tus metas» un instante. */
          estadoDeLaSemana={cargandoMetas && semanal.estado === 'bloqueada' ? 'cargando' : semanal.estado}
          tituloDeLaSemana={rocaDeLaSemana?.titulo ?? null}
          revisada={rocaDeLaSemana?.autoevaluacionFin ?? null}
          puedeAgendar={puedeAgendar}
          sinLectura={sinLecturaDeLaRuta}
          error={errorDeLaRuta ?? semanal.error}
          plazo={plazo}
          avance={avance}
          numeroSemana={numeroSemana}
          rangoDeLaSemana={rangoDeLaSemana}
          cierre={cierre}
          loQueViene={itemsDeLoQueViene}
          alTocarNivel={tocarNivel}
          alTocarLaFranja={editarMiSemana}
          vista={vistaDeLaSemana}
          alCambiarDeVista={alternarVista}
          alAbrirOchentaVeinte={() => {
            setVistaInicialDeLaHoja(undefined);
            setOchentaVeinte(true);
          }}
          metaSeAbre={ruta.onVerLaMeta !== undefined}
          alTocarProximo={item => {
            if (item.tipo === 'semana') setViendoLaQueViene(true);
            else if (item.tipo === 'mes') ruta.onVerElMes(Number(item.clave.split('-')[1]));
            else ruta.onVerLaMeta?.();
          }}
        />
      ) : (
      <>
      <TarjetaEstaSemana
        estado={semanal.estado}
        numeroSemana={numeroSemana}
        titulo={rocaDeLaSemana?.titulo ?? null}
        revisada={rocaDeLaSemana?.autoevaluacionFin ?? null}
        avance={avance}
        error={semanal.error}
        queEmpieza={
          armaLaQueEmpieza
            ? { numeroSemana: semanaQueSeArma, titulo: rocaQueEmpieza?.titulo ?? null, cargando: queEmpieza.estado === 'cargando' }
            : undefined
        }
        alArmar={() => setArmando(true)}
        alRevisar={() => setRevisando(ejeAbierto)}
        alDefinirObjetivos={onDefinirObjetivos}
        alArmarLaQueEmpieza={() => setArmando(true)}
      />

      <View ref={registrarLasAcciones} collapsable={false}>
        <AccionesQueMuevenLaMeta
          acciones={delEje}
          hoyIso={hoyIso}
          nombreDelEje={ETIQUETA_EJE[ejeAbierto]}
          hayPlanSemanal={hayPlanSemanal}
          puedeAgendar={puedeAgendar}
          /* #182: sin la semana leída (sin señal y sin nada guardado) tampoco se sabe qué acciones hay: se dice lo mismo, no «Primero arma tu semana». */
          error={diaria.error ?? (hayPlanSemanal || semanal.estado === 'bloqueada' ? null : semanal.error)}
          alTocarUna={tocarUna}
          alAgendar={() => abrirAgendar()}
        >
          {/* Recordatorios de las acciones (2026-09-26): con TODAS las de hoy y mañana, no solo las del eje abierto —las
              alarmas son de todas—. Desde el 2026-10-31 es una fila que abre una hoja con el mismo control que Yo → Alarmas. */}
          {hayPlanSemanal && user?.id ? <RecordatoriosDeLasAcciones userId={user.id} rocas={rocasParaAlarmas} /> : null}
        </AccionesQueMuevenLaMeta>
      </View>

      {cierre}

      <TarjetaOchentaVeinte
        alAbrir={() => {
          setVistaInicialDeLaHoja(undefined);
          setOchentaVeinte(true);
        }}
      />

      <GoldButton label="Organizar mi semana" onPress={organizarMiSemana} icon="chevron" textStyle={estilos.textoDelBoton} />
      </>
      )}

      {ruta ? (
        <>
          {/* Un solo sincronizador de alarmas en la ruta, siempre montado: las filas de «Planificar» y «Mi agenda» no escriben alarmas. */}
          {hayPlanSemanal && user?.id ? <SincronizadorDeAlarmasDeLaRuta userId={user.id} rocas={rocasParaAlarmas} /> : null}
          <HojaSemanaQueViene
            visible={viendoLaQueViene}
            alCerrar={() => setViendoLaQueViene(false)}
            numeroSemana={numeroSemana + 1}
            diaPrograma={diaPrograma}
            duracionDias={duracionDias}
            eje={ejeAbierto}
            meta={maestras.find(m => m.eje === ejeAbierto)?.objetivo ?? null}
            alVerLaMeta={ruta.onVerLaMeta}
            alVerMiMes={ruta.onPlanificarMes}
            alArmar={sePuedeArmarLaQueViene ? () => setArmando(true) : undefined}
          />
          <HojaPlanificaTusObjetivos
            visible={ajustes}
            alCerrar={() => setAjustes(false)}
            tituloDeLaSemanaDe={eje => semanal.deEje(eje)?.titulo ?? null}
            acciones={todas}
            hoy={hoy}
            ejeAbierto={ETIQUETA_EJE[ejeAbierto]}
            alEditarLaSemana={editarMiSemana}
            alAgendar={() => abrirAgendar()}
            alPlanificarElMes={ruta.onPlanificarMes}
            rocasParaAlarmas={rocasParaAlarmas}
            hayPlanSemanal={hayPlanSemanal}
          />
        </>
      ) : null}

      <HojaOchentaVeinte
        visible={ochentaVeinte}
        alCerrar={() => setOchentaVeinte(false)}
        eje={ejeAbierto}
        deHoy={deHoyDelEje}
        vistaInicial={vistaInicialDeLaHoja}
        alAgendar={() => abrirAgendar()}
        hoyIso={hoyIso}
        agendadas={todas}
        maestra={maestras.find(m => m.eje === ejeAbierto) ?? null}
        metaDelMes={metaDelMes}
        diaPrograma={diaPrograma}
        duracionDias={duracionDias}
        alAbrirAccion={ruta ? abrirDesdeElOchenta : undefined}
        alActualizarAvance={ruta?.onActualizarAvance}
      />

      {/* Arma la semana que se arma HOY (`seArma`): el domingo, la que empieza, con su número. */}
      <PlanSemanalModal
        visible={armando}
        numeroSemana={armaLaQueEmpieza ? semanaQueSeArma : numeroSemana}
        maestras={maestras}
        ejePrincipal={ejeAbierto}
        ejesYaConObjetivo={EJES.filter(eje => seArma.deEje(eje) != null)}
        objetivoSugeridoDe={objetivoSugeridoDe}
        guardando={seArma.guardando}
        onGuardar={guardarPlan}
        onCerrar={() => setArmando(false)}
      />
      <RevisionSemanalModal
        visible={revisando != null}
        eje={revisando}
        roca={revisando ? semanal.deEje(revisando) : null}
        guardando={semanal.guardando}
        rango={ruta ? rangoDelCierre : null}
        onGuardar={guardarRevision}
        onCerrar={() => setRevisando(null)}
        alTerminarDeCerrar={() => void celebracionDeSemana.alCerrarseLaHoja()}
      />
      {celebracionDeSemana.contenido ? (
        <PantallaDeCelebracion contenido={celebracionDeSemana.contenido} alCerrar={celebracionDeSemana.cerrar} />
      ) : null}
      {cumplirAqui.hoja}
      <AgendarAccionesModal
        visible={agendando}
        semanal={paraAgendar}
        fecha={diaria.objetivo.fecha}
        sugerida={accionSugerida}
        guardando={diaria.guardando}
        onGuardar={guardarAcciones}
        ejeInicial={ejeAbierto}
        accionesDeLaSemana={todas}
        recordatorios={
          ruta && hayPlanSemanal && user?.id ? (
            <RecordatoriosDeLasAcciones userId={user.id} rocas={rocasParaAlarmas} variante="enlace" sincronizar={false} />
          ) : undefined
        }
        onCerrar={() => setAgendando(false)}
        enEspera={enEsperaDeAgendar}
        abrirEnFecha={diaAlAgendar}
        delServidor={delServidorDeAgendar}
        sinLeerLaSemana={diaria.agendadasLeidas === false && !diaria.cargando}
        onVolverALeer={() => void diaria.recargar()}
      />
    </View>
  );
}

/** Una semana con objetivo: en curso o ya revisada. */
function estaArmada(semanal: ReturnType<typeof useRocasSemanales>): boolean {
  return semanal.estado === 'planificada' || semanal.estado === 'cerrada';
}

const estilos = StyleSheet.create({
  columna: { gap: 14 },
  /** El botón de siempre trae versalitas espaciadas de 11 px: acá es una frase en tipo oración de 16. */
  textoDelBoton: { fontSize: 16, letterSpacing: 0 },
});
