/**
 * Declara `android.hardware.screen.portrait` como función NO obligatoria (issue #252).
 *
 * Por qué: la orientación fija (`"orientation": "portrait"` en `app.json`) hace que Android deduzca esa función como obligatoria, y
 * Play Console avisa que restringe en qué equipos se puede instalar la app. La app sigue en vertical; solo deja de exigirla.
 */
const { createRunOncePlugin, withAndroidManifest } = require('@expo/config-plugins');

const FUNCION = 'android.hardware.screen.portrait';

/** Deja una sola entrada de la función, con `required="false"`. Idempotente. */
function conPantallaVerticalOpcional(documento) {
  const { manifest } = documento;
  const otras = (manifest['uses-feature'] || []).filter(f => f.$['android:name'] !== FUNCION);
  manifest['uses-feature'] = [...otras, { $: { 'android:name': FUNCION, 'android:required': 'false' } }];
  return documento;
}

const withPantallaVerticalOpcional = config =>
  withAndroidManifest(config, cfg => {
    cfg.modResults = conPantallaVerticalOpcional(cfg.modResults);
    return cfg;
  });

module.exports = createRunOncePlugin(withPantallaVerticalOpcional, 'renaser-pantalla-vertical-opcional', '1.0.0');
module.exports.conPantallaVerticalOpcional = conPantallaVerticalOpcional;
module.exports.FUNCION = FUNCION;
