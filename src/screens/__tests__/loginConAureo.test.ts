import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

/**
 * El login del mockup aprobado el 2026-12-24: Áureo saluda arriba (reemplaza la foto del fénix), «Iniciar sesión» con dos campos,
 * «Ingresar» abajo y «¿No tienes cuenta? Solicitar acceso» al pie. Google y Apple no se muestran, la recuperación vuelve con la flecha
 * de arriba y los errores van bajo su campo. La lógica de siempre sigue: `login(correo, contraseña)` y los mismos mensajes.
 */

const mockLogin = jest.fn<(correo: string, clave: string) => Promise<boolean>>();
const mockEnviarCodigo = jest.fn<(correo: string) => Promise<void>>();
const mockError = jest.fn();
const mockEnviarCodigoReset = jest.fn<(correo: string) => Promise<void>>();
const mockSeleccion = jest.fn();
let mockAtras: (() => boolean | void) | null = null;

jest.mock('../../theme/ThemeContext', () => {
  const tokens = jest.requireActual<typeof import('../../theme/tokens')>('../../theme/tokens');
  return {
    useTheme: () => ({ mode: 'light', c: tokens.light, t: tokens.type, space: tokens.space, toggle: () => undefined, setMode: () => undefined }),
  };
});
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 24, bottom: 24, left: 0, right: 0 }) };
});
jest.mock('expo-image', () => {
  const R = jest.requireActual<typeof import('react')>('react');
  return { Image: (props: Record<string, unknown>) => R.createElement('ExpoImage', props) };
});
jest.mock('../../hooks/useSystemBackHandler', () => ({
  useSystemBackHandler: (alVolver: () => boolean | void, activo = true) => {
    mockAtras = activo ? alVolver : null;
  },
}));
jest.mock('../../utils/tacto', () => ({
  tacto: { seleccion: () => mockSeleccion(), error: () => mockError(), logro: () => undefined },
}));
jest.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    login: (correo: string, clave: string) => mockLogin(correo, clave),
    register: jest.fn(),
    loginWithGoogle: jest.fn(),
    loginWithApple: jest.fn(),
  }),
}));
jest.mock('../../features/auth/hooks/useRegistroConOtp', () => ({
  ...jest.requireActual<typeof import('../../features/auth/hooks/useRegistroConOtp')>(
    '../../features/auth/hooks/useRegistroConOtp',
  ),
  useRegistroConOtp: () => ({
    accountRequestId: null,
    estadoSolicitud: null,
    enviarCodigo: (correo: string) => mockEnviarCodigo(correo),
    reenviarCodigo: jest.fn(),
    confirmarYRegistrar: jest.fn(),
    confirmarRegistroSocial: jest.fn(),
    consultarEstado: jest.fn(),
  }),
}));
jest.mock('../../features/auth/hooks/useRecuperacionContrasena', () => ({
  useRecuperacionContrasena: () => ({
    enviarCodigo: (correo: string) => mockEnviarCodigoReset(correo),
    verificarCodigo: () => Promise.resolve(),
    cambiarContrasena: jest.fn(),
    reiniciar: () => undefined,
  }),
}));
const mockAbrirPolitica = jest.fn();
jest.mock('../../features/legal/enlacesLegales', () => ({ abrirPoliticaDePrivacidad: () => mockAbrirPolitica() }));
jest.mock('../../features/auth/hooks/useDisponibilidadCorreo', () => ({ useDisponibilidadCorreo: () => 'idle' }));
// Spec 043: sin el canal de WhatsApp (como contra un backend anterior), el ingreso es el de siempre.
jest.mock('../../features/auth/api/codigoPorWhatsAppApi', () => ({
  codigoPorWhatsAppDisponible: () => Promise.resolve(false),
  pedirCodigoDelRegistroPorWhatsApp: jest.fn(),
  pedirCodigoDeRecuperacionPorWhatsApp: jest.fn(),
}));

import { ApiError } from '../../services/http/apiClient';
import LoginScreen from '../LoginScreen';
import { tamanoDeAureo } from '../../features/auth/hooks/useMargenDelIngreso';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function montar(): ReactTestRenderer {
  let r!: ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(React.createElement(LoginScreen));
  });
  return r;
}

