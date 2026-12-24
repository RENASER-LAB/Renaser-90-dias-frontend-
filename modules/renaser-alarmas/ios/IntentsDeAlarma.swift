import AppIntents

/// Para que la app encuentre los intents de este pod: el destino de la app declara un paquete que incluye este
/// (`plugins/withAlarmKit.js`).
@available(iOS 17.0, *)
public struct PaqueteDeRenaserAlarmas: AppIntentsPackage {}

#if canImport(AlarmKit)
/// El botón de apagar de Apple: deja anotada la ruta y abre la app, que va al registro.
@available(iOS 26.0, *)
public struct ApagarAlarmaIntent: LiveActivityIntent {
  public static var title: LocalizedStringResource = "Apagar la alarma"
  public static var isDiscoverable: Bool = false
  public static var openAppWhenRun: Bool = true

  @Parameter(title: "Alarma")
  public var alarmaId: String

  public init() {}

  public init(alarmaId: String) {
    self.alarmaId = alarmaId
  }

  public func perform() async throws -> some IntentResult {
    if let alarma = AlarmasGuardadas.leer(alarmaId) {
      if alarma.pospuesta {
        AlarmasGuardadas.guardar(alarmaId, nil)
      }
      AlarmasGuardadas.anotarApertura(ruta: alarma.ruta, claves: alarma.claves)
    }
    return .result()
  }
}

/// «Posponer 5 minutos»: corre sin abrir la app.
@available(iOS 26.0, *)
public struct PosponerAlarmaIntent: LiveActivityIntent {
  public static var title: LocalizedStringResource = "Posponer la alarma"
  public static var isDiscoverable: Bool = false

  @Parameter(title: "Alarma")
  public var alarmaId: String

  public init() {}

  public init(alarmaId: String) {
    self.alarmaId = alarmaId
  }

  public func perform() async throws -> some IntentResult {
    await AlarmasDeRenaser.posponer(alarmaId)
    return .result()
  }
}
#endif
