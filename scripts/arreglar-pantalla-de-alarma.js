#!/usr/bin/env node
/**
 * Spec 062 (alarma en pantalla completa): hace que `expo-notifications` (57.0.17) le pase a
 * `modules/renaser-alarmas` cada aviso que lleva `data.pantalla` justo antes de publicarlo, para que le ponga la
 * pantalla completa y el sonido de alarma. El programador sigue siendo UNO: este, el de siempre.
 *
 * Va por reflexión porque `expo-notifications` no depende de ese módulo: sin él, sin `data.pantalla` o ante cualquier
 * error, el aviso sale exactamente como antes.
 *
 * Tiene que correr DESPUÉS de `arreglar-notificacion-de-carrera.js`, que reescribe las líneas donde se ancla. Como los
 * otros parches: idempotente, falla fuerte si el Kotlin de la 57.0.17 cambió y no toca otra versión.
 */
const fs = require('fs');
const path = require('path');

const VERSION = '57.0.17';
const MARCA = '// [renaser] alarma en pantalla completa (scripts/arreglar-pantalla-de-alarma.js)';
const ARCHIVO = 'android/src/main/java/expo/modules/notifications/service/delegates/ExpoPresentationDelegate.kt';

const PUBLICAR_ORIGINAL = `        NotificationManagerCompat.from(context).notify(
          notification.notificationRequest.identifier,
          getNotifyId(notification.notificationRequest),
          androidNotification
        )
`;
const PUBLICAR_NUEVO = `        NotificationManagerCompat.from(context).notify(
          notification.notificationRequest.identifier,
          getNotifyId(notification.notificationRequest),
          renaserPantallaDeAlarma(androidNotification, notification)
        )
`;

const ANCLA = '  private fun getNotificationSoundUri(notification: Notification): Uri? {\n';
const AUXILIAR = `  // [renaser] spec 062. Solo los avisos con \`data.pantalla\`; lo demás, y cualquier fallo, sale como siempre.
  private fun renaserPantallaDeAlarma(aviso: android.app.Notification, notification: Notification): android.app.Notification {
    val pantalla = notification.notificationRequest.content.body?.optJSONObject("pantalla") ?: return aviso
    return try {
      Class.forName("expo.modules.renaseralarmas.pantalla.PantallaDeAlarma")
        .getMethod(
          "adornar",
          Context::class.java,
          android.app.Notification::class.java,
          String::class.java,
          String::class.java,
          Int::class.javaPrimitiveType
        )
        .invoke(
          null,
          context,
          aviso,
          pantalla.toString(),
          notification.notificationRequest.identifier,
          getNotifyId(notification.notificationRequest)
        ) as android.app.Notification
    } catch (e: Exception) {
      Log.w("expo-notifications", "Full screen alarm not available, showing the notification as usual.", e)
      aviso
    }
  }

`;

const EDICIONES = [
  { nombre: 'la publicación del aviso', original: PUBLICAR_ORIGINAL, nuevo: PUBLICAR_NUEVO },
  { nombre: 'getNotificationSoundUri', original: ANCLA, nuevo: AUXILIAR + ANCLA },
];

/** Devuelve lo que hizo: 'sin-paquete' | 'otra-version' | 'ya-aplicado' | 'aplicado'. */
function aplicar(raiz) {
  const pkg = path.join(raiz, 'package.json');
  if (!fs.existsSync(pkg)) return 'sin-paquete';
  if (JSON.parse(fs.readFileSync(pkg, 'utf8')).version !== VERSION) return 'otra-version';
  const archivo = path.join(raiz, ARCHIVO);
  if (!fs.existsSync(archivo)) {
    throw new Error(`[renaser] expo-notifications ${VERSION}: falta ${ARCHIVO}; revisa scripts/arreglar-pantalla-de-alarma.js`);
  }
  let kotlin = fs.readFileSync(archivo, 'utf8');
  if (kotlin.includes(MARCA)) return 'ya-aplicado';
  for (const { nombre, original, nuevo } of EDICIONES) {
    if (kotlin.split(original).length !== 2) {
      throw new Error(
        `[renaser] expo-notifications ${VERSION}: no encuentro ${nombre} en ExpoPresentationDelegate.kt; ` +
          'revisa scripts/arreglar-pantalla-de-alarma.js',
      );
    }
    kotlin = kotlin.replace(original, () => nuevo);
  }
  fs.writeFileSync(archivo, `${MARCA}\n${kotlin}`);
  return 'aplicado';
}

module.exports = { aplicar, MARCA };

if (require.main === module) {
  const resultado = aplicar(path.join(__dirname, '..', 'node_modules', 'expo-notifications'));
  if (resultado === 'aplicado') console.log('[renaser] expo-notifications: las alarmas pueden abrir la pantalla completa');
  else if (resultado === 'otra-version') {
    console.log(`[renaser] expo-notifications no es ${VERSION}: ajusta o quita scripts/arreglar-pantalla-de-alarma.js`);
  }
}
