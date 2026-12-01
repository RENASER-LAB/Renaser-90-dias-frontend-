import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import { Platform } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

const mockLlamadas: string[] = [];
const mockUsuario: { actual: { id: string; name: string } | null } = { actual: { id: 'u1', name: 'Ana Pérez' } };
const mockPermiso: { soltar: ((r: string) => void) | null } = { soltar: null };
jest.mock('../../../auth/context/AuthContext', () => ({ useAuth: () => ({ user: mockUsuario.actual }) }));
jest.mock('../../../../hooks/useSystemBackHandler', () => ({ useSystemBackHandler: () => undefined }));
jest.mock('../../../../navigation/navegacionRef', () => ({ irAPestana: jest.fn() }));
jest.mock('../../../../components/Alerta', () => ({ Alert: { alert: jest.fn() } }));
jest.mock('../../../habits/notificaciones/recordatoriosDeHabito', () => ({ cargarNotificaciones: () => null }));
jest.mock('../../hooks/useCarreraEnVivo', () => ({ useCarreraEnVivo: () => null, usePreferenciasDeLaCarrera: () => ({ guardarRuta: true }) }));
jest.mock('../../servicios/almacenCarrera', () => ({ guardarPreferencias: jest.fn(), leerPreferencias: async () => ({}) }));
jest.mock('../../servicios/carreraEnVivo', () => ({
  cargarCarrera: async () => null,
  carreraActual: () => null,
  cerrarCarrera: jest.fn(),
  descartarCarrera: async () => undefined,
  empezarCarrera: (datos: { cuentaId: string }) => mockLlamadas.push(`empezarCarrera:${datos.cuentaId}`),
  latido: jest.fn(),
  pausarCarrera: jest.fn(),
  ponerEfectos: jest.fn(),
  ponerPreferencias: jest.fn(),
  recibirPasos: jest.fn(),
  resumenParaLaNotificacion: () => null,
  seguirCarrera: jest.fn(),
}));
jest.mock('../../servicios/calentarLaCarrera', () => ({ pedirCalentarElMapa: jest.fn(), ponerCuentaDeLaCarrera: jest.fn() }));
jest.mock('../../servicios/centroDelMapa', () => ({ olvidarCentroDelMapa: jest.fn(), prepararCentroDelMapa: async () => undefined }));
jest.mock('../../servicios/colaDeCarreras', () => ({ encolar: jest.fn(), procesarCola: async () => undefined }));
jest.mock('../../servicios/datosDeLaPersona', () => ({ leerDatosDeLaPersona: async () => ({ figura: 'neutral', pesoKg: 70 }) }));
jest.mock('../../servicios/notificacionDeCarrera', () => ({ mostrarNotificacionDeCarrera: jest.fn(), quitarNotificacionDeCarrera: async () => undefined }));
jest.mock('../../servicios/podometro', () => ({ escucharPasos: () => () => undefined, prepararPodometro: async () => false }));
jest.mock('../../servicios/vozDeLaCarrera', () => ({ efectoDeVoz: jest.fn() }));
jest.mock('../../servicios/tareaDeUbicacion', () => ({
  // El diálogo del sistema queda abierto hasta que la prueba lo contesta.
  pedirPermisoDeUbicacion: () => new Promise<string>(resolver => (mockPermiso.soltar = resolver)),
  empezarGps: async () => {
    mockLlamadas.push('empezarGps');
    return true;
  },
  detenerGps: async () => undefined,
}));
jest.mock('../../servicios/guiaDeBateriaDeLaCarrera', () => ({ guiaDeBateriaPendiente: async () => null, esperarElRegreso: async () => undefined }));
jest.mock('../../../alarmas/abrirGuiaDeLaMarca', () => ({ abrirGuiaDeLaMarca: async () => 'ajustes_de_la_app' }));
jest.mock('../CalentadorDelMapa', () => ({ CalentadorDelMapa: () => null }));
jest.mock('../CuentaRegresiva', () => ({ CuentaRegresiva: () => null }));
jest.mock('../PantallaDeCarrera', () => ({ PantallaCorriendo: () => null, PantallaTerminaste: () => null }));
jest.mock('../HojaGuiaDeBateria', () => ({ HojaGuiaDeBateria: () => null }));

import { pedirLaCarrera } from '../../servicios/pedidosDeLaCarrera';
import { AnfitrionDeLaCarrera } from '../AnfitrionDeLaCarrera';

const flush = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });

let raiz: ReactTestRenderer | null = null;

/**
 * Issue #241: «Correr con GPS» espera el diálogo del permiso de ubicación del sistema. Si mientras tanto la sesión de esa cuenta se
 * acaba (vence, cierra, entra otra), contestar el diálogo no puede empezar una carrera a nombre de la cuenta que ya no tiene la sesión.
 */
describe('empezar una carrera mientras la sesión puede cambiar', () => {
  beforeEach(async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'android' });
    mockLlamadas.length = 0;
    mockPermiso.soltar = null;
    mockUsuario.actual = { id: 'u1', name: 'Ana Pérez' };
    await act(async () => {
      raiz = TestRenderer.create(React.createElement(AnfitrionDeLaCarrera));
    });
    await flush();
    await act(async () => pedirLaCarrera({ tipo: 'empezar', registroId: 'r1' }));
    await flush();
  });
  afterEach(() => {
    act(() => raiz?.unmount());
    raiz = null;
  });

  // spec 042 FR-001
  it('con la misma sesión, al contestar el permiso la carrera empieza a nombre de su cuenta', async () => {
    await act(async () => mockPermiso.soltar?.('concedido'));
    await flush();

    expect(mockLlamadas).toEqual(expect.arrayContaining(['empezarCarrera:u1', 'empezarGps']));
  });

  // spec 042 FR-001, FR-006
  it('si la sesión se acabó mientras el diálogo estaba abierto, no empieza nada', async () => {
    mockUsuario.actual = null;
    await act(async () => raiz?.update(React.createElement(AnfitrionDeLaCarrera)));

    await act(async () => mockPermiso.soltar?.('concedido'));
    await flush();

    expect(mockLlamadas).not.toContain('empezarCarrera:u1');
    expect(mockLlamadas).not.toContain('empezarGps');
  });

  // spec 042 FR-001, FR-006
  it('si entró otra cuenta mientras el diálogo estaba abierto, la carrera no empieza a nombre de la primera ni de la segunda', async () => {
    mockUsuario.actual = { id: 'u2', name: 'Beto Díaz' };
    await act(async () => raiz?.update(React.createElement(AnfitrionDeLaCarrera)));

    await act(async () => mockPermiso.soltar?.('concedido'));
    await flush();

    expect(mockLlamadas).not.toContain('empezarCarrera:u1');
    expect(mockLlamadas).not.toContain('empezarCarrera:u2');
  });
});
