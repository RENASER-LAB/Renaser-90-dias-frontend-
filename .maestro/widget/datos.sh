#!/usr/bin/env bash
# Datos del E2E del widget de acciones de hoy (spec 059). SOLO la base LOCAL `renaser_e2e_plan` (se niega con otra que no empiece con renaser_e2e).
#   datos.sh tres-ejes     Día 1, tres acciones de HOY sin cumplir y sin hora, una por eje (las tres «verdes», sin candados):
#                          «Caminar 30 minutos» (Cuerpo), «Llamar a 3 clientes» (Negocio) y «Cena sin celular» (Relaciones).
#   datos.sh cumplidas     Cuántas acciones de hoy hay cumplidas, por título (para comprobar lo que dejó la app).
#   datos.sh fecha         Imprime la fecha de hoy en Lima (la que lleva el enlace del widget: renaser://objetivos/AAAA-MM-DD?eje=).
#   datos.sh sql "<consulta>"
# Se usa con la cuenta e2e-ap-web@renaser.test (con sus objetivos de 90 días: uno por eje).
set -euo pipefail
BASE=${E2E_BASE:-renaser_e2e_plan}; CUENTA=${E2E_CORREO:-e2e-ap-web@renaser.test}
[[ $BASE == renaser_e2e* ]] || { echo "Solo bases renaser_e2e*" >&2; exit 2; }
psql_() { docker exec -i renaser-db psql -U postgres -d "$BASE" -v ON_ERROR_STOP=1 -X "$@"; }
U="(SELECT id FROM renaser.usuarios WHERE email='$CUENTA')"
HOY="((now() AT TIME ZONE 'America/Lima')::date)"
case ${1:-} in
  tres-ejes)
    psql_ <<SQL
UPDATE renaser.participantes_programa SET fecha_inicio=$HOY, dia_programa=1, dia_programa_avanzado_el=$HOY, dias_ajuste_programa=0, programa_completado=false, programa_completado_en=NULL, dia_post_programa=0 WHERE usuario_id=$U;
DELETE FROM renaser.entradas_diario WHERE participante_id=$U AND tipo='EVALUACION_DIA';
DELETE FROM renaser.rocas_diarias WHERE participante_id=$U;
DELETE FROM renaser.rocas_semanales WHERE roca_maestra_id IN (SELECT id FROM renaser.rocas_maestras WHERE participante_id=$U);
-- La semana 1 armada en cada eje (si no, Plan esconde las acciones: «Arma tu semana»).
INSERT INTO renaser.rocas_semanales (roca_maestra_id, numero_semana, titulo)
SELECT m.id, 1, 'Semana 1' FROM renaser.rocas_maestras m WHERE m.participante_id=$U;
INSERT INTO renaser.rocas_diarias (participante_id, fecha, posicion, titulo, color, puntaje_impacto, eje, roca_semanal_id)
SELECT $U, $HOY, 1, v.titulo, 'VERDE'::renaser.color_pareto, 5, m.eje, s.id
FROM (VALUES ('CUERPO', 'Caminar 30 minutos'), ('TRABAJO', 'Llamar a 3 clientes'), ('RELACIONES', 'Cena sin celular')) AS v(eje, titulo)
JOIN renaser.rocas_maestras m ON m.participante_id=$U AND m.eje = v.eje::renaser.eje_objetivo
JOIN renaser.rocas_semanales s ON s.roca_maestra_id = m.id AND s.numero_semana = 1;
SQL
  ;;
  cumplidas) psql_ -At -c "SELECT titulo || ' | ' || completada FROM renaser.rocas_diarias WHERE participante_id=$U AND fecha=$HOY ORDER BY eje" ;;
  fecha) psql_ -At -c "SELECT $HOY" ;;
  sql) psql_ -c "$2" ;;
  *) echo "uso: datos.sh tres-ejes|cumplidas|fecha|sql" >&2; exit 2 ;;
esac
