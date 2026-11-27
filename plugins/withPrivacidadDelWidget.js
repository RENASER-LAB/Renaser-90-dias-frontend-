/**
 * Manifiesto de privacidad (`PrivacyInfo.xcprivacy`) de la extensión del widget de iPhone (spec 060, cumplimiento de tiendas).
 *
 * Por qué: el plugin `expo-widgets` crea la extensión `ExpoWidgetsTarget` (`com.renaser.app.widgets`) y guarda la copia de las
 * acciones de hoy en `UserDefaults` del App Group `group.com.renaser.app`. Esa API es de «razón requerida»
 * (`NSPrivacyAccessedAPICategoryUserDefaults`): desde mayo de 2024 Apple rechaza la carga si un binario la usa sin declarar su razón
 * (ITMS-91053, `APPLE-PRIVACY-MANIFEST-MISSING`). `ios.privacyManifests` de `app.json` solo escribe el manifiesto de la APP; la
 * extensión es otro binario y necesita el suyo, en su propio target. Este plugin lo escribe y lo pone en la fase de recursos
 * del target de la extensión (esa extensión no trae fase de recursos: se la crea).
 *
 * Debe ir en `plugins` ANTES de `expo-widgets`: los mods de Expo corren en orden inverso, así este corre cuando el target ya existe.
 *
 * Las funciones puras están exportadas para probarlas sin generar el proyecto (`src/__tests__/manifiestoDePrivacidadDelWidget.test.ts`).
 */
const fs = require('fs');
const path = require('path');
const { createRunOncePlugin, withXcodeProject, withDangerousMod } = require('@expo/config-plugins');

const NOMBRE_DEL_TARGET = 'ExpoWidgetsTarget';
const NOMBRE_DEL_ARCHIVO = 'PrivacyInfo.xcprivacy';
/** `1C8F.1`: leer y escribir en UserDefaults del mismo App Group (el widget y la app comparten las acciones de hoy). */
const RAZON_USERDEFAULTS_APP_GROUP = '1C8F.1';

/** El XML del manifiesto: sin rastreo, sin datos recolectados, y solo UserDefaults de App Group como API de razón requerida. */
function xmlDelManifiesto() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>NSPrivacyTracking</key>
	<false/>
	<key>NSPrivacyTrackingDomains</key>
	<array/>
	<key>NSPrivacyCollectedDataTypes</key>
	<array/>
	<key>NSPrivacyAccessedAPITypes</key>
	<array>
		<dict>
			<key>NSPrivacyAccessedAPIType</key>
			<string>NSPrivacyAccessedAPICategoryUserDefaults</string>
			<key>NSPrivacyAccessedAPITypeReasons</key>
			<array>
				<string>${RAZON_USERDEFAULTS_APP_GROUP}</string>
			</array>
		</dict>
	</array>
