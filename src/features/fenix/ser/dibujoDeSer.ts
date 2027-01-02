/**
 * El dibujo de SER: «Llama» (elegido por el dueño el 2027-01-02, spec 067). Todo el cuerpo es una sola llama, hecha de pocas piezas planas
 * en un lienzo de 1000 × 1000. Son solo datos: `motorDeSer.ts` mueve cada punto y Skia (o SVG) pinta el resultado.
 *
 * Un trazo es una lista de números: `0 x y` empieza, `1 x1 y1 x2 y2 x y` es una curva y `2` cierra. Así no hay que leer texto en cada cuadro.
 */
export type Trazo = number[];

/** Los colores van por su número, para no convertir texto en cada cuadro. */
export const PALETA = ['#FFB020', '#F28A00', '#FF6B2C', '#FFE3A3', '#3A2417', '#1FB5A8', '#FFFFFF', '#8A1F14', '#FF8A80', '#D9382B', '#00000024', '#E1EAEF'] as const;
export const COLOR = { oro: 0, sombra: 1, fuego: 2, luz: 3, tinta: 4, agua: 5, blanco: 6, boca: 7, lengua: 8, rojo: 9, piso: 10, nieve: 11 } as const;

/** De la escritura de SVG (`M`, `C`, `L` y `Z` con coordenadas absolutas) a un trazo. Se usa una vez, al cargar el archivo. */
export function trazoDe(svg: string): Trazo {
  const sale: Trazo = [];
  let x = 0;
  let y = 0;
  for (const [, orden, resto] of svg.matchAll(/([MCLZ])([^MCLZ]*)/g)) {
    const n = (resto.match(/-?[\d.]+/g) ?? []).map(Number);
    if (orden === 'M') sale.push(0, n[0], n[1]);
    else if (orden === 'Z') sale.push(2);
    else if (orden === 'L') sale.push(1, x, y, n[0], n[1], n[0], n[1]);
    else for (let i = 0; i < n.length; i += 6) sale.push(1, ...n.slice(i, i + 6));
    if (n.length) [x, y] = n.slice(-2);
  }
  return sale;
}

/** `fondo`: cuánto se corre la pieza al girar la cabeza (0, pegada al cuerpo; 1, adelante). */
export interface Pieza {
  color: number;
  trazo: Trazo;
  fondo: number;
}
const pieza = (color: number, svg: string, fondo = 0): Pieza => ({ color, trazo: trazoDe(svg), fondo });

export const SER = {
  /** El piso donde apoya, su alto y su eje. */
  base: 890,
  alto: 853,
  centro: 462,
  /** Desde qué altura (0 a 1) el copete se mueve por su cuenta, y dónde está la cara. */
  copete: 0.6,
  cara: 470,
  sombra: { x: 466, y: 922, ancho: 250, alto: 28 },
  cola: {
    pivote: [632, 800],
    piezas: [
      pieza(COLOR.fuego, 'M758 583 C820 580 852 640 852 690 C852 760 800 810 742 807 C690 812 660 790 690 715 C712 650 775 655 773 612 C772 598 765 590 758 583 Z'),
      pieza(COLOR.luz, 'M802 670 C825 720 800 780 750 802 C715 806 700 775 712 748 C730 700 790 710 802 670 Z'),
      pieza(COLOR.oro, 'M600 836 C690 860 755 832 765 742 C740 782 700 784 620 750 Z'),
    ],
  },
  pies: [
    { ...pieza(COLOR.sombra, 'M350 862 C330 872 316 890 315 905 C315 920 325 924 345 924 C370 925 395 923 402 918 C412 910 413 890 413 885 L413 850 L350 850 Z'), pivote: [380, 870] },
    { ...pieza(COLOR.sombra, 'M585 862 C605 875 612 895 612 910 C610 923 598 924 575 923 C550 923 535 921 527 913 C520 903 517 890 517 882 L517 850 L585 850 Z'), pivote: [550, 870] },
  ],
  cuerpo: [
    pieza(
      COLOR.oro,
      'M570 37 C640 32 702 90 702 165 C702 262 642 250 642 293 C642 318 660 326 673 324 C688 321 690 306 703 301 C700 370 736 400 736 465 C736 545 690 592 628 622 C664 660 690 730 676 785 C655 852 565 890 465 890 C360 890 268 852 252 775 C244 705 258 650 292 612 C232 580 205 530 205 470 C205 350 300 225 395 194 C470 166 598 165 598 88 C598 62 580 45 570 37 Z',
    ),
    pieza(
      COLOR.fuego,
      'M570 37 C622 33 648 58 662 75 C690 130 680 180 640 205 C590 235 543 250 543 345 C525 310 508 290 508 265 C508 245 520 230 526 222 C480 228 415 250 416 308 C405 260 420 215 470 185 C520 160 598 150 598 88 C598 62 580 45 570 37 Z',
      0.35,
    ),
    pieza(
      COLOR.luz,
      'M424 361 C380 330 330 335 290 375 C238 425 238 515 290 565 C320 595 355 610 383 617 C330 670 305 715 305 760 C308 830 370 872 450 872 C520 872 572 825 572 760 C572 690 508 650 506 623 C590 612 640 580 662 520 C690 440 655 355 583 356 C570 356 560 359 551 363 C535 315 508 290 508 265 C508 245 520 230 526 222 C450 235 405 275 418 325 C422 340 425 350 424 361 Z',
      0.7,
    ),
    pieza(COLOR.agua, 'M467 606 C480 635 470 660 445 672 C435 680 432 684 429 687 C405 665 405 638 435 627 C450 620 460 614 467 606 Z', 0.5),
  ],
  /** El gorro de Navidad (`temporadas.ts`): de lado, para que la llama siga libre. Su blanco es un gris muy claro: sobre el fondo blanco de la app se perdía. */
  gorro: [
    pieza(COLOR.rojo, 'M262 322 C235 240 205 175 132 150 C215 92 345 110 428 216 Z', 0.3),
    pieza(COLOR.nieve, 'M236 330 C222 306 236 288 258 274 L398 188 C424 172 446 178 456 198 C466 220 456 238 434 251 L292 338 C268 352 248 350 236 330 Z', 0.35),
    pieza(COLOR.nieve, 'M92 152 C92 127 111 110 134 110 C157 110 176 128 176 152 C176 176 157 194 134 194 C111 194 92 176 92 152 Z', 0.3),
  ],
  /** Cada ojo: centro, medio ancho, medio alto y cuánto mira hacia el pico en reposo. */
  ojos: [
    [350, 474, 67, 77, 10],
    [571, 478, 69, 78, 4],
  ],
  pupila: [43, 54],
  pico: { x: 458, y: 514, ancho: 38 },
  alas: [
    { pivote: [286, 632], pieza: pieza(COLOR.sombra, 'M277 603 C310 603 325 630 315 670 C300 710 275 750 262 780 C245 800 215 785 215 742 C190 760 160 750 165 715 C175 660 215 605 277 603 Z') },
    { pivote: [618, 640], pieza: pieza(COLOR.sombra, 'M622 610 C684 614 712 700 713 745 C712 780 685 788 663 772 C662 800 630 812 615 790 C595 750 574 700 578 658 C582 626 600 610 622 610 Z') },
  ],
};
