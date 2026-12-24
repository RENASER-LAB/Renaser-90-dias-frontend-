#!/bin/bash
# datos.sh <días-después> [HÁBITO…]: deja la cuenta de prueba con el programa TERMINADO hace esos días (spec 065), en la base LOCAL.
# Quita los registros de hoy que siguen pendientes: el servidor los vuelve a armar al abrir la app, ya como opcionales. No toca lo cumplido
# ni los días anteriores. `en-curso <día>` la devuelve a su programa.
# Variables: E2E_CONTENEDOR=renaser-db, E2E_BASE, E2E_CORREO. Se niega a tocar una base que no sea de pruebas (renaser_e2e*).
set -eu
BASE=${E2E_BASE:-renaser_e2e_final}; CORREO=${E2E_CORREO:-ef-aprendiz-escuela@renaser.test}; CONT=${E2E_CONTENEDOR:-renaser-db}
case "$BASE" in renaser_e2e*) ;; *) echo "la base $BASE no es de pruebas (renaser_e2e*)" >&2; exit 2;; esac
HOY="(now() at time zone 'America/Lima')::date"; U="(select id from usuarios where email='$CORREO')"
q() { docker exec -i "$CONT" psql -U postgres -d "$BASE" -v ON_ERROR_STOP=1 -At -c "set search_path=renaser; $1" | grep -v '^SET' || true; }
if [ "$1" = en-curso ]; then
  q "update participantes_programa set fecha_inicio=$HOY-($2-1), dias_ajuste_programa=0, dia_programa=$2, programa_completado=false, programa_completado_en=null, dia_post_programa=0 where usuario_id=$U"
else
  q "update participantes_programa set fecha_inicio=$HOY-(duracion_dias+$1-1), dias_ajuste_programa=0, dia_programa=duracion_dias, programa_completado=true, programa_completado_en=now()-interval '$1 day', dia_post_programa=$1 where usuario_id=$U"
fi
q "delete from registros_habito where participante_id=$U and fecha_ejecucion=$HOY and estado<>'COMPLETADO'"
shift; for h in "$@"; do case $h in [0-9]*) ;; *) q "delete from registros_habito r using habitos h where h.id=r.habito_id and r.participante_id=$U and r.fecha_ejecucion=$HOY and (h.clave_sistema='$h' or h.titulo='$h')";; esac; done
