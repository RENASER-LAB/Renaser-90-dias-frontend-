package expo.modules.renaseralarmas.pantalla

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

/** Los dos relojes de la spec 062: que la pospuesta vuelva a sonar y que la que nadie atiende se calle. */
class AlarmaReceiver : BroadcastReceiver() {
  override fun onReceive(contexto: Context, intento: Intent) {
    val aviso = PantallaDeAlarma.Aviso.de(intento) ?: return
    try {
      when (intento.action) {
        PantallaDeAlarma.ACCION_REPETIR -> PantallaDeAlarma.sonarDeNuevo(contexto, aviso)
        PantallaDeAlarma.ACCION_VENCER -> PantallaDeAlarma.vencer(contexto, aviso)
      }
    } catch (e: Exception) {
      Log.w("RenaserAlarmas", "No se pudo atender la alarma: " + e.javaClass.simpleName)
    }
  }
}
