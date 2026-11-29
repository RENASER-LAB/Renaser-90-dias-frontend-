import { Platform } from 'react-native';

/**
 * ¿Es la app web en una computadora (puntero fino, sin pantalla táctil)? Ahí «Tomar foto» no abre una cámara sino el selector de
 * archivos, así que la app no puede atestiguar cuándo se tomó lo que llega. En un teléfono o tablet, y fuera de la web, es `false`.
 */
export function esNavegadorDeComputadora(): boolean {
  if (Platform.OS !== 'web') return false;
  const entorno = globalThis as { navigator?: { maxTouchPoints?: number }; matchMedia?: (consulta: string) => { matches: boolean } };
  if ((entorno.navigator?.maxTouchPoints ?? 0) > 0 && entorno.matchMedia?.('(pointer: coarse)').matches) return false;
  return true;
}
