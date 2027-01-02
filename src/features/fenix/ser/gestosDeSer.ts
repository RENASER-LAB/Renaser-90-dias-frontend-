/**
 * Lo que SER hace en cada gesto (spec 067). Un gesto no es un dibujo: es una lista de momentos que dice a dónde va cada parte; los resortes
 * de `motorDeSer.ts` hacen el camino desde la pose en la que esté. Por eso se puede cambiar de gesto a la mitad sin saltos.
 */
export type GestoDeAureo = 'llega' | 'reposo' | 'saluda' | 'escucha' | 'piensa' | 'habla' | 'celebra';

/**
 * Las partes que se mueven. `lean` inclina, `sq` estira o aplasta, `turn` y `nod` giran la cabeza, `ali`/`ald` levantan las alas (grados),
 * `lidI`/`lidD` bajan los párpados, `feI`/`feD` cierran el ojo sonriendo, `px`/`py` mueven la mirada.
 */
export type Canal = 'x' | 'y' | 'rot' | 'lean' | 'sq' | 'turn' | 'nod' | 'ali' | 'ald' | 'cola' | 'lidI' | 'lidD' | 'tilt' | 'px' | 'py' | 'pico' | 'feI' | 'feD';
export type Pose = Record<Canal, number>;

export const REPOSO: Pose = { x: 0, y: 0, rot: 0, lean: 0, sq: 0, turn: 0, nod: 0, ali: 0, ald: 0, cola: 0, lidI: 0.05, lidD: 0.05, tilt: 0, px: 0, py: 0, pico: 0, feI: 0, feD: 0 };

export interface Momento {
  /** Milisegundo del gesto en el que pasa. */
  en: number;
  a?: Partial<Pose>;
  /** Salta con esta fuerza (0: se deja caer desde donde está). */
  salto?: number;
  chispas?: boolean;
}
export interface Guion {
  dura: number;
  momentos: Momento[];
  /** Un gesto que se sostiene vuelve a este milisegundo al terminar. Sin esto, descansa `DESCANSO_MS` y lo hace de nuevo. */
  vuelveA?: number;
  /** Mueve el pico como si hablara. */
  voz?: boolean;
  /** Empieza en el aire. */
  enElAire?: boolean;
  /** El instante que se ve en la foto fija. */
  foto: number;
}

/** Entre una vuelta y otra de saludar o celebrar, cuando la pantalla lo deja puesto. */
export const DESCANSO_MS = 2400;

