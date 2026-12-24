package expo.modules.renaseralarmas

import android.app.ActivityManager
import android.app.AlarmManager
import android.app.ApplicationExitInfo
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import expo.modules.renaseralarmas.pantalla.Estados
import expo.modules.renaseralarmas.pantalla.PantallaDeAlarma
import expo.modules.renaseralarmas.pantalla.Tema
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Locale

/**
 * Lo único que la app no podía saber desde JavaScript (D-217, 2026-09-28): si Android le deja
 * programar alarmas EXACTAS. `expo-notifications` lo consulta por dentro para elegir la clase de
 * alarma, pero no lo expone; sin el permiso «Alarmas y recordatorios» (Android 14+ no lo concede
 * solo) la alarma sale inexacta y puede sonar hasta ~40 minutos tarde (E-314).
 *
 * Además abre la pantalla del sistema DIRECTO en Renaser: con `Linking.sendIntent` no se puede
 * mandar el `package:` como dato del intent, y Android abría la lista de todas las apps.
 *
 * ## Spec 007 (2026-10-19): alarmas que el teléfono borra
 *
 * Honor y Huawei (y a veces Xiaomi, Oppo o Vivo) tratan «quitar de recientes» o el ahorro de batería como
 * una DETENCIÓN FORZADA de la app, y Android borra todas sus alarmas hasta que la persona la vuelve a abrir.
 * Ningún tipo de alarma sobrevive a eso; lo único posible es enterarse y llevar a la persona al ajuste de
 * su marca. Dos funciones nuevas, ninguna lanza (ante un error devuelven el valor neutro del contrato,
 * `specs/007-alarmas-confiables/contracts/modulo-renaser-alarmas.md`):
 *
 * - [leerDetencionForzada] (`detencionForzadaDesde`): si el sistema detuvo la app a la fuerza desde `desdeMs`.
 * - [abrirPantallaDeLaMarca] (`abrirAjusteDeLaMarca`): abre «Inicio de aplicaciones» (o el equivalente) de la
 *   marca; si no existe, la lista de optimización de batería del sistema y, por último, los ajustes de Renaser.
 *
 * ## Refuerzos generales (2026-10-19, FR-020 a FR-022): que no dependa de que una marca cuente bien por qué salió
 *
 * - [leerProximaAlarmaPropia] (`proximaAlarmaPropia`): ¿la «próxima alarma» del sistema es de Renaser? Si la app
 *   tiene alarmas programadas y el sistema no tiene ninguna suya, el teléfono las borró aunque el motivo de
 *   salida no lo diga. Lo decide la app (`alarmasVivas.ts`); acá solo se lee.
 * - [MARCAS_QUE_DETIENEN_APPS] (FR-022): en esas marcas, en Android 11 a 14, una salida por «quitar de recientes»
 *   también borra las alarmas, así que cuenta como detención. En las demás no (probado en el emulador).
 *
 * Nunca se pide la excepción directa de optimización de batería: Google Play la restringe a apps que no son
 * de reloj ni de llamadas. Solo se ABRE una pantalla del sistema y la persona decide. Como `startActivity`
 * con un componente explícito no necesita visibilidad del paquete, el manifiesto no declara `queries`: se
 * intenta y se captura el fallo.
 */
class RenaserAlarmasModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("RenaserAlarmas")

    /** `true` si las alarmas salen exactas. Antes de Android 12 no hacía falta ningún permiso. */
    Function("puedeProgramarAlarmasExactas") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return@Function true
      val contexto = appContext.reactContext ?: return@Function null
      val alarmas = contexto.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      alarmas.canScheduleExactAlarms()
    }

    /** Abre «Alarmas y recordatorios» de Renaser. `false` si no hay tal pantalla (Android 11 o menos). */
    Function("abrirAjusteDeAlarmasExactas") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return@Function false
      val contexto = appContext.currentActivity ?: appContext.reactContext ?: return@Function false
      val intento = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + contexto.packageName))
      if (appContext.currentActivity == null) intento.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      contexto.startActivity(intento)
      true
    }

    /**
     * `{ detenida, cuando, motivo }`: ¿el sistema (o la persona) detuvo Renaser a la fuerza después de
     * `desdeMs` (milisegundos desde 1970)? `cuando` es el instante de la detención o del arranque que la
     * siguió; `motivo` es un resumen corto para el log.
     */
    Function("detencionForzadaDesde") { desdeMs: Double ->
      leerDetencionForzada(desdeMs.toLong())
    }

    /** `'pantalla_de_la_marca' | 'lista_de_bateria' | 'ajustes_de_la_app' | 'ninguna'`: lo que se abrió. */
    Function("abrirAjusteDeLaMarca") {
      abrirPantallaDeLaMarca()
    }

    /**
     * `'propia' | 'de_otra_app' | 'ninguna' | 'desconocido'`: de quién es la «próxima alarma» del sistema
     * (la que Android muestra con el ícono del despertador). `propia` si la puso Renaser, `de_otra_app` si es
     * del reloj de la persona u otra app, `ninguna` si el sistema no tiene ninguna, `desconocido` si no se pudo
     * leer.
     */
    Function("proximaAlarmaPropia") {
      leerProximaAlarmaPropia()
    }

    // --- Spec 062: la alarma en pantalla completa ---

    OnCreate {
      PantallaDeAlarma.appDelante = appContext.currentActivity?.hasWindowFocus() == true
    }

    // Entrar a Renaser con una alarma sonando lleva a su pantalla.
    OnActivityEntersForeground {
      PantallaDeAlarma.appDelante = true
      appContext.reactContext?.let { PantallaDeAlarma.abrirLaQueSuena(it) }
    }

    OnActivityEntersBackground {
      PantallaDeAlarma.appDelante = false
    }

    /** ¿Puede la alarma ponerse encima de otra app con el teléfono en uso? `null`: este teléfono no lo permite nunca (Android Go), no hay nada que pedir. */
    Function("puedeSobreponerse") {
      val contexto = appContext.reactContext ?: return@Function null
      if (PantallaDeAlarma.puedeSobreponerse(contexto)) return@Function true
      val memoria = contexto.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && memoria.isLowRamDevice) null else false
    }

    Function("abrirAjusteDeSobreponerse") {
      val contexto = appContext.currentActivity ?: appContext.reactContext ?: return@Function false
      val intento = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + contexto.packageName))
      if (appContext.currentActivity == null) intento.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      intentarAbrir(contexto, intento, false)
    }

    /** `false` solo si Android 14+ no concedió la pantalla completa. */
    Function("puedeUsarPantallaCompleta") {
      val contexto = appContext.reactContext ?: return@Function null
      PantallaDeAlarma.permitida(contexto)
    }

    Function("abrirAjusteDePantallaCompleta") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return@Function false
      val contexto = appContext.currentActivity ?: appContext.reactContext ?: return@Function false
      val intento = Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + contexto.packageName))
      if (appContext.currentActivity == null) intento.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      intentarAbrir(contexto, intento, false)
    }

    /** `true` una sola vez si ese aviso se apagó deslizando. */
    Function("seApagoDeslizando") { identificador: String ->
      val contexto = appContext.reactContext ?: return@Function false
      Estados.consumirApagada(contexto, identificador)
    }

    Function("quitarPantalla") { clave: String ->
      appContext.reactContext?.let { PantallaDeAlarma.quitarClave(it, clave) }
      Unit
    }

    /** El modo elegido en Yo (`HojaPantallaCompleta`). */
    Function("usarTemaEnLaPantalla") { oscuro: Boolean ->
      appContext.reactContext?.let { Tema.guardar(it, oscuro) }
      Unit
    }

    Function("quitarTodasLasPantallas") {
      appContext.reactContext?.let { PantallaDeAlarma.quitarTodas(it) }
      Unit
    }
  }

  // --- ¿Siguen vivas las alarmas? ------------------------------------------------------------------

  /**
   * Las alarmas de Renaser son del tipo despertador (`setAlarmClock`, parche de `expo-notifications`) y llevan
   * como `showIntent` un `PendingIntent` creado por esta app: por eso el sistema las devuelve en
   * `getNextAlarmClock()` con `creatorPackage` igual a nuestro paquete. `getNextAlarmClock()` existe desde
   * Android 5 (API 21) y `creatorPackage`, desde Android 4.2 (API 17). Es GLOBAL: si la próxima alarma es del
   * reloj de la persona, no se puede decir nada de las nuestras (`de_otra_app`). Un `showIntent` ausente
   * tampoco se puede atribuir a Renaser. Nunca lanza.
   */
  private fun leerProximaAlarmaPropia(): String {
    try {
      val contexto = appContext.reactContext ?: return "desconocido"
      val gestor = contexto.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return "desconocido"
      val proxima = gestor.nextAlarmClock ?: return "ninguna"
      val propia = proxima.showIntent?.creatorPackage == contexto.packageName
      Log.i("RenaserAlarmas", "proxima alarma del sistema: " + (if (propia) "de Renaser" else "de otra app"))
      return if (propia) "propia" else "de_otra_app"
    } catch (e: Exception) {
      Log.w("RenaserAlarmas", "No se pudo leer la proxima alarma del sistema: " + e.javaClass.simpleName)
      return "desconocido"
    }
  }

  // --- Detención forzada ---------------------------------------------------------------------------

  /**
   * - Android 15 (API 35) o más: el arranque actual dice si el proceso se lanzó tras una detención forzada
   *   (`ApplicationStartInfo.wasForceStopped()`, pensado justo para «volver a registrar las alarmas»).
   * - Android 11 a 14 (API 30–34): el historial de salidas del proceso. Una salida `REASON_USER_REQUESTED` es
   *   «Detener» en Ajustes **o** quitar de recientes; en un Android sin capa del fabricante lo segundo NO
   *   borra las alarmas (probado en el emulador el 19/10), así que se descarta por su sub-razón.
   * - Android 10 o menos: no hay historial; nunca detenida.
   */
  private fun leerDetencionForzada(desdeMs: Long): Map<String, Any?> {
    try {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return SIN_DETENCION
      val contexto = appContext.reactContext ?: return SIN_DETENCION
      val gestor = contexto.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager ?: return SIN_DETENCION
      return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
        detencionEnElArranque(gestor, desdeMs)
      } else {
        detencionEnLasSalidas(gestor, contexto.packageName, desdeMs)
      }
    } catch (e: Exception) {
      Log.w("RenaserAlarmas", "No se pudo leer si el sistema detuvo la app: " + e.javaClass.simpleName)
      return SIN_DETENCION
    }
  }

  /**
   * Android 15+: algún arranque posterior a `desdeMs` vino después de una detención forzada.
   *
   * E-638: no se filtra por `pid`. En el emulador (Android 17) los arranques en frío quedan con `pid=0` en el
   * historial, así que comparar con `Process.myPid()` no encontraba nunca el arranque forzado. Se ubica cada
   * arranque por su instante de lanzamiento (`START_TIMESTAMP_LAUNCH`, nanos de `elapsedRealtime`) pasado a
   * hora de reloj.
   */
  private fun detencionEnElArranque(gestor: ActivityManager, desdeMs: Long): Map<String, Any?> {
    val ahoraReloj = System.currentTimeMillis()
    val ahoraElapsedNanos = SystemClock.elapsedRealtimeNanos()
    var forzado: Pair<Long, android.app.ApplicationStartInfo>? = null
    for (arranque in gestor.getHistoricalProcessStartReasons(ARRANQUES_A_REVISAR)) {
      val lanzadoNanos = arranque.startupTimestamps[android.app.ApplicationStartInfo.START_TIMESTAMP_LAUNCH] ?: continue
      val cuando = ahoraReloj - (ahoraElapsedNanos - lanzadoNanos) / 1_000_000
      if (cuando <= desdeMs) continue
      Log.i(
        "RenaserAlarmas",
        "arranque forzado=" + arranque.wasForceStopped() + " tipo=" + arranque.startType +
          " razon=" + arranque.reason + " estado=" + arranque.startupState,
      )
      // Solo en frío: una detención forzada mata el proceso, así que el arranque que la sigue es COLD. Un arranque
      // tibio o caliente del mismo proceso (tocar un aviso con la app viva) hereda `wasForceStopped` y la contaba otra vez.
      val enFrio = arranque.startType == android.app.ApplicationStartInfo.START_TYPE_COLD
      if (enFrio && arranque.wasForceStopped() && (forzado == null || cuando > forzado.first)) forzado = cuando to arranque
    }
    val (cuando, arranque) = forzado ?: return SIN_DETENCION
    return detenidaEn(cuando, "arranque forzado=true tipo=" + arranque.startType + " razon=" + arranque.reason)
  }

  /**
   * Android 11–14: la salida `REASON_USER_REQUESTED` más nueva que `desdeMs`. Una salida por quitar de recientes
   * solo cuenta en las marcas que detienen apps (FR-022: allí SÍ borra las alarmas); en las demás se descarta.
   */
  private fun detencionEnLasSalidas(gestor: ActivityManager, paquete: String, desdeMs: Long): Map<String, Any?> {
    val salidas = gestor.getHistoricalProcessExitReasons(paquete, 0, SALIDAS_A_REVISAR)
    val quitarDeRecientesCuenta = marcaQueDetieneApps(marcaEnMinusculas())
    var detencion: ApplicationExitInfo? = null
    var descartada: ApplicationExitInfo? = null
    for (salida in salidas) {
      if (salida.timestamp <= desdeMs) continue
      // Todo lo posterior a la última revisión va al log: sirve para medir qué reporta cada marca.
      Log.i("RenaserAlarmas", "salida " + salida.toString() + " descripcion=" + salida.description)
      if (salida.reason != ApplicationExitInfo.REASON_USER_REQUESTED) continue
      if (esQuitarDeRecientes(salida.toString(), salida.description) && !quitarDeRecientesCuenta) {
        if (descartada == null || salida.timestamp > descartada.timestamp) descartada = salida
      } else if (detencion == null || salida.timestamp > detencion.timestamp) {
        detencion = salida
      }
    }
    if (detencion != null) {
      val porRecientes = esQuitarDeRecientes(detencion.toString(), detencion.description)
      val motivo = (if (porRecientes) "quitada de recientes en una marca que detiene apps: " else "") + resumen(detencion)
      return detenidaEn(detencion.timestamp, motivo)
    }
    // Sin detención: el motivo de lo descartado (si lo hubo) se devuelve igual, para el log de quien mide.
    val motivo = descartada?.let { resumen(it) }
    return mapOf("detenida" to false, "cuando" to null, "motivo" to motivo)
  }

  /** `subreason=22` es «remove task» (quitar de recientes); también se mira la descripción por si cambia. */
  private fun esQuitarDeRecientes(texto: String, descripcion: String?): Boolean {
    val normalizado = (texto + " " + (descripcion ?: "")).lowercase(Locale.ROOT).replace('_', ' ')
    return normalizado.contains("subreason=22") || normalizado.contains("remove task")
  }

  private fun resumen(salida: ApplicationExitInfo): String = salida.toString().take(LARGO_DEL_MOTIVO)

  private fun detenidaEn(cuando: Long, motivo: String): Map<String, Any?> =
    mapOf("detenida" to true, "cuando" to cuando.toDouble(), "motivo" to motivo.take(LARGO_DEL_MOTIVO))

  // --- Pantalla de la marca ------------------------------------------------------------------------

  /**
   * Prueba, en orden, las pantallas de la marca (research R3); si ninguna abre, la lista de optimización de
   * batería del sistema y, por último, los ajustes de Renaser. Devuelve el paso que abrió, o `ninguna`.
   */
  private fun abrirPantallaDeLaMarca(): String {
    try {
      val actividad = appContext.currentActivity
      val contexto: Context = actividad ?: appContext.reactContext ?: return "ninguna"
      val sinActividad = actividad == null
      val marca = marcaEnMinusculas()
      val guia = guiaDeLaMarca(marca)

      for (pantalla in guia.pantallas) {
        val intento = Intent().setComponent(ComponentName(pantalla.paquete, pantalla.clase))
        if (pantalla.conDatosDeLaApp) {
          // Xiaomi abre la configuración de ESTA app solo si se le dice cuál (paquete y nombre).
          intento.putExtra("package_name", contexto.packageName)
          intento.putExtra("package_label", contexto.applicationInfo.loadLabel(contexto.packageManager).toString())
        }
        if (intentarAbrir(contexto, intento, sinActividad)) {
          Log.i("RenaserAlarmas", "marca='" + marca + "' abrió " + pantalla.paquete + "/" + pantalla.clase)
          return "pantalla_de_la_marca"
        }
      }
      if (guia.conListaDeBateria &&
        intentarAbrir(contexto, Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS), sinActividad)
      ) {
        Log.i("RenaserAlarmas", "marca='" + marca + "' abrió la lista de batería del sistema")
        return "lista_de_bateria"
      }
      val detalles = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + contexto.packageName))
      if (intentarAbrir(contexto, detalles, sinActividad)) {
        Log.i("RenaserAlarmas", "marca='" + marca + "' abrió los ajustes de la app")
        return "ajustes_de_la_app"
      }
      Log.i("RenaserAlarmas", "marca='" + marca + "' no pudo abrir ninguna pantalla")
    } catch (e: Exception) {
      Log.w("RenaserAlarmas", "No se pudo abrir el ajuste de la marca: " + e.javaClass.simpleName)
    }
    return "ninguna"
  }

  /** `Build.MANUFACTURER + " " + Build.BRAND` en minúsculas: el fabricante y la marca pueden ser distintos. */
  private fun marcaEnMinusculas(): String = (Build.MANUFACTURER + " " + Build.BRAND).lowercase(Locale.ROOT)

  /** `true` si la pantalla se abrió. Una que no existe o no es pública en este teléfono no es un error. */
  private fun intentarAbrir(contexto: Context, intento: Intent, sinActividad: Boolean): Boolean {
    return try {
      if (sinActividad) intento.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      contexto.startActivity(intento)
      true
    } catch (e: ActivityNotFoundException) {
      false
    } catch (e: SecurityException) {
      false
    } catch (e: Exception) {
      false
    }
  }

  private companion object {
    /** Cuántos arranques / salidas anteriores se miran. El sistema guarda unas pocas. */
    const val ARRANQUES_A_REVISAR = 5
    const val SALIDAS_A_REVISAR = 16
    const val LARGO_DEL_MOTIVO = 240
  }
}

