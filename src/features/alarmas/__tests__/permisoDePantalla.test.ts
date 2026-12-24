/** Spec 062: la hoja del permiso, abrir según cómo se apagó y cancelar la pospuesta. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { anotarCumplido } from '../../habits/notificaciones/cumplidoDeHoy';
import { pantallaCompleta, permisosQueFaltan, usarModuloDePantalla } from '../pantalla/pantallaCompleta';
import { usarModuloDeAlarmKit } from '../pantalla/iphone/moduloDeAlarmKit';
import { alPedirLaPantalla, ofrecerPantallaCompleta } from '../pantalla/permisoDePantalla';

const sistema = Platform.OS;
const nativo = (permitida: boolean) => ({
  puedeUsarPantallaCompleta: jest.fn(() => permitida),
  quitarPantalla: jest.fn((_clave: string) => undefined),
});
const mostrar = jest.fn();
let dejar: () => void;

beforeEach(async () => {
  Platform.OS = 'android';
  await AsyncStorage.clear();
  mostrar.mockClear();
  dejar = alPedirLaPantalla(mostrar);
});

afterEach(() => {
  dejar();
  Platform.OS = sistema;
  usarModuloDePantalla(undefined);
});

describe('la hoja del permiso', () => {
  // spec 062 FR-014
  it('en iPhone sale si todavía no se decidió, como mucho una vez al día', async () => {
    Platform.OS = 'ios';
    usarModuloDeAlarmKit({ estadoDeAlarmKit: () => 'sin_decidir' } as never);
    await ofrecerPantallaCompleta(new Date(2026, 11, 22, 9));
    await ofrecerPantallaCompleta(new Date(2026, 11, 22, 21));
    expect(mostrar).toHaveBeenCalledTimes(1);
    await ofrecerPantallaCompleta(new Date(2026, 11, 23, 9));
    expect(mostrar).toHaveBeenCalledTimes(2);
    usarModuloDeAlarmKit(undefined);
  });

  // spec 062 FR-029
  it('en Android no sale nunca al guardar, aunque falte: se pide al abrir la app y ahí la persona pudo decir «Ahora no»', async () => {
    usarModuloDePantalla(nativo(false));
    await ofrecerPantallaCompleta();
    expect(mostrar).not.toHaveBeenCalled();
  });
});

describe('abrirse sola con el teléfono en uso', () => {
  // spec 062 FR-027
  it('falta uno, falta el otro o los dos: cada vez abre el ajuste del primero que falta', () => {
    const abrirAjusteDePantallaCompleta = jest.fn(() => true);
    const abrirAjusteDeSobreponerse = jest.fn(() => true);
    const con = (pantalla: boolean, encima: boolean) =>
      usarModuloDePantalla({
        puedeUsarPantallaCompleta: () => pantalla, puedeSobreponerse: () => encima, abrirAjusteDePantallaCompleta, abrirAjusteDeSobreponerse,
      });
    con(false, false);
    expect(permisosQueFaltan()).toEqual(['pantalla', 'encima']);
    pantallaCompleta.abrirAjuste();
    expect(abrirAjusteDePantallaCompleta).toHaveBeenCalledTimes(1);
    con(true, false);
    expect(pantallaCompleta.permitida()).toBe(false);
    pantallaCompleta.abrirAjuste();
    expect(abrirAjusteDeSobreponerse).toHaveBeenCalledTimes(1);
    con(true, true);
    expect(pantallaCompleta.permitida()).toBe(true);
  });
});

describe('la pospuesta se cancela', () => {
  // spec 062 FR-011
  it('al cumplir el hábito', async () => {
    const modulo = nativo(true);
    usarModuloDePantalla(modulo);
    await anotarCumplido('u1', 'h1');
    expect(modulo.quitarPantalla).toHaveBeenCalledWith('habito:h1');
  });

  // spec 062 FR-017
  it('en iPhone no se llama a nada nativo', () => {
    const modulo = nativo(false);
    usarModuloDePantalla(modulo);
    Platform.OS = 'ios';
    expect(pantallaCompleta.permitida()).toBe(true);
    pantallaCompleta.quitar('habito:h1');
    expect(modulo.quitarPantalla).not.toHaveBeenCalled();
  });
});

describe('el modo de la pantalla de alarma', () => {
  // spec 062 FR-002
  it('le pasa el modo elegido en Yo, y un APK sin esa función no rompe nada', () => {
    const usarTemaEnLaPantalla = jest.fn((_oscuro: boolean) => undefined);
    usarModuloDePantalla({ usarTemaEnLaPantalla });
    pantallaCompleta.usarTema(true);
    pantallaCompleta.usarTema(false);
    expect(usarTemaEnLaPantalla.mock.calls).toEqual([[true], [false]]);
    usarModuloDePantalla({});
    expect(() => pantallaCompleta.usarTema(true)).not.toThrow();
  });
});
