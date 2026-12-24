/**
 * Yo → Alarmas, directa (2026-12-24, pedido del dueño: «mucho texto»): una fila por alarma con su interruptor; las acciones se abren al tocarlas y los
 * tonos van en una lista sin explicaciones. Contra el código anterior falla: todo estaba abierto y cada bloque traía su párrafo.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { Platform } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../../../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../../../theme/tokens')>('../../../../theme/tokens');
  return { useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }) };
});
jest.mock('../../../../components/Icon', () => ({ ...(jest.requireActual('../../../../components/Icon') as object), Icon: () => null }));
jest.mock('../../../habits/components/HoraPickerModal', () => ({ HoraPickerModal: () => null }));
jest.mock('../../../objetivos/components/RecordatorioDeAcciones', () => ({ RecordatorioDeAcciones: () => 'LAS ACCIONES' }));
jest.mock('../../alarmaExactaNativa', () => ({ ...(jest.requireActual('../../alarmaExactaNativa') as object), estadoDeAlarmaExacta: () => 'concedido' }));
jest.mock('../../alarmaDeDespertar', () => ({ alarmaPuestaEnEsteTelefono: async () => true, cambiarAlarmaDeDespertar: async () => true }));
jest.mock('../../../habits/api/habitsApi', () => ({
  obtenerCatalogo: async () => [{ id: 'd', title: 'DESPERTAR', systemKey: 'WAKE_UP', locked: false }],
  obtenerPreferencias: async () => [{ habitId: 'd', title: 'DESPERTAR', triggerTime: '06:00:00', limitTime: null, reminderEnabled: true, reminderMinutesBefore: 0, weekdays: [] }],
}));

import { SeccionAlarmas } from '../SeccionAlarmas';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: ReactTestRenderer;
const textos = () =>
  raiz.root.findAll(n => (n.type as unknown) === 'Text').map(n => React.Children.toArray(n.props.children).filter(h => typeof h === 'string').join('')).filter(Boolean);
const tocar = (etiqueta: RegExp) => {
  const [nodo] = raiz.root.findAll(n => etiqueta.test(String(n.props.accessibilityLabel ?? '')) && typeof n.props.onPress === 'function');
  return act(async () => { nodo.props.onPress(); });
};

beforeEach(async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await act(async () => { raiz = TestRenderer.create(React.createElement(SeccionAlarmas, { userId: 'u' })); });
});
afterEach(() => {
  act(() => raiz.unmount());
  jest.restoreAllMocks();
});

describe('Yo → Alarmas', () => {
  it('una fila por alarma, con la hora de despertar a la vista, y ningún párrafo', () => {
    const t = textos();
    expect(t).toEqual(expect.arrayContaining(['Despertar', '06:00', 'Eventos a los que vas', 'Acciones de tus objetivos', 'Que suenen siempre', 'Tono', 'Nuevo día']));
    expect(t.filter(x => x.split(' ').length > 9)).toEqual([]);
    expect(t.join(' ')).not.toMatch(/Probar el sonido|hora exacta|Para relajar|Toca ▶/);
  });

  it('las acciones están plegadas y se abren y se cierran con su fila', async () => {
    const abiertas = () => JSON.stringify(raiz.toJSON()).includes('LAS ACCIONES');
    expect(abiertas()).toBe(false);
    await tocar(/^Acciones de tus objetivos, ver/);
    expect(abiertas()).toBe(true);
    await tocar(/^Acciones de tus objetivos, ocultar/);
    expect(abiertas()).toBe(false);
  });
});