/** Lo que devuelve `detencionForzadaDesde` cuando no hubo detención o no se pudo saber. */
private val SIN_DETENCION: Map<String, Any?> = mapOf("detenida" to false, "cuando" to null, "motivo" to null)

/**
 * Las marcas que detienen apps (FR-021 y FR-022): al quitar Renaser de recientes, o por el ahorro de batería, el
 * sistema la trata como detención forzada y borra sus alarmas. La app (`utils/marcaDelTelefono.ts`) reconoce las
 * mismas, y `moduloNativoDeAlarmas.test.ts` vigila que las dos listas no se desfasen.
 */
private val MARCAS_QUE_DETIENEN_APPS =
  listOf("honor", "huawei", "xiaomi", "redmi", "poco", "oppo", "realme", "oneplus", "vivo", "iqoo", "samsung")

/** `marca` es `Build.MANUFACTURER + " " + Build.BRAND` en minúsculas. */
private fun marcaQueDetieneApps(marca: String): Boolean = MARCAS_QUE_DETIENEN_APPS.any { it in marca }

/** Una pantalla del fabricante. `conDatosDeLaApp`: pide en el intento el paquete y el nombre de la app (Xiaomi). */
private class PantallaDeLaMarca(val paquete: String, val clase: String, val conDatosDeLaApp: Boolean = false)

