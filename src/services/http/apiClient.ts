import { marcarConConexion, marcarSinConexion } from '../../features/sinRed/estadoDeConexion';
import { aplicarAjustesDeLectura, esLecturaGuardable, guardarLectura, leerLectura } from '../../features/sinRed/lecturasGuardadas';
import { API_CONFIG } from '../../config/apiConfig';
import { almacenamientoSeguro } from '../storage/almacenamientoSeguro';
import { registrarHoraDelServidor } from './relojServidor';
import { registrarPedido } from './medicionDePedidos';
import { registrarErrorSinDialogo } from './erroresSinDialogo';
import { esperaDeRetryAfterMs } from './retryAfter';
import {
  CODIGO_PROGRAMA_NO_ACTIVADO_LOCAL,
  MENSAJE_PROGRAMA_NO_ACTIVADO,
  decidirLecturaDelProgramaPropio,
  esLecturaDelProgramaPropio,
  olvidarLoQueSabe,
} from '../../features/programa/utils/guardaDelProgramaPropio';

/**
 * Cliente HTTP contra el backend Java (Spring Boot).
 *
 * La sesión NO viaja por cookie: el backend usa `HeaderHttpSessionIdResolver.xAuthToken()`,
 * o sea que devuelve el identificador de sesión en el header `X-Auth-Token` y espera recibirlo
 * de vuelta en ese mismo header. Para React Native eso es una ventaja — no hay que depender del
 * almacén de cookies de cada plataforma, que es la parte frágil.
 */

const HEADER_SESION = 'X-Auth-Token';

/** Error con el código HTTP a la vista, para que cada pantalla decida qué mostrar. */
export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;
  /**
   * `true` solo cuando el 401 llegó en una request que SÍ mandó sesión — o sea, el token murió.
   *
   * Un 401 del login (que va sin sesión) significa algo completamente distinto: credenciales mal.
   * Distinguirlos es lo que evita anunciarle "Correo o contraseña incorrectos" a alguien que ya
   * estaba adentro y lo único que le pasó fue que se le venció la sesión.
   */
  readonly sesionVencida: boolean;
  /**
   * Lo que el servidor pidió esperar antes de volver a intentarlo (`Retry-After` de un 429 o un 503, spec 050 FR-020), en
   * milisegundos; `null` si no lo dijo. Una cola de envíos espera por lo menos esto en vez de su espera creciente.
   */
  readonly reintentarEnMs: number | null;

  constructor(status: number, message: string, body?: unknown, sesionVencida = false, reintentarEnMs: number | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    this.sesionVencida = sesionVencida;
    this.reintentarEnMs = reintentarEnMs;
  }

  /** Credenciales inválidas o sesión vencida. */
  get esNoAutenticado(): boolean {
    return this.status === 401;
  }

  /** Sin permiso, o cuenta suspendida. */
  get esProhibido(): boolean {
    return this.status === 403;
  }

  /** Conflicto de estado: p. ej. el correo ya tiene cuenta sin vínculo social. */
  get esConflicto(): boolean {
    return this.status === 409;
  }

  /** No hubo respuesta del servidor (backend apagado, IP equivocada, sin red, o un 502/503/504 del intermediario: issue #297). */
  get esDeRed(): boolean {
    return this.status === 0;
  }

  /**
   * El `codigo` que el backend suma a algunos errores (`FUNCIONALIDAD_APAGADA`, `CONSOLA_BLOQUEADA`,
   * `REAUTENTICACION_REQUERIDA`; spec 002). `null` si el cuerpo no lo trae.
   */
  get codigo(): string | null {
    const cuerpo = this.body as { codigo?: unknown } | null;
    return cuerpo && typeof cuerpo === 'object' && typeof cuerpo.codigo === 'string' ? cuerpo.codigo : null;
  }

  /** Un interruptor de Soporte TI apagó lo que se pidió (503 `FUNCIONALIDAD_APAGADA`, spec 002). El aviso es `message`. */
  get esFuncionalidadApagada(): boolean {
    return this.status === 503 && this.codigo === CODIGO_FUNCIONALIDAD_APAGADA;
  }

  /** Lo pedido no le corresponde a esta sesión (404 `FUNCIONALIDAD_NO_DISPONIBLE`, fase 2 de la spec 002). */
  get esFuncionalidadNoDisponible(): boolean {
    return this.status === 404 && this.codigo === CODIGO_FUNCIONALIDAD_NO_DISPONIBLE;
  }

  /** Soporte TI está viendo la app como otro rol y esto escribía (403 `MODO_SOLO_LECTURA`, fase 2 de la spec 002). */
  get esModoSoloLectura(): boolean {
    return this.status === 403 && this.codigo === CODIGO_MODO_SOLO_LECTURA;
  }

  /**
   * Se pidió demasiado y el servidor, el WAF o nginx dijeron que se espere (429 `DEMASIADOS_PEDIDOS`, spec 050). No es un fallo:
   * lo pendiente se reintenta después de {@link reintentarEnMs} y nada se descarta. El `message` ya es el texto para mostrar.
   */
  get esDemasiadosPedidos(): boolean {
    return this.status === 429 && this.codigo === CODIGO_DEMASIADOS_PEDIDOS;
  }
}