</dict>
</plist>
`;
}

/** Busca el target por nombre en el proyecto de Xcode (ya parseado). */
function uuidDelTarget(proyecto, nombre) {
  const objetivos = proyecto.pbxNativeTargetSection();
  return Object.keys(objetivos).find(k => !k.endsWith('_comment') && objetivos[k].name === nombre);
}

/** ¿El target ya lleva el manifiesto en su fase de recursos? (idempotencia) */
function yaLoLleva(proyecto, uuid) {
  const fases = proyecto.hash.project.objects.PBXResourcesBuildPhase || {};
  const archivos = proyecto.pbxBuildFileSection();
  const objetivo = proyecto.pbxNativeTargetSection()[uuid];
  return (objetivo.buildPhases || []).some(f => {
    const fase = fases[f.value];
    return !!fase && (fase.files || []).some(a => (archivos[a.value] || {}).fileRef_comment === NOMBRE_DEL_ARCHIVO);
  });
}

/** Pone `ExpoWidgetsTarget/PrivacyInfo.xcprivacy` en una fase de recursos del target de la extensión. Idempotente. */
function aplicarAlProyecto(proyecto, nombreDelTarget = NOMBRE_DEL_TARGET) {
  const uuid = uuidDelTarget(proyecto, nombreDelTarget);
  if (!uuid) throw new Error(`withPrivacidadDelWidget: no encuentro el target ${nombreDelTarget} (¿va este plugin antes que expo-widgets?)`);
  if (yaLoLleva(proyecto, uuid)) return proyecto;

  const objetivo = proyecto.pbxNativeTargetSection()[uuid];
  const fases = proyecto.hash.project.objects.PBXResourcesBuildPhase || {};
  const tieneFase = (objetivo.buildPhases || []).some(f => fases[f.value]);
  if (!tieneFase) proyecto.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', uuid, 'app_extension', '""');

  // Se arma a mano (referencia, archivo de compilación, grupo y fase) porque `addFile` de xcode no deja un UUID de compilación usable
  // y escribe la ruta repetida (el grupo ya apunta a la carpeta del target).
  const objetos = proyecto.hash.project.objects;
  const uuidDeLaReferencia = proyecto.generateUuid();
  const uuidDelArchivo = proyecto.generateUuid();
  objetos.PBXFileReference[uuidDeLaReferencia] = {
    isa: 'PBXFileReference',
    lastKnownFileType: 'text.xml',
    name: `"${NOMBRE_DEL_ARCHIVO}"`,
    path: `"${NOMBRE_DEL_ARCHIVO}"`,
    sourceTree: '"<group>"',
  };
  objetos.PBXFileReference[`${uuidDeLaReferencia}_comment`] = NOMBRE_DEL_ARCHIVO;
  objetos.PBXBuildFile[uuidDelArchivo] = { isa: 'PBXBuildFile', fileRef: uuidDeLaReferencia, fileRef_comment: NOMBRE_DEL_ARCHIVO };
  objetos.PBXBuildFile[`${uuidDelArchivo}_comment`] = `${NOMBRE_DEL_ARCHIVO} in Resources`;
  const claveDelGrupo = proyecto.findPBXGroupKey({ name: nombreDelTarget });
  if (!claveDelGrupo) throw new Error(`withPrivacidadDelWidget: no encuentro el grupo ${nombreDelTarget}`);
  objetos.PBXGroup[claveDelGrupo].children.push({ value: uuidDeLaReferencia, comment: NOMBRE_DEL_ARCHIVO });
  const faseDelTarget = proyecto.pbxNativeTargetSection()[uuid].buildPhases.find(f => (objetos.PBXResourcesBuildPhase || {})[f.value]);
  objetos.PBXResourcesBuildPhase[faseDelTarget.value].files.push({ value: uuidDelArchivo, comment: `${NOMBRE_DEL_ARCHIVO} in Resources` });
  return proyecto;
}

const conArchivo = config =>
  withDangerousMod(config, [
    'ios',
    async cfg => {
      const carpeta = path.join(cfg.modRequest.platformProjectRoot, NOMBRE_DEL_TARGET);
      fs.mkdirSync(carpeta, { recursive: true });
      fs.writeFileSync(path.join(carpeta, NOMBRE_DEL_ARCHIVO), xmlDelManifiesto());
      return cfg;
    },
  ]);

const conProyecto = config =>
  withXcodeProject(config, cfg => {
    cfg.modResults = aplicarAlProyecto(cfg.modResults);
    return cfg;
  });

const withPrivacidadDelWidget = config => conProyecto(conArchivo(config));

module.exports = createRunOncePlugin(withPrivacidadDelWidget, 'renaser-privacidad-del-widget', '1.0.0');
module.exports.xmlDelManifiesto = xmlDelManifiesto;
module.exports.aplicarAlProyecto = aplicarAlProyecto;
module.exports.NOMBRE_DEL_TARGET = NOMBRE_DEL_TARGET;
module.exports.NOMBRE_DEL_ARCHIVO = NOMBRE_DEL_ARCHIVO;
module.exports.RAZON_USERDEFAULTS_APP_GROUP = RAZON_USERDEFAULTS_APP_GROUP;
