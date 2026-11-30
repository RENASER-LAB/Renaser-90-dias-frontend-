import { useCallback, useEffect, useRef, useState } from 'react';

import { marcarDesbloqueada } from '../estado/bloqueadosDelChat';
import { desbloquearPersona, listarBloqueadas } from '../api/moderacionApi';
import { mensajeDeError } from '../../../services/http/apiClient';
import type { PersonaBloqueada } from '../types/moderacion.types';
import { useRecargarAlVolverLaSenal } from '../../sinRed/useRecargarAlVolverLaSenal';
import { mensajeDeCargaEnLinea } from '../../sinRed/utils/sinSenal';
import { clasificarFalloDeModeracion, TEXTOS_DE_BLOQUEO } from '../utils/reglasDeBloqueo';

/**
 * «Personas bloqueadas» (spec 061): la lista y «Desbloquear». Una lectura vieja nunca pisa a la nueva (`generacion`), y cada fila
 * trabaja de a un pedido. Sin señal se dice «sin señal» con su reintento, no un error en rojo (regla de la familia sinSenal).
 */
export function usePersonasBloqueadas(activo: boolean) {
  const [filas, setFilas] = useState<PersonaBloqueada[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupadas, setOcupadas] = useState<Record<string, boolean>>({});
  const generacion = useRef(0);
  const enCurso = useRef(new Set<string>());

  const recargar = useCallback(async () => {
    const mia = ++generacion.current;
    setCargando(true);
    setFallo(null);
    try {
      const lista = await listarBloqueadas();
      if (mia === generacion.current) setFilas(lista);
    } catch (e) {
      if (mia === generacion.current) setFallo(mensajeDeCargaEnLinea(e, 'Algo falló al traer tu lista. Inténtalo de nuevo.'));
    } finally {
      if (mia === generacion.current) setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (activo) void recargar();
  }, [activo, recargar]);

  useRecargarAlVolverLaSenal(recargar, fallo !== null);

  const desbloquear = useCallback(async (persona: PersonaBloqueada) => {
    const clave = `${persona.usuarioId}:${persona.tipo}`;
    if (enCurso.current.has(clave)) return;
    enCurso.current.add(clave);
    setOcupadas(o => ({ ...o, [clave]: true }));
    setAviso(null);
    try {
      await desbloquearPersona(persona.usuarioId, persona.tipo);
      if (persona.tipo === 'BLOQUEO') marcarDesbloqueada(persona.usuarioId);
      generacion.current++;
      setFilas(actual => (actual ? actual.filter(f => !(f.usuarioId === persona.usuarioId && f.tipo === persona.tipo)) : actual));
      setAviso(TEXTOS_DE_BLOQUEO.desbloqueada);
    } catch (e) {
      setAviso(clasificarFalloDeModeracion(e) === 'sin_red' ? TEXTOS_DE_BLOQUEO.sinConexion : mensajeDeError(e, TEXTOS_DE_BLOQUEO.noSePudo));
    } finally {
      enCurso.current.delete(clave);
      setOcupadas(o => {
        const { [clave]: _, ...resto } = o;
        return resto;
      });
    }
  }, []);

  return { filas, cargando, fallo, aviso, ocupadas, recargar, desbloquear };
}
