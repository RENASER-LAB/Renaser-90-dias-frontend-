# Pendientes del frontend — al 2026-09-22

La lista completa (backend incluido) vive en el otro repositorio, en
`docs/historial/informes/pendientes-2026-09-22.md` del backend. Esto es solo la parte que se resuelve acá.

**Estado:** `master` en `a72214b`, al día con `origin`. El 21 entraron seis cambios de interfaz y el
barrido de voseo.

---

## 1. Probar a mano — nada de esto se vio correr

No hay emulador ni dispositivo en el entorno donde se trabajó. Los seis cambios compilan y pasan las
pruebas, pero **ninguno se vio en una pantalla**.

- [ ] **La firma del Pacto** (`Yo` → Pacto). Lo más importante de la lista. Esa pantalla **era una
      maqueta**: el recuadro punteado mostraba el nombre del perfil en cursiva y debajo el rótulo
      *"FIRMA DIGITAL REGISTRADA & SELLADA"* escrito a mano, afirmando un sellado que no ocurría —
      el botón solo abría un aviso y no guardaba nada. Venía así desde el commit de andamiaje.
      Ahora usa el `SignatureCanvas` de verdad y persiste. **Comprueba que el dedo dibuje en Android
      y que el trazo no se borre al desplazar.**
- [ ] **El teclado del registro** (`LoginScreen`). Que no tape Contraseña ni Confirmar contraseña,
      en las dos pestañas y también en recuperación de contraseña.
- [ ] **La rueda de 1 a 60** del recordatorio propio de un hábito. Y que un valor viejo fuera de
      rango (p. ej. "1 h 30 antes") **siga sonando**: no se recorta el dato guardado, solo dónde
      abre la rueda.
- [ ] **La pestaña Tribu** con la letra del sistema al máximo, y que el desplegable de integrantes
      no empuje la bandeja de conversaciones.
- [ ] **El objetivo mensual**: que muestre cifra cuando el ritmo es razonable y **no** la muestre
      cuando es irreal (el tope es 4 % del peso por mes, o 3× el ritmo que la persona se puso).
      Desde el 2026-09-22 los dos topes viven en el backend (`CalculadoraObjetivoMensual`) y tienen
      prueba propia; lo que falta ver en una pantalla es **que se pueda editar la cifra tocándola**.
- [ ] Las etiquetas en versales que cambiaron con el voseo: `CONFIRMA TUS DATOS` y `SOLO PARA TI`.
      Un carácter menos puede cambiar el calce.

---

## 2. Código pendiente

- [x] ~~**El renombre de "roca" quedó a medias.** El tab `Hoy` sigue diciendo "roca" en tres
      sitios.~~ **HECHO el 2026-09-22**, con la autorización del dueño para `Hoy` (ver `AGENTS.md`
      §1). Eran **cuatro** textos, no tres: *"Define tu Roca Verde en Plan"* aparece dos veces.
      Dos pasaron a *"objetivo"* y dos a *"acciones"* — esa tarjeta cuenta las diarias, y en `Plan`
      las diarias ya se llaman *acciones*; decirles "objetivos" habría creado una palabra distinta
      para lo mismo en dos tabs. Los identificadores del código siguen diciendo `roca`: el módulo
      del backend se llama `rocks` y renombrarlos no le cambia nada a nadie que use la app.
- [x] ~~**El bug de la coma en el Mapa de Renacimiento.** Hay dos lectores de números que se
      contradicen: `"78,5"` se lee como **78,5** para la Roca Maestra y como **785** para la
      validación, los hitos y el cálculo del objetivo mensual.~~ **ARREGLADO el 2026-09-22.**
      Quedó **un solo lector**: `aNumeroDeMeta` delega en `reglas.aNumero`, así que no pueden volver
      a divergir. La regla nueva respeta las dos convenciones que conviven en el mismo formulario:
      coma con **una o dos** cifras detrás es decimal (`"78,5"` → 78.5, así se escribe el peso) y
      con **exactamente tres** es de miles (`"S/ 15,000"` → 15000, así se escribe la plata — eso ya
      lo prometía el docstring viejo de `aNumero` y no había que romperlo al arreglar lo otro).
      `aNumero.test.ts` fija la tabla entera. **Sigue sin cubrirse el caso espejo**: `"15.000"` a la
      europea da 15, no 15000. Nadie lo reportó y la app muestra los miles con espacio duro, así que
      no le enseña a nadie a escribirlos con punto.
- [x] ~~**Enganchar la cifra mensual en la UI.** La función está lista y probada
      (`src/features/objetivos/utils/objetivoMensual.ts`) pero no se muestra en ningún lado. Los
      tres puntos de enganche —el hook, `PlanScreen` y el render— están descritos en el registro de
      la auditoría.~~ **HECHO el 2026-09-22** (autorizado por el dueño, ver `AGENTS.md` §1). Dos
      apuntes para el próximo que lea esto:
      1. **Ese "registro de la auditoría" no existe.** Ni el commit que trajo el cálculo (`3ae35ea`,
         solo tiene título) ni la cabecera de `objetivoMensual.ts` describen los puntos de enganche.
         El diseño se tomó de nuevo; el puntero era un callejón sin salida.
      2. **Hace falta saber QUÉ se mide, y eso NO está en la Roca Maestra.** La Roca guarda el
         número, la unidad y la línea base, pero el tope del 4 % por mes depende de
         `tipoResultado === 'peso'`. Deducirlo de `unidad === 'kg'` era adivinar, y si la adivinanza
         falla se muestra justamente el *"baja 20 kg este mes"* que el dueño prohibió.
      3. **El dato viene del SERVIDOR y ya estaba en una lectura que Plan hace igual.** La primera
         versión de este arreglo leyó el borrador local del Mapa (`almacenMapa`) y estaba mal: ese
         borrador no sobrevive a reinstalar ni a cambiar de teléfono, así que la cifra desaparecía
         aunque la Roca Maestra siguiera en el servidor — y fue justo lo que se vio en la app, la
         tarjeta decía "Elige primero qué vas a medir" con un objetivo de 84 → 78 kg. Lo correcto es
         `usePrioridadPrincipal`, que ya llamaba a `leerResumenDelMapa()` y **descartaba**
         `saludTipo`/`negocioTipo`. Cero requests nuevas.
