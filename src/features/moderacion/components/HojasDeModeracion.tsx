import React, { useCallback, useEffect, useRef, useState } from 'react';

import { avisarMuroModerado } from '../../community/events/muroModerado';
import { yaLaDenuncie } from '../api/moderacionApi';
import { marcarBloqueada } from '../estado/bloqueadosDelChat';
import { escucharHojasDeModeracion } from '../estado/moderacionUi';
import { useBloquear } from '../hooks/useBloquear';
import { useDenunciar } from '../hooks/useDenunciar';
import type { DestinoDeModeracion } from '../types/moderacion.types';
import { opcionesDelMenu } from '../utils/reglasDeBloqueo';
import { HojaDeDenuncia } from './HojaDeDenuncia';
import { HojaDeNormas } from './HojaDeNormas';
import { HojaDeNormasYContacto } from './HojaDeNormasYContacto';
import { HojaDeOpcionesDeModeracion } from './HojaDeOpcionesDeModeracion';
import { HojaDePersonasBloqueadas } from './HojaDePersonasBloqueadas';

/**
 * Todas las hojas de «denunciar y bloquear» (spec 061), montadas UNA vez en la Comunidad. Los «…» no cargan con ellas: avisan
 * (`abrirOpcionesDeModeracion`) y esta las abre. Así el Muro, los comentarios, el chat y la info del grupo comparten los mismos
 * textos y el mismo flujo (y la guarda `denunciarYBloquearEnTodoElUGC` solo tiene que comprobar que cada lugar avise).
 *
 * - Un toque, un pedido: lo cuidan `useDenunciar` y `useBloquear`.
 * - Quien lee «Ya la denunciaste» lo sabe por `GET /reports/mine/status`; una respuesta vieja no pisa a la nueva (`lectura`).
 * - Al bloquear, el Muro se relee solo (`avisarMuroModerado`): el servidor ya no manda lo de esa persona.
 */
