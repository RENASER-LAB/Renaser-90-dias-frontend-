import { fuentes } from '../theme/fuentes';
import { salirAvisandoPendientes } from '../features/sinRed/salirAvisandoPendientes';
import { HojaDelSobrenombre } from '../features/sobrenombre/components/HojaDelSobrenombre';
import { useMiSobrenombre } from '../features/sobrenombre/hooks/useMiSobrenombre';
import { TEXTOS_DEL_SOBRENOMBRE } from '../features/sobrenombre/utils/reglasDelSobrenombre';
import { HojaDelWhatsapp } from '../features/yo/components/HojaDelWhatsapp';
import { useWhatsappConfirmado } from '../features/yo/hooks/useWhatsappConfirmado';
import { TEXTOS_DEL_WHATSAPP, detalleDelWhatsapp } from '../features/yo/utils/whatsappConfirmado';
import { pedirVerElRecorrido } from '../features/recorrido/estado/recorridoEnCurso';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  TextInput,
} from 'react-native';
import { Alert } from '../components/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BORDES_DE_UNA_PESTANA } from '../navigation/bordesDeUnaPestana';
import { useTheme } from '../theme/ThemeContext';
import { space } from '../theme/tokens';
import { useResponsive } from '../theme/responsive';
import { useAuth } from '../context/AuthContext';
import { InterruptoresDeAvisos } from '../features/alarmas/components/InterruptoresDeAvisos';
import { SeccionAlarmas } from '../features/alarmas/components/SeccionAlarmas';
import { useSystemBackHandler } from '../hooks/useSystemBackHandler';
import { MicroLabel, ScreenHeader } from '../components/ui';
import { AdminScreen, type EntradaDeAdmin } from '../features/admin/screens/AdminScreen';
import { usePanelesDeRol } from '../features/paneles-de-rol/hooks/usePanelesDeRol';
import { PantallaDelPanelDeRol } from '../features/paneles-de-rol/screens/PantallaDelPanelDeRol';
import { vistaDeEntradaAlGrupo } from '../features/paneles-de-rol/utils/vistasDeLosPaneles';
import { hayVariosGrupos } from '../features/mentor/utils/entradaAMisGrupos';
import { useCapacidades } from '../features/admin/hooks/useCapacidades';
import { EntradaAlProgramaPropio } from '../features/programa/components/EntradaAlProgramaPropio';
import { useDiaUnoPorElegir } from '../features/programa/hooks/useDiaUnoPorElegir';
import { Icon, TAMANO_ICONO, type IconName } from '../components/Icon';
import { GoldButton } from '../components/GoldButton';
import { Interruptor } from '../components/Interruptor';
import { Presionable } from '../components/Presionable';
import { ConfirmacionEnLinea } from '../components/ConfirmacionEnLinea';
import { SelectorDeFormacion } from '../features/formaciones/components/SelectorDeFormacion';
import { useFormacionDeLaSesion } from '../features/formaciones/context/FormacionContext';
import { tacto } from '../utils/tacto';
import { CabeceraAdmin } from '../features/admin/components/CabeceraAdmin';
import { FenixDeSerQuieto } from '../features/fenix/components/FenixDeSerQuieto';
import { FilaSaludDeApple, muestraSaludDeApple } from '../features/yo/components/FilaSaludDeApple';
import { FilaDeAjuste, GrupoDeAjustes, LADO_BALDOSA } from '../features/yo/components/FilasDeAjustes';
import { MetodoEnPaginas, type FaseDelMetodo } from '../features/yo/components/MetodoEnPaginas';
import { PactoFirmado } from '../features/yo/components/PactoFirmado';
import { TarjetaDeFase } from '../features/yo/components/TarjetaDeFase';
import { evolucionEnYo } from '../features/yo/utils/evolucionEnYo';
import { usePlazoDeLaSesion } from '../features/formaciones/hooks/usePlazoDeLaSesion';
import { FilaDelProgramaQueEmpieza } from '../features/programa/components/FilaDelProgramaQueEmpieza';
import { animalConfigurado } from '../features/yo/utils/animalConfigurado';
import { faseEnCurso, fasesEnOrden } from '../features/home/utils/faseEnCurso';
import { textoDelRecord } from '../features/home/utils/textoDelRecord';
import { useAnimalesDeFase } from '../features/yo/hooks/useAnimalesDeFase';
import { useWhatsappDelPerfil } from '../features/yo/hooks/useWhatsappDelPerfil';
import { CampoWhatsappDelPerfil } from '../features/yo/components/CampoWhatsappDelPerfil';
import { guardarElPerfil } from '../features/yo/utils/guardarElPerfil';
import { ANIMAL_DE_FASE } from '../features/yo/data/animalesDeFase';
import { useCelebracionDelDia } from '../features/fenix/hooks/useCelebracionDelDia';
import {
  fechaDeFirma,
  origenTrasCambio,
  TITULO_DE_VISTA,
  vistaDeRegreso,
  type OrigenDeYo,
  type VistaDeYo,
} from '../features/yo/utils/navegacionDeYo';
import {
  useResumenHome,
  rotuloDeFase,
  DIAS_DEL_PROGRAMA,
  FASES_EN_ORDEN,
  type ClaveDeFase,
} from '../features/home/hooks/useResumenHome';
import { useEtapasOnboarding } from '../features/onboarding/hooks/useEtapasOnboarding';
import type { TerminosAceptadosApi } from '../features/onboarding/terminos/api/terminosSchemas';
import { TerminosAceptadosVista } from '../features/onboarding/terminos/components/TerminosAceptadosVista';
import { useTerminosAceptados } from '../features/onboarding/terminos/hooks/useTerminosAceptados';
import { usePersistenciaOnboarding } from '../features/onboarding/hooks/usePersistenciaOnboarding';
import { mapearPacto, PREGUNTA_FIRMA_PACTO } from '../features/onboarding/data/mapaPreguntas';
import {
  SignatureCanvas,
  type SignatureCanvasHandle,
  type SignatureData,
} from '../components/SignatureCanvas';
import { useEstadoDeMiDiagnostico } from '../features/diagnostico/hooks/useEstadoDeMiDiagnostico';
import { MiDiagnosticoScreen } from '../features/diagnostico/screens/MiDiagnosticoScreen';
import { CompletarDiagnosticoScreen } from '../features/diagnostico/screens/CompletarDiagnosticoScreen';
import { filaDeMiDiagnostico } from '../features/yo/utils/filaDeMiDiagnostico';
import { useMiIngreso } from '../features/pagos/hooks/useMiIngreso';
import { MiIngresoScreen } from '../features/pagos/screens/MiIngresoScreen';
import { detalleDeLaFila } from '../features/pagos/utils/vistaDeMiIngreso';
import { elegirFotoDePerfil } from '../features/auth/utils/elegirFotoDePerfil';
import * as authApi from '../features/auth/api/authApi';
import { ESPACIO_PARA_LANZADOR } from '../features/renasia/components/RenasiaLauncher';
import { entradaParaElLanzador } from '../features/renasia/components/lugarDelLanzador';
import { MemoriaDeRenasia } from '../features/renasia/components/MemoriaDeRenasia';
import { useMemoriaDeRenasia } from '../features/renasia/hooks/useMemoriaDeRenasia';
import { mostrarMemoria } from '../features/renasia/utils/memoria';
import { abrirEliminarCuentaEnLaWeb, abrirPoliticaDePrivacidad } from '../features/legal/enlacesLegales';
import { NOMBRE_ACOMPANANTE } from '../features/renasia/data/agentes';
import { useMisEvidencias } from '../features/evidence/hooks/useMisEvidencias';
import { resumenDeEvidencias } from '../features/evidence/resumenDeEvidencias';
import { ESTADO_EVIDENCIA } from '../features/evidence/api/evidenceSchemas';
import { MiniaturaDeEvidencia } from '../features/evidence/components/MiniaturaDeEvidencia';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useMiCaja } from '../features/caja/hooks/useMiCaja';
import { MiCajaScreen } from '../features/caja/screens/MiCajaScreen';
import { EliminarMiCuentaScreen } from '../features/cuenta/screens/EliminarMiCuentaScreen';
import { etiquetaParaElAprendiz } from '../features/caja/utils/estadosDeCaja';
import { esAprendiz } from '../features/community/utils/tarjetaDeTribu';
import { useMiEmergencia } from '../features/emergencia/hooks/useMiEmergencia';
import { EmergenciaScreen } from '../features/emergencia/screens/EmergenciaScreen';
import { configDeMiRadar } from '../features/radar/hooks/useConfigDeMiRadar';
import { useRadar } from '../features/radar/RadarContext';
import { MiRadarScreen } from '../features/radar/screens/MiRadarScreen';
import { textoDeMiRadar } from '../features/radar/utils/miRadar';
import {
  DETALLE_DE_LA_FILA_SIN_PROGRAMA,
  hayQueAveriguarMiRadar,
  hayQueCerrarLaPantallaDeMiRadar,
  miRadarEnMarcha,
  seDibujaLaPantallaDeMiRadar,
  veLaFilaDeMiRadar,
} from '../features/radar/utils/miRadarEnYo';
import { ConsolaSoporteTiScreen } from '../features/soporte-ti/screens/ConsolaSoporteTiScreen';
import { esSoporteTi } from '../features/soporte-ti/utils/rolSoporteTi';
import { useDisponibilidad } from '../features/plataforma/estado/useFuncionalidad';
import { CLAVES } from '../features/plataforma/utils/clavesDeLaApp';
import { useMiSemaforo } from '../features/semaforo/hooks/useMiSemaforo';
import { diasParaLaTarjeta, hayQuePedirMiSemaforo } from '../features/semaforo/utils/entradasDelSemaforo';
import { TarjetaSemaforoHoy } from '../features/semaforo/components/TarjetaSemaforoHoy';
import { SemaforoScreen } from '../features/semaforo/screens/SemaforoScreen';
import { usePublicarSemaforoDeHoy } from '../features/semaforo/estado/useSemaforoVigente';
import { ElegirHabitoParaFotoModal } from '../features/habits/components/ElegirHabitoParaFotoModal';
import { RegistroConFotoModal } from '../features/habits/components/RegistroConFotoModal';
import { useRegistroConFoto } from '../features/habits/hooks/useRegistroConFoto';
import { useRenombreLocal } from '../features/habits/hooks/useRenombreDeHabito';
import { tituloParaMostrar } from '../features/habits/utils/tituloEnTipoOracion';
import type { HabitoParaFoto } from '../features/habits/utils/habitosParaFotoDeHoy';
import { medicionPedidaDe } from '../features/habits/utils/registroConFoto';
import { useOcultarBarraAlDesplazar } from '../navigation/barraAlDesplazar/BarraInferior';
import { ErrorDeCarga } from '../features/sinRed/components/ErrorDeCarga';

// =========================================================================
// DATOS ESTÁTICOS
// =========================================================================
/* Corregido 2026-09-29 («nada en Yo puede aparentar»): acá vivían `EVOLUCION` y `PATRONES`, las
   coordenadas fijas de la curva de «Tu Evolución» y del gráfico de «Patrones» — la misma subida
   para cualquiera, desde el día 1. La curva salía del semáforo (`curvaDeEvolucion`, que se borró el 2026-10-31: en su lugar va la tarjeta del semáforo) y
   «Patrones» se quitó: no hay un dato que sea "tus patrones". También se quitaron `LOGROS_DEL_PROGRAMA`
   (metas sin fuente y sin registro de logros detrás) y la sub-vista del video de activación (no hay
   video). */

/** iOS no presenta la cámara mientras un `Modal` todavía se está cerrando. */
const ESPERA_CIERRE_MODAL_IOS_MS = 400;

/* Etiquetas legibles de los enums del backend. Antes las tarjetas decian siempre
   "✓ VERIFICADO" aunque la evidencia estuviera pendiente o rechazada. */
const ETIQUETA_TIPO_EVIDENCIA: Record<string, string> = {
  FOTO: 'Foto', VIDEO: 'Video', AUDIO: 'Audio', TEXTO: 'Texto', CAPTURA: 'Captura',
};

/* Tipo oración desde el 2026-10-05 (pedido del dueño): eran «EN REVISIÓN», «VERIFICADA»… en versales
   espaciadas, el mismo rótulo que se quitó del resto de Yo. */
const ETIQUETA_ESTADO_EVIDENCIA: Record<string, string> = {
  PENDIENTE: 'En revisión',
  VALIDA: 'Verificada',
  RECHAZADA: 'Rechazada',
  REVISION_MANUAL: 'Revisión manual',
  ANULADA_ADMIN: 'Anulada',
};

