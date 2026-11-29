/**
 * #284: en la web una foto llega sin `tomadaEn`; `sellarRocaDiaria` corta antes de la red con un texto útil y la hoja de
 * evidencia mostraba el genérico porque solo leía el texto de los `ApiError`.
 */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockSolicitarUrl = jest.fn();
const mockRegistrar = jest.fn();
jest.mock('../../../objetivos/api/objetivosApi', () => ({
  registrarEvidenciaRoca: (...a: unknown[]) => mockRegistrar(...a),
  solicitarUrlSubidaEvidenciaRoca: (...a: unknown[]) => mockSolicitarUrl(...a),
}));
jest.mock('../../api/evidenciaHabitoApi', () => ({
  ALMACENAMIENTO_SIN_CONFIGURAR: 'x',
  almacenamientoSinConfigurar: () => false,
  subirArchivoAS3: jest.fn(),
}));
jest.mock('../../../objetivos/notificaciones/repeticionesDeAcciones', () => ({ atenderLaAccion: jest.fn(async () => undefined) }));
jest.mock('../../../objetivos/notificaciones/recordatoriosDeAcciones', () => ({ cancelarElAvisoDeLaAccion: jest.fn(async () => undefined) }));

import { ApiError } from '../../../../services/http/apiClient';
import { sellarRocaDiaria } from '../../../objetivos/utils/sellarRocaDiaria';
import { RechazoParaMostrar } from '../destinoDeFoto';
import { FALLO_GENERICO_DE_EVIDENCIA, mensajeDelFalloDeEvidencia } from '../mensajeDelFalloDeEvidencia';

const fotoSinFecha = { uri: 'blob:x', mimeType: 'image/jpeg', tipo: 'FOTO' as const, tomadaEn: null };

describe('el motivo real llega a la hoja de evidencia (#284)', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('una foto sin fecha de toma: sellarRocaDiaria rechaza con su motivo, sin salir a la red, y la hoja lo muestra', async () => {
    const error = await sellarRocaDiaria('r1', { archivo: fotoSinFecha, texto: '' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RechazoParaMostrar);
    expect(mockSolicitarUrl).not.toHaveBeenCalled();
    expect(mockRegistrar).not.toHaveBeenCalled();
    const texto = mensajeDelFalloDeEvidencia(error);
    expect(texto).toMatch(/no guarda la fecha en que fue tomada/);
    expect(texto).not.toBe(FALLO_GENERICO_DE_EVIDENCIA);
  });

  it('un ApiError se ve igual que antes (mensajeDeError)', () => {
    const e = new ApiError(409, 'No puedes entregar esta acción todavía');
    expect(mensajeDelFalloDeEvidencia(e)).toBe('No puedes entregar esta acción todavía');
  });

  it('un Error técnico cualquiera sigue siendo el genérico', () => {
    expect(mensajeDelFalloDeEvidencia(new Error('TypeError: x is undefined at foo.ts:12'))).toBe(FALLO_GENERICO_DE_EVIDENCIA);
    expect(mensajeDelFalloDeEvidencia('algo raro')).toBe(FALLO_GENERICO_DE_EVIDENCIA);
  });

  it('una foto CON fecha de toma sí sigue a la red', async () => {
    mockSolicitarUrl.mockResolvedValue({ uploadUrl: 'https://s3/x', bucket: 'b', ruta: 'r' } as never);
    mockRegistrar.mockResolvedValue({ puntosOtorgados: 5 } as never);
    const puntos = await sellarRocaDiaria('r1', { archivo: { ...fotoSinFecha, tomadaEn: '2026-11-28T14:00:00.000Z' }, texto: '' });
    expect(puntos).toBe(5);
  });
});
