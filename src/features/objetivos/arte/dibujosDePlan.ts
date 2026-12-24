import type { ImageSourcePropType } from 'react-native';

/**
 * Los dibujos de Plan (2026-12-22), sacados del mockup `renaser-inicio.html` y dibujados a 3x. Hay dos juegos de escenas: el de siempre y el de
 * Navidad (gorros, luces y pinos), que se usa en las fechas de `alarmas/temporadas.ts`. Las piezas sueltas son las mismas todo el año.
 */
export const PIEZAS_DE_PLAN = {
  agendar: require('../../../../assets/plan/agendar.webp'),
  bicicleta: require('../../../../assets/plan/bicicleta.webp'),
  carpeta: require('../../../../assets/plan/carpeta.webp'),
  cena: require('../../../../assets/plan/cena.webp'),
  conversar: require('../../../../assets/plan/conversar.webp'),
  crear: require('../../../../assets/plan/crear.webp'),
  cuaderno: require('../../../../assets/plan/cuaderno.webp'),
  dar: require('../../../../assets/plan/dar.webp'),
  despertador: require('../../../../assets/plan/despertador.webp'),
  diario: require('../../../../assets/plan/diario.webp'),
  dinero: require('../../../../assets/plan/dinero.webp'),
  fruta: require('../../../../assets/plan/fruta.webp'),
  lista: require('../../../../assets/plan/lista.webp'),
  maletin: require('../../../../assets/plan/maletin.webp'),
  mapa: require('../../../../assets/plan/mapa.webp'),
  meta: require('../../../../assets/plan/meta.webp'),
  montanas: require('../../../../assets/plan/montanas.webp'),
  'ochenta-veinte': require('../../../../assets/plan/ochenta-veinte.webp'),
  semana: require('../../../../assets/plan/semana.webp'),
  'sol-y-mar': require('../../../../assets/plan/sol-y-mar.webp'),
  trofeo: require('../../../../assets/plan/trofeo.webp'),
  zapatilla: require('../../../../assets/plan/zapatilla.webp'),
} as const satisfies Record<string, ImageSourcePropType>;

export type PiezaDePlan = keyof typeof PIEZAS_DE_PLAN;

/** Solo existen en Navidad. */
export const PIEZAS_DE_NAVIDAD = {
  acebo: require('../../../../assets/plan/navidad/acebo.webp'),
  arbol: require('../../../../assets/plan/navidad/arbol.webp'),
  aureo: require('../../../../assets/plan/navidad/aureo.webp'),
  pino: require('../../../../assets/plan/navidad/pino.webp'),
  regalo: require('../../../../assets/plan/navidad/regalo.webp'),
} as const satisfies Record<string, ImageSourcePropType>;

const ESCENAS = {
  'franja-cierre': require('../../../../assets/plan/franja-cierre.webp'),
  'franja-fase-1': require('../../../../assets/plan/franja-fase-1.webp'),
  'franja-fase-1-noche': require('../../../../assets/plan/franja-fase-1-noche.webp'),
  'franja-fase-2': require('../../../../assets/plan/franja-fase-2.webp'),
  'franja-fase-2-noche': require('../../../../assets/plan/franja-fase-2-noche.webp'),
  'franja-fase-3': require('../../../../assets/plan/franja-fase-3.webp'),
  'franja-fase-3-noche': require('../../../../assets/plan/franja-fase-3-noche.webp'),
  'franja-fase-4': require('../../../../assets/plan/franja-fase-4.webp'),
  'franja-fase-4-noche': require('../../../../assets/plan/franja-fase-4-noche.webp'),
  'franja-mes': require('../../../../assets/plan/franja-mes.webp'),
  'franja-meta': require('../../../../assets/plan/franja-meta.webp'),
  'franja-semana-que-viene': require('../../../../assets/plan/franja-semana-que-viene.webp'),
  'recorrido-1': require('../../../../assets/plan/recorrido-1.webp'),
  'recorrido-1-noche': require('../../../../assets/plan/recorrido-1-noche.webp'),
  'recorrido-2': require('../../../../assets/plan/recorrido-2.webp'),
  'recorrido-2-noche': require('../../../../assets/plan/recorrido-2-noche.webp'),
  'recorrido-3': require('../../../../assets/plan/recorrido-3.webp'),
  'recorrido-3-noche': require('../../../../assets/plan/recorrido-3-noche.webp'),
  'recorrido-4': require('../../../../assets/plan/recorrido-4.webp'),
  'recorrido-4-noche': require('../../../../assets/plan/recorrido-4-noche.webp'),
} as const satisfies Record<string, ImageSourcePropType>;