/** Fecha corta en la zona del dispositivo. `null` cuando el backend no la trae. */
function fechaDeEvidencia(iso: string | null): string {
  if (!iso) return 'Sin fecha';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Sin fecha';
  return d.toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/**
 * Lo editorial de cada fase: el ícono, la frase y qué se hace.
 *
 * **El nombre, el número y el rango de días NO están acá a propósito** — salen de
 * `FASES_EN_ORDEN` (`features/home/hooks/useResumenHome`), que es la única definición de fase de
 * la app. Antes esta pantalla tenía su propia lista, con otros nombres y **sólo tres fases**, y
 * por eso terminó contradiciendo a Plan: eran dos listas que nadie obligaba a coincidir. Ahora,
 * si se renombra una fase, esta pantalla se entera sola.
 *
 * El contenido sale de `RENASER, PROGRAMA Y FASES.docx` (objetivo psicológico, enemigo, hábitos y
 * rituales de cada fase), no de una redacción propia: la frase entre comillas es el mensaje de
 * intervención o la pregunta de reflexión que el documento asigna a esa fase.
 *
 * Corregido 2026-10-05 (rediseño de Yo): cada fase tenía su color pastel escrito a mano (`#90CAF9`,
 * `#CE93D8`, `#A5D6A7`, `#FFE082`; el amarillo no se veía sobre crema). Ahora los íconos van en la
 * tinta del tema, y la Fase 3 dejó el ♡ (es «me gusta» y «Emociones» en el resto de la app) por la
 * llama del gozo.
 */
const CONTENIDO_DEL_METODO: Record<
  ClaveDeFase,
  { icono: IconName; frase: string; resumen: string; puntos: string[] }
> = {
  PHASE_1_REBIRTH: {
    icono: 'eye',
    frase: 'Esta semana no buscas cambiarte. Buscas verte.',
    resumen: 'Observar la mente sin intervenir: bajar el ruido mental y el cortisol, y restaurar el sistema dopaminérgico.',
    puntos: [
      'Ayuno intermitente: última comida 6pm, primera 10am',
      'Agua tibia con limón y jugo verde al despertar',
      'Ritual Tierra-Agua-Fuego, tres veces al día',
      'Un día completo de ayuno digital',
    ],
  },
  PHASE_2_DEVELOPMENT: {
    icono: 'diamond',
    frase: 'Reconócelo, corrígelo, continúa. El creador asume, la víctima se culpa.',
    resumen: 'Exponer a la víctima interna y despertar al creador: entender la raíz del sabotaje y consolidar el dominio mental.',
    puntos: [
      'Tres ciclos de Intoxicación Consciente y Desintoxicación Absoluta',
      'Mantra: no miedo, no culpa, no vergüenza',
      'Sueño con alarmas y celular en modo concentración',
      '¿De qué me quejé? ¿A quién culpé? ¿Qué patrón se repitió?',
    ],
  },
  PHASE_3_ALCHEMIST_WARRIOR: {
    icono: 'fire',
    frase: '¿Estoy haciendo esto por obligación o porque amo mi vida?',
    resumen: 'Transformar la disciplina exigida en gozo, e iniciar la autoterapia desde el amor.',
    puntos: [
      'Los mismos hábitos, ahora desde la intención',
      'Decretos y mantras: del ayuno, del cierre nocturno, del gozo',
      'Baile y movimiento libre',
      'Domingo sagrado: descanso absoluto, sin culpa',
    ],
  },
  PHASE_4_ASCENSION: {
    icono: 'target',
    frase: 'No eres menos capaz. Simplemente te has distraído.',
    resumen: 'Producir en cuatro horas lo que otros producen en diez: tres misiones de alto impacto al día.',
    puntos: [
      'Tres bloques profundos de 90 minutos',
      'Protocolo antidistractores: el celular fuera de alcance',
      'Planificación nocturna del día siguiente',
      'Regla 80/20: ¿cuál fue el 20% que generó resultados?',
    ],
  },
};

/** Las cuatro fases de El Método con el rango de SU programa (spec 022): con 90 días son las de siempre; con 365 se estiran (Fase II: días 29–137). */
function metodoFasesDe(duracionDias: number | null | undefined): FaseDelMetodo[] {
  return fasesEnOrden(duracionDias).map(fase => ({
    numero: fase.numero,
    titulo: fase.nombre,
    rango: fase.rango,
    ...CONTENIDO_DEL_METODO[fase.clave],
  }));
}

const METODO_FASES: FaseDelMetodo[] = metodoFasesDe(DIAS_DEL_PROGRAMA);

function inicialesDe(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return 'R';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

/**
 * Las etapas de «Mi onboarding»: solo el título y el orden son fijos. El estado de cada una lo decide
 * `useEtapasOnboarding` con datos reales — antes estaba escrito acá con `completed: true` en tres
 * de ellas, así que un aprendiz que no había hecho nada veía tres tildes verdes.
 *
 * Hoy solo El Pacto tiene marca en el backend (`pactSignedAt`). La segunda etapa, el Mapa de Renacimiento, se retiró (spec 026,
 * 2026-10-31): lo reemplaza el diagnóstico, que tiene su propia fila en Yo («Mi diagnóstico»).
 */
const ONBOARDING_STAGES = [
  { id: 'st1', num: 1, title: 'El Pacto', descPendiente: 'Tu acto fundacional' },
] as const;

/** «Versión 2 · aceptada el 31 de octubre de 2026»: lo que dice la fila de los términos en Mi onboarding (spec 027). */
function descripcionDeLosTerminos(aceptados: TerminosAceptadosApi): string {
  const fecha = fechaDeFirma(aceptados.acceptedAt);
  const version = aceptados.version.number ? `Versión ${aceptados.version.number}` : 'Versión aceptada';
  return fecha ? `${version} · aceptada el ${fecha} · toca para releer` : `${version} · toca para releer`;
}

/** Las diez cláusulas del Pacto; la última nombra el último día del programa de la persona («Día 90», «Día 365»; issue #104). */
const clausulasDelPacto = (duracionDias: number) => [
  '1. Cumplir mis 3 Objetivos diarios sin negociarlos conmigo.',
  '2. Subir las evidencias que el sistema me exija.',
  '3. Aceptar la disciplina como camino, no como castigo.',
  '4. Hablarme con respeto, especialmente cuando falle.',
  '5. No abandonar el grupo ni huir cuando aparezca la incomodidad.',
  '6. Cuidar mi cuerpo como el templo que es.',
  '7. Sanar mis heridas en lugar de defenderlas.',
  '8. Cobrar lo que valgo y dejar de subvalorarme.',
  '9. Decir la verdad aunque tiemble la voz.',
  `10. Llegar al Día ${duracionDias} transformado, no entretenido.`,
];

export default function YoScreen() {
  /* Corregido 2026-09-18: acá decía que estos son "los MISMOS que usa el botón de luna/sol de
     `ScreenHeader`". Ese botón ya no existe —se quitó de la cabecera por decisión del dueño—, así
     que esta fila dejó de ser "otra puerta al mismo interruptor" y pasó a ser LA puerta dentro de
     la app. Los únicos que quedan son los de login y onboarding, donde Yo todavía no se alcanza. */
  const { c, t, mode, toggle } = useTheme();
  const {
    evidencias,
    verificadas: verificadasEvidencias,
    cargando: cargandoEvidencias,
    error: errorEvidencias,
    hayMas: hayMasEvidencias,
    recargar: recargarEvidencias,
  } = useMisEvidencias();
  const etapasOnboarding = useEtapasOnboarding();
  const { recargar: recargarEtapasOnboarding } = etapasOnboarding;
  const { guardarCapitulo, avanzarEstado, aceptarHito, guardarFirma } = usePersistenciaOnboarding();
  const { rs, isTablet, horizontalPadding, contentMaxWidth } = useResponsive();
  const { user, logout: cerrarSesion, actualizarPerfil, refrescarPerfil } = useAuth();
  // Spec 048 (FR-009): si queda algo sin enviar, se avisa antes de salir.
  const logout = () => void salirAvisandoPendientes(cerrarSesion);
  const { resumen, recargar: recargarResumen } = useResumenHome();
  /* Spec 046: el sobrenombre del Muro (Ajustes → Perfil). */
  const sobrenombre = useMiSobrenombre();
  const [hojaDelSobrenombre, setHojaDelSobrenombre] = useState(false);
  /* Spec 051: el WhatsApp confirmado con un código (Ajustes → Perfil); sirve para recuperar la contraseña. */
  const whatsappConfirmado = useWhatsappConfirmado();
  const [hojaDelWhatsapp, setHojaDelWhatsapp] = useState(false);
  /* La misma cuenta que «Fase actual» y «Arquitectura de tiempo» de Plan (`faseEnCurso`): número, nombre,
     rango y día dentro de la fase salen de un solo lugar, así Yo no puede decir otra cosa que Plan. */
  const faseActual = faseEnCurso(resumen?.fase, resumen?.diaPrograma, resumen?.duracionDias);
  /* El Método dice los días de SU programa y las fases estiradas a ellos (spec 022); sin el dato, los 90 de siempre. */
  const duracionDelPrograma = resumen?.duracionDias ?? DIAS_DEL_PROGRAMA;
  /* Issue #104: lo que nombra el plazo del programa en el Pacto es el de SU formación («90 días», «3 meses», «1 año»), no siempre 90. */
  const { plazo: plazoDelPrograma, duracionDias: ultimoDiaDelPrograma } = usePlazoDeLaSesion();
  const clausulasDeMiPacto = React.useMemo(() => clausulasDelPacto(ultimoDiaDelPrograma), [ultimoDiaDelPrograma]);
  const metodoFases = React.useMemo(() => metodoFasesDe(duracionDelPrograma), [duracionDelPrograma]);
  /* «¡Entraste en la Fase N!» es la pantalla completa de celebración desde el 2026-10-07 (pedido del dueño: reemplaza
     el momento chico de esta tarjeta). Yo también la revisa con lo que ya leyó, por si la fase nueva se ve acá primero. */
  useCelebracionDelDia(
    user?.id,
    resumen ? { rachaActual: resumen.rachaActual, habitosHoy: resumen.habitosHoy, fase: resumen.fase } : null,
  );
  const animalesConfigurados = useAnimalesDeFase();

  /* El semáforo propio (2026-10-31, pedido del dueño: la tarjeta pasó de Hoy a Yo, en lugar del gráfico de línea «Tu cumplimiento»).
     Mismas reglas que tenía en Hoy: aparece solo si `/home` trae `semaforo`; las barras salen de `semaforo.dias` o, si un backend
     viejo no los manda, de `GET /me/semaforo` (`useMiSemaforo` + `hayQuePedirMiSemaforo`); con el detalle abierto, siempre se lee.
     Tocarla abre el detalle (`SemaforoScreen`) acá mismo, con su flecha de volver. */
  const [enSemaforo, setEnSemaforo] = useState(false);
  const miSemaforo = useMiSemaforo(hayQuePedirMiSemaforo(resumen?.semaforo, enSemaforo));
  /* El fénix de Hoy toma su ánimo del color del semáforo (`semaforoVigente`): Hoy publica el de `/home`; Yo publica además el del
     detalle cuando lo lee, sin pedir nada de más. */
  usePublicarSemaforoDeHoy(resumen?.semaforo, Boolean(resumen), miSemaforo.detalle);

  /* Los avisos de éxito (perfil guardado, Pacto sellado…) son una línea bajo la cabecera de la
     vista donde se ve lo hecho, y se van solos (`ConfirmacionEnLinea`). Los errores siguen en
     diálogo: esos hay que leerlos antes de seguir. */
  const [confirmacion, setConfirmacion] = useState<{ clave: number; texto: string; vista: VistaDeYo } | null>(null);
  const confirmar = useCallback((texto: string, vista: VistaDeYo) => {
    tacto.logro();
    setConfirmacion({ clave: Date.now(), texto, vista });
  }, []);

  /* «+ Subir Foto» de Evidencias: se elige el hábito de hoy y sigue el MISMO registro con foto de
     Training (cámara → «¿Qué sentiste?» en los rituales → subida y cierre). */
  const renombre = useRenombreLocal(user?.id ?? null);
  const [eligiendoHabitoParaFoto, setEligiendoHabitoParaFoto] = useState(false);
  const registroConFoto = useRegistroConFoto({
    onCompletado: async (_registroId, resultado, titulo) => {
      recargarEvidencias();
      // Era un diálogo «Evidencia registrada» que había que cerrar: ahora es una línea (2026-10-05).
      confirmar(
        resultado.puntosOtorgados > 0
          ? `«${titulo}» quedó registrado. +${resultado.puntosOtorgados} puntos.`
          : `«${titulo}» quedó registrado.`,
        'evidencias',
      );
    },
  });
  const { iniciar: iniciarRegistroConFoto } = registroConFoto;
  const subirFotoDe = useCallback(
    ({ track, conPregunta }: HabitoParaFoto) => {
      setEligiendoHabitoParaFoto(false);
      const espera = Platform.OS === 'ios' ? ESPERA_CIERRE_MODAL_IOS_MS : 0;
      setTimeout(() => {
        void iniciarRegistroConFoto(
          {
            registroId: track.id,
            titulo: tituloParaMostrar({ id: track.habitoId, title: track.tituloHabito }, renombre.titulos),
            conPregunta,
            // D-226: pista para los km (la que manda es la del registro fresco).
            medicion: medicionPedidaDe(track),
          },
          track.tieneEvidencia === true
        );
      }, espera);
    },
    [iniciarRegistroConFoto, renombre.titulos],
  );

  // =========================================================================
  // ESTADOS DE NAVEGACIÓN DENTRO DE LA TARJETA DEL USUARIO
  // =========================================================================
  const [activeView, setActiveView] = useState<VistaDeYo>('main');
  /* De dónde se abrió la sub-vista actual (Yo o Ajustes), para que «‹» y el gesto del sistema
     vuelvan ahí y no siempre a Ajustes (ver `navegacionDeYo`). */
  const [origen, setOrigen] = useState<OrigenDeYo>('hub');
  const vistaPrevia = useRef<VistaDeYo>(activeView);
  useEffect(() => {
    const previa = vistaPrevia.current;
    vistaPrevia.current = activeView;
    setOrigen(o => origenTrasCambio(previa, o));
    // Una confirmación es de la vista donde se mostró: al irse de ella, se va con ella.
    setConfirmacion(actual => (actual && actual.vista !== activeView ? null : actual));
  }, [activeView]);
  const regreso = vistaDeRegreso(activeView, origen);
  /* Spec 027 (FR-023): los términos que aceptó, para releerlos en Mi onboarding. Se leen al entrar a esa lista y se reusan en la vista de los términos. */
  const terminosAceptados = useTerminosAceptados(activeView === 'onboarding' || activeView === 'terminos').lectura;
  const volver = useCallback(() => {
    if (regreso) setActiveView(regreso);
  }, [regreso]);
  /* Al cambiar de sub-vista la barra de pestañas vuelve a la vista (ver `navigation/barraAlDesplazar`). */
  const barraAlDesplazar = useOcultarBarraAlDesplazar({ vista: activeView });
  /* D-167: se pide al entrar a Ajustes (donde está la fila) y no al abrir la pestaña Yo. */
  const memoriaRenasia = useMemoriaDeRenasia(activeView === 'hub' || activeView === 'memoria_renasia');
  /* Segunda puerta a Administracion, ademas de la de Hoy. Dos entradas y ningun sexto tab: el
     administrador llega desde donde este, y los cinco tabs quedan como estaban (SDD 003, ARF-01). */
  const { capacidades, cargando: cargandoCapacidades, error: errorCapacidades, recargar: recargarCapacidades } = useCapacidades();
  const [enAdministracion, setEnAdministracion] = useState(false);
  /* Por dónde entra Administración: `inicio` desde la fila; el aviso del sábado entra al semáforo, el de una caja a esa caja y «Ver
     ficha» desde la info de un chat a esa ficha (2026-10-31: antes lo atendía Hoy). La clave vuelve a montar la pila de vistas
     para que entre por ahí aunque ya estuviera abierta. */
  const [adminAbreEn, setAdminAbreEn] = useState<EntradaDeAdmin>('inicio');
  const [montajeAdmin, setMontajeAdmin] = useState(0);
  /* Caja Renaser (D-219, pedido del dueño del 28/09): la fila «Tu Caja Renaser» y su pantalla. La
     fila aparece solo si el servidor dice que hay algo que mostrarle (desde el día 8, sin pausa y en
     Perú). El aviso `/caja` llega con `abrirCaja` (lo deja `AbridorDeAvisos`, D-218). */
  const miCaja = useMiCaja();
  /* Spec 002, fase 2 (decisión P1 del dueño): una fila que lleva a algo que esta cuenta todavía no tiene (despliegue,
     rol personalizado) no se dibuja. No es el aviso de mantenimiento: eso es para lo apagado. */
  const esDisponible = useDisponibilidad();
  const [enCaja, setEnCaja] = useState(false);
  /* «Eliminar mi cuenta» (backend D-243, autorizado por el dueño el 02/10: Google Play exige poder
     eliminar la cuenta desde la app). A pantalla completa, como la Caja y Administración. */
  const [eliminandoCuenta, setEliminandoCuenta] = useState(false);
  /* Botón de emergencia (D-244, pedido del dueño del 02/10): un acceso discreto al pie de Yo, solo para
     un aprendiz, desde el Día 0 (el servidor responde 403 a quien no lo es). Pedir no cambia el día. */
  const miEmergencia = useMiEmergencia(esAprendiz(user?.role));
  const [enEmergencia, setEnEmergencia] = useState(false);
  /* Mi diagnóstico (spec 026): la fila aparece según el estado que dice el servidor (en curso o completado; también «Completa tu
     diagnóstico» si todavía no lo empieza) y abre su lectura o el recorrido, a pantalla completa como la Caja y la emergencia.
     Yo no se desmonta: el estado se vuelve a leer cada vez que la pestaña recupera el foco (pudo terminarse desde Hoy). */
  const miDiagnostico = useEstadoDeMiDiagnostico();
  const filaDelDiagnostico = filaDeMiDiagnostico(miDiagnostico.estado);
  const [enDiagnostico, setEnDiagnostico] = useState<'ver' | 'completar' | null>(null);
  const recargarMiDiagnostico = useRef(miDiagnostico.recargar);
  recargarMiDiagnostico.current = miDiagnostico.recargar;
  useFocusEffect(
    useCallback(() => {
      recargarMiDiagnostico.current();
    }, []),
  );
  /* Mi ingreso (spec 032, maqueta del dueño del 2026-11-01): los pasos de la entrada y el cronograma de pagos. La fila aparece SOLO si el servidor dice
     que hay un pago anotado (`GET /me/ingreso`): quien no tiene nada anotado ve Yo como siempre. A pantalla completa, como la Caja. El aviso de pago
     del teléfono (`/mi-ingreso`) llega con `abrirMiIngreso`. Al leerlo, el hook también pone al día las alarmas de pago de este teléfono. */
  const miIngreso = useMiIngreso(user?.id ?? null);
  const [enMiIngreso, setEnMiIngreso] = useState(false);
  /* Mi Radar (spec 012, pedido del dueño del 2026-10-29): el Código Renaser desde el día 8, que la persona enciende y
     configura. La fila va justo debajo de «Tuve una emergencia», SOLO desde el día 8 y si el servidor lo ofrece (con un
     backend anterior no hay fila). A pantalla completa, como la emergencia. El aviso `/mi-radar` llega con
     `abrirMiRadar`; `miRadarPorAviso` hace que, si la hora en curso es una de las elegidas y no tiene registro, abra
     también el formulario. */
  const { miRadar: lecturaDeMiRadar } = useRadar();
  const configMiRadar = configDeMiRadar(lecturaDeMiRadar.lectura);
  const diaDelPrograma = resumen?.diaPrograma;
  const enMarchaMiRadar = miRadarEnMarcha(lecturaDeMiRadar.lectura, diaDelPrograma);
  /* El personal que todavía no empezó su programa (spec 019): Mi Radar es para todos los que hacen los 90 días, así que ve la fila igual y,
     al tocarla, la pantalla le dice por qué todavía no y le deja elegirlo. La fila SOLO aparece cuando el servidor lo confirmó (403
     `PROGRAMA_NO_ACTIVADO`): con un backend anterior —sin ese motivo— no hay fila (FR-010). Quien tiene programa o es aprendiz no cambia. */
  const veMiRadar = veLaFilaDeMiRadar(lecturaDeMiRadar.lectura, diaDelPrograma);
  /* ¿Hay que preguntarle al servidor? Solo a quien podría no tener programa activado: sin fila (`puedeIniciarPrograma`) o con la fila sin
     Día 1. Al resto (aprendices, quien ya va por el programa) no se les pide nada antes del día 8. */
  const diaUno = useDiaUnoPorElegir(resumen?.inscrito, diaDelPrograma, user?.id ?? null);
  const diaUnoSinElegir = diaUno.porElegir;
  /* Issue #102: «Tu evolución» (fase y semáforo) solo con el programa en marcha; antes del Día 1, la fila «Tu programa empieza…»; sin programa, nada. */
  const evolucion = evolucionEnYo({ resumen, esperandoInicio: diaUno.esperando, fechaInicio: diaUno.fechaInicio });
  const averiguarMiRadar = hayQueAveriguarMiRadar({ puedeIniciarPrograma: capacidades.puedeIniciarPrograma, diaUnoSinElegir });
  const { solicitar: solicitarMiRadar } = lecturaDeMiRadar;
  useEffect(() => {
    if (averiguarMiRadar) solicitarMiRadar();
  }, [averiguarMiRadar, solicitarMiRadar]);
  const [enMiRadar, setEnMiRadar] = useState(false);
  const [miRadarPorAviso, setMiRadarPorAviso] = useState(false);
  /* Abierta desde la fila del personal sin programa: la pantalla sigue abierta mientras elige su Día 1 y vuelve a leer, aunque la fila
     ya no corresponda (después de elegir, Mi Radar empieza en el día 8). */
  const [miRadarSinPrograma, setMiRadarSinPrograma] = useState(false);
  const cerrarMiRadar = () => {
    setEnMiRadar(false);
    setMiRadarSinPrograma(false);
  };
  /* Consola Soporte TI (spec 002, aprobada por el dueño el 2026-10-13): solo para la cuenta con ese rol, que se asigna
     por script en la base. A pantalla completa, como Administración; el servidor responde 403 a cualquier otro rol. */
  const [enSoporteTi, setEnSoporteTi] = useState(false);
  const veSoporteTi = esSoporteTi(user?.role);
  const rutaDeYo = useRoute();
  const navegacionDeYo = useNavigation();
  /* Quita parámetros de la ruta de Yo: se consumen una sola vez (volver atrás no los repite). */
  const limpiarParametros = useCallback(
    (claves: readonly string[]) => {
      (navegacionDeYo as unknown as { setParams: (p: Record<string, unknown>) => void }).setParams(
        Object.fromEntries(claves.map(clave => [clave, undefined])),
      );
    },
    [navegacionDeYo],
  );
  const abrirAdministracionEn = useCallback((entrada: EntradaDeAdmin) => {
    setAdminAbreEn(entrada);
    setMontajeAdmin(n => n + 1);
    setEnAdministracion(true);
  }, []);
  /* Los paneles de rol —«Mi grupo» (mentor o guía) y «Mis mentores» (líder)— como filas de esta lista, junto a Administración
     (2026-10-31, pedido del dueño: «debe ir dentro de Administración, lo mismo de cada uno, no en Hoy de cada rol»). Hoy es solo el
     programa propio. Los avisos que abrían esas vistas desde Hoy traen a Yo con un parámetro y los atiende el hook. */
  const abrirElSemaforoDeAdministracion = useCallback(() => abrirAdministracionEn('semaforo'), [abrirAdministracionEn]);
  const paneles = usePanelesDeRol({
    params: rutaDeYo.params,
    limpiarParametros,
    administrar: capacidades.administrar,
    cargandoCapacidades,
    abrirElSemaforoDeAdministracion,
  });
  /* «Cambiar de formación» (spec 022, historia 5): solo el personal asignado a más de una. La hoja deja elegir; al elegir, todas las
     vistas se arman de nuevo con la formación nueva (ver la `key` de `RootNavigator`). */
  const { formacion: formacionDeLaSesion } = useFormacionDeLaSesion();
  const [eligiendoFormacion, setEligiendoFormacion] = useState(false);
  /* Avisos de Administración: la caja de un aprendiz (`/admin/caja/{id}`, D-219) y «Ver ficha» desde la info de un chat
     (D-222). Esperan a saber si la cuenta administra (lo dice el servidor); si no, se descartan. */
  useEffect(() => {
    const p = rutaDeYo.params as { abrirCajaAprendizId?: string; abrirFichaAprendiz?: { id: string; fullName: string | null } } | undefined;
    const aprendizId = p?.abrirCajaAprendizId;
    const persona = p?.abrirFichaAprendiz;
    if ((!aprendizId && !persona?.id) || cargandoCapacidades) return;
    limpiarParametros(['abrirCajaAprendizId', 'abrirFichaAprendiz']);
    if (!capacidades.administrar) return;
    if (aprendizId) abrirAdministracionEn({ caja: aprendizId });
    else if (persona?.id) abrirAdministracionEn({ ficha: { id: persona.id, fullName: persona.fullName } });
  }, [rutaDeYo.params, cargandoCapacidades, capacidades.administrar, limpiarParametros, abrirAdministracionEn]);
  useEffect(() => {
    const params = rutaDeYo.params as { abrirCaja?: boolean } | undefined;
    if (!params?.abrirCaja) return;
    setEnCaja(true);
    (navegacionDeYo as unknown as { setParams: (p: Record<string, unknown>) => void }).setParams({ abrirCaja: undefined });
  }, [rutaDeYo.params, navegacionDeYo]);
  /* El aviso del sábado (`/semaforo`, «Tu semana ya cerró») lo recibe Hoy, que siempre está montada, y trae a Yo con `abrirSemaforo`. */
  useEffect(() => {
    const params = rutaDeYo.params as { abrirSemaforo?: boolean } | undefined;
    if (!params?.abrirSemaforo) return;
    setEnSemaforo(true);
    (navegacionDeYo as unknown as { setParams: (p: Record<string, unknown>) => void }).setParams({ abrirSemaforo: undefined });
  }, [rutaDeYo.params, navegacionDeYo]);
  useEffect(() => {
    const params = rutaDeYo.params as { abrirMiIngreso?: boolean } | undefined;
    if (!params?.abrirMiIngreso) return;
    setEnMiIngreso(true);
    (navegacionDeYo as unknown as { setParams: (p: Record<string, unknown>) => void }).setParams({ abrirMiIngreso: undefined });
  }, [rutaDeYo.params, navegacionDeYo]);
  useEffect(() => {
    // Un aviso viejo, o un servidor que ya no tiene nada anotado, no deja la pantalla esperando abierta. Mientras se lee, espera.
    if (enMiIngreso && !miIngreso.cargando && !miIngreso.visible) setEnMiIngreso(false);
  }, [enMiIngreso, miIngreso.cargando, miIngreso.visible]);
  useEffect(() => {
    const params = rutaDeYo.params as { abrirMiRadar?: boolean } | undefined;
    if (!params?.abrirMiRadar) return;
    setMiRadarPorAviso(true);
    setEnMiRadar(true);
    (navegacionDeYo as unknown as { setParams: (p: Record<string, unknown>) => void }).setParams({ abrirMiRadar: undefined });
  }, [rutaDeYo.params, navegacionDeYo]);
  useEffect(() => {
    // Un aviso viejo, o un backend que ya no lo ofrece, no deja la pantalla esperando abierta. Mientras se lee, espera.
    const estado = { abierta: enMiRadar, lectura: lecturaDeMiRadar.lectura, diaPrograma: diaDelPrograma, desdeLaFilaSinPrograma: miRadarSinPrograma };
    if (hayQueCerrarLaPantallaDeMiRadar(estado)) {
      setEnMiRadar(false);
      setMiRadarSinPrograma(false);
    }
  }, [enMiRadar, lecturaDeMiRadar.lectura, diaDelPrograma, miRadarSinPrograma]);
  /* Spec 002, fase 2: al salir de «ver como» la franja trae de vuelta a Yo con `abrirSoporteTi`: se reabre la consola. */
  useEffect(() => {
    const params = rutaDeYo.params as { abrirSoporteTi?: boolean } | undefined;
    if (!params?.abrirSoporteTi) return;
    if (veSoporteTi) setEnSoporteTi(true);
    (navegacionDeYo as unknown as { setParams: (p: Record<string, unknown>) => void }).setParams({ abrirSoporteTi: undefined });
  }, [rutaDeYo.params, navegacionDeYo, veSoporteTi]);
  useEffect(() => {
    // Un aviso viejo de una caja que ya no se le muestra no deja la pantalla esperando abierta.
    if (enCaja && !miCaja.cargando && !miCaja.visible) setEnCaja(false);
  }, [enCaja, miCaja.cargando, miCaja.visible]);
  /* Acá vivían `metodoFase`, `metodoAnim` y `cambiarMetodoFase`: el «giro 3D» de la tarjeta de El
     Método con el `Animated` de React Native en el hilo de JavaScript. Desde el 2026-10-05 las fases
     son páginas que se deslizan con el dedo (`MetodoEnPaginas`). */

  // Formulario Editar Perfil
  const [profileName, setProfileName] = useState(user?.name ?? '');
  const [profileEmail, setProfileEmail] = useState(user?.email ?? '');
  const [profileDepartment, setProfileDepartment] = useState(user?.department ?? '');
  const [profileAvatar, setProfileAvatar] = useState<string | null>(user?.avatarUrl ?? null);
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [subiendoAvatar, setSubiendoAvatar] = useState(false);

  useEffect(() => {
    setProfileName(user?.name ?? '');
    setProfileEmail(user?.email ?? '');
    setProfileDepartment(user?.department ?? '');
    setProfileAvatar(user?.avatarUrl ?? null);
  }, [user?.avatarUrl, user?.department, user?.email, user?.name]);

  /* El WhatsApp de Editar perfil es el «WhatsApp principal» de la ficha de la persona (misma respuesta, ver `whatsappDelPerfil`): se lee al abrir esa
     vista y se guarda junto con el resto del perfil. */
  const whatsapp = useWhatsappDelPerfil(activeView === 'editar_perfil', user?.id);

  useEffect(() => {
    void refrescarPerfil().catch(() => undefined);
  }, [refrescarPerfil]);

  const profileInitials = inicialesDe(profileName);

  // =========================================================================
  // FIRMA DEL PACTO (sub-vista `pacto`)
  // =========================================================================
  /*
    BUG ENCONTRADO 2026-09-21 ("no sale para firmar"): acá no había ningún lienzo. El recuadro
    punteado era una maqueta — un `<Text>` con `profileName` en cursiva y, debajo, el rótulo fijo
    "FIRMA DIGITAL REGISTRADA & SELLADA" escrito a mano. Nada escuchaba el dedo, nada se guardaba,
    y el rótulo afirmaba un sellado que no había ocurrido ni podía ocurrir: "SELLAR MI COMPROMISO"
    solo abría un `Alert` y volvía a la lista de etapas. Por eso además la etapa 1 no se marcaba
    nunca — la barra de progreso no tenía de dónde sacar un Pacto firmado.

    El estado vive ACÁ y no dentro de la sub-vista (regla §3 de .arnes/AGENTS.md: firmas y respuestas en el estado raíz):
    la sub-vista se monta y desmonta con `activeView`, así que una firma guardada adentro se
    perdería con solo tocar "VOLVER A ETAPAS" y entrar de nuevo.
  */
  const firmaPactoRef = useRef<SignatureCanvasHandle>(null);
  const [firmaPacto, setFirmaPacto] = useState<SignatureData | null>(null);
  const [sellandoPacto, setSellandoPacto] = useState(false);
  const pactoYaFirmado = etapasOnboarding.pacto === 'completada';

  const sellarPacto = useCallback(async () => {
    if (sellandoPacto) return;
    if (!firmaPacto || !firmaPacto.data) {
      Alert.alert('Falta tu firma', 'Firma en el recuadro —con tu dedo o con tu firma electrónica— antes de sellar tu compromiso.');
      return;
    }

    // Mismo recorrido que `PactoScreen.handleConfirmSignature`, y por el mismo motivo: el Pacto es
    // el compromiso más importante del onboarding, así que nada de esto puede fallar en silencio.
    // El hito PACTO_FIRMADO se marca solo si la firma llegó a respaldarse de verdad.
    setSellandoPacto(true);
    try {
      const respuesta = await guardarCapitulo(mapearPacto(profileName));
      if (respuesta.pendientes > 0) {
        Alert.alert('No se pudo guardar', 'No pudimos registrar tu aceptación del Pacto. Revisa tu conexión e inténtalo de nuevo.');
        return;
      }
      await aceptarHito('PACTO');

      const png = await firmaPactoRef.current?.capturarComoPngBase64();
      if (!png) {
        Alert.alert('No se pudo capturar tu firma', 'Vuelve a firmar en el recuadro e inténtalo de nuevo.');
        return;
      }

      const resultado = await guardarFirma({
        flow: 'pacto',
        questionKey: PREGUNTA_FIRMA_PACTO.clave,
        pngBase64: png,
        trazosOriginales: firmaPacto.data,
      });
      if (!resultado.ok) {
        Alert.alert(
          'No se pudo guardar tu firma',
          'No pudimos respaldar tu firma en el almacenamiento. Revisa tu conexión e inténtalo de nuevo.'
        );
        return;
      }
      await aceptarHito('PACTO_FIRMADO');
      await avanzarEstado({ flow: 'pacto', section: 'firma', step: 0 });

      // Relectura inmediata: es lo que mueve la barra de progreso y pone el ✓ en la etapa 1 sin
      // tener que cerrar la app. No se da por completada de antemano — el criterio del hook es
      // "ante la duda, pendiente", y un tilde verde falso es peor que ninguno.
      await recargarEtapasOnboarding();

      // Era el diálogo «¡Pacto sellado! 🦅»: ahora una línea sobre «Tu proceso completo», cuya barra
      // acaba de avanzar (2026-10-05).
      confirmar(`Pacto sellado. Tu compromiso de ${plazoDelPrograma} está activo.`, 'onboarding');
      setActiveView('onboarding');
    } finally {
      setSellandoPacto(false);
    }
  }, [
    aceptarHito,
    avanzarEstado,
    confirmar,
    // `recargar` es estable (`useCallback` con deps vacías); el objeto que lo envuelve se recrea
    // en cada render, así que se depende de la función y no del objeto.
    recargarEtapasOnboarding,
    firmaPacto,
    guardarCapitulo,
    guardarFirma,
    plazoDelPrograma,
    profileName,
    sellandoPacto,
  ]);

  /* Notificaciones: acá vivían `notifAlarm`, `notifCelula` y `notifLive`, tres `useState` que no
     guardaban nada (al reiniciar volvían a estar prendidos). Desde el 2026-09-26 (E-4 y E-10) la
     sub-vista usa `InterruptoresDeAvisos`, que guarda en el servidor, y la alarma de las 05:00 pasó a
     la sub-vista Alarmas (`SeccionAlarmas`). */

  // =========================================================================
  // GESTOS TÁCTILES DEL SISTEMA (BACKHANDLER)
  // =========================================================================
  useSystemBackHandler(() => {
    // El mismo destino que la «‹» de la cabecera.
    if (!regreso) return false;
    setActiveView(regreso);
    return true;
  }, activeView !== 'main');

  if (enSoporteTi && veSoporteTi) {
    return <ConsolaSoporteTiScreen onSalir={() => setEnSoporteTi(false)} />;
  }

  if (enAdministracion && capacidades.administrar) {
    return (
      <AdminScreen
        key={montajeAdmin}
        abrirEn={adminAbreEn}
        onSalir={() => {
          setEnAdministracion(false);
          setAdminAbreEn('inicio');
        }}
      />
    );
  }

  /* Un panel de rol a pantalla completa: «Mi grupo» o «Mis mentores», con las pantallas que cuelgan de ellos. */
  if (paneles.abierto) {
    return <PantallaDelPanelDeRol paneles={paneles} />;
  }

  if (eliminandoCuenta) {
    return <EliminarMiCuentaScreen onVolver={() => setEliminandoCuenta(false)} onCerrada={cerrarSesion} />;
  }

  /* El detalle del semáforo, a pantalla completa como la Caja: su flecha de volver y el atrás del sistema regresan a Yo. */
  if (enSemaforo) {
    return <SemaforoScreen semaforo={miSemaforo} onVolver={() => setEnSemaforo(false)} onPausaCambiada={() => void recargarResumen()} />;
  }

  if (enCaja && miCaja.visible && miCaja.caja) {
    return <MiCajaScreen caja={miCaja.caja} onVolver={() => setEnCaja(false)} onCambio={miCaja.recargar} />;
  }

  /* Mi diagnóstico, a pantalla completa. El atrás del sistema y la flecha los maneja la propia pantalla (sube un paso del recorrido y,
     en el primero, llama a `onBack`). */
  if (enDiagnostico === 'ver') {
    return <MiDiagnosticoScreen onBack={() => setEnDiagnostico(null)} />;
  }
  if (enDiagnostico === 'completar') {
    return (
      <CompletarDiagnosticoScreen
        onBack={() => setEnDiagnostico(null)}
        onTerminado={() => {
          setEnDiagnostico(null);
          miDiagnostico.recargar();
          void recargarResumen();
        }}
      />
    );
  }

  /* Mi ingreso, a pantalla completa: su flecha y el atrás del sistema vuelven a Yo. */
  if (enMiIngreso && miIngreso.visible && miIngreso.ingreso && user?.id) {
    return (
      <MiIngresoScreen
        userId={user.id}
        ingreso={miIngreso.ingreso}
        onVolver={() => setEnMiIngreso(false)}
        onConfirmar={miIngreso.confirmar}
        onReintentar={() => void miIngreso.recargar()}
      />
    );
  }

  if (enEmergencia && miEmergencia.visible && miEmergencia.mia) {
    return (
      <EmergenciaScreen mia={miEmergencia.mia} onVolver={() => setEnEmergencia(false)} onEnviado={miEmergencia.recargar} />
    );
  }

  /* La pantalla se dibuja con Mi Radar a la vista, desde la fila del personal sin programa, o —al venir de un aviso desde el día 8— cuando
     el servidor dijo por qué no (suspendida, sin permiso, sin red): ahí la pantalla lo explica en vez de quedar abierta sin dibujarse. */
  if (
    seDibujaLaPantallaDeMiRadar({
      abierta: enMiRadar,
      lectura: lecturaDeMiRadar.lectura,
      diaPrograma: diaDelPrograma,
      desdeLaFilaSinPrograma: miRadarSinPrograma,
    })
  ) {
    return (
      <MiRadarScreen
        abrirDesdeAviso={miRadarPorAviso}
        // Sin saber el día (la lectura de Hoy falló) el personal sin programa está seguro antes del día 8: no se le muestra el formulario.
        diaPrograma={resumen?.diaPrograma ?? (miRadarSinPrograma ? 0 : null)}
        onVolver={cerrarMiRadar}
        // El Despertar y el Dormir se programan en Training → Planificar (spec 019).
        onProgramarHorario={() => (navegacionDeYo as unknown as { navigate: (pestana: string) => void }).navigate('Training')}
      />
    );
  }


  return (
    <SafeAreaView edges={BORDES_DE_UNA_PESTANA} style={{ flex: 1, backgroundColor: c.bg }}>
      {/* La entrada ÚNICA a Ajustes (decisión 10 del dueño, 2026-10-05): el engranaje con nombre para
          el lector de pantalla. Antes eran unos «⋯» de 38 px sin nombre («más opciones») que abrían
          lo mismo que la tarjeta del usuario; la tarjeta ya no se toca. Hasta el 28/09 los «⋯» no
          tenían `onPressRight` y no hacían nada (E-400 del backend); `menuDeYoAbreAjustes` lo cuida.
          En las sub-vistas, una sola forma de volver: la cabecera «‹ título» de `CabeceraAdmin`, la
          misma de la Caja, la emergencia y eliminar la cuenta (antes convivían «← VOLVER A AJUSTES»
          con una píldora y la «‹»). */}
      {activeView === 'main' ? (
        <ScreenHeader title="YO" right="settings" etiquetaRight="Ajustes" onPressRight={() => setActiveView('hub')} />
      ) : (
        <CabeceraAdmin titulo={TITULO_DE_VISTA[activeView]} onVolver={volver} />
      )}
      {confirmacion && confirmacion.vista === activeView ? (
        <View style={{ paddingHorizontal: horizontalPadding, paddingBottom: 8 }}>
          <ConfirmacionEnLinea
            key={confirmacion.clave}
            texto={confirmacion.texto}
            onTerminar={() => setConfirmacion(null)}
          />
        </View>
      ) : null}

      {/* ========================================================================= */}
      {/* 1. PANTALLA PRINCIPAL "YO" (DISEÑO ORIGINAL 100% INTACTO)                 */}
      {/* ========================================================================= */}
      {activeView === 'main' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          {/* Quién eres. Era una tarjeta con «›» que abría Ajustes, lo mismo que los «⋯» de la
              cabecera: dos entradas a un mismo lugar (decisión 10 del dueño, 2026-10-05). Quedó el
              engranaje; esto ya no se toca, así que perdió el borde y el «›» (un borde dice «se
              toca»). */}
          <View style={styles.userCard}>
            {/* El disco perdió su contorno dorado — estaba dentro del borde de la tarjeta. Ahora
                la forma la da el lavado dorado, que se ve en claro y en oscuro; el `cardBgAlt`
                que tenía antes es blanco puro y sin la línea habría desaparecido en modo claro. */}
            <View style={[styles.avatar, { backgroundColor: c.goldWash }]}>
              {profileAvatar ? (
                <Image source={{ uri: profileAvatar }} style={styles.avatarImage} accessibilityLabel="Foto de perfil" />
              ) : (
                <Text style={[styles.avatarInitials, { color: c.goldInk }]}>{profileInitials}</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[t.cardTitle, { color: c.textStrong }]}>{profileName}</Text>
              <Text style={[t.small, { color: c.micro, marginTop: 3 }]}>{profileEmail}</Text>
            </View>
          </View>

          {/* El programa propio (D-260): la entrada que queda después de «Ahora no» en Hoy (antes la
              invitación desaparecía para siempre) y «Empezar mañana» para quien tiene la fila sin
              elegir. Solo la ve el personal: para el aprendiz no hay nada que mostrar acá. */}
          <EntradaAlProgramaPropio
            lugar="yo"
            activo={capacidades.puedeIniciarPrograma}
            usuarioId={user?.id ?? null}
            inscrito={resumen?.inscrito}
            diaPrograma={resumen?.diaPrograma}
            errorCapacidades={errorCapacidades}
            reintentarCapacidades={() => void recargarCapacidades()}
          />

          {/* Tu evolución. Tipo oración, como Hoy (pedido del dueño del 2026-10-05): el rótulo, la
              fase y el día iban en versales espaciadas («TU EVOLUCIÓN», «EL CICLO ALQUÍMICO», «DÍA 15
              DE 90»), lo único de Yo que había quedado así después del rediseño. */}
          {evolucion.tipo === 'empieza' ? (
            /* Antes del Día 1 (issue #102): una sola fila con la fecha, la misma de Hoy y Plan. Sin fase, sin días restantes y sin semáforo. */
            <FilaDelProgramaQueEmpieza fechaInicio={evolucion.fechaInicio} />
          ) : null}
          {/* Sin programa, o con la fila sin activar, no se dibuja nada (ni el rótulo): un bloque vacío deja igual su separación del scroll y ese era el hueco. */}
          {evolucion.tipo === 'en-curso' && (faseActual || (resumen?.semaforo && esDisponible(CLAVES.semaforo))) ? (
          <View>
            <Text style={[t.small, styles.rotulo, { color: c.textSoft }]}>Tu evolución</Text>
            {/* La tarjeta de tu fase (diseño B elegido por el dueño, 2026-10-06): el animal, la fase y los
                días. Es el mismo componente que previsualiza Administración. La fase sale de
                `resumen.fase`; el rango y los días de la fase, de `faseEnCurso`, lo mismo que lee Plan. */}
            {faseActual ? (
              <View style={{ marginTop: 10 }}>
                <TarjetaDeFase
                  numero={faseActual.numero}
                  totalDeFases={FASES_EN_ORDEN.length}
                  nombreDeLaFase={faseActual.nombre}
                  rango={faseActual.rango}
                  animal={animalConfigurado(ANIMAL_DE_FASE[faseActual.clave], animalesConfigurados[faseActual.numero])}
                  diasDeLaFase={faseActual.diasDeLaFase}
                  diaDelPrograma={resumen?.diaPrograma ?? null}
                  diasDelPrograma={resumen?.duracionDias ?? DIAS_DEL_PROGRAMA}
                />
              </View>
            ) : null}
            {/* Tu semáforo (2026-10-31): la tarjeta de Hoy, tal cual, en el lugar del gráfico «Tu cumplimiento · últimos 7 días». Solo si
                `/home` trae `semaforo`; sin él no hay tarjeta (y el gráfico viejo no vuelve). */}
            {resumen?.semaforo && esDisponible(CLAVES.semaforo) ? (
              <View style={{ marginTop: 14 }}>
                <TarjetaSemaforoHoy
                  semaforo={resumen.semaforo}
                  dias={diasParaLaTarjeta(resumen.semaforo, miSemaforo.detalle)}
                  onAbrir={() => setEnSemaforo(true)}
                />
              </View>
            ) : null}
          </View>
          ) : null}

          {/* STATS REALES CALCULADOS POR EL BACKEND
              Eran tres cajas con borde y fondo, una dorada y dos grises sin motivo. Ahora son tres
              columnas de texto sobre el fondo de la pantalla, separadas por líneas de pelo — el
              mismo tratamiento que recibieron las métricas de Hoy, para que las dos pestañas
              muestren los mismos números de la misma forma. Las cifras pasan a `t.metric`, que
              trae ancho de dígito fijo: antes, al subir de 99 a 100 puntos, la columna se corría. */}
          {/* Los rótulos, en tipo oración y sin espaciar, como los de Hoy (pedido del dueño del
              2026-10-05): decían «COHERENCIA», «PUNTOS LIGA» y «RACHA DÍAS» en versales de 10.5 px.
              La racha dice «días» como en Hoy (era una «d» suelta), y el «%» aparece solo con cifra:
              «—%» no es un porcentaje. */}
          <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: space.gap }}>
            {/* Coherencia */}
            <View style={styles.statBloque}>
              <Text style={[t.small, styles.rotulo, { color: c.textSoft }]}>Coherencia</Text>
              <View style={styles.statCifra}>
                <Text style={[t.metric, { color: c.goldInk }]}>
                  {/* Sin acciones planificadas no hay coherencia: un guion, no un 100 (D-128). */}
                  {resumen?.coherencia == null ? '—' : Math.round(resumen.coherencia)}
                </Text>
                {resumen?.coherencia == null ? null : (
                  <Text style={{ fontFamily: fuentes.media, fontSize: 15, color: c.goldInk }}>%</Text>
                )}
              </View>
            </View>

            <View style={[styles.statSeparador, { backgroundColor: c.divider }]} />

            {/* Puntos de liga */}
            <View style={styles.statBloque}>
              <Text style={[t.small, styles.rotulo, { color: c.textSoft }]}>Puntos de liga</Text>
              <View style={styles.statCifra}>
                <Text style={[t.metric, { color: c.textStrong }]}>{resumen?.puntosLiga ?? '—'}</Text>
              </View>
            </View>

            <View style={[styles.statSeparador, { backgroundColor: c.divider }]} />

            {/* Racha */}
            <View style={styles.statBloque}>
              <Text style={[t.small, styles.rotulo, { color: c.textSoft }]}>Racha</Text>
              <View style={styles.statCifra}>
                <Text style={[t.metric, { color: c.textStrong }]}>{resumen?.rachaActual ?? '—'}</Text>
                {resumen?.rachaActual == null ? null : (
                  <Text style={[t.small, { color: c.textSoft }]}>{resumen.rachaActual === 1 ? 'día' : 'días'}</Text>
                )}
              </View>
              {/* El récord de racha (2026-10-31, pedido del dueño: lo que Hoy mostraba como «Récord histórico» y se quitó con
                  Coherencia / Racha): una línea chica bajo la racha. Sin dato (`/home` caído o sin el campo) no se dibuja. */}
              {typeof resumen?.rachaMaxima === 'number' ? (
                <Text style={[t.small, styles.statRecord, { color: c.textSoft }]}>{textoDelRecord(resumen.rachaMaxima)}</Text>
              ) : null}
            </View>
          </View>

          {/* La tira «Evidencia» (las tres miniaturas) se quitó el 2026-10-31, pedido del dueño: «Mis evidencias» sigue en
              Ajustes → Tu proceso. */}

          {/* Corregido 2026-09-29: acá estaban «Reflexión diaria» e «Identidad», dos tarjetas que al
              tocarlas solo mostraban un aviso con una frase fija, y «Patrones», un gráfico dibujado
              a mano. La app no tiene dónde escribir una reflexión (el diario del backend,
              `/journal/today`, no lo llena nadie) ni un dato de identidad propio de cada persona,
              así que se quitaron en vez de simular. */}

          {/* Lo que se abre desde Yo, como filas de una lista (rediseño del 2026-10-05). Eran dos
              tarjetas sueltas (la Caja y Administración, sin ícono) y tres botones de web en
              versales («MI FICHA INICIAL & PACTO», «TUVE UNA EMERGENCIA» con el ♡ de «me gusta»,
              «CERRAR SESIÓN») más un enlace subrayado «Eliminar mi cuenta». Cerrar sesión y eliminar
              la cuenta pasaron a Ajustes, al final y en rojo: quedan UNA vez cada una (decisión 10
              del dueño).
              > **Corregido 2026-10-05 (pedido del dueño).** Acá estaba también la fila «Mi ficha y
              > Pacto», que abría la misma vista que «Mi onboarding» de Ajustes: dos entradas a un mismo
              > lugar. Quedó solo la de Ajustes (Ajustes → Mi onboarding → El Pacto / el Mapa). */}
          <GrupoDeAjustes>
            {/* TU CAJA RENASER (D-219) — solo si el servidor dice que hay algo que mostrarle */}
            {miCaja.visible && miCaja.caja && esDisponible(CLAVES.caja) ? (
              <FilaDeAjuste
                key="caja"
                icono="package"
                titulo="Tu Caja Renaser"
                detalle={etiquetaParaElAprendiz(miCaja.caja.estado)}
                onPress={() => setEnCaja(true)}
              />
            ) : null}
            {/* SOPORTE TI (spec 002) — solo la cuenta con ese rol: los interruptores de la app y su auditoría */}
            {veSoporteTi ? (
              <FilaDeAjuste
                key="soporte-ti"
                icono="toggleRight"
                titulo="Soporte TI"
                detalle="Interruptores y auditoría"
                etiqueta="Abrir la consola Soporte TI"
                onPress={() => setEnSoporteTi(true)}
              />
            ) : null}
            {/* ADMINISTRACIÓN — solo si el servidor dice que esta cuenta puede */}
            {capacidades.administrar && esDisponible(CLAVES.admin) ? (
              <FilaDeAjuste
                key="administracion"
                icono="users"
                titulo="Administración"
                detalle="Grupos, personas y solicitudes"
                etiqueta="Abrir Administración"
                onPress={() => setEnAdministracion(true)}
              />
            ) : null}
            {/* MI GRUPO (mentor o guía que acompaña un grupo) y MIS MENTORES (líder): como Administración, no en Hoy (2026-10-31).
                Las reglas son las de siempre: el rol, si acompaña un grupo y las entradas de Soporte TI. */}
            {paneles.filas.miGrupo ? (
              <FilaDeAjuste
                key="mi-grupo"
                icono="users"
                titulo={hayVariosGrupos(paneles.celula.vista?.grupos.length ?? 0, paneles.celula.hayAnteriores) ? 'Mis grupos' : 'Mi grupo'}
                detalle={hayVariosGrupos(paneles.celula.vista?.grupos.length ?? 0, paneles.celula.hayAnteriores) ? 'Tus grupos y aprendices' : 'Tus aprendices'}
                etiqueta={hayVariosGrupos(paneles.celula.vista?.grupos.length ?? 0, paneles.celula.hayAnteriores) ? 'Abrir Mis grupos' : 'Abrir Mi grupo'}
                onPress={() => paneles.ir(vistaDeEntradaAlGrupo(paneles.celula.vista?.grupos.length ?? 0, paneles.celula.hayAnteriores))}
              />
            ) : null}
            {paneles.filas.misMentores ? (
              <FilaDeAjuste
                key="mis-mentores"
                icono="award"
                titulo="Mis mentores"
                detalle="Grupos, consultas y reporte del mes"
                etiqueta="Abrir Mis mentores"
                onPress={() => paneles.ir({ tipo: 'misMentores' })}
              />
            ) : null}
            {/* CAMBIAR DE FORMACIÓN (spec 022): solo si el servidor dice que esta persona trabaja en más de una. Su detalle es la que usa ahora. */}
            {formacionDeLaSesion?.puedeElegir ? (
              <FilaDeAjuste
                key="cambiar-de-formacion"
                icono="layoutGrid"
                titulo="Cambiar de formación"
                detalle={formacionDeLaSesion.activa?.nombre ?? null}
                etiqueta={`Cambiar de formación. Ahora: ${formacionDeLaSesion.activa?.nombre ?? 'ninguna'}`}
                onPress={() => setEligiendoFormacion(true)}
              />
            ) : null}
            {/* TUVE UNA EMERGENCIA (D-244): solo si el servidor dice que esta cuenta puede pedirlo. */}
            {miEmergencia.visible && esDisponible(CLAVES.emergencia) ? (
              <FilaDeAjuste
                key="emergencia"
                icono="lifeBuoy"
                titulo="Tuve una emergencia"
                etiqueta="Tuve una emergencia: pedir volver a un día del programa"
                onPress={() => setEnEmergencia(true)}
              />
            ) : null}
            {/* MI RADAR (spec 012): desde el día 8, justo debajo de la emergencia. Su estado en una línea. */}
            {veMiRadar ? (
              <FilaDeAjuste
                key="mi-radar"
                icono="compass"
                titulo="Mi Radar"
                detalle={enMarchaMiRadar && configMiRadar ? textoDeMiRadar(configMiRadar) : DETALLE_DE_LA_FILA_SIN_PROGRAMA}
                etiqueta={`Mi Radar. ${enMarchaMiRadar && configMiRadar ? textoDeMiRadar(configMiRadar) : DETALLE_DE_LA_FILA_SIN_PROGRAMA}`}
                onPress={() => {
                  setMiRadarPorAviso(false);
                  setMiRadarSinPrograma(!enMarchaMiRadar);
                  setEnMiRadar(true);
                }}
              />
            ) : null}
            {/* MI DIAGNÓSTICO (spec 026): solo para quien tiene la ficha con diagnóstico. Reemplaza al Mapa de Renacimiento, que se retiró. */}
            {filaDelDiagnostico ? (
              <FilaDeAjuste
                key="mi-diagnostico"
                icono="fileText"
                titulo={filaDelDiagnostico.titulo}
                detalle={filaDelDiagnostico.detalle}
                etiqueta={`${filaDelDiagnostico.titulo}. ${filaDelDiagnostico.detalle}`}
                onPress={() => setEnDiagnostico(filaDelDiagnostico.pantalla)}
              />
            ) : null}
            {/* MI INGRESO (spec 032): solo si el servidor dice que hay un pago anotado. No repite «Mi onboarding» de Ajustes: esa es la de los
                documentos (ficha, Términos, Pacto); esta es la de los pagos, con los pasos como orientación. */}
            {miIngreso.visible && miIngreso.ingreso && esDisponible(CLAVES.pagos) ? (
              <FilaDeAjuste
                key="mi-ingreso"
                icono="wallet"
                titulo="Mi ingreso"
                detalle={detalleDeLaFila(miIngreso.ingreso)}
                etiqueta={`Mi ingreso. ${detalleDeLaFila(miIngreso.ingreso)}`}
                onPress={() => setEnMiIngreso(true)}
              />
            ) : null}
          </GrupoDeAjustes>
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* 2. CENTRO DE PERFIL ORGANIZADO EN 4 FASES/CAJONES EJECUTIVOS              */}
      {/* ========================================================================= */}
      {activeView === 'hub' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          {/* Banner de Usuario — ya no es un banner: era una tarjeta con borde dorado de 1.5 que
              adentro tenía otro disco con borde dorado, dos rectángulos para presentar a una
              persona. Ahora es una fila sobre el fondo de la pantalla; lo que la separa de lo que
              sigue es el aire, no un contorno. El disco pasó a `goldWash` porque sin la línea, con
              el `#292215` que tenía escrito a mano, quedaba una mancha marrón en modo claro. */}
          <View style={styles.profileBanner}>
            <View style={[styles.avatarLg, { backgroundColor: c.goldWash }]}>
              {profileAvatar ? (
                <Image source={{ uri: profileAvatar }} style={styles.avatarImageLarge} accessibilityLabel="Foto de perfil" />
              ) : (
                <Text style={{ color: c.goldInk, fontSize: 18, fontFamily: fuentes.negrita }}>{profileInitials}</Text>
              )}
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[t.cardTitle, { color: c.textStrong }]}>{profileName}</Text>
              {/* Eran dos líneas de 11 px: el correo y la fase de alguien no son micro-etiquetas,
                  son los datos del encabezado. A 13 se leen sin acercar el teléfono. */}
              <Text style={[t.small, { color: c.goldInk }]}>{profileEmail}</Text>
              <Text style={[t.small, { color: c.textSoft }]}>
                {[resumen ? `Día ${resumen.diaPrograma}` : null, rotuloDeFase(resumen?.fase)].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </View>

          {/* Ajustes como en iOS (rediseño del 2026-10-05): filas de 56 agrupadas, cada una con su
              baldosa dorada, y los grupos con un título en tipo oración. Los títulos decían «FASE 1:
              DATOS PERSONALES & PERFIL» … «FASE 4: PREFERENCIAS & SISTEMA»: «fase» chocaba con las
              cuatro fases del programa (decisión 14 del dueño).
              Corregido 2026-09-29 («textos verdaderos»): los subtítulos de estas filas prometían
              lo que la pantalla de destino no tiene. Decían «Nombre, foto, teléfono y
              contraseña», «Ubicación, redes y biografía somática», «Mi Onboarding (5 Etapas) ·
              El Pacto firmado, cuestionario y las 90 variables», «37 fotos subidas y verificadas
              por tu mentor» (fijo; y ningún mentor verifica), «Medallas y trofeos» (no hay
              registro de logros), «3 fases» (son 4) y «Video de bienvenida» (no hay video).
              Ahora dicen solo lo que existe; los conteos salen de los datos. */}
          <View style={{ gap: space.gapLg, paddingBottom: 28 }}>
            {esDisponible(CLAVES.perfil) ? (
            <GrupoDeAjustes titulo="Perfil">
              <FilaDeAjuste
                icono="user"
                titulo="Editar perfil"
                detalle="Nombre, foto, WhatsApp y departamento"
                onPress={() => setActiveView('editar_perfil')}
              />
              {/* Spec 046: el sobrenombre que reemplaza su nombre en el Muro (solo si el servidor lo ofrece). */}
              {sobrenombre.mio ? (
                <FilaDeAjuste
                  icono="pencil"
                  titulo={TEXTOS_DEL_SOBRENOMBRE.filaDeYo}
                  detalle={sobrenombre.mio.sobrenombre ?? TEXTOS_DEL_SOBRENOMBRE.sinSobrenombre}
                  onPress={() => setHojaDelSobrenombre(true)}
                />
              ) : null}
              {/* Spec 051: el WhatsApp confirmado con un código (solo si el servidor lo ofrece y el canal está listo). */}
              {whatsappConfirmado.estado?.disponible && esDisponible(CLAVES.cuentaWhatsapp) ? (
                <FilaDeAjuste
                  icono="chat"
                  titulo={TEXTOS_DEL_WHATSAPP.fila}
                  detalle={detalleDelWhatsapp(whatsappConfirmado.estado.confirmado)}
                  onPress={() => setHojaDelWhatsapp(true)}
                />
              ) : null}
            </GrupoDeAjustes>
            ) : null}
            <HojaDelWhatsapp
              visible={hojaDelWhatsapp}
              confirmado={whatsappConfirmado.estado?.confirmado ?? null}
              alCerrar={() => setHojaDelWhatsapp(false)}
              alConfirmar={() => void whatsappConfirmado.recargar()}
            />
            <HojaDelSobrenombre
              visible={hojaDelSobrenombre}
              mio={sobrenombre.mio}
              alCerrar={() => setHojaDelSobrenombre(false)}
              alGuardar={sobrenombre.actualizar}
            />

            <GrupoDeAjustes titulo="Tu proceso">
              <FilaDeAjuste
                icono="listChecks"
                titulo="Mis documentos"
                detalle="Tu Pacto de Renacimiento"
                onPress={() => setActiveView('onboarding')}
              />
              {esDisponible(CLAVES.evidencias) ? (
              <FilaDeAjuste
                icono="images"
                titulo="Mis evidencias"
                detalle={resumenDeEvidencias({
                  cargando: cargandoEvidencias,
                  error: errorEvidencias,
                  cantidad: evidencias.length,
                  hayMas: hayMasEvidencias,
                })}
                onPress={() => setActiveView('evidencias')}
              />
              ) : null}
            </GrupoDeAjustes>

            {/* Decisión del cliente (2026-09-04): "Espejo de la Sombra" (catarsis privada +
                informe semanal con IA) YA NO VA. Se quitaron la entrada del menú y su sub-vista
                completa, más el estado `catarsisText` y el valor 'espejo' de `activeView`, que
                quedaban sin uso. El módulo `rag` del backend (InformeEspejoSombra) NO se tocó:
                esto es solo el acceso desde la app. Recuperable del historial de git si vuelve. */}
            <GrupoDeAjustes titulo="Herramientas">
              <FilaDeAjuste
                icono="compass"
                titulo="El Método Renaser"
                detalle={`${METODO_FASES.length} fases para comprenderte y sostener tu transformación`}
                onPress={() => setActiveView('metodo')}
              />
              {/* Spec 045 (US5): volver a ver el recorrido de bienvenida. Lleva a Hoy y lo empieza desde el principio. */}
              <FilaDeAjuste
                icono="map"
                titulo="Ver el recorrido"
                detalle="Dónde está cada cosa: Hoy, Plan y Entrenar"
                onPress={() => {
                  setActiveView('main');
                  pedirVerElRecorrido();
                }}
              />
            </GrupoDeAjustes>

            <GrupoDeAjustes titulo="Preferencias">
              {esDisponible(CLAVES.notificaciones) ? (
              <FilaDeAjuste
                icono="bell"
                titulo="Notificaciones"
                detalle="Qué avisos te llegan"
                onPress={() => setActiveView('notificaciones')}
              />
              ) : null}
              {/* E-10 (26/09, decisión del dueño): una sección para personalizar las alarmas. */}
              <FilaDeAjuste
                icono="alarmClock"
                titulo="Alarmas"
                detalle="Despertar, eventos y sonido"
                onPress={() => setActiveView('alarmas')}
              />
              {/* 2026-11-24 (autorizado por el dueño, issue #255, norma 2.5.1 de la App Store): solo en iPhone y iPad, el lugar fijo
                  donde la app nombra «Salud de Apple» con su ícono oficial y deja conectarla o desconectarla. */}
              {muestraSaludDeApple(Platform.OS) ? <FilaSaludDeApple cuentaId={user?.id ?? null} /> : null}
              {/* D-167: solo si la memoria está encendida, o si quedó algo de antes para borrar. La
                  baldosa es el orbe de SER, su cara en Hoy y en el botón flotante (era un cerebro, el
                  mismo de la dimensión «Mente»). */}
              {mostrarMemoria(memoriaRenasia.memoria) && esDisponible(CLAVES.ia) ? (
                <FilaDeAjuste
                  baldosa={<FenixDeSerQuieto size={LADO_BALDOSA} />}
                  titulo={`Lo que ${NOMBRE_ACOMPANANTE} recuerda de ti`}
                  detalle="Míralo y bórralo cuando quieras"
                  etiqueta={`Ver lo que ${NOMBRE_ACOMPANANTE} recuerda de ti`}
                  onPress={() => {
                    /* Se vuelve a pedir al abrir: la pestaña Yo queda montada y, sin esto, la
                       pantalla mostraba lo de hace una hora aunque Renasia ya hubiera aprendido
                       algo nuevo (visto en el emulador, 2026-09-25). */
                    void memoriaRenasia.recargar();
                    setActiveView('memoria_renasia');
                  }}
                />
              ) : null}
              {/* La fila no se toca: se toca el interruptor. Envolverlo en algo tocable hace que un
                  toque cambie el modo dos veces y vuelva a donde estaba. El ícono acompaña al estado
                  (sol = ahora está claro); lo que va a pasar lo dice el interruptor. */}
              <FilaDeAjuste
                icono={mode === 'dark' ? 'moon' : 'sun'}
                titulo="Modo oscuro"
                detalle="Descansa la vista de noche"
                accesorio={<Interruptor valor={mode === 'dark'} onCambiar={toggle} etiqueta="Modo oscuro" />}
              />
            </GrupoDeAjustes>

            {/* D-245: la Política de Privacidad pública (exigida por Google Play). Grupo propio
                «Legal» y no dentro de Preferencias: no es algo que se configure. Abre la página
                estática de la web en el navegador (otra pestaña en web); no es una sub-vista. */}
            <GrupoDeAjustes titulo="Legal">
              <FilaDeAjuste
                icono="lock"
                titulo="Política de privacidad"
                detalle="Qué datos guardamos y para qué"
                onPress={() => void abrirPoliticaDePrivacidad()}
              />
            </GrupoDeAjustes>

            {/* Lo que cierra o borra la cuenta, aparte y al final, en rojo (decisión 10 del dueño,
                2026-10-05). «Eliminar mi cuenta» vivía en Yo como un enlace subrayado al pie; Google
                Play exige que se encuentre, así que acá es una fila visible, con «›» porque abre su
                pantalla. «Cerrar sesión» estaba dos veces (en Yo y acá): queda esta, sin «›» porque
                no abre nada, lo hace. */}
            <GrupoDeAjustes>
              {/* Spec 002, fase 2: esta fila NUNCA se esconde (Google Play exige que se encuentre). Si la pantalla de la
                  app no está disponible para la cuenta (`cuenta.eliminar` en `noDisponibles`), abre la página pública
                  `/eliminar-cuenta` en el navegador. */}
              <FilaDeAjuste
                icono="trash"
                titulo="Eliminar mi cuenta"
                peligro
                onPress={() => (esDisponible(CLAVES.cuentaEliminar) ? setEliminandoCuenta(true) : void abrirEliminarCuentaEnLaWeb())}
              />
              <FilaDeAjuste
                icono="logout"
                titulo="Cerrar sesión"
                peligro
                sinChevron
                onPress={logout}
              />
            </GrupoDeAjustes>
          </View>
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* SUB-VISTA: LO QUE RENASIA RECUERDA DE TI (D-167)                          */}
      {/* ========================================================================= */}
      {activeView === 'memoria_renasia' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          {/* El título «Lo que SER recuerda de ti» se fue: lo dice la cabecera. */}
          <MemoriaDeRenasia
            memoria={memoriaRenasia.memoria}
            cargando={memoriaRenasia.cargando}
            borrando={memoriaRenasia.borrando}
            error={memoriaRenasia.error}
            onOlvidar={id => void memoriaRenasia.olvidar(id)}
            onOlvidarTodo={() => void memoriaRenasia.olvidarTodo()}
            onReintentar={() => void memoriaRenasia.recargar()}
          />
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* 3. SUB-VISTA: 🎙️ MI ONBOARDING (2 ETAPAS)                                */}
      {/* ========================================================================= */}
      {activeView === 'onboarding' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          {/* Alineado a la izquierda. El par "título centrado + párrafo centrado" obliga al ojo a
              volver al centro en cada línea y es el gesto de plantilla que esta pasada viene a
              quitar. Y el párrafo estaba a 11 px: es texto de lectura, va en `t.body` (15/22). */}
          <View style={{ gap: 8 }}>
            {/* «Tu proceso» y no «Tu proceso completo» (dueño, 2026-10-05): junto a «1 de 2 etapas
                completadas» se leía como «ya terminé». */}
            <Text style={[t.cardTitle, { color: c.textStrong, fontSize: 20, lineHeight: 27 }]}>
              Tu proceso
            </Text>
            <Text style={[t.body, { color: c.textSoft }]}>
              Dos etapas para poner por escrito quién eras, quién eres y en quién te estás convirtiendo. Cada etapa se guarda al terminarla.
            </Text>
          </View>

          {/*
            Acá vivía el banner "Tu ventana de 24 horas está abierta · Te quedan 1 h 18 min —
            cierra a las 6:00 pm". Retirado el 2026-09-05 a pedido del dueño: no había ningún
            reloj detrás. Era texto fijo — decía "1 h 18 min" a cualquier hora del día, para
            siempre, y anunciaba un cierre que nunca ocurría. Vuelve cuando esté definido qué es
            esa ventana y el backend pueda decir cuándo abre y cuándo cierra de verdad.
          */}

          {/* Barra de Progreso — el riel pasó de `cardBg` con borde a `divider` sin borde: en modo
              claro `cardBg` (#FDFCFA) es casi el fondo de la pantalla, así que el único que
              dibujaba la barra era el contorno. Ahora la dibuja el color, como en `metodoProgressTrack`. */}
          <View style={{ gap: 8 }}>
            <View style={[styles.progressBarBg, { backgroundColor: c.divider }]}>
              {/* El ancho sale del conteo real. Estaba fijo en 60%, así que la barra decía una
                  cosa y el texto de abajo otra apenas el conteo dejara de ser tres. */}
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.round((etapasOnboarding.completadas / ONBOARDING_STAGES.length) * 100)}%`,
                    backgroundColor: c.gold,
                  },
                ]}
              />
            </View>
            {/* Era 10 px y centrado: por debajo del mínimo de micro-etiqueta y desalineado
                respecto del inicio de la barra que describe. */}
            <Text style={[t.small, styles.cifras, { color: c.textSoft }]}>
              {etapasOnboarding.completadas} de {ONBOARDING_STAGES.length} {ONBOARDING_STAGES.length === 1 ? 'etapa completada' : 'etapas completadas'}
            </Text>
          </View>

          {/* Las etapas */}
          <View style={{ gap: space.gap, paddingBottom: 28 }}>
            {ONBOARDING_STAGES.map(stage => {
              // El estado de cada etapa sale de datos reales, no del array: `pactSignedAt` para el Pacto.
              const estado = etapasOnboarding.pacto;
              const completada = estado === 'completada';
              const enProgreso = estado === 'en_progreso';
              const descripcion = completada
                ? 'Completada · toca para revisar'
                : enProgreso
                ? 'Empezada · toca para continuar'
                : stage.descPendiente;

              return (
              <Presionable
                key={stage.id}
                accessibilityRole="button"
                accessibilityLabel={`${stage.title}. ${descripcion}`}
                onPress={() => setActiveView('pacto')}
                style={[
                  styles.stageCard,
                  {
                    borderColor: enProgreso ? c.gold : c.border,
                    backgroundColor: enProgreso ? c.cardBgAlt : c.cardBg,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  {/* Los discos eran casi negros escritos a mano (`#173429`, `#2A2620`) con un «✓» de
                      texto de 11 px: en claro desentonaban. Ahora salen del tema (2026-10-05): hecha,
                      lavado verde con el ✓ de 16; empezada, dorado; pendiente, lavado dorado con su
                      número. */}
                  <View
                    style={[
                      styles.stageCheckCircle,
                      { backgroundColor: completada ? c.successWash : enProgreso ? c.gold : c.goldWash },
                    ]}
                  >
                    {completada ? (
                      <Icon name="check" size={TAMANO_ICONO.chico} color={c.success} />
                    ) : (
                      <Text
                        style={[
                          styles.cifras,
                          {
                            color: enProgreso ? c.onGold : c.goldInk,
                            fontFamily: fuentes.negrita,
                            fontSize: 14,
                          },
                        ]}
                      >
                        {stage.num}
                      </Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[t.cardTitle, { color: enProgreso ? c.goldInk : c.textStrong }]}>
                      {stage.title}
                    </Text>
                    <Text style={[t.small, { color: c.textSoft }]}>
                      {descripcion}
                    </Text>
                  </View>
                </View>
                <Icon name="chevron" size={20} color={enProgreso ? c.goldInk : c.chevron} />
              </Presionable>
              );
            })}

            {/* Spec 027 (FR-023): los términos que aceptó, en solo lectura. Solo si el servidor dice que aceptó unos: sin ellos
                (un backend anterior, sin red) la fila no se dibuja, y no es una etapa: no cuenta en «N de 2 etapas». */}
            {terminosAceptados?.tipo === 'listo' ? (
              <Presionable
                accessibilityRole="button"
                accessibilityLabel={`Términos y condiciones. ${descripcionDeLosTerminos(terminosAceptados.aceptados)}`}
                onPress={() => setActiveView('terminos')}
                style={[styles.stageCard, { borderColor: c.border, backgroundColor: c.cardBg }]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  <View style={[styles.stageCheckCircle, { backgroundColor: c.goldWash }]}>
                    <Icon name="fileText" size={TAMANO_ICONO.chico} color={c.goldInk} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[t.cardTitle, { color: c.textStrong }]}>Términos y condiciones</Text>
                    <Text style={[t.small, { color: c.textSoft }]}>{descripcionDeLosTerminos(terminosAceptados.aceptados)}</Text>
                  </View>
                </View>
                <Icon name="chevron" size={20} color={c.chevron} />
              </Presionable>
            ) : null}
          </View>
        </ScrollView>
      )}

      {/* Spec 027 (FR-023): los términos que aceptó, en solo lectura: versión, día, firma y texto. */}
      {activeView === 'terminos' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: horizontalPadding,
              maxWidth: contentMaxWidth,
              alignSelf: isTablet ? 'center' : 'stretch',
              width: isTablet ? '100%' : undefined,
              paddingBottom: 36,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {terminosAceptados?.tipo === 'listo' ? (
            <TerminosAceptadosVista aceptados={terminosAceptados.aceptados} />
          ) : (
            <Text style={[t.body, { color: c.textSoft }]}>
              {terminosAceptados ? 'No pudimos leer tus términos. Vuelve a Mis documentos e inténtalo de nuevo.' : 'Cargando tus términos…'}
            </Text>
          )}
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* 4. SUB-VISTA: 📜 EL PACTO DE RENACIMIENTO (CON FIRMA)                     */}
      {/* ========================================================================= */}
      {activeView === 'pacto' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          {/* Encabezado alineado a la izquierda y sin el contorno del disco, que vivía justo
              encima del borde del documento. "Léelo despacio" es una instrucción que se lee, no
              una micro-etiqueta: pasa de 10.5 a 15. */}
          <View style={{ gap: 10 }}>
            <View style={[styles.iconShieldCircle, { backgroundColor: c.goldWash }]}>
              <Icon name="signature" size={TAMANO_ICONO.normal} color={c.goldInk} />
            </View>
            <Text style={[t.cardTitle, { color: c.textStrong, fontSize: 20, lineHeight: 27 }]}>
              Pacto de Renacimiento
            </Text>
            <Text style={[t.body, { color: c.textSoft }]}>
              Léelo despacio. Léelo en voz alta si puedes.
            </Text>
          </View>

          {/* Manifiesto y Cláusulas
              El contorno dorado de esta tarjeta es el ÚNICO que se conserva en el archivo, y a
              propósito: acá el borde es el canto de un documento que se firma, no un adorno para
              destacar una tarjeta (baja de 1.5 a 1).
              El cambio de fondo es el importante: el manifiesto estaba a 11 px y las diez
              cláusulas a 10.5. La regla §4 de .arnes/AGENTS.md dice, con todas las letras, que las cláusulas van
              entre 14 y 15.5 — se le estaba pidiendo a alguien de 40–60 años que leyera y firmara
              un compromiso en letra de nota al pie. Todo pasa a `t.body` (15/22). */}
          <View style={[styles.pactoDocumentCard, { borderColor: c.gold, backgroundColor: c.cardBgAlt }]}>
            <View style={{ borderBottomWidth: 1, borderBottomColor: c.divider, paddingBottom: 12 }}>
              <Text style={{ fontFamily: fuentes.negrita, color: c.goldInk, fontSize: 16, fontStyle: 'italic' }}>
                Pacto de Renacimiento
              </Text>
              <Text style={[t.small, { color: c.textSoft, marginTop: 4 }]}>Acto fundacional</Text>
            </View>

            <Text style={[t.body, { color: c.text }]}>
              Yo, <Text style={{ color: c.goldInk, fontFamily: fuentes.negrita }}>{profileName}</Text>, en pleno uso de mi consciencia, declaro este pacto conmigo mismo en presencia del sistema RENASER y de la versión más alta de mí.
            </Text>

            <Text style={[t.body, { color: c.text }]}>
              <Text style={{ fontFamily: fuentes.negrita, color: c.textStrong }}>Renuncio a la mediocridad.</Text> Renuncio al desdén con que he tratado mi cuerpo, mi mente, mis emociones y mi tiempo.
            </Text>

            <View style={{ gap: 10, marginVertical: 4 }}>
              {clausulasDeMiPacto.map(clause => (
                <Text key={clause} style={[t.body, { color: c.textSoft }]}>
                  {clause}
                </Text>
              ))}
            </View>

            <Text style={[t.body, { color: c.goldInk, fontFamily: fuentes.negrita, borderTopWidth: 1, borderTopColor: c.divider, paddingTop: 12 }]}>
              Si lo cumplo, gano una identidad nueva. Si lo abandono, pierdo la versión de mí que ya estaba esperando del otro lado.
            </Text>
          </View>

          {/* Ya firmado (decisión 12 del dueño, 2026-10-05): en solo lectura, con la fecha de la
              firma. Antes se veía el lienzo vacío y «Sellar mi compromiso» otra vez, como si nunca
              se hubiera firmado. La firma dibujada se ve arriba de la fecha desde D-253 (la pide
              `PactoFirmado`; decía que no se mostraba porque el servidor no la devolvía). Mientras no
              se sepa (`desconocido`, sin red) se ofrece firmar, como antes. */}
          {pactoYaFirmado ? (
            <PactoFirmado firmadoEn={etapasOnboarding.pactoFirmadoEn} />
          ) : (
            <>
              {/* Firma Digital con el Dedo — el recuadro exterior perdió su borde: adentro vive el
                  lienzo, que es la afordancia de verdad. Eran dos rectángulos concéntricos para
                  pedir una sola firma.

                  Acá vivía la maqueta que no dejaba firmar (ver el comentario de `sellarPacto`).
                  Ahora es el `SignatureCanvas` de verdad, el mismo que usan Términos y `PactoScreen`:
                  trae los tres flags anti-intercepción de la regla §3 de .arnes/AGENTS.md para que el `ScrollView` de
                  Android no le robe el gesto al dedo, y en modo dual, porque el nombre caligráfico
                  que se veía antes era —sin serlo— la firma electrónica que §3 pide ofrecer. */}
              <View style={styles.signatureBox}>
                <Text style={{ fontFamily: fuentes.negrita, color: c.goldInk, fontSize: 15, fontStyle: 'italic' }}>
                  Firma con tu dedo
                </Text>

                <SignatureCanvas
                  ref={firmaPactoRef}
                  // La pantalla ya rotula el recuadro con «Firma con tu dedo» justo arriba: el
                  // cintillo propio del lienzo sería el segundo título de lo mismo. El pie SÍ se deja
                  // (es donde vive "Limpiar firma").
                  hideHeader
                  nombreFirmaElectronica={profileName}
                  initialSignature={firmaPacto}
                  onSignatureChange={(valida, datos) => setFirmaPacto(valida ? datos : null)}
                />

                <Text style={[t.small, { color: c.textSoft, textAlign: 'center' }]}>
                  Tu firma se registra al sellar el Pacto.
                </Text>
              </View>

              <GoldButton
                label="Sellar mi compromiso"
                icon="check"
                iconPosition="left"
                onPress={sellarPacto}
                disabled={!firmaPacto}
                loading={sellandoPacto}
                style={{ width: '100%', marginBottom: 28 }}
                textStyle={{ fontSize: 15, letterSpacing: 0 }}
              />
            </>
          )}
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* 5. SUB-VISTA: 📸 REGISTRO DE EVIDENCIAS                                   */}
      {/* ========================================================================= */}
      {activeView === 'evidencias' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[t.cardTitle, { color: c.textStrong }]}>Tus Evidencias Somáticas</Text>
              {/* Decia "37 fotos subidas · 100% verificadas", escrito a mano, a cualquiera.
                  Era 10.5: es la línea que resume el conteo, texto de ayuda (12–13.5), no micro. */}
              <Text style={[t.small, { color: c.textSoft }]}>
                {cargandoEvidencias
                  ? 'Cargando tus evidencias…'
                  : errorEvidencias
                    ? 'No se pudo cargar el conteo'
                    : evidencias.length === 0
                      ? 'Todavía no subiste ninguna'
                      : hayMasEvidencias
                        ? 'Tus evidencias más recientes'
                        : `${evidencias.length} ${evidencias.length === 1 ? 'evidencia' : 'evidencias'} · ${verificadasEvidencias} verificada${verificadasEvidencias === 1 ? '' : 's'}`}
              </Text>
            </View>
            {/* Corregido 2026-09-29: solo mostraba «Abriendo selector de cámara…» y no abría
                nada. Ahora elige el hábito de hoy y sigue el registro con foto de Training. En
                web no aparece: ahí Training tampoco usa la cámara directa. */}
            {Platform.OS !== 'web' ? (
              <Pressable
                onPress={() => setEligiendoHabitoParaFoto(true)}
                accessibilityRole="button"
                accessibilityLabel="Subir la foto de un hábito de hoy"
                style={[styles.createHabitBtn, { backgroundColor: c.gold }]}
              >
                <Text style={[t.small, { color: c.onGold, fontFamily: fuentes.negrita }]}>+ Subir Foto</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.gap, paddingBottom: 28 }}>
            {evidencias.map(ev => {
              const validada = ev.estadoValidacion === ESTADO_EVIDENCIA.VALIDA;
              const rechazada = ev.estadoValidacion === ESTADO_EVIDENCIA.RECHAZADA
                || ev.estadoValidacion === ESTADO_EVIDENCIA.ANULADA_ADMIN;
              const colorEstado = validada ? c.success : rechazada ? c.danger : c.goldInk;
              return (
                <View
                  key={ev.id}
                  style={[
                    styles.evidenceCard,
                    {
                      borderColor: c.border,
                      backgroundColor: c.cardBg,
                      width: isTablet ? '31%' : '47.5%',
                    },
                  ]}
                >
                  {/* El cuadro del ícono pasa a lavado dorado: dentro de una tarjeta que ya tiene
                      borde, `cardBgAlt` es blanco puro en modo claro y no se distinguía de nada.
                      2026-10-05 (D-252): la foto real encima; tocarla la abre en grande. */}
                  <MiniaturaDeEvidencia
                    evidencia={ev}
                    style={[styles.evidenceImgBox, { backgroundColor: c.goldWash }]}
                    tamanoIcono={26}
                    colorIcono={c.goldInk}
                    ampliable
                  />
                  <Text style={[t.cardTitle, { color: c.textStrong, fontSize: 14 }]} numberOfLines={2}>
                    {ev.contenidoTexto?.trim() || ETIQUETA_TIPO_EVIDENCIA[ev.tipo] || 'Evidencia'}
                  </Text>
                  <Text style={[t.small, styles.cifras, { color: c.goldInk }]}>
                    {fechaDeEvidencia(ev.subidaEn ?? ev.timestampExif)}
                  </Text>
                  {/* Era una píldora con borde propio dentro de una tarjeta con borde. El estado
                      ya lo dice el color del texto; la caja sólo agregaba una línea más. */}
                  <Text style={[t.small, styles.rotulo, { color: colorEstado, marginTop: 4 }]}>
                    {ETIQUETA_ESTADO_EVIDENCIA[ev.estadoValidacion] ?? ev.estadoValidacion}
                  </Text>
                </View>
              );
            })}

            {/* Los tres estados se dicen distinto porque no significan lo mismo: todavia no se
                sabe, no se pudo preguntar, o se pregunto y no hay ninguna. */}
            {/* Los tres estados van alineados a la izquierda, como el resto del texto de lectura
                de la pantalla, y en `t.body`: eran 13 y 12.5 px centrados. */}
            {cargandoEvidencias && (
              <Text style={[t.body, { color: c.textSoft, width: '100%', paddingVertical: 20 }]}>
                Cargando tus evidencias…
              </Text>
            )}
            {!cargandoEvidencias && errorEvidencias && (
              <View style={{ width: '100%', paddingVertical: 20, alignItems: 'flex-start', gap: 12 }}>
                <ErrorDeCarga mensaje={errorEvidencias} style={t.body} />
                <GoldButton label="Reintentar" variant="outline" onPress={recargarEvidencias} />
              </View>
            )}
            {!cargandoEvidencias && !errorEvidencias && evidencias.length === 0 && (
              <View style={{ width: '100%', paddingVertical: 24, alignItems: 'flex-start', gap: 8 }}>
                <Icon name="camera" size={26} color={c.chevron} />
                <Text style={[t.cardTitle, { color: c.textStrong, marginTop: 4 }]}>
                  Todavía no subiste evidencias
                </Text>
                <Text style={[t.body, { color: c.textSoft }]}>
                  Cada foto que selles queda aquí, con la fecha y su estado de validación.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* 8. SUB-VISTA: 👤 EDITAR PERFIL                                            */}
      {/* ========================================================================= */}
      {activeView === 'editar_perfil' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          {/* El avatar sigue centrado a propósito: es una imagen, no texto de lectura. Lo que se
              fue es su contorno dorado y el `#292215` escrito a mano, que en modo claro dibujaba
              un círculo marrón sobre el fondo crema.
              Rediseño 2026-10-05: «Cambiar Foto 📷» llevaba un emoji (cambia de forma entre Android,
              iOS y la web e ignora el tema). Ahora la cámara es una insignia sobre la foto, y la foto
              y el texto son UN botón que responde al dedo. */}
          <Presionable
            disabled={subiendoAvatar}
            accessibilityRole="button"
            accessibilityLabel="Cambiar tu foto de perfil"
            accessibilityState={{ disabled: subiendoAvatar, busy: subiendoAvatar }}
            onPress={async () => {
              /* El selector PROPIO del perfil, no el de evidencias: aquel pide el permiso
                 hablando de "la evidencia de tu hábito" y, sobre todo, no recorta — una foto
                 apaisada entraba al círculo con la cara fuera del encuadre. */
              const archivo = await elegirFotoDePerfil();
              if (!archivo) return;
              setSubiendoAvatar(true);
              try {
                const subida = await authApi.solicitarUrlAvatar(archivo.mimeType);
                await authApi.subirAvatarAS3(subida.url, archivo.uri, archivo.mimeType);
                await authApi.confirmarAvatar(subida.bucket, subida.ruta);
                await refrescarPerfil();
                confirmar('Foto actualizada.', 'editar_perfil');
              } catch (error) {
                Alert.alert('No se pudo actualizar la foto', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
              } finally {
                setSubiendoAvatar(false);
              }
            }}
            contenedorStyle={{ alignSelf: 'center' }}
            style={{ alignItems: 'center', gap: 8 }}
          >
            <View>
              <View style={[styles.avatarLg, { backgroundColor: c.goldWash, width: 76, height: 76, borderRadius: 38 }]}>
                {profileAvatar ? (
                  <Image source={{ uri: profileAvatar }} style={styles.avatarImageLarge} accessibilityLabel="Foto de perfil" />
                ) : (
                  <Text style={{ color: c.goldInk, fontSize: 24, fontFamily: fuentes.negrita }}>{profileInitials}</Text>
                )}
              </View>
              <View style={[styles.insigniaCamara, { backgroundColor: c.gold, borderColor: c.bg }]}>
                <Icon name="camera" size={TAMANO_ICONO.chico} color={c.onGold} />
              </View>
            </View>
            <Text style={[t.small, { color: c.goldInk, fontFamily: fuentes.media, fontSize: 15 }]}>
              {subiendoAvatar ? 'Subiendo…' : 'Cambiar foto'}
            </Text>
          </Presionable>

          {/* Las etiquetas de campo pasan de 10.5 a 13: son lo que le dice a alguien qué escribir
              en cada casilla, no una marca al margen. */}
          <View style={{ gap: space.gap }}>
            <View style={{ gap: 6 }}>
              <Text style={[t.small, styles.rotuloCampo, { color: c.textStrong }]}>Nombre completo</Text>
              <TextInput
                value={profileName}
                onChangeText={setProfileName}
                style={[styles.modalInputText, { borderColor: c.border, backgroundColor: c.cardBg, color: c.text }]}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[t.small, styles.rotuloCampo, { color: c.textStrong }]}>Correo electrónico</Text>
              <TextInput
                value={profileEmail}
                keyboardType="email-address"
                editable={false}
                placeholder="Correo de la cuenta"
                style={[styles.modalInputText, { borderColor: c.border, backgroundColor: c.cardBg, color: c.text }]}
              />
            </View>

            {/* El número que la persona puso en su ficha («WhatsApp principal»), con el mismo selector de país de la ficha. */}
            <CampoWhatsappDelPerfil
              lectura={whatsapp.lectura}
              valor={whatsapp.valor}
              version={whatsapp.version}
              error={whatsapp.error}
              onCambiar={whatsapp.cambiar}
              onReintentar={() => void whatsapp.reintentar()}
            />

            <View style={{ gap: 6 }}>
              <Text style={[t.small, styles.rotuloCampo, { color: c.textStrong }]}>Departamento o área</Text>
              <TextInput
                value={profileDepartment}
                onChangeText={setProfileDepartment}
                style={[styles.modalInputText, { borderColor: c.border, backgroundColor: c.cardBg, color: c.text }]}
              />
            </View>

          </View>

          <GoldButton
            label={guardandoPerfil ? 'Guardando…' : 'Guardar cambios'}
            icon={guardandoPerfil ? undefined : 'check'}
            iconPosition="left"
            textStyle={{ fontSize: 15, letterSpacing: 0 }}
            onPress={async () => {
              if (!profileName.trim()) {
                Alert.alert('Falta tu nombre', 'Escribe tu nombre completo para guardar el perfil.');
                return;
              }
              /* El WhatsApp se revisa ANTES de guardar nada: vaciarlo no se guarda (en la ficha es obligatorio) y un número que no cumple la regla
                 de la ficha tampoco; así no queda el nombre guardado y el número rechazado a medias. */
              const decisionWhatsapp = whatsapp.decidir();
              if (decisionWhatsapp.tipo === 'rechazar') {
                whatsapp.marcarError(decisionWhatsapp.aviso.mensaje);
                Alert.alert(decisionWhatsapp.aviso.titulo, decisionWhatsapp.aviso.mensaje);
                return;
              }
              setGuardandoPerfil(true);
              try {
                const resultado = await guardarElPerfil({
                  decision: decisionWhatsapp,
                  guardarPerfil: () => actualizarPerfil({ fullName: profileName, avatarUrl: profileAvatar, department: profileDepartment }),
                  guardarWhatsapp: whatsapp.guardar,
                });
                if (resultado === 'whatsapp-fallo') {
                  Alert.alert(
                    'No se pudo guardar tu WhatsApp',
                    'Tu nombre y tu foto sí se guardaron. Revisa tu conexión y vuelve a tocar «Guardar cambios».',
                  );
                  return;
                }
                // Era un diálogo «Perfil guardado»: ahora una línea en Ajustes, que se va sola.
                confirmar('Perfil guardado.', 'hub');
                setActiveView('hub');
              } catch (error) {
                Alert.alert('No se pudo guardar', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
              } finally {
                setGuardandoPerfil(false);
              }
            }}
            disabled={guardandoPerfil}
            style={{ width: '100%', marginBottom: 28 }}
          />
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* 10. SUB-VISTA: ✨ EL MÉTODO RENASER                                       */}
      {/* ========================================================================= */}
      {activeView === 'metodo' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          {/* Portada del método, alineada a la izquierda (`t.screenTitle`, la serif). El orbe
              llevaba el asterisco de Espíritu teñido del color de cada fase; ahora es la brújula de
              la fila de Ajustes, en la tinta del tema. */}
          <View style={styles.metodoContent}>
            <View style={styles.metodoHero}>
              <View style={[styles.metodoOrb, { backgroundColor: c.goldWash }]}>
                <Icon name="compass" size={TAMANO_ICONO.grande} color={c.goldInk} />
              </View>
              <Text style={[t.screenTitle, { color: c.textStrong }]}>El Método Renaser</Text>
              <Text style={[t.body, styles.metodoHeroSubtitle, { color: c.textSoft }]}>{`${metodoFases.length} fases en ${duracionDelPrograma} días: verte sin filtros, desarmar el sabotaje, elegir desde el gozo y ejecutar.`}</Text>
            </View>

            <MetodoEnPaginas fases={metodoFases} margenLateral={horizontalPadding} />

            {/* Era `t.micro` forzado a 12 y centrado: una frase se lee, no se rotula. Corta antes de la
                franja del botón flotante de SER, como «Siguiente fase» (2026-10-05): en una pantalla
                alta queda en reposo a su altura. */}
            <Text style={[t.small, { color: c.micro, paddingRight: entradaParaElLanzador(horizontalPadding) }]}>Desliza para pasar de fase. Lee una en 20 segundos y vuelve cuando quieras.</Text>
          </View>
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* 12. SUB-VISTA: 🔔 NOTIFICACIONES                                          */}
      {/* ========================================================================= */}
      {activeView === 'notificaciones' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          <InterruptoresDeAvisos />
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* 13. SUB-VISTA: ALARMAS (2026-09-26, E-10)                                  */}
      {/* ========================================================================= */}
      {activeView === 'alarmas' && (
        <ScrollView
          {...barraAlDesplazar}
          keyboardShouldPersistTaps="handled"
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
        >
          {user?.id ? <SeccionAlarmas userId={user.id} pagos={miIngreso.ingreso?.pagos ?? null} /> : null}
        </ScrollView>
      )}

      <ElegirHabitoParaFotoModal
        visible={eligiendoHabitoParaFoto}
        onCerrar={() => setEligiendoHabitoParaFoto(false)}
        onElegir={subirFotoDe}
        titulos={renombre.titulos}
      />
      <RegistroConFotoModal {...registroConFoto.modal} />
      <SelectorDeFormacion visible={eligiendoFormacion} alCerrar={() => setEligiendoFormacion(false)} />
    </SafeAreaView>
  );
}

