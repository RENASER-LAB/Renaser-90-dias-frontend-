jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { cargarCarrera, carreraActual, descartarCarrera, empezarCarrera, reiniciarParaPruebas, soltarLaCarrera } from '../carreraEnVivo';

/** Issue #315: cada cuenta recupera su carrera a medias aunque otra empiece la suya en el mismo teléfono. */
const T0 = 1_800_000_000_000;
const empezarComo = (cuentaId: string) => empezarCarrera({ carreraId: `c-${cuentaId}`, cuentaId, pesoKg: 70, conPasos: true }, T0);

/** Como abrir la app con esa cuenta: proceso nuevo, sin nada en memoria. */
async function abrirComo(cuentaId: string) {
  await soltarLaCarrera();
  reiniciarParaPruebas();
  return cargarCarrera(cuentaId, T0 + 1_000);
}

beforeEach(async () => {
  reiniciarParaPruebas();
  await AsyncStorage.clear();
});

describe('la carrera a medias es de su cuenta', () => {
  it('si otra cuenta empieza la suya, cada una recupera la propia', async () => {
    empezarComo('ana');
    expect(await abrirComo('beto')).toBeNull();
    empezarComo('beto');
    expect((await abrirComo('ana'))?.carreraId).toBe('c-ana');
    expect((await abrirComo('beto'))?.carreraId).toBe('c-beto');
    expect((await abrirComo('ana'))?.carreraId).toBe('c-ana');
  });

  it('descartar la de una cuenta no toca la de la otra y no la vuelve a traer', async () => {
    empezarComo('ana');
    await abrirComo('beto');
    empezarComo('beto');
    await descartarCarrera();
    expect(await abrirComo('beto')).toBeNull();
    expect((await abrirComo('ana'))?.carreraId).toBe('c-ana');
    await descartarCarrera();
    expect(carreraActual()).toBeNull();
    expect(await abrirComo('ana')).toBeNull();
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });
});
