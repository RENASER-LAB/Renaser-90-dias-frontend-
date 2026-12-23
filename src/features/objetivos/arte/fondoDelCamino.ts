import type { ImageSourcePropType } from 'react-native';

/**
 * El paisaje del pie del camino de Plan (2026-12-22), sacado del mockup `renaser-inicio.html`: en Navidad con cabaña y pinos (de día y de noche) y el
 * resto del año sin adornos. De noche fuera de Navidad no hay paisaje: Plan usa el fondo oscuro de la app.
 */
export const PROPORCION_DEL_PAISAJE = 1058 / 663;

export interface FondoDelCamino {
  /** El paisaje del pie; `null` = solo el color del tema. */
  paisaje: ImageSourcePropType | null;
  /** El cielo, de arriba abajo; el último color empalma con el borde de arriba del paisaje. */
  cielo: readonly [string, string, string] | null;
}

export function fondoDelCamino(oscuro: boolean, navidad: boolean): FondoDelCamino {
  if (!oscuro) {
    return {
      paisaje: navidad ? require('../../../../assets/plan/navidad/camino.webp') : require('../../../../assets/plan/camino.webp'),
      cielo: ['#FFFFFF', '#F2FAFB', '#E7F5FA'],
    };
  }
  if (!navidad) return { paisaje: null, cielo: null };
  return { paisaje: require('../../../../assets/plan/navidad/camino-noche.webp'), cielo: ['#102331', '#142F41', '#1C405B'] };
}
