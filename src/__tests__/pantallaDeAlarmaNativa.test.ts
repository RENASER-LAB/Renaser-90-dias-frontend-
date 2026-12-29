/**
 * Spec 062: lo que se puede vigilar en Jest de la parte nativa: el parche de `expo-notifications`, los recursos de la
 * pantalla, el permiso del manifiesto y que no exista un botón de apagar.
 */
import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import os from 'os';
import path from 'path';

import app from '../../app.json';
import paquete from '../../package.json';
import { TODAS_LAS_ILUSTRACIONES } from '../features/habits/utils/ilustracionDeHabito';

const RAIZ = path.join(__dirname, '..', '..');
/* eslint-disable @typescript-eslint/no-require-imports */
const { aplicar, MARCA } = require('../../scripts/arreglar-pantalla-de-alarma.js') as {
  aplicar: (raiz: string) => string;
  MARCA: string;
};
const { copiarRecursos, nombreDelRecurso } = require('../../plugins/withDibujosDeAlarma.js') as {
  copiarRecursos: (raiz: string, res: string) => string[];
  nombreDelRecurso: (archivo: string) => string;
};
/* eslint-enable @typescript-eslint/no-require-imports */

const DELEGADO = 'android/src/main/java/expo/modules/notifications/service/delegates/ExpoPresentationDelegate.kt';
const PANTALLA = 'modules/renaser-alarmas/android/src/main/java/expo/modules/renaseralarmas/pantalla';
const leer = (archivo: string) => fs.readFileSync(path.join(RAIZ, archivo), 'utf8');

describe('el parche de expo-notifications', () => {
  // spec 062 FR-001
  it('está aplicado en lo que se compila y corre después del de la carrera', () => {
    expect(leer(`node_modules/expo-notifications/${DELEGADO}`)).toContain(MARCA);
    const pasos = paquete.scripts.postinstall;
    expect(pasos.indexOf('arreglar-pantalla-de-alarma.js')).toBeGreaterThan(pasos.indexOf('arreglar-notificacion-de-carrera.js'));
  });

  it('falla fuerte si el Kotlin cambió y no toca otra versión', () => {
    const falso = fs.mkdtempSync(path.join(os.tmpdir(), 'pantalla-'));
    fs.mkdirSync(path.join(falso, path.dirname(DELEGADO)), { recursive: true });
    fs.writeFileSync(path.join(falso, DELEGADO), 'class Otra\n');
    fs.writeFileSync(path.join(falso, 'package.json'), JSON.stringify({ version: '57.0.17' }));
    expect(() => aplicar(falso)).toThrow(/no encuentro/);
    fs.writeFileSync(path.join(falso, 'package.json'), JSON.stringify({ version: '99.0.0' }));
    expect(aplicar(falso)).toBe('otra-version');
    fs.rmSync(falso, { recursive: true, force: true });
  });
});

describe('los dibujos de la pantalla', () => {
  // spec 062 FR-002
  it('todas las ilustraciones y los emblemas llegan a los recursos de Android, y el plugin está puesto', () => {
    const res = fs.mkdtempSync(path.join(os.tmpdir(), 'res-'));
    const copiados = copiarRecursos(RAIZ, res);
    const emblemas = ['cuerpo', 'mente', 'emociones', 'espiritu', 'vida-y-negocio', 'mis-habitos'].map(d => `dimension-${d}`);
    for (const dibujo of [...TODAS_LAS_ILUSTRACIONES, ...emblemas]) {
      const nombre = nombreDelRecurso(`${dibujo}.png`);
      expect(copiados).toContain(nombre);
      expect(fs.existsSync(path.join(res, 'drawable-nodpi', `${nombre}.png`))).toBe(true);
    }
    expect(fs.existsSync(path.join(res, 'font', 'alarma_nunito_extrabold.ttf'))).toBe(true);
    expect(app.expo.plugins).toContain('./plugins/withDibujosDeAlarma');
    fs.rmSync(res, { recursive: true, force: true });
  });
});

describe('permisos y botones', () => {
  // spec 062 FR-018
  it('declara lo que la alarma necesita para abrirse sola: bloqueado y en uso en otra app', () => {
    expect(app.expo.android.permissions).toContain('android.permission.USE_FULL_SCREEN_INTENT');
    expect(app.expo.android.permissions).toContain('android.permission.SYSTEM_ALERT_WINDOW');
  });

  // spec 062 FR-027
  it('con el teléfono en uso se abre sola, y al entrar a Renaser o apagar una se atiende la que sigue sonando', () => {
    const nativo = leer(`${PANTALLA}/PantallaDeAlarma.kt`);
    expect(nativo).toMatch(/if \(alInstante[^\n]*abrir\(contexto, aviso\.contentIntent\)/);
    expect(nativo).toMatch(/enUso && \(appDelante \|\| pantallaDelante \|\| puedeSobreponerse\(contexto\)\)/);
    expect(leer(`${PANTALLA}/../RenaserAlarmasModule.kt`)).toMatch(/OnActivityEntersForeground \{[^}]*abrirLaQueSuena/);
    expect(leer(`${PANTALLA}/AlarmaActivity.kt`)).toMatch(/abrirLaQueSuena\(this\)\) return/);
  });

  // Closes #375: con el volumen de alarma en 0 se abría muda; los botones movían el de la música y, además, Android calla el aviso al apretarlos.
  it('los botones del costado mueven el volumen de alarma, y la alarma se retoma si se calló', () => {
    const pantalla = leer(`${PANTALLA}/AlarmaActivity.kt`);
    expect(pantalla).toContain('volumeControlStream = AudioManager.STREAM_ALARM');
    expect(pantalla).toContain('Tu volumen de alarma está en 0. Súbelo con los botones.');
    expect(pantalla).toMatch(/if \(!estado\.pospuesta\) seguirOyendose\(\)/);
    expect(pantalla).toMatch(/KEYCODE_VOLUME_UP[\s\S]*comprobarEn = [\s\S]*return super\.dispatchKeyEvent\(tecla\)/);
    expect(pantalla).toMatch(/seCallo\(this, aviso\.tag, apretoVolumen\)\) PantallaDeAlarma\.seguirSonando\(this, aviso\)/);
    const nativo = leer(`${PANTALLA}/PantallaDeAlarma.kt`);
    expect(nativo).toMatch(/activePlaybackConfigurations\.none \{ it\.audioAttributes\.usage == AudioAttributes\.USAGE_ALARM \}/);
  });

  // spec 062 FR-012
  it('suena hasta que la persona la atiende, con 30 minutos de tope', () => {
    expect(leer(`${PANTALLA}/PantallaDeAlarma.kt`)).toMatch(/SIN_ATENDER_MS = 30 \* 60_000L/);
  });

  // spec 062 FR-003
  it('la pantalla no tiene botón de apagar: solo el riel', () => {
    const pantalla = leer(`${PANTALLA}/AlarmaActivity.kt`);
    const rotulos = [...pantalla.matchAll(/estilo\.boton\("([^"]+)"/g)].map(m => m[1]);
    expect(rotulos).toEqual(['Posponer 5 minutos', 'Volver a la alarma']);
    expect(leer(`${PANTALLA}/Vistas.kt`)).not.toMatch(/perilla\.setOnClickListener/);
  });
});
