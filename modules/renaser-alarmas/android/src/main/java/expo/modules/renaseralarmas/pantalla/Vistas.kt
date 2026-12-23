package expo.modules.renaseralarmas.pantalla

import android.content.Context
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.TypedValue
import android.view.Choreographer
import android.view.MotionEvent
import android.view.VelocityTracker
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.view.animation.PathInterpolator
import android.widget.FrameLayout
import android.widget.TextView
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/**
 * Colores, medidas y letra del mockup `alarma-pantalla-completa.html`. Claro u oscuro según lo elegido en Yo; si la app todavía no lo dijo,
 * según el teléfono.
 */
class Estilo(val contexto: Context) {
  private val oscuro = Tema.elegido(contexto) ?:
    ((contexto.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES)

  val claro = !oscuro
  val fondo = Color.parseColor(if (oscuro) "#181714" else "#FFFFFF")
  val texto = Color.parseColor(if (oscuro) "#FAF5EB" else "#242321")
  val secundario = Color.parseColor(if (oscuro) "#C0B6A8" else "#676560")
  val dorado = Color.parseColor(if (oscuro) "#EFA930" else "#FFA90D")
  val tarjeta = Color.parseColor(if (oscuro) "#25221C" else "#F6F3EC")
  val raya = Color.parseColor(if (oscuro) "#4A443A" else "#DCD7CB")
  val boton = Color.parseColor("#FFBE50")
  val sobreBoton = Color.parseColor("#241A06")

  private val densidad = contexto.resources.displayMetrics.density

  /** La letra del sistema, con el mismo tope de 1,2 que la app. */
  private val letra = min(contexto.resources.configuration.fontScale, 1.2f)

  fun px(dp: Float) = dp * densidad
  fun dp(dp: Int) = (dp * densidad + 0.5f).toInt()

  private fun fuente(nombre: String): Typeface {
    val id = contexto.resources.getIdentifier(nombre, "font", contexto.packageName)
    return if (id != 0) contexto.resources.getFont(id) else Typeface.DEFAULT_BOLD
  }

  private val negrita by lazy { fuente("alarma_nunito_bold") }
  private val extraNegrita by lazy { fuente("alarma_nunito_extrabold") }

  /** `tracking` en px del mockup. */
  fun letrero(tamano: Float, color: Int, fuerte: Boolean = false, tracking: Float = 0f, conEscala: Boolean = true) =
    TextView(contexto).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_PX, px(tamano) * if (conEscala) letra else 1f)
      setTextColor(color)
      typeface = if (fuerte) extraNegrita else negrita
      letterSpacing = tracking / tamano
      includeFontPadding = false
      fontFeatureSettings = "tnum"
    }

  fun redondeado(color: Int, radio: Float) = GradientDrawable().apply {
    setColor(color)
    cornerRadius = px(radio)
  }

  /** Botón plano del mockup, con el hundido de `scale(.97)` al presionar. */
  fun boton(rotulo: String, tamano: Float, fondo: Int, color: Int, radio: Float, alto: Int, alTocar: () -> Unit) =
    letrero(tamano, color).apply {
      text = rotulo
      gravity = android.view.Gravity.CENTER
      minHeight = dp(alto)
      setPadding(dp(16), dp(8), dp(16), dp(8))
      background = redondeado(fondo, radio)
      isClickable = true
      isFocusable = true
      setOnClickListener { alTocar() }
      setOnTouchListener { v, e ->
        val escala = when (e.actionMasked) {
          MotionEvent.ACTION_DOWN -> 0.97f
          MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> 1f
          else -> null
        }
        if (escala != null) {
          v.animate().scaleX(escala).scaleY(escala).setDuration(140).setInterpolator(PathInterpolator(.23f, 1f, .32f, 1f)).start()
        }
        false
      }
    }

  /** «Quitar animaciones» del teléfono: nada de resortes. */
  fun sinMovimiento(): Boolean =
    Settings.Global.getFloat(contexto.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
}

