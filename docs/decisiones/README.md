# Decisiones del dueño — índice

Todo lo que el dueño autorizó, decidió o mandó corregir en la app, con fecha. Antes vivía dentro de `AGENTS.md`
(más de 6000 líneas que cada sesión cargaba entera); el 2026-11-06 se movió **tal cual** acá, un archivo por tema
y este índice. No se perdió una línea (comparación línea por línea en el PR del arnés), y
Cada entrada nueva lleva su fila en el índice.

## La regla que no cambia

**Los cinco tabs (`Hoy`, `Plan`, `Training`, `Comunidad`, `Yo`) no se tocan sin una autorización explícita del dueño, y
una autorización puntual no abre el tab.** Antes de tocar un tab, filtra esta tabla por su nombre y lee esas entradas.
La columna «Tabs» sale del título de cada entrada: es una guía, no la última palabra. Para no perder nada, busca
también en el texto (`grep -n "Plan" docs/decisiones/*.md`). Si dos entradas chocan, vale la más nueva.

## Cómo se agrega una decisión nueva

1. Va **al final** del archivo de su tema (o de `transversal.md` si toca varios), con el formato de siempre:
   `## <Cambio por pedido del dueño | Decisión del dueño | Corrección> — AAAA-MM-DD — <qué>`, el pedido textual,
   «lo que cambia y nada más», «no cambian», las pruebas y si hace falta APK o backend.
2. Una fila nueva **arriba** de la tabla de abajo, con el mismo título.
3. **Una decisión vive aquí**, no en otros documentos.
4. Si una entrada vieja queda desmentida, se corrige con una nota `> **Corregido AAAA-MM-DD.** …` debajo de lo que
   corrige (así nadie «arregla» la corrección de vuelta) y se marca «sí» en la columna «Corregida».
5. Si la decisión cambia una **regla vigente** de `AGENTS.md`, la regla se reescribe ahí (sin notas) y el rastro queda
   en la entrada.

## Archivos

