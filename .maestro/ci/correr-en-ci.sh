#!/bin/bash
# Corre los flujos de humo (.maestro/humo-ci.txt) en el emulador del CI (.github/workflows/e2e.yml). Lo llama
# android-emulator-runner cuando el emulador ya arrancó; el backend (con la base sembrada por siembra.sql) y Metro ya están
# levantados en el runner. Entra con correr.sh, el mismo corredor de local: la sesión se abre por adb y cada flujo dice su cuenta.
#
# Uso: APK=<ruta del APK debug> E2E_*_EMAIL/PASSWORD=… .maestro/ci/correr-en-ci.sh
set -u
cd "$(dirname "$0")/../.."
ARTEFACTOS=${ARTEFACTOS:-artefactos-e2e}
export MAESTRO_SALIDA=$ARTEFACTOS/capturas MAESTRO_REPORTE=$ARTEFACTOS/reporte
mkdir -p "$MAESTRO_SALIDA" "$MAESTRO_REPORTE"

adb wait-for-device
# Sin -g: los permisos se piden como en un teléfono nuevo (carrera-gps/04 necesita la ubicación sin conceder).
adb install -r "${APK:?Falta APK}" || exit 1
adb logcat -c
adb logcat -v time > "$ARTEFACTOS/logcat.txt" 2>&1 &
LOGCAT=$!
# La memoria, el disco y el proceso del emulador cada 30 s: si el emulador se cae, aquí se ve por qué.
( while sleep 30; do date +%T; free -m | sed -n 2p; df -h / | tail -1; ps -o pid,rss,etime,args -C qemu-system-x86_64 | cut -c1-120 | tail -n +2; done ) > "$ARTEFACTOS/memoria.txt" 2>&1 &
MEMORIA=$!

mapfile -t flujos < <(grep -vE '^\s*(#|$)' .maestro/humo-ci.txt)
echo "Flujos de humo: ${#flujos[@]}"
inicio=$(date +%s)
.maestro/correr.sh "${flujos[@]}"
estado=$?
echo "Maestro tardó $(( ($(date +%s) - inicio) / 60 )) min"

kill "$LOGCAT" "$MEMORIA" 2>/dev/null
exit "$estado"