/** El modo elegido en Yo. La app lo escribe cada vez que cambia: la alarma se dibuja sin la app abierta y no puede preguntárselo. */
object Tema {
  private const val ARCHIVO = "renaser-tema"
  private const val OSCURO = "oscuro"

  fun guardar(contexto: Context, oscuro: Boolean) =
    contexto.getSharedPreferences(ARCHIVO, Context.MODE_PRIVATE).edit().putBoolean(OSCURO, oscuro).apply()

  fun elegido(contexto: Context): Boolean? {
    val guardado = contexto.getSharedPreferences(ARCHIVO, Context.MODE_PRIVATE)
    return if (guardado.contains(OSCURO)) guardado.getBoolean(OSCURO, false) else null
  }
}

/**
 * Lo de arriba de la pantalla (hora, dial y nombre). Ocupa el alto que dejan los botones y, si no cabe, se achica entero. Así «Posponer» y
 * «Desliza para apagar» quedan siempre a la vista, también en un teléfono bajo, con la letra grande o en pantalla dividida (E2E del 2026-12-23:
 * a 320 x 568 el deslizador quedaba cortado).
 */
class Encaje(contexto: Context, private val contenido: View) : FrameLayout(contexto) {
  init {
    addView(contenido, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT))
  }

  override fun onMeasure(ancho: Int, alto: Int) {
    val lado = MeasureSpec.getSize(ancho)
    val libre = MeasureSpec.getSize(alto)
    contenido.measure(
      MeasureSpec.makeMeasureSpec(lado, MeasureSpec.EXACTLY),
      MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED),
    )
    setMeasuredDimension(lado, libre)
  }

  override fun onLayout(cambio: Boolean, izquierda: Int, arriba: Int, derecha: Int, abajo: Int) {
    contenido.layout(0, 0, contenido.measuredWidth, contenido.measuredHeight)
    val escala = if (contenido.measuredHeight > height) height.toFloat() / contenido.measuredHeight else 1f
    contenido.pivotX = contenido.measuredWidth / 2f
    contenido.pivotY = 0f
    contenido.scaleX = escala
    contenido.scaleY = escala
  }
}

/** El dial de 24 horas (96 rayas, una por cuarto de hora) con el dibujo del hábito al centro. Se achica en un teléfono bajo. */
class Dial(private val estilo: Estilo, dibujo: String) : View(estilo.contexto) {
  var hora = 0f
    set(valor) {
      field = valor
      invalidate()
    }

  private val imagen: Bitmap? = run {
    val contexto = estilo.contexto
    val nombre = "alarma_" + dibujo.replace('-', '_')
    val id = contexto.resources.getIdentifier(nombre, "drawable", contexto.packageName)
    if (id == 0) null else BitmapFactory.decodeResource(contexto.resources, id)
  }

  private val trazo = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeCap = Paint.Cap.ROUND
  }
  private val filtro = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

  init {
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  override fun onMeasure(ancho: Int, alto: Int) {
    // 236 como en el mockup; lo demás de la pantalla ocupa unos 500 dp, y en un teléfono bajo el dial cede.
    val libre = resources.displayMetrics.heightPixels - estilo.dp(500)
    val lado = min(estilo.dp(236), max(estilo.dp(96), libre))
    setMeasuredDimension(lado, lado)
  }

  override fun onDraw(lienzo: Canvas) {
    val u = width / 236f
    val c = 118f * u
    for (i in 0 until 96) {
      val a = i / 96.0 * 2 * PI - PI / 2
      val gruesa = i % 4 == 0
      val r = (if (gruesa) 103f else 107f) * u
      trazo.color = if (i <= hora * 4) estilo.dorado else estilo.raya
      trazo.strokeWidth = (if (gruesa) 2.4f else 1.6f) * u
      lienzo.drawLine(
        c + r * cos(a).toFloat(), c + r * sin(a).toFloat(),
        c + 114f * u * cos(a).toFloat(), c + 114f * u * sin(a).toFloat(),
        trazo,
      )
    }
    imagen?.let {
      val ancho = 142f * u
      val alto = ancho * it.height / it.width
      lienzo.drawBitmap(it, null, RectF(c - ancho / 2, c - alto / 2, c + ancho / 2, c + alto / 2), filtro)
    }
    val a = hora / 24.0 * 2 * PI - PI / 2
    val x = c + 106f * u * cos(a).toFloat()
    val y = c + 106f * u * sin(a).toFloat()
    trazo.style = Paint.Style.FILL
    trazo.color = estilo.fondo
    lienzo.drawCircle(x, y, 6.5f * u, trazo)
    trazo.style = Paint.Style.STROKE
    trazo.color = estilo.dorado
    trazo.strokeWidth = 5f * u
    lienzo.drawCircle(x, y, 6.5f * u, trazo)
  }
}

