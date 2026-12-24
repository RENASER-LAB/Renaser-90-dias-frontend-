import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { DesbloqueoHabitoApi, PreferenciaHabitoApi } from '../../types/habits.types';

/** Issue #335: un hábito en pausa seguía sonando. Pausar solo escribía en el servidor y la puesta al día volvía a dejar puestas sus alarmas. */
const mockPlan = jest.fn<() => Promise<{ enabled: boolean; items: DesbloqueoHabitoApi[] }>>();
const mockCancelar = jest.fn(async () => undefined);
const mockCumplir = jest.fn(async () => undefined);
const mockQuitarNota = jest.fn(async () => undefined);
jest.mock('../../api/habitsApi', () => ({ obtenerPlanDesbloqueos: () => mockPlan() }));
jest.mock('../recordatoriosDeHabito', () => ({ cancelar: (...a: unknown[]) => (mockCancelar as (...x: unknown[]) => unknown)(...a) }));
jest.mock('../repeticiones', () => ({ alCumplirElHabito: (...a: unknown[]) => (mockCumplir as (...x: unknown[]) => unknown)(...a) }));
jest.mock('../cumplidoDeHoy', () => ({ quitarNotaDeCumplido: (...a: unknown[]) => (mockQuitarNota as (...x: unknown[]) => unknown)(...a) }));

import { callarPorLaPausa, habitosQueNoSuenanPorLaPausa, sinLosQueEstanEnPausa, soltarLaPausa } from '../alarmasDeLaPausa';

const HOY = '2026-12-21';
const pausa = (habitId: string, paused: boolean, pausedUntil: string | null): DesbloqueoHabitoApi => ({ habitId, unlockDay: 1, chosenAt: null, paused, pausedUntil });
const PREFS = ['leer', 'correr', 'nadar', 'meditar'].map(habitId => ({ habitId })) as PreferenciaHabitoApi[];

beforeEach(() => {
  jest.clearAllMocks();
});

describe('qué hábitos no suenan por la pausa', () => {
  it('los que están en pausa más allá de hoy; el de «Solo hoy» sí, porque mañana tiene que sonar', () => {
    const plan = [pausa('leer', true, null), pausa('correr', true, '2026-12-25'), pausa('nadar', true, HOY), pausa('meditar', false, null)];
    expect([...habitosQueNoSuenanPorLaPausa(plan, HOY)]).toEqual(['leer', 'correr']);
  });

  it('una pausa ya vencida no cuenta', () => {
    expect(habitosQueNoSuenanPorLaPausa([pausa('leer', true, '2026-12-20')], HOY).size).toBe(0);
  });

  it('la puesta al día no los recibe: así retira sus alarmas en vez de volver a ponerlas', async () => {
    mockPlan.mockResolvedValue({ enabled: true, items: [pausa('leer', true, null)] });
    expect((await sinLosQueEstanEnPausa(PREFS, HOY)).map(p => p.habitId)).toEqual(['correr', 'nadar', 'meditar']);
  });

  it('si no se pudo leer la pausa se quedan todos: mejor un aviso de más que uno de menos', async () => {
    mockPlan.mockRejectedValue(new Error('sin red'));
    expect(await sinLosQueEstanEnPausa(PREFS, HOY)).toBe(PREFS);
  });
});

describe('pausar y reactivar', () => {
  it('«Hasta que yo lo reactive» cancela sus alarmas', async () => {
    await callarPorLaPausa('ana', 'leer', false);
    expect(mockCancelar).toHaveBeenCalledWith('ana', 'leer');
    expect(mockCumplir).not.toHaveBeenCalled();
  });

  it('«Solo hoy» las calla como si lo hubiera cumplido: mañana suenan aunque la app no se abra', async () => {
    await callarPorLaPausa('ana', 'leer', true);
    expect(mockCumplir).toHaveBeenCalledWith('ana', 'leer');
    expect(mockCancelar).not.toHaveBeenCalled();
  });

  it('un fallo del teléfono no se nota: la pausa ya quedó guardada', async () => {
    mockCancelar.mockRejectedValueOnce(new Error('sin módulo') as never);
    await expect(callarPorLaPausa('ana', 'leer', false)).resolves.toBeUndefined();
  });

  it('reactivar suelta la marca de «hoy no suena»', async () => {
    await soltarLaPausa('ana', 'leer');
    expect(mockQuitarNota).toHaveBeenCalledWith('ana', 'leer');
  });
});
