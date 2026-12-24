import { pantallaCompleta } from './pantallaCompleta';

/**
 * El permiso de la pantalla completa (spec 062 FR-014): se ofrece al guardar o prender una alarma, SOLO si falta, y como
 * mucho una vez al día. La hoja vive en `HojaPantallaCompleta` (App.tsx).
 */
const CLAVE_PEDIDA = 'renaser.alarmas.pantalla.pedida';
const CLAVE_AL_ABRIR = 'renaser.alarmas.pantalla.ofrecida-al-abrir';

/* Se carga al usarlo: este archivo lo importan las pantallas que guardan alarmas, y sus pruebas no traen el almacenamiento. */
function almacenamiento(): typeof import('@react-native-async-storage/async-storage').default {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const modulo = require('@react-native-async-storage/async-storage');
  return modulo.default ?? modulo;
}

let oyente: (() => void) | null = null;

export function alPedirLaPantalla(nuevo: () => void): () => void {
  oyente = nuevo;
  return () => {
    if (oyente === nuevo) oyente = null;
  };
}

/** Se llama desde donde la persona guarda o prende una alarma. Devuelve `true` si mostró la hoja. */
export async function ofrecerPantallaCompleta(ahora: Date = new Date()): Promise<boolean> {
  if (!oyente || pantallaCompleta.permitida()) return false;
  const hoy = `${ahora.getFullYear()}-${ahora.getMonth() + 1}-${ahora.getDate()}`;
  try {
    const AsyncStorage = almacenamiento();
    if ((await AsyncStorage.getItem(CLAVE_PEDIDA)) === hoy) return false;
    await AsyncStorage.setItem(CLAVE_PEDIDA, hoy);
  } catch {
    return false;
  }
  oyente?.();
  return true;
}

/**
 * Quien ya tenía alarmas antes de actualizar no vuelve a guardarlas, y nunca vería la hoja: se le ofrece UNA sola vez al abrir la app, solo si tiene
 * alguna alarma de pantalla completa programada en este teléfono.
 */
export async function ofrecerAQuienYaTieneAlarmas(programadas: () => Promise<{ content: { data?: unknown } }[]>): Promise<boolean> {
  if (!oyente || pantallaCompleta.permitida()) return false;
  try {
    const AsyncStorage = almacenamiento();
    if (await AsyncStorage.getItem(CLAVE_AL_ABRIR)) return false;
    const tiene = (await programadas()).some(p => !!(p.content.data as { pantalla?: unknown } | undefined)?.pantalla);
    if (!tiene || !(await ofrecerPantallaCompleta())) return false;
    await AsyncStorage.setItem(CLAVE_AL_ABRIR, '1');
    return true;
  } catch {
    return false;
  }
}
