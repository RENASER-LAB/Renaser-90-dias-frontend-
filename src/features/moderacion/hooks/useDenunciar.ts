import { useCallback, useRef, useState } from 'react';

import { mensajeDeError } from '../../../services/http/apiClient';
import { tacto } from '../../../utils/tacto';
import { enviarDenuncia } from '../api/moderacionApi';
import type { DestinoDeModeracion } from '../types/moderacion.types';
import { TEXTOS_DE_DENUNCIA, detalleParaEnviar } from '../utils/motivosDeDenuncia';
import { clasificarFalloDeModeracion, textoDelFallo } from '../utils/reglasDeBloqueo';

export type PasoDeLaDenuncia = 'motivo' | 'detalle' | 'listo';

/**
 * La hoja de denuncia (spec 061): motivo → detalle opcional → «Gracias por avisarnos». Un toque, un pedido: «Enviar denuncia»
 * se apaga mientras viaja (`enCurso` cambia en el acto; el estado de React llega tarde). Si falla, la hoja no se cierra y lo
 * escrito se queda: sin señal dice «Necesitas conexión…», un 429 dice el tope y lo demás, el motivo del servidor.
 *
 * Al enviar bien, `alEnviada` avisa para que la pantalla saque lo denunciado de la vista de quien denunció (decisión del dueño, 30/11: nada se oculta solo
 * por cantidad; a los demás les sigue hasta que Administración o el Alquimista decidan).
 *
 * El detalle se recuerda mientras se denuncia lo mismo; otro objetivo empieza en blanco.
 */
export function useDenunciar({ alEnviada }: { alEnviada?: (destino: DestinoDeModeracion) => void } = {}) {
  const [destino, setDestino] = useState<DestinoDeModeracion | null>(null);
  const [paso, setPaso] = useState<PasoDeLaDenuncia>('motivo');
  const [motivo, setMotivo] = useState<string | null>(null);
  const [detalle, setDetalle] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [yaDenunciada, setYaDenunciada] = useState(false);
  const [motivoEnviado, setMotivoEnviado] = useState<string | null>(null);
  const enCurso = useRef(false);
  const claveActual = useRef<string | null>(null);

  const abrir = useCallback((nuevo: DestinoDeModeracion) => {
    const clave = `${nuevo.tipo}:${nuevo.objetivoId}`;
    if (claveActual.current !== clave) {
      claveActual.current = clave;
      setMotivo(null);
      setDetalle('');
    }
    setPaso('motivo');
    setError(null);
    setYaDenunciada(false);
    setMotivoEnviado(null);
    setDestino(nuevo);
  }, []);

  const cerrar = useCallback(() => setDestino(null), []);

  const elegirMotivo = useCallback((codigo: string) => {
    setMotivo(codigo);
    setError(null);
    setPaso('detalle');
  }, []);

  const volver = useCallback(() => {
    setError(null);
    setPaso('motivo');
  }, []);

  const enviar = useCallback(async () => {
    if (!destino || !motivo || enCurso.current) return;
    enCurso.current = true;
    setEnviando(true);
    setError(null);
    try {
      const r = await enviarDenuncia({ destino, motivo, detalle: detalleParaEnviar(detalle) });
      setYaDenunciada(r.yaDenunciada);
      // Quien denuncia deja de ver lo denunciado al instante (a los demás les sigue hasta que Administración decida).
      alEnviada?.(destino);
      setMotivoEnviado(motivo);
      setPaso('listo');
      tacto.logro();
      claveActual.current = null;
      setMotivo(null);
      setDetalle('');
    } catch (e) {
      const fallo = clasificarFalloDeModeracion(e);
      tacto.error();
      setError(textoDelFallo(fallo, TEXTOS_DE_DENUNCIA, mensajeDeError(e, TEXTOS_DE_DENUNCIA.noSePudo)));
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  }, [destino, motivo, detalle, alEnviada]);

  return { destino, paso, motivo, detalle, setDetalle, enviando, error, yaDenunciada, motivoEnviado, abrir, cerrar, elegirMotivo, volver, enviar };
}
