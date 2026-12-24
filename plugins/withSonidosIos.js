/**
 * Mete en el proyecto de iOS los sonidos de `assets/sonidos-ios/*.caf` (issue #340): iOS no acepta MP3 en un aviso.
 *
 * No van en `sounds` de `expo-notifications` porque ese plugin copia cada archivo a las DOS plataformas, y en Android
 * `voz_habito.caf` chocaría en `res/raw` con `voz_habito.mp3` (y el APK cargaría los dos). Este solo toca iOS; para
 * copiar y anotar en Xcode usa la misma función que el plugin de `expo-notifications`.
 *
 * Toma TODOS los `.caf` de la carpeta: sumar un tono no pide tocar este archivo ni `app.json` por segunda vez.
 */
const fs = require('fs');
const path = require('path');
const { withXcodeProject } = require('expo/config-plugins');
const { setNotificationSounds } = require('expo-notifications/plugin/build/withNotificationsIOS');

const CARPETA = 'assets/sonidos-ios';

function sonidosDeIos(raiz) {
  return fs
    .readdirSync(path.join(raiz, CARPETA))
    .filter(archivo => archivo.endsWith('.caf'))
    .sort()
    .map(archivo => `./${CARPETA}/${archivo}`);
}

module.exports = function withSonidosIos(config) {
  return withXcodeProject(config, proyecto => {
    const { projectRoot, projectName } = proyecto.modRequest;
    setNotificationSounds(projectRoot, { sounds: sonidosDeIos(projectRoot), project: proyecto.modResults, projectName });
    return proyecto;
  });
};
module.exports.sonidosDeIos = sonidosDeIos;
