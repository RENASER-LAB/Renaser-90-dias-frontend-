import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Guarda credenciales: el token de sesión (`X-Auth-Token`) y el id de la solicitud de alta.
 *
 * Los dos son credenciales de verdad, no datos: quien tenga el token ES la sesión, y el backend
 * documenta que el UUID de la solicitud es la única credencial para consultar su estado ("la
 * credencial es la posesión del UUID, que no es adivinable"). Por eso no van a AsyncStorage, que
 * guarda texto plano legible en un Android con root.
 *
 * - **Nativo**: `expo-secure-store` — Keychain en iOS, Keystore/EncryptedSharedPreferences en
 *   Android. El cifrado lo hace el sistema operativo.
 * - **Web**: `localStorage`. Es una degradación consciente y hay que decirlo: en un navegador NO
 *   existe almacenamiento inaccesible a JavaScript, así que cualquier script de la página puede
 *   leerlo. Es un límite de la plataforma, no del código. La protección real está en nativo, que
 *   es donde corre la app de los aprendices.
 *
 * SecureStore admite hasta ~2 KB por valor: de sobra para un token y un UUID.
 */

const enWeb = Platform.OS === 'web';

async function guardarCrudo(clave: string, valor: string): Promise<void> {
  if (enWeb) {
    globalThis.localStorage?.setItem(clave, valor);
    return;
  }
  await SecureStore.setItemAsync(clave, valor);
}

async function leerCrudo(clave: string): Promise<string | null> {
  if (enWeb) {
    return globalThis.localStorage?.getItem(clave) ?? null;
  }
  return SecureStore.getItemAsync(clave);
}

async function borrarCrudo(clave: string): Promise<void> {
  if (enWeb) {
    globalThis.localStorage?.removeItem(clave);
    return;
  }
  await SecureStore.deleteItemAsync(clave);
}

/**
 * Ninguna operación de almacenamiento debe poder tumbar la app: si el Keychain falla (dispositivo
 * bloqueado, permisos), lo correcto es seguir sin sesión persistida, no reventar. Se degrada a
 * "no hay nada guardado", que es un estado que el resto del código ya sabe manejar.
 */
async function sinRomper<T>(operacion: () => Promise<T>, porDefecto: T): Promise<T> {
  try {
    return await operacion();
  } catch {
    return porDefecto;
  }
}

/**
 * Issue #303: recién actualizada la app o recién prendido el teléfono, el almacén del sistema puede fallar un instante. Leer «no hay sesión»
 * en ese momento mandaba al login a quien sí la tenía: se intenta otra vez antes de rendirse.
 */
const ESPERAS_AL_LEER_MS = [150, 500, 1200];

async function leerConReintentos(clave: string): Promise<string | null> {
  for (const espera of ESPERAS_AL_LEER_MS) {
    try {
      return await leerCrudo(clave);
    } catch {
      await new Promise(listo => setTimeout(listo, espera));
    }
  }
  return leerCrudo(clave);
}

/** Issue #303: guardar y borrar el token salen en el orden en que se pidieron; un borrado lento no pisa un guardado posterior. */
let ultimaEscritura: Promise<unknown> = Promise.resolve();
function enOrden(operacion: () => Promise<void>): Promise<void> {
  const esta = ultimaEscritura.then(() => sinRomper(operacion, undefined));
  ultimaEscritura = esta;
  return esta;
}

const CLAVE_TOKEN = 'renaser.sesion.token';
const CLAVE_SOLICITUD = 'renaser.alta.accountRequestId';

export const almacenamientoSeguro = {
  guardarToken: (token: string) => enOrden(() => guardarCrudo(CLAVE_TOKEN, token)),
  leerToken: () => sinRomper(() => leerConReintentos(CLAVE_TOKEN), null),
  borrarToken: () => enOrden(() => borrarCrudo(CLAVE_TOKEN)),

  /**
   * Otra credencial por su clave (spec 002, fase 2: la sesión de Soporte TI guardada aparte mientras está en «ver
   * como»). Mismo almacenamiento y misma regla: nunca tumba la app.
   */
  guardarDato: (clave: string, valor: string) => sinRomper(() => guardarCrudo(clave, valor), undefined),
  leerDato: (clave: string) => sinRomper(() => leerCrudo(clave), null),
  borrarDato: (clave: string) => sinRomper(() => borrarCrudo(clave), undefined),

  guardarSolicitud: (id: string) => sinRomper(() => guardarCrudo(CLAVE_SOLICITUD, id), undefined),
  leerSolicitud: () => sinRomper(() => leerCrudo(CLAVE_SOLICITUD), null),
  borrarSolicitud: () => sinRomper(() => borrarCrudo(CLAVE_SOLICITUD), undefined),
};