/** El código del 503 de un interruptor apagado (contrato de la spec 002, §2). */
export const CODIGO_FUNCIONALIDAD_APAGADA = 'FUNCIONALIDAD_APAGADA';
/** El 404 de una funcionalidad que esta sesión todavía no tiene (contrato `fase-2.md` §1). */
export const CODIGO_FUNCIONALIDAD_NO_DISPONIBLE = 'FUNCIONALIDAD_NO_DISPONIBLE';
/** El 403 de una escritura desde «ver como» (contrato `fase-2.md` §5). */
export const CODIGO_MODO_SOLO_LECTURA = 'MODO_SOLO_LECTURA';
/** El 401 de una sesión de «ver como» vencida (D-273): se vuelve a Soporte TI, no es la sesión de Soporte TI vencida. */
export const CODIGO_VER_COMO_VENCIDO = 'VER_COMO_VENCIDO';
/** El 429 del límite de pedidos (spec 050, FR-015): el filtro por cuenta, el WAF y nginx responden con este mismo `codigo`. */
export const CODIGO_DEMASIADOS_PEDIDOS = 'DEMASIADOS_PEDIDOS';
/** El texto de ese 429 cuando el cuerpo no lo trae (una respuesta de un intermediario sin JSON). Es el mismo que manda el servidor. */
export const MENSAJE_DEMASIADOS_PEDIDOS = 'Espera un momento y vuelve a intentarlo.';

/*
 * «Ver como» en curso (spec 002, fase 2, D-273): la sesión de la app es de solo lectura. Lo pone `AuthContext` al
 * entrar y lo saca al salir. Con él, las escrituras **de fondo** (`deFondo`: el token de push, marcar leído, confirmar
 * alarmas) no salen: el servidor las rechazaría con 403 y no hay nada que decirle a nadie.
 */
let modoSoloLectura = false;

export function ponerModoSoloLectura(activo: boolean): void {
  modoSoloLectura = activo;
}

/** ¿La sesión de la app es la de solo lectura de «ver como»? (para lo que no debe ni intentarse, como la voz en vivo). */
export function enModoSoloLectura(): boolean {
  return modoSoloLectura;
}

let tokenSesion: string | null = null;

/**
 * Quién quiere enterarse de que la sesión se murió. Hoy lo escucha `AuthContext`, que limpia el
 * estado y con eso la app cae sola en el login.
 *
 * Es una lista y no un callback suelto para que registrarse no pueda pisar al anterior en
 * silencio: dos suscriptores conviviendo es raro, pero perder el único que había es un bug mudo.
 */
type OyenteSesionVencida = () => void;
const oyentesSesionVencida = new Set<OyenteSesionVencida>();

/** Evita encadenar varios cierres por un solo hecho. Ver `notificarSesionVencida`. */
let yaSeAvisoElVencimiento = false;

/** Se registra el oyente y se devuelve cómo darlo de baja (sirve de cleanup de `useEffect`). */
export function suscribirSesionVencida(oyente: OyenteSesionVencida): () => void {
  oyentesSesionVencida.add(oyente);
  return () => {
    oyentesSesionVencida.delete(oyente);
  };
}

/**
 * "El token ya no vale": descarta la sesión y avisa a quien escuche.
 *
 * Lo llama `apiFetch` solo, pero es público porque el chat NO pasa por `apiFetch` —lee SSE con
 * `fetch` a mano (`renasia/api/renasiaStream.ts`)— y era justamente la pantalla donde el
 * vencimiento se veía peor: un `Error 403` pelado y nada más.
 *
 * Se avisa **una sola vez por sesión**: al abrir la app varias pantallas piden datos a la vez y
 * pueden recibir 401 todas juntas, y eso es un único hecho —el token murió—, no cinco.
 */
export function notificarSesionVencida(): void {
  if (yaSeAvisoElVencimiento) {
    return;
  }
  yaSeAvisoElVencimiento = true;
  setTokenSesion(null);
  oyentesSesionVencida.forEach(oyente => oyente());
}

