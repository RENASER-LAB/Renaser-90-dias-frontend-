import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space }) };
});
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('@react-navigation/native', () => ({ NavigationContext: jest.requireActual<typeof import('react')>('react').createContext(undefined), useIsFocused: () => true }));
jest.mock('../../../plataforma/estado/useFuncionalidad', () => ({ useFuncionalidad: () => ({ prendida: true, disponible: true }) }));
jest.mock('../../../../utils/tacto', () => ({ tacto: { seleccion: () => undefined, mantener: () => undefined } }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SafeAreaView: View };
});

import { alPedirAbrirSer } from '../../../renasia/state/serEnLaCabecera';
import { semanaDeHoy } from '../../utils/semanaDeHoy';
import { BienvenidaDeHoy } from '../BienvenidaDeHoy';
import { BloqueDeVoz } from '../BloqueDeVoz';
import { CabeceraDeHoy } from '../CabeceraDeHoy';
import { DeslizarParaEmpezar } from '../DeslizarParaEmpezar';
import { TiraDeLaSemana } from '../TiraDeLaSemana';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: ReactTestRenderer | null = null;
const montar = (nodo: React.ReactElement) => act(() => void (raiz = TestRenderer.create(nodo)));
const textos = () =>
  raiz!.root
    .findAll(x => (x.type as unknown) === 'Text')
    .map(x => React.Children.toArray(x.props.children).filter(h => typeof h === 'string' || typeof h === 'number').join(''))
    .join(' | ');
const boton = (etiqueta: string | RegExp): ReactTestInstance =>
  raiz!.root.findAll(
    x =>
      x.props.accessibilityRole === 'button' &&
      typeof x.props.onPress === 'function' &&
      (typeof etiqueta === 'string' ? x.props.accessibilityLabel === etiqueta : etiqueta.test(String(x.props.accessibilityLabel))),
  )[0];
const aureo = () => raiz!.root.findAll(x => x.props.testID === 'aureo' && typeof x.type !== 'string');
const aureoProps = () => raiz!.root.findAll(x => typeof x.type === 'function' && x.props.gesto !== undefined && x.props.size !== undefined)[0].props;

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  jest.useRealTimers();
});

// spec 063 FR-005
describe('la cabecera de Hoy', () => {
  const base = { fecha: 'Lunes, 14 de diciembre', cifra: '4/12', onAbrirHabitos: jest.fn(), fase: 'reposo' as const, animado: true, onTocarVoz: jest.fn() };

  it('Áureo, la fecha, los hábitos registrados sobre el total y el chat de SER', () => {
    const abrirSer = jest.fn();
    const quitar = alPedirAbrirSer(abrirSer);
    montar(React.createElement(CabeceraDeHoy, base));
    expect(textos()).toContain('Hoy');
    expect(textos()).toContain('Lunes, 14 de diciembre');
    expect(textos()).toMatch(/4 \| \/12/);
    act(() => boton('Hábitos de hoy, 4 de 12. Abrir Entrenar').props.onPress());
    expect(base.onAbrirHabitos).toHaveBeenCalled();
    act(() => boton(/^Hablar con SER/).props.onPress());
    expect(abrirSer).toHaveBeenCalled();
    quitar();
    expect(aureo().length).toBeGreaterThan(0);
  });

  it('sin día de programa no inventa una cifra', () => {
    montar(React.createElement(CabeceraDeHoy, { ...base, cifra: null }));
    expect(boton(/^Hábitos de hoy/)).toBeUndefined();
  });

  // spec 063 FR-003
  it('Áureo saluda al entrar y queda quieto; tocarlo saluda una vuelta, y con la voz activa hace lo del orbe', () => {
    jest.useFakeTimers();
    const onTocarVoz = jest.fn();
    montar(React.createElement(CabeceraDeHoy, { ...base, onTocarVoz }));
    expect(aureoProps()).toMatchObject({ gesto: 'saluda', quieto: false, size: 69 });
    act(() => jest.advanceTimersByTime(4000));
    expect(aureoProps()).toMatchObject({ gesto: 'reposo', quieto: true });
    act(() => boton('Saludar a Áureo').props.onPress());
    expect(aureoProps()).toMatchObject({ gesto: 'saluda', quieto: false });
    expect(onTocarVoz).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(4000));
    expect(aureoProps()).toMatchObject({ gesto: 'reposo', quieto: true });
    act(() => raiz!.update(React.createElement(CabeceraDeHoy, { ...base, onTocarVoz, fase: 'escuchando' })));
    expect(aureoProps()).toMatchObject({ gesto: 'escucha', quieto: false });
    act(() => boton('Terminé de hablar').props.onPress());
    expect(onTocarVoz).toHaveBeenCalled();
  });
});

// spec 063 FR-006
describe('la tira de la semana', () => {
  it('siete días tocables que llevan a Entrenar; hoy y el día completo se distinguen por forma y no solo por color', () => {
    const onElegir = jest.fn();
    const semana = semanaDeHoy(new Date(2026, 11, 16), [{ fecha: '2026-12-14', estado: 'MEDIDO', porcentaje: 100 }]);
    montar(React.createElement(TiraDeLaSemana, { semana, onElegir }));
    const nombres = raiz!.root.findAll(x => typeof x.props.name === 'string' && typeof x.props.size === 'number').map(x => x.props.name);
    expect(raiz!.root.findAll(n => n.props.testID === 'llama-de-hoy').length).toBeGreaterThan(0);
    expect(nombres).toContain('check');
    act(() => boton(/^Lunes, 14 de diciembre, todo cumplido/).props.onPress());
    expect(onElegir).toHaveBeenCalledWith('2026-12-14');
    expect(boton(/^Miércoles, 16 de diciembre, hoy/)).toBeDefined();
  });
});

