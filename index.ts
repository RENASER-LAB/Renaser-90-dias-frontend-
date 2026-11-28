// Primero de todo: el tope de la letra del sistema (ver src/theme/topeDeLetra.ts).
import './src/theme/topeDeLetraGlobal';

import { registerRootComponent } from 'expo';

import App from './App';
import { Platform } from 'react-native';

import { definirTareaDeLaCarrera } from './src/features/carrera/servicios/tareaDeUbicacion';

// Spec 042: la tarea del GPS de la carrera se define al cargar la app (regla de expo-task-manager): Android la vuelve a llamar
// aunque la pantalla de la carrera no esté abierta. Solo Android; en la web no hace nada.
definirTareaDeLaCarrera();

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

// Spec 059: la tarea que pinta el widget de acciones de hoy. Se registra al cargar el bundle (Android lo carga en segundo plano para
// pintar el widget aunque la app esté cerrada). Se carga con `require` para que web e iPhone no traigan el módulo nativo de Android.
if (Platform.OS === 'android') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { registerWidgetTaskHandler } = require('react-native-android-widget') as typeof import('react-native-android-widget');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { tareaDelWidget } = require('./src/features/widget/android/tareaDelWidget') as typeof import('./src/features/widget/android/tareaDelWidget');
  registerWidgetTaskHandler(tareaDelWidget);
}
