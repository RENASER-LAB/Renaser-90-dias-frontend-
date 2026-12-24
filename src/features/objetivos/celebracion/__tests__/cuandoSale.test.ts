/** Cuándo sale cada celebración: el final una vez por programa; la de la semana solo al cerrarla, con la hoja ya cerrada. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@react-navigation/native', () => {
  const R = jest.requireActual<typeof import('react')>('react');
  return { useFocusEffect: (f: () => void) => R.useEffect(f, [f]) };
});
let mockPerfil: Record<string, unknown>;
const mockMiPerfil = jest.fn(async () => mockPerfil);
jest.mock('../../../auth/api/authApi', () => ({ miPerfil: () => mockMiPerfil() }));
jest.mock('../../../ochenta-veinte/api/ochentaVeinteApi', () => ({
  obtenerOchentaVeinteDeLaPersona: async () => ({ numero: 3, cifras: { porEje: [{ eje: 'CUERPO', cumplidas: 3, planificadas: 5 }] } }),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCelebracionDelFinal } from '../hooks/useCelebracionDelFinal';
import { useCelebracionDeSemana } from '../hooks/useCelebracionDeSemana';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const perfil = (completadoEn: string | null) => ({
  id: 'u1', email: 'a@b.c', role: 'TRAINEE', status: 'ACTIVE', fullName: 'Camila', avatarUrl: null, department: null,
  traineeProfile: { isProgramCompleted: completadoEn !== null, programCompletedAt: completadoEn, postProgramDay: 0 },
});
const haceDias = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();
const entrada = {
  userId: 'u1', nombre: 'Camila', ejes: ['CUERPO'] as const, rocas: [], rocasListas: true, accionesDeHoy: { leidas: true, rocas: [] },
  resumen: { inscrito: true, diaPrograma: 90, duracionDias: 90, rachaMaxima: 3, puntosLiga: 10 } as never,
};

let valor: ReturnType<typeof useCelebracionDelFinal>;
let raiz: ReactTestRenderer | null = null;
async function montar(props = entrada) {
  const Sonda = () => {
    valor = useCelebracionDelFinal(props);
    return null;
  };
  await act(async () => {
    raiz = TestRenderer.create(React.createElement(Sonda));
  });
  await act(async () => undefined);
}

beforeEach(async () => {
  await AsyncStorage.clear();
  mockMiPerfil.mockClear();
  mockPerfil = perfil(haceDias(2));
});
afterEach(() => act(() => raiz?.unmount()));

// spec 058 FR-028
describe('el final del programa', () => {
  it('a quien terminó hace más de una semana no le sale sola, pero la puede abrir', async () => {
    mockPerfil = perfil(haceDias(17));
    await montar();
    expect(valor.contenido).toBeNull();
    expect(valor.terminado).toBe(true);
    act(() => valor.abrir());
    expect(valor.contenido?.ceja).toBe('Día 90 de 90');
  });

  it('sale una sola vez por programa y se puede volver a ver', async () => {
    await montar();
    expect(valor.contenido?.ceja).toBe('Día 90 de 90');
    act(() => raiz?.unmount());
    await montar();
    expect(valor.contenido).toBeNull();
    expect(valor.terminado).toBe(true);
    act(() => valor.abrir());
    expect(valor.contenido).not.toBeNull();
  });

  it('un programa nuevo (otra fecha de graduación) vuelve a salir', async () => {
    await montar();
    act(() => raiz?.unmount());
    mockPerfil = perfil(haceDias(1));
    await montar();
    expect(valor.contenido).not.toBeNull();
  });

  it('antes del último día ni se pregunta; sin graduación no sale', async () => {
    await montar({ ...entrada, resumen: { inscrito: true, diaPrograma: 89, duracionDias: 90 } as never });
    expect(mockMiPerfil).not.toHaveBeenCalled();
    expect(valor.contenido).toBeNull();
    act(() => raiz?.unmount());
    mockPerfil = perfil(null);
    await montar();
    expect(valor.contenido).toBeNull();
    expect(valor.terminado).toBe(false);
  });
});

// spec 058 FR-029
describe('el cierre de semana', () => {
  it('no sale hasta que la hoja se cerró, y entonces trae las acciones que contó el servidor', async () => {
    let semana!: ReturnType<typeof useCelebracionDeSemana>;
    const Sonda = () => {
      semana = useCelebracionDeSemana();
      return null;
    };
    await act(async () => { raiz = TestRenderer.create(React.createElement(Sonda)); });
    await act(() => semana.alCerrarseLaHoja());
    expect(semana.contenido).toBeNull();
    act(() => semana.preparar({ numeroSemana: 3, ejes: ['CUERPO'], nota: 6, correccion: 'Empezar antes' }));
    expect(semana.contenido).toBeNull();
    await act(() => semana.alCerrarseLaHoja());
    expect(semana.contenido?.linea).toBe('Cumpliste 3 de 5. La próxima: empezar antes.');
    act(() => semana.cerrar());
    await act(() => semana.alCerrarseLaHoja());
    expect(semana.contenido).toBeNull();
  });
});
