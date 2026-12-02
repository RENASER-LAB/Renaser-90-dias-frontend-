-- Siembra de la base del E2E en el CI (.github/workflows/e2e.yml). Corre DESPUÉS de que el backend levantó y Flyway armó el esquema
-- en una base vacía: nada de esto sale de producción ni de una base clonada. Deja dos cuentas de prueba listas para entrar, sin
-- onboarding pendiente, términos por aceptar ni recorrido de bienvenida (los flujos de humo empiezan en las pestañas):
--   e2e-ci-aprendiz@renaser.test  APRENDIZ de la Escuela, en el Día 10 de su programa.
--   e2e-ci-admin@renaser.test     ADMIN con la Escuela como formación activa.
-- La contraseña no vive en el repo: el job la genera en cada corrida y llega como variable de psql (`-v clave=…`). Se cifra con
-- bcrypt dentro de Postgres (pgcrypto) con el prefijo `{bcrypt}` que espera el DelegatingPasswordEncoder del backend.
\set ON_ERROR_STOP on
SET search_path TO renaser, public;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;

BEGIN;

-- Fecha de hoy en Lima: la que usa el backend para el día del programa.
CREATE TEMP TABLE hoy AS SELECT (now() AT TIME ZONE 'America/Lima')::date AS d;

INSERT INTO usuarios (id, email, nombre_completo, rol, estado, hash_contrasena, contrasena_actualizada_en)
VALUES
  ('00000000-0000-4000-8000-00000000c101', 'e2e-ci-aprendiz@renaser.test', 'Aprendiz CI', 'APRENDIZ', 'ACTIVO',
   '{bcrypt}' || public.crypt(:'clave', public.gen_salt('bf', 10)), now()),
  ('00000000-0000-4000-8000-00000000c102', 'e2e-ci-admin@renaser.test', 'Admin CI', 'ADMIN', 'ACTIVO',
   '{bcrypt}' || public.crypt(:'clave', public.gen_salt('bf', 10)), now());

-- El personal necesita una formación activa (spec 022): sin ella ve «Sin formación» y no las pestañas.
INSERT INTO formaciones_personal (usuario_id, formacion, activa)
VALUES ('00000000-0000-4000-8000-00000000c102', 'ESCUELA', true);

-- El programa del aprendiz: empezó hace 9 días (hoy es su Día 10).
INSERT INTO participantes_programa (usuario_id, dia_programa, dia_programa_avanzado_el, fase, fecha_inicio, programa_activado_en,
                                    timezone, formacion, duracion_dias)
SELECT '00000000-0000-4000-8000-00000000c101', 10, d, 'FASE_1_RENACER', d - 9, (d - 10)::timestamptz, 'America/Lima', 'ESCUELA', 90
FROM hoy;

-- Onboarding terminado, con el Pacto firmado y los términos aceptados.
INSERT INTO estado_onboarding (usuario_id, terminos_aceptados_en, pacto_aceptado_en, pacto_firmado_en, iniciado_en,
                               ultima_actividad_en, completado, completado_en)
SELECT u, now() - interval '10 days', now() - interval '10 days', now() - interval '10 days', now() - interval '10 days',
       now() - interval '10 days', true, now() - interval '10 days'
FROM (VALUES ('00000000-0000-4000-8000-00000000c101'::uuid), ('00000000-0000-4000-8000-00000000c102'::uuid)) AS c(u);

-- Cada versión publicada de los términos de la Escuela, aceptada (spec 027: si falta una, la app pide aceptarla antes de entrar).
INSERT INTO aceptaciones_de_terminos (id, usuario_id, version_id, aceptada_en)
SELECT gen_random_uuid(), c.u, t.id, now() - interval '10 days'
FROM terminos_versiones t
CROSS JOIN (VALUES ('00000000-0000-4000-8000-00000000c101'::uuid), ('00000000-0000-4000-8000-00000000c102'::uuid)) AS c(u)
WHERE t.formacion = 'ESCUELA' AND t.estado = 'PUBLICADA';

-- El recorrido de bienvenida (spec 045) sale solo a las cuentas nuevas y obliga a publicar: estas lo dan por terminado.
INSERT INTO recorrido_de_bienvenida (usuario_id, paso, terminado_en, como)
VALUES ('00000000-0000-4000-8000-00000000c101', 5, now(), 'CUENTA_ANTERIOR'),
       ('00000000-0000-4000-8000-00000000c102', 5, now(), 'CUENTA_ANTERIOR');

COMMIT;
