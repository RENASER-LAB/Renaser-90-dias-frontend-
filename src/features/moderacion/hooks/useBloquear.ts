import { useCallback, useRef, useState } from 'react';

import { Alert } from '../../../components/Alerta';
import { mensajeDeError } from '../../../services/http/apiClient';
import { tacto } from '../../../utils/tacto';
import { bloquearPersona } from '../api/moderacionApi';
import type { DestinoDeModeracion, TipoDeBloqueo } from '../types/moderacion.types';
import { TEXTOS_DE_BLOQUEO, TIPO_BLOQUEO, TIPO_SILENCIO, clasificarFalloDeModeracion, textoDelFallo } from '../utils/reglasDeBloqueo';

/**
 * Bloquear o silenciar a una persona (spec 061). Un toque, un pedido (`enCurso`). El diálogo es el `Alert` de la app (en la web
 * el de React Native no hace nada). Si el servidor dice `409 RELACION_PROTEGIDA` —te acompaña en el programa—, el diálogo
 * ofrece «Silenciar publicaciones» y «Denunciar» en vez de un error.
 *
 * `alHecho` se llama con el aviso a decir y la persona, para que la pantalla suelte lo suyo (el Muro y las copias sin red).
 */
export function useBloquear({
  alHecho,
  alDenunciar,
}: {
  alHecho: (aviso: string, destino: DestinoDeModeracion, tipo: TipoDeBloqueo) => void;
  alDenunciar: (destino: DestinoDeModeracion) => void;
}) {
  const [ocupado, setOcupado] = useState(false);
  const enCurso = useRef(false);

  const pedir: (destino: DestinoDeModeracion, tipo: TipoDeBloqueo) => Promise<void> = useCallback(
    async (destino: DestinoDeModeracion, tipo: TipoDeBloqueo): Promise<void> => {
      if (!destino.autorId || enCurso.current) return;
      enCurso.current = true;
      setOcupado(true);
      try {
        await bloquearPersona(destino.autorId, tipo);
        tacto.logro();
        alHecho(tipo === TIPO_SILENCIO ? TEXTOS_DE_BLOQUEO.silenciada(destino.autorNombre) : TEXTOS_DE_BLOQUEO.bloqueada(destino.autorNombre), destino, tipo);
      } catch (e) {
        const fallo = clasificarFalloDeModeracion(e);
        if (fallo === 'protegida' && tipo === TIPO_BLOQUEO) {
          Alert.alert(TEXTOS_DE_BLOQUEO.protegidaTitulo, TEXTOS_DE_BLOQUEO.protegidaMensaje, [
            { text: TEXTOS_DE_BLOQUEO.silenciar, onPress: () => void pedir(destino, TIPO_SILENCIO) },
            { text: TEXTOS_DE_BLOQUEO.denunciar, onPress: () => alDenunciar(destino) },
            { text: TEXTOS_DE_BLOQUEO.cancelar, style: 'cancel' },
          ]);
        } else {
          tacto.error();
          Alert.alert('No se pudo bloquear', textoDelFallo(fallo, { sinConexion: TEXTOS_DE_BLOQUEO.sinConexion }, mensajeDeError(e, TEXTOS_DE_BLOQUEO.noSePudo)));
        }
      } finally {
        enCurso.current = false;
        setOcupado(false);
      }
    },
    [alHecho, alDenunciar],
  );

  /** «¿Bloquear a …?» con su confirmación. */
  const confirmar = useCallback(
    (destino: DestinoDeModeracion) => {
      if (!destino.autorId || enCurso.current) return;
      Alert.alert(TEXTOS_DE_BLOQUEO.titulo(destino.autorNombre), TEXTOS_DE_BLOQUEO.mensaje, [
        { text: TEXTOS_DE_BLOQUEO.confirmar, style: 'destructive', onPress: () => void pedir(destino, TIPO_BLOQUEO) },
        { text: TEXTOS_DE_BLOQUEO.cancelar, style: 'cancel' },
      ]);
    },
    [pedir],
  );

  return { ocupado, confirmar };
}