const ESCENAS_DE_NAVIDAD: Record<keyof typeof ESCENAS, ImageSourcePropType> = {
  'franja-cierre': require('../../../../assets/plan/navidad/franja-cierre.webp'),
  'franja-fase-1': require('../../../../assets/plan/navidad/franja-fase-1.webp'),
  'franja-fase-1-noche': require('../../../../assets/plan/navidad/franja-fase-1-noche.webp'),
  'franja-fase-2': require('../../../../assets/plan/navidad/franja-fase-2.webp'),
  'franja-fase-2-noche': require('../../../../assets/plan/navidad/franja-fase-2-noche.webp'),
  'franja-fase-3': require('../../../../assets/plan/navidad/franja-fase-3.webp'),
  'franja-fase-3-noche': require('../../../../assets/plan/navidad/franja-fase-3-noche.webp'),
  'franja-fase-4': require('../../../../assets/plan/navidad/franja-fase-4.webp'),
  'franja-fase-4-noche': require('../../../../assets/plan/navidad/franja-fase-4-noche.webp'),
  'franja-mes': require('../../../../assets/plan/navidad/franja-mes.webp'),
  'franja-meta': require('../../../../assets/plan/navidad/franja-meta.webp'),
  'franja-semana-que-viene': require('../../../../assets/plan/navidad/franja-semana-que-viene.webp'),
  'recorrido-1': require('../../../../assets/plan/navidad/recorrido-1.webp'),
  'recorrido-1-noche': require('../../../../assets/plan/navidad/recorrido-1-noche.webp'),
  'recorrido-2': require('../../../../assets/plan/navidad/recorrido-2.webp'),
  'recorrido-2-noche': require('../../../../assets/plan/navidad/recorrido-2-noche.webp'),
  'recorrido-3': require('../../../../assets/plan/navidad/recorrido-3.webp'),
  'recorrido-3-noche': require('../../../../assets/plan/navidad/recorrido-3-noche.webp'),
  'recorrido-4': require('../../../../assets/plan/navidad/recorrido-4.webp'),
  'recorrido-4-noche': require('../../../../assets/plan/navidad/recorrido-4-noche.webp'),
};

/** Las mismas escenas SIN el animal, para dibujar encima el que configuró Administración (spec 058 FR-020). La franja usa un fondo en las 4 fases. */
const FONDOS = {
  franja: require('../../../../assets/plan/franja-fase-fondo.webp'),
  'franja-noche': require('../../../../assets/plan/franja-fase-fondo-noche.webp'),
  'recorrido-1': require('../../../../assets/plan/recorrido-1-fondo.webp'),
  'recorrido-1-noche': require('../../../../assets/plan/recorrido-1-fondo-noche.webp'),
  'recorrido-2': require('../../../../assets/plan/recorrido-2-fondo.webp'),
  'recorrido-2-noche': require('../../../../assets/plan/recorrido-2-fondo-noche.webp'),
  'recorrido-3': require('../../../../assets/plan/recorrido-3-fondo.webp'),
  'recorrido-3-noche': require('../../../../assets/plan/recorrido-3-fondo-noche.webp'),
  'recorrido-4': require('../../../../assets/plan/recorrido-4-fondo.webp'),
  'recorrido-4-noche': require('../../../../assets/plan/recorrido-4-fondo-noche.webp'),
} as const satisfies Record<string, ImageSourcePropType>;

const FONDOS_DE_NAVIDAD: Record<keyof typeof FONDOS, ImageSourcePropType> = {
  franja: require('../../../../assets/plan/navidad/franja-fase-fondo.webp'),
  'franja-noche': require('../../../../assets/plan/navidad/franja-fase-fondo-noche.webp'),
  'recorrido-1': require('../../../../assets/plan/navidad/recorrido-1-fondo.webp'),
  'recorrido-1-noche': require('../../../../assets/plan/navidad/recorrido-1-fondo-noche.webp'),
  'recorrido-2': require('../../../../assets/plan/navidad/recorrido-2-fondo.webp'),
  'recorrido-2-noche': require('../../../../assets/plan/navidad/recorrido-2-fondo-noche.webp'),
  'recorrido-3': require('../../../../assets/plan/navidad/recorrido-3-fondo.webp'),
  'recorrido-3-noche': require('../../../../assets/plan/navidad/recorrido-3-fondo-noche.webp'),
  'recorrido-4': require('../../../../assets/plan/navidad/recorrido-4-fondo.webp'),
  'recorrido-4-noche': require('../../../../assets/plan/navidad/recorrido-4-fondo-noche.webp'),
};

export type FaseConDibujo = 1 | 2 | 3 | 4;

export function fondoDeLaFase(tipo: 'franja-fase' | 'recorrido', fase: FaseConDibujo, { navidad, oscuro }: { navidad: boolean; oscuro: boolean }): ImageSourcePropType {
  const base = tipo === 'franja-fase' ? 'franja' : `recorrido-${fase}`;
  const clave = (oscuro ? `${base}-noche` : base) as keyof typeof FONDOS;
  return (navidad ? FONDOS_DE_NAVIDAD : FONDOS)[clave];
}
export type EscenaDePlan = 'cierre' | 'meta' | 'mes' | 'semana-que-viene';

/** El fondo de una hoja de Plan (sus colores son propios: se ve igual en claro y en oscuro). */
export function escenaDePlan(escena: EscenaDePlan, navidad: boolean): ImageSourcePropType {
  return (navidad ? ESCENAS_DE_NAVIDAD : ESCENAS)[`franja-${escena}`];
}

/** La franja angosta de la fase en Plan, y la tarjeta de cada fase en «Mi recorrido». */
export function dibujoDeLaFase(tipo: 'franja-fase' | 'recorrido', fase: FaseConDibujo, { navidad, oscuro }: { navidad: boolean; oscuro: boolean }): ImageSourcePropType {
  const clave = (oscuro ? `${tipo}-${fase}-noche` : `${tipo}-${fase}`) as keyof typeof ESCENAS;
  return (navidad ? ESCENAS_DE_NAVIDAD : ESCENAS)[clave];
}
