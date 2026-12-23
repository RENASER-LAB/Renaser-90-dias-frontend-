/**
 * Los videos de la celebración (540×1168, sin audio), el primer y el último cuadro de cada uno y la música de cada escena. Van detrás de una función para que Jest no los lea al importar;
 * Metro sí los necesita todos al empaquetar.
 */
import type { ImageSourcePropType } from 'react-native';

import type { EscenaDeCelebracion } from './utils/reglas';

export interface Escena {
  video: number;
  /** El primer cuadro: se ve debajo hasta que el video arranca, para que no haya un parpadeo en blanco. */
  inicio: ImageSourcePropType;
  cuadro: ImageSourcePropType;
  musica: number;
}

/* eslint-disable @typescript-eslint/no-require-imports */
const MUSICA: Record<EscenaDeCelebracion, () => number> = {
  final: () => require('../../../../assets/celebracion/musica-final.m4a'),
  casi: () => require('../../../../assets/celebracion/musica-casi.m4a'),
  semana: () => require('../../../../assets/celebracion/musica-semana.m4a'),
};

const ESCENAS: Record<`${EscenaDeCelebracion}-${'navidad' | 'normal'}-${'dia' | 'noche'}`, () => Omit<Escena, 'musica'>> = {
  'final-navidad-dia': () => ({ video: require('../../../../assets/celebracion/final-navidad-dia.mp4'), inicio: require('../../../../assets/celebracion/final-navidad-dia-inicio.webp'), cuadro: require('../../../../assets/celebracion/final-navidad-dia.webp') }),
  'final-navidad-noche': () => ({ video: require('../../../../assets/celebracion/final-navidad-noche.mp4'), inicio: require('../../../../assets/celebracion/final-navidad-noche-inicio.webp'), cuadro: require('../../../../assets/celebracion/final-navidad-noche.webp') }),
  'final-normal-dia': () => ({ video: require('../../../../assets/celebracion/final-normal-dia.mp4'), inicio: require('../../../../assets/celebracion/final-normal-dia-inicio.webp'), cuadro: require('../../../../assets/celebracion/final-normal-dia.webp') }),
  'final-normal-noche': () => ({ video: require('../../../../assets/celebracion/final-normal-noche.mp4'), inicio: require('../../../../assets/celebracion/final-normal-noche-inicio.webp'), cuadro: require('../../../../assets/celebracion/final-normal-noche.webp') }),
  'casi-navidad-dia': () => ({ video: require('../../../../assets/celebracion/casi-navidad-dia.mp4'), inicio: require('../../../../assets/celebracion/casi-navidad-dia-inicio.webp'), cuadro: require('../../../../assets/celebracion/casi-navidad-dia.webp') }),
  'casi-navidad-noche': () => ({ video: require('../../../../assets/celebracion/casi-navidad-noche.mp4'), inicio: require('../../../../assets/celebracion/casi-navidad-noche-inicio.webp'), cuadro: require('../../../../assets/celebracion/casi-navidad-noche.webp') }),
  'casi-normal-dia': () => ({ video: require('../../../../assets/celebracion/casi-normal-dia.mp4'), inicio: require('../../../../assets/celebracion/casi-normal-dia-inicio.webp'), cuadro: require('../../../../assets/celebracion/casi-normal-dia.webp') }),
  'casi-normal-noche': () => ({ video: require('../../../../assets/celebracion/casi-normal-noche.mp4'), inicio: require('../../../../assets/celebracion/casi-normal-noche-inicio.webp'), cuadro: require('../../../../assets/celebracion/casi-normal-noche.webp') }),
  'semana-navidad-dia': () => ({ video: require('../../../../assets/celebracion/semana-navidad-dia.mp4'), inicio: require('../../../../assets/celebracion/semana-navidad-dia-inicio.webp'), cuadro: require('../../../../assets/celebracion/semana-navidad-dia.webp') }),
  'semana-navidad-noche': () => ({ video: require('../../../../assets/celebracion/semana-navidad-noche.mp4'), inicio: require('../../../../assets/celebracion/semana-navidad-noche-inicio.webp'), cuadro: require('../../../../assets/celebracion/semana-navidad-noche.webp') }),
  'semana-normal-dia': () => ({ video: require('../../../../assets/celebracion/semana-normal-dia.mp4'), inicio: require('../../../../assets/celebracion/semana-normal-dia-inicio.webp'), cuadro: require('../../../../assets/celebracion/semana-normal-dia.webp') }),
  'semana-normal-noche': () => ({ video: require('../../../../assets/celebracion/semana-normal-noche.mp4'), inicio: require('../../../../assets/celebracion/semana-normal-noche-inicio.webp'), cuadro: require('../../../../assets/celebracion/semana-normal-noche.webp') }),
};

export function escenaDe(escena: EscenaDeCelebracion, navidad: boolean, oscuro: boolean): Escena {
  return { ...ESCENAS[`${escena}-${navidad ? 'navidad' : 'normal'}-${oscuro ? 'noche' : 'dia'}`](), musica: MUSICA[escena]() };
}
