package expo.modules.renaseralarmas.pantalla

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.ActivityOptions
import android.app.KeyguardManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * La alarma en pantalla completa (spec 062).
 *
 * No programa alarmas: las sigue programando `expo-notifications`. El parche `scripts/arreglar-pantalla-de-alarma.js` le
 * pasa a [adornar] cada aviso que lleva `data.pantalla` justo antes de publicarlo (por reflexión: ese módulo no depende
 * de este). Ante cualquier duda o error se devuelve el aviso tal cual, que suena como siempre.
 *
 * [Estados] es la única fuente de verdad de qué alarma está sonando o pospuesta: la pantalla, el receptor y JavaScript
 * leen y escriben ahí, y la pantalla se cierra sola cuando su entrada desaparece.
 */
object PantallaDeAlarma {
  private const val ETIQUETA = "RenaserAlarmas"
  private const val SUFIJO_CANAL = "-alarma"
  private const val SUFIJO_CANAL_A_LA_VISTA = "-alarma-a-la-vista"
  private const val CANAL_POSPUESTA = "alarma-pospuesta"
  private const val CANAL_SIN_ATENDER = "alarma-sin-atender"
  /** Suena hasta que la persona la desliza o la pospone (dueño, 2026-12-28). El tope es por si el teléfono quedó solo: no gasta la batería entera. */
  private const val SIN_ATENDER_MS = 30 * 60_000L
  const val POSPONER_MS = 5 * 60_000L

  const val ACCION_REPETIR = "expo.modules.renaseralarmas.REPETIR"
  const val ACCION_VENCER = "expo.modules.renaseralarmas.VENCER"

  const val EXTRA_TAG = "renaser.tag"
  const val EXTRA_ID = "renaser.id"
  const val EXTRA_DATOS = "renaser.datos"
  const val EXTRA_AVISO = "renaser.aviso"

  /** Lo que viaja de un lado a otro: el aviso ORIGINAL (sin adornar), su etiqueta y número, y `data.pantalla`. */
  class Aviso(val original: Notification, val tag: String, val id: Int, val datos: String) {
    fun ponerEn(intento: Intent): Intent = intento
      .putExtra(EXTRA_AVISO, original)
      .putExtra(EXTRA_TAG, tag)
      .putExtra(EXTRA_ID, id)
      .putExtra(EXTRA_DATOS, datos)

    companion object {
      @Suppress("DEPRECATION")
      fun de(intento: Intent?): Aviso? {
        val original = intento?.getParcelableExtra<Notification>(EXTRA_AVISO) ?: return null
        val tag = intento.getStringExtra(EXTRA_TAG) ?: return null
        val datos = intento.getStringExtra(EXTRA_DATOS) ?: return null
        return Aviso(original, tag, intento.getIntExtra(EXTRA_ID, 0), datos)
      }
    }
  }

  private fun avisos(contexto: Context) = contexto.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun alarmas(contexto: Context) = contexto.getSystemService(Context.ALARM_SERVICE) as AlarmManager

