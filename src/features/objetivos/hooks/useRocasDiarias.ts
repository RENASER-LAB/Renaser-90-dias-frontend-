import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { ApiError } from '../../../services/http/apiClient';
import { alTerminarEnvioDe } from '../../sinRed/escrituraSinRed';
import { alTerminarUnEnvio } from '../../sinRed/colaSinRed';
import { useRecargarAlVolverLaSenal } from '../../sinRed/useRecargarAlVolverLaSenal';
import { horaReal } from '../../sinRed/horaReal';
import { fechaLocalDe } from '../../sinRed/lecturasAlDia';
import { esSinSenal, mensajeDeCarga } from '../../sinRed/utils/sinSenal';
import { mensajeDeObjetivos } from '../utils/mensajeDeObjetivos';
import * as objetivosApi from '../api/objetivosApi';
import type { EjeObjetivo, ItemPlanDiario, RocaDiariaApi } from '../types/objetivos.types';
import { fechaAPlanificar, mensajeSinPlanSemanal } from '../utils/ventanasDePlanificacion';

/**
 * Las acciones del día: la parte 3 del plan.
 *
 * **Qué cierra esto.** Las tres acciones críticas de cada roca semanal se quedaban escritas en la
 * pantalla de Plan y no llegaban a ningún lado. Acá se agendan como rocas diarias — con hora, igual
 * que un hábito — y eso es exactamente lo que Training lee para la dimensión **VIDA Y NEGOCIO**,
 * que hoy muestra `0/0 CUMPLIDOS` porque nadie planifica rocas.
 *
 * **La cadena que hay que respetar.** `POST /rocks/plan` exige la roca **semanal** del eje: sin la
 * parte 2 hecha responde `400 NO_WEEKLY_ROCK`. La pantalla no debe ofrecer esta parte antes.
 *
 * **El color no se elige.** Sale de la posición: la primera acción de cada eje es la VERDE, la que
 * más mueve la aguja, y hasta que no tenga evidencia las otras dos de ese eje llegan con
 * `bloqueada: true`. Por eso el orden de la lista importa y no es cosmético.
 */
