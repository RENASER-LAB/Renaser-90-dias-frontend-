import { ApiError, apiFetch } from '../../../services/http/apiClient';
import { fechaLocal } from '../../habits/notificaciones/utils/alarmasPorDia';
import { escribirOEncolar } from '../../sinRed/escrituraSinRed';
import { horaReal } from '../../sinRed/horaReal';
import type {
  CierreRocaSemanal,
  DefinicionRocaMaestra,
  EdicionRocaSemanal,
  EjeObjetivo,
  ItemPlanDiario,
  ItemPlanSemanal,
  RocaDiariaApi,
  RocaMaestraApi,
  RocaSemanalApi,
} from '../types/objetivos.types';
import { objetivosSchemas, validarRespuesta } from './objetivosSchemas';
import {
  AVISO_TODAVIA_NO_LLEGO,
  accionesEnEspera,
  estaEnEspera,
  etiquetaDeAgendar,
  quitarPlanesEnEsperaDe,
  resumenDeAgendar,
  revisarElDiaAAgendar,
  rocaMaestraEnEspera,
  rocaSemanalEditada,
  semanaEnEspera,
} from './planSinRed';

/**
 * Endpoints de las rocas: el objetivo de 90 días (maestra), el plan de la semana (semanal) y las
 * acciones agendadas del día (diaria). Acá vive solo el "cómo se llama": qué hacer con la respuesta
 * es de `hooks/`, mismo criterio que `features/habits/api/habitsApi.ts`.
 *
 * Los tres niveles están encadenados en el backend y conviene tenerlo presente al leer esto:
 * sin las **tres** maestras, `/weekly` responde `403 ROCKS_LOCKED`; sin la semanal del eje,
 * `/plan` responde `400 NO_WEEKLY_ROCK`.
 */

/** `GET /api/v1/rocks/master` — las (0 a 3) rocas maestras del propio aprendiz, una por eje. */
export async function obtenerRocasMaestras(): Promise<RocaMaestraApi[]> {
  const r = await apiFetch<unknown>('/api/v1/rocks/master');
  return validarRespuesta(objetivosSchemas.rocasMaestras, r, 'GET /api/v1/rocks/master');
}

/**
 * `PUT /api/v1/rocks/master/{eje}` — define el objetivo de ese eje, o anota su avance si ya estaba.
 * Una vez definido queda fijo: cambiar objetivo, meta, unidad o punto de partida es `409
 * ROCA_MAESTRA_FIJA` (D-234 del backend; ver `utils/objetivoFijo.ts`).
 *
 * Es una sola operación y no un "crear" más un "editar" porque por eje hay exactamente una roca
 * maestra o ninguna: el backend hace el upsert. Mandar dos veces lo mismo deja lo mismo, así que
 * reintentar tras un fallo de red es seguro.
 *
 * `meta`, `avance` y `unidad` van los tres o ninguno. Media meta da 400: un avance sin meta no
 * dibuja barra y un número sin unidad no se puede ni escribir en pantalla.
 *
 * Spec 026: sin diagnóstico ni Mapa, la persona escribe su objetivo directo (se crea, ya confirmado). Un objetivo del
 * diagnóstico «por confirmar» se puede reescribir UNA vez: ese pedido lo deja confirmado.
 */
export async function definirRocaMaestra(
  eje: EjeObjetivo,
  definicion: DefinicionRocaMaestra,
  /** Spec 048 fase 3: la roca del eje que la pantalla ya tiene, para mostrar lo pedido mientras espera sin señal. */
  actual?: RocaMaestraApi | null,
): Promise<RocaMaestraApi> {
  // Spec 026: ya no hay Mapa que mande `origen: 'MAPA'` (el servidor ignora `desdeElMapa`). Un objetivo que nació del
  // diagnóstico y está «por confirmar» se confirma con este mismo pedido, solo con el texto (ver `useRocasMaestras.confirmar`).
  return escribirOEncolar<RocaMaestraApi>(
    {
      area: 'plan',
      etiqueta: `Tu objetivo de ${ETIQUETA_DEL_EJE[eje]}`,
      metodo: 'PUT',
      ruta: `/api/v1/rocks/master/${eje}`,
      cuerpo: definicion,
      resumen: definicion.objetivo,
    },
    {
      validar: r => validarRespuesta(objetivosSchemas.rocaMaestra, r, `PUT /api/v1/rocks/master/${eje}`),
      optimista: envio => rocaMaestraEnEspera(eje, definicion, actual, envio.idCliente, envio.hechoEn),
    },
  );
}
import type { SemanaDespuesDelPrograma } from '../utils/despuesDelPrograma';

const ETIQUETA_DEL_EJE: Record<EjeObjetivo, string> = { CUERPO: 'Cuerpo', TRABAJO: 'Negocio', RELACIONES: 'Relaciones' };


