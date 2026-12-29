package expo.modules.renaseralarmas.pantalla

import android.app.Activity
import android.app.ActivityOptions
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.text.TextUtils
import android.util.Log
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.min

/** Lo que se espera antes de decidir que la alarma se calló: arrancar el tono toma un instante, y así varios toques seguidos la retoman una vez. */
private const val ESPERA_DEL_SONIDO_MS = 1_000L

/**
 * La pantalla de la alarma (spec 062). Nativa porque React Native en frío tarda. Dos caras: «sonando» (hora, dial,
 * posponer y deslizar) y «pospuesta» (cuenta regresiva y «Volver a la alarma»). Cuál se ve lo dice [Estados]; cuando la
 * entrada desaparece (se cumplió, se venció, se cerró sesión) la pantalla se cierra.
 */
class AlarmaActivity : Activity() {
  private val reloj = Handler(Looper.getMainLooper())
  private lateinit var estilo: Estilo
  private lateinit var aviso: PantallaDeAlarma.Aviso
  private var mostrandoPospuesta: Boolean? = null
  private var actualizar: () -> Unit = {}
  /** Se apagó una y se abre la que quedó sonando detrás: tiene que volver a oírse. */
  private var vieneOtra = false
  /** Cuándo comprobar que se siga oyendo (0 = no hace falta): un rato después de abrirse, de cambiar el volumen o de apretar sus botones. */
  private var comprobarEn = 0L
  private var volumenVisto = -1
  private var apretoVolumen = false

  private val tic = object : Runnable {
    override fun run() {
      revisar()
      if (!isFinishing) reloj.postDelayed(this, 500)
    }
  }

  override fun onCreate(estado: Bundle?) {
    super.onCreate(estado)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    // Los botones del costado mueven el volumen de alarma; sin esto movían el de la música y la alarma seguía igual (#375).
    volumeControlStream = AudioManager.STREAM_ALARM
    estilo = Estilo(this)
    if (!recibir(intent)) finish()
  }

  override fun onNewIntent(intento: Intent) {
    super.onNewIntent(intento)
    setIntent(intento)
    recibir(intento)
  }

  private fun recibir(intento: Intent?): Boolean {
    aviso = PantallaDeAlarma.Aviso.de(intento) ?: return false
    mostrandoPospuesta = null
    if (vieneOtra) {
      vieneOtra = false
      PantallaDeAlarma.seguirSonando(this, aviso)
    }
    return true
  }

  override fun onResume() {
    super.onResume()
    PantallaDeAlarma.pantallaDelante = true
    reloj.removeCallbacks(tic)
    tic.run()
  }

  override fun onPause() {
    PantallaDeAlarma.pantallaDelante = false
    reloj.removeCallbacks(tic)
    super.onPause()
  }

  /** Apretar un botón de volumen calla cualquier aviso en Android. El volumen lo sigue moviendo el sistema; acá solo se anota para retomarla. */
  override fun dispatchKeyEvent(tecla: KeyEvent): Boolean {
    if (tecla.keyCode == KeyEvent.KEYCODE_VOLUME_UP || tecla.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || tecla.keyCode == KeyEvent.KEYCODE_VOLUME_MUTE) {
      apretoVolumen = true
      comprobarEn = SystemClock.elapsedRealtime() + ESPERA_DEL_SONIDO_MS
    }
    return super.dispatchKeyEvent(tecla)
  }

  /** La alarma suena hasta que se desliza o se pospone: si se calló sola, la retoma. */
  private fun seguirOyendose() {
    val ahora = SystemClock.elapsedRealtime()
    val volumen = PantallaDeAlarma.volumen(this)
    if (volumen != volumenVisto) {
      volumenVisto = volumen
      comprobarEn = ahora + ESPERA_DEL_SONIDO_MS
    }
    if (comprobarEn == 0L || ahora < comprobarEn) return
    comprobarEn = 0L
    if (PantallaDeAlarma.seCallo(this, aviso.tag, apretoVolumen)) PantallaDeAlarma.seguirSonando(this, aviso)
    apretoVolumen = false
  }

  /** La alarma no se va con «atrás»: se desliza o se pospone. Pospuesta, «atrás» sale y sigue programada. */
  @Deprecated("Deprecated in Java")
  override fun onBackPressed() {
    if (mostrandoPospuesta == true) finish()
  }