// spec 063 FR-009
describe('lo que la voz de SER muestra', () => {
  const voz = {
    fase: 'reposo' as const, disponible: true, loQueDijiste: '', respuesta: '', error: null, aviso: null, terminar: undefined,
    propuestas: [], pedidosDeFoto: [],
  };
  const chat = { prendida: true, disponible: true, aviso: null };
  const montarVoz = (extra: object, chatDeSer: object = chat, props: object = {}) =>
    montar(React.createElement(BloqueDeVoz, { voz: { ...voz, ...extra } as never, chatDeSer: chatDeSer as never, onTocar: jest.fn(), onVerEnElChat: jest.fn(), ...props }));

  it('sin nada que decir no ocupa lugar', () => {
    montarVoz({});
    expect(raiz!.toJSON()).toBeNull();
  });

  it('lo que dijiste, la respuesta, el aviso, el error y «Ver en el chat»', () => {
    const onVerEnElChat = jest.fn();
    montarVoz({ loQueDijiste: 'hola', respuesta: '**Buen** día', aviso: 'Te queda un minuto', error: 'No se oyó' }, chat, { onVerEnElChat });
    for (const t of ['hola', 'Buen día', 'Te queda un minuto', 'No se oyó', 'Ver en el chat']) expect(textos()).toContain(t);
    const enlace = raiz!.root.findAll(x => x.props.accessibilityRole === 'button' && typeof x.props.onPress === 'function' && x.props.hitSlop === 8)[0];
    act(() => enlace.props.onPress());
    expect(onVerEnElChat).toHaveBeenCalled();
  });

  it('con la conversación abierta dice la fase, se toca como el orbe y se puede terminar', () => {
    const terminar = jest.fn();
    const onTocar = jest.fn();
    montarVoz({ fase: 'escuchando', terminar }, chat, { onTocar });
    expect(textos()).toContain('Te escucho… toca cuando termines');
    act(() => boton('Terminé de hablar').props.onPress());
    expect(onTocar).toHaveBeenCalled();
    act(() => boton('Terminar conversación').props.onPress());
    expect(terminar).toHaveBeenCalled();
  });
});

// spec 063 FR-004
describe('la pantalla de Bienvenida', () => {
  const base = { diaPrograma: 12, fechaDeHoy: '2026-12-14', fase: 'reposo' as const, voz: { apagado: false, onTocar: jest.fn() }, bloqueDeVoz: null };

  it('fecha, hora, Áureo, la frase del día, «Hablar con SER» y «Desliza para empezar», que también se toca', () => {
    const onCerrar = jest.fn();
    montar(React.createElement(BienvenidaDeHoy, { ...base, onCerrar }));
    expect(textos()).toMatch(/\d{1,2} de \w+/);
    expect(textos()).toMatch(/\d{1,2}:\d{2}/);
    expect(textos()).toContain('Desliza para empezar');
    expect(aureo().length).toBeGreaterThan(0);
    act(() => boton('Hablar con SER').props.onPress());
    expect(base.voz.onTocar).toHaveBeenCalled();
    act(() => boton('Desliza para empezar').props.onPress());
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  // spec 063 FR-017
  it('el deslizador mide al menos 48 y no empieza dos veces', () => {
    const onEmpezar = jest.fn();
    montar(React.createElement(DeslizarParaEmpezar, { onEmpezar }));
    const riel = boton('Desliza para empezar');
    expect(StyleSheet.flatten(riel.props.style).minHeight).toBeGreaterThanOrEqual(48);
    act(() => {
      riel.props.onPress();
      riel.props.onPress();
    });
    expect(onEmpezar).toHaveBeenCalledTimes(1);
  });
});

describe('la cabecera de Hoy celebra lo que se cumple', () => {
  const base = { fecha: 'Lunes', cifra: '4/12', onAbrirHabitos: jest.fn(), fase: 'reposo' as const, animado: true, onTocarVoz: jest.fn(), accionesCumplidas: null as number | null };

  it('al subir los hábitos o las acciones de hoy; la primera lectura no cuenta', () => {
    jest.useFakeTimers();
    montar(React.createElement(CabeceraDeHoy, { ...base, cifra: null }));
    act(() => jest.advanceTimersByTime(4000));
    const poner = (extra: object) => act(() => raiz!.update(React.createElement(CabeceraDeHoy, { ...base, ...extra })));
    poner({ cifra: '4/12', accionesCumplidas: 1 });
    expect(aureoProps().gesto).toBe('reposo');
    poner({ cifra: '5/12', accionesCumplidas: 1 });
    expect(aureoProps()).toMatchObject({ gesto: 'celebra', quieto: false });
    act(() => jest.advanceTimersByTime(4000));
    poner({ cifra: '5/12', accionesCumplidas: 2 });
    expect(aureoProps().gesto).toBe('celebra');
  });
});
