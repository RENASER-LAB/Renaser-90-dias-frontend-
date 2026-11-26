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
4. **Con acciones (diseño aprobado por el dueño el 26/11: «la ruta en chico»).**
   - **Mediano (4×2, claro):** fondo crema `#FBF8F1`, fénix a color, «NaSer · hoy» en `#7E6531` y el contador grande «1 de 3» (la cifra en dorado oscuro, «de 3» chico y gris). Debajo, la ruta en línea: las acciones de hoy como nodos unidos por una línea (dorada hasta lo hecho, `#E6DCC8` después). Hecho = círculo dorado `#B2924F` con check blanco; el siguiente = círculo más grande, blanco, con borde dorado y su hora; lo que falta = círculo `#EFE8DA` con la hora. Bajo cada nodo, el nombre (el siguiente en negrita; los largos se recortan con «…»). Máximo 3 nodos: con más acciones se muestran la anterior, la siguiente y la que viene después.
   - **Pequeño (2×2):** fénix y «1/3» arriba, la mini ruta de 3 puntos y abajo «Sigue · 13:00» y el nombre grande.
   - **Oscuro:** lo mismo en negro `#0F0D0A` con borde dorado tenue, hecho en dorado con check oscuro, siguiente con borde y hora `#E6C67F`, textos `#F3EBDA` y `#9C8A68`; cambia solo con el tema del sistema.
   - **Día cumplido:** fénix grande, «Día cumplido», «3 de 3. Mañana te esperan N.» si la copia sabe N (campo opcional `manana`; hoy la app todavía no lo escribe, así que sale solo «3 de 3») y la mini ruta toda llena.
   - Ya no hay «+K más»: la ruta muestra tres nodos y el resto del widget abre Plan.
5. **Tocar una acción** abre la app en la hoja de esa acción (Plan → Objetivos, con su eje), donde se completa con evidencia. **Tocar el resto** abre Plan.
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
- **FR-010**: textos en español de Perú con tuteo, sin emojis (el check es el signo ✓ del texto).

## Lo que no cubre

- **iPhone, lo que no se pudo probar sin Mac ni dispositivo:** el widget en pantalla, el toque que abre la app y el refresco a medianoche. En iPhone, el `Link` de cada fila solo existe en el widget mediano; el pequeño usa un único `widgetURL` (límite de WidgetKit) que abre la hoja de la siguiente. Hace falta, para la App Store, que el perfil de aprovisionamiento incluya el App Group y la extensión (`com.renaser.app.widgets`): EAS los registra en el primer build firmado, con las credenciales de Apple del dueño.
- Completar la acción desde el widget (exige evidencia).
- Fuente Inter dentro del widget (usa la del sistema; el plugin permite fuentes propias si se decide).
- El fénix a color en el widget de iPhone (`expo-widgets` no carga imágenes propias): ahí la marca va en texto. El conteo «Mañana te esperan K»: la app aún no escribe `manana` en la copia.
- Widget configurable (qué eje mostrar). Fondo: degradado diagonal (claro `#FDFBF6`→`#F3EBDA`, oscuro `#1F1A12`→`#0E0C09`), esquinas de 22 dp y borde fino; sin marca de agua del fénix (la librería no permite posición absoluta ni opacidad). La vista previa del selector de Android sí existe: `assets/widget/previa-mediano.png` y `previa-pequeno.png`, recortadas del widget real.
