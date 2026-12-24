import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * Lo que la app le pide al teléfono sobre la alarma en pantalla completa (spec 062).
 *
 * Android: `modules/renaser-alarmas`. iPhone: hoy no hace nada y todo sigue igual; una implementación con AlarmKit
 * (iOS 26) entra acá, cumpliendo esta interfaz, sin tocar a quien la usa.
 */
export interface PantallaCompleta {
  /** `false` solo si falta alguno de los dos permisos (`permisosQueFaltan`). Sin módulo, sin poder saberlo o donde no hace falta: `true`. */
  permitida(): boolean;
  /** Lleva al ajuste del primero que falte. */
  abrirAjuste(): void;
  /** `true` una sola vez si el aviso con ese identificador se apagó deslizando. */
  seApagoDeslizando(identificador: string): boolean;
  /** El hábito o la acción (`habito:{id}`, `accion:{id}`) se cumplió o se quedó sin alarma. */
  quitar(clave: string): void;
  /** El modo elegido en Yo: la alarma se dibuja sin la app abierta y no puede preguntárselo. */
  usarTema(oscuro: boolean): void;
  /** Cierre de sesión. */
  quitarTodas(): void;
}

/** Las funciones nativas. Opcionales: un APK anterior tiene el módulo pero no estas. */
export interface ModuloDePantalla {
  puedeUsarPantallaCompleta?(): boolean | null;
  abrirAjusteDePantallaCompleta?(): boolean;
  puedeSobreponerse?(): boolean | null;
  abrirAjusteDeSobreponerse?(): boolean;
  seApagoDeslizando?(identificador: string): boolean;
  quitarPantalla?(clave: string): void;
  quitarTodasLasPantallas?(): void;
  usarTemaEnLaPantalla?(oscuro: boolean): void;
}

let modulo: ModuloDePantalla | null | undefined;

function nativo(): ModuloDePantalla | null {
  if (Platform.OS !== 'android') return null;
  if (modulo === undefined) {
    try {
      modulo = requireOptionalNativeModule<ModuloDePantalla>('RenaserAlarmas');
    } catch {
      modulo = null;
    }
  }
  return modulo;
}

/** Solo para las pruebas. */
export function usarModuloDePantalla(falso: ModuloDePantalla | null | undefined): void {
  modulo = falso;
}

/** Ninguna función lanza: la pantalla completa es un extra sobre la alarma de siempre. */
function intentar<T>(accion: () => T, siFalla: T): T {
  try {
    return accion();
  } catch {
    return siFalla;
  }
}

/**
 * Lo que falta para que la alarma se abra sola apenas suena: `pantalla`, con el teléfono bloqueado (Android 14+), y `encima`, con el teléfono en uso en
 * otra app (2026-12-24). Con Renaser abierta no hace falta ninguno.
 */
export function permisosQueFaltan(): ('pantalla' | 'encima')[] {
  const faltan: ('pantalla' | 'encima')[] = [];
  if (intentar(() => nativo()?.puedeUsarPantallaCompleta?.() === false, false)) faltan.push('pantalla');
  if (intentar(() => nativo()?.puedeSobreponerse?.() === false, false)) faltan.push('encima');
  return faltan;
}

/** Abre el ajuste de uno de los dos. `false`: este teléfono no tiene esa pantalla. */
export function abrirAjusteDe(permiso: 'pantalla' | 'encima'): boolean {
  return intentar(
    () => (permiso === 'encima' ? nativo()?.abrirAjusteDeSobreponerse?.() : nativo()?.abrirAjusteDePantallaCompleta?.()) === true,
    false,
  );
}

export const pantallaCompleta: PantallaCompleta = {
  permitida: () => permisosQueFaltan().length === 0,
  abrirAjuste: () =>
    void abrirAjusteDe(permisosQueFaltan()[0] ?? 'pantalla'),
  seApagoDeslizando: id => intentar(() => nativo()?.seApagoDeslizando?.(id) === true, false),
  quitar: clave => intentar(() => nativo()?.quitarPantalla?.(clave), undefined),
  usarTema: oscuro => intentar(() => nativo()?.usarTemaEnLaPantalla?.(oscuro), undefined),
  quitarTodas: () => intentar(() => nativo()?.quitarTodasLasPantallas?.(), undefined),
};
