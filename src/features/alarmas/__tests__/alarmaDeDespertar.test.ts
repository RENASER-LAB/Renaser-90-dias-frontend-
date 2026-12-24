import { beforeEach, describe, expect, it, jest } from '@jest/globals';

/**
 * Yo → Alarmas → Despertar escribe el mismo dato que la lista de Entrenar (2026-12-21). Con el horario general gastaba un cambio de la semana y no tocaba
 * los días con aviso propio: decía «Suena todos los días» y la siguiente puesta al día la callaba.
 */
const orden: string[] = [];
const mockFijar = jest.fn(async (..._a: unknown[]) => { orden.push('servidor'); });
const mockCambiarHorario = jest.fn();
const mockPermiso = jest.fn<() => Promise<boolean>>();
const mockProgramar = jest.fn(async (..._a: unknown[]) => true);
const mockPuestas = jest.fn<() => Promise<Map<string, string[]>>>();
const mockReprogramar = jest.fn<(...a: unknown[]) => Promise<{ preferencias: unknown[] | null; alarmas: boolean | null }>>();
jest.mock('../../habits/api/habitsApi', () => ({
  fijarAvisoDelHabito: (...a: unknown[]) => mockFijar(...a),
  cambiarHorario: (...a: unknown[]) => mockCambiarHorario(...a),
}));
jest.mock('../../habits/notificaciones/recordatoriosDeHabito', () => ({
  pedirPermiso: () => mockPermiso(),
  programar: (...a: unknown[]) => mockProgramar(...a),
  recordatoriosPorHabito: () => mockPuestas(),
}));
jest.mock('../../training/utils/reprogramarLasAlarmas', () => ({
  reprogramarLasAlarmasConElServidor: (...a: unknown[]) => { orden.push('teléfono'); return mockReprogramar(...a); },
}));

import { cambiarAlarmaDeDespertar } from '../alarmaDeDespertar';

const DESPERTAR = { habitoId: 'h-despertar', titulo: 'Despertar', hora: '06:00' };

beforeEach(() => {
  jest.clearAllMocks();
  orden.length = 0;
  mockPermiso.mockResolvedValue(true);
  mockPuestas.mockResolvedValue(new Map([['h-despertar', ['id-1']]]));
  mockReprogramar.mockResolvedValue({ preferencias: [], alarmas: true });
});

describe('prender y apagar la alarma de Despertar', () => {
  it('prender guarda «A la hora» para todos los días, sin mandar la hora, y rehace la alarma como la dice el servidor', async () => {
    expect(await cambiarAlarmaDeDespertar('ana', DESPERTAR, true)).toBe(true);
    expect(mockFijar).toHaveBeenCalledWith('h-despertar', [0], true);
    expect(mockCambiarHorario).not.toHaveBeenCalled();
    expect(mockReprogramar).toHaveBeenCalledWith('ana', { habitoId: 'h-despertar' });
    expect(orden).toEqual(['servidor', 'teléfono']);
  });

  it('apagar la calla todos los días, también los que tenían un aviso propio, y no pide permisos', async () => {
    mockPuestas.mockResolvedValue(new Map());
    expect(await cambiarAlarmaDeDespertar('ana', DESPERTAR, false)).toBe(false);
    expect(mockFijar).toHaveBeenCalledWith('h-despertar', [], true);
    expect(mockPermiso).not.toHaveBeenCalled();
    expect(mockReprogramar).toHaveBeenCalledTimes(1);
  });

  it('sin permiso de avisos queda guardada y dice que no va a sonar en este teléfono', async () => {
    mockPermiso.mockResolvedValue(false);
    expect(await cambiarAlarmaDeDespertar('ana', DESPERTAR, true)).toBe(false);
    expect(mockFijar).toHaveBeenCalledTimes(1);
  });

  it('si después no se pudo releer, pone la alarma con lo que ya se sabe', async () => {
    mockReprogramar.mockResolvedValue({ preferencias: null, alarmas: null });
    await cambiarAlarmaDeDespertar('ana', DESPERTAR, true);
    expect(mockProgramar).toHaveBeenCalledWith('ana', 'h-despertar', 'Despertar', '06:00', [0]);
  });

  it('si el servidor lo rechaza no toca el teléfono y el error llega a la pantalla', async () => {
    mockFijar.mockRejectedValueOnce(new Error('sin respuesta') as never);
    await expect(cambiarAlarmaDeDespertar('ana', DESPERTAR, true)).rejects.toThrow('sin respuesta');
    expect(mockReprogramar).not.toHaveBeenCalled();
  });
});
