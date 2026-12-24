#!/bin/bash
# permisos.sh [sin-pantalla-completa]: deja los permisos de las alarmas dados, o todos menos «Notificaciones en pantalla completa».
# Se usa `--uid`: el ajuste del teléfono guarda el permiso por uid y ese modo le gana al de paquete.
set -eu
P=com.renaser.app
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
for o in SYSTEM_ALERT_WINDOW SCHEDULE_EXACT_ALARM USE_FULL_SCREEN_INTENT; do
  adb shell appops set $P $o allow
  adb shell appops set --uid $P $o allow
done
if [ "${1:-}" = sin-pantalla-completa ]; then adb shell appops set --uid $P USE_FULL_SCREEN_INTENT deny; fi
