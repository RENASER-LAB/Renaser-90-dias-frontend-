# Spec 059 — Widget de la pantalla de inicio: acciones de hoy

**Rama**: `059-widget-acciones-de-hoy` (solo la app)

**Creada**: 2026-11-25

**Estado**: Borrador. Android (`react-native-android-widget`) e iPhone (`expo-widgets`, WidgetKit) en el mismo cambio, por decisión del dueño del 2026-11-25.

**Input**: en el podio casi nadie suma puntos por objetivos. El dueño: «sea como sea quiero que cumplan». Opción E del plan de rediseño («Fuera de la app»): un widget con las acciones de hoy de los objetivos («NaSer · hoy · 1 de 3», cada acción con su hora y su estado) que lleva directo a completarla.

## Por qué

Quien no abre la app no ve sus acciones del día. El widget las pone en la pantalla de inicio del teléfono y cada toque llega, sin pasos de más, a la hoja de esa acción. **El widget no completa nada**: completar una acción exige evidencia (`POST /api/v1/rocks/{id}/evidence`), así que el widget solo avisa y lleva.

## Lo que se reutiliza

| Pieza | Ya existe | Lo único nuevo |
|---|---|---|
| Datos | `GET /api/v1/rocks/today` (`obtenerRocasDeHoy`), `useAccionesDeHoy` (Plan), el momento de `SincronizadorDeAcciones` (al abrir y al volver a primer plano) | `copiaParaElWidget` y el almacén `renaser.widget.accionesDeHoy` (AsyncStorage) |
| Destino del toque | `anotarRutaDeAviso` y la ruta `/objetivos/{fecha}?eje=` de `rutaDelAvisoDeAccion.ts` (D-218), que ya abre `AbridorDeAvisos` | Una URL `renaser://objetivos/{fecha}[?eje=]` y `rutaDelEnlaceDelWidget`; el esquema `renaser` en `app.json` |
| Colores | `src/theme/tokens.ts` (`light` y `dark`) | — |
| Librería | Android: `react-native-android-widget` 0.26.0 (plugin de Expo, MIT; peer `expo >= 54`). iPhone: `expo-widgets` 57.0.28 + `@expo/ui` 57.0.26 ([doc Expo 57](https://docs.expo.dev/versions/v57.0.0/sdk/widgets/)): extensión de widget y App Group `group.com.renaser.app` por config plugin | Dos widgets: mediano (4×2 / `systemMedium`) y pequeño (2×2 / `systemSmall`) |

Backend: ninguno. Sin token nativo nuevo y sin pedidos desde el widget: muestra lo último que la app guardó y su hora («al 10:45»).

## Escenarios de aceptación

1. **Sin sesión.** El widget dice «Entra a NaSer para ver tus acciones». Al cerrar sesión se deja ese texto, para que otra cuenta del mismo teléfono no vea las acciones de la anterior.
2. **Sin programa o Día 0.** (El servidor niega las acciones con 403.) Dice «Activa tu programa en NaSer para ver tus acciones»; tocarlo abre Plan.
3. **Sin acciones hoy.** «Agenda tus acciones de hoy» y «Toca para ir a Plan ›»; tocarlo abre Plan.
4. **Con acciones (rediseño del 27/11, propuesta 2 aprobada por el dueño; reemplaza «la ruta en chico» del 26/11).**
   - **Fondo:** una imagen a sangre por tamaño y modo (`assets/widget/fondo-{ancho|cuadrado}-{claro|oscuro}.webp`, hechas aparte) con el fénix tierno y el sol naciente; el widget no dibuja otro fénix suelto. Una capa de contraste en degradado entre la imagen y el texto lo mantiene legible. Esquinas de 22 dp.
   - **Ancho (4×2):** los datos ocupan el 60 % de la derecha. Arriba «Hoy · Día 12» y el chip del semáforo; debajo el título del estado («Tu día empieza», «Te falta 1» / «Te faltan 2», «Día cumplido») y la cuenta grande «N de 3»; después una fila por acción con su eje: punto (hecha = relleno dorado con ✓, la siguiente = anillo dorado, pendiente = vacío), el eje en dorado («Cuerpo», «Negocio», «Relaciones») y la acción (la hecha apagada y tachada en iPhone; la siguiente en negrita). En celdas chicas (menos de 150 dp de alto) va compacto: sin el espacio extra entre filas.
   - **Cuadrado (2×2):** datos en la parte de abajo: chip del semáforo, «N de 3» grande, una barra con un tramo por acción y los ejes («Cuerpo · Negocio · Relaciones»).
   - **Semáforo con forma y símbolo, no solo color (como en la 055):** círculo con ✓ «En verde», ! «En ámbar», × «En rojo» o · «Sin dato». Es el semáforo de los últimos 7 días del aprendiz (D-168), de `GET /api/v1/home`, que la app ya lee; sin él, «Sin dato» (nunca verde por falta de datos). Colores: verde `#2f8a4e`, ámbar `#c27c12`, rojo `#c2453e`; en oscuro, los tonos claros para el texto.
   - **Día cumplido:** borde dorado brillante, «Día cumplido» y «3 de 3».
   - **Sin acciones:** «Agenda tu día», «Aún no eliges tus acciones de hoy», el chip y el botón «Agendar en Plan» (abre Plan). **Sin sesión:** «Entra a NaSer», «Para ver tu semáforo y tus acciones» y el botón «Abrir NaSer» (abre la pantalla de entrar). Sin programa: «Activa tu programa». Sin datos: «Abre NaSer».
   - **Oscuro:** negro y oro; cambia solo con el tema del sistema.
5. **Tocar una fila del ancho** abre la app en Plan con la hoja de evidencia ENCIMA, de la primera acción pendiente de hoy en ese eje (FR-015, 2026-11-28), donde se completa con evidencia y la persona se queda en Plan; si el eje ya no tiene pendientes, queda en Plan → Objetivos en ese eje. **Tocar el resto del ancho o el cuadrado** abre Plan del día.
6. **Datos de otro día.** A la medianoche, o si la app no se abrió hoy, el widget NO muestra las acciones de ayer como de hoy: pasa a «Agenda tus acciones de hoy».
7. **Se refresca solo** cuando la app se abre, vuelve a primer plano o se va a segundo plano (lo completado dentro de la app ya está al salir), cuando Plan lee las acciones, y cada 30 min como mínimo (`updatePeriodMillis`).
8. **Modo oscuro.** Usa los tokens oscuros cuando el teléfono está en oscuro.

## Requisitos

- **FR-001**: sin sesión, el contenido es «Entra a NaSer para ver tus acciones».
- **FR-002**: sin programa (403), el contenido es «Activa tu programa…» y abre Plan.
- **FR-003**: sin acciones de hoy, «Agenda tus acciones de hoy», que abre Plan.
- **FR-004**: con acciones, contador «N de M», hasta 3 visibles (la siguiente nunca queda fuera), cumplidas marcadas, la siguiente resaltada y las que sobran contadas.
- **FR-005**: cada acción abre su hoja (`renaser://objetivos/{fecha}?eje=`); el resto abre Plan; solo se aceptan URLs `renaser://objetivos/…` y se convierten en la ruta del aviso de una acción.
- **FR-006**: una copia de otro día nunca se muestra como de hoy; la copia solo guarda acciones de la fecha de hoy.
- **FR-007**: una copia ausente, rota o de otra versión no rompe el widget: «Abre NaSer para ver tus acciones».
- **FR-008**: el widget no guarda el token ni hace pedidos; la copia lleva solo id, título, hora, eje y si se cumplió.
- **FR-009**: la copia se actualiza en los momentos de arriba y se repinta el widget.
- **FR-011**: día cumplido: «Día cumplido», «N de N» y, si la copia sabe cuántas esperan mañana, «Mañana te esperan K»; la ruta muestra la anterior, la siguiente y la que viene después (`ventanaDeLaRuta`).
- **FR-012**: el widget dice el día del programa («Hoy · Día 12»; «Día 12 de 90» con la duración de su formación) y el semáforo del aprendiz con forma y símbolo además del color; todo sale de `GET /home`, que la app ya lee, sin tocar el backend. Sin dato no se dice nada (nunca verde por falta de datos).
- **FR-014**: los estados tienen su título, detalle y botón («Agenda tu día» / «Agendar en Plan», «Entra a NaSer» / «Abrir NaSer»…); con acciones, el título del día («Tu día empieza», «Te falta N», «Día cumplido»), el eje de cada fila y los ejes del cuadrado.
- **FR-015** (2026-11-28, pedido del dueño: «que el toque lo lleve directo a completar»): el enlace de una fila (`renaser://objetivos/{fecha}?eje=EJE`) se convierte en la ruta `/objetivos/{fecha}?eje=EJE&completar=1`; Plan lee las acciones de hoy (una lectura posterior al toque) y abre, por el mismo camino de tocar un nivel de hoy (`useCumplirUnaAccion`, la hoja de evidencia SOBRE Plan, sin navegar a Entrenar; decisión del dueño del 28/11, #270), la hoja de la primera pendiente del eje (por hora y posición). Sin pendientes, o con la lectura caída, se queda en el eje. Vale con `plan.ruta` prendida y apagada. La alarma local de una acción (`?eje=` sin `completar`) sigue abriendo solo el eje. Un toque abre la hoja una vez.
- **FR-016** (2026-11-28): el diseño inicial del widget de Android (el que el launcher enseña hasta que la tarea de JavaScript lo pinta: teléfono recién reiniciado, widget recién agregado, o debug sin Metro) no es el recuadro gris lila con el ícono: es una tarjeta crema y oro (negro y oro de noche) con «Abre NaSer para ver tus acciones». Lo pone `plugins/withDisenoInicialDelWidget.js` (cambia `android:initialLayout` de cada `widgetprovider_*.xml`); la tarea repinta en `WIDGET_ADDED`, `WIDGET_UPDATE` y `WIDGET_RESIZED`, y la app repinta al abrirse y al cambiar la copia. Hace falta un build nativo para que llegue a un teléfono (no se arma en esta rama).
- **FR-017** (2026-11-28, el dueño: «carga y luego desaparece»): al arrancar la app, mientras se rehidrata la sesión guardada (`sesionCargando`), `user` es `null`; eso no es «sin sesión». El anfitrión no publica nada hasta que la sesión cargó (`queHacerConLaSesion`); antes pisaba la copia buena con «Entra a NaSer» en cada arranque y el widget se veía pintado un momento y luego volvía a «Entra a NaSer».
- **FR-013**: cada tamaño y modo tiene su imagen de fondo (WebP, las cuatro bajo 400 KB), una capa de contraste mantiene el texto legible y el widget no dibuja otro fénix.
- **FR-010**: textos en español de Perú con tuteo, sin emojis (el check es el signo ✓ del texto).

## Lo que no cubre

- **iPhone, lo que no se pudo probar sin Mac ni dispositivo:** el widget en pantalla, el toque que abre la app y el refresco a medianoche. En iPhone, el `Link` de cada fila solo existe en el widget mediano; el pequeño usa un único `widgetURL` (límite de WidgetKit) que abre la hoja de la siguiente. Hace falta, para la App Store, que el perfil de aprovisionamiento incluya el App Group y la extensión (`com.renaser.app.widgets`): EAS los registra en el primer build firmado, con las credenciales de Apple del dueño.
- Completar la acción desde el widget (exige evidencia).
- Fuente Inter dentro del widget (usa la del sistema; el plugin permite fuentes propias si se decide).
- La imagen de fondo con el fénix en el widget de iPhone (`expo-widgets` no carga imágenes propias): ahí el fondo es un color liso crema o negro. Texto tachado de la acción hecha en Android (la librería no lo tiene: va apagada con su ✓). El conteo «Mañana te esperan K»: la app aún no escribe `manana` en la copia.
- Avance por eje (Cuerpo, Negocio, Relaciones): `GET /home` no lo trae; haría falta un endpoint nuevo, y el widget no lo inventa. Widget configurable (qué eje mostrar). La vista previa del selector de Android sí existe: `assets/widget/previa-mediano.png` y `previa-pequeno.png`, recortadas del widget real.