/**
 * Quién quiere enterarse de que el servidor respondió «esto está apagado» (503 `FUNCIONALIDAD_APAGADA`,
 * spec 002): el estado de los interruptores (`features/plataforma`), que muestra el aviso y relee.
 * Una lista, por lo mismo que la de la sesión vencida.
 */
export type FuncionalidadApagadaRecibida = { clave: string | null; aviso: string | null };
type OyenteFuncionalidadApagada = (apagada: FuncionalidadApagadaRecibida) => void;
const oyentesFuncionalidadApagada = new Set<OyenteFuncionalidadApagada>();

export function suscribirFuncionalidadApagada(oyente: OyenteFuncionalidadApagada): () => void {
  oyentesFuncionalidadApagada.add(oyente);
  return () => {
    oyentesFuncionalidadApagada.delete(oyente);
  };
}

/**
 * Avisa que el servidor rechazó un pedido porque su funcionalidad está apagada. Lo llama `apiFetch` solo; es
 * público porque el chat de SER no pasa por `apiFetch` (lee SSE a mano, `renasia/api/renasiaStream.ts`).
 * Un oyente que falla no impide que se entere el resto.
 */
export function notificarFuncionalidadApagada(cuerpo: unknown): void {
  const json = (cuerpo && typeof cuerpo === 'object' ? cuerpo : {}) as { funcionalidad?: unknown; message?: unknown };
  const apagada: FuncionalidadApagadaRecibida = {
    clave: typeof json.funcionalidad === 'string' && json.funcionalidad ? json.funcionalidad : null,
    aviso: typeof json.message === 'string' && json.message.trim() ? json.message : null,
  };
  oyentesFuncionalidadApagada.forEach(oyente => {
    try {
      oyente(apagada);
    } catch {
      // Un oyente roto no tapa a los demás ni al error del pedido.
    }
  });
}

/**
 * Quién quiere enterarse de que el servidor dijo «esto no es para tu cuenta» (404 `FUNCIONALIDAD_NO_DISPONIBLE`, fase 2):
 * el estado de los interruptores, que esconde la entrada y relee.
 */
type OyenteFuncionalidadNoDisponible = (clave: string | null) => void;
const oyentesFuncionalidadNoDisponible = new Set<OyenteFuncionalidadNoDisponible>();

export function suscribirFuncionalidadNoDisponible(oyente: OyenteFuncionalidadNoDisponible): () => void {
  oyentesFuncionalidadNoDisponible.add(oyente);
  return () => {
    oyentesFuncionalidadNoDisponible.delete(oyente);
  };
}

export function notificarFuncionalidadNoDisponible(cuerpo: unknown): void {
  const json = (cuerpo && typeof cuerpo === 'object' ? cuerpo : {}) as { funcionalidad?: unknown; message?: unknown };
  const clave = typeof json.funcionalidad === 'string' && json.funcionalidad ? json.funcionalidad : null;
  registrarErrorSinDialogo(typeof json.message === 'string' ? json.message : null);
  oyentesFuncionalidadNoDisponible.forEach(oyente => {
    try {
      oyente(clave);
    } catch {
      // Un oyente roto no tapa a los demás.
    }
  });
}

/** Quién quiere enterarse de una escritura rechazada por «ver como» (403 `MODO_SOLO_LECTURA`): la franja de arriba. */
type OyenteModoSoloLectura = (mensaje: string | null) => void;
const oyentesModoSoloLectura = new Set<OyenteModoSoloLectura>();

export function suscribirModoSoloLectura(oyente: OyenteModoSoloLectura): () => void {
  oyentesModoSoloLectura.add(oyente);
  return () => {
    oyentesModoSoloLectura.delete(oyente);
  };
}

export function notificarModoSoloLectura(cuerpo: unknown): void {
  const json = (cuerpo && typeof cuerpo === 'object' ? cuerpo : {}) as { message?: unknown };
  const mensaje = typeof json.message === 'string' && json.message.trim() ? json.message.trim() : null;
  registrarErrorSinDialogo(mensaje);
  oyentesModoSoloLectura.forEach(oyente => {
    try {
      oyente(mensaje);
    } catch {
      // Un oyente roto no tapa a los demás.
    }
  });
}

function codigoDelCuerpo(cuerpo: unknown): string | null {
  return cuerpo && typeof cuerpo === 'object' && typeof (cuerpo as { codigo?: unknown }).codigo === 'string'
    ? ((cuerpo as { codigo: string }).codigo)
    : null;
}

/** ¿Este cuerpo de error es el de un interruptor apagado? */
export function esCuerpoDeFuncionalidadApagada(status: number, cuerpo: unknown): boolean {
  return (
    status === 503 &&
    !!cuerpo &&
    typeof cuerpo === 'object' &&
    (cuerpo as { codigo?: unknown }).codigo === CODIGO_FUNCIONALIDAD_APAGADA
  );
}