/**
 * «Desliza para apagar». Con el dedo abajo la perilla va 1 a 1; al soltar, un resorte que parte de la velocidad del dedo
 * y que se puede volver a agarrar. Pasa el 70 % del recorrido, o el 35 % con un envión, y apaga. No hay toque que apague:
 * solo el gesto, o la acción de accesibilidad de TalkBack.
 */
class Riel(private val estilo: Estilo, private val alApagar: () -> Unit) : FrameLayout(estilo.contexto), Choreographer.FrameCallback {
  private val rotulo = estilo.letrero(17f, estilo.texto).apply {
    text = "Desliza para apagar"
    gravity = android.view.Gravity.CENTER
    setPadding(estilo.dp(54), 0, 0, 0)
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  private val perilla = object : View(estilo.contexto) {
    private val pincel = Paint(Paint.ANTI_ALIAS_FLAG)
    private val flecha = Path()

    override fun onDraw(lienzo: Canvas) {
      val c = width / 2f
      pincel.style = Paint.Style.FILL
      pincel.color = estilo.boton
      lienzo.drawCircle(c, c, c, pincel)
      pincel.style = Paint.Style.STROKE
      pincel.strokeCap = Paint.Cap.ROUND
      pincel.strokeJoin = Paint.Join.ROUND
      pincel.color = estilo.sobreBoton
      // El chevron del mockup: `m9 18 6-6-6-6` en caja de 24, dibujado a 26.
      val u = estilo.px(26f) / 24f
      pincel.strokeWidth = 2.4f * u
      flecha.reset()
      flecha.moveTo(c - 3 * u, c + 6 * u)
      flecha.lineTo(c + 3 * u, c)
      flecha.lineTo(c - 3 * u, c - 6 * u)
      lienzo.drawPath(flecha, pincel)
    }

    override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
      super.onInitializeAccessibilityNodeInfo(info)
      info.addAction(AccessibilityNodeInfo.AccessibilityAction(AccessibilityNodeInfo.ACTION_CLICK, "Apagar la alarma"))
      info.isClickable = true
    }

    override fun performAccessibilityAction(accion: Int, argumentos: Bundle?): Boolean {
      if (accion != AccessibilityNodeInfo.ACTION_CLICK) return super.performAccessibilityAction(accion, argumentos)
      terminar()
      return true
    }
  }

  private var avance = 0f
  private var velocidad = 0f
  private var meta = 0f
  private var ultimoCuadro = 0L
  private var animando = false
  private var dedo = MotionEvent.INVALID_POINTER_ID
  private var origenDedo = 0f
  private var origenPerilla = 0f
  private var rastreador: VelocityTracker? = null
  private var apagada = false

  private val recorrido get() = (width - estilo.dp(72)).toFloat()

