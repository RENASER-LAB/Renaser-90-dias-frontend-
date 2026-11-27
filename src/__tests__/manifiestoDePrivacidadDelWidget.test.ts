/**
 * Manifiesto de privacidad de iPhone para la app y para la extensión del widget (spec 060, cumplimiento de tiendas).
 * El widget guarda la copia de las acciones de hoy en `UserDefaults` del App Group: es una API de «razón requerida» y Apple rechaza
 * la carga sin su `PrivacyInfo.xcprivacy` (ITMS-91053, APPLE-PRIVACY-MANIFEST-MISSING). `ios.privacyManifests` cubre la APP; la extensión
 * es otro binario y lo recibe del plugin `plugins/withPrivacidadDelWidget.js`. Se prueba sin generar el proyecto.
 * Si falla: `ios.privacyManifests` en `app.json` o el plugin se perdieron; sin ellos la compilación de iPhone queda rechazada.
 */
import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import path from 'path';

const raiz = path.resolve(__dirname, '..', '..');
const expo = JSON.parse(fs.readFileSync(path.join(raiz, 'app.json'), 'utf-8')).expo as Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require(path.join(raiz, 'plugins', 'withPrivacidadDelWidget.js')) as {
  xmlDelManifiesto: () => string;
  aplicarAlProyecto: (proyecto: any, nombre?: string) => any;
  NOMBRE_DEL_TARGET: string;
};
const plugins: unknown[] = expo.plugins;
const nombreDe = (p: unknown) => (Array.isArray(p) ? p[0] : p);

/** Un proyecto de Xcode mínimo, con la forma que usa el plugin (sin generar nada). */
function proyectoFalso(conFaseDeRecursos = false) {
  let n = 0;
  const objetos: any = {
    PBXFileReference: {},
    PBXBuildFile: {},
    PBXGroup: { G1: { children: [] }, G1_comment: 'ExpoWidgetsTarget' },
    PBXResourcesBuildPhase: conFaseDeRecursos ? { R1: { files: [] } } : {},
  };
  const objetivo = { name: 'ExpoWidgetsTarget', buildPhases: conFaseDeRecursos ? [{ value: 'R1' }] : [] };
  const proyecto: any = {
    hash: { project: { objects: objetos } },
    pbxNativeTargetSection: () => ({ T1: objetivo, T1_comment: 'ExpoWidgetsTarget' }),
    pbxBuildFileSection: () => objetos.PBXBuildFile,
    generateUuid: () => `U${++n}`,
    findPBXGroupKey: () => 'G1',
    addBuildPhase: (_a: unknown, _t: string, _n: string, uuid: string) => {
      objetos.PBXResourcesBuildPhase.R1 = { files: [] };
      (objetivo.buildPhases as any[]).push({ value: 'R1' });
      expect(uuid).toBe('T1');
    },
  };
  return { proyecto, objetos };
}

describe('manifiesto de privacidad en iPhone', () => {
  // spec 060 FR-020
  it('la app lo declara en ios.privacyManifests: UserDefaults con la razón del App Group', () => {
    const tipos = expo.ios.privacyManifests.NSPrivacyAccessedAPITypes as { NSPrivacyAccessedAPIType: string; NSPrivacyAccessedAPITypeReasons: string[] }[];
    const userDefaults = tipos.find(t => t.NSPrivacyAccessedAPIType === 'NSPrivacyAccessedAPICategoryUserDefaults');
    expect(userDefaults).toBeDefined();
    expect(userDefaults!.NSPrivacyAccessedAPITypeReasons).toEqual(expect.arrayContaining(['1C8F.1']));
  });

  // spec 060 FR-021
  it('la extensión del widget lleva su propio manifiesto: el plugin está en app.json y antes de expo-widgets', () => {
    const nombres = plugins.map(nombreDe);
    const propio = nombres.indexOf('./plugins/withPrivacidadDelWidget');
    const widgets = nombres.indexOf('expo-widgets');
    expect(widgets).toBeGreaterThanOrEqual(0);
    expect(propio).toBeGreaterThanOrEqual(0);
    // Los mods de Expo corren en orden inverso: tiene que ir antes para correr cuando el target ya existe.
    expect(propio).toBeLessThan(widgets);
  });

  // spec 060 FR-021
  it('el manifiesto de la extensión no rastrea, no recolecta datos y declara solo UserDefaults de App Group (1C8F.1)', () => {
    const xml = plugin.xmlDelManifiesto();
    expect(xml).toMatch(/<key>NSPrivacyTracking<\/key>\s*<false\/>/);
    expect(xml).toMatch(/<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/);
    expect(xml).toMatch(/NSPrivacyAccessedAPICategoryUserDefaults/);
    expect(xml).toMatch(/<string>1C8F\.1<\/string>/);
    expect(xml.match(/NSPrivacyAccessedAPICategory/g)).toHaveLength(1);
  });

  // spec 060 FR-021
  it('el plugin crea la fase de recursos del target del widget y le pone el archivo, una sola vez', () => {
    const { proyecto, objetos } = proyectoFalso();
    plugin.aplicarAlProyecto(proyecto);
    plugin.aplicarAlProyecto(proyecto); // idempotente
    expect(objetos.PBXResourcesBuildPhase.R1.files).toHaveLength(1);
    expect(Object.values(objetos.PBXFileReference).filter(v => typeof v === 'object')).toHaveLength(1);
    expect(objetos.PBXGroup.G1.children).toHaveLength(1);
    const [archivo] = Object.values(objetos.PBXBuildFile).filter(v => typeof v === 'object') as { fileRef: string }[];
    expect(objetos.PBXFileReference[archivo.fileRef].path).toBe('"PrivacyInfo.xcprivacy"');
  });

  // spec 060 FR-021
  it('si el target ya tiene fase de recursos, la reutiliza; y si no existe el target, avisa claro', () => {
    const { proyecto, objetos } = proyectoFalso(true);
    plugin.aplicarAlProyecto(proyecto);
    expect(objetos.PBXResourcesBuildPhase.R1.files).toHaveLength(1);
    expect(() => plugin.aplicarAlProyecto(proyecto, 'OtroTarget')).toThrow(/no encuentro el target OtroTarget/);
  });

  // spec 060 FR-022
  it('la extensión y el App Group siguen siendo los que el manifiesto supone', () => {
    const widgets = plugins.find(p => nombreDe(p) === 'expo-widgets') as [string, Record<string, unknown>];
    expect(widgets[1].bundleIdentifier).toBe('com.renaser.app.widgets');
    expect(widgets[1].groupIdentifier).toBe('group.com.renaser.app');
    expect(plugin.NOMBRE_DEL_TARGET).toBe('ExpoWidgetsTarget');
  });
});