export function useRocasDiarias() {
  const [hoy, setHoy] = useState<RocaDiariaApi[]>([]);
  const [manana, setManana] = useState<RocaDiariaApi[]>([]);
  /**
   * Todo lo agendado desde hoy hasta el último día que se puede agendar (`GET /rocks/upcoming`, la misma lectura que usan las
   * alarmas de las acciones) y el día de hoy según el servidor (`desde`). Plan lista con esto «Acciones que mueven la meta»
   * (2026-10-31). Si esa lectura falla, Plan sigue con hoy y mañana.
   */
  const [agendadas, setAgendadas] = useState<RocaDiariaApi[]>([]);
  const [hoyDelServidor, setHoyDelServidor] = useState<string | null>(null);
  /**
   * Spec 048 (#185): `GET /rocks/upcoming` se leyó de verdad. «Agendar mis acciones» reemplaza el día entero en el servidor (E-208), así
   * que sin saber lo que cada día ya tiene no puede mandar el plan completo: agendar borraría lo que no se vio. Falso hasta la primera lectura.
   */
  const [agendadasLeidas, setAgendadasLeidas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  /** Solo la primera lectura es «cargando»: al volver al foco se relee sin vaciar lo que ya se ve. */
  const yaLeyo = useRef(false);

  const cargar = useCallback(async () => {
    if (!yaLeyo.current) setCargando(true);
    setError(null);
    try {
      // En paralelo: son lecturas independientes y en serie se nota en una conexión mala.
      const [deHoy, deManana, deLaSemana] = await Promise.all([
        objetivosApi.obtenerRocasDeHoy(),
        objetivosApi.obtenerRocasDeManana(),
        objetivosApi.obtenerRocasAgendadas().catch(() => null),
      ]);
      setHoy(deHoy);
      setManana(deManana);
      setAgendadas(deLaSemana?.rocas ?? []);
      setAgendadasLeidas(deLaSemana !== null);
      setHoyDelServidor(deLaSemana?.desde ?? deHoy[0]?.fecha ?? null);
      yaLeyo.current = true;
    } catch (e) {
      // Sin señal y sin nada guardado: se dice sin señal, no «No se pudo conectar» en rojo (#182).
      setError(mensajeDeCarga(e, 'No pudimos cargar tus acciones del día.', mensajeDeObjetivos));
      // Issue #298: si cambió el día y no hay señal, las acciones de días pasados no quedan como si fueran las de hoy.
      if (esSinSenal(e)) {
        const hoyReal = fechaLocalDe(horaReal().instante);
        const vigentes = (rocas: RocaDiariaApi[]) => rocas.filter(r => r.fecha >= hoyReal);
        setHoy(previas => previas.filter(r => r.fecha === hoyReal));
        setManana(vigentes);
        setAgendadas(vigentes);
        setHoyDelServidor(previo => (previo !== null && previo < hoyReal ? null : previo));
      }
    } finally {
      setCargando(false);
    }
  }, []);

  // Al abrir Plan y cada vez que vuelve al foco (lo registrado en Training se ve al volver).
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  /* Spec 048 fase 3: lo agendado o marcado sin señal sale de la cola (llegó, o el servidor no lo aplicó): se vuelve a leer. */
  useEffect(() => {
    const quitarPlan = alTerminarEnvioDe('plan', () => void cargar());
    const quitarAcciones = alTerminarUnEnvio(envio => envio.tipo === 'completarAccion' && void cargar());
    return () => {
      quitarPlan();
      quitarAcciones();
    };
  }, [cargar]);
  /* #182: lo que no se pudo leer sin señal se pide solo al volver la señal. */
  useRecargarAlVolverLaSenal(cargar, error !== null);

  /**
   * Qué fecha se propone. **Es una propuesta del dispositivo, no la verdad.**
   *
   * > **Corregido 2026-09-09.** Antes esto decidía además si lo agendado era "de hoy" o "de
   * > mañana", y con eso la tarjeta elegía qué mostrar. Probándolo en el desplegado a las 00:41 el
   * > reloj del teléfono decía 9 de septiembre y el backend —que cuenta con **la zona del
   * > participante**— todavía estaba en el 8: las tres acciones se crearon (201) y cayeron en
   * > `/rocks/tomorrow`, mientras la pantalla seguía diciendo "todavía no agendaste tus acciones de
   * > hoy". Se agendó bien y no se veía en ningún lado.
   *
   * La regla que sale de ahí, y que ya costó cara en el backend (E-91): **el día de una persona lo
   * decide su zona horaria, y el dispositivo no la conoce.** Por eso la fecha propuesta sigue
   * saliendo del reloj local —es lo único que hay para armar el POST— pero **el rótulo ya no**: la
   * pantalla muestra los dos cubos que devuelve el servidor, `hoy` y `manana`, y cada acción se ve
   * donde el servidor la puso.
   */
  const { fecha, esManana } = fechaAPlanificar();
  const objetivo = {
    fecha,
    esManana,
    /** Ya hay algo agendado en cualquiera de los dos días: no se ofrece volver a planificar. */
    yaPlanificado: hoy.length > 0 || manana.length > 0,
  };

  /**
   * Agenda las acciones de un día. `items` ya viene con las posiciones puestas por
   * {@link posicionarPorEje}, que es lo que el backend valida.
   */
  const planificar = useCallback(async (fecha: string, items: ItemPlanDiario[]) => {
    setGuardando(true);
    try {
      await objetivosApi.crearPlanDiario(fecha, items);
      await cargar();
      return { ok: true as const };
    } catch (e) {
      if (e instanceof ApiError && e.esConflicto) {
        await cargar();
        /* Solo puede ser HOY: un día que todavía no llegó se reemplaza en el servidor sin
           rechazar (E-208), así que si llega este error es porque se intentó rehacer el día en
           curso — y eso no se reacomoda, igual que los hábitos (D-91). */
        return {
          ok: false as const,
          motivo: 'ya_planificado' as const,
          mensaje: 'El día en curso ya está armado y no se reacomoda. Puedes cambiar los que vienen.',
        };
      }
      // NO_WEEKLY_ROCK llega como 400 con el código en el texto. Se distingue por el código y no por
      // el mensaje completo, que puede cambiar de redacción sin avisar. El domingo lo que falta es
      // el plan de la semana que empieza, y el mensaje lo nombra (`mensajeSinPlanSemanal`).
      if (e instanceof ApiError && e.message.includes('NO_WEEKLY_ROCK')) {
        return {
          ok: false as const,
          motivo: 'sin_plan_semanal' as const,
          mensaje: mensajeSinPlanSemanal(fecha),
        };
      }
      if (e instanceof ApiError && e.message.includes('INVALID_DATE')) {
        return {
          ok: false as const,
          motivo: 'fecha_invalida' as const,
          /* Corregido el 2026-09-22 con E-208. Decía "después de las 18:00 solo se planifica el
             día siguiente", que era la regla vieja: el servidor admitía dos fechas y nada más. Hoy
             admite hasta el domingo, y el corte de las 18:00 solo mueve el primer día. */
          mensaje: 'Ese día ya no se puede planificar. Elige uno que quede de la semana.',
        };
      }
      return { ok: false as const, motivo: 'error' as const, mensaje: mensajeDeObjetivos(e, 'No pudimos agendar tus acciones.') };
    } finally {
      setGuardando(false);
    }
  }, [cargar]);

  return { hoy, manana, agendadas, agendadasLeidas, hoyDelServidor, objetivo, cargando, error, guardando, planificar, recargar: cargar };
}

/**
 * Pone las posiciones que el backend exige: 1, 2, 3 **dentro de cada eje**, sin huecos, máximo tres.
 *
 * Se hace acá y no en la pantalla porque es una regla del contrato, no de diseño: mandar solo la
 * posición 2 de un eje da 400 ("las posiciones deben empezar en 1 sin huecos"). La persona ordena
 * su lista; la numeración es consecuencia de ese orden.
 */
export function posicionarPorEje(
  acciones: { eje: EjeObjetivo; titulo: string; descripcion?: string; puntajeImpacto?: number; esDelegable?: boolean; horaInicio?: string; horaFin?: string; acciones?: string[] }[]
): ItemPlanDiario[] {
  const contadoPorEje = new Map<EjeObjetivo, number>();
  return acciones.map(accion => {
    const posicion = (contadoPorEje.get(accion.eje) ?? 0) + 1;
    contadoPorEje.set(accion.eje, posicion);
    return {
      eje: accion.eje,
      posicion,
      titulo: accion.titulo,
      descripcion: accion.descripcion,
      // 5 es el punto medio de la escala 1-10. Se manda un valor válido y no se le pide a alguien de
      // 50-60 años que puntúe el impacto de cada acción antes de poder guardar.
      puntajeImpacto: accion.puntajeImpacto ?? 5,
      esDelegable: accion.esDelegable ?? false,
      horaInicio: accion.horaInicio,
      horaFin: accion.horaFin,
      // Los pasos («Desglosarla en pasos») viajan con la acción; antes se perdían acá y nunca llegaban (#184).
      ...(accion.acciones && accion.acciones.length > 0 ? { acciones: accion.acciones } : {}),
    };
  });
}
