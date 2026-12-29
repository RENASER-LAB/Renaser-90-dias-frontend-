import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { PlanHabit } from '../../../screens/PlanScreen';
import type { HabitItem } from '../../../screens/TrainingScreen';
import { medicionPedidaDe } from '../../habits/utils/registroConFoto';
import { iconoDeLineaDeHabito } from '../../habits/utils/iconosDeHabito';
import { mensajeDeCarga } from '../../sinRed/utils/sinSenal';
import { useRecargarAlVolverLaSenal } from '../../sinRed/useRecargarAlVolverLaSenal';
import type { HabitoCatalogoApi, TrackDelDiaApi } from '../../habits/types/habits.types';
import { cargarEntrenamiento, cargarEvidenciasDeRocas, type DatosEntrenamiento } from '../api/cargarEntrenamiento';
import type { RocaDiariaApi } from '../types/training.types';
import { useCategoriasDeHabito } from '../../habits/categorias/hooks/useCategoriasDeHabito';
import { dimensionDelHabito } from '../utils/dimensionDelHabito';
import { guiaDelHabito } from '../utils/guiaDelHabito';
import { mismosElementos } from '../utils/sinCambios';
import { elDiaSigueAbierto, milisegundosDelDia } from '../../habits/api/diaDeHabitosApi';
import { escucharDiaDeHabitosCambiado } from '../../habits/eventos/diaDeHabitosCambiado';
import { useActualizacionDelDia } from './useActualizacionDelDia';

/**
 * Alimenta `TrainingScreen` con datos reales, agrupados por dimensión.
 *
 * Las CINCO dimensiones de la pantalla NO salen todas del mismo lado, y esa es la parte que hay
 * que entender antes de tocar este archivo:
 *
 *   - `CUERPO`, `MENTE`, `EMOCIONES`, `ESPÍRITU` ← tracks de hábitos de HOY, enriquecidos con
 *     el catálogo y el plan personal del aprendiz, agrupados por categoría.
 *   - `VIDA Y NEGOCIO` ← la roca del día (`rocks/today`). Es el objetivo diario de "Diseñar
 *     libertad financiera", no un hábito.
 *
 * Son DOS vocabularios distintos, de módulos distintos, y no se mapean entre sí:
 * las categorías de hábito son `BODY`/`MIND`/`SPIRIT`/`CONSCIENCE`; los ejes de roca son
 * `CUERPO`/`TRABAJO`/`RELACIONES`. No unificarlos.
 *
 * **Dos listas con responsabilidades distintas.** `planHabits` conserva el inventario que la hoja
 * de Planificar necesita para editar o reactivar hábitos, incluso cuando alguno no corre hoy.
 * `habits` se construye únicamente recorriendo `tracks`, porque el backend ya resolvió fecha,
 * zona horaria, desbloqueo, pausa y horario por día. Así Training no pinta una tarjeta fantasma
 * cuando un hábito está pausado o apagado para la fecha actual.
 */

// La tabla categoría → dimensión vive en `utils/dimensionDelHabito.ts` desde 2026-09-28 (D-218):
// también la usan el aviso de un hábito y Training al abrirse desde ese aviso.

// Vacíos estables: un `[]` nuevo en cada render rompería los `useMemo` de abajo.
const SIN_TRACKS: TrackDelDiaApi[] = [];
const SIN_CATALOGO: HabitoCatalogoApi[] = [];
const SIN_PLAN: PlanHabit[] = [];
const SIN_ROCAS: RocaDiariaApi[] = [];
const SIN_EVIDENCIA: Set<string> = new Set();