/* ------------------------------------------------------------------------------------------------
 * Semanal
 * ---------------------------------------------------------------------------------------------- */

/**
 * `GET /api/v1/rocks/weekly` — las rocas de una semana (0 o 3, una por eje).
 *
 * Sin `semana`, el servidor devuelve las de la semana en curso calculada **con la zona horaria del
 * participante**. Por eso la app no manda un número salvo que el usuario esté mirando otra semana:
 * recalcularlo acá sería repetir una cuenta que depende de un dato que el cliente no tiene.
 */
export async function obtenerRocasSemanales(semana?: number): Promise<RocaSemanalApi[]> {
  const ruta = semana == null ? '/api/v1/rocks/weekly' : `/api/v1/rocks/weekly?semana=${semana}`;
  const r = await apiFetch<unknown>(ruta);
  return validarRespuesta(objetivosSchemas.rocasSemanales, r, 'GET /api/v1/rocks/weekly');
}

/** La semana en curso tal como la cuenta el servidor (`GET /api/v1/rocks/dashboard`): la pide quien ya terminó su programa. */
export async function obtenerSemanaEnCurso(): Promise<SemanaDespuesDelPrograma> {
  const r = await apiFetch<unknown>('/api/v1/rocks/dashboard');
  const d = validarRespuesta<{ numeroSemana: number; inicioSemana?: string | null; finSemana?: string | null; fechaInicioPrograma?: string | null }>(
    objetivosSchemas.semanaEnCurso,
    r,
    'GET /api/v1/rocks/dashboard',
  );
  return { numero: d.numeroSemana, inicio: d.inicioSemana ?? null, fin: d.finSemana ?? null, diaUno: d.fechaInicioPrograma ?? null };
}

/**
 * `POST /api/v1/rocks/weekly` — abre la semana con **el trío completo**: una roca por eje, las tres
 * de una. Mandar dos da 400 ("se requiere exactamente una roca semanal por eje").
 *
 * **El número de semana no se manda.** Lo decide el servidor: la semana de hoy, o la siguiente si
 * hoy es domingo (`RocaSemanalService.numeroSemanaAPlanificar`). Mandarlo desde el cliente abriría
 * la puerta a planificar una semana equivocada por un desfase de zona horaria.
 *
 * Errores que la pantalla tiene que distinguir, porque significan cosas muy distintas:
 * `403 ROCKS_LOCKED` (faltan maestras) y `409 ALREADY_PLANNED` (esta semana ya está abierta).
 */
export async function crearPlanSemanal(
  rocas: ItemPlanSemanal[],
  /** Spec 048 fase 3: las maestras (para saber de qué eje es cada una) y la semana que se ve, para mostrar lo pedido sin señal. */
  contexto: { maestras: RocaMaestraApi[]; semana?: number } = { maestras: [] },
): Promise<RocaSemanalApi[]> {
  return escribirOEncolar<RocaSemanalApi[]>(
    {
      area: 'plan',
      etiqueta: 'Tu plan de la semana',
      metodo: 'POST',
      ruta: '/api/v1/rocks/weekly',
      cuerpo: { rocas },
      resumen: rocas.map(i => `${i.titulo}${i.obstaculo ? ` · ${i.obstaculo}` : ''}`).join('\n'),
      contexto,
    },
    {
      validar: r => validarRespuesta(objetivosSchemas.rocasSemanales, r, 'POST /api/v1/rocks/weekly'),
      optimista: envio => semanaEnEspera(rocas, contexto.maestras, envio.idCliente, envio.hechoEn, contexto.semana ?? 0),
    },
  );
}

/**
 * `PATCH /api/v1/rocks/weekly/{id}` — corrige una roca ya abierta. Parcial: lo que no va, no se toca.
 *
 * **La ventana no son 48 h**, pese a que el caso de uso se llame `EditarDentroDe48hUseCase`: es
 * domingo 12:00 → lunes 09:00 en la zona del participante. Quien planificó a destiempo (fuera de esa
 * franja) tiene 2 h desde que creó, y nunca más allá del fin de su día local. Fuera de eso: 403.
 */
export async function editarRocaSemanal(id: string, edicion: EdicionRocaSemanal, actual?: RocaSemanalApi | null): Promise<RocaSemanalApi> {
  // Un plan que todavía espera señal no tiene su `id` real: no se puede corregir hasta que llegue (P6).
  if (estaEnEspera(id)) throw new Error(AVISO_TODAVIA_NO_LLEGO);
  return escribirOEncolar<RocaSemanalApi>(
    {
      area: 'plan',
      etiqueta: `Tu cambio al plan de la semana`,
      metodo: 'PATCH',
      ruta: `/api/v1/rocks/weekly/${id}`,
      cuerpo: edicion,
      resumen: edicion.titulo ?? null,
    },
    {
      validar: r => validarRespuesta(objetivosSchemas.rocaSemanal, r, `PATCH /api/v1/rocks/weekly/${id}`),
      antesDeEncolar: () => {
        if (!actual) throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
      },
      optimista: envio => rocaSemanalEditada(actual as RocaSemanalApi, edicion, envio.hechoEn),
    },
  );
}

