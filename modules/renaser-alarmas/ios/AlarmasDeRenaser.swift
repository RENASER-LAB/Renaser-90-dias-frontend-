#if canImport(AlarmKit)
import ActivityKit
import AlarmKit
import Foundation
import SwiftUI

@available(iOS 26.0, *)
struct MetadatosDeAlarma: AlarmMetadata {}

/// Programar, posponer y cancelar con AlarmKit. Solo la alerta: sin cuenta regresiva, así que no hace falta una
/// extensión de widget. Qué suena y cuándo lo decide JS (`planDeAlarmKit.ts`).
@available(iOS 26.0, *)
enum AlarmasDeRenaser {
  static let minutosDePosponer = 5

  static func estado() -> String {
    switch AlarmManager.shared.authorizationState {
    case .notDetermined: return "sin_decidir"
    case .authorized: return "autorizado"
    case .denied: return "negado"
    @unknown default: return "negado"
    }
  }

  static func pedirPermiso() async -> String {
    _ = try? await AlarmManager.shared.requestAuthorization()
    return estado()
  }

  static func programar(_ pedido: PedidoDeAlarma) async -> Bool {
    guard let id = UUID(uuidString: pedido.id), let horario = horario(de: pedido) else { return false }
    olvidarViejas()
    let alarma = AlarmaGuardada(
      titulo: pedido.titulo, ruta: pedido.ruta, claves: pedido.claves, sonido: pedido.sonido,
      pospuesta: false, creada: Date()
    )
    return await poner(id, alarma, horario)
  }

  /// Una alarma nueva de una sola vez, a los 5 minutos.
  static func posponer(_ id: String) async {
    guard let anterior = AlarmasGuardadas.leer(id) else { return }
    if let uuid = UUID(uuidString: id) {
      try? AlarmManager.shared.stop(id: uuid)
    }
    if anterior.pospuesta {
      AlarmasGuardadas.guardar(id, nil)
    }
    var nueva = anterior
    nueva.pospuesta = true
    nueva.creada = Date()
    let suena = Date().addingTimeInterval(TimeInterval(minutosDePosponer * 60))
    _ = await poner(UUID(), nueva, .fixed(suena))
  }

  static func cancelar(_ id: String) {
    if let uuid = UUID(uuidString: id) {
      try? AlarmManager.shared.cancel(id: uuid)
    }
    AlarmasGuardadas.guardar(id, nil)
  }

  /// Las que JS maneja: todas menos las pospuestas, que nacen y mueren acá.
  static func programadas() -> [String]? {
    let guardadas = AlarmasGuardadas.todas()
    return enElSistema()?.filter { guardadas[$0]?.pospuesta != true }
  }

  private static func enElSistema() -> [String]? {
    guard let alarmas = try? AlarmManager.shared.alarms else { return nil }
    return alarmas.map { $0.id.uuidString.lowercased() }
  }

  /// El hábito se cumplió o se quedó sin alarma: su pospuesta se cancela (la de varios, cuando no queda ninguno).
  static func quitarClave(_ clave: String) {
    for (id, alarma) in AlarmasGuardadas.todas() where alarma.pospuesta && alarma.claves.contains(clave) {
      var quedan = alarma
      quedan.claves.removeAll { $0 == clave }
      if quedan.claves.isEmpty {
        cancelar(id)
      } else {
        AlarmasGuardadas.guardar(id, quedan)
      }
    }
  }

  static func quitarTodas() {
    for alarma in (try? AlarmManager.shared.alarms) ?? [] {
      try? AlarmManager.shared.cancel(id: alarma.id)
    }
    AlarmasGuardadas.borrarTodo()
  }

  private static func poner(_ id: UUID, _ alarma: AlarmaGuardada, _ horario: Alarm.Schedule) async -> Bool {
    // Antes de programar: los botones la buscan por su id.
    AlarmasGuardadas.guardar(id.uuidString, alarma)
    do {
      _ = try await AlarmManager.shared.schedule(id: id, configuration: configuracion(id, alarma, horario))
      return true
    } catch {
      // Sin permiso o con el tope del sistema: la alarma sigue como notificación.
      AlarmasGuardadas.guardar(id.uuidString, nil)
      return false
    }
  }

  private static func configuracion(
    _ id: UUID, _ alarma: AlarmaGuardada, _ horario: Alarm.Schedule
  ) -> AlarmManager.AlarmConfiguration<MetadatosDeAlarma> {
    // Desde iOS 26.1 el sistema pone su propio botón de apagar y no usa `stopButton`; en 26.0 es este.
    let alerta = AlarmPresentation.Alert(
      title: "\(alarma.titulo)",
      stopButton: AlarmButton(text: "Apagar", textColor: .white, systemImageName: "stop.circle"),
      secondaryButton: AlarmButton(text: "Posponer 5 minutos", textColor: .white, systemImageName: "zzz"),
      secondaryButtonBehavior: .custom
    )
    let atributos = AlarmAttributes<MetadatosDeAlarma>(
      presentation: AlarmPresentation(alert: alerta),
      tintColor: Color(red: 1, green: 169.0 / 255.0, blue: 13.0 / 255.0)
    )
    return AlarmManager.AlarmConfiguration<MetadatosDeAlarma>.alarm(
      schedule: horario,
      attributes: atributos,
      stopIntent: ApagarAlarmaIntent(alarmaId: id.uuidString),
      secondaryIntent: PosponerAlarmaIntent(alarmaId: id.uuidString),
      sound: sonido(alarma.sonido)
    )
  }

  /// El tono propio solo si el archivo está en la app. En iOS 26.0 siempre el del sistema: ahí los propios fallan.
  private static func sonido(_ archivo: String) -> AlertConfiguration.AlertSound {
    guard !archivo.isEmpty, #available(iOS 26.1, *),
          Bundle.main.url(forResource: archivo, withExtension: nil) != nil else {
      return .default
    }
    return .named(archivo)
  }

  private static func horario(de pedido: PedidoDeAlarma) -> Alarm.Schedule? {
    // 1 = domingo … 7 = sábado.
    let semana: [Locale.Weekday] = [.sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday]
    let hora = Alarm.Schedule.Relative.Time(hour: pedido.hora, minute: pedido.minuto)
    switch pedido.tipo {
    case "diaria":
      return .relative(.init(time: hora, repeats: .weekly(semana)))
    case "semanal":
      guard (1...7).contains(pedido.diaDeLaSemana) else { return nil }
      return .relative(.init(time: hora, repeats: .weekly([semana[pedido.diaDeLaSemana - 1]])))
    case "fecha":
      return .fixed(Date(timeIntervalSince1970: pedido.instanteMs / 1000))
    default:
      return nil
    }
  }

  /// Lo guardado de alarmas que ya sonaron o no existen, pasado un día.
  private static func olvidarViejas() {
    guard let vivas = enElSistema() else { return }
    let ayer = Date().addingTimeInterval(-24 * 60 * 60)
    AlarmasGuardadas.escribir(AlarmasGuardadas.todas().filter { vivas.contains($0.key) || $0.value.creada > ayer })
  }
}
#endif