export function getTokenSesion(): string | null {
  return tokenSesion;
}

/**
 * Guardar en memoria es sincrónico a propósito: el header de la request siguiente ya tiene que
 * poder leerlo. La persistencia va aparte, sin esperarla — si el Keychain tarda o falla, la
 * sesión en curso funciona igual; lo único que se pierde es sobrevivir al cierre de la app.
 */
export function setTokenSesion(token: string | null): void {
  lecturasEnVuelo.clear();
  tokenSesion = token;
  if (token) {
    // Sesión nueva: el próximo vencimiento tiene que volver a avisar.
    yaSeAvisoElVencimiento = false;
    void almacenamientoSeguro.guardarToken(token);
  } else {
    void almacenamientoSeguro.borrarToken();
  }
}

/**
 * Rehidrata el token guardado al arrancar la app. No valida nada: si venció en Redis, la primera
 * request que lo use recibe 401 y el contexto lo descarta. Validarlo acá obligaría a una llamada
 * de red antes de poder pintar la primera pantalla.
 */
export async function cargarTokenPersistido(): Promise<string | null> {
  const token = await almacenamientoSeguro.leerToken();
  tokenSesion = token;
  return token;
}

type OpcionesPeticion = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /**
   * Se manda como JSON, salvo un `FormData`, que va tal cual (multipart; el `Content-Type` con su
   * `boundary` lo pone `fetch`). Hoy el único multipart es la foto de un grupo (D-212).
   */
  body?: unknown;
  /** Endpoints públicos (login, alta, OTP) no necesitan mandar sesión. */
  conSesion?: boolean;
  /** Límite opcional para lecturas cortas; las subidas y operaciones largas conservan su espera. */
  timeoutMs?: number;
  /**
   * Cabeceras extra (spec 002: `If-None-Match` de los interruptores, `X-Consola-Token` y `X-Reautenticacion` de la
   * consola Soporte TI). No pisan `Accept`, `Content-Type` ni la sesión: esas las pone `apiFetch`.
   */
  cabeceras?: Record<string, string>;
  /**
   * Un 401 de este pedido NO es la sesión vencida sino una contraseña mal, aunque el pedido lleve sesión: la consola
   * Soporte TI pide la contraseña de nuevo (`POST /soporte-ti/desbloqueo`, spec 002) y responde 401 si no es. Sin
   * esto, equivocarse de contraseña cerraba la sesión entera.
   */
  el401EsContrasena?: boolean;
  /**
   * La sesión con la que va ESTE pedido, en vez de la de la app (fase 2, «ver como»: cerrar la sesión de prueba al
   * salir, aunque la app ya volvió a la de Soporte TI). `null` = sin sesión.
   */
  sesion?: string | null;
  /**
   * No tomar el `X-Auth-Token` que venga en la respuesta como la sesión de la app («ver como»: la respuesta trae la
   * sesión de la cuenta de prueba, y quien pidió decide cuándo cambiarse a ella).
   */
  noTomarSesionDeLaRespuesta?: boolean;
  /**
   * Una escritura que la app hace sola, sin que la persona la pida (el token de push, marcar leído, confirmar alarmas).
   * En «ver como» no sale (responde como un 204 vacío) y, si igual llega un 403 `MODO_SOLO_LECTURA`, no se avisa.
   */
  deFondo?: boolean;
};

/** Lo que devuelve {@link apiFetchConRespuesta}: el código, el cuerpo (si hubo) y las cabeceras. */
export type RespuestaConCabeceras<T> = {
  status: number;
  /** `undefined` en un 204 o un 304. */
  datos: T | undefined;
  cabecera: (nombre: string) => string | null;
};

/**
 * El backend responde los errores como `{ message, timestamp }` (ApiErrorResponse). Cuando algo
 * falla antes de llegar a la aplicación (un 500 del contenedor, un proxy) el cuerpo puede no ser
 * JSON, así que el texto crudo se usa como último recurso en vez de reventar con un error de
 * parseo que ocultaría el problema real.
 */
async function leerMensajeDeError(respuesta: Response): Promise<{ mensaje: string; cuerpo: unknown }> {
  const texto = await respuesta.text();
  if (!texto) {
    return { mensaje: mensajePorOmision(respuesta.status), cuerpo: null };
  }
  try {
    const json = JSON.parse(texto);
    return { mensaje: json?.message || mensajePorOmision(respuesta.status), cuerpo: json };
  } catch {
    // Un cuerpo que no es JSON lo armó un intermediario (CloudFront, el balanceador), no el backend:
    // mostrarlo tal cual dejaba una página HTML entera en la pantalla (E-464). Se traduce.
    return { mensaje: mensajeSinCuerpoLegible(respuesta.status), cuerpo: texto };
  }
}