export function useTraining(activa = true) {
  /* Spec 023: las dimensiones son las categorías de la formación de la persona. Se lee aquí para que la lista se arme otra vez cuando
     llegan, y para no dibujar hábitos de una categoría nueva como si no existieran mientras todavía no se sabe cuáles son. */
  const categorias = useCategoriasDeHabito();
  const [datos, setDatos] = useState<DatosEntrenamiento | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Si ya se pintó alguna vez con datos: decide entre esqueleto y refresco silencioso. */
  const hayDatos = useRef(false);
  /** Numera las cargas para que una respuesta vieja no pise a una más nueva. */
  const ultimaCarga = useRef(0);
  const datosActuales = useRef(datos);
  datosActuales.current = datos;

  /**
   * Relee Training del backend.
   *
   * **La primera vez** (o después de un error sin datos) prende `loading` y la pantalla dibuja el
   * esqueleto. **Después, el refresco es silencioso** (V-2, 26/09/2026): lo que ya está en
   * pantalla se queda y se reemplaza cuando llega lo nuevo. Antes cada completar/sellar volvía a
   * tapar la pantalla entera con el esqueleto durante las dos rondas de pedidos (~3 s).
   *
   * Si un refresco silencioso falla, se conserva lo que había y se deja un `console.warn`: la
   * acción que lo disparó ya la confirmó el servidor, y cambiar la pantalla por un error por no
   * haber podido RELEER sería peor que mostrar el dato de hace un segundo.
   */
  const recargar = useCallback(async (invalidar = false) => {
    const esta = ++ultimaCarga.current;
    const contexto = datosActuales.current?.contexto;
    const diaCerrado = contexto != null && milisegundosDelDia(contexto) <= 0;
    if (invalidar || diaCerrado) {
      hayDatos.current = false;
      datosActuales.current = null;
      setDatos(null);
    }
    const silencioso = hayDatos.current;
    if (!silencioso) {
      setLoading(true);
      setError(null);
    }
    try {
      let nuevos = await cargarEntrenamiento();
      // La petición pudo empezar antes del corte y terminar después: no pintar ese snapshot.
      if (nuevos.contexto && milisegundosDelDia(nuevos.contexto) <= 0) {
        if (esta !== ultimaCarga.current) return;
        nuevos = await cargarEntrenamiento();
        if (nuevos.contexto && milisegundosDelDia(nuevos.contexto) <= 0) {
          throw new Error('Tu día cambió. Necesitamos actualizar tus hábitos. Inténtalo de nuevo.');
        }
      }
      if (esta !== ultimaCarga.current) return;
      // Mientras llega la segunda tanda, el sello de las acciones es el de antes (en un refresco no parpadea).
      const conSelloAnterior = { ...nuevos, rocasConEvidencia: datosActuales.current?.rocasConEvidencia ?? nuevos.rocasConEvidencia };
      hayDatos.current = true;
      datosActuales.current = conSelloAnterior;
      setDatos(conSelloAnterior);
      setError(null);
      // Segunda tanda (pedido del dueño, 10/11: «primero lo esencial»): la lista ya está dibujada.
      // Nunca tumba la primera: un fallo aquí deja el sello de antes.
      void Promise.resolve()
        .then(() => cargarEvidenciasDeRocas())
        .then(sello => {
          if (!sello || esta !== ultimaCarga.current || !datosActuales.current) return;
          // Issue #368: las mismas acciones con foto que antes. Guardarlas como nuevas dibujaba la lista entera dos veces para nada.
          if (mismosElementos(datosActuales.current.rocasConEvidencia, sello)) return;
          const conSello = { ...datosActuales.current, rocasConEvidencia: sello };
          datosActuales.current = conSello;
          setDatos(conSello);
        })
        .catch(() => undefined);
    } catch (e) {
      if (esta !== ultimaCarga.current) return;
      if (silencioso) {
        console.warn('[Training] no se pudo refrescar; queda lo que ya estaba en pantalla:', e);
      } else {
        setError(mensajeDeCarga(e, 'No pudimos actualizar tus hábitos. Revisa tu conexión e inténtalo de nuevo.'));
      }
    } finally {
      if (esta === ultimaCarga.current) setLoading(false);
    }
  }, []);

  useActualizacionDelDia({ activa, contexto: datos?.contexto, actualizar: recargar });
  /* Spec 048 (#182): sin señal y sin nada guardado dice «sin señal» y se pide solo al volver. */
  useRecargarAlVolverLaSenal(recargar, activa && error !== null);
  useEffect(() => escucharDiaDeHabitosCambiado(() => { void recargar(true); }), [recargar]);
  useEffect(() => () => { ultimaCarga.current += 1; }, []);

  // Volver a la pestaña provoca un render antes del efecto de foco. No ofrecer ayer ni ese cuadro.
  const diaVencido = datos?.contexto != null && !elDiaSigueAbierto(datos.contexto);
  const vigentes = diaVencido ? null : datos;
  const tracks = vigentes?.tracks ?? SIN_TRACKS;
  const catalogo = vigentes?.catalogo ?? SIN_CATALOGO;
  const inventario = vigentes?.planHabits ?? SIN_PLAN;
  const rocas = vigentes?.rocas ?? SIN_ROCAS;
  const rocasConEvidencia = vigentes?.rocasConEvidencia ?? SIN_EVIDENCIA;

  /** Inventario completo para la hoja Planificar, incluidos hábitos sin track de hoy. */
  const planHabits = useMemo(() => {
    const dimensionPorHabito = new Map(catalogo.map(h => [h.id, dimensionDelHabito(h)]));
    const claveSistemaPorHabito = new Map(catalogo.map(h => [h.id, h.systemKey ?? null]));
    const claveDeIconoPorHabito = new Map(catalogo.map(h => [h.id, h.iconKey ?? null]));
    const exigenciaPorHabito = new Map(catalogo.map(h => [h.id, h.evidenceRequirement]));
    // El ícono de línea sale del CATÁLOGO (clave del ícono + clave de sistema), no del emoji que arma
    // `mapearPlanHabit` para Plan: Despertar y Dormir comparten `SLEEP` y solo la clave de sistema
    // los separa (rediseño de Training, 2026-10-05).
    const iconoPorHabito = new Map(catalogo.map(h => [h.id, iconoDeLineaDeHabito(h)]));
    // D-254 (decisión del dueño del 2026-10-05): la racha congelada de un hábito que hoy no tiene track
    // (no le toca hoy o está en pausa) viene en `GET /api/v1/habits`, con la misma regla que la del track.
    const rachaPorHabito = new Map(catalogo.map(h => [h.id, h.rachaDias ?? null]));

    return inventario
      .map((habito): HabitItem | null => {
        // Spec 023: la dimensión es la categoría de la formación vigente; un hábito PROPIO con una categoría ajena va a «Mis hábitos».
        const dimension = dimensionPorHabito.get(habito.id);
        if (!dimension) {
          return null;
        }
        // `habito.locked` ya viene con la normalización de día 0 aplicada (mismo campo que Plan
        // usa para pintar el candado): un hábito con `unlockDay=1` sale `false` desde el día 0.
        if (habito.locked) {
          return null;
        }
        return {
          id: habito.id,
          tieneTrackHoy: false,
          dimension,
          title: habito.title,
          time: habito.time,
          tag: habito.isOptional ? 'Opcional' : 'Innegociable',
          // Sin track de hoy, la racha congelada del catálogo (D-254). Si el servidor no la manda, `null`
          // y no se dibuja: nunca un 0 inventado. Con track, la de abajo (`track.rachaDias`) la pisa.
          streak: rachaPorHabito.get(habito.id) ?? null,
          done: false,
          habitoId: habito.id,
          isDeactivatable: habito.isDeactivatable,
          icon: iconoPorHabito.get(habito.id),
          evidenceRequirement: exigenciaPorHabito.get(habito.id),
          diasCatalogo: habito.days,
          diasSinPausa: habito.diasSinPausa,
          hasEvidence: false,
          systemKey: claveSistemaPorHabito.get(habito.id) ?? null,
          iconKey: claveDeIconoPorHabito.get(habito.id) ?? null,
          respuestaTexto: null,
          pointsAtStake: null,
          maxPoints: null,
          deadline: null,
        };
      })
      .filter((h): h is HabitItem => h !== null);
    // `categorias.dimensiones` cambia cuando llegan las de la formación: la lista se arma otra vez con ellas.
  }, [inventario, catalogo, categorias.dimensiones]);

  // `useMemo` y no estado propio: se deriva de UNA sola lectura (`datos`), así el inventario y los
  // tracks cambian juntos y nunca se cruza un plan nuevo con tracks viejos. Los tracks son la
  // única fuente de verdad para las tarjetas operables de HOY.
  const habits = useMemo(() => {
    const trackPorHabito = new Map(tracks.map(t => [t.habitoId, t] as const));

    // Se recorre el INVENTARIO y se le adosa el track cuando existe, en vez de recorrer los
    // tracks. La diferencia importa el Día 0: `GET /api/v1/habit-tracks/today` no genera ningún
    // registro ahí —`RegistroService` compara `diaPrograma` crudo contra `dia_desbloqueo`, sin el
    // ajuste "día 0 = día 1" que sí aplican `GET /api/v1/habits` y D-103—, así que armar la lista
    // desde `tracks` deja Training VACÍO para toda cuenta recién aprobada. Y el Día 0 no es un
    // caso de borde: es el estado inicial de todas (E-137).
    //
    // Un hábito sin track viaja con `tieneTrackHoy: false`, que es lo que `TrainingScreen` ya usa
    // para deshabilitar el check y "Subir evidencia": se ve el plan, no se puede operar sobre él.
    const deHabitos: HabitItem[] = planHabits
      .map((planHabit): HabitItem | null => {
        const track = planHabit.habitoId ? trackPorHabito.get(planHabit.habitoId) : undefined;
        if (!track) {
          return planHabit;
        }
        return {
          ...planHabit,
          id: track.id,
          tieneTrackHoy: true,
          title: track.tituloHabito || planHabit.title,
          // `horaDisparo` es el horario resuelto para ESTA fecha por el backend. Usar la hora
          // general del plan aquí volvería a mostrar una hora distinta cuando existe una regla
          // semanal o por fecha.
          time: track.horaDisparo?.slice(0, 5) ?? '',
          tag: track.esOpcional ? 'Opcional' : 'Innegociable',
          done: track.estado === 'COMPLETADO',
          // Crudo, para distinguir EXPIRADO/FALLIDO de pendiente: `done` los junta a los tres.
          estado: track.estado,
          fechaEjecucion: track.fechaEjecucion ?? null,
          hasEvidence: track.tieneEvidencia ?? false,
          respuestaTexto: track.respuestaTexto ?? null,
          // Para decir en la misma tarjeta cuándo se cumplió y cuánto pagó (decisión del dueño del
          // 2026-10-05: tocar uno ya cumplido no abre un diálogo). Los dos los manda el servidor.
          completadoEn: track.completadoEn ?? null,
          puntosOtorgados: track.puntosOtorgados ?? null,
          pointsAtStake: track.puntosEnJuego ?? null,
          maxPoints: track.puntosMaximos ?? null,
          deadline: track.plazoEvidencia ?? null,
          medicion: medicionPedidaDe(track),
          // D-254: la racha la calcula el servidor (días programados seguidos cumplidos, la pausa la
          // congela, hoy pendiente no corta). Un backend anterior no la manda: `null` y no se dibuja.
          streak: track.rachaDias ?? null,
          // Spec 014: la guía que el equipo cargó para este hábito, para la hoja del hábito. `null` si no hay.
          guia: guiaDelHabito(track.guia),
        };
      })
      .filter((h): h is HabitItem => h !== null);

    const deRocas: HabitItem[] = rocas.map(roca => ({
      id: roca.id,
      tieneTrackHoy: true,
      dimension: 'VIDA Y NEGOCIO',
      // El eje real de la acción (Cuerpo, Negocio, Relaciones): la hoja de evidencia lo dice en lugar de «Vida y negocio».
      eje: roca.eje,
      title: roca.titulo,
      time: roca.horaInicio ? roca.horaInicio.slice(0, 5) : '',
      tag: roca.esDelegable ? 'Delegable' : 'Innegociable',
      // Una roca no tiene racha en el servidor: no se dibuja (antes era un «0 días» fijo).
      streak: null,
      done: roca.completada,
      hasEvidence: rocasConEvidencia.has(roca.id),
      // Una roca no es un hábito de catálogo: no tiene clave de sistema ni resumen, y tampoco
      // tiene `habitoId` de este módulo — por eso el botón "Planificar" no aparece acá.
      systemKey: null,
      habitoId: null,
      isDeactivatable: undefined,
      diasCatalogo: undefined,
      respuestaTexto: null,
      // Spec 014: lo que el servidor dice de una acción ya cumplida (la fila de hoy dice cuándo y cuánto pagó).
      completadoEn: roca.completadaEn,
      puntosOtorgados: roca.completada ? roca.puntosOtorgados : null,
      // Una roca no pasa por la escala de puntos de hábitos ni tiene plazo de evidencia
      // expuesto por su endpoint: se deja explícito en null en vez de fingir un valor.
      pointsAtStake: null,
      maxPoints: null,
      deadline: null,
      note: roca.descripcion ?? undefined,
    }));

    return [...deHabitos, ...deRocas];
  }, [planHabits, tracks, rocas, rocasConEvidencia]);

  return {
    habits,
    planHabits,
    loading: loading || diaVencido || !categorias.listo,
    error,
    recargar,
    /**
     * `YYYY-MM-DD` de HOY según el servidor (`fechaLocal` del snapshot del día), o `null` si todavía no respondió o es
     * un backend anterior al snapshot. Training por hora lo usa para saber qué día es hoy sin fiarse del reloj.
     */
    fechaDeHoy: vigentes?.contexto?.fechaLocal ?? null,
  };
}