| Archivo | Qué guarda | Entradas |
|---|---|---|
| [alarmas.md](alarmas.md) | Alarmas y recordatorios: specs 007–010, voces, canales, el puente de #33 | 14 |
| [codigo-renaser-y-mi-radar.md](codigo-renaser-y-mi-radar.md) | Código Renaser (días 1–7) y Mi Radar (desde el día 8) | 7 |
| [comunidad.md](comunidad.md) | Comunidad: Muro, chat, Tribu, Eventos, Cursos y Ranking | 29 |
| [formaciones.md](formaciones.md) | Formaciones (Escuela, Diplomado, Certificación): specs 022–025, 035 y el plazo de cada formación | 8 |
| [hoy.md](hoy.md) | Hoy: tarjetas, frase del día, semáforo y lo que Hoy muestra | 9 |
| [ingreso-y-onboarding.md](ingreso-y-onboarding.md) | Login, onboarding, ficha, diagnóstico, términos y el Día 1 | 13 |
| [kilometros-y-carrera.md](kilometros-y-carrera.md) | Kilómetros diarios: captura, pasos (Health Connect y Salud de Apple) y la carrera con GPS | 15 |
| [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | Mentor, líder de mentores, Administración, Alquimista y sus fichas | 20 |
| [pagos.md](pagos.md) | Cronograma de pagos y «Mi ingreso» (spec 032) | 2 |
| [plan.md](plan.md) | Plan: objetivos, semana, mes, 80/20, Cierra tu día y el Mapa (retirado) | 20 |
| [ser-y-fenix.md](ser-y-fenix.md) | SER (el acompañante), el orbe, el fénix y las celebraciones | 10 |
| [soporte-ti.md](soporte-ti.md) | Soporte TI: interruptores, despliegue, roles personalizados y «ver como» (spec 002) | 2 |
| [training.md](training.md) | Training: lista por hora, hábitos, evidencias y el editor Planificar | 21 |
| [transversal.md](transversal.md) | Lo que tocó varios tabs a la vez: diseño, fuentes, barra de pestañas, velocidad, CI y arreglos de E2E | 36 |
| [yo.md](yo.md) | Yo: Ajustes, fase, evidencias, Caja, emergencia, perfil, cuenta y privacidad | 16 |
| [reglas-historial.md](reglas-historial.md) | Las reglas de `AGENTS.md` tal como estaban, con sus notas «Corregido» | — |

## Entradas (la más nueva primero)

| Fecha | Tabs | Tipo | Entrada | Archivo | Corregida |
|---|---|---|---|---|---|
| 2027-01-02 | Hoy, Plan, Training, Comunidad, Yo | Cambio | SER es «Llama» en toda la app, y se mueve con resortes (spec 067) | [transversal.md](transversal.md) | |
| 2026-12-29 | Training | Corrección | Deslizar la alarma llega antes al registro del hábito | [alarmas.md](alarmas.md) | |
| 2026-12-29 | Hoy, Plan, Training, Comunidad, Yo | Cambio | El modo oscuro pasa a negro puro | [transversal.md](transversal.md) | |
| 2026-12-29 | Hoy, Plan, Training, Comunidad, Yo | Cambio | Detrás de la barra de pestañas se ve el contenido, como en Uber | [transversal.md](transversal.md) | |
| 2026-12-29 | Hoy | Cambio | Áureo llega volando a la Bienvenida y saluda de verdad; la app abre sin espera en blanco | [transversal.md](transversal.md) | |
| 2026-12-29 | Transversal | Corrección | Áureo se ve nítido en los teléfonos: dibujos a 640 px (#371) | [transversal.md](transversal.md) | |
| 2026-12-29 | Comunidad | Corrección | tab `Comunidad` → Cursos: los símbolos del texto de una lección se convierten una sola vez | [comunidad.md](comunidad.md) | |
| 2026-12-29 | Transversal | Corrección | La alarma no se queda muda al subir el volumen; suena hasta deslizarla (#375) | [alarmas.md](alarmas.md) | |
| 2026-12-28 | Training | Corrección | La lista de Entrenar no se dibuja de nuevo si no llegó nada nuevo | [training.md](training.md) | |
| 2026-12-28 | Transversal | Corrección | La barra de pestañas, sin punto y un poco más arriba | [transversal.md](transversal.md) | |
| 2026-12-28 | Training, Plan | Corrección | Antes de la hora, recordatorio con el nombre; a la hora, la alarma | [alarmas.md](alarmas.md) | |
| 2026-12-28 | Hoy, Plan, Training | Corrección | Áureo con la animación del sistema apagada, gestos por lo que pasa y entradas escalonadas | [transversal.md](transversal.md) |  |
| 2026-12-24 | Training | Decisión | La acción de un objetivo lleva su dibujo | [training.md](training.md) | |
| 2026-12-24 | Plan | Decisión | Quien termina su programa sigue planificando | [plan.md](plan.md) | |
| 2026-12-24 | Yo | Decisión | quien terminó su programa sigue usando la app: hábitos opcionales y avisos apagados (spec 065) — tab `Yo` | [transversal.md](transversal.md) |  |
| 2026-12-23 | Training, Yo | Corrección | tabs `Training` y `Yo` → Alarmas: en iPhone, cambiar el tono alcanza a las alarmas ya programadas (issue #341) | [alarmas.md](alarmas.md) |  |
| 2026-12-23 | Training | Corrección | tab `Training`: el aviso de un hábito dice su nombre como en la app (issue #344) | [alarmas.md](alarmas.md) |  |
| 2026-12-22 | Training, Plan, Yo | Cambio | La alarma en iPhone con AlarmKit (spec 062, FR-019 a FR-024) | [alarmas.md](alarmas.md) |  |
| 2026-12-24 | Yo | Cambio | tab `Yo` → Alarmas: directa, con menos texto y sin los tonos que no despiertan | [alarmas.md](alarmas.md) |  |
| 2026-12-24 | Training | Corrección | tab `Training`: la alarma se abre sola apenas suena, encima de todo | [alarmas.md](alarmas.md) |  |
| 2026-12-22 | Training, Plan, Yo | Cambio | La alarma se ve en pantalla completa y suena hasta que la atiendes (spec 062) | [alarmas.md](alarmas.md) |  |
| 2026-12-23 | Training, Yo | Cambio | tabs `Yo` → Alarmas y `Training` → Horario: el tono de fábrica es «Nuevo día» y se retiran cuatro tonos | [alarmas.md](alarmas.md) |  |
| 2026-12-22 | Training, Yo | Cambio | tabs `Yo` → Alarmas y `Training` → Horario: cinco tonos nuevos, dos de temporada | [alarmas.md](alarmas.md) |  |
| 2026-12-22 | Training, Yo | Corrección | Yo → Alarmas y Training: en iPhone suena el tono elegido (issue #340) | [alarmas.md](alarmas.md) |  |
| 2026-12-24 | — | Cambio | login, «Solicitar acceso» y recuperación de contraseña: el diseño nuevo | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-12-23 | Plan | Cambio | tab `Plan`: la celebración animada al terminar el programa y al cerrar la semana, con música | [plan.md](plan.md) |  |
| 2026-12-24 | Training | Corrección | tab `Training`: la lista ya no se borra cada vez que se vuelve | [training.md](training.md) |  |
| 2026-12-23 | Hoy, Plan, Training, Comunidad, Yo | Corrección | Hoy, Plan, Entrenar, Comunidad y Yo: cargan sin pedidos repetidos | [transversal.md](transversal.md) |  |
| 2026-12-23 | Hoy, Plan, Training, Comunidad, Yo | Cambio | los cinco tabs: la barra flotante y Áureo dorado | [transversal.md](transversal.md) |  |
| 2026-12-23 | Plan | Corrección | tab `Plan`: las hojas, sin nada que el mockup no tenga | [plan.md](plan.md) |  |
| 2026-12-23 | Yo | Cambio | tab `Yo`: el diseño «Pasos» del dueño en Yo, Ajustes, Tu semáforo y El Método (spec 063) | [yo.md](yo.md) |  |
| 2026-12-23 | Hoy | Excepción | tabs `Hoy` y celebración: Bienvenida, Hoy como el mockup `hoy-fenix.html`, con Áureo (spec 063) | [hoy.md](hoy.md) |  |
| 2026-12-22 | Plan | Cambio | tab `Plan`: la ruta con la piel del mockup `renaser-inicio.html` | [plan.md](plan.md) |  |
| 2026-12-21 | Training, Yo | Corrección | tab `Training` y Yo → Alarmas: un solo aviso por hábito, y un hábito en pausa ya no suena (issue #335) | [alarmas.md](alarmas.md) |  |
| 2026-12-21 | Hoy, Plan, Training, Comunidad, Yo | Cambio | Blanco puro en toda la app y botón dorado plano con Nunito | [transversal.md](transversal.md) |  |
| 2026-12-21 | Training, Yo | Cambio | tab `Training` → Horario: cada hábito tiene su tono | [alarmas.md](alarmas.md) |  |
| 2026-12-21 | Training | Cambio | Rediseño de Entrenar → hábitos tal cual el mockup `entrenar-nuevo-habito.html`: ilustraciones, Tus prácticas, vista de una dimensión, Horario y Nuevo hábito | [training.md](training.md) |  |
| 2026-12-14 | Training, Comunidad, Yo, Hoy, Plan | Cambio | Rediseño de Entrenar, Comunidad (Muro) y Yo según el mockup `aprendiz.html`; los colores del mockup pasan a ser la regla de toda la app | [transversal.md](transversal.md) | sí |
| 2026-12-01 | Ingreso | Corrección | Login: al volver de segundo plano con la sesión vencida ya no sale en blanco (issue #317) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-12-01 | Training | Corrección | Al cerrar sesión, cambiar de cuenta o vencerse la sesión, el contador de km y la carrera con GPS ya no siguen contando ni se heredan (issue #241) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-12-01 | Training | Corrección | Carrera con GPS: si otra cuenta empieza la suya en el mismo teléfono, la que estaba a medias ya no se pisa: vuelve cuando entra su dueño (issue #315) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-12-01 | Ingreso | Corrección | Ficha Inicial: al retomarla desde el servidor el departamento se deduce de la ciudad con el catálogo de la app; si no se puede con certeza queda vacío y la ciudad y el distrito se conservan (issue #247) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-12-01 | Yo | Corrección | Yo → Notificaciones: el texto dice «Lo que apagues no te llegará.» (antes prometía que seguía en la bandeja, y no se guarda nada; issue #250) | [yo.md](yo.md) |  |
| 2026-12-01 | Plan | Corrección | «Esta semana» dice «Revisada · te pusiste N de 10» apenas ese eje está revisado, sin esperar a los tres y sin ofrecer cerrarlo otra vez (issue #262) | [plan.md](plan.md) |  |
| 2026-12-01 | Plan | Corrección | «Agendar mis acciones» siempre abre en la lista de acciones: cerrar con la ✕ desde «Elegir hora» ya no deja la rueda de una acción descartada para la próxima vez (issue #261) | [plan.md](plan.md) |  |
| 2026-11-30 | Comunidad | Decisión del dueño | Denunciar y bloquear (spec 061): «Más opciones» en publicaciones, comentarios, mensajes y personas; «Normas y contacto» y «Personas bloqueadas» en Comunidad; normas antes de publicar; bandeja «Denuncias» en Administración (autorizado el 30/11, con todas las opciones recomendadas) | [comunidad.md](comunidad.md) |  |
| 2026-11-30 | Training, Yo | Corrección | En iPhone, la hoja previa al permiso de Salud dice «Continuar» y no se cierra antes del diálogo de Apple (norma 5.1.1(iv), issue #294) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-28 | Training, Hoy, Plan | Corrección | Foto de evidencia en la web: se ve el motivo cuando falta la fecha de toma y un JPG con fecha ya se entrega desde el navegador (issue #284) | [training.md](training.md) |  |
| 2026-11-28 | Plan | Cambio | Plan como ruta: cumplir sin salir de Plan, primer día de un solo nivel, candados que responden, sin separador del mes y con caminito (issues #270 y #271) | [plan.md](plan.md) |  |
| 2026-11-28 | Plan | Corrección | La proyección del mes no inventa cifras con menos de 7 días y se acota a la meta final del objetivo (issue #275) | [plan.md](plan.md) |  |
| 2026-11-28 | Plan | Cambio | Plan más simple: engranaje con texto «Planificar», «Agendar mis acciones» y «Cierra tu día» más cortos, «Tu 80/20» (autorización solo para estos cambios; issue #272) | [plan.md](plan.md) |  |
| 2026-11-28 | Hoy, Plan, Training, Comunidad, Yo | Decisión del dueño | El botón de SER (el fénix) y la burbuja de la guía no tapan el contenido: se esconden con la barra al bajar y el cofre de la ruta de Plan queda lejos de su esquina (issue #224) | [ser-y-fenix.md](ser-y-fenix.md) |  |
| 2026-11-28 | Plan | Corrección | Plan no salta de una interfaz a otra mientras carga (issue #269) | [plan.md](plan.md) |  |
| 2026-11-28 | Plan | Decisión del dueño | El formulario «Plan de la semana» es más simple: a la vista solo el objetivo de la semana; lo opcional plegado, la escala en 5 + 5 y «Viene calculado» solo si el campo viene lleno (issue #282) | [plan.md](plan.md) |  |
| 2026-11-25 | Plan | Cambio | Plan como ruta de niveles detrás del interruptor `plan.ruta` (autorización solo para la spec 058, propuesta R1) | [plan.md](plan.md) |  |
| 2026-11-27 | ninguno | Cambio | Documento `docs/tiendas/notas-y-declaraciones.md`: notas para el revisor de Apple y Google, etiquetas de privacidad, Data safety y lista de verificación antes de cada subida (spec 060, FR-006 a FR-009) | [transversal.md](transversal.md) |  |
| 2026-11-27 | ninguno | Cambio | Consentimiento de la IA: el aviso nombra a Google (Gemini) y los datos que viajan, en el onboarding y antes del primer chat o de la primera voz con el acompañante (spec 060, Apple 5.1.2(i)); quien marca la casilla del onboarding queda con el aviso aceptado | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-11-25 | Hoy, Plan | Decisión | Widget de la pantalla de inicio con las acciones de hoy (spec 059) | [transversal.md](transversal.md) |  |
| 2026-11-28 | Plan | Decisión del dueño | Tocar la fila del widget lleva directo a la hoja «Marcar como hecha» (spec 059, autorización solo para esto) | [transversal.md](transversal.md) |  |
| 2026-11-28 | ninguno | Corrección | El widget no pisa su copia buena al arrancar la app: mientras la sesión carga no se publica nada (spec 059 FR-017) | [transversal.md](transversal.md) |  |
| 2026-11-28 | ninguno | Cambio | Diseño inicial del widget de Android: la marca en vez del recuadro gris con el fénix (spec 059 FR-016) | [transversal.md](transversal.md) |  |
| 2026-11-27 | Hoy, Plan | Decisión del dueño | Rediseño del widget de acciones de hoy: más datos, fondo en imagen acorde a SER (spec 059) | [transversal.md](transversal.md) |  |
| 2026-11-24 | ninguno | Corrección | El permiso de iPhone trae el texto de escritura en Salud (lo exige Apple, error 90683) aunque la app solo lee pasos y distancia (issue #259) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-24 | Training | Decisión del dueño | La Pastilla Renacer funciona como un reproductor de música: controles en la pantalla bloqueada y el Centro de control, con el audio en segundo plano (issue #254, norma 2.5.4 de Apple) | [transversal.md](transversal.md) |  |
| 2026-11-24 | Yo | Cambio | Yo → Preferencias: fila «Salud de Apple» solo en iOS, con el ícono oficial de Apple (autorización del dueño solo para esto; issue #255) | [yo.md](yo.md) |  |
| 2026-11-24 | Training, Yo | Cambio | «Salud de Apple» visible en la app: fila en Yo, ícono oficial, hoja con el nombre y textos de iPhone con el nombre completo (spec 037, norma 2.5.1 de la App Store, issue #255) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-20 | Yo, Comunidad | Decisión del dueño | El rol de mentor, fase 2: objetivos del aprendiz, «Qué sigue» en Mi evaluación, grupos anteriores y el aviso de rojo (spec 057) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-11-19 | ninguno | Cambio | Actualizaciones por internet con EAS Update: `expo-updates`, `runtimeVersion` por fingerprint y un canal por perfil; solo desde el AAB 136 (issue #244) | [transversal.md](transversal.md) |  |
| 2026-11-19 | ninguno | Decisión del dueño | El E2E corre los flujos de Maestro de lo tocado y de lo relacionado (no la suite entera ni solo mobile-mcp) | [transversal.md](transversal.md) |  |
| 2026-11-19 | Yo | Cambio | Yo → Política de privacidad: dice qué lee de Salud de Apple en iPhone y ya no menciona «usar mi ubicación» | [yo.md](yo.md) |  |
| 2026-11-19 | Training | Cambio | Carrera con GPS: el punto del mapa ya no cae en la casa de al lado (lectura fresca, promedio quieto, círculo de precisión y aviso de ubicación aproximada; spec 042 FR-053 a FR-057, #236) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-19 | ninguno | Decisión del dueño | La Ficha Inicial ya no «detecta» la ubicación: sin «Usar mi ubicación», y departamento, ciudad y distrito los elige la persona (issue #235) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-11-18 | Yo | Cambio | El rol de líder de mentores rediseñado: Mis mentores con «Por resolver» y cupo, la ficha del mentor y del aprendiz de la 055, grupos que el líder crea y reparte, consultas, reporte y sesión (spec 056) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-11-17 | Yo, Comunidad | Cambio | El rol de mentor rediseñado: Mis grupos, Mi grupo, la ficha con la semana y el mes, la evidencia y las notas privadas (spec 055, fase 1) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-11-16 | Training | Decisión del dueño | La carrera con GPS también en iPhone, y sin permiso de Face ID | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-16 | Training | Cambio | Kilómetros diarios: en iPhone los pasos y la distancia salen de la app Salud de Apple (spec 037 FR-016 a FR-025, D-362) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-16 | Training | Corrección | Entrenar → Kilómetros: en iPhone el mapa de la carrera es Google Maps con su propia clave (#220) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-16 | Comunidad | Corrección | Comunidad → Tabla: en iPhone el podio no gira en el eje vertical (#216) | [comunidad.md](comunidad.md) |  |
| 2026-11-16 | Hoy, Plan, Training, Comunidad, Yo | Corrección | En iPhone, las ventanas a pantalla completa respetan la isla y la barrita de inicio (#215) | [transversal.md](transversal.md) |  |
| 2026-11-16 | Administración | Cambio | Administración avisa cuando WhatsApp no sale por falta de saldo en YCloud (spec 054, D-361) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-11-16 | Comunidad | Cambio | Comunidad → Eventos: botón para copiar el enlace del evento, junto a «Unirme» (spec 040 FR-039) | [comunidad.md](comunidad.md) |  |
| 2026-11-16 | Comunidad | Corrección | Comunidad → Tribu: los enlaces del chat se pueden tocar (#209) | [comunidad.md](comunidad.md) |  |
| 2026-11-16 | Comunidad | Corrección | Comunidad → Eventos: el detalle de un evento por semáforo va sin fecha (#207) | [comunidad.md](comunidad.md) |  |
| 2026-11-14 | Comunidad | Cambio | Eventos del líder: «Sesión personalizada» como único tipo, semáforo de ayer en «Para quién es» y «Repetir» por días al crear (spec 053; sin tab nuevo) | [comunidad.md](comunidad.md) |  |
| 2026-11-13 | ninguno | Decisión | «El número es único»: «Solicitar acceso» rechaza un WhatsApp que ya es de otra cuenta, con el motivo del servidor en el paso del WhatsApp (spec 051, FR-014 a FR-019) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-11-12 | Yo | Cambio | Yo → Ajustes → Perfil: «WhatsApp» confirmado con un código, para que también el personal recupere su contraseña por WhatsApp (spec 051) | [yo.md](yo.md) |  |
| 2026-11-12 | ninguno | Cambio | «Solicitar acceso» por pasos, con fondo liso y el botón sobre el teclado; el login queda pospuesto (spec 052) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-11-11 | ninguno | Decisión | la app entiende el 429 «Espera un momento» del límite de pedidos y la cola lo reintenta con Retry-After (spec 050, tramo C) | [transversal.md](transversal.md) |  |
| 2026-11-11 | Training | Corrección | la Pastilla entregada sin señal se registra con su hora real (spec 048, issue #186) | [transversal.md](transversal.md) |  |
| 2026-11-10 | Plan | Corrección | «Agendar mis acciones» muestra y conserva lo que el día ya tiene en el servidor (spec 048, issue #185) | [plan.md](plan.md) |  |
| 2026-11-10 | Plan | Corrección | lo agendado sin señal cuenta en «Agendar mis acciones» (spec 048, issue #183) | [transversal.md](transversal.md) |  |
| 2026-11-10 | Hoy, Plan, Training, Comunidad, Yo | Corrección | sin señal se dice «sin señal», no «No se pudo conectar» en rojo (spec 048, issue #182) | [transversal.md](transversal.md) |  |
| 2026-11-10 | Hoy, Plan, Training | Cambio | la app funciona sin internet, fase 3: Plan, Cierra tu día, Código Renaser y planificar hábitos (spec 048, #180) | [transversal.md](transversal.md) |  |
| 2026-11-10 | Comunidad | Cambio | Muro: fotos rápidas con miniatura (spec 049) | [comunidad.md](comunidad.md) |  |
| 2026-11-10 | Training | Cambio | Entrenar pide primero lo esencial | [training.md](training.md) |  |
| 2026-11-10 | Training | Corrección | Kilómetros diarios: una caminata normal cuenta (#172) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-10 | Hoy, Training, Comunidad | Corrección | sin señal, el Código Renaser ya no atrapa, la Pastilla se entrega y el ranking lo dice (spec 048, issue #178) | [transversal.md](transversal.md) | sí |
| 2026-11-10 | Comunidad | Cambio | Comunidad: sin «Todas» en el selector de formación (#169) | [comunidad.md](comunidad.md) |  |
| 2026-11-13 | Administración | Cambio | la ficha del mentor sin programa dice por qué no hay días (cambia D-318, #202) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-11-09 | Hoy, Plan, Training, Comunidad, Yo | Cambio | la app funciona sin internet, fase 1 (spec 048) | [transversal.md](transversal.md) | sí |
| 2026-11-06 | Comunidad | Cambio | la transcripción de las sesiones por Meet se guarda, cifrada y sin mostrarse (spec 047) | [comunidad.md](comunidad.md) |  |
| 2026-11-06 | Comunidad | Cambio | Comunidad → Eventos: eventos para quien tú elijas, y el líder en el chat de soporte (spec 044, D-326) | [comunidad.md](comunidad.md) | sí |
| 2026-11-06 | Hoy, Plan, Training, Comunidad, Yo | Cambio | recorrido de bienvenida hasta el primer post, con confeti, y la pestaña «Entrenar» (spec 045) | [transversal.md](transversal.md) | sí |
| 2026-11-06 | Ingreso | Cambio | el código de verificación también por WhatsApp (spec 043) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-11-06 | Hoy, Comunidad, Yo, Administración | Cambio | el sobrenombre en el Muro (spec 046) | [comunidad.md](comunidad.md) |  |
| 2026-11-05 | Training | Corrección | «Kilómetros diarios»: aceptar los permisos de Health Connect ya no depende de una sola respuesta (issue #127) | [kilometros-y-carrera.md](kilometros-y-carrera.md) | sí |
| 2026-11-05 | Training | Cambio | tab `Training` → Kilómetros en vivo con GPS (spec 042) | [kilometros-y-carrera.md](kilometros-y-carrera.md) | sí |
| 2026-11-05 | Comunidad | Cambio | tab `Comunidad` → Muro en lista compacta estilo Skool | [comunidad.md](comunidad.md) | sí |
| 2026-11-04 | Training | Corrección | las fotos de muchos megapíxeles ya no dan «No se pudo procesar la foto» (issue #120) | [training.md](training.md) |  |
| 2026-11-04 | Comunidad | Cambio | Eventos: el enlace de Meet lo crea el servidor, con una cuenta de Google de Renaser (spec 040, D-321) | [comunidad.md](comunidad.md) | sí |
| 2026-11-04 | Yo | Cambio | Recordatorios de eventos por el chat y por WhatsApp: la baja en Yo → Notificaciones y el aviso de finalidad (spec 041) | [comunidad.md](comunidad.md) |  |
| 2026-11-03 | Plan | Cambio | Cierra tu día con chips de ícono | [plan.md](plan.md) |  |
| 2026-11-03 | Yo | Cambio | Yo → Ajustes → Perfil: sin biografía, sin la fila «Información» y con el WhatsApp de la ficha | [yo.md](yo.md) |  |
| 2026-11-03 | Administración | Cambio | el líder ve los días de sus mentores (D-318, backend #74) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-11-03 | Hoy, Yo | Cambio | Código Renaser compacto: sin párrafos, con los íconos de voz en el renglón y el borrador al escribir | [codigo-renaser-y-mi-radar.md](codigo-renaser-y-mi-radar.md) | sí |
| 2026-11-03 | Hoy, Yo | Cambio | Código Renaser, opción C: sin «Escuchar», con «Dictar» dentro del campo, campo que crece y energía en chips | [codigo-renaser-y-mi-radar.md](codigo-renaser-y-mi-radar.md) |  |
| 2026-11-03 | Hoy | Cambio | textos más compactos en Eventos y Hoy, y un tope a la letra del sistema | [transversal.md](transversal.md) |  |
| 2026-11-03 | Plan, Training | Corrección | números y textos que no cuadraban en Plan, Training, Cierra tu día, Eventos y el Muro (issue #115) | [transversal.md](transversal.md) |  |
| 2026-11-02 | Training | Cambio | Training → Planificar: «Siempre \| Por semana» con flechas, lo guardado marcado y menos texto | [training.md](training.md) |  |
| 2026-11-02 | Training | Corrección | Training dice cuándo empieza el programa de quien empieza mañana (issue #101) | [training.md](training.md) |  |
| 2026-11-02 | Training | Corrección | Training → Planificar: «Por semana» abre en la semana con el cambio guardado, también al volver de «Siempre» (issue #106) | [training.md](training.md) |  |
| 2026-11-02 | Training | Corrección | Training abre en MAÑANA en el Día 0 (issue #107) | [training.md](training.md) |  |
| 2026-11-02 | Training | Cambio | «Kilómetros diarios»: los pasos del teléfono llenan los km (spec 037, D-310) | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-11-02 | Yo | Corrección | Yo: sin fase ni semáforo antes del Día 1 ni sin programa (issue #102) | [yo.md](yo.md) |  |
| 2026-11-02 | Yo, Administración | Decisión | el cronograma de pagos no va en los términos | [pagos.md](pagos.md) |  |
| 2026-11-02 | Administración | Corrección | «Aceptada el …» en la ficha de Administración sale en la zona del teléfono, no en UTC (issue #108) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-11-02 | Ingreso | Cambio | el programa empieza al día siguiente, sin elegir el Día 1 | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) | sí |
| 2026-11-02 | Ingreso | Cambio | Acuerdo de transformación: los términos nuevos, «Mi aceptación» y el cronograma que se firma al entrar (spec 039) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) | sí |
| 2026-11-02 | Ingreso | Corrección | la Ficha Inicial dice el plazo de la formación de cada persona (issue #103) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-11-02 | varios | Cambio | identidad por formación: la bienvenida y la imagen de cada formación (spec 035) | [formaciones.md](formaciones.md) | sí |
| 2026-11-02 | varios | Corrección | ningún «90 días» escrito a mano en lo que ve la persona (issue #104) | [formaciones.md](formaciones.md) |  |
| 2026-11-02 | Hoy | Cambio | SER al día con la lógica nueva y para las tres formaciones (spec 038) | [ser-y-fenix.md](ser-y-fenix.md) | sí |
| 2026-11-02 | Hoy | Corrección | SER: el texto de respaldo de las propuestas ya no queda encima de la tarjeta ni repetido al releer el historial (issue #105) | [ser-y-fenix.md](ser-y-fenix.md) |  |
| 2026-11-02 | varios | Corrección | el selector de hora sin huecos y con las 24 horas a la vista (issue #97) | [transversal.md](transversal.md) |  |
| 2026-11-02 | varios | Decisión | los botones dorados en tipo oración y sin espaciado, en toda la app | [transversal.md](transversal.md) |  |
| 2026-11-02 | varios | Infraestructura | CI de seguridad y alertas de Dependabot del frontend | [transversal.md](transversal.md) |  |
| 2026-11-01 | Hoy, Plan | Cambio | tab `Hoy` (y Plan): la frase siempre, el programa propio en una fila y la fecha de inicio | [hoy.md](hoy.md) | sí |
| 2026-11-01 | Yo | Cambio | cronograma de pagos: «Mi ingreso» en Yo, el bloque «Pago» al aceptar, los pagos en la ficha y los recordatorios de pago (spec 032) | [pagos.md](pagos.md) | sí |
| 2026-11-01 | Administración | Decisión | Administración: la cabecera en dos renglones, y el espacio libre de las pantallas cortas | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-11-01 | varios | Corrección | lo que salió en la segunda jornada del E2E de las formaciones (issues #73 a #80; backend #53 y #54) | [formaciones.md](formaciones.md) | sí |
| 2026-10-31 | Plan, Training | Cambio | «Cierra tu día» pasa de Training a Plan (spec 033) | [plan.md](plan.md) | sí |
| 2026-10-31 | Plan | Cambio | Plan → «Tu 80/20»: tus cifras y el análisis de SER por semana y por mes (spec 031) | [plan.md](plan.md) |  |
| 2026-10-31 | Plan, Training | Cambio | Training → Planificar y Plan: «Solo esta semana», repetir la semana y planificar el mes (spec 028) | [training.md](training.md) | sí |
| 2026-10-31 | Training | Corrección | registro con foto: la foto no se pierde si Android mata la app con la cámara abierta, y «Reintentar» (issues #49 y #51) | [training.md](training.md) |  |
| 2026-10-31 | Training | Cambio | tab `Training` → Tus prácticas: la dimensión abre Planificar directo | [training.md](training.md) |  |
| 2026-10-31 | Training, Yo | Corrección | un aviso de inicio de hábito ya no se muestra ni se queda en la bandeja después de su hora (issue #40) | [alarmas.md](alarmas.md) |  |
| 2026-10-31 | Training, Yo | Decisión | Alarmas silenciosas: se quita la hoja «Tu teléfono cerró Renaser» | [alarmas.md](alarmas.md) |  |
| 2026-10-31 | Comunidad, Administración | Cambio | tab `Comunidad` (Muro) y Administración: ocultar y eliminar publicaciones, solo ADMIN y ALCHEMIST | [comunidad.md](comunidad.md) | sí |
| 2026-10-31 | Hoy | Cambio | Hoy → «Mis mentores»: el líder ve la ficha de todos los aprendices, estén o no en un grupo | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-10-31 | Yo | Cambio | Yo → «Mis mentores» → «Hábitos de todos»: el líder ve, hábito por hábito, quién cumplió y quién no (spec 029) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-10-31 | Ingreso | Cambio | Términos y condiciones editables desde la app, por formación y con versiones (spec 027) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) |  |
| 2026-10-31 | Ingreso | Cambio | ficha con diagnóstico: reemplaza al Mapa de Renacimiento (spec 026) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) | sí |
| 2026-10-31 | varios | Cambio | formaciones: Escuela, Diplomado y Certificación (spec 022) | [formaciones.md](formaciones.md) |  |
| 2026-10-31 | varios | Cambio | hábitos y categorías por formación (spec 023) | [formaciones.md](formaciones.md) |  |
| 2026-10-31 | Administración | Cambio | Administración → Solicitudes: aceptar eligiendo formación, duración, rol y ficha (spec 025) | [formaciones.md](formaciones.md) |  |
| 2026-10-31 | Comunidad | Cambio | la Comunidad de cada formación (spec 024) | [formaciones.md](formaciones.md) | sí |
| 2026-10-31 | varios | Cambio | al juntar las formaciones: Ranking según los hábitos de la formación y el nombre del objetivo según la duración | [formaciones.md](formaciones.md) |  |
| 2026-10-31 | Hoy, Yo | Cambio | Código Renaser con la voz: dictar la respuesta y escuchar la pregunta (spec 030) | [codigo-renaser-y-mi-radar.md](codigo-renaser-y-mi-radar.md) | sí |
| 2026-10-31 | Administración | Cambio | «Código Renaser en las fichas»: Administración decide si el mentor y el líder lo ven (spec 034) | [codigo-renaser-y-mi-radar.md](codigo-renaser-y-mi-radar.md) |  |
| 2026-10-31 | Hoy | Corrección | la guía de arranque de SER ya no se monta sobre el panel de SER (issue #50) | [ser-y-fenix.md](ser-y-fenix.md) |  |
| 2026-10-31 | Hoy, Plan, Training | Cambio | diseño de Hoy, Plan y Training, y la fuente Inter en toda la app | [transversal.md](transversal.md) | sí |
| 2026-10-30 | Hoy | Cambio | tab `Hoy`: la sección del fénix sin el vacío de arriba y de abajo | [hoy.md](hoy.md) |  |
| 2026-10-30 | Comunidad | Decisión | Mentoría del Alquimista solo con semáforo verde (sin cambios en la app) | [comunidad.md](comunidad.md) |  |
| 2026-10-30 | Hoy, Yo | Cambio | tab `Yo` (Mi Radar) y `Hoy`: Mi Radar automático y personalizado (spec 019) | [codigo-renaser-y-mi-radar.md](codigo-renaser-y-mi-radar.md) | sí |
| 2026-10-29 | Hoy, Plan | Cambio | tabs `Hoy` y `Plan`: hábito y Radar en una tarjeta, y las acciones de hoy por eje (spec 016) | [hoy.md](hoy.md) | sí |
| 2026-10-29 | Training, Administración | Cambio | tab `Training` (y las fichas del mentor, del líder y de Administración): Cierra tu día (spec 017) | [plan.md](plan.md) | sí |
| 2026-10-29 | Training | Cambio | tab `Training`: Training por hora (spec 014) | [training.md](training.md) | sí |
| 2026-10-29 | Hoy, Training, Yo | Cambio | tabs `Training`, `Yo` y `Hoy` (registro con foto): KILÓMETROS DIARIOS siempre muestra el campo de km y nunca se envía sin el número | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-10-29 | Hoy, Training, Yo | Cambio | tabs `Training` y `Yo` (y las tarjetas «Tomar foto» de `Hoy` y del chat de SER): KILÓMETROS DIARIOS deja elegir la captura de la galería | [kilometros-y-carrera.md](kilometros-y-carrera.md) |  |
| 2026-10-29 | Comunidad | Cambio | tab `Comunidad` → Ranking: «TÚ» y «Tu posición» solo por id | [comunidad.md](comunidad.md) |  |
| 2026-10-29 | Administración | Cambio | fichas del mentor, del líder y de Administración: tiempo libre de la semana (spec 015) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-10-29 | Hoy | Cambio | tab `Hoy` (personal con más de un papel) y la ficha del líder (spec 018) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-10-29 | Yo, Administración | Cambio | tab `Yo` (y las fichas del mentor, del líder y de Administración): Mi Radar desde el día 8 | [codigo-renaser-y-mi-radar.md](codigo-renaser-y-mi-radar.md) | sí |
| 2026-10-27 | Plan | Cambio | tab `Plan`: los objetivos esperan al Mapa de Renacimiento (issue #37) | [plan.md](plan.md) | sí |
| 2026-10-27 | Training, Yo | Corrección | los recordatorios de un hábito cumplido ya no suenan ese día (issue #33) | [alarmas.md](alarmas.md) |  |
| 2026-10-27 | Hoy, Administración | Cambio | Administración (estado de `Hoy`): Administración y Alquimista ven las evidencias como el líder | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-10-27 | Administración | Corrección | la ficha del mentor abre las evidencias dentro de la app | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-10-20 | Training | Cambio | tab `Training` → Planificar: días solo con íconos, «Otra» en su lugar y pantalla completa | [training.md](training.md) |  |
| 2026-10-20 | Training | Cambio | tab `Training` → Planificar: el recordatorio por día | [alarmas.md](alarmas.md) | sí |
| 2026-10-20 | Training | Cambio | tab `Training` → Planificar: cómo suena la alarma | [alarmas.md](alarmas.md) | sí |
| 2026-10-20 | Plan, Yo | Cambio | tabs `Plan` y `Yo` → Alarmas: las acciones de los objetivos por día y cómo suenan | [alarmas.md](alarmas.md) |  |
| 2026-10-19 | Hoy | Cambio | tab `Hoy`: la tarjeta del semáforo con el mensaje del día y el sticker del búho | [hoy.md](hoy.md) | sí |
| 2026-10-19 | Training, Yo | Cambio | alarmas como el despertador, aviso cuando el teléfono las borra y guía por marca (tab `Yo` → Alarmas, una hoja global y, en Training → Planificar, una oferta única de la guía) | [alarmas.md](alarmas.md) | sí |
| 2026-10-19 | Comunidad | Cambio | tab `Comunidad` → Ranking: «Descargar» la imagen del podio | [comunidad.md](comunidad.md) |  |
| 2026-10-19 | Hoy, Yo | Cambio | tab `Hoy` (semáforo por grupos del líder), las fichas del mentor y de administración, y `Yo` → Notificaciones: el líder de mentores ve el cumplimiento de cada persona por grupo | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-10-19 | Hoy, Yo | Corrección | Código Renaser sin parpadeo y con el 409 | [codigo-renaser-y-mi-radar.md](codigo-renaser-y-mi-radar.md) |  |
| 2026-10-17 | Training | Corrección | hábitos al cambiar de día | [training.md](training.md) |  |
| 2026-10-14 | Hoy, Plan, Training, Comunidad, Yo, Administración | Cambio | los cinco tabs y Administración: lo no disponible se esconde, y la consola Soporte TI suma despliegue, roles personalizados y «ver como» (spec 002, fase 2) | [soporte-ti.md](soporte-ti.md) | sí |
| 2026-10-13 | Training, Comunidad | Cambio | tabs `Training` y `Comunidad` (ranking): el hábito GIMNASIO y su pestaña | [training.md](training.md) |  |
| 2026-10-13 | Hoy, Comunidad, Administración | Cambio | Administración (estado de `Hoy`) y `Comunidad` (info del chat): el rol «Guía de aprendiz», el rol al aprobar y dos arreglos | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-10-13 | Hoy, Plan, Training, Comunidad, Yo | Cambio | los cinco tabs: aviso de mantenimiento cuando una funcionalidad está apagada (spec 002) | [soporte-ti.md](soporte-ti.md) |  |
| 2026-10-12 | Hoy, Administración | Cambio | Administración (estado de `Hoy`): «Hábitos del programa», con audiencia por rol | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-10-10 | Plan | Corrección | Corrección encontrada en el E2E del Mapa del Poder por rol  (backend E-592) | [plan.md](plan.md) |  |
| 2026-10-10 | Ingreso | Corrección | Recuperación del Día 1 de cuentas anteriores  (backend E-594/E-596/E-597) | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) | sí |
| 2026-10-07 | Training | Cambio | tab `Training` y el botón de SER: el momento de cumplir un hábito | [training.md](training.md) | sí |
| 2026-10-07 | Hoy, Training, Yo | Cambio | tabs `Training`, `Hoy` y `Yo`: «Elegir mi Día 1» para el personal | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) | sí |
| 2026-10-07 | Hoy, Training, Yo | Cambio | tabs `Hoy`, `Training` y `Yo`: pantalla completa para los momentos grandes | [ser-y-fenix.md](ser-y-fenix.md) |  |
| 2026-10-07 | Hoy | Cambio | tab `Hoy` (el centro): el fénix se mueve al escucharte, pensar y hablar | [ser-y-fenix.md](ser-y-fenix.md) | sí |
| 2026-10-06 | Comunidad | Cambio | tab `Comunidad` → Eventos: «Quién respondió» y «Pasar lista» (backend D-256) | [comunidad.md](comunidad.md) |  |
| 2026-10-06 | Yo | Cambio | tab `Yo`: el animal de cada fase | [yo.md](yo.md) |  |
| 2026-10-06 | Yo | Cambio | tab `Yo`: la tarjeta de fase «B · Tarjeta héroe» y las imágenes configurables | [yo.md](yo.md) | sí |
| 2026-10-06 | Plan, Yo | Cambio | tabs `Yo` y `Plan`: la misma fase en las dos | [yo.md](yo.md) |  |
| 2026-10-06 | Yo | Cambio | tab `Yo` (Ajustes) y el ingreso: Política de Privacidad (backend D-245) | [yo.md](yo.md) |  |
| 2026-10-06 | Comunidad | Cambio | tab `Comunidad` (Classroom): sin Sparkie, el curso abre a SER | [ser-y-fenix.md](ser-y-fenix.md) |  |
| 2026-10-06 | Hoy | Cambio | tab `Hoy` (el centro) y SER: el fénix | [ser-y-fenix.md](ser-y-fenix.md) | sí |
| 2026-10-05 | Hoy | Cambio | tab `Hoy`: íconos, tipo oración, respuesta al tacto y el día real en el Mapa | [hoy.md](hoy.md) | sí |
| 2026-10-05 | Plan | Cambio | tab `Plan`: sin la vista muerta de hábitos, selector de eje, las cuatro fases, íconos por eje y hojas desde abajo | [plan.md](plan.md) | sí |
| 2026-10-05 | Training | Cambio | tab `Training`: íconos, hojas desde abajo, tipo oración y respuesta al tacto | [training.md](training.md) | sí |
| 2026-10-05 | Training | Cambio | tab `Training`: la racha real de cada hábito | [training.md](training.md) |  |
| 2026-10-05 | Training | Cambio | tab `Training`: la racha congelada del hábito sin track de hoy | [training.md](training.md) |  |
| 2026-10-05 | Comunidad | Cambio | tab `Comunidad` → Eventos: el logo del servicio junto al «dónde» | [comunidad.md](comunidad.md) |  |
| 2026-10-05 | Comunidad | Excepción | tab `Comunidad` (chat): responder y copiar un mensaje, descartar una nota de voz, y la barra de escribir y las burbujas del rediseño | [comunidad.md](comunidad.md) |  |
| 2026-10-05 | Comunidad | Cambio | tab `Comunidad`: íconos, «Cursos» y respuesta al tacto | [comunidad.md](comunidad.md) |  |
| 2026-10-05 | Comunidad | Excepción | tab `Comunidad`, tanda 2 de la propuesta de rediseño (hojas): | [comunidad.md](comunidad.md) |  |
| 2026-10-05 | Yo | Cambio | tab `Yo` → Evidencia: la foto real en cada miniatura | [yo.md](yo.md) | sí |
| 2026-10-05 | Yo | Cambio | tab `Yo`: Yo y el Centro de Perfil y Ajustes | [yo.md](yo.md) | sí |
| 2026-10-05 | Ingreso | Excepción | alta (`LoginScreen`) y onboarding (Ficha Inicial, Términos, «Elige tu Día 1»): forma «de app» | [ingreso-y-onboarding.md](ingreso-y-onboarding.md) | sí |
| 2026-10-05 | Hoy, Yo | Cambio | tabs `Hoy` y `Yo`: ajustes al rediseño | [transversal.md](transversal.md) | sí |
| 2026-10-05 | Hoy, Plan, Training, Comunidad, Yo | Cambio | barra de pestañas (`TabBar`, los cinco tabs): íconos y pastilla de la pestaña abierta | [transversal.md](transversal.md) |  |
| 2026-10-05 | Hoy | Cambio | tab `Hoy` (y los rótulos de toda la app): la fase sin inventar, el rótulo de sección sin espaciado y el cierre del Mapa | [transversal.md](transversal.md) |  |
| 2026-10-05 | Plan, Training, Comunidad, Yo | Cambio | tab `Training` (y Plan, Yo y Comunidad → Eventos): pulido final tras la prueba en Android | [transversal.md](transversal.md) |  |
| 2026-10-02 | Comunidad | Excepción | tab `Comunidad` → Tribu: los chats de soporte de Admin y Alquimista en una sección plegable | [comunidad.md](comunidad.md) |  |
| 2026-10-02 | Comunidad | Excepción | tab `Comunidad`: el encabezado se esconde al desplazar | [comunidad.md](comunidad.md) |  |
| 2026-10-02 | Yo, Administración | Excepción | tab `Yo` y Administración: eliminar cuenta (backend D-243) | [yo.md](yo.md) | sí |
| 2026-10-02 | Comunidad, Yo | Excepción | tabs `Yo` y `Comunidad` (chat de soporte): el botón de emergencia | [yo.md](yo.md) | sí |
| 2026-10-02 | Hoy, Plan, Training, Comunidad, Yo | Excepción | los cinco tabs: la barra de pestañas se esconde al desplazar | [transversal.md](transversal.md) |  |
| 2026-10-01 | Hoy | Excepción | tab `Hoy`, «Mis mentores» del Líder de Mentores | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-09-30 | Hoy | Excepción | tab `Hoy`, el orbe con la voz en vivo como una conversación abierta | [ser-y-fenix.md](ser-y-fenix.md) |  |
| 2026-09-29 | Comunidad | Excepción | tab `Comunidad` (chat): nombres de los chats y avisos de mensajes | [comunidad.md](comunidad.md) |  |
| 2026-09-28 | Hoy, Yo, Administración | Excepción | tabs `Yo` y `Hoy`, Administración y las dos fichas del aprendiz: la Caja Renaser | [yo.md](yo.md) | sí |
| 2026-09-27 | Hoy | Decisión | semáforo: los días con la cuenta suspendida no se miden (backend D-209) | [hoy.md](hoy.md) |  |
| 2026-09-27 | Hoy | Excepción | tab `Hoy`, cifra de «Hábitos de hoy» (S-9 de `docs/specs/RETROALIMENTACION_2026-09-26.md` del backend, E-257) | [hoy.md](hoy.md) | sí |
| 2026-09-27 | Yo | Excepción | tab `Yo` → Alarmas: la voz Dora dice el nombre del hábito, y sonidos para alertar y para relajar (decisiones del dueño de ese día, con sus notas: «que diga el nombre del hábito nomás y que sea rápido como está», tono antes de la voz «sí», y de los sonidos «déjalos como está y opcional que escoja el usuario») | [alarmas.md](alarmas.md) |  |
| 2026-09-27 | Hoy, Administración | Excepción | Administración (estado de `Hoy`), «Bienvenida» | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) |  |
| 2026-09-27 | Training, Comunidad, Administración | Arreglos de E2E | Arreglos del e2e web del 2026-09-27 — tabs `Comunidad` (Classroom) y `Training`, onboarding y Administración (pedido del coordinador sobre los hallazgos TRB-04, TRN-02, PLN-02, PLN-03, ONB-02 y ADM-01) | [transversal.md](transversal.md) | sí |
| 2026-09-27 | varios | Arreglos de E2E | Arreglos del e2e del 2026-09-27 (pedidos del coordinador; hallazgos ADM-12, ADM-13, ADM-14 y CHT-06) | [transversal.md](transversal.md) |  |
| 2026-09-26 | Hoy, Training | Excepción | tabs `Training` y `Hoy`, registro con foto | [training.md](training.md) | sí |
| 2026-09-26 | Plan, Yo | Excepción | tabs `Yo` y `Plan`, aviso con voz y recordatorios de las acciones de los objetivos (decisiones del dueño de ese día) | [alarmas.md](alarmas.md) | sí |
| 2026-09-26 | Comunidad | Excepción | tab `Comunidad`, pestaña *Tribu* y chat (dos pedidos del dueño de ese día) | [comunidad.md](comunidad.md) | sí |
| 2026-09-26 | Plan, Comunidad, Yo | Excepción | tabs `Comunidad`, `Yo` y `Plan`, eventos, avisos y alarmas (E-4 a E-10 de `docs/specs/RETROALIMENTACION_2026-09-26.md` del backend, y §9 con las decisiones del dueño de ese día) | [comunidad.md](comunidad.md) |  |
| 2026-09-26 | Hoy | Excepción | tab `Hoy`, tarjetas del mentor y de administración (retroalimentación del 26/09, spec `docs/specs/RETROALIMENTACION_2026-09-26.md` del backend, S-1, S-6 y A-1) | [liderazgo-y-administracion.md](liderazgo-y-administracion.md) | sí |
| 2026-09-26 | Hoy | Excepción | tab `Hoy`, la foto de una ACCIÓN del día desde el acompañante (D-178 del backend) | [ser-y-fenix.md](ser-y-fenix.md) |  |
| 2026-09-26 | Hoy, Training, Comunidad | Excepción | tabs `Training`, `Comunidad` y `Hoy`, velocidad (V-1..V-4 de `docs/specs/RETROALIMENTACION_2026-09-26.md` del backend) | [transversal.md](transversal.md) |  |
| 2026-09-25 | Hoy | Excepción | tab `Hoy`, tarjeta del semáforo | [hoy.md](hoy.md) | sí |
| 2026-09-22 | Plan | Excepción | tab `Plan`, las acciones bajan al día | [plan.md](plan.md) |  |
| 2026-09-22 | Hoy, Plan | Excepción | tabs `Hoy` y `Plan` | [plan.md](plan.md) |  |
| 2026-09-22 | Plan | Excepción | tab `Plan`, la cifra del mes se toca para corregirla | [plan.md](plan.md) |  |
| 2026-09-22 | Plan | Excepción | tab `Plan`, tarjeta del mes | [plan.md](plan.md) | sí |
| 2026-09-22 | Plan, Training | Excepción | tabs `Training` y `Plan` | [training.md](training.md) | sí |
| 2026-09-22 | Comunidad | Excepción | tab `Comunidad`, pestaña *Tribu* | [comunidad.md](comunidad.md) | sí |
| 2026-09-21 | Plan, Comunidad, Yo | Excepción | tabs `Plan`, `Comunidad` y `Yo` | [transversal.md](transversal.md) |  |
| 2026-09-16 | Yo | Excepción | tab `Yo` | [yo.md](yo.md) |  |