/**
 * Issue #297: ¿esta respuesta la armó lo que está DELANTE del servidor (CloudFront, nginx) porque el servidor está caído o no contestó a
 * tiempo? Es un 502, 503 o 504 sin JSON. El backend siempre responde sus errores en JSON (un interruptor apagado, «servidor ocupado»): esos
 * son respuestas suyas y siguen su camino. Para la app esto es lo mismo que no haber tenido respuesta: `status` 0 (`esDeRed`).
 */
export function esServidorCaido(status: number, cuerpo: unknown): boolean {
  return (status === 502 || status === 503 || status === 504) && (cuerpo === null || typeof cuerpo !== 'object');
}

const MENSAJE_SERVIDOR_CAIDO = 'El servidor no responde en este momento. Intenta de nuevo en unos segundos.';

/**
 * Issue #297: lo que la app sabe mostrar sin conexión no espera para siempre a un servidor que acepta el pedido y no contesta. Al
 * vencer se usa lo guardado, igual que sin señal.
 */
const ESPERA_DE_LO_GUARDABLE_MS = 30_000;

/** 502/503/504: el servidor se está reiniciando (un despliegue) o no contestó a tiempo. */
function mensajeSinCuerpoLegible(status: number): string {
  if (status >= 500) {
    return MENSAJE_SERVIDOR_CAIDO;
  }
  return mensajePorOmision(status);
}

/** Lo que se dice cuando el servidor no mandó un texto: el 429 del límite de pedidos tiene el suyo, el resto el código pelado. */
function mensajePorOmision(status: number): string {
  return status === 429 ? MENSAJE_DEMASIADOS_PEDIDOS : `Error ${status}`;
}

/*
 * Lecturas en vuelo. Al abrir una pantalla, varias piezas piden lo mismo a la vez (`/home` lo pedían dos hooks en las cinco pestañas):
 * la segunda se suma a la primera y viaja UN pedido. No es una caché: al responder se olvida. Y cualquier escritura la vacía (ver
 * `pedir`), para que lo leído después de guardar nunca sea una respuesta que salió antes.
 */
const lecturasEnVuelo = new Map<string, Promise<unknown>>();

export function apiFetch<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const { method = 'GET', timeoutMs, ...resto } = opciones;
  // Solo las lecturas corrientes se comparten: con cabeceras, sesión propia u otra opción, cada una va por su cuenta.
  if (method !== 'GET' || Object.keys(resto).length > 0) return pedirDatos<T>(ruta, opciones);
  const clave = `${tokenSesion ?? ''}|${timeoutMs ?? ''}|${ruta}`;
  const enVuelo = lecturasEnVuelo.get(clave);
  if (enVuelo) return enVuelo as Promise<T>;
  const lectura: Promise<T> = pedirDatos<T>(ruta, opciones).finally(() => {
    if (lecturasEnVuelo.get(clave) === lectura) lecturasEnVuelo.delete(clave);
  });
  lecturasEnVuelo.set(clave, lectura);
  return lectura;
}

async function pedirDatos<T>(ruta: string, opciones: OpcionesPeticion): Promise<T> {
  const metodo = opciones.method ?? 'GET';
  // Issue #203: el personal sin su programa activado no pide lo que el servidor le rechaza con 403 (rocas, Radar, Pastilla).
  if (metodo === 'GET' && opciones.sesion === undefined && esLecturaDelProgramaPropio(ruta)) {
    const decision = await decidirLecturaDelProgramaPropio(async () => {
      const r = await pedir<{ activated?: boolean }>('/api/v1/onboarding/activate-program', { timeoutMs: 15_000 }, false);
      // Sin el campo no se sabe (un servidor anterior): se deja pedir.
      if (typeof r.datos?.activated !== 'boolean') throw new Error('Sin `activated`');
      return r.datos.activated;
    });
    if (decision === 'sin-activar') {
      throw new ApiError(403, MENSAJE_PROGRAMA_NO_ACTIVADO, { codigo: CODIGO_PROGRAMA_NO_ACTIVADO_LOCAL, message: MENSAJE_PROGRAMA_NO_ACTIVADO });
    }
  }
  if (metodo !== 'GET' && ruta.split('?')[0] === '/api/v1/onboarding/activate-program') {
    // Activar el programa cambia la respuesta de las lecturas de arriba: la próxima vuelve a preguntar.
    const r = await pedir<T>(ruta, opciones, false);
    olvidarLoQueSabe();
    return r.datos as T;
  }
  // Spec 048 (FR-004): las lecturas de Hoy, los hábitos de hoy y el Plan se guardan por sesión y, sin señal, se devuelve lo
  // último que dio el servidor. Escrituras y demás lecturas siguen igual.
  const guardable = (opciones.method ?? 'GET') === 'GET' && opciones.sesion === undefined && esLecturaGuardable(ruta);
  if (!guardable) return (await pedir<T>(ruta, opciones, false)).datos as T;
  try {
    const datos = (await pedir<T>(ruta, { timeoutMs: ESPERA_DE_LO_GUARDABLE_MS, ...opciones }, false)).datos as T;
    void guardarLectura(getTokenSesion(), ruta, datos);
    return (await aplicarAjustesDeLectura(ruta, datos)) as T;
  } catch (error) {
    if (error instanceof ApiError && error.esDeRed) {
      const guardado = await leerLectura(getTokenSesion(), ruta);
      if (guardado !== undefined) return (await aplicarAjustesDeLectura(ruta, guardado)) as T;
    }
    throw error;
  }
}