/**
 * `PATCH /api/v1/rocks/weekly/{id}/review` — cierra la semana con la autoevaluación final, el
 * bloqueo principal y la corrección. Los tres son obligatorios: media revisión no sirve para nada.
 *
 * Esto **no** tiene ventana horaria: una semana se puede cerrar cuando la persona pueda sentarse a
 * revisarla.
 */
export async function cerrarSemana(id: string, cierre: CierreRocaSemanal, actual?: RocaSemanalApi | null): Promise<RocaSemanalApi> {
  if (estaEnEspera(id)) throw new Error(AVISO_TODAVIA_NO_LLEGO);
  return escribirOEncolar<RocaSemanalApi>(
    {
      area: 'plan',
      etiqueta: 'Tu revisión de la semana',
      metodo: 'PATCH',
      ruta: `/api/v1/rocks/weekly/${id}/review`,
      cuerpo: cierre,
      resumen: `${cierre.bloqueoPrincipal}\n${cierre.correccion}`,
    },
    {
      validar: r => validarRespuesta(objetivosSchemas.rocaSemanal, r, `PATCH /api/v1/rocks/weekly/${id}/review`),
      antesDeEncolar: () => {
        if (!actual) throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
      },
      optimista: envio => rocaSemanalEditada(actual as RocaSemanalApi, cierre, envio.hechoEn),
    },
  );
}

/* ------------------------------------------------------------------------------------------------
 * Diario
 * ---------------------------------------------------------------------------------------------- */

/** `GET /api/v1/rocks/today` — lo agendado para hoy. Es lo que Training muestra en VIDA Y NEGOCIO. */
export async function obtenerRocasDeHoy(): Promise<RocaDiariaApi[]> {
  const r = await apiFetch<unknown>('/api/v1/rocks/today');
  return validarRespuesta(objetivosSchemas.rocasDiarias, r, 'GET /api/v1/rocks/today');
}

/** `GET /api/v1/rocks/tomorrow` — lo agendado para mañana, para ver qué quedó planificado. */
export async function obtenerRocasDeManana(): Promise<RocaDiariaApi[]> {
  const r = await apiFetch<unknown>('/api/v1/rocks/tomorrow');
  return validarRespuesta(objetivosSchemas.rocasDiarias, r, 'GET /api/v1/rocks/tomorrow');
}

/**
 * `GET /api/v1/rocks/upcoming` (D-217, 2026-09-28) — todo lo agendado desde HOY hasta el último día que
 * se puede agendar (el domingo de la semana; el domingo, también el lunes; en la semana 13, el día 90),
 * con ese rango. Lo usan las alarmas de las acciones: con solo hoy y mañana, una acción del viernes
 * agendada el martes no tenía alarma hasta que la app se abriera el jueves.
 *
 * `desde`/`hasta` dicen qué días representa la lista aunque vengan vacíos: sin ellos no se puede saber
 * si falta la alarma de una acción que se borró o si ese día simplemente no se pidió.
 */
export async function obtenerRocasAgendadas(): Promise<{ desde: string; hasta: string; rocas: RocaDiariaApi[] }> {
  const r = await apiFetch<unknown>('/api/v1/rocks/upcoming');
  return validarRespuesta(objetivosSchemas.rocasAgendadas, r, 'GET /api/v1/rocks/upcoming');
}

/**
 * `POST /api/v1/rocks/plan` — agenda las acciones de un día, con hora si la persona la eligió.
 *
 * **Qué fechas acepta.** De mañana hasta el domingo de la semana en curso, y además hoy mientras no
 * sean las 18:00 locales. **El domingo, también el lunes** (E-340 del backend), que cuelga del
 * objetivo de la semana que empieza. Otra fecha da `400 INVALID_DATE`. En la app lo decide
 * `diaAgendable`.
 *
 * > **Corregido 2026-09-27.** Decía: «a partir de las 18:00 locales solo se puede planificar
 * > **mañana** (…); antes de las 18:00 se acepta hoy o mañana. Otra fecha da `400 INVALID_DATE`. Es
 * > deliberado: planificar tres días adelante es lista de deseos, no plan.» Era la regla anterior a
 * > E-208 (2026-09-22), que abrió el resto de la semana; E-340 sumó el lunes del domingo.
 *
 * Otros dos errores esperables: `409 ALREADY_PLANNED` (ese día ya tiene rocas — el plan del día se
 * arma una vez) y `400 NO_WEEKLY_ROCK` (falta la roca semanal del eje, o sea la parte 2).
 */