  init {
    background = estilo.redondeado(estilo.tarjeta, 36f)
    addView(rotulo, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    addView(perilla, LayoutParams(estilo.dp(62), estilo.dp(62)).apply { setMargins(estilo.dp(5), estilo.dp(5), 0, 0) })
    perilla.contentDescription = "Desliza para apagar la alarma"
    perilla.isFocusable = true
    perilla.importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    // Sin esto, el gesto de volver del borde izquierdo se traga el arrastre.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) systemGestureExclusionRects = listOf(Rect(0, 0, width, height))
  }

  private fun poner(valor: Float) {
    avance = valor
    perilla.translationX = valor
    rotulo.alpha = max(0f, 1f - valor / max(1f, recorrido) * 1.7f)
  }

  override fun onInterceptTouchEvent(e: MotionEvent) = true

  override fun onTouchEvent(e: MotionEvent): Boolean {
    if (apagada) return true
    when (e.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        // Solo la perilla, con un margen de dedo.
        if (e.x < avance - estilo.dp(8) || e.x > avance + estilo.dp(88)) return false
        parar()
        dedo = e.getPointerId(0)
        origenDedo = e.x
        origenPerilla = avance
        rastreador = VelocityTracker.obtain().apply { addMovement(e) }
        parent?.requestDisallowInterceptTouchEvent(true)
      }
      MotionEvent.ACTION_MOVE -> {
        val indice = e.findPointerIndex(dedo)
        if (indice < 0) return true
        rastreador?.addMovement(e)
        var n = origenPerilla + e.getX(indice) - origenDedo
        if (n < 0) n *= 0.2f
        if (n > recorrido) n = recorrido + (n - recorrido) * 0.2f
        poner(n)
      }
      MotionEvent.ACTION_POINTER_UP -> if (e.getPointerId(e.actionIndex) == dedo) soltar(cancelado = false)
      MotionEvent.ACTION_UP -> soltar(cancelado = false)
      MotionEvent.ACTION_CANCEL -> soltar(cancelado = true)
    }
    return true
  }

  private fun soltar(cancelado: Boolean) {
    if (dedo == MotionEvent.INVALID_POINTER_ID) return
    rastreador?.computeCurrentVelocity(1000)
    velocidad = rastreador?.getXVelocity(dedo) ?: 0f
    rastreador?.recycle()
    rastreador = null
    dedo = MotionEvent.INVALID_POINTER_ID
    val pasa = !cancelado && (avance > recorrido * 0.7f || (velocidad > estilo.px(700f) && avance > recorrido * 0.35f))
    irA(if (pasa) recorrido else 0f)
  }

  private fun irA(destino: Float) {
    meta = destino
    if (estilo.sinMovimiento()) {
      poner(destino)
      llegar()
      return
    }
    ultimoCuadro = 0L
    animando = true
    Choreographer.getInstance().postFrameCallback(this)
  }

  private fun parar() {
    animando = false
    Choreographer.getInstance().removeFrameCallback(this)
  }

  /** El resorte del mockup: periodo 0,38 s y amortiguación 0,86. */
  override fun doFrame(nanos: Long) {
    if (!animando) return
    val paso = if (ultimoCuadro == 0L) 1f / 60 else min(0.032f, (nanos - ultimoCuadro) / 1e9f)
    ultimoCuadro = nanos
    val w = (2 * PI / 0.38).toFloat()
    velocidad += (-w * w * (avance - meta) - 2 * 0.86f * w * velocidad) * paso
    poner(avance + velocidad * paso)
    if (abs(avance - meta) < estilo.px(0.4f) && abs(velocidad) < estilo.px(8f)) {
      poner(meta)
      llegar()
    } else {
      Choreographer.getInstance().postFrameCallback(this)
    }
  }

  private fun llegar() {
    parar()
    velocidad = 0f
    if (meta > 0f) terminar()
  }

  private fun terminar() {
    if (apagada) return
    apagada = true
    alApagar()
  }

  override fun onDetachedFromWindow() {
    parar()
    super.onDetachedFromWindow()
  }
}