/** Todo el texto visible, incluidos los `Text` anidados («¿No tienes cuenta? **Solicitar acceso**»). */
function textos(r: ReactTestRenderer): string {
  return r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => React.Children.toArray(n.props.children).filter(h => typeof h === 'string').join(''))
    .join(' | ');
}

const tocable = (r: ReactTestRenderer, etiqueta: string) =>
  r.root.findAll(n => n.props.accessibilityLabel === etiqueta && typeof n.props.onPress === 'function')[0];

const campo = (r: ReactTestRenderer, etiqueta: string) =>
  r.root.findAll(n => n.props.accessibilityLabel === etiqueta && typeof n.props.onChangeText === 'function')[0];

/** El campo entero (rótulo, recuadro y lo que va debajo), por su rótulo. */
const grupo = (r: ReactTestRenderer, etiqueta: string) => r.root.findAll(n => n.props.etiqueta === etiqueta)[0];

const titulo = (r: ReactTestRenderer) =>
  r.root.findAll(n => (n.type as unknown) === 'Text' && n.props.accessibilityRole === 'header')[0]?.props.children;

beforeEach(() => {
  mockLogin.mockReset();
  mockEnviarCodigo.mockReset();
  mockError.mockReset();
  mockSeleccion.mockReset();
  mockAbrirPolitica.mockReset();
  mockAtras = null;
});

describe('el login', () => {
  it('muestra «Iniciar sesión», los dos campos, «Ingresar» y «Solicitar acceso» al pie', () => {
    const r = montar();
    expect(titulo(r)).toBe('Iniciar sesión');
    expect(campo(r, 'Correo electrónico')).toBeDefined();
    expect(campo(r, 'Contraseña')).toBeDefined();
    expect(tocable(r, 'Ingresar')).toBeDefined();
    expect(tocable(r, 'Recuperar la contraseña')).toBeDefined();
    expect(tocable(r, '¿No tienes cuenta? Solicitar acceso')).toBeDefined();
    // Áureo saluda arriba.
    const aureo = r.root.findAll(n => n.props.gesto === 'saluda')[0];
    expect(aureo.props.etiqueta).toBe('Áureo te saluda');
    expect(r.root.findAll(n => typeof n.type === 'string' && n.props.testID === 'aureo')).toHaveLength(1);
  });

  it('ya no tiene la luna, ni Google «Próximamente», ni «o accede con», ni las pestañas', () => {
    const r = montar();
    const etiquetas = r.root.findAll(n => typeof n.props.accessibilityLabel === 'string').map(n => n.props.accessibilityLabel);
    expect(etiquetas).not.toContain('Activar modo oscuro');
    expect(etiquetas).not.toContain('Activar modo claro');
    expect(etiquetas).not.toContain('Iniciar sesión o crear cuenta');
    expect(etiquetas.some(e => /google|apple/i.test(e))).toBe(false);
    const todo = textos(r);
    expect(todo).not.toMatch(/Google|Apple|o accede con|Crear cuenta|90 Días para redefinir/);
  });

  it('el ojo mide 48 y «¿Olvidaste…?» 48 de alto táctil', () => {
    const r = montar();
    const ojo = tocable(r, 'Mostrar la contraseña');
    const olvido = tocable(r, 'Recuperar la contraseña');
    const estilo = (n: { props: { style?: unknown } }) => Object.assign({}, ...[n.props.style].flat(3).filter(Boolean));
    expect(estilo(ojo).height).toBeGreaterThanOrEqual(48);
    expect(estilo(olvido).minHeight).toBeGreaterThanOrEqual(48);
  });

  it('Áureo se encoge en un teléfono bajo, para que el formulario siga entrando', () => {
    expect(tamanoDeAureo('saluda', 640)).toBe(122);
    // En un teléfono bajo (320 × 568) se achica para que la contraseña y «¿Olvidaste tu contraseña?» se vean sin deslizar.
    expect(tamanoDeAureo('saluda', 568)).toBe(52);
    expect(tamanoDeAureo('saluda', 1200)).toBe(176);
    expect(tamanoDeAureo('celebra', 844)).toBe(253);
    expect(tamanoDeAureo('celebra', 1200)).toBe(260);
  });

  it('entra con el correo y la contraseña de siempre', async () => {
    mockLogin.mockResolvedValue(true);
    const r = montar();
    act(() => campo(r, 'Correo electrónico').props.onChangeText('ana@renaser.test'));
    act(() => campo(r, 'Contraseña').props.onChangeText('una-clave-larga'));
    await act(async () => {
      tocable(r, 'Ingresar').props.onPress();
    });
    expect(mockLogin).toHaveBeenCalledWith('ana@renaser.test', 'una-clave-larga');
    expect(mockSeleccion).toHaveBeenCalledTimes(1);
    expect(mockError).not.toHaveBeenCalled();
  });

  it('si el servidor rechaza, el mensaje va bajo la contraseña, el campo se marca y vibra con error', async () => {
    mockLogin.mockRejectedValue(new ApiError(401, 'Correo o contraseña incorrectos.'));
    const r = montar();
    act(() => campo(r, 'Correo electrónico').props.onChangeText('ana@renaser.test'));
    act(() => campo(r, 'Contraseña').props.onChangeText('mal'));
    await act(async () => {
      tocable(r, 'Ingresar').props.onPress();
    });
    const alerta = r.root.findAll(n => (n.type as unknown) === 'Text' && n.props.accessibilityRole === 'alert');
    expect(alerta).toHaveLength(1);
    expect(alerta[0].props.children).toBe('Correo o contraseña incorrectos.');
    expect(mockError).toHaveBeenCalledTimes(1);
    // El mensaje está DENTRO del grupo de la contraseña, no arriba del formulario.
    const grupoContrasena = grupo(r, 'Contraseña');
    expect(grupoContrasena.findAll(n => n.props.accessibilityRole === 'alert').length).toBeGreaterThan(0);
  });

  it('sin correo no llama al servidor: avisa bajo el correo y vibra', async () => {
    const r = montar();
    await act(async () => {
      tocable(r, 'Ingresar').props.onPress();
    });
    expect(mockLogin).not.toHaveBeenCalled();
    expect(textos(r)).toContain('Por favor ingresa tu correo electrónico');
    expect(mockError).toHaveBeenCalledTimes(1);
    const grupoCorreo = grupo(r, 'Correo electrónico');
    expect(grupoCorreo.findAll(n => n.props.accessibilityRole === 'alert').length).toBeGreaterThan(0);
  });
});