/**
 * Pasada de limpieza visual del 2026-09-14, la misma que ya se hizo en Hoy, Plan y Training.
 *
 * **Qué borde sobrevive y cuál no.** La regla que se aplicó en todo el archivo: un `borderWidth`
 * se queda sólo si el elemento es un **contenedor externo** (se apoya en el fondo de la pantalla)
 * o una **afordancia** (algo que se toca: un campo, un botón, una fila pulsable). Todo borde que
 * vivía DENTRO de otro borde se fue — los discos de avatar, los círculos de ícono, la píldora de
 * estado de una evidencia. Ahí la forma la da un fondo lavado, no una línea.
 *
 * **Por qué, cuando se quita un borde, a veces cambia el fondo.** En modo claro `bg` (#FCFBF9) y
 * `cardBg` (#FDFCFA) son prácticamente el mismo color: lo que dibuja una tarjeta es su BORDE, no
 * su fondo. Así que un disco al que se le quita la línea y se le deja `cardBg` desaparece. Por eso
 * los que perdieron el borde pasaron a `goldWash`/`divider`, que sí se ven en los dos modos — es
 * el mismo movimiento que se hizo en Hoy con `eventIconBox` y `wallAvatar`.
 *
 * **Radios.** Contenedor `space.radius` (20), interno `space.radiusSm` (12). Antes había once
 * valores distintos entre 6 y 25 sin criterio.
 *
 * **Alturas.** Todo lo pulsable llega a 48 px (regla §4 de .arnes/AGENTS.md). Había botones de 25 px de alto.
 */
