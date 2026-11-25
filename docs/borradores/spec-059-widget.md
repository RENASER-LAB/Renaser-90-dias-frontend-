# Spec 059 — Widget de la pantalla de inicio: acciones de hoy

**Rama**: `059-widget-acciones-de-hoy` (solo la app)

**Creada**: 2026-11-25

**Estado**: Borrador. Android implementado y compilado; **iOS fuera de esta versión** (ver «Lo que no cubre»).

**Input**: en el podio casi nadie suma puntos por objetivos. El dueño: «sea como sea quiero que cumplan». Opción E del plan de rediseño («Fuera de la app»): un widget con las acciones de hoy de los objetivos («NaSer · hoy · 1 de 3», cada acción con su hora y su estado) que lleva directo a completarla.

## Por qué

Quien no abre la app no ve sus acciones del día. El widget las pone en la pantalla de inicio del teléfono y cada toque llega, sin pasos de más, a la hoja de esa acción. **El widget no completa nada**: completar una acción exige evidencia (`POST /api/v1/rocks/{id}/evidence`), así que el widget solo avisa y lleva.

## Lo que se reutiliza

| Pieza | Ya existe | Lo único nuevo |
|---|---|---|
| Datos | `GET /api/v1/rocks/today` (`obtenerRocasDeHoy`), `useAccionesDeHoy` (Plan), el momento de `SincronizadorDeAcciones` (al abrir y al volver a primer plano) | `copiaParaElWidget` y el almacén `renaser.widget.accionesDeHoy` (AsyncStorage) |
| Destino del toque | `anotarRutaDeAviso` y la ruta `/objetivos/{fecha}?eje=` de `rutaDelAvisoDeAccion.ts` (D-218), que ya abre `AbridorDeAvisos` | Una URL `renaser://objetivos/{fecha}[?eje=]` y `rutaDelEnlaceDelWidget`; el esquema `renaser` en `app.json` |
| Colores | `src/theme/tokens.ts` (`light` y `dark`) | — |
| Librería | `react-native-android-widget` 0.26.0 (plugin de Expo, MIT; peer `expo >= 54`) | Dos widgets: mediano (4×2) y pequeño (2×2) |

Backend: ninguno. Sin token nativo nuevo y sin pedidos desde el widget: muestra lo último que la app guardó y su hora («al 10:45»).

## Escenarios de aceptación

1. **Sin sesión.** El widget dice «Entra a NaSer para ver tus acciones». Al cerrar sesión se deja ese texto, para que otra cuenta del mismo teléfono no vea las acciones de la anterior.
2. **Sin programa o Día 0.** (El servidor niega las acciones con 403.) Dice «Activa tu programa en NaSer para ver tus acciones»; tocarlo abre Plan.
3. **Sin acciones hoy.** «Agenda tus acciones de hoy»; tocarlo abre Plan.
4. **Con acciones.** Mediano: encabezado «NaSer · hoy · N de M», hasta 3 acciones con su hora, las cumplidas con check, la siguiente (la primera sin cumplir) resaltada, y «+K más» si sobran. Pequeño: el contador y la siguiente. Todo cumplido: «Todo cumplido hoy».
5. **Tocar una acción** abre la app en la hoja de esa acción (Plan → Objetivos, con su eje), donde se completa con evidencia. **Tocar el resto** (encabezado, «+K más») abre Plan.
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
- **FR-010**: textos en español de Perú con tuteo, sin emojis (el check es el signo ✓ del texto).

## Lo que no cubre

- **iOS.** Expo 57 trae `expo-widgets` (solo iOS, y sus widgets se escriben con `@expo/ui`), pero exige App Group y un target de extensión nuevo con perfil de aprovisionamiento propio, justo mientras Apple tiene la app en revisión. No se puede probar sin Mac ni simulador; el dueño decide si se hace en una segunda entrega. El almacén y la lógica (`contenidoDelWidget`) no dependen de la plataforma.
- Completar la acción desde el widget (exige evidencia).
- Fuente Inter dentro del widget (usa la del sistema; el plugin permite fuentes propias si se decide).
- Widget configurable (qué eje mostrar) y vista previa del selector (sin imagen propia: Android usa el ícono).