describe('«Solicitar acceso» desde el login', () => {
  // spec 052 FR-001, FR-008
  it('se abre desde el pie con su primer paso (fondo liso, sin la cabecera) y la flecha vuelve al login', () => {
    const r = montar();
    act(() => tocable(r, '¿No tienes cuenta? Solicitar acceso').props.onPress());
    expect(titulo(r)).toBe('¿Cómo te llamas?');
    for (const etiqueta of ['Nombres', 'Apellidos']) {
      expect(campo(r, etiqueta)).toBeDefined();
    }
    expect(campo(r, 'Confirmar contraseña')).toBeUndefined();
    expect(tocable(r, 'Continuar')).toBeDefined();
    // Sin el fénix: el registro lleva fondo liso.
    expect(r.root.findAll(n => (n.type as unknown) === 'ExpoImage')).toHaveLength(0);

    act(() => tocable(r, 'Volver al paso anterior').props.onPress());
    expect(titulo(r)).toBe('Iniciar sesión');
    expect(campo(r, 'Nombres')).toBeUndefined();
  });

  // spec 052 FR-003
  it('el atrás del sistema vuelve al login (en el login no se intercepta)', () => {
    const r = montar();
    expect(mockAtras).toBeNull();
    act(() => tocable(r, '¿No tienes cuenta? Solicitar acceso').props.onPress());
    expect(mockAtras).not.toBeNull();
    act(() => {
      mockAtras!();
    });
    expect(titulo(r)).toBe('Iniciar sesión');
  });

  // spec 052 FR-002
  it('no avanza con el paso incompleto: dice qué falta y no pide el código', async () => {
    const r = montar();
    act(() => tocable(r, '¿No tienes cuenta? Solicitar acceso').props.onPress());
    await act(async () => {
      tocable(r, 'Continuar').props.onPress();
    });
    expect(mockEnviarCodigo).not.toHaveBeenCalled();
    expect(titulo(r)).toBe('¿Cómo te llamas?');
    expect(r.root.findAll(n => (n.type as unknown) === 'Text' && n.props.accessibilityRole === 'alert')).toHaveLength(1);
  });
});