const styles = StyleSheet.create({
  /* `gapLg` entre bloques: el espacio es lo que ahora separa las secciones, así que los
     `marginTop` sueltos que tenía cada hijo (12, 14, 16, 10…) se fueron de acá y del JSX. Con
     ellos puestos el gap se sumaba dos veces. */
  content: {
    flexGrow: 1,
    paddingHorizontal: space.screenX,
    paddingBottom: ESPACIO_PARA_LANZADOR,
    gap: space.gapLg,
  },
  /** Cifras que cambian en pantalla: ancho de dígito fijo para que nada salte (regla §4 de .arnes/AGENTS.md). */
  cifras: { fontVariant: ['tabular-nums'] },
  metodoContent: { gap: space.gap, paddingBottom: 34 },
  /* Alineado a la izquierda: el título del método y su bajada son texto de lectura. */
  metodoHero: { gap: 8 },
  metodoOrb: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  metodoHeroSubtitle: { maxWidth: 420 },
  /* Quién eres, arriba de Yo. Ya no se toca (2026-10-05), así que no lleva borde: un borde dice
     «esto se toca». */
  userCard: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 14 },
  /* `overflow: 'hidden'`: la foto toma la forma del disco, mida lo que mida el disco. */
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarLg: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  /** La cámara sobre la foto de Editar perfil: dice «toca para cambiarla» sin texto con emoji. */
  insigniaCamara: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** El nombre de un campo, en tipo oración (eran versales doradas con dos puntos: «NOMBRE COMPLETO:»). */
  rotuloCampo: { fontFamily: fuentes.media, fontSize: 15, lineHeight: 20 },
  avatarImage: { width: '100%', height: '100%', borderRadius: 22 },
  avatarImageLarge: { width: '100%', height: '100%', borderRadius: 35 },
  avatarInitials: { fontSize: 15, fontFamily: fuentes.negrita },
  /* Era una tarjeta con borde dorado de 1.5 que contenía otro disco con borde: dos rectángulos
     para presentar a una persona. Ahora es una fila de encabezado sobre el fondo de la pantalla,
     igual que la barra de estado de Hoy. */
  profileBanner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  /* Las tres cifras (coherencia, puntos, racha) eran tres cajas con borde. Ahora son tres
     columnas de texto separadas por UNA línea de pelo: el único borde que queda es el que de
     verdad hace falta, porque sin él las cifras se leerían como una sola frase. */
  statBloque: { flex: 1 },
  /* Rótulo de bloque en tipo oración: 13 px en negrita y sin espaciar, el de «Coherencia» y «Racha»
     de Hoy (2026-10-05). Reemplaza las versales de `t.micro` con su `letterSpacing: 1.1`. */
  rotulo: { fontFamily: fuentes.negrita, letterSpacing: 0 },
  /** «Récord: 3 días»: 13 px, el gris secundario y cifras tabulares. */
  statRecord: { fontSize: 13, lineHeight: 18, marginTop: 2, fontVariant: ['tabular-nums'] },
  statCifra: { flexDirection: 'row', alignItems: 'baseline', gap: 2, marginTop: 6 },
  statSeparador: { width: 1, alignSelf: 'stretch' },
  /* Una barra de 6 px de alto no necesita contorno; el contraste lo da el color del riel. */
  progressBarBg: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 3 },
  stageCard: { borderWidth: 1, borderRadius: space.radius, padding: space.cardPad, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  stageCheckCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  iconShieldCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  /* El único contorno dorado que se conserva en el archivo, y a propósito: acá el borde ES el
     contenido —es el canto de un documento que se firma—, no un adorno para destacar la tarjeta.
     En la vista de video, que reusa este estilo, el JSX lo pasa a `c.border`. */
  pactoDocumentCard: { borderWidth: 1, borderRadius: space.radius, padding: space.cardPad, gap: 12 },
  /* Perdió su borde: adentro vive el lienzo de firma, que tiene el suyo. Eran dos recuadros
     concéntricos para pedir una sola firma.
     `signatureCanvas` se fue con la maqueta: el recuadro lo dibuja ahora el `canvasBox` del
     propio `SignatureCanvas`, con su alto real de 145 en vez de los 80 de adorno que había acá. */
  signatureBox: { alignItems: 'center', gap: 10, width: '100%' },
  /** Era de 25 px de alto (paddingVertical 6) con texto de 10.5. Ahora es un botón de verdad. */
  createHabitBtn: { borderRadius: space.radiusSm, paddingHorizontal: 16, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  evidenceCard: { borderWidth: 1, borderRadius: space.radius, padding: 14, gap: 4 },
  evidenceImgBox: { width: '100%', height: 84, borderRadius: space.radiusSm, alignItems: 'center', justifyContent: 'center' },
  logroCard: { borderWidth: 1, borderRadius: space.radius, padding: space.cardPad, flexDirection: 'row', alignItems: 'center', gap: 14 },
  logroIconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  momentSwitchBtn: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  goalCard: { borderWidth: 1.5, borderRadius: 18, padding: 14 },
  /* Campo de formulario: el borde se queda (es afordancia). Lo que cambió es el tamaño — 12 px
     estaba por debajo del mínimo de input de la regla §4 de .arnes/AGENTS.md (14–15.5) — y la altura, que con
     `paddingVertical: 8` daba unos 34 px y ahora llega a 48. */
  modalInputText: { borderWidth: 1, borderRadius: space.radiusSm, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48, fontSize: 15 },
});
