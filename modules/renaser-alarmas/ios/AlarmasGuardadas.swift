import Foundation

extension Notification.Name {
  /// Alguien apagó una alarma: el módulo se lo avisa a JS.
  static let renaserAlarmaApagada = Notification.Name("renaser.alarma.apagada")
}

/// Lo que hay que recordar de cada alarma para sus botones: la app puede estar cerrada cuando se tocan.
struct AlarmaGuardada: Codable {
  var titulo: String
  var ruta: String
  var claves: [String]
  var sonido: String
  var pospuesta: Bool
  var creada: Date
}

enum AlarmasGuardadas {
  private static let claveDeAlarmas = "renaser.alarmkit.alarmas"
  private static let claveDeApertura = "renaser.alarmkit.apertura"

  static func todas() -> [String: AlarmaGuardada] {
    guard let datos = UserDefaults.standard.data(forKey: claveDeAlarmas),
          let leidas = try? JSONDecoder().decode([String: AlarmaGuardada].self, from: datos) else {
      return [:]
    }
    return leidas
  }

  static func escribir(_ alarmas: [String: AlarmaGuardada]) {
    UserDefaults.standard.set(try? JSONEncoder().encode(alarmas), forKey: claveDeAlarmas)
  }

  /// Los ids se comparan en minúsculas: JS los genera así y `UUID.uuidString` los devuelve en mayúsculas.
  static func leer(_ id: String) -> AlarmaGuardada? {
    return todas()[id.lowercased()]
  }

  static func guardar(_ id: String, _ alarma: AlarmaGuardada?) {
    var alarmas = todas()
    alarmas[id.lowercased()] = alarma
    escribir(alarmas)
  }

  static func anotarApertura(ruta: String, claves: [String]) {
    let apertura: [String: Any] = ["ruta": ruta, "claves": claves, "cuandoMs": Date().timeIntervalSince1970 * 1000]
    UserDefaults.standard.set(apertura, forKey: claveDeApertura)
    NotificationCenter.default.post(name: .renaserAlarmaApagada, object: nil)
  }

  static func tomarApertura() -> [String: Any]? {
    let apertura = UserDefaults.standard.dictionary(forKey: claveDeApertura)
    UserDefaults.standard.removeObject(forKey: claveDeApertura)
    return apertura
  }

  static func borrarTodo() {
    UserDefaults.standard.removeObject(forKey: claveDeAlarmas)
    UserDefaults.standard.removeObject(forKey: claveDeApertura)
  }
}