/**
 * Como {@link apiFetch}, pero deja ver el código y las cabeceras de la respuesta, y toma un **304** como respuesta
 * válida (sin cuerpo) en vez de como error. Existe para la lectura condicional de los interruptores
 * (`ETag` / `If-None-Match`, spec 002); el resto de la app sigue con `apiFetch`.
 */
export async function apiFetchConRespuesta<T>(
  ruta: string,
  opciones: OpcionesPeticion = {},
): Promise<RespuestaConCabeceras<T>> {
  return pedir<T>(ruta, opciones, true);
}

async function pedir<T>(ruta: string, opciones: OpcionesPeticion, aceptar304: boolean): Promise<RespuestaConCabeceras<T>> {
  const {
    method = 'GET',
    body,
    conSesion = true,
    timeoutMs,
    cabeceras,
    el401EsContrasena = false,
    sesion,
    noTomarSesionDeLaRespuesta = false,
    deFondo = false,
  } = opciones;
  if (deFondo && modoSoloLectura && method !== 'GET') {
    return { status: 204, datos: undefined, cabecera: () => null };
  }
  // Antes y después de escribir: lo que se lea desde ahora no se suma a una lectura que ya iba de camino (`lecturasEnVuelo`).
  if (method !== 'GET') lecturasEnVuelo.clear();
  // Con `sesion` el pedido va con esa (y lo que pase con ella no toca la de la app).
  const sesionPropia = sesion !== undefined;

  const headers: Record<string, string> = { ...(cabeceras ?? {}), Accept: 'application/json' };
  const esFormulario = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !esFormulario) {
    headers['Content-Type'] = 'application/json';
  }
  // Se guarda si la request LLEVÓ sesión: de eso depende qué significa un 401 más abajo.
  const tokenEnviado = !conSesion ? null : sesionPropia ? sesion ?? null : tokenSesion;
  if (tokenEnviado) {
    headers[HEADER_SESION] = tokenEnviado;
  }

  // Solo en desarrollo: alimenta la medición de pedidos por pantalla (`useMedicionDePantalla`).
  if (__DEV__) {
    registrarPedido(`${method} ${ruta}`);
  }

  const controlador = timeoutMs ? new AbortController() : undefined;
  const limite = timeoutMs ? setTimeout(() => controlador?.abort(), timeoutMs) : undefined;
  try {
    let respuesta: Response;
    try {
      respuesta = await fetch(`${API_CONFIG.BASE_URL}${ruta}`, {
        method,
        headers,
        body: body === undefined ? undefined : esFormulario ? (body as FormData) : JSON.stringify(body),
        ...(controlador ? { signal: controlador.signal } : {}),
      });
    } catch (error) {
      // fetch solo rechaza cuando no hubo respuesta: backend apagado, IP mal puesta, sin red.
      // Un 4xx/5xx SÍ resuelve, y se maneja más abajo.
      // Spec 048 (FR-006): sin respuesta, la app queda «sin conexión desde…» hasta la próxima respuesta.
      marcarSinConexion();
      throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.', error);
    }
    // Issue #297: un 502/503/504 puede ser del intermediario con el servidor caído; se sabe al leer el cuerpo, más abajo.
    const quizasCaido = respuesta.status === 502 || respuesta.status === 503 || respuesta.status === 504;
    if (!quizasCaido) marcarConConexion();

    // La hora del servidor viaja en CADA respuesta. De acá sale el desfase con el reloj del
    // teléfono, que el Código Renaser necesita para no abrir y cerrar sus franjas a destiempo.
    registrarHoraDelServidor(respuesta.headers.get('Date'));

    // El backend renueva el identificador de sesión al iniciarla; si viene, se guarda.
    const tokenNuevo = respuesta.headers.get(HEADER_SESION);
    if (tokenNuevo && !noTomarSesionDeLaRespuesta && !sesionPropia) {
      setTokenSesion(tokenNuevo);
    }

    const cabecera = (nombre: string) => respuesta.headers.get(nombre);

    if (aceptar304 && respuesta.status === 304) {
      return { status: 304, datos: undefined, cabecera };
    }

    if (!respuesta.ok) {
      const { mensaje, cuerpo } = await leerMensajeDeError(respuesta);
      if (esServidorCaido(respuesta.status, cuerpo)) {
        marcarSinConexion();
        throw new ApiError(0, MENSAJE_SERVIDOR_CAIDO, cuerpo, false, esperaDeRetryAfterMs(respuesta.headers.get('Retry-After')));
      }
      if (quizasCaido) marcarConConexion();
      // Un interruptor de Soporte TI apagó esto (spec 002): el estado de la app se entera y relee. El error sigue
      // su camino: quien pidió muestra `message`, que es el aviso escrito por Soporte TI.
      if (esCuerpoDeFuncionalidadApagada(respuesta.status, cuerpo)) {
        notificarFuncionalidadApagada(cuerpo);
      }
      // Fase 2: lo que no le toca a esta sesión se esconde (relee los interruptores, sin diálogo), y una escritura desde
      // «ver como» se dice en la franja de arriba, sin diálogo.
      const codigo = codigoDelCuerpo(cuerpo);
      if (respuesta.status === 404 && codigo === CODIGO_FUNCIONALIDAD_NO_DISPONIBLE) {
        notificarFuncionalidadNoDisponible(cuerpo);
      } else if (respuesta.status === 403 && codigo === CODIGO_MODO_SOLO_LECTURA && !sesionPropia && !deFondo) {
        notificarModoSoloLectura(cuerpo);
      } else if (respuesta.status === 401 && codigo === CODIGO_VER_COMO_VENCIDO) {
        // La vuelta a Soporte TI la hace el oyente de la sesión vencida; el aviso de la pantalla no se abre.
        registrarErrorSinDialogo(typeof (cuerpo as { message?: unknown })?.message === 'string' ? (cuerpo as { message: string }).message : null);
      }
      // Un 401 en una request que mandó sesión no es "credenciales mal": es el token vencido. Se
      // cierra en UN lugar para que la app mande al login, en vez de que cada pantalla falle por su
      // cuenta y la persona concluya que la app se rompió.
      //
      // Deliberadamente NO incluye al 403: ahí el backend también responde "cuenta suspendida", y
      // tratarlo como vencimiento mandaría a loguearse una y otra vez a quien no puede entrar.
      //
      // Issue #150: la excepción es el 403 POR DEFECTO de Spring Security (`{"error":"Forbidden","message":"Forbidden","path":…}`, sin
      // `codigo`), que el backend responde cuando el token ya no corresponde a ninguna sesión. Ese no es «cuenta suspendida» (esa trae
      // un mensaje en castellano escrito por `GlobalExceptionHandler`): es la sesión vencida. Antes la app lo mostraba como
      // «Forbidden» y, a mitad del recorrido de bienvenida (que bloquea Yo → Cerrar sesión), la persona quedaba atrapada.
      const vencidaPorElFiltro = respuesta.status === 403 && esRechazoSinSesionDeSpring(cuerpo);
      const sesionVencida =
        (respuesta.status === 401 || vencidaPorElFiltro) && tokenEnviado !== null && !el401EsContrasena && !sesionPropia;
      if (sesionVencida) {
        notificarSesionVencida();
      }
      // Spec 050 (FR-020): un 429 o un 503 dicen cuánto esperar con `Retry-After`; la cola de envíos lo respeta.
      const reintentarEnMs = esperaDeRetryAfterMs(respuesta.headers.get('Retry-After'));
      throw new ApiError(respuesta.status, mensaje, cuerpo, sesionVencida, reintentarEnMs);
    }

    if (respuesta.status === 204) {
      return { status: 204, datos: undefined, cabecera };
    }

    const texto = await respuesta.text();
    return { status: respuesta.status, datos: (texto ? JSON.parse(texto) : undefined) as T, cabecera };
  } catch (error) {
    if (controlador?.signal.aborted) {
      throw new ApiError(0, 'El servidor tardó en responder. Intenta de nuevo.', error);
    }
    throw error;
  } finally {
    if (limite !== undefined) clearTimeout(limite);
    if (method !== 'GET') lecturasEnVuelo.clear();
  }
}

