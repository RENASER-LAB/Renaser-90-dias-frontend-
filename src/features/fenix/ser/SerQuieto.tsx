import React, { useId } from 'react';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { PALETA, type Trazo } from './dibujoDeSer';
import type { GestoDeAureo } from './gestosDeSer';
import { LADO_DEL_DIBUJO, ORIGEN } from './lienzoDeSer';
import { fotoDeSer, type Figura } from './motorDeSer';

export function trazoASvg(trazo: Trazo): string {
  let d = '';
  for (let i = 0; i < trazo.length; ) {
    const orden = trazo[i++];
    if (orden === 2) {
      d += 'Z';
      continue;
    }
    const n = orden === 0 ? 2 : 6;
    d += (orden === 0 ? 'M' : 'C') + trazo.slice(i, i + n).map(v => v.toFixed(1)).join(' ');
    i += n;
  }
  return d;
}

/** Cada foto se calcula una vez por sesión: SER quieto aparece muchas veces (botón flotante, panel, curso…). */
const FOTOS = new Map<string, Figura[]>();
function foto(gesto: GestoDeAureo, navidad: boolean): Figura[] {
  const clave = `${gesto}${navidad ? '-navidad' : ''}`;
  let f = FOTOS.get(clave);
  if (!f) FOTOS.set(clave, (f = fotoDeSer(gesto, navidad)));
  return f;
}

/**
 * SER sin moverse (spec 067): el mismo dibujo, en SVG. Va donde es chico o ya hay otro vivo, mientras el lienzo de Skia abre, y al terminar un
 * gesto con «reducir movimiento». Nítido a cualquier tamaño y sin archivos que bajar.
 */
export const SerQuieto = React.memo(function SerQuieto({ gesto, size, navidad }: { gesto: GestoDeAureo; size: number; navidad: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const figuras = foto(gesto, navidad);
  const recortes = [...new Set(figuras.flatMap(f => (f.dentro ? [f.dentro] : [])))];
  return (
    <Svg testID="ser-quieto" width={size} height={size} viewBox={`${ORIGEN.x} ${ORIGEN.y} ${LADO_DEL_DIBUJO} ${LADO_DEL_DIBUJO}`} pointerEvents="none">
      <Defs>
        {recortes.map((r, i) => (
          <ClipPath key={i} id={`${id}${i}`}>
            <Path d={trazoASvg(r)} />
          </ClipPath>
        ))}
      </Defs>
      {figuras.map((f, i) => {
        const color = PALETA[f.color];
        const trazo = (
          <Path
            key={i}
            d={trazoASvg(f.trazo)}
            fill={f.borde ? 'none' : color}
            stroke={f.borde ? color : undefined}
            strokeWidth={f.borde}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
        return f.dentro ? (
          <G key={i} clipPath={`url(#${id}${recortes.indexOf(f.dentro)})`}>
            {trazo}
          </G>
        ) : (
          trazo
        );
      })}
    </Svg>
  );
});
