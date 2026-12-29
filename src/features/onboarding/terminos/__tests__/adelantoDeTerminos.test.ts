/** Los términos se piden junto con la sesión (29/12): se usan una vez, solo para la cuenta que se confirmó. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockLeer = jest.fn(async () => null);
jest.mock('../api/terminosApi', () => ({ leerMisTerminos: () => mockLeer() }));

import { adelantarMisTerminos, confirmarElAdelanto, olvidarElAdelanto, tomarElAdelanto } from '../utils/adelantoDeTerminos';

beforeEach(() => {
  jest.useFakeTimers();
  mockLeer.mockClear();
  olvidarElAdelanto();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('el adelanto de los términos', () => {
  it('se toma una sola vez y ahorra el segundo pedido', () => {
    adelantarMisTerminos();
    confirmarElAdelanto('ana');
    expect(tomarElAdelanto('ana')).not.toBeNull();
    expect(tomarElAdelanto('ana')).toBeNull();
    expect(mockLeer).toHaveBeenCalledTimes(1);
  });

  it('nunca es para otra cuenta, ni para una sesión que no se confirmó', () => {
    adelantarMisTerminos();
    expect(tomarElAdelanto('ana')).toBeNull();
    adelantarMisTerminos();
    confirmarElAdelanto('ana');
    expect(tomarElAdelanto('luis')).toBeNull();
    expect(tomarElAdelanto('ana')).toBeNull();
  });

  it('vence, y se olvida si la sesión no se abrió', () => {
    adelantarMisTerminos();
    confirmarElAdelanto('ana');
    jest.advanceTimersByTime(20_001);
    expect(tomarElAdelanto('ana')).toBeNull();
    adelantarMisTerminos();
    olvidarElAdelanto();
    confirmarElAdelanto('ana');
    expect(tomarElAdelanto('ana')).toBeNull();
  });
});
