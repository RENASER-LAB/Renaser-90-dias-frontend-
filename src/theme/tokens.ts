export type Palette = {
  canvas: string;
  bg: string;
  cardBg: string;
  cardBgAlt: string;
  border: string;
  borderStrong: string;
  divider: string;
  text: string;
  textStrong: string;
  textSoft: string;
  micro: string;
  gold: string;
  /* Acento dorado seguro para TEXTO e ICONOS. `gold` se mantiene para superficies
     (rellenos, barras, sombras, bordes), donde puede ser mas claro sin penalizar la
     lectura. Separarlos es lo que permite subir el contraste en claro sin apagar la marca. */
  goldInk: string;
  goldGrad: [string, string, string];
  onGold: string;
  tabInactive: string;
  ring1: string;
  ring2: string;
  ring3: string;
  /* Estado semantico. Antes eran literales repartidos por las pantallas ('#E06A66',
     '#70d2a0', '#4E9F76'...), elegidos mirando el tema oscuro y reutilizados igual en el
     claro, donde TODOS caian por debajo de AA (medido: 1.79-3.19 sobre #FDFCFA). */
  success: string;
  successWash: string;
  danger: string;
  dangerWash: string;
  /* Lavado dorado para superficies suaves; sustituye a los 'rgba(212,160,23,0.0x)' sueltos,
     que ademas usaban un dorado (#D4A017) que no esta en la paleta. */
  goldWash: string;
  chevron: string;
  placeholderA: string;
  placeholderB: string;
  /** Spec 045: el velo que oscurece la pantalla detrás de una capa que guía (el recorrido de bienvenida). */
  velo: string;
  /** El riel apagado de los interruptores verdes de Entrenar: gris neutro, como el mockup (2026-12-21). */
  rielApagado: string;
  /** El disco gris muy claro detrás de «escuchar el tono» en el Horario (2026-12-21). */
  discoNeutro: string;
  /** El fondo de un día marcado en la hoja «Repetir» (2026-12-21); el texto encima es `onGold`. */
  diaMarcado: string;
};

/**
 * Los colores de TODA la app (2026-12-14, pedido del dueño: «el blanco tal cual, tendrás que cambiar la regla general»). Salen del mockup
 * `aprendiz.html`: fondo blanco cálido `#FFFDF9`, texto `#201D18`, dorado vivo `#EFA930` para superficies y `#904E07` para texto e íconos.
 *
 * > **Corregido 2026-12-21** (mockup `entrenar-nuevo-habito.html`, opción 1 del dueño: blanco puro en toda la app). Claro: fondo
 * > `#FFFFFF`, texto `#242321`, secundario `#676560`, dorado de texto `#A34408`, de superficie `#FFA90D`, líneas `#EAE9E6`, verde `#168468` y
 * > el botón dorado PLANO `#FFBE50` (sin degradado ni sombra). Antes (2026-12-14): `#FFFDF9`,
 * > `#201D18`, `#695F54`, `#904E07` y `#EAE3D9`. El oscuro no cambia, salvo ese botón.
 * > **Corregido 2026-12-29** (opción B del dueño, entre tres vistas en la app: «el modo oscuro no hace ver lo elegante que es la app en claro»). Oscuro:
 * > negro puro `#000000`, tarjetas `#111113`, texto `#FFFFFF`, secundario `#A3A3AA`, líneas `#1F1F22` y dorado `#FFC766`. Antes era un negro amarronado
 * > (`#181714`, `#201E1A`, `#FAF5EB`, `#C0B6A8`, `#38332C`). Todo texto queda en 5 : 1 o más.
 * > **Corregido 2026-12-14.** Antes: fondo `#FCFBF9`, dorado `#B2924F` y texto dorado `#856C35` (claro); `#0C0B09` y `#C6A45C` (oscuro).
 *
 * `goldGrad` es plano desde el 2026-12-21 (las tres paradas son `#FFBE50`, el botón del mockup): se conserva como degradado para no tocar a quien
 * lo usa. `onGold` queda a más de 9 : 1.
 */
