import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { PALETA } from './dibujoDeSer';
import { LADO_DEL_DIBUJO, ORIGEN } from './lienzoDeSer';
import { avanzarSer, crearSer, dibujarSer, pedirGesto, type EstadoDeSer } from './motorDeSer';
import { trazoASvg } from './SerQuieto';
import type { PropsDeSerVivo } from './SerVivo';

const SVG = 'http://www.w3.org/2000/svg';
const RECORTES = 2;
let serie = 0;

/**
 * SER vivo en la web (spec 067): el mismo motor sobre SVG. La app web no carga Skia (E-255: sin CanvasKit la pantalla queda en blanco). Los
 * trazos se cambian directo en el documento, sin volver a dibujar React en cada cuadro.
 */
export function SerVivo({ gesto, size, navidad, activo, alDibujar }: PropsDeSerVivo) {
  const caja = useRef<View>(null);
  const ser = useRef<EstadoDeSer | null>(null);
  const pedido = useRef(gesto);
  const avisar = useRef(alDibujar);
  useEffect(() => {
    pedido.current = gesto;
    avisar.current = alDibujar;
  }, [gesto, alDibujar]);

  useEffect(() => {
    const nodo = caja.current as unknown as HTMLElement | null;
    if (!activo || !nodo) return;
    const id = `ser${++serie}`;
    const crear = (tipo: string, padre: Element) => padre.appendChild(document.createElementNS(SVG, tipo));
    const svg = crear('svg', nodo);
    svg.setAttribute('viewBox', `${ORIGEN.x} ${ORIGEN.y} ${LADO_DEL_DIBUJO} ${LADO_DEL_DIBUJO}`);
    svg.setAttribute('style', 'display:block;width:100%;height:100%;overflow:visible');
    const recortes = Array.from({ length: RECORTES }, (_, i) => {
      const c = crear('clipPath', svg);
      c.setAttribute('id', `${id}-${i}`);
      return crear('path', c);
    });
    const trazos: Element[] = [];
    let antes = 0;
    let cuadro = 0;
    const pintar = (ahora: number) => {
      const primero = antes === 0;
      const e = (ser.current ??= crearSer(pedido.current, 1 + Math.floor(Math.random() * 1e6)));
      if (e.gesto !== pedido.current) pedirGesto(e, pedido.current);
      avanzarSer(e, primero ? 0 : (ahora - antes) / 1000);
      antes = ahora;
      const figuras = dibujarSer(e, navidad);
      let dentro = -1;
      let ultimo: unknown;
      figuras.forEach((f, i) => {
        const p = (trazos[i] ??= crear('path', svg));
        p.setAttribute('d', trazoASvg(f.trazo));
        p.setAttribute('fill', f.borde ? 'none' : PALETA[f.color]);
        p.setAttribute('stroke', f.borde ? PALETA[f.color] : 'none');
        p.setAttribute('stroke-width', String(f.borde ?? 0));
        p.setAttribute('stroke-linecap', 'round');
        p.setAttribute('stroke-linejoin', 'round');
        if (f.dentro && f.dentro !== ultimo) recortes[++dentro].setAttribute('d', trazoASvg(f.dentro));
        ultimo = f.dentro;
        if (f.dentro) p.setAttribute('clip-path', `url(#${id}-${dentro})`);
        else p.removeAttribute('clip-path');
      });
      trazos.splice(figuras.length).forEach(t => t.remove());
      if (primero) avisar.current();
      cuadro = requestAnimationFrame(pintar);
    };
    cuadro = requestAnimationFrame(pintar);
    return () => {
      cancelAnimationFrame(cuadro);
      svg.remove();
    };
  }, [activo, navidad]);

  return <View ref={caja} testID="ser-vivo" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size }} />;
}