  private fun revisar() {
    val estado = Estados.leer(this, aviso.tag)
    if (estado == null) {
      finish()
      return
    }
    if (mostrandoPospuesta != estado.pospuesta) {
      mostrandoPospuesta = estado.pospuesta
      pintar(if (estado.pospuesta) pospuesta(estado.suenaEn) else sonando())
    }
    if (!estado.pospuesta) seguirOyendose()
    actualizar()
  }

  private fun pintar(contenido: View) {
    val raiz = FrameLayout(this).apply { setBackgroundColor(estilo.fondo) }
    // En una tablet, una columna centrada.
    val ancho = min(resources.displayMetrics.widthPixels, estilo.dp(480))
    raiz.addView(contenido, FrameLayout.LayoutParams(ancho, FrameLayout.LayoutParams.MATCH_PARENT, Gravity.CENTER_HORIZONTAL))
    raiz.setOnApplyWindowInsetsListener { v, margenes ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val m = margenes.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
        v.setPadding(m.left, m.top, m.right, m.bottom)
      } else {
        @Suppress("DEPRECATION")
        v.setPadding(
          margenes.systemWindowInsetLeft, margenes.systemWindowInsetTop,
          margenes.systemWindowInsetRight, margenes.systemWindowInsetBottom,
        )
      }
      margenes
    }
    // Antes de Android 11 el sistema ya deja el contenido entre las barras.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) window.setDecorFitsSystemWindows(false)
    window.statusBarColor = estilo.fondo
    window.navigationBarColor = estilo.fondo
    setContentView(raiz)
    iconosDeLasBarras()
  }

  private fun iconosDeLasBarras() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val claras = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
      window.insetsController?.setSystemBarsAppearance(if (estilo.claro) claras else 0, claras)
    } else {
      @Suppress("DEPRECATION")
      window.decorView.systemUiVisibility = if (estilo.claro) View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR else 0
    }
  }

  private fun columna() = LinearLayout(this).apply {
    orientation = LinearLayout.VERTICAL
    gravity = Gravity.CENTER_HORIZONTAL
  }

  private fun fila(arriba: Int = 0) =
    LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
      .apply { topMargin = estilo.dp(arriba) }

  private fun sonando(): View {
    val datos = JSONObject(aviso.datos)
    val pantalla = columna()
    val columna = columna()

    val barra = LinearLayout(this).apply { setPadding(estilo.dp(26), estilo.dp(16), estilo.dp(26), 0) }
    barra.addView(estilo.letrero(13f, estilo.secundario).apply { text = "Alarma" }, LinearLayout.LayoutParams(0, -2, 1f))
    barra.addView(estilo.letrero(13f, estilo.secundario).apply { text = "Renaser" })
    columna.addView(barra, fila())

    val fecha = estilo.letrero(16f, estilo.secundario).apply { gravity = Gravity.CENTER }
    columna.addView(fecha, fila(34))
    val hora = estilo.letrero(88f, estilo.texto, tracking = -4f, conEscala = false).apply { gravity = Gravity.CENTER }
    columna.addView(hora, fila(6))

    val dial = Dial(estilo, datos.optString("dibujo"))
    columna.addView(dial, LinearLayout.LayoutParams(-2, -2).apply { topMargin = estilo.dp(26) })
    columna.addView(
      estilo.letrero(27f, estilo.texto, fuerte = true, tracking = -0.8f).apply {
        text = datos.optString("nombre")
        gravity = Gravity.CENTER
        maxLines = 2
        ellipsize = TextUtils.TruncateAt.END
        setPadding(estilo.dp(24), 0, estilo.dp(24), 0)
      },
      fila(20),
    )
    // Los botones van pegados al borde y nunca ceden: lo que se achica si falta alto es lo de arriba.
    pantalla.addView(Encaje(this, columna), LinearLayout.LayoutParams(-1, 0, 1f))

    val abajo = columna().apply { setPadding(estilo.dp(22), estilo.dp(16), estilo.dp(22), estilo.dp(34)) }
    val volumen = estilo.letrero(15f, estilo.texto, fuerte = true).apply {
      gravity = Gravity.CENTER
      setPadding(0, 0, 0, estilo.dp(14))
      visibility = View.GONE
    }
    abajo.addView(volumen, fila())
    abajo.addView(
      estilo.boton("Posponer 5 minutos", 17f, estilo.tarjeta, estilo.texto, 17f, 54) {
        PantallaDeAlarma.posponer(this, aviso)
        revisar()
      },
      fila(),
    )
    abajo.addView(Riel(estilo) { apagar() }, LinearLayout.LayoutParams(-1, estilo.dp(72)).apply { topMargin = estilo.dp(14) })
    pantalla.addView(abajo, fila())

    val es = Locale("es", "PE")
    actualizar = {
      val ahora = Date()
      val calendario = Calendar.getInstance()
      hora.text = PantallaDeAlarma.horaDe(ahora.time)
      fecha.text = SimpleDateFormat("EEEE d 'de' MMMM", es).format(ahora).replaceFirstChar { it.titlecase(es) }
      val nivel = PantallaDeAlarma.volumen(this)
      volumen.visibility = if (nivel <= 1) View.VISIBLE else View.GONE
      volumen.text = if (nivel == 0) "Tu volumen de alarma está en 0. Súbelo con los botones." else "Tu volumen de alarma está muy bajo. Súbelo con los botones."
      dial.hora = calendario.get(Calendar.HOUR_OF_DAY) + calendario.get(Calendar.MINUTE) / 60f
    }
    return pantalla
  }

  private fun pospuesta(suenaEn: Long): View {
    val columna = columna().apply {
      gravity = Gravity.CENTER
      setPadding(estilo.dp(34), 0, estilo.dp(34), 0)
    }
    columna.addView(estilo.letrero(24f, estilo.texto, fuerte = true, tracking = -0.6f).apply {
      text = "Pospuesta"
      gravity = Gravity.CENTER
    }, fila())
    val cuenta = estilo.letrero(64f, estilo.texto, tracking = -2.5f, conEscala = false).apply { gravity = Gravity.CENTER }
    columna.addView(cuenta, fila(18))
    columna.addView(estilo.letrero(16f, estilo.secundario).apply {
      text = "Vuelve a sonar a las ${PantallaDeAlarma.horaDe(suenaEn)}"
      gravity = Gravity.CENTER
    }, fila(14))
    columna.addView(
      estilo.boton("Volver a la alarma", 16f, estilo.boton, estilo.sobreBoton, 16f, 52) {
        PantallaDeAlarma.sonarDeNuevo(this, aviso, aLaVista = true)
        revisar()
      },
      fila(20),
    )
    actualizar = {
      val faltan = ((suenaEn - System.currentTimeMillis() + 999) / 1000).coerceAtLeast(0)
      val texto = "${faltan / 60}:${(faltan % 60).toString().padStart(2, '0')}"
      if (cuenta.text.toString() != texto) cuenta.text = texto
    }
    return columna
  }

  /** Calla la alarma, pide desbloquear si hace falta y dispara el mismo `contentIntent` del aviso de siempre. */
  private fun apagar() {
    reloj.removeCallbacks(tic)
    Estados.anotarApagada(this, aviso.tag)
    PantallaDeAlarma.quitar(this, aviso.tag, aviso.id)
    // Otra sigue sonando: se atiende primero, en esta misma pantalla. La app se abre con la última.
    vieneOtra = true
    if (PantallaDeAlarma.abrirLaQueSuena(this)) return
    vieneOtra = false
    val candado = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
    if (!candado.isKeyguardLocked) {
      abrirLaApp()
      return
    }
    // Se abre igual si cancela el desbloqueo: la app queda detrás del candado y aparece al desbloquear.
    candado.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
      override fun onDismissSucceeded() = abrirLaApp()
      override fun onDismissCancelled() = abrirLaApp()
      override fun onDismissError() = abrirLaApp()
    })
  }

  private fun abrirLaApp() {
    try {
      val abrir = aviso.original.contentIntent
      if (abrir != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        val opciones = ActivityOptions.makeBasic()
          .setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
        abrir.send(this, 0, null, null, null, null, opciones.toBundle())
      } else {
        abrir?.send()
      }
    } catch (e: Exception) {
      Log.w("RenaserAlarmas", "No se pudo abrir la app: " + e.javaClass.simpleName)
    }
    finish()
  }
}