export const GUIONES: Record<GestoDeAureo, Guion> = {
  reposo: { dura: 3600, momentos: [], foto: 0 },
  llega: {
    dura: 2320,
    enElAire: true,
    foto: 2300,
    momentos: [
      { en: 0, a: { ali: 160, ald: 160, lidI: 0, lidD: 0, pico: 0.3 } },
      { en: 110, a: { ali: 55, ald: 55 } },
      { en: 220, a: { ali: 165, ald: 165 } },
      { en: 330, a: { ali: 58, ald: 58 } },
      { en: 440, a: { ali: 165, ald: 165 } },
      { en: 560, a: { ali: 96, ald: 96 }, salto: 0 },
      { en: 760, a: { ali: -8, ald: -8, pico: 0 } },
      { en: 960, a: { ali: 168, lean: 0.14, pico: 0.55 } },
      { en: 1130, a: { ali: 96, feD: 1 } },
      { en: 1300, a: { ali: 168 } },
      { en: 1470, a: { ali: 96, feD: 0 } },
      { en: 1640, a: { ali: 160, pico: 0.2 } },
      { en: 1820, a: { ali: 0, lean: 0, pico: 0, lidI: 0.05, lidD: 0.05 } },
    ],
  },
  saluda: {
    dura: 2300,
    foto: 620,
    momentos: [
      { en: 0, a: { sq: -0.09, ali: -14, lean: -0.05, turn: -0.2 } },
      { en: 150, a: { sq: 0.05, ali: 152, lean: 0.2, turn: -0.35, lidI: 0.02, lidD: 0.02, pico: 0.55, cola: 10 } },
      { en: 380, a: { ali: 92, sq: 0 } },
      { en: 560, a: { ali: 172, feD: 1 } },
      { en: 740, a: { ali: 92 } },
      { en: 920, a: { ali: 172 } },
      { en: 1100, a: { ali: 96, feD: 0 } },
      { en: 1280, a: { ali: 160, pico: 0.25 } },
      { en: 1480, a: { ali: -8, lean: -0.04, pico: 0, turn: 0, cola: 0 } },
      { en: 1700, a: { ali: 0, lean: 0 } },
    ],
  },
  escucha: {
    dura: 3600,
    vuelveA: 400,
    foto: 800,
    momentos: [
      { en: 0, a: { sq: -0.05, lean: -0.05 } },
      { en: 130, a: { sq: 0.02, lean: 0.32, turn: 0.5, lidI: 0, lidD: 0, px: 0.25, py: -0.1, ald: 128, cola: -8 } },
      { en: 1100, a: { nod: 1, lidI: 0.2, lidD: 0.2 } },
      { en: 1280, a: { nod: 0, lidI: 0, lidD: 0 } },
      { en: 1900, a: { tilt: 0.25, px: 0.05, lean: 0.24 } },
      { en: 2500, a: { nod: 1 } },
      { en: 2650, a: { nod: 0 } },
      { en: 2790, a: { nod: 0.7 } },
      { en: 2950, a: { nod: 0 } },
      { en: 3200, a: { tilt: 0, px: 0.25, lean: 0.32 } },
    ],
  },
  piensa: {
    dura: 3600,
    vuelveA: 400,
    foto: 900,
    momentos: [
      { en: 0, a: { sq: -0.04, nod: 0.6 } },
      { en: 140, a: { sq: 0, nod: -0.5, lean: -0.2, turn: -0.4, ali: -146, px: -0.7, py: -0.9, lidI: 0.44, lidD: 0.06, tilt: -0.3 } },
      { en: 1700, a: { px: 0.75, py: -0.95, turn: 0.35, lean: -0.08, lidI: 0.1, lidD: 0.42, tilt: 0.3 } },
      { en: 2500, a: { lidI: 0.28, nod: -0.2 } },
      { en: 3250, a: { nod: -0.5, lean: -0.2, turn: -0.4, px: -0.7, py: -0.9, lidI: 0.44, lidD: 0.06, tilt: -0.3 } },
    ],
  },
  habla: {
    dura: 3600,
    vuelveA: 300,
    voz: true,
    foto: 420,
    momentos: [
      { en: 0, a: { turn: 0.25, lean: 0.06 } },
      { en: 300, a: { ald: 62, ali: 0, cola: 6, turn: 0.25, lean: 0.06 } },
      { en: 750, a: { ald: 28, turn: -0.1 } },
      { en: 1200, a: { ali: 70, turn: -0.35, lean: -0.08 } },
      { en: 1650, a: { ali: 34 } },
      { en: 2100, a: { ald: 84, ali: 10, turn: 0.3, lean: 0.1 } },
      { en: 2600, a: { ald: 46 } },
      { en: 3050, a: { ali: 50, ald: 50, turn: 0, lean: 0 } },
    ],
  },
  celebra: {
    dura: 3100,
    foto: 1950,
    momentos: [
      { en: 0, a: { sq: -0.2, ali: -22, ald: -22, lidI: 0.4, lidD: 0.4, nod: 0.8, cola: -10 } },
      { en: 250, a: { sq: 0.04, ali: 166, ald: 166, feI: 1, feD: 1, pico: 0.95, nod: -0.6, cola: 18 }, salto: 900, chispas: true },
      { en: 980, a: { sq: -0.14, ali: 96, ald: 96, nod: 0.3 } },
      { en: 1110, a: { sq: 0.03, ali: 160, ald: 160, rot: -7 }, salto: 640 },
      { en: 1680, a: { rot: 0, lean: 0.18, ali: 120, ald: 160, pico: 0.6 } },
      { en: 1900, a: { lean: -0.18, ali: 160, ald: 120 } },
      { en: 2120, a: { lean: 0.14, ali: 120, ald: 158 } },
      { en: 2340, a: { lean: 0, ali: 60, ald: 60, pico: 0.3 } },
      { en: 2650, a: { ali: 0, ald: 0, feI: 0, feD: 0, pico: 0, cola: 0, nod: 0 } },
    ],
  },
};