/** Qué abrir para una marca. Samsung se salta la lista genérica: sus ajustes de la app llevan a «Batería». */
private class GuiaDeLaMarca(val pantallas: List<PantallaDeLaMarca>, val conListaDeBateria: Boolean = true)

/** `marca` es `Build.MANUFACTURER + " " + Build.BRAND` en minúsculas: el fabricante y la marca pueden ser distintos. */
private fun guiaDeLaMarca(marca: String): GuiaDeLaMarca = when {
  "honor" in marca -> GuiaDeLaMarca(PANTALLAS_DE_HONOR + PANTALLAS_DE_HUAWEI)
  "huawei" in marca -> GuiaDeLaMarca(PANTALLAS_DE_HUAWEI)
  "xiaomi" in marca || "redmi" in marca || "poco" in marca -> GuiaDeLaMarca(PANTALLAS_DE_XIAOMI)
  "samsung" in marca -> GuiaDeLaMarca(PANTALLAS_DE_SAMSUNG, conListaDeBateria = false)
  "oppo" in marca || "realme" in marca || "oneplus" in marca -> GuiaDeLaMarca(PANTALLAS_DE_OPPO + PANTALLAS_DE_ONEPLUS_VIEJO)
  "vivo" in marca || "iqoo" in marca -> GuiaDeLaMarca(PANTALLAS_DE_VIVO)
  else -> GuiaDeLaMarca(emptyList())
}