describe('la recuperación de contraseña', () => {
  it('se vuelve con la flecha de arriba, sin el botón «Volver al inicio de sesión»', () => {
    const r = montar();
    act(() => tocable(r, 'Recuperar la contraseña').props.onPress());
    expect(titulo(r)).toBe('¿Olvidaste tu contraseña?');
    expect(textos(r)).not.toMatch(/volver al inicio de sesión/i);
    act(() => tocable(r, 'Volver a iniciar sesión').props.onPress());
    expect(titulo(r)).toBe('Iniciar sesión');
  });

  it('el error del correo va bajo su campo y vibra', async () => {
    const r = montar();
    act(() => tocable(r, 'Recuperar la contraseña').props.onPress());
    await act(async () => {
      tocable(r, 'Enviar el código de recuperación').props.onPress();
    });
    const alertas = grupo(r, 'Correo registrado').findAll(n => (n.type as unknown) === 'Text' && n.props.accessibilityRole === 'alert');
    expect(alertas.map(a => a.props.children)).toEqual(['Por favor ingresa un correo electrónico válido']);
    expect(mockError).toHaveBeenCalledTimes(1);
  });

  it('un correo mal escrito se dice en la app, sin preguntarle al servidor (contestaba «email: debe ser una dirección…»)', async () => {
    const r = montar();
    act(() => tocable(r, 'Recuperar la contraseña').props.onPress());
    act(() => campo(r, 'Correo electrónico').props.onChangeText('ana@renaser.testana@renaser.test'));
    await act(async () => {
      tocable(r, 'Enviar el código de recuperación').props.onPress();
    });
    expect(textos(r)).toContain('Por favor ingresa un correo electrónico válido');
    expect(mockEnviarCodigoReset).not.toHaveBeenCalled();
  });

  it('«Las contraseñas no coinciden» va bajo la confirmación, no arriba', async () => {
    mockEnviarCodigoReset.mockResolvedValue(undefined);
    const r = montar();
    act(() => tocable(r, 'Recuperar la contraseña').props.onPress());
    act(() => campo(r, 'Correo electrónico').props.onChangeText('ana@renaser.test'));
    await act(async () => {
      tocable(r, 'Enviar el código de recuperación').props.onPress();
    });
    act(() => r.root.findAll(n => typeof n.props.onChangeText === 'function' && n.props.maxLength === 6)[0].props.onChangeText('123456'));
    await act(async () => {
      tocable(r, 'Verificar el código de recuperación').props.onPress();
    });
    expect(titulo(r)).toBe('Elige tu nueva contraseña');
    act(() => campo(r, 'Contraseña').props.onChangeText('una-clave-muy-larga'));
    act(() => campo(r, 'Confirmar contraseña').props.onChangeText('otra-clave-distinta'));
    await act(async () => {
      tocable(r, 'Cambiar la contraseña').props.onPress();
    });
    const alertas = grupo(r, 'Confirmar contraseña').findAll(n => (n.type as unknown) === 'Text' && n.props.accessibilityRole === 'alert');
    expect(alertas.map(a => a.props.children)).toEqual(['Las contraseñas no coinciden']);
    expect(grupo(r, 'Nueva contraseña').props.conError).toBe(false);
    act(() => r.unmount());
  });
});

describe('la Política de privacidad (D-245)', () => {
  it('está al pie del ingreso, como enlace discreto que abre la página', () => {
    const r = montar();
    const enlace = tocable(r, 'Política de privacidad');
    expect(enlace).toBeDefined();
    expect(enlace.props.accessibilityRole).toBe('link');
    act(() => enlace.props.onPress());
    expect(mockAbrirPolitica).toHaveBeenCalledTimes(1);

    // En «Solicitar acceso» la política está en el último paso, junto a «Acepto los términos» (spec 052).
    act(() => tocable(r, '¿No tienes cuenta? Solicitar acceso').props.onPress());
    expect(titulo(r)).toBe('¿Cómo te llamas?');
  });
});
