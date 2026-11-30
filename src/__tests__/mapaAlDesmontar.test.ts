import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * Issue #263 (2026-11-26): al volver con el gesto atrás la app se cerraba con `NullPointerException` en
 * `MapView.onDetachedFromWindow` (react-native-maps 1.27.2): pausaba un mapa ya destruido. `scripts/arreglar-mapa-al-desmontar.js`
 * (en `postinstall`) lo parcha. El Java no se puede ejercitar en Jest; se exige que el parche se aplique sobre el Java real de
 * la versión instalada, que sea idempotente y que falle fuerte si el fragmento cambió.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { aplicar, MARCA, ORIGINAL } = require('../../scripts/arreglar-mapa-al-desmontar.js') as {
  aplicar: (raiz: string) => string;
  MARCA: string;
  ORIGINAL: string;
};

const ARCHIVO = 'android/src/main/java/com/rnmaps/maps/MapView.java';

function paqueteFalso(version: string, java: string): string {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'rnmaps-'));
  fs.writeFileSync(path.join(raiz, 'package.json'), JSON.stringify({ version }));
  fs.mkdirSync(path.dirname(path.join(raiz, ARCHIVO)), { recursive: true });
  fs.writeFileSync(path.join(raiz, ARCHIVO), java);
  return raiz;
}

const JAVA = `class MapView {\n  void onDetachedFromWindow() {\n        synchronized (this) {\n${ORIGINAL}  }\n}\n`;

describe('parche de react-native-maps al quitar el mapa (#263)', () => {
  it('pausar un mapa destruido o que falla no sube la excepción', () => {
    const raiz = paqueteFalso('1.27.2', JAVA);
    expect(aplicar(raiz)).toBe('aplicado');
    const java = fs.readFileSync(path.join(raiz, ARCHIVO), 'utf8');
    expect(java.startsWith(MARCA)).toBe(true);
    expect(java).toMatch(/if \(!destroyed\) \{\s*onPause\(\);/);
    expect(java).toMatch(/catch \(Exception e\)/);
  });

  it('es idempotente', () => {
    const raiz = paqueteFalso('1.27.2', JAVA);
    aplicar(raiz);
    const una = fs.readFileSync(path.join(raiz, ARCHIVO), 'utf8');
    expect(aplicar(raiz)).toBe('ya-aplicado');
    expect(fs.readFileSync(path.join(raiz, ARCHIVO), 'utf8')).toBe(una);
  });

  it('con otra versión no toca nada y con el Java cambiado falla fuerte', () => {
    expect(aplicar(paqueteFalso('1.30.0', JAVA))).toBe('otra-version');
    expect(() => aplicar(paqueteFalso('1.27.2', 'class MapView {}'))).toThrow(/revisa scripts/);
  });

  it('el postinstall lo ejecuta', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../../package.json'), 'utf8'));
    expect(pkg.scripts.postinstall).toContain('arreglar-mapa-al-desmontar.js');
  });

  it('el Java instalado de la 1.27.2 sigue trayendo el fragmento que se parcha', () => {
    const real = path.join(__dirname, '../../node_modules/react-native-maps');
    if (!fs.existsSync(path.join(real, ARCHIVO))) return;
    const java = fs.readFileSync(path.join(real, ARCHIVO), 'utf8');
    // Ya parchado (postinstall) o todavía con el original: nunca ninguno de los dos.
    expect(java.includes(MARCA) || java.includes(ORIGINAL)).toBe(true);
  });
});
