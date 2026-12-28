#!/bin/bash
# olvidar-cumplido.sh <id del hábito>: borra del emulador la nota «este hábito se cumplió hoy» (`cumplidoDeHoy.ts`). Cierra la app.
# Sirve para repetir una alarma el mismo día después de que otro flujo registró ese hábito. Solo en un build debug (`run-as`).
set -eu
HABITO=${1:?falta el id del hábito}
APP=com.renaser.app
D=$(mktemp -d); trap 'rm -r "$D"' EXIT
adb shell am force-stop $APP
adb exec-out run-as $APP cat databases/RKStorage > "$D/db"
adb shell run-as $APP ls databases | grep -q 'RKStorage-wal' && adb exec-out run-as $APP cat databases/RKStorage-wal > "$D/db-wal"
python3 -I - "$D/db" "$HABITO" <<'P'
import sqlite3, sys
c = sqlite3.connect(sys.argv[1])
n = c.execute("delete from catalystLocalStorage where key like 'renaser.habitos.cumplido.%.' || ?", (sys.argv[2],)).rowcount
c.commit(); c.execute('pragma wal_checkpoint(truncate)'); c.execute('pragma journal_mode=delete'); c.close()
print('notas de cumplido borradas:', n)
P
adb push "$D/db" /data/local/tmp/rk >/dev/null
adb shell "run-as $APP cp /data/local/tmp/rk databases/RKStorage; run-as $APP rm -f databases/RKStorage-wal databases/RKStorage-shm; rm /data/local/tmp/rk"
