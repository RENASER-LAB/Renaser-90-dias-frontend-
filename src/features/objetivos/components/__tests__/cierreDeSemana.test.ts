/** «Cierre de semana»: las respuestas de un toque solo escriben el campo; las tres siguen siendo obligatorias y viaja lo de siempre. */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
jest.mock('../../../../utils/tacto', () => ({ tacto: { seleccion: jest.fn(), logro: jest.fn(), error: jest.fn() } }));
type PropsDeHoja = { visible?: boolean; children?: React.ReactNode; pie?: React.ReactNode };
jest.mock('../../../../components/hojaDesdeAbajo/HojaDesdeAbajo', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const R = jest.requireActual<typeof import('react')>('react');
  return { HojaDesdeAbajo: (p: PropsDeHoja) => (p.visible ? R.createElement(View, null, p.children, p.pie) : null) };
});

import { RevisionSemanalModal } from '../RevisionSemanalModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const onGuardar = jest.fn();
let raiz: ReactTestRenderer | null = null;
function montar() {
  act(() => {
    raiz = TestRenderer.create(
      React.createElement(RevisionSemanalModal, {
        visible: true, eje: 'CUERPO', guardando: false, onGuardar, onCerrar: jest.fn(),
        roca: { id: 's1', titulo: 'Moverme', autoevaluacionInicio: null, autoevaluacionFin: null, bloqueoPrincipal: null, correccion: null } as never,
      }),
    );
  });
}
const nodo = (etiqueta: string) => raiz!.root.findAll(n => n.props.accessibilityLabel === etiqueta && typeof n.props.onPress === 'function')[0];
const tocar = (etiqueta: string) => act(() => nodo(etiqueta).props.onPress());
const boton = () => raiz!.root.findAll(n => n.props.label === 'Cerrar mi semana')[0];
const campo = (etiqueta: string) => raiz!.root.findAll(n => (n.type as unknown) === 'TextInput' && n.props.accessibilityLabel === etiqueta)[0];

afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  onGuardar.mockReset();
});

// spec 058 FR-025
describe('RevisionSemanalModal', () => {
  it('no se puede cerrar hasta tener la nota, lo que frenó y lo que hará; viaja lo de siempre', () => {
    montar();
    expect(boton().props.disabled).toBe(true);
    tocar('7');
    tocar('Cansancio');
    expect(boton().props.disabled).toBe(true);
    act(() => campo('¿Qué harás la próxima semana?').props.onChangeText(' Salir antes '));
    expect(boton().props.disabled).toBe(false);
    act(() => boton().props.onPress());
    expect(onGuardar).toHaveBeenCalledWith({ autoevaluacionFin: 7, bloqueoPrincipal: 'Cansancio', correccion: 'Salir antes' });
  });

  it('una respuesta de un toque escribe el campo, y tocarla otra vez la borra', () => {
    montar();
    tocar('Tiempo');
    expect(campo('¿Qué te frenó?').props.value).toBe('Tiempo');
    tocar('Tiempo');
    expect(campo('¿Qué te frenó?').props.value).toBe('');
  });
});
