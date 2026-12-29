import { tituloEnTipoOracion } from '../features/habits/utils/tituloEnTipoOracion';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, useWindowDimensions } from 'react-native';
import { TarjetaConfrontacion } from '../features/confrontacion/components/TarjetaConfrontacion';
import { NombreDeLaFormacion } from '../features/formaciones/components/NombreDeLaFormacion';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BORDES_DE_UNA_PESTANA } from '../navigation/bordesDeUnaPestana';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { space } from '../theme/tokens';
import { useResponsive } from '../theme/responsive';
import { tacto } from '../utils/tacto';
import { EntradaDePantalla } from '../components/EntradaDePantalla';
import { ayerCumplio, comentarioDeLaBienvenida } from '../features/fenix/utils/gestosDeAureo';
import { FilaDelProgramaPropio } from '../features/programa/components/FilaDelProgramaPropio';
import { useFilaDelProgramaPropio } from '../features/programa/hooks/useFilaDelProgramaPropio';
import { FilaDelSobrenombre } from '../features/sobrenombre/components/FilaDelSobrenombre';
import { useMiSobrenombre } from '../features/sobrenombre/hooks/useMiSobrenombre';
import { muestraLaFilaEnHoy } from '../features/sobrenombre/utils/reglasDelSobrenombre';
import { usePublicarSemaforoDeHoy } from '../features/semaforo/estado/useSemaforoVigente';
import { useCelebracionDelDia } from '../features/fenix/hooks/useCelebracionDelDia';
import { useResumenHome } from '../features/home/hooks/useResumenHome';
import { AvisoDeProgramaEnOtraFormacion } from '../features/habits/components/AvisoDeProgramaEnOtraFormacion';
import { useCategoriasDeHabito } from '../features/habits/categorias/hooks/useCategoriasDeHabito';
import { useProgramaEnOtraFormacion } from '../features/formaciones/hooks/useProgramaEnOtraFormacion';
import { sinHabitosEnLaFormacion } from '../features/home/utils/sinHabitosEnLaFormacion';
import { useHabitoDelMomento } from '../features/habits/hooks/useHabitoDelMomento';
import { MosaicoDeHoy } from '../features/home/components/MosaicoDeHoy';
import { CabeceraDeHoy } from '../features/home/components/CabeceraDeHoy';
import { TiraDeLaSemana } from '../features/home/components/TiraDeLaSemana';
import { TituloDeSeccionDeHoy } from '../features/home/components/TituloDeSeccionDeHoy';
import { BloqueDeVoz } from '../features/home/components/BloqueDeVoz';
import { BotonHablarConSer } from '../features/home/components/BotonHablarConSer';
import { BienvenidaDeHoy } from '../features/home/components/BienvenidaDeHoy';
import { ComunidadEnHoy, separarCuando } from '../features/home/components/ComunidadEnHoy';
import { useBienvenidaDelDia } from '../features/home/hooks/useBienvenidaDelDia';
import { fechaCorta, fechaLarga, semanaDeHoy } from '../features/home/utils/semanaDeHoy';
import { contenidoDeSiguienteAccion } from '../features/home/utils/contenidoDeSiguienteAccion';
import { useMinutoActual } from '../hooks/useMinutoActual';
import { useMomentoGrande } from '../features/fenix/estado/momentoGrande';
import { plazoDelObjetivo } from '../features/objetivos/utils/nombreDelObjetivo';
import { TarjetaHabitoYRadar } from '../features/home/components/TarjetaHabitoYRadar';
import { dibujarLaTarjetaDeHabitos } from '../features/home/utils/dibujarLaTarjetaDeHabitos';
import { useUltimaPublicacionMuro } from '../features/community/hooks/useUltimaPublicacionMuro';
import { useAuth } from '../context/AuthContext';
import { TarjetaDelDiagnosticoPendiente } from '../features/diagnostico/components/TarjetaDelDiagnosticoPendiente';
import { CompletarDiagnosticoScreen } from '../features/diagnostico/screens/CompletarDiagnosticoScreen';
import { useObjetivosDeNoventaDias } from '../features/objetivos/hooks/useObjetivosDeNoventaDias';
import { useAccionesDeHoy } from '../features/objetivos/hooks/useAccionesDeHoy';
import { useCumplirUnaAccion } from '../features/objetivos/hooks/useCumplirUnaAccion';
import { useMetaDeLaAccion } from '../features/objetivos/hooks/useMetaDeLaAccion';
import { TarjetaAccionDeHoy } from '../features/home/components/TarjetaAccionDeHoy';
import { vistaDeLaAccionDeHoy } from '../features/home/utils/vistaDeLaAccionDeHoy';
import { minutosDeAhora } from '../features/training/utils/listaDelDia';
import { AccionDelAcompanante } from '../features/renasia/components/AccionDelAcompanante';
import { escucharPropuestaConfirmada } from '../features/renasia/events/avisoPropuestaConfirmada';
import { marcarSerEnLaCabecera } from '../features/renasia/state/serEnLaCabecera';
import { RenasiaPanel } from '../features/renasia/screens/RenasiaPanel';
import { tocarEmpiezaAEscuchar } from '../features/renasia/utils/rotuloDelOrbe';
import { useVozDelOrbe } from '../features/renasia/hooks/useVozDelOrbe';
import { useDisponibilidad, useFuncionalidad } from '../features/plataforma/estado/useFuncionalidad';
import { CLAVES } from '../features/plataforma/utils/clavesDeLaApp';
import {
  cambioAlRegistrar,
  cambioTrasIniciar,
  estadoVisibleDelPedido,
  seRegistraEscribiendoElPedido,
  solicitudDelPedido,
} from '../features/renasia/utils/pedidosDeFoto';
import { RegistroDeRitualConTexto } from '../features/training/components/RegistroDeRitualConTexto';
import { useRitualPorTexto } from '../features/renasia/hooks/useRitualPorTexto';
import { REGLAS_DE_ACCION } from '../features/objetivos/utils/registroDeAccionConFoto';
import type { PedidoDeFotoUI } from '../features/renasia/types/renasia.types';
import { useRegistroConFoto } from '../features/habits/hooks/useRegistroConFoto';
import { RegistroConFotoModal } from '../features/habits/components/RegistroConFotoModal';
import { cifrasDeHabitos } from '../features/home/utils/cifrasDeHabitos';
import { cuandoEsElEvento } from '../features/home/utils/cuandoEsElEvento';
import { fechaLocalISO } from '../features/objetivos/utils/ventanasDePlanificacion';
import { useOcultarBarraAlDesplazar } from '../navigation/barraAlDesplazar/BarraInferior';
import { AvisoDeLoNoAplicado } from '../features/sinRed/components/AvisoDeLoNoAplicado';
import { ErrorDeCarga } from '../features/sinRed/components/ErrorDeCarga';
import { useSinConexion } from '../features/sinRed/useSinConexion';