export async function crearPlanDiario(fecha: string, rocas: ItemPlanDiario[]): Promise<RocaDiariaApi[]> {
  // Spec 048 fase 3 (FR-019, P2, P6): sin señal se guarda con la hora real y las acciones se ven «Se guardará al volver la señal».
  return escribirOEncolar<RocaDiariaApi[]>(
    {
      area: 'plan',
      etiqueta: etiquetaDeAgendar(fecha, fechaLocal(horaReal().instante)),
      metodo: 'POST',
      ruta: '/api/v1/rocks/plan',
      cuerpo: { fecha, rocas },
      resumen: resumenDeAgendar(rocas),
    },
    {
      validar: r => validarRespuesta(objetivosSchemas.rocasDiarias, r, 'POST /api/v1/rocks/plan'),
      antesDeEncolar: async hora => {
        revisarElDiaAAgendar(fecha, fechaLocal(hora.instante));
        await quitarPlanesEnEsperaDe(fecha);
      },
      optimista: envio => accionesEnEspera(fecha, rocas, envio.idCliente),
    },
  );
}

/* ------------------------------------------------------------------------------------------------
 * Evidencia de una roca diaria
 * ---------------------------------------------------------------------------------------------- */

/**
 * `POST /api/v1/rocks/{id}/evidence/upload-url` — URL PUT prefirmada de S3 para el archivo.
 *
 * Es el gemelo de `habit-tracks/{id}/evidence/upload-url`, y existe aparte **porque el id es de otra
 * cosa**: acá va el id de la roca diaria, allá el del registro del día de un hábito. Mandar uno por
 * el otro da 404, que es exactamente lo que pasaba cuando Training abría el modal de hábitos para
 * una tarjeta de VIDA Y NEGOCIO.
 *
 * `tipoContenido` es el MIME exacto y tiene que ser EL MISMO que después viaja como `Content-Type`
 * del PUT: S3 firma el content-type y si no coinciden rechaza con un 403 mudo.
 */
export async function solicitarUrlSubidaEvidenciaRoca(
  rocaId: string,
  tipoContenido: string
): Promise<{ uploadUrl: string; bucket: string; ruta: string }> {
  const r = await apiFetch<unknown>(`/api/v1/rocks/${rocaId}/evidence/upload-url`, {
    method: 'POST',
    body: { tipoContenido },
  });
  return validarRespuesta(
    objetivosSchemas.urlSubidaEvidencia,
    r,
    'POST /api/v1/rocks/{id}/evidence/upload-url'
  );
}

/**
 * `POST /api/v1/rocks/{id}/evidence` — registra la evidencia **y cierra la roca**, en una sola
 * llamada.
 *
 * Ojo con la diferencia contra los hábitos, que es la que hace que no se pueda reusar aquel camino:
 * un hábito necesita **dos** pasos (`/evidence` y después `/complete`, y es el segundo el que da los
 * puntos). Una roca se cierra y se premia acá mismo. Llamarlo dos veces da `409 ALREADY_COMPLETED`.
 *
 * `timestampExif` es **obligatorio para FOTO** y se compara contra el instante de subida con ±15 min
 * de margen (Ley VI). Con `null` el backend responde `400 timestampExif es obligatorio para
 * evidencia de tipo FOTO`, que es correcto pero está escrito para quien programa, no para un
 * aprendiz de 55 años. Por eso quien llama resuelve antes qué hacer si no hay instante.
 */
export async function registrarEvidenciaRoca(
  rocaId: string,
  evidencia: {
    tipo: 'FOTO' | 'VIDEO' | 'AUDIO' | 'TEXTO' | 'CAPTURA';
    bucket?: string | null;
    rutaStorage?: string | null;
    contenidoTexto?: string | null;
    timestampExif?: string | null;
  },
  /** Las tres cabeceras de lo hecho sin señal (`cabecerasSinRed`): solo las manda la cola. */
  cabeceras?: Record<string, string>
): Promise<RocaDiariaApi> {
  const r = await apiFetch<unknown>(`/api/v1/rocks/${rocaId}/evidence`, {
    method: 'POST',
    ...(cabeceras ? { cabeceras } : {}),
    body: {
      tipo: evidencia.tipo,
      bucket: evidencia.bucket ?? null,
      rutaStorage: evidencia.rutaStorage ?? null,
      contenidoTexto: evidencia.contenidoTexto ?? null,
      timestampExif: evidencia.timestampExif ?? null,
      gpsLat: null,
      gpsLng: null,
      esPrincipal: true,
      publishedToWall: false,
    },
  });
  return validarRespuesta(objetivosSchemas.rocaDiaria, r, 'POST /api/v1/rocks/{id}/evidence');
}