- [x] ~~**El nivel mensual ya existe en el backend** (`/api/v1/rocks/monthly`, tabla `rocas_mensuales`
      de la V36) y el frontend **no lo consume**.~~ **HECHO el 2026-09-22**, y de paso se arregló algo
      peor que nadie había anotado: había **dos cifras distintas para el mismo mes**. Con 84 → 78 kg,
      el hito del Mapa para el Día 30 decía *81,6 kg* y la tarjeta "Este mes" decía *82*. Ver E-203
      y D-147 en el backend.
      El cálculo entero se **movió al servidor** (`GET /api/v1/rocks/monthly/plan`) y el motor local
      —`objetivoMensual.ts`, `cifraDelMesDeLaRoca.ts` y la sección mensual de `reglas.ts`— se borró.
      Tres apuntes:
      1. **No se dejó "por si acaso".** Una segunda implementación de la misma regla es exactamente
         lo que produjo el bug, y el comentario que decía *"no reemplaza a `hitosSugeridos`, conviene
         no confundirlos"* describía el problema en vez de resolverlo.
      2. **`hitosSugeridos` sí se queda.** Dibuja la progresión el día 7, mientras la persona llena el
         Mapa y todavía no existe ninguna Roca Maestra que el servidor pueda repartir. Y ahora
         coincide con lo que el servidor calcula para el mes 1.
      3. **El `CHECK meta > 0` sigue ahí** y sigue siendo un problema para quien quiera saldar una
         deuda entera en un mes: el cálculo produce la cifra, pero fijarla a mano en 0 se rechaza.
         `rocas_mensuales` no tiene columna de línea base, que es lo que haría falta.
- [x] ~~**Los tres contadores de Comunidad** ("12 conversaciones · 3 eventos · 2 mentorías") son
      valores fijos: ningún endpoint los calcula. O se cablean, o se quitan.~~ **QUITADOS el
      2026-09-22**, decisión del dueño: *"todo lo quiero con el backend, nada de ahí fuera"*.
      De paso se eliminó `GROUP_MEMBERS`, cinco personas inventadas con nombre, racha y grupo que
      estaban declaradas en `ComunidadScreen` y que **nadie renderizaba** — un dato falso que nadie
      muestra es un dato falso esperando que alguien lo muestre por error. El tipo `GroupMember`
      queda: lo usan el perfil y el 1 a 1, que trabajan con gente real.

---

## 3. Deuda que hace daño callado

- [x] ~~**La cifra semanal no se pinta.**~~ **HECHO el 2026-09-22.** La tarjeta del mes muestra
      ahora los dos escalones: `Este mes: 81.6 kg ✏️` y debajo, más chica, `Esta semana: 83.2 kg`.
      La semanal va **sin lápiz a propósito**: el objetivo de la semana se corrige donde se escribe
      —en "Armar mi semana", que abre con ese mismo número ya puesto— y un segundo lugar para editar
      lo mismo es un segundo lugar donde puede quedar distinto.
- [ ] **La prueba que vigila el voseo tiene la regex incompleta.** En
      `src/features/objetivos/utils/__tests__/objetivoMensual.test.ts` no incluye `intentá`,
      `ingresá` ni `confirmá` — que eran justo las formas más repetidas de las 39 que se
      encontraron el 21. **Da verde con voseo adentro.**
- [ ] **8 coincidencias de voseo en `docs/` y `specs/`.** Son documentos de planificación, no texto
      de la app, así que se dejaron. Si los quieres uniformes, es un barrido más.
- [ ] **13 comentarios y JSDoc citan frases en voseo** (p. ej. `spiritApi.ts:68`,
      `PlanScreen.tsx:205-207`, `habitsApi.ts:185`). No los ve el usuario; se dejaron a propósito.
- [ ] **No hay pruebas de render.** Jest solo toma `.test.ts`, no `.tsx`, así que ninguno de los
      seis cambios de interfaz tiene cobertura visual. Lo que pasó son las pruebas de lógica.

---

## 4. Trampas conocidas del entorno

Anotadas porque costaron tiempo el 21 y van a volver a costarlo:

- **`node_modules` era un enlace simbólico rastreado en git**, y `.gitignore` decía `node_modules/`
  con barra — que **no** cubre un enlace con ese nombre. Un `git add -A` lo metió al repositorio
  apuntándose a sí mismo y llegó a `origin`; se limpió en `a72214b` y se corrigió el `.gitignore`.
  Si vuelves a trabajar con worktrees, **no enlaces `node_modules`**: usa `npm ci` en cada uno.
- **`npx` no está en el PATH.** Para `tsc` y `jest`, con `node_modules` presente, usa el binario
  directo: `node node_modules/typescript/bin/tsc --noEmit` y
  `node node_modules/jest/bin/jest.js`. Para `npm ci` sí hace falta el shim
  (`PATH=~/.local/hostnode-shim:$PATH`).
- **El grep de voseo sin `-i` devuelve cero y parece limpio.** Los textos están capitalizados
  (`Intentá`, `CONFIRMÁ`): hay que barrer sin distinguir mayúsculas o no se ve nada.
