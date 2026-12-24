import { Linking, Platform } from 'react-native';

import { cargarNotificaciones, HAY_RECORDATORIOS_LOCALES, pedirPermiso } from '../habits/notificaciones/recordatoriosDeHabito';
import { estadoDeAlarmaExacta } from './alarmaExactaNativa';
import { abrirAjusteDe, permisosQueFaltan } from './pantalla/pantallaCompleta';
import { abrirPermisoDeAlarmasExactas } from './pedirAlarmaExacta';

/**
 * Lo que Android le tiene que permitir a Renaser para que una alarma suene a su hora y se abra sola (spec 062 FR-029). Los nombres son los que la persona
 * ve en los ajustes de su teléfono.
 */
export type PermisoDeAlarma = 'avisos' | 'exactas' | 'pantalla' | 'encima';

export const NOMBRE_DEL_PERMISO: Record<PermisoDeAlarma, string> = {
  avisos: 'Notificaciones',
  exactas: 'Alarmas y recordatorios',
  pantalla: 'Notificaciones en pantalla completa',
  encima: 'Mostrar sobre otras apps',
};

/**
 * Los que este teléfono no deja activar: su ajuste no existe. No se vuelven a exigir hasta reabrir la app, o la persona se quedaría afuera para siempre.
 */
const imposibles = new Set<PermisoDeAlarma>();

/** Solo para las pruebas. */
export function olvidarImposibles(): void {
  imposibles.clear();
}

/**
 * Los que faltan, en el orden en que se piden. Lo que no se puede saber (iPhone, web, un APK anterior, Android que no lo tiene) no falta: nadie queda
 * afuera por un dato que la app no pudo leer.
 */
export async function permisosDeAlarmaQueFaltan(): Promise<PermisoDeAlarma[]> {
  if (Platform.OS !== 'android' || !HAY_RECORDATORIOS_LOCALES) return [];
  const faltan: PermisoDeAlarma[] = [];
  const avisos = await cargarNotificaciones()?.getPermissionsAsync().catch(() => null);
  if (avisos && !avisos.granted) faltan.push('avisos');
  if (estadoDeAlarmaExacta() === 'denegado') faltan.push('exactas');
  faltan.push(...permisosQueFaltan());
  return faltan.filter(p => !imposibles.has(p));
}

/** Lleva a activar uno. Si el teléfono no tiene ese ajuste, deja de exigirse. */
export async function activarPermisoDeAlarma(permiso: PermisoDeAlarma): Promise<void> {
  if (permiso === 'avisos') {
    // Negado dos veces, Android ya no pregunta: solo se activa en los ajustes de la app.
    if (!(await pedirPermiso())) await Linking.openSettings().catch(() => undefined);
    return;
  }
  const abierto = permiso === 'exactas' ? (await abrirPermisoDeAlarmasExactas()) !== 'ninguna' : abrirAjusteDe(permiso);
  if (!abierto) imposibles.add(permiso);
}
