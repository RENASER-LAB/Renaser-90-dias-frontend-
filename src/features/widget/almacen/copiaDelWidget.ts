import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { copiaValida, type CopiaDelWidget } from '../utils/contenidoDelWidget';

/**
 * Spec 059: la copia mínima que la app deja para el widget (AsyncStorage; el widget corre en el mismo proceso de JavaScript, en una
 * tarea de fondo). El widget no guarda el token ni hace pedidos.
 */
export const CLAVE_DE_LA_COPIA_DEL_WIDGET = 'renaser.widget.accionesDeHoy';

/** El widget existe solo en Android (iOS queda fuera de esta versión, ver la spec 059). */
export const HAY_WIDGET = Platform.OS === 'android';

export async function leerLaCopiaDelWidget(): Promise<CopiaDelWidget | null> {
  try {
    const crudo = await AsyncStorage.getItem(CLAVE_DE_LA_COPIA_DEL_WIDGET);
    return crudo ? copiaValida(JSON.parse(crudo)) : null;
  } catch {
    return null;
  }
}

/** Guarda la copia y pide al widget que se vuelva a pintar. Un fallo no puede romper la pantalla que lo llamó. */
export async function publicarEnElWidget(copia: CopiaDelWidget): Promise<void> {
  if (!HAY_WIDGET) return;
  try {
    await AsyncStorage.setItem(CLAVE_DE_LA_COPIA_DEL_WIDGET, JSON.stringify(copia));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { repintarElWidget } = require('../android/repintarElWidget') as typeof import('../android/repintarElWidget');
    await repintarElWidget();
  } catch {
    // Sin widget en la pantalla de inicio, o sin almacenamiento: la app sigue igual.
  }
}