export function HojasDeModeracion({
  usuarioId,
  denunciasDisponibles,
  bloqueosDisponibles,
  alIrASoporte,
  anunciar,
  alBloquearAPersona,
  alDenunciada,
}: {
  usuarioId: string | null;
  denunciasDisponibles: boolean;
  bloqueosDisponibles: boolean;
  /** «Escribir a soporte»: la pantalla lleva a donde está el chat de soporte. */
  alIrASoporte: () => void;
  /** Una línea corta para decir lo que pasó («Ya no ves a Luis»). */
  anunciar: (texto: string) => void;
  /** Se bloqueó a esta persona: la pantalla saca de lo cargado lo suyo (el Muro) sin esperar a una recarga completa. */
  alBloquearAPersona?: (usuarioId: string) => void;
  /** Se denunció algo: la pantalla lo saca de la vista de quien denunció, al instante. */
  alDenunciada?: (destino: DestinoDeModeracion) => void;
}) {
  const [opciones, setOpciones] = useState<DestinoDeModeracion | null>(null);
  const [yaDenunciada, setYaDenunciada] = useState(false);
  const [normas, setNormas] = useState(false);
  const [normasYContacto, setNormasYContacto] = useState(false);
  const [bloqueadas, setBloqueadas] = useState(false);
  const denuncia = useDenunciar({
    alEnviada: destino => {
      alDenunciada?.(destino);
      if (destino.tipo !== 'MENSAJE') avisarMuroModerado();
    },
  });
  const lectura = useRef(0);

  const bloqueo = useBloquear({
    alHecho: (aviso: string, destino, tipo) => {
      // Con el chat abierto, lo de esa persona se tapa en el acto (el silencio es solo del Muro).
      if (tipo === 'BLOQUEO' && destino.autorId) marcarBloqueada(destino.autorId);
      if (tipo === 'BLOQUEO' && destino.autorId) alBloquearAPersona?.(destino.autorId);
      setOpciones(null);
      denuncia.cerrar();
      anunciar(aviso);
      avisarMuroModerado();
    },
    alDenunciar: destino => {
      setOpciones(null);
      denuncia.abrir(destino);
    },
  });

  useEffect(
    () =>
      escucharHojasDeModeracion(e => {
        switch (e.tipo) {
          case 'opciones': {
            const mia = ++lectura.current;
            setYaDenunciada(false);
            setOpciones(e.destino);
            if (e.destino.tipo !== 'PERSONA') {
              // Un fallo de esta lectura no estorba: simplemente no dice «Ya la denunciaste» (el servidor lo vuelve a decir al enviar).
              yaLaDenuncie(e.destino.tipo, e.destino.objetivoId)
                .then(si => {
                  if (mia === lectura.current) setYaDenunciada(si);
                })
                .catch(() => undefined);
            }
            return;
          }
          case 'denuncia':
            setOpciones(null);
            denuncia.abrir(e.destino);
            return;
          case 'normas':
            setNormas(true);
            return;
          case 'normas-y-contacto':
            setNormasYContacto(true);
            return;
          case 'bloqueadas':
            setNormasYContacto(false);
            setBloqueadas(true);
            return;
        }
      }),
    // `denuncia.abrir` es estable (useCallback sin dependencias).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const cerrarOpciones = useCallback(() => {
    lectura.current++;
    setOpciones(null);
  }, []);

  const filas = opciones
    ? opcionesDelMenu({
        destino: opciones,
        esMio: !!usuarioId && opciones.autorId === usuarioId,
        denunciasDisponibles,
        bloqueosDisponibles,
        yaDenunciada,
      })
    : [];

  const destinoDeLaDenuncia = denuncia.destino;
  const puedeBloquearAlTerminar =
    bloqueosDisponibles && !!destinoDeLaDenuncia?.autorId && destinoDeLaDenuncia.autorId !== usuarioId;

  return (
    <>
      <HojaDeOpcionesDeModeracion
        destino={opciones}
        opciones={filas}
        alCerrar={cerrarOpciones}
        alDenunciar={() => {
          if (!opciones) return;
          const destino = opciones;
          setOpciones(null);
          denuncia.abrir(destino);
        }}
        alBloquear={() => {
          if (!opciones) return;
          const destino = opciones;
          setOpciones(null);
          bloqueo.confirmar(destino);
        }}
      />
      <HojaDeDenuncia
        destino={destinoDeLaDenuncia}
        paso={denuncia.paso}
        motivo={denuncia.motivo}
        detalle={denuncia.detalle}
        enviando={denuncia.enviando}
        error={denuncia.error}
        yaDenunciada={denuncia.yaDenunciada}
        motivoEnviado={denuncia.motivoEnviado}
        alCambiarDetalle={denuncia.setDetalle}
        alElegirMotivo={denuncia.elegirMotivo}
        alVolver={denuncia.volver}
        alEnviar={() => void denuncia.enviar()}
        alCerrar={denuncia.cerrar}
        alBloquear={() => {
          const destino = denuncia.destino;
          denuncia.cerrar();
          if (destino) bloqueo.confirmar(destino);
        }}
        puedeBloquear={puedeBloquearAlTerminar && denuncia.paso === 'listo'}
      />
      <HojaDeNormas visible={normas} usuarioId={usuarioId} alCerrar={() => setNormas(false)} />
      <HojaDeNormasYContacto
        visible={normasYContacto}
        alCerrar={() => setNormasYContacto(false)}
        alIrASoporte={() => {
          setNormasYContacto(false);
          alIrASoporte();
        }}
        alVerBloqueadas={() => {
          setNormasYContacto(false);
          setBloqueadas(true);
        }}
        conBloqueos={bloqueosDisponibles}
      />
      <HojaDePersonasBloqueadas visible={bloqueadas} alCerrar={() => setBloqueadas(false)} alCambiar={avisarMuroModerado} />
    </>
  );
}