  /** `true` si Android deja abrir la pantalla completa. Antes de Android 14 no hacía falta permiso. */
  fun permitida(contexto: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE || avisos(contexto).canUseFullScreenIntent()

  private fun audio(contexto: Context) = contexto.getSystemService(Context.AUDIO_SERVICE) as AudioManager

  /** El volumen de ALARMA (el que usa el sonido, distinto del timbre y del de la música). 0 también si el teléfono la tiene callada. */
  fun volumen(contexto: Context): Int = audio(contexto).run { if (isStreamMute(AudioManager.STREAM_ALARM)) 0 else getStreamVolume(AudioManager.STREAM_ALARM) }

  /**
   * ¿La alarma [tag] debería estar oyéndose y no se oye? Android la calla en dos casos y no la retoma: si se publicó con el volumen en 0 y después se
   * subió, y apenas se aprieta un botón de volumen, que toma como «ya la escuché» (#375, dueño, 2026-12-29). La que solo vibra no se puede escuchar
   * desde acá: vuelve a vibrar solo si [porBoton] la calló.
   */
  fun seCallo(contexto: Context, tag: String, porBoton: Boolean): Boolean {
    if (volumen(contexto) == 0 || enLlamada(contexto)) return false
    val publicado = avisos(contexto).activeNotifications.firstOrNull { it.tag == tag } ?: return false
    val canal = avisos(contexto).getNotificationChannel(publicado.notification.channelId) ?: return false
    if (canal.sound == null) return porBoton && canal.shouldVibrate()
    return audio(contexto).activePlaybackConfigurations.none { it.audioAttributes.usage == AudioAttributes.USAGE_ALARM }
  }

  private fun enLlamada(contexto: Context): Boolean {
    val modo = audio(contexto).mode
    return modo != AudioManager.MODE_NORMAL
  }

  /** La llama el parche de `expo-notifications` por reflexión: no cambiar el nombre ni los parámetros. */
  @JvmStatic
  fun adornar(contexto: Context, original: Notification, datos: String, tag: String, id: Int): Notification {
    val alInstante = seAbreSola(contexto)
    val aviso = adornarCon(contexto, original, datos, tag, id, aLaVista = alInstante)
    // Con el aviso ya publicado: si la pantalla llegara antes, el sistema la pondría debajo de lo que esté haciendo.
    if (alInstante && aviso !== original) Handler(Looper.getMainLooper()).post { abrir(contexto, aviso.contentIntent) }
    return aviso
  }

  /** Renaser está abierta y delante. Lo mantiene el módulo (`OnActivityEntersForeground`/`Background`) y la propia pantalla. */
  @Volatile var appDelante = false
  @Volatile var pantallaDelante = false

  /** «Mostrar sobre otras apps»: con él, Android deja que la alarma se abra sola aunque la persona esté en otra cosa. */
  fun puedeSobreponerse(contexto: Context): Boolean = Settings.canDrawOverlays(contexto)

  /**
   * ¿La pantalla se abre sola apenas suena? (2026-12-24, pedido del dueño). Con el teléfono bloqueado o apagado ya lo hacía la pantalla completa del aviso;
   * EN USO, Android la cambia por un aviso flotante que había que tocar. Se abre directo si Renaser está delante o si puede sobreponerse. En ese caso el aviso
   * sale por el canal que suena sin flotar: taparía la hora.
   */
  private fun seAbreSola(contexto: Context): Boolean {
    val enUso = (contexto.getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive &&
      !(contexto.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager).isKeyguardLocked
    return enUso && (appDelante || pantallaDelante || puedeSobreponerse(contexto))
  }

  private fun abrir(contexto: Context, pantalla: PendingIntent?) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        val opciones = ActivityOptions.makeBasic()
          .setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
        pantalla?.send(contexto, 0, null, null, null, null, opciones.toBundle())
      } else {
        pantalla?.send()
      }
    } catch (e: Exception) {
      Log.w(ETIQUETA, "La pantalla de la alarma no se abrió sola: " + e.javaClass.simpleName)
    }
  }

  /**
   * Abre la pantalla de una alarma que esté sonando, si hay alguna. Sirve al entrar a Renaser mientras suena y al apagar una con otra detrás. El aviso
   * publicado ya lleva a su pantalla: no hace falta recordar nada.
   */
  fun abrirLaQueSuena(contexto: Context): Boolean {
    val sonando = Estados.todos(contexto).filterValues { !it.pospuesta }.keys
    val aviso = avisos(contexto).activeNotifications.filter { it.tag in sonando }.maxByOrNull { it.postTime } ?: return false
    abrir(contexto, aviso.notification.contentIntent)
    return true
  }

  /** La que quedó detrás vuelve a oírse: el sistema hace sonar una sola notificación a la vez. */
  fun seguirSonando(contexto: Context, datos: Aviso) {
    if (Estados.leer(contexto, datos.tag)?.pospuesta != false) return
    avisos(contexto).notify(datos.tag, datos.id, adornarCon(contexto, datos.original, datos.datos, datos.tag, datos.id, aLaVista = true))
  }

  private fun adornarCon(
    contexto: Context, original: Notification, datos: String, tag: String, id: Int, aLaVista: Boolean,
  ): Notification = try {
    armar(contexto.applicationContext, Aviso(original, tag, id, datos), aLaVista) ?: original
  } catch (e: Exception) {
    Log.w(ETIQUETA, "La alarma sale como notificación: " + e.javaClass.simpleName)
    original
  }

  /**
   * `recoverBuilder` escribe sobre el MISMO aviso que recibe. Sin la copia, posponer le cambiaba el título y el destino al
   * original: al volver y deslizar, la app no sabía qué registro abrir (E2E del 2026-12-23).
   */
  private fun sobreUnaCopia(contexto: Context, original: Notification): Notification.Builder =
    Notification.Builder.recoverBuilder(contexto, original.clone())

  private fun armar(contexto: Context, aviso: Aviso, aLaVista: Boolean): Notification? {
    if (!permitida(contexto) || enLlamada(contexto)) return null
    val base = avisos(contexto).getNotificationChannel(aviso.original.channelId) ?: return null
    // La persona apagó ese canal en los ajustes del teléfono: se respeta.
    if (base.importance == NotificationManager.IMPORTANCE_NONE) return null
    val canal = canalDeAlarma(contexto, base, aLaVista)
    val pantalla = abrirPantalla(contexto, aviso)
    val armado = sobreUnaCopia(contexto, aviso.original)
      .setChannelId(canal)
      .setCategory(Notification.CATEGORY_ALARM)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setOnlyAlertOnce(false)
      .setContentIntent(pantalla)
      .setFullScreenIntent(pantalla, true)
      .build()
    // Suena y vibra en bucle hasta que se cancela.
    armado.flags = armado.flags or Notification.FLAG_INSISTENT
    Estados.sonando(contexto, aviso.tag, aviso.id, Estados.claves(aviso.datos))
    programar(contexto, ACCION_VENCER, aviso, System.currentTimeMillis() + SIN_ATENDER_MS)
    return armado
  }

  /**
   * El canal gemelo con uso de ALARMA, copiado del canal por el que iba a salir: mismo tono y misma vibración. Así vale
   * para cada tono, voz y temporada sin listarlos, y los canales de siempre no se tocan. Con la pantalla de alarma ya abierta
   * («Volver a la alarma») suena igual, pero sin el aviso flotante que la taparía.
   */
  private fun canalDeAlarma(contexto: Context, base: NotificationChannel, aLaVista: Boolean): String {
    val id = base.id + if (aLaVista) SUFIJO_CANAL_A_LA_VISTA else SUFIJO_CANAL
    if (avisos(contexto).getNotificationChannel(id) != null) return id
    val canal = NotificationChannel(id, "${base.name}, en pantalla",
      if (aLaVista) NotificationManager.IMPORTANCE_DEFAULT else NotificationManager.IMPORTANCE_HIGH)
    val atributos = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    canal.setSound(base.sound, atributos)
    canal.enableVibration(base.shouldVibrate())
    base.vibrationPattern?.let { canal.vibrationPattern = it }
    canal.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    avisos(contexto).createNotificationChannel(canal)
    return id
  }

  private fun uri(que: String, tag: String): Uri =
    Uri.Builder().scheme("renaser-alarma").authority(que).appendPath(tag).build()

  private fun abrirPantalla(contexto: Context, aviso: Aviso): PendingIntent {
    val intento = aviso.ponerEn(Intent(contexto, AlarmaActivity::class.java))
      .setData(uri("pantalla", aviso.tag))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
    return PendingIntent.getActivity(contexto, 0, intento, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun aviso(contexto: Context, accion: String, tag: String, aviso: Aviso?, banderas: Int): PendingIntent? {
    val intento = Intent(contexto, AlarmaReceiver::class.java).setAction(accion).setData(uri(accion, tag))
    aviso?.ponerEn(intento)
    return PendingIntent.getBroadcast(contexto, 0, intento, banderas or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun programar(contexto: Context, accion: String, datos: Aviso, cuando: Long) {
    val operacion = aviso(contexto, accion, datos.tag, datos, PendingIntent.FLAG_UPDATE_CURRENT) ?: return
    val gestor = alarmas(contexto)
    val exactas = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || gestor.canScheduleExactAlarms()
    if (!exactas) {
      gestor.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, operacion)
    } else if (accion == ACCION_REPETIR) {
      gestor.setAlarmClock(AlarmManager.AlarmClockInfo(cuando, abrirPantalla(contexto, datos)), operacion)
    } else {
      gestor.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, operacion)
    }
  }

  private fun desprogramar(contexto: Context, accion: String, tag: String) {
    val operacion = aviso(contexto, accion, tag, null, PendingIntent.FLAG_NO_CREATE) ?: return
    alarmas(contexto).cancel(operacion)
    operacion.cancel()
  }

  private fun etiquetaPospuesta(tag: String) = "$tag:pospuesta"

  /** Deja de sonar y no queda nada: ni notificación, ni pospuesta, ni plazo. */
  fun quitar(contexto: Context, tag: String, id: Int) {
    desprogramar(contexto, ACCION_VENCER, tag)
    desprogramar(contexto, ACCION_REPETIR, tag)
    avisos(contexto).cancel(tag, id)
    avisos(contexto).cancel(etiquetaPospuesta(tag), id)
    Estados.borrar(contexto, tag)
  }

  fun posponer(contexto: Context, datos: Aviso) {
    val suenaEn = System.currentTimeMillis() + POSPONER_MS
    desprogramar(contexto, ACCION_VENCER, datos.tag)
    avisos(contexto).cancel(datos.tag, datos.id)
    Estados.pospuesta(contexto, datos.tag, datos.id, Estados.claves(datos.datos), suenaEn)
    programar(contexto, ACCION_REPETIR, datos, suenaEn)

    val canal = NotificationChannel(CANAL_POSPUESTA, "Alarmas pospuestas", NotificationManager.IMPORTANCE_LOW)
    avisos(contexto).createNotificationChannel(canal)
    val nombre = JSONObject(datos.datos).optString("nombre")
    val silenciosa = sobreUnaCopia(contexto, datos.original)
      .setChannelId(CANAL_POSPUESTA)
      .setContentTitle("Pospuesta, suena a las ${horaDe(suenaEn)}")
      .setContentText(nombre)
      .setStyle(Notification.BigTextStyle().bigText(nombre))
      .setContentIntent(abrirPantalla(contexto, datos))
      .setOngoing(true)
      .setAutoCancel(false)
      .setOnlyAlertOnce(true)
      .build()
    avisos(contexto).notify(etiquetaPospuesta(datos.tag), datos.id, silenciosa)
  }

  /** Vuelve a publicar el MISMO aviso, otra vez como alarma (o como siempre, si ya no se puede). */
  fun sonarDeNuevo(contexto: Context, datos: Aviso, aLaVista: Boolean = false) {
    // Se canceló mientras tanto (cumplido, pausado, sesión cerrada): no suena.
    if (Estados.leer(contexto, datos.tag)?.pospuesta != true) return
    desprogramar(contexto, ACCION_REPETIR, datos.tag)
    avisos(contexto).cancel(etiquetaPospuesta(datos.tag), datos.id)
    Estados.borrar(contexto, datos.tag)
    avisos(contexto).notify(datos.tag, datos.id, adornarCon(contexto, datos.original, datos.datos, datos.tag, datos.id, aLaVista))
  }

  /** Nadie la atendió: deja de sonar y queda como una notificación normal. */
  fun vencer(contexto: Context, datos: Aviso) {
    if (Estados.leer(contexto, datos.tag)?.pospuesta != false) return
    Estados.borrar(contexto, datos.tag)
    if (avisos(contexto).activeNotifications.none { it.tag == datos.tag && it.id == datos.id }) return
    avisos(contexto).cancel(datos.tag, datos.id)
    val canal = NotificationChannel(CANAL_SIN_ATENDER, "Alarmas sin atender", NotificationManager.IMPORTANCE_DEFAULT)
    canal.setSound(null, null)
    canal.enableVibration(false)
    avisos(contexto).createNotificationChannel(canal)
    val normal = sobreUnaCopia(contexto, datos.original)
      .setChannelId(CANAL_SIN_ATENDER)
      .setOnlyAlertOnce(true)
      .build()
    avisos(contexto).notify(datos.tag, datos.id, normal)
  }

  /** El hábito se cumplió, se pausó o se quedó sin alarma: su pantalla y su pospuesta se van. */
  fun quitarClave(contexto: Context, clave: String) {
    for ((tag, estado) in Estados.todos(contexto)) {
      if (clave !in estado.claves) continue
      val quedan = estado.claves - clave
      if (quedan.isEmpty()) quitar(contexto, tag, estado.id) else Estados.escribir(contexto, tag, estado.copy(claves = quedan))
    }
  }

  fun quitarTodas(contexto: Context) {
    for ((tag, estado) in Estados.todos(contexto)) quitar(contexto, tag, estado.id)
  }

  fun horaDe(cuando: Long): String = SimpleDateFormat("HH:mm", Locale.ROOT).format(Date(cuando))
}

/** Qué alarma está sonando o pospuesta, por etiqueta de su aviso. Sobrevive a que la app se cierre. */
object Estados {
  private const val ARCHIVO = "renaser_pantalla_de_alarma"
  private const val APAGADA = "apagada:"

  data class Estado(val id: Int, val claves: List<String>, val pospuesta: Boolean, val suenaEn: Long)

  private fun preferencias(contexto: Context) = contexto.getSharedPreferences(ARCHIVO, Context.MODE_PRIVATE)

  /** `data.pantalla.claves`: de qué hábitos y acciones es esta alarma. */
  fun claves(datos: String): List<String> {
    val lista = JSONObject(datos).optJSONArray("claves") ?: return emptyList()
    return (0 until lista.length()).map { lista.getString(it) }
  }

  fun escribir(contexto: Context, tag: String, estado: Estado) {
    val json = JSONObject()
      .put("id", estado.id)
      .put("claves", JSONArray(estado.claves))
      .put("pospuesta", estado.pospuesta)
      .put("suenaEn", estado.suenaEn)
    preferencias(contexto).edit().putString(tag, json.toString()).commit()
  }

  fun sonando(contexto: Context, tag: String, id: Int, claves: List<String>) =
    escribir(contexto, tag, Estado(id, claves, false, 0))

  fun pospuesta(contexto: Context, tag: String, id: Int, claves: List<String>, suenaEn: Long) =
    escribir(contexto, tag, Estado(id, claves, true, suenaEn))

  fun leer(contexto: Context, tag: String): Estado? = try {
    preferencias(contexto).getString(tag, null)?.let { texto ->
      val json = JSONObject(texto)
      Estado(json.getInt("id"), claves(texto), json.getBoolean("pospuesta"), json.getLong("suenaEn"))
    }
  } catch (e: Exception) {
    null
  }

  fun borrar(contexto: Context, tag: String) {
    preferencias(contexto).edit().remove(tag).commit()
  }

  fun todos(contexto: Context): Map<String, Estado> = preferencias(contexto).all.keys
    .filterNot { it.startsWith(APAGADA) }
    .mapNotNull { tag -> leer(contexto, tag)?.let { tag to it } }
    .toMap()

  fun anotarApagada(contexto: Context, tag: String) {
    preferencias(contexto).edit().putBoolean(APAGADA + tag, true).commit()
  }

  /** `true` una sola vez si ese aviso se apagó deslizando: la app abre entonces su registro. */
  fun consumirApagada(contexto: Context, tag: String): Boolean {
    val estaba = preferencias(contexto).getBoolean(APAGADA + tag, false)
    if (estaba) preferencias(contexto).edit().remove(APAGADA + tag).commit()
    return estaba
  }
}
