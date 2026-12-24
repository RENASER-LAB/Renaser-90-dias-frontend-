import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockApiFetch = jest.fn<(ruta: string) => Promise<unknown>>();
jest.mock('../../../../services/http/apiClient', () => ({
  ...jest.requireActual<Record<string, unknown>>('../../../../services/http/apiClient'),
  apiFetch: (ruta: string) => mockApiFetch(ruta),
}));

import { obtenerSemanaEnCurso } from '../objetivosApi';

beforeEach(() => {
  mockApiFetch.mockReset();
});

// spec 065 FR-010
describe('la semana en curso de quien terminó su programa', () => {
  // Pedía `/rocks/dashboard`, que no existe (404): la semana se quedaba en la última del programa y nadie se enteraba.
  it('se pide a la dirección que tiene el servidor (`DashboardRocasController`: GET /api/v1/rocks)', async () => {
    mockApiFetch.mockResolvedValueOnce({
      diaPrograma: 90, numeroSemana: 15, inicioSemana: '2026-12-21', finSemana: '2026-12-27', fechaInicioPrograma: '2026-09-16',
    });
    await expect(obtenerSemanaEnCurso()).resolves.toEqual({ numero: 15, inicio: '2026-12-21', fin: '2026-12-27', diaUno: '2026-09-16' });
    expect(mockApiFetch).toHaveBeenCalledWith('/api/v1/rocks');
  });
});
