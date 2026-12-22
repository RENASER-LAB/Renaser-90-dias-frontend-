import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * El lado iPhone de `modules/renaser-alarmas`: AlarmKit, iOS 26 o más (spec 062 FR-019). En Android, en la web, en un
 * iPhone anterior o en un build sin el módulo todo esto responde «no disponible» y la app sigue con sus notificaciones.
 */

export type EstadoDeAlarmKit = 'no_disponible' | 'sin_decidir' | 'autorizado' | 'negado';

/** Lo que el teléfono necesita para programar una alarma. Las reglas ya vienen resueltas desde JS. */
export interface AlarmaDeIphone {
  /** UUID que elige JS: con él se cancela. */
  id: string;
  titulo: string;
  /** Adónde lleva «apagar»: el registro, o Entrenar si son varios. */
  ruta: string;
  /** `habito:{id}` / `accion:{id}`. */
  claves: string[];
  /** Archivo CAF, o vacío para el sonido del sistema. */
  sonido: string;
  tipo: 'diaria' | 'semanal' | 'fecha';
  hora: number;
  minuto: number;
  /** 1 = domingo … 7 = sábado (como `expo-notifications`). Solo `semanal`. */
  diaDeLaSemana: number;
  /** Solo `fecha`. */
  instanteMs: number;
}

/** La alarma que la persona apagó y todavía no se atendió en la app. */
export interface AperturaDesdeAlarma {
  ruta: string;
  claves: string[];
  cuandoMs: number;
}

export interface ModuloDeAlarmKit {
  estadoDeAlarmKit(): string;
  pedirAlarmKit(): Promise<string>;
  programarAlarma(alarma: AlarmaDeIphone): Promise<boolean>;
  cancelarAlarma(id: string): void;
  /** Los ids que el sistema tiene, sin las pospuestas (esas son del teléfono), o `null` si no se pudo leer. */
  alarmasProgramadas(): string[] | null;
  quitarPantalla(clave: string): void;
  quitarTodasLasPantallas(): void;
  /** La apertura pendiente; la borra al leerla. */
  tomarAperturaDeAlarma(): AperturaDesdeAlarma | null;
  addListener(evento: 'alAbrirDesdeAlarma', oyente: () => void): { remove(): void };
}

let modulo: ModuloDeAlarmKit | null | undefined;

/** El módulo, solo si este iPhone puede usar AlarmKit. */
export function alarmKit(): ModuloDeAlarmKit | null {
  if (modulo === undefined) {
    modulo = null;
    if (Platform.OS === 'ios') {
      try {
        const nativo = requireOptionalNativeModule<ModuloDeAlarmKit>('RenaserAlarmas');
        if (nativo?.estadoDeAlarmKit && nativo.estadoDeAlarmKit() !== 'no_disponible') modulo = nativo;
      } catch {
        modulo = null;
      }
    }
  }
  return modulo;
}

/** Solo para las pruebas. */
export function usarModuloDeAlarmKit(falso: ModuloDeAlarmKit | null | undefined): void {
  modulo = falso;
}

export function estadoDeAlarmKit(): EstadoDeAlarmKit {
  try {
    const estado = alarmKit()?.estadoDeAlarmKit();
    return estado === 'sin_decidir' || estado === 'autorizado' || estado === 'negado' ? estado : 'no_disponible';
  } catch {
    return 'no_disponible';
  }
}
