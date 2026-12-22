/**
 * Issue #340: iOS solo acepta WAV, AIFF o CAF de menos de 30 s en un aviso (`UNNotificationSound`); con un MP3 suena
 * el del sistema, no el elegido. Falla si un sonido que la app puede nombrar no tiene su versión para iPhone, si
 * quedó vieja respecto de su MP3, o si el aviso de un iPhone vuelve a nombrar un MP3.
 *
 * Para sumar un tono: el MP3 en `assets/sonidos/`, su línea en `sounds` de `app.json`, y
 * `./scripts/sonidos/convertir-para-ios.sh`.
 */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';
import { Platform } from 'react-native';

import appJson from '../../../../app.json';
import { CANAL_DE_MENSAJES } from '../../chat/avisos/canalDeMensajes';
import { ARCHIVOS_DE_SONIDO, canalDeAlarma, SONIDOS, type TipoDeAlarma } from '../sonidoDeAlarma';
import { HABITO_DE_MUESTRA } from '../vozDeLosHabitos';
import { leerCaf } from './leerCaf';
import { leerMp3 } from './leerMp3';

const RAIZ = path.resolve(__dirname, '../../../..');
const CARPETA = path.join(RAIZ, 'assets/sonidos');
const CARPETA_IOS = path.join(RAIZ, 'assets/sonidos-ios');
const COMO_ARREGLARLO = 'corre ./scripts/sonidos/convertir-para-ios.sh';
const NOMBRADOS = [...ARCHIVOS_DE_SONIDO, CANAL_DE_MENSAJES.sonido];

/** El archivo que un iPhone va a buscar dentro de la app, y dónde está en el repo. */
function rutaEnIos(archivo: string): string {
  return archivo.endsWith('.mp3')
    ? path.join(CARPETA_IOS, archivo.replace(/\.mp3$/, '.caf'))
    : path.join(CARPETA, archivo);
}

function enLaPlataforma(os: 'ios' | 'android'): void {
  jest.replaceProperty(Platform, 'OS', os);
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('cada sonido de un aviso tiene su versión para iPhone', () => {
  it('cada MP3 nombrable tiene su CAF, y no sobra ninguno', () => {
    const esperados = NOMBRADOS.filter(a => a.endsWith('.mp3')).map(a => a.replace(/\.mp3$/, '.caf'));
    const hay = fs.readdirSync(CARPETA_IOS).sort();
    expect({ comoArreglarlo: COMO_ARREGLARLO, hay }).toEqual({ comoArreglarlo: COMO_ARREGLARLO, hay: esperados.sort() });
  });

  it('el build de iOS los mete: el plugin está en app.json y toma toda la carpeta', () => {
    expect(appJson.expo.plugins).toContain('./plugins/withSonidosIos');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { sonidosDeIos } = require('../../../../plugins/withSonidosIos') as { sonidosDeIos: (raiz: string) => string[] };
    expect(sonidosDeIos(RAIZ).map(s => path.basename(s))).toEqual(fs.readdirSync(CARPETA_IOS).sort());
  });

  it('son CAF IMA4 mono y duran menos de 30 s (más largo, iOS pone el sonido del sistema)', () => {
    for (const archivo of fs.readdirSync(CARPETA_IOS)) {
      const caf = leerCaf(path.join(CARPETA_IOS, archivo));
      expect({ archivo, formato: caf.formato, tasa: caf.tasa, canales: caf.canales })
        .toEqual({ archivo, formato: 'ima4', tasa: 22050, canales: 1 });
      expect({ archivo, corto: caf.segundos < 30 }).toEqual({ archivo, corto: true });
    }
  });

  it('cada CAF dura lo mismo que su MP3 (si no, se regeneró el MP3 y el iPhone quedó con el viejo)', () => {
    for (const archivo of NOMBRADOS.filter(a => a.endsWith('.mp3'))) {
      const diferencia = Math.abs(leerCaf(rutaEnIos(archivo)).segundos - leerMp3(path.join(CARPETA, archivo)).segundos);
      expect({ archivo, alDia: diferencia < 0.15, comoArreglarlo: COMO_ARREGLARLO })
        .toEqual({ archivo, alDia: true, comoArreglarlo: COMO_ARREGLARLO });
    }
  });

  it('el peso que suman al iPhone no pasa de 3,1 MB (hoy 2,92 con los cinco tonos largos)', () => {
    const bytes = fs.readdirSync(CARPETA_IOS).reduce((suma, a) => suma + fs.statSync(path.join(CARPETA_IOS, a)).size, 0);
    expect(bytes).toBeLessThan(3.1 * 1024 * 1024);
  });
});

describe('qué archivo nombra el aviso en cada plataforma', () => {
  const canales = () => {
    const tipos: TipoDeAlarma[] = ['habitos', 'eventos', 'objetivos'];
    return tipos.flatMap(tipo => SONIDOS.map(s => canalDeAlarma(tipo, s.clave, HABITO_DE_MUESTRA)));
  };

  it('en iPhone nunca un MP3, y lo que nombra está dentro de la app', () => {
    enLaPlataforma('ios');
    for (const { sonidoDelAviso } of canales()) {
      if (typeof sonidoDelAviso !== 'string') continue;
      expect(sonidoDelAviso).toMatch(/\.(caf|wav)$/);
      const carpeta = sonidoDelAviso.endsWith('.caf') ? CARPETA_IOS : CARPETA;
      expect(fs.existsSync(path.join(carpeta, sonidoDelAviso))).toBe(true);
    }
    expect(canalDeAlarma('habitos', 'alertar-marimba').sonidoDelAviso).toBe('alertar_marimba.caf');
    expect(canalDeAlarma('habitos', 'voz', HABITO_DE_MUESTRA).sonidoDelAviso).toBe('voz_habito_despertar.caf');
    expect(canalDeAlarma('habitos', 'campana').sonidoDelAviso).toBe('campana_renaser.wav');
  });

  it('en Android no cambia nada: el aviso y el canal nombran el mismo archivo de siempre', () => {
    enLaPlataforma('android');
    for (const { sonidoDelAviso, sonidoDelCanal } of canales()) {
      if (typeof sonidoDelCanal === 'string') expect(sonidoDelAviso).toBe(sonidoDelCanal);
    }
    expect(canalDeAlarma('habitos', 'alertar-marimba')).toMatchObject({
      id: 'recordatorios-habitos-alertar-marimba',
      sonidoDelCanal: 'alertar_marimba.mp3',
      sonidoDelAviso: 'alertar_marimba.mp3',
    });
  });
});