/**
 * Traduce cualquier error a un texto para mostrar. La distinción importa: "no hay conexión" y
 * "la contraseña está mal" se arreglan de maneras muy distintas, y un mensaje único obliga a
 * quien usa la app a adivinar cuál de las dos le pasó.
 */
export function mensajeDeError(error: unknown, porDefecto: string): string {
  if (!(error instanceof ApiError)) {
    return porDefecto;
  }
  // Issue #150: también llega como 403 (el rechazo por defecto del filtro de seguridad); nunca se dice «Forbidden».
  if (error.sesionVencida) {
    return 'Tu sesión venció. Vuelve a entrar.';
  }
  if (error.esDeRed) {
    return error.message;
  }
  // Spec 050 (FR-020): «Espera un momento y vuelve a intentarlo.» viene del servidor; si el cuerpo no lo trajo, es el mismo texto.
  if (error.status === 429) {
    return error.message && !/^Error \d+$/.test(error.message.trim()) && !pareceInterno(error.message) ? error.message : MENSAJE_DEMASIADOS_PEDIDOS;
  }
  if (error.esNoAutenticado) {
    /* Dos situaciones muy distintas comparten el 401. Con sesión mandada, el token venció y lo
       único que hay que decir es que vuelva a entrar; sin sesión es el login, y ahí sí son las
       credenciales. Antes las dos decían lo mismo. */
    return error.sesionVencida ? 'Tu sesión venció. Vuelve a entrar.' : 'Correo o contraseña incorrectos.';
  }
  if (error.esProhibido) {
    /* El mensaje del backend gana. Antes se descartaba y TODO 403 decía lo mismo — que es el
       texto del login. A un mentor que rotó le anunciaba que su cuenta está bloqueada cuando
       lo único que cambió fue su grupo, y a cualquiera que tocara algo ajeno le sugería un
       problema de cuenta que no existe. `GlobalExceptionHandler` responde siempre con el
       mensaje de la excepción, así que siempre hay un texto pensado para leerse. */
    return error.message || 'Tu cuenta no está habilitada para ingresar.';
  }
  // El backend manda un texto pensado para leerse (ApiErrorResponse.message); si vino, se usa.
  return pareceInterno(error.message) ? porDefecto : error.message || porDefecto;
}

