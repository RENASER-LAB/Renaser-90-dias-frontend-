/**
 * Issue #368: Entrenar dibujaba su lista 5 veces al abrirse para mostrar lo mismo que con 1. Se monta la pantalla de verdad, se suelta cada
 * respuesta por separado y se cuentan los dibujos de las filas:
 *
 * - una respuesta que no cambia nada (evidencia igual, eventos iguales, el audio de la Pastilla) NO vuelve a dibujar la lista;
 * - una que sí cambia algo (una foto nueva, un evento nuevo, movido o cancelado, la hora que avanza) la dibuja, y con lo nuevo.
 *
 * Si falla «no vuelve a dibujar»: algo que llega a `ListaDeHoy` (o al contexto de los pasos) se crea de nuevo en cada dibujo. Que conserve su
 * identidad cuando no cambió (`useFuncionEstable`, `useMemo`, `sinCambios.ts`). Si falla «sí dibuja»: la comparación está tapando un cambio real.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../theme/tokens')>('../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ setParams: () => undefined }),
  useRoute: () => ({ params: undefined }),
}));
jest.mock('../../navigation/navegacionRef', () => ({ irAPestana: () => true, navegacionRef: {} }));
jest.mock('../../navigation/barraAlDesplazar/BarraInferior', () => ({ useOcultarBarraAlDesplazar: () => ({}) }));
jest.mock('../../hooks/useMedicionDePantalla', () => ({ useMedicionDePantalla: () => undefined }));
jest.mock('../../features/auth/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1', role: 'TRAINEE' } }) }));
jest.mock('../../features/plataforma/estado/useFuncionalidad', () => ({
  useFuncionalidad: () => ({ disponible: true, prendida: true, aviso: null }),
  useAlVolverAPrenderse: () => undefined,
}));

/** Como el gancho de verdad: el mismo objeto mientras no se renombre nada. */
const mockSinTitulos = {};
jest.mock('../../features/programa/hooks/useArranqueDelPrograma', () => ({
  ...(jest.requireActual('../../features/programa/hooks/useArranqueDelPrograma') as object),
  useArranqueDelPrograma: () => ({ estado: 'ACTIVO' }),
}));
jest.mock('../../features/mentor/hooks/useProgramaPersonal', () => ({
  useProgramaPersonal: () => ({ puedeActivar: false, cargando: false, error: false, recargar: () => undefined }),
}));
jest.mock('../../features/habits/hooks/useRegistroConFoto', () => ({
  useRegistroConFoto: () => ({
    abierto: false,
    cerrar: () => undefined,
    modal: {},
    iniciar: async () => undefined,
    reanudarPendiente: async () => undefined,
  }),
}));
jest.mock('../../features/academy/hooks/useClaseDiaria', () => ({
  useClaseDiaria: () => ({ clase: null, cargando: false, error: null, enviando: false, errorEnvio: null, abrir: async () => null, limpiar: () => undefined, enviarResumen: async () => true }),
}));
jest.mock('../../features/habits/hooks/useRenombreDeHabito', () => ({
  useRenombreLocal: () => ({ titulos: mockSinTitulos, renombrar: async () => undefined, quitarRenombre: async () => undefined }),
}));

/** Los cuatro registros: cada uno es un doble que se deja ver en el árbol con su nombre. */
const doble = (nombre: string) => () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return React.createElement(View, { testID: `registro-${nombre}` });
};
jest.mock('../../features/habits/components/EvidenciaHabitoModal', () => ({ EvidenciaHabitoModal: doble('evidencia') }));
jest.mock('../../features/habits/components/RegistroConFotoModal', () => ({ RegistroConFotoModal: doble('camara') }));
jest.mock('../../features/spirit/components/PastillaRenacerModal', () => ({ PastillaRenacerModal: doble('pastilla') }));
jest.mock('../../features/academy/components/ClaseDiariaModal', () => ({ ClaseDiariaModal: doble('clase') }));
jest.mock('../../features/training/components/PracticasDeTraining', () => ({ PracticasDeTraining: () => null }));



