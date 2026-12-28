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

const CLAVE_YA_ACTIVADOS = 'renaser.alarmas.permisos.ya-activados';

/* Se carga al usarlo: las pruebas de las pantallas que importan este archivo no traen el almacenamiento. */
function almacenamiento(): typeof import('@react-native-async-storage/async-storage').default {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const modulo = require('@react-native-async-storage/async-storage');
  return modulo.default ?? modulo;
}

async function yaActivados(): Promise<PermisoDeAlarma[]> {
  try {
    const leido = JSON.parse((await almacenamiento().getItem(CLAVE_YA_ACTIVADOS)) ?? '[]');
    return Array.isArray(leido) ? leido : [];
  } catch {
    return [];
  }
}

const guardarYaActivados = (lista: readonly PermisoDeAlarma[]): Promise<void> =>
  almacenamiento().setItem(CLAVE_YA_ACTIVADOS, JSON.stringify(lista)).catch(() => undefined);

/**
 * La persona fue al ajuste, lo activó y el teléfono igual dice que falta (issue #362: pasa en un teléfono real). Se le cree a ella: no se vuelve a
 * pedir, salvo que el sistema llegue a decir que está y después que ya no.
 */
export async function darPorActivado(permiso: PermisoDeAlarma): Promise<void> {
  await guardarYaActivados([...new Set([...(await yaActivados()), permiso])]);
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
  const dados = await yaActivados();
  // El sistema ya lo ve activo: desde acá se le vuelve a creer a él, por si la persona lo quita después.
  const siguen = dados.filter(p => faltan.includes(p));
  if (siguen.length !== dados.length) await guardarYaActivados(siguen);
  return faltan.filter(p => !imposibles.has(p) && !siguen.includes(p));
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
