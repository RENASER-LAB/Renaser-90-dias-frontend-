# Pruebas E2E con Maestro

Regla del dueño: **antes de subir a producción se corre toda esta suite y el E2E con mobile-mcp**, en el emulador y en
local (nunca contra producción).

## Qué hay

- `correr.sh`: corre la suite flujo por flujo. Antes de cada uno limpia la app, la abre y **entra por adb** con la
  cuenta que pide el flujo (`# cuenta: aprendiz|admin`, arriba del archivo).
- `comun/`: subflujos (`ya-adentro`, despejar capas, abrir Cuerpo, tomar una foto con la cámara del emulador).
- `regresion/`: un flujo por caso, ordenados por número. Cada uno dice arriba qué prueba y su precondición.
- `guia-de-ser/` (issue #50): la guía de arranque de SER no se monta sobre el panel de SER y «Ahora no» responde. Pide una
  cuenta de aprendiz con el Día 1 elegido y sin el Pacto firmado; ver su `README.md`.
- `ser-no-tapa/` (issue #224): el fénix de SER y la burbuja de la guía no tapan el final de Plan, Yo, Mi grupo ni la ficha; ver su `README.md`.
- `moderar-muro/` (2026-10-31): ADMIN y ALCHEMIST ocultan, devuelven y eliminan publicaciones del Muro (el «…» de cada tarjeta y
  Administración → Más opciones → «Publicaciones ocultas»); un aprendiz no tiene el «…». **Escritos y sin correr.** Piden una
  publicación con el texto «Moderar-1» arriba del Muro y la cola de ocultas vacía (lo dice arriba de cada archivo); se corren de
  a uno con `.maestro/correr.sh .maestro/moderar-muro/<flujo>.yaml`.
- `interruptores/` (spec 002): el aviso de mantenimiento en Tribu, el Muro, Training y SER. **No corren solos**: cada uno
  necesita que antes se apague una funcionalidad por la consola Soporte TI (lo dice arriba de cada archivo) y que después
  se vuelva a prender. Se corren de a uno, `.maestro/correr.sh .maestro/interruptores/<flujo>.yaml`, con la precondición
  puesta.
  Fase 2 (34–40): lo no disponible que se esconde (34–36, con la precondición de un despliegue «Solo probadores»), y la
  consola: despliegue (37), roles personalizados (38) y «ver como» (39–40). Los de la consola son `# cuenta: soporte`:
  piden `E2E_SOPORTE_EMAIL` y `E2E_SOPORTE_PASSWORD` (la cuenta Soporte TI de la base local) y desbloquean la consola con
  esa contraseña (`comun/abrir-consola.yaml`). **Esa cuenta necesita una contraseña corta** (≤ 8 letras): Maestro la
  escribe con `inputText`, que tarda ~10 s por letra (ver abajo). 37 y 38 dejan todo como estaba; 39 y 40 necesitan el
  backend con «ver como» (B3).

- `formaciones/` (2026-10-31, spec 022): las tres formaciones y su aislamiento (aprendiz de la Escuela y del Diplomado de 1 año, personal con dos
  formaciones o sin ninguna, Administración → Formaciones y el traslado). **Escritos y sin correr**; ver su `README.md`.
- `planificacion/` (spec 028, 2026-10-31; «Siempre | Por semana» el 2026-11-02): lo que se planifica por semana. `solo-esta-semana` (el editor de
  Planificar con «Siempre» | «Por semana», el aviso por semana, el punto del día cambiado y «Volver al plan de siempre»), `repetir-la-semana`
  (la oferta «Repetir tu semana» en «Tus prácticas»: «Ver qué se repite», repetir en un toque, «Deshacer» y «Ahora no»),
  `por-semana-con-flechas-y-deslizando` (‹ › y deslizar la fila de días, hasta la última semana del programa, guardar solo la semana que
  se ve) y `lo-guardado-sale-marcado` (issue #95: el hábito reabre en «Por semana», en la semana guardada, con el día marcado). **Escritos y
  sin correr**; piden el backend con la spec 028 (V130 y V131) y un hábito sin cambios por semana: por defecto «Escritura libre nocturna»
  de «Mente» (`-e HABITO=… -e DIMENSION=…` para otro). Los avisos de ~3 s («Queda con aviso nuevo…») no se esperan: se comprueba el
  estado que queda guardado. `repetir-la-semana` pide además que hoy no sea sábado ni domingo (lo dice arriba de cada archivo).
- `planificacion/planificar-el-mes.yaml` (spec 028, 2026-10-31): Plan → «Planificar mi mes» (el plan de objetivos: los tres meses del programa, el objetivo del mes del eje abierto, sus semanas, corregir el de cualquier mes y organizar la semana de ahora). **Escrito y sin correr**; pide el Mapa activo y la semana armada (lo dice arriba del archivo).
- `diseno-31/` (2026-10-31): los cambios de diseño del día (Hoy con la tarjeta de acciones y sin la frase ni Coherencia / Racha,
  Plan con el formato de la referencia, Training con la cabecera sin fase, los nombres en tipo oración, los rituales con texto y la
  última comida con círculo, Yo con el semáforo y sin la tira «Evidencia», y —`06-roles-en-yo`— Hoy solo con el programa propio y las
  filas «Mi grupo» / «Mis mentores» en Yo, junto a Administración). **Escritos y sin correr**; cada archivo dice su
  precondición. Desde ese día Administración, «Mi grupo» y «Mis mentores» se abren desde **Yo** (los flujos de `regresion/20–24`,
  `mi-radar/11–12` y `lider-ve-a-todos/01` ya entran por ahí). Los nombres de los hábitos ahora se ven en tipo oración: los flujos viejos que los buscaban en mayúsculas usan
  `(?i)` desde ese día.

- `hoy-programa-propio/` (2026-11-01, issue #72): la frase del día siempre y la fila compacta del programa propio en Hoy y Plan, con sus tres
  estados (`ESTADO` = `sin-programa` | `sin-dia-1` | `esperando`, este último el de «Tu programa empieza el …»). **Escrito y sin correr**; cada estado
  pide su cuenta (lo dice arriba del archivo).

- `cierre-en-plan/` (spec 033, 2026-10-31): «Cierra tu día» ya no está en Training; vive en una tarjeta de Plan, bajo «Acciones que
  mueven la meta», con «Ver mañana en Plan» y los cierres de los días anteriores en la misma tarjeta (solo lectura). **Escritos y
  sin correr**; cada archivo dice su precondición. Reemplaza a la carpeta `cierre/` (que probaba la fila de Training).
- `codigo-renaser-en-fichas/` (spec 034, 2026-10-31): Administración enciende y apaga si el mentor, la guía y el líder ven el Código
  Renaser (Más opciones → «Código Renaser en las fichas»); apagado de fábrica. **Escritos y sin correr**: piden el backend con la
  spec 034 y, además de la cuenta de Administración, la de un mentor con un aprendiz que ya respondió el Radar; ver su `README.md`.

- `empieza-manana/` (spec 036, 2026-11-02): el programa empieza al día siguiente y la persona ya no elige su Día 1. «Tu programa empieza mañana … Entendido»
  en el onboarding, donde el programa se activa solo al firmar (01), la misma pantalla desde Hoy y Plan para el personal sin fila (02) y con la fila sin activar, Training y Mi Radar (03), y la línea del
  plazo según la formación (04). **Escritos y sin correr**; cada archivo dice su cuenta y su precondición (activar no se deshace: una vez por cuenta).

## El estado de los datos de cada flujo (`# antes:`)

Un flujo que cumple un hábito lo deja cumplido, y el flujo que sigue puede pedir justo lo contrario (`training-por-hora/01` quiere Agua tibia hecha;
`diseno-31/04`, pendiente). Maestro no puede deshacer un hábito cumplido desde la app, así que **cada flujo que depende de ese estado lo dice arriba
con una línea `# antes: <comando>`** y `correr.sh` la corre (desde la raíz del repo, contra la base LOCAL de pruebas) antes de entrar. Otro corredor que no
pase por `correr.sh` llama a `.maestro/comun/antes-del-flujo.sh <flujo.yaml>` antes de cada flujo.

- `comun/estado-de-hoy.sh PENDIENTE|COMPLETADO <clave o título>…` deja los registros de hoy de una cuenta (por omisión `ef-aprendiz-escuela@renaser.test`, base
  `renaser_e2e_final`, contenedor `renaser-db`; se cambian con `E2E_CORREO`, `E2E_BASE`, `E2E_CONTENEDOR`) en ese estado. Usa la clave de sistema del hábito
  (`WAKE_UP`, `SLEEP`, `WARM_LEMON_WATER`, `RITUAL_MORNING`, `GYM`, `DAILY_KM`, `PASTILLA_RENACER`, `DAILY_CLASS`, `PHONE_FREE_DAY`…) o, si no tiene, su título
  exacto del catálogo (en mayúsculas). Con `accion:<título>` es una acción del día de los objetivos. Se niega a tocar una base que no empiece con `renaser_e2e`.
- `comun/evento-de-prueba.sh "<título>" <minutos>` pone el comienzo de un evento de prueba a tantos minutos desde ahora (los eventos terminados salen de la lista de
  hoy, así que el evento sembrado dejaría de verse pasada su hora).
- Lo que ningún comando puede deshacer queda dicho en la cabecera del flujo (por ejemplo, `training-por-hora/10` deja «Meditar 10 minutos» en pausa «solo hoy»).

## Cómo correrla

1. Backend local (worktree propio, base clonada) con las fotos en local (`docs/DESPLIEGUE_Y_CI.md` §1.3 del backend).
2. Metro del worktree con `EXPO_PUBLIC_API_URL=http://10.0.2.2:<puerto>` y la build de desarrollo instalada.
3. Las credenciales por variables de entorno (viven en `~/.config/renaser-e2e/`, nunca en el repo; `correr.sh` tapa
   la contraseña en la salida):

   ```bash
   E2E_APRENDIZ_EMAIL=… E2E_APRENDIZ_PASSWORD=… E2E_ADMIN_EMAIL=… E2E_ADMIN_PASSWORD=… \
     .maestro/correr.sh                    # toda la suite
   # los de la consola Soporte TI, además: E2E_SOPORTE_EMAIL=… E2E_SOPORTE_PASSWORD=…
   .maestro/correr.sh .maestro/regresion/10-gimnasio-con-foto.yaml   # un flujo
   ```

## Maestro en el CI (humo en cada PR)

`.github/workflows/e2e.yml` corre en cada PR a master (y a mano, «Run workflow») los flujos de **`.maestro/humo-ci.txt`** en un emulador
de Android del runner. Todo vive dentro del job, nunca producción:

- El backend sale del repo del backend (`master`) y arranca en local contra un Postgres (pgvector) y un Redis del job, con la base
  **vacía** que arma Flyway. Sin claves de IA, WhatsApp, correo ni almacenamiento: el backend usa sus adaptadores «noop».
- `.maestro/ci/siembra.sql` deja dos cuentas listas para entrar (sin onboarding, términos ni recorrido pendientes):
  `e2e-ci-aprendiz@renaser.test` (aprendiz de la Escuela en su Día 10, sin grupo) y `e2e-ci-admin@renaser.test` (ADMIN). La
  contraseña se genera en cada corrida: no hay secretos que guardar.
- La app es la build debug de siempre con el JavaScript de Metro (`EXPO_PUBLIC_API_URL=http://10.0.2.2:8080`). El APK se guarda
  en caché con la huella de lo nativo (dependencias, `app.json`, plugins, módulos y parches): un PR que solo toca JavaScript no
  compila Android.
- `.maestro/ci/correr-en-ci.sh` instala el APK y llama a `correr.sh` con la lista: la misma entrada por adb y el mismo `# cuenta:`
  que en local. Capturas, un reporte JUnit por flujo, `logcat`, y los registros del backend y de Metro quedan en el artefacto
  `e2e-maestro` de la corrida. Si un flujo falla, el job falla.

**Cómo sumar un flujo a la lista:**

1. Que esté en verde en local (`# corrido: …`) y que no dependa de la IA (SER respondiendo), de la hora del día, de un `# antes:`
   con datos de otra base, de fotos de la galería ni de otra cuenta que las dos de arriba (`# cuenta: aprendiz` o `admin`).
2. Si necesita datos, agrégalos a `.maestro/ci/siembra.sql` (solo datos inventados: el repo es público) y comprueba que los
   flujos que ya están siguen igual.
3. Agrega su ruta a `.maestro/humo-ci.txt` y abre el PR: el job «E2E / Maestro en el emulador (humo)» lo corre. Para repetir solo
   ese flujo, deja la lista con él en una rama de prueba.

## Tres cosas que no son obvias

- **La sesión la abre `correr.sh` y no Maestro** (Maestro #3667, abierto al 2026-10-13). La build de desarrollo tarda
  más de 2 s en tomar la pantalla de bienvenida de Android; el sistema deja trabada una animación `starting_reveal` y el
  driver de Maestro la espera en cada toque y en cada letra (~10 s cada uno). Un correo largo pasa el límite de 120 s
  de `inputText`. `adb shell input` no la espera. Por eso los flujos no hacen `launchApp`, los textos que escriben son
  cortos y cada toque tarda unos segundos.
- **No usar mobile-mcp mientras corre la suite.** Android deja un solo cliente de automatización: el servidor de
  mobile-mcp en el teléfono (mobilecli) bloquea a Maestro y a `uiautomator dump`. `correr.sh` lo cierra al empezar.
- **Recrear la actividad no sirve de atajo**: suelta la animación trabada, pero `expo-image-picker` queda con su
  lanzador registrado en la actividad vieja y la cámara falla («unregistered ActivityResultLauncher»).

Los flujos 23 y 24 (Administración: los días y las evidencias de una persona, como el líder) necesitan datos concretos:
un grupo con mentor y una persona con evidencias en los últimos 7 días (23), o una persona con grupo (24). Con
`E2E_PERSONA=<parte del nombre>` `correr.sh` elige a quién tocan (sin ella, «a»: la primera que coincida) y con
`E2E_GRUPO=<parte del nombre del grupo>` el 23 abre ese grupo en vez del primero con mentor. Ejemplo:
`E2E_PERSONA=APRENDIZ1 E2E_GRUPO="Hábitos por rol"`. Lo que cada uno necesita está arriba de su archivo.

Los flujos que registran algo (01, 03, 10, 12 y 13) necesitan que el hábito o la publicación estén pendientes ese día; si ya se
hicieron, se usa otra cuenta o una base recién clonada.

Los flujos 12 y 13 (el registro con foto cuando algo sale mal, #49 y #51) usan comandos de Maestro que simulan lo que le pasa
a un teléfono de verdad: `killApp` (`adb shell am kill`, la muerte de proceso que provoca el sistema con poca memoria; solo
mata la app si está en segundo plano, y lo está porque la cámara está al frente) y `setAirplaneMode` (se corta la red del
emulador, no `adb reverse`). El 12 deja la pantalla partida de kilómetros a medias y el 13 el error con «REINTENTAR»: si un
paso falla, mira `adb logcat -s ReactNativeJS` (las líneas `[evidencia] falló el paso …` dicen cuál fue).
- `ficha-con-diagnostico/` (2026-10-31, spec 026): el diagnóstico de la persona (01–04), Administración → Fichas (10–13) y Plan/Hoy sin el Mapa (20–22). **Escritos y sin correr**; ver su `README.md`.

## El lote del 02/11/2026 (E2E final): 13 flujos fallaron, qué se ajustó y qué es de datos

Corrida contra la base local `renaser_e2e_final` (resultados en `~/Imágenes/e2e-2026-11-02-final/emulador/resultados.md`). **Los ajustes no se volvieron a correr.**

**Ajustados (el flujo estaba viejo, la app estaba bien):**

| Flujo | Qué pasaba | Qué se cambió |
|---|---|---|
| `empieza-manana/03` | esperaba en Plan la fila de Hoy; a quien tiene la fila sin activar, Plan le dibuja «Tu plan empieza con tu programa» + «Empezar mañana» (`PlanSinPrograma`) | espera ese texto |
| `acuerdo-de-transformacion/03` | esperaba «Formación RENASER · 90 días» y solo servía con la Escuela | comprueba el patrón `PROGRAMA` (se puede fijar con `-e`) |
| `planificacion/lo-guardado-sale-marcado` | al pasar de «Siempre» a «Por semana» el editor abría en la primera semana y no en la del cambio guardado (era un bug de la app, issue #106) | ya no toca las flechas: espera «Volver al plan de siempre…» al volver a «Por semana» |
| `comunidad-por-formacion/04` | la sección del Diplomado quedaba debajo de la pantalla (el podio de la Escuela es alto) | `scrollUntilVisible` hasta ella |
| `comunidad-por-formacion/01` | «Tu posición» exacto; la tarjeta dice «Tu posición (nombre)» | «Tu posición.*» |
| `semaforo-podio/31` | en «Todas» el botón dice «Elige una formación arriba para descargar el podio.» (spec 024) | elige la Escuela antes de descargar |
| `cierre-en-plan/01` | pedía el Mapa y la hora «20:30» | pide los objetivos confirmados (el Mapa ya no existe) y comprueba «Era a las .* · quedó pendiente» |
| `diseno-31/06`, `mi-radar/16` | el ancla «Tu evolución» ya no existe antes del Día 1 ni sin programa (issue #102) | ancla «Coherencia» (y, en `mi-radar/16`, «Tu programa empieza…») |
| `pagos/08` | `index: 1` no tocaba el interruptor | toca el elemento `checked` (el interruptor) |
| `pagos/09` | SER abrió su panel solo (aviso proactivo) y tapó Yo | cierra el panel si está y vuelve a tocar Yo |
| `identidad-por-formacion/01` | al volver a la Escuela, el texto de los mensajes queda debajo de la tarjeta | `scrollUntilVisible` |

**De datos o de precondición (no se tocó el flujo; hay que preparar la base o la cuenta):**

- `diseno-31/04`: las precondiciones van en su `# antes:` (Agua tibia, ritual y Última comida PENDIENTES); el lote no las aplicó y Ana ya había hecho esos hábitos (están bajo «8 hechos hoy»).
- `diseno-31/06`: pide la cuenta del **líder de mentores** con un grupo; el lote lo corrió con `ef-admin` (Administración no tiene «Mis mentores»).
- `cierre-en-plan/01`: necesita exactamente dos acciones de hoy sin cumplir (una con hora ya pasada y otra sin hora); la base de Ana tiene tres (05:00, 10:00 y sin hora).
- `guia-de-ser/01`: Ana ya firmó el Pacto; la guía solo existe sin Pacto ni primer post.
- `identidad-por-formacion/03`: la bienvenida del soporte no se envió porque «las bienvenidas automáticas están apagadas» en esa base (precondición `BIENVENIDA_ACTIVA`).
- `semaforo-podio/31`: aun eligiendo la formación, la hoja de compartir del sistema puede no salir en el emulador (límite del emulador).

- `rediseno-del-mentor/` (spec 055, 2026-11-17): el rol de mentor rediseñado — Yo → «Mis grupos» → «Mi grupo» ordenado con el color en el borde de la
  foto, la ficha con la semana en 7 círculos y el mes desplegable, el ojo de la evidencia y la nota privada. **Corridos en verde el 2026-11-20**; piden la
  cuenta del mentor con 3 grupos y `siembra.sql` en la base local clonada (lo dice arriba de cada archivo). Se corren de a uno con
  `.maestro/correr.sh .maestro/rediseno-del-mentor/<flujo>.yaml` o juntos con `npm run verificar -- --e2e .maestro/rediseno-del-mentor/`.
- `mentor-fase-2/` (spec 057, 2026-11-20): la fase 2 del mentor — «Anteriores» de solo lectura en «Mis grupos» (cada grupo una vez), «Objetivos» en la
  ficha con la fase y «Objetivo de N días» del plazo de la formación, «Mi evaluación» con la comparación con el mes anterior, «Qué sigue» y «Quién baja el
  promedio», y el interruptor «Aprendices en rojo» en Yo → Ajustes → Notificaciones. **Corridos en verde el 2026-11-20**; piden la siembra de
  `rediseno-del-mentor/` y la propia `siembra.sql` en la base local clonada. El push del aviso con sus botones no se ve en el emulador debug (sin token push).
- `lider-056/` (spec 056, 2026-11-18): el rediseño del rol de líder de mentores — «Mis mentores» con «Por resolver» y el cupo de cada mentor, la ficha del mentor y su «Como mentor»,
  el grupo y la ficha del aprendiz, Grupos y «Crear grupo», Consultas, el reporte del mes y asignar un grupo sin mentor en cuatro toques; más, con la cuenta del mentor, abrir la ficha
  desde el aviso del líder. Con `comun/abrir-mis-mentores.yaml` como punto de partida. **Los que dicen `# corrido:` pasaron en el emulador**; piden `siembra.sql` en la base local; `04` y
  `08` cambian datos y `limpiar.sql` los devuelve. Ver su `README.md`. Desde esta spec «Mis mentores» ya no trae «Resultado por grupo», «Mentores y reporte del mes» ni «Consultas de mentores»:
  `diseno-31/06`, `habitos-de-todos/01` y `02`, `lider-ve-a-todos/01` y `mi-radar/12` se actualizaron a «Por resolver», «Mentores» y los accesos «Grupos», «Consultas», «Reporte del mes»
  y «Todos los aprendices».