const mockSuelta: Record<string, (v: unknown) => void> = {};
const mockEspera = (k: string) => new Promise(r => { mockSuelta[k] = r; });
const mockCuenta = { pantalla: 0, filas: 0 };
jest.mock('../../features/habits/categorias/hooks/useCategoriasDeHabito', () => {
  const estado = { clave: null, listo: true, formacion: null, delServidor: false, categorias: [], dimensiones: [], recargar: () => undefined };
  return { useCategoriasDeHabito: () => estado };
});
jest.mock('../../features/training/api/cargarEntrenamiento', () => ({ cargarEntrenamiento: () => mockEspera('lista'), cargarEvidenciasDeRocas: () => mockEspera('evidencia') }));
jest.mock('../../features/eventos/api/eventosApi', () => ({ ...(jest.requireActual('../../features/eventos/api/eventosApi') as object), listarEventos: () => mockEspera('eventos') }));
jest.mock('../../features/spirit/api/spiritApi', () => ({ ...(jest.requireActual('../../features/spirit/api/spiritApi') as object), obtenerEstadoEspiritu: () => mockEspera('audio') }));
jest.mock('../../services/http/apiClient', () => ({ ...(jest.requireActual('../../services/http/apiClient') as object), apiFetch: (r: string) => (r.startsWith('/api/v1/home') ? mockEspera('home') : new Promise(() => undefined)) }));
interface PropsDeLaFila { item: { clave: string; tipo: string; titulo: string; hora: string | null; habit?: { id: string; hasEvidence: boolean } }; ahoraMs: number; onAbrir: (item: unknown, modo: string) => void; onMarcar: (item: unknown) => void; onSubir: (item: unknown) => void }
/** Lo último que recibió cada fila. */
const mockFilas = new Map<string, PropsDeLaFila>();
jest.mock('../../features/training/components/FilaDelDia', () => {
  const { usePasosDeLaFila } = jest.requireActual<typeof import('../../features/pasos/components/PasosDeLaLista')>('../../features/pasos/components/PasosDeLaLista');
  return {
    FilaDelDia: (props: PropsDeLaFila) => {
      usePasosDeLaFila(props.item as Parameters<typeof usePasosDeLaFila>[0]); // la fila de verdad también escucha los pasos
      mockCuenta.filas += 1;
      mockFilas.set(props.item.clave, props);
      return null;
    },
  };
});
jest.mock('../../components/ui', () => ({ ...(jest.requireActual('../../components/ui') as object), ScreenHeader: () => { mockCuenta.pantalla += 1; return null; } }));

import TrainingScreen from '../TrainingScreen';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
import { olvidarEventosDeLaSemana } from '../../features/training/hooks/useEventosDeLaSemana';

const N = 19;
const n = [...Array(N).keys()];
const hoy = new Date();
const iso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
const LISTA = {
  contexto: null,
  rocasConEvidencia: new Set<string>(),
  rocas: [{ id: 'accion', fecha: iso, posicion: 1, titulo: 'Llamar a tres clientes', descripcion: null, color: 'VERDE', puntajeImpacto: 8, esDelegable: false, eje: 'TRABAJO', rocaSemanalId: null, horaInicio: '23:55:00', horaFin: null, completada: false, completadaEn: null, puntosOtorgados: 0, bloqueada: false }],
  // El último es «Kilómetros diarios»: el que usa los pasos.
  tracks: n.map(i => ({ id: `t${i}`, habitoId: `h${i}`, fechaEjecucion: iso, diaPrograma: 13, tipoDia: 'DISCIPLINA', esOpcional: false, estado: 'PENDIENTE', puntosOtorgados: null, respuestaTexto: null, completadoEn: null, tituloHabito: `Hábito ${i}`, tipoHabito: 'CHECKBOX', guia: null, horaDisparo: '23:50:00', horaLimite: null })),
  catalogo: n.map(i => ({ id: `h${i}`, title: `Hábito ${i}`, category: 'BODY', evidenceRequirement: 'OPTIONAL', systemKey: i === N - 1 ? 'DAILY_KM' : null })),
  planHabits: n.map(i => ({ id: `h${i}`, title: `Hábito ${i}`, time: '23:50', locked: false, isOptional: false, isDeactivatable: true, days: {} })),
};
const FILAS = N + 1;
const evento = (id: string, hora = 23, minuto = 58) => {
  const iniciaEn = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), hora, minuto).toISOString();
  return { evento: { id, titulo: `Evento ${id}`, duracionMinutos: 60, tipoUbicacion: 'ZOOM', valorUbicacion: 'https://zoom.us/j/1' }, inicioOcurrencia: iniciaEn, iniciaEn, duracionMinutos: 60, titulo: `Evento ${id}`, asistencia: null };
};

