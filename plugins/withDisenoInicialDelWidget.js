/**
 * Diseño inicial del widget de Android (spec 059, FR-016).
 *
 * Por qué: `react-native-android-widget` escribe en cada `widgetprovider_*.xml` `android:initialLayout="@layout/rn_widget"`, que es el
 * lienzo vacío donde después se dibuja el widget. Hasta que la tarea de JavaScript lo pinta, el launcher enseña su recuadro gris lila con
 * el ícono de la app. Esa tarea no corre si el teléfono acaba de reiniciarse (en debug, sin Metro) o si el widget recién se agrega y el
 * proceso tarda en arrancar: el widget se quedaba así. Este plugin cambia ese diseño inicial por una tarjeta con la marca (crema y oro, o
 * negro y oro de noche) y «Abre NaSer para ver tus acciones»; en cuanto la tarea pinta, el diseño real lo reemplaza.
 *
 * Usa `withFinalizedMod`, que corre después de todos los demás mods, así que el archivo del proveedor ya existe sin importar el orden.
 * Las funciones puras están exportadas para probarlas sin generar el proyecto (`src/__tests__/disenoInicialDelWidget.test.ts`).
 */
const fs = require('fs');
const path = require('path');
const { createRunOncePlugin, withFinalizedMod } = require('@expo/config-plugins');

const LAYOUT_ORIGINAL = '@layout/rn_widget';
const LAYOUT_INICIAL = '@layout/widget_inicial';
const TEXTO_INICIAL = 'Abre NaSer para ver tus acciones';

/** El XML del proveedor, con el diseño inicial propio. Si ya lo tiene, lo deja igual. */
function proveedorConDisenoInicial(xml) {
  return xml.replace(`android:initialLayout="${LAYOUT_ORIGINAL}"`, `android:initialLayout="${LAYOUT_INICIAL}"`);
}

function xmlDelLayout() {
  return `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@android:id/background"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_inicial_fondo"
    android:padding="16dp">

    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_gravity="center"
        android:gravity="center"
        android:text="${TEXTO_INICIAL}"
        android:textColor="@color/widget_inicial_texto"
        android:textSize="15sp"
        android:textStyle="bold" />
</FrameLayout>
`;
}

/** La tarjeta de fondo: degradado diagonal con esquinas de 22 dp (las del widget real). */
function xmlDelFondo(inicio, fin, borde) {
  return `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="315" android:startColor="${inicio}" android:endColor="${fin}" />
    <corners android:radius="22dp" />
    <stroke android:width="1dp" android:color="${borde}" />
</shape>
`;
}

function xmlDeColores(texto) {
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="widget_inicial_texto">${texto}</color>
</resources>
`;
}

const ARCHIVOS = () => ({
  'layout/widget_inicial.xml': xmlDelLayout(),
  'drawable/widget_inicial_fondo.xml': xmlDelFondo('#FFF6E6', '#F3D9A4', '#33B89A55'),
  'drawable-night/widget_inicial_fondo.xml': xmlDelFondo('#1B1814', '#0E0C0A', '#55C9A24D'),
  'values/widget_inicial_colores.xml': xmlDeColores('#4A453D'),
  'values-night/widget_inicial_colores.xml': xmlDeColores('#F6F4EE'),
});

const withDisenoInicialDelWidget = config =>
  withFinalizedMod(config, [
    'android',
    async cfg => {
      const res = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      for (const [ruta, contenido] of Object.entries(ARCHIVOS())) {
        const destino = path.join(res, ruta);
        fs.mkdirSync(path.dirname(destino), { recursive: true });
        fs.writeFileSync(destino, contenido);
      }
      const xmlDir = path.join(res, 'xml');
      if (fs.existsSync(xmlDir)) {
        for (const nombre of fs.readdirSync(xmlDir).filter(n => /^widgetprovider_.*\.xml$/.test(n))) {
          const archivo = path.join(xmlDir, nombre);
          fs.writeFileSync(archivo, proveedorConDisenoInicial(fs.readFileSync(archivo, 'utf-8')));
        }
      }
      return cfg;
    },
  ]);

module.exports = createRunOncePlugin(withDisenoInicialDelWidget, 'renaser-diseno-inicial-del-widget', '1.0.0');
module.exports.proveedorConDisenoInicial = proveedorConDisenoInicial;
module.exports.xmlDelLayout = xmlDelLayout;
module.exports.ARCHIVOS = ARCHIVOS;
module.exports.LAYOUT_ORIGINAL = LAYOUT_ORIGINAL;
module.exports.LAYOUT_INICIAL = LAYOUT_INICIAL;
module.exports.TEXTO_INICIAL = TEXTO_INICIAL;