/**
 * ¿Ese mensaje es de los que NO se le muestran a una persona?
 *
 * **Por qué existe.** Un error de validación del backend salió tal cual en un diálogo de la app:
 * *"CrearPlanDiarioCommand.rocas: el tamaño debe estar entre 3 y 9"* — el nombre de una clase Java
 * y el de un campo, en la cara de un aprendiz. Lo reportó el dueño mirando la pantalla. La causa se
 * arregló del lado del servidor (E-207), y esto es el cinturón: `mensajeDeError` confiaba en que
 * todo `message` que llegara estaba pensado para leerse, y esa confianza es de una sola vía.
 *
 * El patrón que se descarta es `AlgoEnMayuscula.campo:` al principio — la forma que tiene el
 * `getMessage()` de una violación de Bean Validation. Es deliberadamente estrecho: descartar de más
 * dejaría a la persona con un texto genérico donde el backend sí tenía algo útil que decirle.
 */
function pareceInterno(mensaje: string | undefined): boolean {
  return !!mensaje && (/^[A-Z][A-Za-z0-9]*(\.[A-Za-z0-9_]+)+\s*:/.test(mensaje.trim()) || TIENE_UUID.test(mensaje));
}

/**
 * Issue #264: un identificador interno (UUID) en un texto del servidor —«No tienes una inscripción al programa de 90 días: <UUID de la persona>»—
 * tampoco es para una persona. Cualquier mensaje que lo traiga se cambia por el texto por defecto de quien lo muestra.
 */
const TIENE_UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;

/**
 * Issue #150: ¿es el 403 POR DEFECTO de Spring Security? El backend lo responde cuando el token no corresponde a ninguna sesión
 * (todas las rutas de la app son `authenticated()`; ninguna regla del filtro rechaza por rol). Tiene la forma
 * `{"status":403,"error":"Forbidden","message":"Forbidden","path":"/api/v1/…"}` y nunca trae `codigo`. Un 403 del negocio
 * (cuenta suspendida, sin permiso, solo lectura) lo escribe `GlobalExceptionHandler`, en castellano y sin `error`/`path`.
 */
export function esRechazoSinSesionDeSpring(cuerpo: unknown): boolean {
  if (!cuerpo || typeof cuerpo !== 'object') return false;
  const c = cuerpo as { error?: unknown; message?: unknown; path?: unknown; codigo?: unknown };
  return c.error === 'Forbidden' && c.message === 'Forbidden' && typeof c.path === 'string' && c.codigo === undefined;
}
