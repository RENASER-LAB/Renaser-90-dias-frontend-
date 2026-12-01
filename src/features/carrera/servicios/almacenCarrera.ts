import { almacen } from './almacenamiento';

import { PREFERENCIAS_POR_DEFECTO, type EstadoDeLaCarrera, type PreferenciasDeLaCarrera } from '../types/carrera.types';

/**
 * Lo que la carrera guarda en el teléfono (FR-005): el estado en curso y las preferencias de voz, por cuenta. AsyncStorage en
 * Android escribe en una base SQLite propia de la app: sobrevive a que Android mate el proceso. Nada de aquí lanza: un
 * almacenamiento roto deja la carrera en memoria y la app sigue.
 *
 * La carrera en curso va en UNA clave (no por cuenta): la tarea del GPS en segundo plano no sabe quién tiene la sesión. La cuenta
 * va adentro y quien la lee la compara con la sesión de ahora. Si entra otra cuenta, la que quedó a medias se aparta en la clave de
 * la suya (`leerCarreraDeLaCuenta`), para que la nueva no la pise (issue #315).
 */

export const CLAVE_CARRERA_EN_CURSO = 'renaser.carrera.enCurso';
const PREFIJO_PREFERENCIAS = 'renaser.carrera.preferencias.';

function claveApartada(cuentaId: string): string {
  return `${CLAVE_CARRERA_EN_CURSO}.${cuentaId}`;
}

export async function leerCarreraEnCurso(): Promise<EstadoDeLaCarrera | null> {
  return leerDe(CLAVE_CARRERA_EN_CURSO);
}

/**
 * La carrera a medias de ESTA cuenta. Si en la clave en curso está la de otra, la aparta en la de su cuenta; y si la de ésta estaba
 * apartada, vuelve a ser la que está en curso. Se escribe la copia antes de borrar: un corte a la mitad no pierde ninguna.
 */
export async function leerCarreraDeLaCuenta(cuentaId: string): Promise<EstadoDeLaCarrera | null> {
  const enCurso = await leerCarreraEnCurso();
  if (enCurso?.cuentaId === cuentaId) return enCurso;
  try {
    if (enCurso) {
      await almacen().setItem(claveApartada(enCurso.cuentaId), JSON.stringify(enCurso));
      await almacen().removeItem(CLAVE_CARRERA_EN_CURSO);
    }
    const apartada = await leerDe(claveApartada(cuentaId));
    if (!apartada || apartada.cuentaId !== cuentaId) return null;
    await almacen().setItem(CLAVE_CARRERA_EN_CURSO, JSON.stringify(apartada));
    await almacen().removeItem(claveApartada(cuentaId));
    return apartada;
  } catch {
    return null;
  }
}

async function leerDe(clave: string): Promise<EstadoDeLaCarrera | null> {
  try {
    const crudo = await almacen().getItem(clave);
    if (!crudo) return null;
    const e = JSON.parse(crudo) as EstadoDeLaCarrera;
    return e && e.version === 1 && typeof e.carreraId === 'string' && typeof e.cuentaId === 'string' ? e : null;
  } catch {
    return null;
  }
}

export async function guardarCarreraEnCurso(e: EstadoDeLaCarrera): Promise<void> {
  try {
    await almacen().setItem(CLAVE_CARRERA_EN_CURSO, JSON.stringify(e));
  } catch {
    // Sin poder guardar, la carrera sigue en memoria: solo se perdería si Android mata la app.
  }
}

export async function borrarCarreraEnCurso(): Promise<void> {
  try {
    await almacen().removeItem(CLAVE_CARRERA_EN_CURSO);
  } catch {
    // Nada que hacer.
  }
}

export async function leerPreferencias(cuentaId: string): Promise<PreferenciasDeLaCarrera> {
  try {
    const crudo = await almacen().getItem(PREFIJO_PREFERENCIAS + cuentaId);
    if (!crudo) return PREFERENCIAS_POR_DEFECTO;
    const p = JSON.parse(crudo) as Partial<PreferenciasDeLaCarrera>;
    return {
      ...PREFERENCIAS_POR_DEFECTO,
      ...p,
      dice: { ...PREFERENCIAS_POR_DEFECTO.dice, ...(p.dice ?? {}) },
    };
  } catch {
    return PREFERENCIAS_POR_DEFECTO;
  }
}

export async function guardarPreferencias(cuentaId: string, p: PreferenciasDeLaCarrera): Promise<void> {
  try {
    await almacen().setItem(PREFIJO_PREFERENCIAS + cuentaId, JSON.stringify(p));
  } catch {
    // Se quedan en memoria esta vez.
  }
}

/**
 * ¿Toca guardar? Como mucho cada 5 s o cada 10 puntos (FR-005): si Android mata el proceso se pierden, a lo sumo, esos segundos.
 */
export function tocaGuardar(puntosDesdeLaUltima: number, msDesdeLaUltima: number): boolean {
  return puntosDesdeLaUltima >= 10 || msDesdeLaUltima >= 5_000;
}
