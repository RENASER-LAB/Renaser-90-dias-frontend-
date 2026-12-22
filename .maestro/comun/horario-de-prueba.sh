#!/bin/bash
# horario-de-prueba.sh <LIMPIO|A_LAS_HHMM|SIN_PROPIO> "<CLAVE_DE_SISTEMA o TÍTULO>" ...
# Deja los horarios de una cuenta de prueba en un estado conocido, en la base LOCAL de pruebas. Lo usan los flujos que cambian la hora, los avisos o crean un
# hábito (línea `# antes:`), para que correrlos dos veces dé lo mismo.
#   LIMPIO      esos hábitos vuelven a la hora del catálogo, sin avisos y sin pausa: borra lo propio de la persona (general, por día, por fecha y lo programado) y, para
#               que el cupo semanal de cambios de hora no dependa de lo que se probó antes, su historial. Con «TODO» alcanza a todos los hábitos de la cuenta.
#   A_LAS_0600  lo mismo que LIMPIO y le deja puesta esa hora, desde ya y sin avisos: para Despertar, que en el catálogo no tiene.
#   SIN_PROPIO  borra los hábitos PROPIOS de la cuenta con ese título (los que crea el flujo) y sus registros. Nunca toca uno del catálogo.
# Variables y seguros, los mismos que `estado-de-hoy.sh`: E2E_CONTENEDOR, E2E_BASE (solo bases que empiecen con `renaser_e2e`) y E2E_CORREO.
set -eu
QUE=${1:?falta qué hacer (LIMPIO|A_LAS_HHMM|SIN_PROPIO)}; shift
case "$QUE" in LIMPIO|SIN_PROPIO|A_LAS_[0-2][0-9][0-5][0-9]) ;; *) echo "no conozco: $QUE" >&2; exit 2;; esac
CONTENEDOR=${E2E_CONTENEDOR:-renaser-db}
BASE=${E2E_BASE:-renaser_e2e_final}
CORREO=${E2E_CORREO:-ef-aprendiz-escuela@renaser.test}
case "$BASE" in renaser_e2e*) ;; *) echo "la base $BASE no es de pruebas (renaser_e2e*)" >&2; exit 2;; esac
QUIEN="(select id from usuarios where email='$CORREO')"
for t in "$@"; do
  titulo=${t//\'/\'\'}
  if [ "$QUE" = SIN_PROPIO ]; then
    cuales="select id from habitos where ambito='PERSONAL' and participante_id=$QUIEN and titulo='$titulo'"
    sql="delete from registros_habito where habito_id in ($cuales); delete from habitos where id in ($cuales);"
  else
    if [ "$t" = TODO ]; then cuales="select id from habitos"; else cuales="select id from habitos where titulo='$titulo' or clave_sistema='$titulo'"; fi
    sql=""
    for tabla in cambios_horario_pendientes horarios_habito_por_fecha horario_semanal_habito preferencias_horario historial_cambios_horario; do
      sql="$sql delete from $tabla where participante_id=$QUIEN and habito_id in ($cuales);"
    done
    sql="$sql update desbloqueos_habito set pausado_en=null, pausado_hasta=null where participante_id=$QUIEN and habito_id in ($cuales) and pausado_en is not null;"
    case "$QUE" in A_LAS_*)
      h=${QUE#A_LAS_}
      sql="$sql insert into preferencias_horario (participante_id, habito_id, hora_disparo, recordatorio_activo) select $QUIEN, id, '${h:0:2}:${h:2:2}', false from habitos where id in ($cuales);";;
    esac
  fi
  n=$(docker exec -i "$CONTENEDOR" psql -U postgres -d "$BASE" -v ON_ERROR_STOP=1 -At -c "set search_path=renaser; begin; $sql commit;" | grep -E '^(DELETE|UPDATE|INSERT) ' | tr '\n' ' ')
  echo "$QUE ${t}: ${n:-nada}"
done
