/** Lo que la celebración recuerda en el teléfono: la que cada persona ya vio y si prefiere sin música. */
import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_DEL_FINAL = 'renaser.celebracion.fin.';
const CLAVE_DE_LA_MUSICA = 'renaser.celebracion.silenciada';

/** Sin poder leer se da por vista: repetir la celebración es peor que no mostrarla sola (queda «Ver mi celebración»). */
export async function yaVioElFinal(userId: string, completadoEn: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(CLAVE_DEL_FINAL + userId)) === completadoEn;
  } catch {
    return true;
  }
}

export async function recordarElFinalVisto(userId: string, completadoEn: string): Promise<void> {
  await AsyncStorage.setItem(CLAVE_DEL_FINAL + userId, completadoEn).catch(() => undefined);
}

export async function leerSilenciada(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(CLAVE_DE_LA_MUSICA)) === 'si';
  } catch {
    return false;
  }
}

export async function guardarSilenciada(silenciada: boolean): Promise<void> {
  await AsyncStorage.setItem(CLAVE_DE_LA_MUSICA, silenciada ? 'si' : 'no').catch(() => undefined);
}
