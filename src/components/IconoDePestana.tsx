import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Icon, type IconName } from './Icon';

/**
 * El ícono de una pestaña: de línea si está cerrada (el de `Icon`) y **relleno** si está abierta (2026-12-23, referencia del dueño). Solo la
 * barra rellena íconos: en el resto de la app siguen siendo de línea. `hueco` es el color de lo que queda detrás, para los detalles calados.
 */
export function IconoDePestana({ nombre, tamano, color, relleno, hueco }: { nombre: IconName; tamano: number; color: string; relleno: boolean; hueco: string }) {
  const dibujo = relleno ? RELLENOS[nombre] : undefined;
  if (!dibujo) return <Icon name={nombre} size={tamano} color={color} />;
  return (
    <Svg testID="icono-relleno" width={tamano} height={tamano} viewBox="0 0 24 24">
      {dibujo(
        { fill: color, stroke: color, strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' },
        { fill: 'none', stroke: hueco, strokeWidth: 1.8, strokeLinejoin: 'round', strokeLinecap: 'round' },
        hueco,
      )}
    </Svg>
  );
}

type Trazo = { fill: string; stroke: string; strokeWidth: number; strokeLinejoin: 'round'; strokeLinecap: 'round' };

/** Las mismas siluetas de `Icon`, llenas. */
const RELLENOS: Partial<Record<IconName, (lleno: Trazo, calado: Trazo, hueco: string) => React.ReactNode>> = {
  house: (lleno, _calado, hueco) => (
    <>
      <Path {...lleno} d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <Path fill={hueco} d="M9.2 22v-8a1.4 1.4 0 0 1 1.4-1.4h2.8a1.4 1.4 0 0 1 1.4 1.4v8z" />
    </>
  ),
  clipboardList: (lleno, calado) => (
    <>
      <Path {...lleno} d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2z" />
      <Rect {...lleno} stroke={calado.stroke} strokeWidth={1.4} x={8} y={1.8} width={8} height={4.4} rx={1.2} />
      <Path {...calado} d="M12 11.5h4M12 16.5h4M8 11.5h.01M8 16.5h.01" />
    </>
  ),
  bicepsFlexed: (lleno, calado) => (
    <>
      <Path {...lleno} d="M12.409 13.017A5 5 0 0 1 22 15c0 3.866-4 7-9 7-4.077 0-8.153-.82-10.371-2.462-.426-.316-.631-.832-.62-1.362C2.118 12.723 2.627 2 10 2a3 3 0 0 1 3 3 2 2 0 0 1-2 2c-1.105 0-1.64-.444-2-1" />
      <Path {...calado} strokeWidth={1.5} d="M15 14.2a5 5 0 0 0-7.4 1.8M9.964 7.2C8.3 8.2 9.4 12.6 8.2 14.6" />
    </>
  ),
  usersThree: lleno => (
    <>
      <Circle {...lleno} cx={12} cy={9.5} r={3} />
      <Path {...lleno} d="M5.5 21v-.5a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v.5z" />
      <Circle {...lleno} cx={4.5} cy={5.5} r={2.2} />
      <Circle {...lleno} cx={19.5} cy={5.5} r={2.2} />
      <Path {...lleno} d="M1.5 14.5V14a3 3 0 0 1 3-3H6v3.5zM22.5 14.5V14a3 3 0 0 0-3-3H18v3.5z" />
    </>
  ),
  circleUser: (lleno, _calado, hueco) => (
    <>
      <Circle {...lleno} cx={12} cy={12} r={10} />
      <Circle fill={hueco} cx={12} cy={9.8} r={3.4} />
      <Path fill={hueco} d="M6.6 19.4V19a3.4 3.4 0 0 1 3.4-3.4h4a3.4 3.4 0 0 1 3.4 3.4v.4a9.2 9.2 0 0 1-10.8 0z" />
    </>
  ),
};