export const light: Palette = {
  canvas: '#EFE9DF',
  bg: '#FFFFFF',
  cardBg: '#FFFFFF',
  cardBgAlt: '#FFFFFF',
  border: '#EAE9E6',
  borderStrong: '#E0CDA9',
  divider: '#EAE9E6',
  text: '#242321',
  textStrong: '#242321',
  textSoft: '#676560',
  micro: '#A34408',
  gold: '#FFA90D',
  goldInk: '#A34408',
  goldGrad: ['#FFBE50', '#FFBE50', '#FFBE50'],
  onGold: '#311E01',
  tabInactive: '#676560',
  success: '#168468',
  successWash: 'rgba(22,132,104,0.10)',
  goldWash: '#FCF3E3',
  ring1: 'rgba(239,169,48,0.10)',
  ring2: 'rgba(239,169,48,0.14)',
  ring3: 'rgba(239,169,48,0.20)',
  chevron: '#676560',
  placeholderA: '#FCF3E3',
  placeholderB: '#FFF6E6',
  danger: '#C0392B',
  dangerWash: 'rgba(192,57,43,0.08)',
  velo: 'rgba(17,16,13,0.72)',
  rielApagado: '#CDCAC1',
  discoNeutro: '#F5F4F1',
  diaMarcado: '#FFDF99',
};

export const dark: Palette = {
  canvas: '#000000',
  bg: '#000000',
  cardBg: '#111113',
  cardBgAlt: '#161618',
  border: '#262629',
  borderStrong: '#45402F',
  divider: '#1F1F22',
  text: '#FFFFFF',
  textStrong: '#FFFFFF',
  textSoft: '#A3A3AA',
  micro: '#FFC766',
  gold: '#FFB733',
  goldInk: '#FFC766',
  goldGrad: ['#FFBE50', '#FFBE50', '#FFBE50'],
  onGold: '#311E01',
  tabInactive: '#A3A3AA',
  success: '#5CCB96',
  successWash: 'rgba(114,200,150,0.12)',
  goldWash: '#211B10',
  ring1: 'rgba(239,169,48,0.08)',
  ring2: 'rgba(239,169,48,0.14)',
  ring3: 'rgba(239,169,48,0.22)',
  chevron: '#8A8A91',
  placeholderA: '#161618',
  placeholderB: '#222225',
  danger: '#E06A66',
  dangerWash: 'rgba(224,106,102,0.12)',
  velo: 'rgba(0,0,0,0.78)',
  rielApagado: '#424248',
  discoNeutro: '#1A1A1D',
  diaMarcado: '#FFD37A',
};

/** Las barritas del semáforo en Yo, con el verde y el ámbar exactos del mockup `aprendiz.html` (más suaves que los de texto: son superficies). */
export const BARRITAS_DEL_SEMAFORO = { VERDE: '#45916C', AMARILLO: '#D89329' } as const;

/** El dorado de texto e íconos sobre un fondo SIEMPRE oscuro (una etiqueta sobre una foto, un video), en los dos modos: ahí `c.goldInk` claro no se lee. */
export const DORADO_SOBRE_OSCURO = dark.goldInk;