let raiz: ReactTestRenderer | null = null;
/** Hace algo, deja que React termine y dice cuántas filas se dibujaron. */
async function dibujosAl(hacer: () => void): Promise<number> {
  const antes = mockCuenta.filas;
  await act(async () => {
    hacer();
    for (let i = 0; i < 12; i++) await Promise.resolve();
  });
  return mockCuenta.filas - antes;
}
const eventosEnLaLista = () => [...mockFilas.values()].filter(f => f.item.tipo === 'evento').map(f => f.item);

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'nextTick'], now: new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 12, 0) });
  mockFilas.clear();
  Object.keys(mockSuelta).forEach(k => delete mockSuelta[k]);
  await dibujosAl(() => { raiz = TestRenderer.create(React.createElement(TrainingScreen)); });
  await dibujosAl(() => mockSuelta.home({ diaPrograma: 40, inscrito: true, duracionDias: 90, fase: null }));
});
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = null;
  olvidarEventosDeLaSemana();
  jest.useRealTimers();
});

describe('#368 · lo que no cambia nada no vuelve a dibujar la lista', () => {
  it('la lista se dibuja UNA vez al llegar, y ni la evidencia igual, ni los eventos vacíos, ni el audio la dibujan otra vez', async () => {
    expect(await dibujosAl(() => mockSuelta.lista(LISTA))).toBe(FILAS);
    expect(await dibujosAl(() => mockSuelta.evidencia(new Set()))).toBe(0);
    expect(await dibujosAl(() => mockSuelta.eventos([]))).toBe(0);
    expect(await dibujosAl(() => mockSuelta.audio({ days: [], currentDay: null }))).toBe(0);
  });
});

describe('#368 · lo que sí cambia se ve', () => {
  it('una acción con foto nueva: la lista se dibuja y la acción lleva su sello', async () => {
    await dibujosAl(() => mockSuelta.lista(LISTA));
    expect(mockFilas.get('accion')!.item.habit!.hasEvidence).toBe(false);
    expect(await dibujosAl(() => mockSuelta.evidencia(new Set(['accion'])))).toBeGreaterThan(0);
    expect(mockFilas.get('accion')!.item.habit!.hasEvidence).toBe(true);
  });

  it('un evento nuevo entra a la lista', async () => {
    await dibujosAl(() => mockSuelta.lista(LISTA));
    expect(eventosEnLaLista()).toHaveLength(0);
    expect(await dibujosAl(() => mockSuelta.eventos([evento('a')]))).toBeGreaterThan(0);
    expect(eventosEnLaLista().map(e => e.titulo)).toEqual(['Evento a']);
  });

  it('el reloj de 30 s sigue moviendo la hora de las filas', async () => {
    await dibujosAl(() => mockSuelta.lista(LISTA));
    const antes = mockFilas.get('t0')!.ahoraMs;
    expect(await dibujosAl(() => { jest.advanceTimersByTime(30_000); })).toBeGreaterThan(0);
    expect(mockFilas.get('t0')!.ahoraMs).toBe(antes + 30_000);
  });
});