// Los componentes que usan AutoStarter y otras apps mantenidas (research R3). Todos son frágiles: cambian
// entre versiones del sistema y algunos no son públicos, por eso se prueban en orden y se captura el fallo.

private val PANTALLAS_DE_HONOR = listOf(
  PantallaDeLaMarca("com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"),
  PantallaDeLaMarca("com.hihonor.systemmanager", "com.hihonor.systemmanager.appcontrol.activity.StartupAppControlActivity"),
)

private val PANTALLAS_DE_HUAWEI = listOf(
  PantallaDeLaMarca("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"),
  PantallaDeLaMarca("com.huawei.systemmanager", "com.huawei.systemmanager.appcontrol.activity.StartupAppControlActivity"),
  PantallaDeLaMarca("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity"),
)

private val PANTALLAS_DE_XIAOMI = listOf(
  PantallaDeLaMarca("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"),
  PantallaDeLaMarca("com.miui.powerkeeper", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity", conDatosDeLaApp = true),
)

private val PANTALLAS_DE_SAMSUNG = listOf(
  PantallaDeLaMarca("com.samsung.android.lool", "com.samsung.android.sm.battery.ui.BatteryActivity"),
  PantallaDeLaMarca("com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity"),
  PantallaDeLaMarca("com.samsung.android.sm_cn", "com.samsung.android.sm.ui.battery.BatteryActivity"),
)

private val PANTALLAS_DE_OPPO = listOf(
  PantallaDeLaMarca("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"),
  PantallaDeLaMarca("com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"),
  PantallaDeLaMarca("com.oplus.safecenter", "com.oplus.safecenter.permission.startup.StartupAppListActivity"),
  PantallaDeLaMarca("com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"),
)

/** OnePlus de antes de ColorOS. */
private val PANTALLAS_DE_ONEPLUS_VIEJO = listOf(
  PantallaDeLaMarca("com.oneplus.security", "com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity"),
)

private val PANTALLAS_DE_VIVO = listOf(
  PantallaDeLaMarca("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"),
  PantallaDeLaMarca("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"),
  PantallaDeLaMarca("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity"),
)
