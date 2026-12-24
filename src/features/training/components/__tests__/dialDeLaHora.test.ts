import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

/**
 * Arrastrar el punto del dial (rediseño de Entrenar, 2026-12-21). En Android, `locationX/Y` pasa a ser respecto de la vista que quede debajo del dedo: al
 * salirse del dial —el punto está a 12 px del borde— la hora saltaba (de las 12:00 a cerca de las 03:00 al tocar el nombre del hábito). Lo encontró la
 * revisión del cambio; se mide con `pageX/Y` desde donde estaba el dial al apoyar el dedo.
 */
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
jest.mock('../../../../utils/tacto', () => ({ tacto: { seleccion: () => undefined, logro: () => undefined, error: () => undefined } }));

import { DialDeLaHora } from '../DialDeLaHora';
import { centroDelPunto } from '../../utils/filaDeLaDimension';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LADO = 188;
/** Dónde está dibujado el dial en la pantalla. */
const ORIGEN = { x: 100, y: 240 };
let raiz: ReactTestRenderer | null = null;

function montar(minutos: number) {
  const alCambiar = jest.fn<(m: number) => void>();
  act(() => {
    raiz = TestRenderer.create(React.createElement(DialDeLaHora, { hora: Math.floor(minutos / 60), minuto: minutos % 60, lado: LADO, alCambiar }));
  });
  return alCambiar;
}

/** Un evento de toque: `enElDial` es el punto del dial y `locationX/Y`, lo que diga el sistema. */
function toque(enElDial: { x: number; y: number }, location: { x: number; y: number } = enElDial) {
  const pagina = { x: ORIGEN.x + enElDial.x, y: ORIGEN.y + enElDial.y };
  return {
    nativeEvent: { locationX: location.x, locationY: location.y, pageX: pagina.x, pageY: pagina.y, touches: [{}], changedTouches: [{}], timestamp: 1 },
    touchHistory: {
      numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: 1,
      touchBank: [{ touchActive: true, startPageX: pagina.x, startPageY: pagina.y, startTimeStamp: 1, currentPageX: pagina.x, currentPageY: pagina.y, currentTimeStamp: 1, previousPageX: pagina.x, previousPageY: pagina.y, previousTimeStamp: 0 }],
    },
  };
}
const zona = () => raiz!.root.findAll(n => typeof n.props.onStartShouldSetResponderCapture === 'function')[0].props;

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
});

describe('arrastrar el punto del dial', () => {
  it('cambia la hora según dónde está el dedo respecto del dial, diga lo que diga `locationX/Y`', () => {
    const alCambiar = montar(9 * 60);
    expect(zona().onStartShouldSetResponderCapture(toque(centroDelPunto(9 * 60, LADO)))).toBe(true);
    act(() => zona().onResponderGrant(toque(centroDelPunto(9 * 60, LADO))));
    // El dedo pasó por las 12:00 (abajo) y quedó sobre el nombre del hábito: el sistema mide desde esa otra vista.
    act(() => zona().onResponderMove(toque(centroDelPunto(12 * 60, LADO), { x: 60, y: 4 })));
    expect(alCambiar).toHaveBeenLastCalledWith(12 * 60);
  });

  it('tocar el dial lejos del punto no lo agarra: ahí se sigue desplazando la pantalla', () => {
    montar(9 * 60);
    expect(zona().onStartShouldSetResponderCapture(toque({ x: LADO / 2, y: LADO / 2 }))).toBe(false);
  });
});
