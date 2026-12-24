import { useCallback, useEffect, useRef, useState } from 'react';

import { Alert } from '../../../components/Alerta';
import { duracionDelTono, type SonidoDeAlarma } from '../sonidoDeAlarma';
import { callarSonido, escucharSonido } from '../probarSonido';

/**
 * El botón de escuchar un tono (2026-12-23, pedido del dueño: «cuando reproduzco el tono no cambia el signo»): dice qué tono está sonando, para
 * que ▶ pase a ⏸, y tocarlo otra vez lo calla. El tono suena por un aviso del sistema, que no avisa cuándo termina: se vuelve a ▶ al cumplirse
 * lo que dura el archivo. Al salir de la pantalla se calla.
 */
export function useEscucharTono(): { sonando: SonidoDeAlarma | null; alternar: (sonido: SonidoDeAlarma) => Promise<void>; callar: () => void } {
  const [sonando, setSonando] = useState<SonidoDeAlarma | null>(null);
  const actual = useRef<SonidoDeAlarma | null>(null);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Cada toque es un turno: la respuesta de uno viejo no pisa al último. */
  const turno = useRef(0);

  const poner = useCallback((sonido: SonidoDeAlarma | null) => {
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = null;
    actual.current = sonido;
    setSonando(sonido);
  }, []);

  const callar = useCallback(() => {
    if (actual.current === null) return;
    turno.current += 1;
    poner(null);
    void callarSonido();
  }, [poner]);

  const alternar = useCallback(async (sonido: SonidoDeAlarma) => {
    if (actual.current === sonido) {
      callar();
      return;
    }
    const mio = ++turno.current;
    poner(sonido);
    const sono = await escucharSonido(sonido);
    if (mio !== turno.current) {
      // Se calló (o se salió de la pantalla) mientras el aviso viajaba: que no quede sonando solo.
      if (sono && actual.current === null) void callarSonido();
      return;
    }
    if (!sono) {
      poner(null);
      Alert.alert('No se pudo reproducir', 'Este teléfono no tiene permiso para avisarte. Actívalo en los ajustes del teléfono.');
      return;
    }
    reloj.current = setTimeout(() => {
      if (mio === turno.current) poner(null);
    }, duracionDelTono(sonido));
  }, [callar, poner]);

  useEffect(() => callar, [callar]);

  return { sonando, alternar, callar };
}
