#!/usr/bin/env node
/**
 * Hace que `react-native-maps` (1.27.2) no tumbe la app al quitar un mapa de la pantalla (issue #263, 2026-11-26).
 *
 * EL PROBLEMA. Al volver con el gesto atrás, React Native quita la vista del mapa y Android llama a
 * `MapView.onDetachedFromWindow`, que pausa el mapa con `onPause()` (play-services-maps). Si Google Maps ya destruyó su lado
 * (`doDestroy` por el ciclo de vida de la actividad, o por `onDropViewInstance`), `DeferredLifecycleHelper.onPause` lanza
 * `NullPointerException` (su lista de pendientes ya es nula). Esa excepción sube por `removeViewAt` de Fabric y cierra la app.
 * La librería ya tiene la bandera `destroyed`, pero `onDetachedFromWindow` no la mira, y 1.29.x (la última 1.x) sigue igual.
 *
 * EL ARREGLO. En `onDetachedFromWindow`, no se pausa un mapa ya destruido y cualquier fallo al pausar se registra en el log en
 * vez de subir (el resto de la limpieza, quitar el grupo y soltar el observador, tiene que seguir corriendo).
 *
 * `react-native-maps` no es un módulo precompilado: su Java se compila con la app, así que el parche llega con la próxima
 * build nativa (no por EAS Update). ES IDEMPOTENTE (marca al principio), falla FUERTE si el Java ya no trae el fragmento y no
 * toca nada si la versión instalada es otra. Prueba: `src/__tests__/mapaAlDesmontar.test.ts`.
 */
const fs = require('fs');
const path = require('path');

const VERSION = '1.27.2';

const MARCA = '// [renaser] mapa al desmontar, issue #263 (scripts/arreglar-mapa-al-desmontar.js)';

const ARCHIVO = 'android/src/main/java/com/rnmaps/maps/MapView.java';

const ORIGINAL = `            // Pause safely if not already paused
            if (!paused) {
                onPause();
                paused = true;
            }
        }

        // These operations don't need synchronization
`;

const NUEVO = `            // Pause safely if not already paused
            // [renaser] issue #263: un mapa ya destruido no se pausa, y si pausar falla no se cae la app.
            if (!paused) {
                try {
                    if (!destroyed) {
                        onPause();
                    }
                } catch (Exception e) {
                    Log.e("MapView", "Error pausing in onDetachedFromWindow: " + e.getMessage());
                }
                paused = true;
            }
        }

        // These operations don't need synchronization
`;

function veces(donde, texto) {
  return donde.split(texto).length - 1;
}

/** Devuelve: 'sin-paquete' | 'otra-version' | 'ya-aplicado' | 'aplicado'. */
function aplicar(raiz) {
  const pkg = path.join(raiz, 'package.json');
  if (!fs.existsSync(pkg)) return 'sin-paquete';
  if (JSON.parse(fs.readFileSync(pkg, 'utf8')).version !== VERSION) return 'otra-version';
  const archivo = path.join(raiz, ARCHIVO);
  if (!fs.existsSync(archivo)) {
    throw new Error(`[renaser] react-native-maps ${VERSION}: falta ${ARCHIVO}; revisa scripts/arreglar-mapa-al-desmontar.js`);
  }
  const java = fs.readFileSync(archivo, 'utf8');
  if (java.includes(MARCA)) return 'ya-aplicado';
  if (veces(java, ORIGINAL) !== 1) {
    throw new Error(
      `[renaser] react-native-maps ${VERSION}: no encuentro la pausa de onDetachedFromWindow en MapView.java; ` +
        'revisa scripts/arreglar-mapa-al-desmontar.js',
    );
  }
  fs.writeFileSync(archivo, `${MARCA}\n${java.replace(ORIGINAL, () => NUEVO)}`);
  return 'aplicado';
}

module.exports = { aplicar, MARCA, ORIGINAL, NUEVO };

if (require.main === module) {
  const resultado = aplicar(path.join(__dirname, '..', 'node_modules', 'react-native-maps'));
  if (resultado === 'aplicado') {
    console.log('[renaser] react-native-maps: quitar un mapa destruido ya no lanza NullPointerException (#263)');
  } else if (resultado === 'otra-version') {
    console.log(`[renaser] react-native-maps no es ${VERSION}: revisa si onDetachedFromWindow sigue igual y ajusta o quita este script`);
  }
}
