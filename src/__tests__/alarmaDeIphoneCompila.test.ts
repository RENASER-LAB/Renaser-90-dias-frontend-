import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

const raiz = path.resolve(__dirname, '../..');
const leer = (ruta: string) => fs.readFileSync(path.join(raiz, ruta), 'utf8');

/**
 * Compilación 25 de iPhone, 2026-12-24: «ambiguous implicit access level for import of 'RenaserAlarmas'». Xcode solo corre en la nube, así
 * que se cuida acá: lo que el plugin escribe tiene que importar el módulo igual que el archivo que genera Expo.
 */
describe('El archivo de la alarma que se agrega a la app de iPhone', () => {
  it('importa el módulo con el mismo acceso que `ExpoModulesProvider.swift`', () => {
    const generador = leer('node_modules/expo-modules-autolinking/build/platforms/apple/apple.js');
    const acceso = generador.match(/`(\w+ )?import \$\{moduleName\}`/)?.[1] ?? '';
    expect(leer('plugins/withAlarmKit.js')).toMatch(new RegExp(`^${acceso}import RenaserAlarmas$`, 'm'));
  });
});
