/**
 * Spec 062 (iPhone): los App Intents de la alarma viven en el pod `RenaserAlarmas`. Para que Xcode los anote en la app,
 * el destino de la app declara un `AppIntentsPackage` que incluye el del pod. No crea ningún destino nuevo.
 */
const fs = require('fs');
const path = require('path');
const { IOSConfig, withXcodeProject } = require('expo/config-plugins');

const ARCHIVO = 'PaqueteDeIntentsDeRenaser.swift';

// `internal import`: así lo importa el `ExpoModulesProvider.swift` que genera Expo, y Swift no deja mezclarlo con un `import` a secas.
const CONTENIDO = `import AppIntents
internal import RenaserAlarmas

@available(iOS 17.0, *)
struct PaqueteDeIntentsDeLaApp: AppIntentsPackage {
  static var includedPackages: [any AppIntentsPackage.Type] {
    [PaqueteDeRenaserAlarmas.self]
  }
}
`;

module.exports = function withAlarmKit(config) {
  return withXcodeProject(config, proyecto => {
    const { platformProjectRoot, projectName } = proyecto.modRequest;
    fs.writeFileSync(path.join(platformProjectRoot, projectName, ARCHIVO), CONTENIDO);
    const ruta = `${projectName}/${ARCHIVO}`;
    if (!proyecto.modResults.hasFile(ruta)) {
      IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath: ruta, groupName: projectName, project: proyecto.modResults });
    }
    return proyecto;
  });
};