/**
 * La escala tipográfica. **Las CLAVES son contrato**: las leen las 38 pantallas vía `t.hero`,
 * `t.body`… Se pueden cambiar los valores; no se puede renombrar ni quitar una clave sin tocar
 * todo lo que la usa.
 *
 * ## La fuente (2026-10-31)
 *
 * Toda la app usa **Inter** y los nombres de la fuente viven en UN solo archivo, `theme/fuentes.ts`: acá y en cualquier pantalla
 * se piden por **rol** (`fuentes.regular`, `fuentes.media`, `fuentes.seminegrita`, `fuentes.negrita`, `fuentes.display`), nunca por
 * nombre de archivo. El dueño pidió SF Pro, pero su licencia no permite usarla en Android; eligió Inter. Antes eran dos familias
 * distintas (una de texto y una serif de display). Ver `fuentes.ts` para lo que trae el paquete (no trae el corte «Display»: `display` es la Bold).
 *
 * ## Qué cambió el 2026-09-14, y por qué (sigue valiendo)
 *
 * La jerarquía estaba construida **casi entera sobre el espaciado de letras**: `hero` a 34 px con `letterSpacing: 8`, `screenTitle`
 * con 2.5, `sectionTitle` con 1.8, `micro` con 1.6. Todo en la misma familia y casi todo en el mismo peso. El resultado es que un
 * título no se veía *importante*, se veía *estirado* — la huella del template genérico.
 *
 * 1. **Familia y peso para los títulos de display** (`hero`, `screenTitle`; hoy `fuentes.display`, que da el aire de revista).
 * 2. **Tracking negativo en los tamaños grandes.** Un titular de 38 px con las letras separadas se deshace; junto, pesa. Es la regla
 *    contraria a la de los rótulos chicos, que sí necesitan aire (`micro`, `sectionTitle`) — pero menos del que tenían.
 * 3. **Cifras tabulares en `metric`.** Los números que cambian —día de programa, puntos, racha— saltaban de ancho al pasar de 9 a
 *    10, y con ellos saltaba todo lo que tuvieran al lado.
 *
 * Los tamaños mínimos de la regla §4 de .arnes/AGENTS.md se respetan: párrafo 15, ayuda 13, micro 10.5.
 */
import type { TextStyle } from 'react-native';
import { fuentes } from './fuentes';

/** Ancho de dígito fijo. Tipado acá para no pelear con el tipo `FontVariant[]` en cada uso. */
const CIFRAS_TABULARES: TextStyle['fontVariant'] = ['tabular-nums'];

export const type = {
  /** Display grande: portada, números de hito, el saludo del login. */
  hero: { fontFamily: fuentes.display, fontSize: 38, letterSpacing: -1.2, lineHeight: 42 },
  /** Título de pantalla. */
  screenTitle: { fontFamily: fuentes.display, fontSize: 26, letterSpacing: -0.6, lineHeight: 31 },
  /** Rótulo de sección. Sigue en versalitas espaciadas, pero con la mitad del tracking de antes. */
  sectionTitle: { fontFamily: fuentes.media, fontSize: 12, letterSpacing: 1.2 },
  sectionSub: { fontFamily: fuentes.regular, fontSize: 13, letterSpacing: 0.2, lineHeight: 19 },
  micro: { fontFamily: fuentes.media, fontSize: 10.5, letterSpacing: 1.1 },
  cardTitle: { fontFamily: fuentes.seminegrita, fontSize: 16, letterSpacing: -0.1 },
  body: { fontFamily: fuentes.regular, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fuentes.regular, fontSize: 13, lineHeight: 19 },
  /** Cifras: ancho de dígito fijo (`tabular-nums`), que Inter trae. */
  metric: { fontFamily: fuentes.media, fontSize: 28, letterSpacing: -0.5, fontVariant: CIFRAS_TABULARES },
  tab: { fontFamily: fuentes.media, fontSize: 11, letterSpacing: 0 },
} satisfies Record<string, TextStyle>;

/**
 * Espaciado y radios.
 *
 * `radius` dejó de ser uno solo: un contenedor y lo que vive adentro no pueden tener la misma
 * curva — cuando la tienen, el interior se ve pegado al borde. La regla es **curva más suave
 * afuera, más cerrada adentro** (`radius` 20 para tarjetas y hojas, `radiusSm` 12 para píldoras,
 * campos y botones dentro de una tarjeta).
 *
 * `gapLg` es nuevo y existe para lo que la referencia del dueño hace mejor que esta app: **dejar
 * respirar**. Entre bloques distintos de una pantalla, 16 px es poco.
 */
export const space = { screenX: 24, cardPad: 18, gap: 16, gapLg: 28, radius: 20, radiusSm: 12 };