export default function HoyScreen() {
  const barraAlDesplazar = useOcultarBarraAlDesplazar();
  const { c } = useTheme();
  const { isTablet, horizontalPadding, contentMaxWidth } = useResponsive();
  const navigation = useNavigation();

  const { resumen, cargando: cargandoResumen, error: errorResumen, recargar: recargarResumen } = useResumenHome();
  /* El hábito de ESTA hora para la primera tarjeta. Vive acá y no dentro de la tarjeta porque
     `useFocusEffect` tiene que correr con la pantalla montada, y porque el pull-to-refresh de
     Hoy también lo recarga. */
  const { habito: habitoAhora, recargar: recargarHabitoAhora, registrosLeidos, registrosDeHoy, claseDiaria } = useHabitoDelMomento(resumen?.inscrito);
  /* Spec 023: «Hábitos de hoy» es de la formación de la persona. Sin hábitos en su formación no se dibuja, y quien tiene su programa
     propio en OTRA formación que la activa ve una línea que lo dice en lugar de la tarjeta. */
  const categorias = useCategoriasDeHabito();
  const programaEnOtraFormacion = useProgramaEnOtraFormacion();
  const { user } = useAuth();
  /* El programa propio (D-260) como una fila compacta (2026-11-01, pedido del dueño), justo debajo de la frase del día: «Haz tu programa de
     90 días» a quien no tiene fila, «Todavía no empezaste tu programa» a quien la tiene sin Día 1. Quién puede tener un programa propio lo
     dice el servidor, no el rol del teléfono (ARF-16); los paneles de rol («Mi grupo», «Mis mentores») no están en Hoy sino en Yo. El hook
     vive aquí y no dentro de la fila para saber, antes de dibujar, si hay algo: un bloque vacío deja igual sus dos separaciones de 28. */
  const programaPropio = useFilaDelProgramaPropio({
    inscrito: resumen?.inscrito,
    diaPrograma: resumen?.diaPrograma,
    duracionDias: resumen?.duracionDias,
    formacion: resumen?.formacion,
  });
  const { recargarCapacidades } = programaPropio;
  /* Spec 046 (D1, D2): desde el día 7, la invitación a elegir el sobrenombre del Muro, hasta que elija uno o diga «Ahora no». */
  const sobrenombre = useMiSobrenombre();
  const filaDelSobrenombre = muestraLaFilaEnHoy(resumen?.diaPrograma, sobrenombre.mio);
  // La voz de SER (2026-09-23, antes el orbe del centro): conversación por voz con el acompañante, y su chat para
  // confirmar propuestas o leer la respuesta completa.
  const voz = useVozDelOrbe();
  /* Spec 002: SER apagada por Soporte TI → los botones de voz quedan apagados y va el aviso de mantenimiento. */
  const chatDeSer = useFuncionalidad(CLAVES.iaChat);
  /* Spec 002, fase 2: las tarjetas que llevan a algo que esta cuenta todavía no tiene no se dibujan. */
  const esDisponible = useDisponibilidad();
  const [chatDelOrbeAbierto, setChatDelOrbeAbierto] = useState(false);
  /* "Tomar foto" en la hoja del orbe (autorizado por el dueño el 2026-09-26, ver docs/decisiones/training.md, «registro con foto»): el
     acompañante pidió la foto de un hábito (evento `evidencia`) y se abre la cámara y la misma
     pantalla partida de Training. Al registrarse, Hoy relee el resumen y el hábito del momento. */
  const registroConFoto = useRegistroConFoto({
    onCompletado: (registroId, _resultado, _titulo, destino) => {
      // El logro, una vez, cuando el servidor confirmó (2026-10-07): este cierre no vibraba.
      tacto.logro();
      voz.cambiarPedidoDeFoto(registroId, cambioAlRegistrar(destino));
      void recargarResumen();
      void recargarHabitoAhora();
    },
    // D-178: el acompañante también pide la foto de una acción del día; sube a los endpoints de rocas.
    destinos: { roca: REGLAS_DE_ACCION },
  });
  /* #49: si Android mató la app con la cámara abierta, al volver la pestaña de inicio es Hoy y Training no se monta hasta
     que se la visita: la foto se retoma acá igual que en Training. La nota de la foto pendiente se consume una sola vez,
     así que la retoma la primera pantalla que se monte. */
  const { reanudarPendiente } = registroConFoto;
  useEffect(() => {
    void reanudarPendiente();
  }, [reanudarPendiente]);
  /* Spec 038: un ritual que pide el orbe no se registra con la cámara sino ESCRIBIENDO, como en Training: la misma hoja de
     «¿Cómo te sientes después de realizar el ritual?». Al registrarse, Hoy relee igual que con la foto. */
  const ritual = useRitualPorTexto({
    alCompletar: registroId => {
      tacto.logro();
      voz.cambiarPedidoDeFoto(registroId, cambioAlRegistrar('habito', true));
      void recargarResumen();
      void recargarHabitoAhora();
    },
    alCambiarElDia: registroId => voz.cambiarPedidoDeFoto(registroId, cambioTrasIniciar('vencido', 'habito')),
  });
  const tomarFotoDelOrbe = async (pedido: PedidoDeFotoUI) => {
    if (estadoVisibleDelPedido(pedido, Date.now()) !== 'pendiente') return;
    // La cámara no convive con el micrófono abierto ni con el orbe hablando: se lo calla antes.
    // Con la voz en vivo, tocar ya no cierra (E-458): se cierra la conversación entera.
    if (voz.terminar) voz.terminar();
    else if (voz.fase === 'escuchando' || voz.fase === 'hablando') voz.tocar();
    if (seRegistraEscribiendoElPedido(pedido)) {
      ritual.abrir(pedido);
      return;
    }
    voz.cambiarPedidoDeFoto(pedido.registroId, { estado: 'abriendo' });
    const resultado = await registroConFoto.iniciar(solicitudDelPedido(pedido));
    voz.cambiarPedidoDeFoto(pedido.registroId, cambioTrasIniciar(resultado, pedido.destino));
  };
  /* El semáforo propio (D-168) ya no vive en Hoy (2026-10-31, pedido del dueño): su tarjeta y su detalle pasaron a Yo. Lo que Hoy
     conserva es el ánimo del fénix: el color de `/home` pasa al color vigente compartido con el botón de SER (sin pedir nada más;
     Yo publica además el del detalle cuando lo lee), y los hitos del día que ya trae `/home` (fase nueva, racha de 7 y 30, todos
     los hábitos) se celebran una vez por día con la pantalla completa que dibuja `AnfitrionDeCelebraciones` (App.tsx, 2026-10-07). */
  usePublicarSemaforoDeHoy(resumen?.semaforo, Boolean(resumen), null);
  useCelebracionDelDia(
    user?.id,
    resumen ? { rachaActual: resumen.rachaActual, habitosHoy: resumen.habitosHoy, fase: resumen.fase } : null,
  );
  /* El diagnóstico pendiente de quien ya estaba dentro (spec 026): su tarjeta abre el recorrido a pantalla completa, como un estado
     de Hoy (sin pestaña nueva). Al terminar, Hoy vuelve a leer lo que el diagnóstico pudo cambiar: los objetivos de Plan. */
  const [diagnosticoAbierto, setDiagnosticoAbierto] = useState(false);
  /* Los objetivos de 90 días (cuántos y cuántos por confirmar): deciden qué dice la tarjeta de acciones cuando hoy no hay ninguna. */
  const { objetivos: objetivosDeNoventaDias, recargar: recargarObjetivos } = useObjetivosDeNoventaDias();
  const {
    publicacion: ultimaPublicacion,
    cargando: cargandoUltimaPublicacion,
    recargar: recargarUltimaPublicacion,
  } = useUltimaPublicacionMuro();

  const [refreshing, setRefreshing] = useState(false);
  /* Con la letra grande los mosaicos de «Mi día» van uno debajo del otro. */
  const apilado = useWindowDimensions().fontScale > 1.15;

  /* Las acciones de HOY (`GET /rocks/today`), una vez cada vez que Hoy vuelve al foco: la misma lectura de siempre, ahora con el
     hook de Plan (`useAccionesDeHoy`). Alimenta la tarjeta de acciones de arriba (2026-10-31). */
  const { rocas: accionesDeHoy, recargar: recargarAcciones } = useAccionesDeHoy();
  /* #270 (2026-11-28): «Empezar ahora» abre la hoja de evidencia ENCIMA de Hoy, sin navegar a Entrenar. Con lo que el servidor confirmó se
     relee lo de hoy: la tarjeta pasa a la acción que sigue. */
  const cumplirAqui = useCumplirUnaAccion({ alCumplida: async () => void (await Promise.all([recargarAcciones(), recargarResumen()])) });

  // D-229: una propuesta de SER confirmada (un hábito nuevo, uno marcado o pausado) cambia lo de hoy.
  useEffect(
    () =>
      escucharPropuestaConfirmada(() => {
        void recargarResumen();
        void recargarHabitoAhora();
      }),
    [recargarResumen, recargarHabitoAhora]
  );

  const recargarTodo = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      recargarResumen(),
      recargarAcciones(),
      recargarObjetivos(),
      recargarUltimaPublicacion(),
      recargarHabitoAhora(),
      recargarCapacidades(),
    ]);
    setRefreshing(false);
  }, [
    recargarResumen,
    recargarAcciones,
    recargarObjetivos,
    recargarUltimaPublicacion,
    recargarHabitoAhora,
    recargarCapacidades,
  ]);

  const evidenciasUltimaPublicacion = ultimaPublicacion?.media ?? [];

  /**
   * `null` = todavía no sabemos en qué día está, porque la carga falló o no terminó.
   *
   * > **Corregido 2026-09-07.** Acá había `?? 1`, y con el backend caído la pantalla anunciaba
   * > "DÍA 1 DE 90" a alguien que se acababa de registrar y estaba en el día 0. No es un redondeo
   * > inocente: el número de día es el dato que ordena todo el programa, y rellenarlo con uno
   * > inventado es peor que no mostrarlo. Reportado por el dueño el día que se registró.
   */
  const diaConocido = resumen?.diaPrograma ?? null;
  /* Sin día de programa (el personal sin programa, quien no empezó su programa o está en el día 0) no hay hábitos de hoy que contar: la tarjeta
     decía «0/0» y «Lidera tu energía diaria.», un dato inventado (E2E de las formaciones, 01/11/2026, issue #86). «Mientras no se sabe, no se
     dibuja»: tampoco mientras `/home` carga, para que no aparezca y desaparezca; si `/home` falló y nunca llegó, queda como antes. El hueco no
     queda porque el contenedor separa con `gap`, no con márgenes de cada hijo. */
  const dibujarHabitos = dibujarLaTarjetaDeHabitos({ resumen, error: errorResumen });
  /* La fecha de hoy para la frase del día de quien NO tiene día de programa (personal sin programa, Día 0, sin Día 1 elegido): `/home` no la
     manda, así que es el día civil del teléfono (supuesto anotado en `fraseDelDia`). Se da solo cuando ya se sabe si hay día de programa
     (`/home` respondió o falló): antes, quien sí lo tiene vería primero la frase del calendario y se le cambiaría por la de su día. */
  const fechaDeHoy = resumen || errorResumen ? fechaLocalISO(new Date()) : null;
  /* La tarjeta de acciones de arriba (2026-10-31): qué muestra lo decide `vistaDeLaAccionDeHoy`, con las acciones de hoy que
     esta pantalla ya lee y los objetivos de 90 días (spec 026: sin acciones, dice si faltan o si hay que confirmarlos); la meta de la
     acción que sigue, `useMetaDeLaAccion`. */
  const vistaDeLaAccion = useMemo(
    () =>
      vistaDeLaAccionDeHoy({
        rocas: accionesDeHoy,
        objetivos: objetivosDeNoventaDias,
        ahoraMin: minutosDeAhora(Date.now()),
      }),
    [accionesDeHoy, objetivosDeNoventaDias],
  );
  const metaDeLaAccion = useMetaDeLaAccion(vistaDeLaAccion?.tipo === 'accion' ? vistaDeLaAccion.accion : null);
  /* «Siguiente acción» solo se dibuja cuando ya se sabe qué decir y, si es una acción, su meta (sin parpadeo). */
  const siguienteAccion =
    metaDeLaAccion.lista || !vistaDeLaAccion
      ? contenidoDeSiguienteAccion({
          vista: vistaDeLaAccion,
          meta: metaDeLaAccion.meta,
          plazo: plazoDelObjetivo(resumen?.duracionDias, resumen?.formacion),
          accionesDeHoy: accionesDeHoy?.length ?? 0,
          empiezaManana: Boolean(resumen?.inscrito) && resumen?.diaPrograma === 0,
        })
      : null;
  /* Los dos textos de la primera tarjeta. El estado lo decide `habitoDelMomento`; acá solo se
     redacta. `sin-datos` cae al texto genérico de siempre —Día 0, cuenta recién aprobada, o el
     endpoint falló— porque inventar un hábito sería peor que no decir nada. */
  const sinConexion = useSinConexion();
  const tituloHabitoAhora = useMemo(() => {
    // El nombre del hábito llega en mayúsculas del catálogo: se muestra en tipo oración (2026-10-31).
    if (habitoAhora.titulo) return tituloEnTipoOracion(habitoAhora.titulo);
    if (habitoAhora.estado === 'todo-hecho') return '¡Todos los hábitos completados!';
    // Issue #298: sin señal y sin los hábitos de este día guardados, se dice; no se llena con la frase de siempre.
    if (sinConexion && !registrosLeidos) return 'Se cargarán al volver la señal.';
    return 'Lidera tu energía diaria.';
  }, [habitoAhora, sinConexion, registrosLeidos]);


  /* La voz responde también al tacto (rediseño de Hoy, 2026-10-05): un «tic» cuando el toque
     EMPIEZA a escuchar y el «toc» del sistema cuando mantenerlo presionado cierra la conversación.
     Una vibración por acción y en el mismo instante en que cambia lo que se ve; nunca es la única
     señal (el rótulo de abajo dice la fase). */
  const tocarOrbe = () => {
    if (!voz.disponible) {
      setChatDelOrbeAbierto(true);
      return;
    }
    if (tocarEmpiezaAEscuchar(voz.fase, voz.disponible)) tacto.seleccion();
    voz.tocar();
  };
  const terminarConversacion = voz.terminar;
  const mantenerOrbe = terminarConversacion
    ? () => {
        tacto.mantener();
        terminarConversacion();
      }
    : undefined;

  /* Desde cualquier botón de «Hablar con SER» se sube al principio: ahí se ve a Áureo y lo que dice. */
  const scrollRef = useRef<ScrollView>(null);
  const hablarConSer = () => {
    scrollRef.current?.scrollTo?.({ y: 0, animated: true });
    tocarOrbe();
  };
  /* Apagada por Soporte TI, los botones no responden; si a esta cuenta todavía no le toca SER, no se dibujan. */
  const botonDeVoz = chatDeSer.disponible ? { apagado: !chatDeSer.prendida, onTocar: hablarConSer, onMantener: mantenerOrbe } : null;

  const ahora = useMinutoActual();
  const { width: anchoDeLaVentana, fontScale } = useWindowDimensions();
  /** La fecha larga va en un solo renglón al lado de la cifra; en un teléfono angosto o con la letra grande, la corta. */
  const cabeLaFechaLarga = anchoDeLaVentana / Math.min(fontScale, 1.2) >= 340;
  const semana = semanaDeHoy(ahora, resumen?.semaforo?.dias);
  const cifraDeHoy = programaEnOtraFormacion || !dibujarHabitos ? null : cifrasDeHabitos(resumen?.habitosHoy);
  const hayFilas = programaPropio.visible || filaDelSobrenombre || Boolean(errorResumen);
  const evento = resumen?.proximoEvento && esDisponible(CLAVES.eventos) ? resumen.proximoEvento : null;
  const [cuandoEvento, horaEvento] = evento ? separarCuando(cuandoEsElEvento(evento.iniciaEn)) : ['', ''];
  const irA = (pestana: string, params?: Record<string, unknown>) => (navigation as any).navigate(pestana, params);
  const abrirEntrenar = () => irA('Training');
  const abrirEvento = (eventoId: string) => irA('Comunidad', { abrirEventoId: eventoId });

  /* La Bienvenida (spec 063 FR-004): una vez al día. Es un estado de Hoy con la barra de pestañas escondida. */
  const bienvenida = useBienvenidaDelDia(user?.id);
  const bienvenidaALaVista = bienvenida.visible && !diagnosticoAbierto;
  const { decidiendo } = bienvenida;
  useEffect(() => {
    (navigation as any).setOptions?.({ tabBarStyle: bienvenidaALaVista || decidiendo ? { display: 'none' } : undefined });
  }, [navigation, bienvenidaALaVista, decidiendo]);
  /* Ni la barra ni el botón de SER asoman antes que la Bienvenida. */
  useEffect(() => (decidiendo ? marcarSerEnLaCabecera() : undefined), [decidiendo]);
  /* Lo que SER propone o pide se contesta en Hoy: la Bienvenida se quita de en medio. */
  const serPideAlgo = Boolean(voz.propuestas?.length || voz.pedidosDeFoto?.length);
  const { cerrar: cerrarBienvenida } = bienvenida;
  useEffect(() => {
    if (serPideAlgo) cerrarBienvenida();
  }, [serPideAlgo, cerrarBienvenida]);

  const enfocada = useIsFocused();
  const celebrando = useMomentoGrande() !== null;
  const bloqueDeVoz = (
    <BloqueDeVoz
      voz={voz}
      chatDeSer={chatDeSer}
      onTocar={tocarOrbe}
      onMantener={mantenerOrbe}
      onVerEnElChat={() => setChatDelOrbeAbierto(true)}
    />
  );
  const chatDeVoz = <RenasiaPanel agent="COMPANION" visible={chatDelOrbeAbierto} onClose={() => setChatDelOrbeAbierto(false)} />;

  /* El diagnóstico a pantalla completa (spec 026), como un estado de Hoy. Va después de TODOS los hooks. El atrás del sistema y la
     flecha los maneja la propia pantalla (sube un paso del recorrido y, en el primero, llama a `onBack`); al terminar, Hoy relee. */
  if (diagnosticoAbierto) {
    return (
      <CompletarDiagnosticoScreen
        onBack={() => setDiagnosticoAbierto(false)}
        onTerminado={() => {
          setDiagnosticoAbierto(false);
          void recargarResumen();
          void recargarAcciones();
          void recargarObjetivos();
        }}
      />
    );
  }

  if (bienvenidaALaVista) {
    return (
      <>
        <BienvenidaDeHoy
          diaPrograma={diaConocido}
          fechaDeHoy={fechaDeHoy}
          fase={voz.fase}
          voz={chatDeSer.disponible ? { apagado: !chatDeSer.prendida, onTocar: tocarOrbe, onMantener: mantenerOrbe } : null}
          bloqueDeVoz={bloqueDeVoz}
          comentario={comentarioDeLaBienvenida({
            ayerCumplio: ayerCumplio(ahora, resumen?.semaforo?.dias),
            sinArmarElDia: Boolean(resumen?.diaPrograma) && ['sin-acciones', 'sin-objetivos', 'por-confirmar'].includes(vistaDeLaAccion?.tipo ?? ''),
          })}
          onCerrar={cerrarBienvenida}
        />
        {chatDeVoz}
      </>
    );
  }

  /* Recién abierta la app, mientras se sabe si toca la Bienvenida: solo el fondo, un instante. */
  if (decidiendo) return <View testID="hoy-decidiendo" style={{ flex: 1, backgroundColor: c.bg }} />;

  return (
    <SafeAreaView edges={BORDES_DE_UNA_PESTANA} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        {...barraAlDesplazar}
        ref={scrollRef}
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: horizontalPadding,
            maxWidth: contentMaxWidth,
            alignSelf: isTablet ? 'center' : 'stretch',
            width: isTablet ? '100%' : undefined,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            // La rueda, solo mientras no hay nada que mostrar o si la persona tiró: al volver a Hoy se relee por detrás.
            refreshing={refreshing || (cargandoResumen && !resumen)}
            onRefresh={recargarTodo}
            tintColor={c.goldInk}
            colors={[c.goldInk]}
          />
        }
      >
        <EntradaDePantalla pantalla="hoy" indice={0} style={styles.bloque}>
          <CabeceraDeHoy
            fecha={cabeLaFechaLarga ? fechaLarga(ahora) : fechaCorta(ahora)}
            cifra={cifraDeHoy}
            onAbrirHabitos={abrirEntrenar}
            fase={voz.fase}
            animado={enfocada && !celebrando}
            onTocarVoz={tocarOrbe}
            onMantenerVoz={mantenerOrbe}
            accionesCumplidas={accionesDeHoy ? accionesDeHoy.filter(r => r.completada).length : null}
          />
          {/* El nombre de la formación (spec 022, FR-014): una línea chica, solo para quien tiene más de una o no es de la Escuela. */}
          <NombreDeLaFormacion />
          {bloqueDeVoz}
          <TiraDeLaSemana semana={semana} onElegir={abrirEntrenar} />
        </EntradaDePantalla>

        {/* El programa propio, el sobrenombre y el aviso de error. Este bloque solo existe si tiene algo: vacío dejaba un hueco. */}
        {hayFilas ? (
          <EntradaDePantalla pantalla="hoy" indice={1} style={{ gap: space.gap }}>
            <FilaDelProgramaPropio programa={programaPropio} />
            {filaDelSobrenombre ? <FilaDelSobrenombre sobrenombre={sobrenombre} /> : null}
            {errorResumen ? <ErrorDeCarga mensaje={errorResumen} caja={styles.errorBox} /> : null}
          </EntradaDePantalla>
        ) : null}

        {/* Sin `gap` propio en los bloques de abajo: cada uno decide si se dibuja y el aire entre ellos lo pone el contenedor. */}
        {siguienteAccion ? (
          <EntradaDePantalla pantalla="hoy" indice={2}>
            <TarjetaAccionDeHoy
              contenido={siguienteAccion}
              voz={botonDeVoz}
              alEmpezar={() => {
                if (vistaDeLaAccion?.tipo !== 'accion') return;
                const accion = accionesDeHoy?.find(r => r.id === vistaDeLaAccion.accion.id);
                if (accion) cumplirAqui.cumplir(accion);
              }}
              alIrAPlan={() => irA('Plan')}
            />
          </EntradaDePantalla>
        ) : null}

        <EntradaDePantalla pantalla="hoy" indice={3} style={{ gap: space.gap }}>
          {programaEnOtraFormacion ? <AvisoDeProgramaEnOtraFormacion nombre={programaEnOtraFormacion.nombre} /> : null}
          {/* «Mi día» (spec 063 FR-008): hábitos, Radar, clase diaria y próximo evento. El Radar y los hábitos necesitan día de programa. */}
          <TarjetaHabitoYRadar
            sinHabitos={
              Boolean(programaEnOtraFormacion) ||
              !dibujarHabitos ||
              sinHabitosEnLaFormacion({
                formacion: categorias.formacion,
                delServidor: categorias.delServidor,
                diaPrograma: resumen?.diaPrograma,
                registrosLeidos,
                registrosDeHoy,
                habitosHoyTotal: resumen?.habitosHoy?.total,
              })
            }
            habitos={{
              cifra: cifrasDeHabitos(resumen?.habitosHoy),
              titulo: tituloHabitoAhora,
              etiquetaAccesible: habitoAhora.titulo ? `Abrir Entrenar: ${tituloEnTipoOracion(habitoAhora.titulo)}` : 'Abrir Entrenar',
            }}
            onAbrirTraining={abrirEntrenar}
            diaPrograma={resumen?.diaPrograma}
            inscrito={programaEnOtraFormacion || !dibujarHabitos ? false : resumen?.inscrito}
            onAbrirMiRadar={() => irA('Yo', { abrirMiRadar: true })}
            otros={[
              /* La clase diaria sale de la lectura de hábitos que Hoy ya hace; abre la clase de hoy en Entrenar (`abrirHabitoId`). */
              claseDiaria ? (
                <MosaicoDeHoy
                  key="clase"
                  apilado={apilado}
                  icono="bookOpen"
                  rotulo="Clase diaria"
                  valor={claseDiaria.linea.split(' · ')[0]}
                  linea={[claseDiaria.titulo, ...claseDiaria.linea.split(' · ').slice(1)].join(' · ')}
                  accesibilidad={`Clase diaria: ${claseDiaria.titulo}, ${claseDiaria.linea}. Abrir`}
                  onPress={() => irA('Training', { abrirHabitoId: claseDiaria.habitoId })}
                />
              ) : null,
              /* El próximo evento (E-5): abre su detalle en Comunidad → Eventos. */
              evento ? (
                <MosaicoDeHoy
                  key="evento"
                  apilado={apilado}
                  icono="users"
                  rotulo="Comunidad"
                  valor={horaEvento}
                  linea={cuandoEvento === 'Hoy' ? evento.titulo : `${cuandoEvento} · ${evento.titulo}`}
                  accesibilidad={`Próximo evento: ${evento.titulo}, ${cuandoEsElEvento(evento.iniciaEn)}. Abrir`}
                  onPress={() => abrirEvento(evento.eventoId)}
                />
              ) : null,
            ]}
          />
        </EntradaDePantalla>

        <EntradaDePantalla pantalla="hoy" indice={4}>
          <TarjetaConfrontacion
            diaPrograma={diaConocido}
            fechaDeHoy={fechaDeHoy}
            encabezado={<TituloDeSeccionDeHoy titulo="Frase de hoy" enlace="Bienvenida" icono="sunrise" onPress={bienvenida.abrir} />}
          >
            <BotonHablarConSer voz={botonDeVoz} />
          </TarjetaConfrontacion>
        </EntradaDePantalla>

        <EntradaDePantalla pantalla="hoy" indice={5} style={{ gap: space.gap }}>
          {/* El diagnóstico de quien ya estaba dentro y lo recibió después (spec 026). No se dibuja si no hay nada pendiente. */}
          <TarjetaDelDiagnosticoPendiente alAbrir={() => setDiagnosticoAbierto(true)} />
          <ComunidadEnHoy
            publicacion={ultimaPublicacion}
            cargando={cargandoUltimaPublicacion}
            evento={evento}
            onIrAlMuro={() => irA('Comunidad')}
            onAbrirPublicacion={id => irA('Comunidad', { abrirPublicacionId: id })}
            onAbrirEvento={abrirEvento}
          />
        </EntradaDePantalla>
      </ScrollView>
      {chatDeVoz}
      {/* D-163: la hoja de acción de la voz. Flotante y una sola a la vez: la voz no llena la pantalla. */}
      <AccionDelAcompanante
        propuestas={voz.propuestas}
        onConfirmar={id => void voz.confirmarPropuesta(id)}
        onCancelar={id => void voz.cancelarPropuesta(id)}
        pedidosDeFoto={voz.pedidosDeFoto}
        onTomarFoto={pedido => void tomarFotoDelOrbe(pedido)}
      />
      <RegistroConFotoModal {...registroConFoto.modal} />
      {/* Spec 048 fase 3 (P9): lo que hiciste sin señal y el servidor no aplicó, en una hoja corta al abrir Hoy. */}
      <AvisoDeLoNoAplicado />
      {cumplirAqui.hoja}
      <RegistroDeRitualConTexto {...ritual.modal} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  /* El aire entre bloques lo pone el contenedor (`gap`), no cada hijo: un bloque que no aplica no deja hueco. */
  content: {
    flexGrow: 1,
    paddingTop: 8,
    paddingBottom: 36,
    gap: 16,
  },
  bloque: { gap: 8 },
  /* Regla lateral en vez de recuadro completo, para no meter otra caja con borde. */
  errorBox: {
    borderLeftWidth: 2,
    borderRadius: space.radiusSm,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
});
