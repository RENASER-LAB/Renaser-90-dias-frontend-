#!/bin/bash
# preparar.sh <CLAVE_DE_SISTEMA | accion:TÍTULO> [permitir|negar] [minutos-antes]
# Deja una alarma a ~4 minutos en la base LOCAL de pruebas (la app la programa al abrirse) y deja dados los permisos de las
# alarmas (con `negar`, todos menos el de pantalla completa). Mismas variables y seguros que `comun/estado-de-hoy.sh`. La hora es la del emulador.
# Con `minutos-antes` el hábito queda SOLO con ese aviso de antes: el de la hora lo agrega la app (spec 062 FR-030).
set -eu
QUE=${1:?falta el hábito (GYM, WAKE_UP…) o accion:Título}
PERMISO=${2:-permitir}
ANTES=${3:-0}
CONTENEDOR=${E2E_CONTENEDOR:-renaser-db}
BASE=${E2E_BASE:-renaser_e2e_final}
CORREO=${E2E_CORREO:-ef-aprendiz-escuela@renaser.test}
case "$BASE" in renaser_e2e*) ;; *) echo "la base $BASE no es de pruebas (renaser_e2e*)" >&2; exit 2;; esac
# Con los demás permisos dados, la pantalla «Activa tus alarmas» no tapa la app (spec 062 FR-029).
"$(dirname "$0")/permisos.sh" $([ "$PERMISO" = negar ] && echo sin-pantalla-completa)
segundos=$(adb shell date +%s | tr -d '\r')
HORA=$(TZ=America/Lima date -d "@$((segundos + ${E2E_FALTAN:-240}))" +%H:%M)
sql() { docker exec -i "$CONTENEDOR" psql -U postgres -d "$BASE" -v ON_ERROR_STOP=1 -At -c "set search_path=renaser; $1"; }
QUIEN="(select id from usuarios where email='$CORREO')"
if [ "${QUE#accion:}" != "$QUE" ]; then
  titulo=${QUE#accion:}; titulo=${titulo//\'/\'\'}
  sql "update rocas_diarias set hora_inicio='$HORA', completada=false, completada_en=null, puntos_otorgados=0 where participante_id=$QUIEN and titulo='$titulo' and fecha=(now() at time zone 'America/Lima')::date"
else
  clave=${QUE//\'/\'\'}
  .maestro/comun/horario-de-prueba.sh "A_LAS_${HORA/:/}" "$clave"
  sql "update preferencias_horario set recordatorio_activo=true, minutos_recordatorio=$ANTES, antelaciones_recordatorio='{$ANTES}' where participante_id=$QUIEN and habito_id in (select id from habitos where clave_sistema='$clave' or titulo='$clave')"
  .maestro/comun/estado-de-hoy.sh PENDIENTE "$clave"
  # Con la foto de otra corrida del día la app no abre la cámara: cierra el hábito, porque ya tiene su evidencia.
  sql "delete from evidencias where registro_habito_id in (select r.id from registros_habito r join habitos h on h.id=r.habito_id where r.participante_id=$QUIEN and r.fecha_ejecucion=(now() at time zone 'America/Lima')::date and (h.clave_sistema='$clave' or h.titulo='$clave'))"
  # El teléfono también anota lo que se cumplió hoy y ya no lo hace sonar: si otro flujo registró este hábito, se le olvida la nota.
  habito=$(sql "select id from habitos where clave_sistema='$clave' or titulo='$clave' limit 1" | tail -1)
  "$(dirname "$0")/olvidar-cumplido.sh" "$habito"
fi
echo "alarma de $QUE a las $HORA"
