import ExpoModulesCore

/// Lo que JS manda para programar una alarma (`AlarmaDeIphone` en `moduloDeAlarmKit.ts`).
struct PedidoDeAlarma: Record {
  @Field var id: String = ""
  @Field var titulo: String = ""
  @Field var ruta: String = ""
  @Field var claves: [String] = []
  @Field var sonido: String = ""
  @Field var tipo: String = ""
  @Field var hora: Int = 0
  @Field var minuto: Int = 0
  @Field var diaDeLaSemana: Int = 0
  @Field var instanteMs: Double = 0
}

/// iPhone: la alarma con AlarmKit (spec 062 FR-019). Antes de iOS 26 responde «no_disponible» y no hace nada.
public class RenaserAlarmasModule: Module {
  private var observador: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("RenaserAlarmas")

    Events("alAbrirDesdeAlarma")

    OnCreate {
      self.observador = NotificationCenter.default.addObserver(
        forName: .renaserAlarmaApagada, object: nil, queue: .main
      ) { [weak self] _ in
        self?.sendEvent("alAbrirDesdeAlarma")
      }
    }

    OnDestroy {
      if let observador = self.observador {
        NotificationCenter.default.removeObserver(observador)
      }
    }

    Function("estadoDeAlarmKit") { () -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return AlarmasDeRenaser.estado()
      }
      #endif
      return "no_disponible"
    }

    AsyncFunction("pedirAlarmKit") { (promise: Promise) in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        Task {
          promise.resolve(await AlarmasDeRenaser.pedirPermiso())
        }
        return
      }
      #endif
      promise.resolve("no_disponible")
    }

    AsyncFunction("programarAlarma") { (pedido: PedidoDeAlarma, promise: Promise) in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        Task {
          promise.resolve(await AlarmasDeRenaser.programar(pedido))
        }
        return
      }
      #endif
      promise.resolve(false)
    }

    Function("cancelarAlarma") { (id: String) in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        AlarmasDeRenaser.cancelar(id)
      }
      #endif
    }

    Function("alarmasProgramadas") { () -> [String]? in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return AlarmasDeRenaser.programadas()
      }
      #endif
      return nil
    }

    Function("quitarPantalla") { (clave: String) in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        AlarmasDeRenaser.quitarClave(clave)
      }
      #endif
    }

    Function("quitarTodasLasPantallas") {
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        AlarmasDeRenaser.quitarTodas()
      }
      #endif
    }

    Function("tomarAperturaDeAlarma") { () -> [String: Any]? in
      return AlarmasGuardadas.tomarApertura()
    }
  }
}
