import type { ModoDeTema } from '../../../theme/modoDeTema';
import { dark, type Palette } from '../../../theme/tokens';
import { enTemporada } from '../../alarmas/temporadas';

/** La noche de Navidad de Plan: los colores del modo oscuro del mockup `renaser-inicio.html`, sobre las mismas claves de la app. */
export const NOCHE_DE_NAVIDAD: Palette = {
  ...dark,
  canvas: '#0C1B26',
  bg: '#102331',
  cardBg: '#102433',
  cardBgAlt: '#18303F',
  border: '#304957',
  borderStrong: '#4B6878',
  divider: '#304957',
  text: '#F7FBFA',
  textStrong: '#F7FBFA',
  textSoft: '#B7CBD5',
  micro: '#FFCF74',
  gold: '#FFC55B',
  goldInk: '#FFCF74',
  tabInactive: '#B7CBD5',
  goldWash: '#274255',
  chevron: '#B7CBD5',
  placeholderA: '#18303F',
  placeholderB: '#274255',
  rielApagado: '#4B6878',
  discoNeutro: '#203D53',
};

export function esNavidadEnPlan(ahora: Date = new Date()): boolean {
  return enTemporada('navidad', ahora);
}

/** La paleta propia de Plan, o `null` para la de la app: solo cambia de noche y en Navidad. El modo se elige en Yo. */
export function paletaDePlan(modo: ModoDeTema, navidad: boolean): Palette | null {
  return modo === 'dark' && navidad ? NOCHE_DE_NAVIDAD : null;
}

/** Colores del mockup que no son un token de la app: el botón «Planificar» y lo cumplido. */
export function coloresPropiosDePlan(modo: ModoDeTema, navidad: boolean) {
  if (modo === 'light') return { botonFondo: '#FFF1D8', botonTinta: '#954102', cumplido: '#067357', cuenta: '#006958', selloCumplido: '#087D60' } as const;
  return navidad
    ? ({ botonFondo: '#184641', botonTinta: '#B6F4DB', cumplido: '#8EE5BF', cuenta: '#8EE5BF', selloCumplido: '#087D60' } as const)
    : ({ botonFondo: dark.goldWash, botonTinta: dark.goldInk, cumplido: dark.success, cuenta: dark.success, selloCumplido: '#087D60' } as const);
}
