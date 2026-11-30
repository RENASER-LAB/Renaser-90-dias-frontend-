import React from 'react';
import { StyleSheet, View } from 'react-native';

import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import type { DestinoDeModeracion } from '../types/moderacion.types';
import type { OpcionDelMenu } from '../utils/reglasDeBloqueo';
import { FilaDeOpcion } from './FilaDeOpcion';

/**
 * El «…» de una publicación, un comentario o una persona para quien NO modera (spec 061): «Denunciar …», «Bloquear a …» y
 * «Cancelar». Si ya denunció, la primera fila dice «Ya la denunciaste» y no se puede tocar. Las filas las decide
 * `opcionesDelMenu`; esta hoja solo las dibuja. La hoja es `HojaDesdeAbajo` (gesto de volver, arrastre y velo ya resueltos).
 */
export function HojaDeOpcionesDeModeracion({
  destino,
  opciones,
  alCerrar,
  alDenunciar,
  alBloquear,
}: {
  /** Sobre qué se abrió; `null` con la hoja cerrada. */
  destino: DestinoDeModeracion | null;
  opciones: OpcionDelMenu[];
  alCerrar: () => void;
  alDenunciar: () => void;
  alBloquear: () => void;
}) {
  return (
    <HojaDesdeAbajo
      visible={destino !== null}
      alCerrar={alCerrar}
      titulo="Más opciones"
      subtitulo={destino ? `De ${destino.autorNombre}` : undefined}
      etiquetaCerrar="Cerrar las opciones"
    >
      <View style={estilos.lista}>
        {opciones.map(o =>
          o.clave === 'denunciar' ? (
            <FilaDeOpcion
              key="denunciar"
              icono="flag"
              etiqueta={o.yaDenunciada ? 'Ya la denunciaste' : o.etiqueta}
              detalle={o.yaDenunciada ? 'La estamos revisando.' : undefined}
              peligro={!o.yaDenunciada}
              apagada={o.yaDenunciada}
              alTocar={alDenunciar}
              accessibilityLabel={o.yaDenunciada ? 'Ya la denunciaste. La estamos revisando.' : o.etiqueta}
            />
          ) : (
            <FilaDeOpcion key="bloquear" icono="ban" etiqueta={o.etiqueta} alTocar={alBloquear} />
          ),
        )}
        <FilaDeOpcion icono="close" etiqueta="Cancelar" alTocar={alCerrar} />
      </View>
    </HojaDesdeAbajo>
  );
}

const estilos = StyleSheet.create({ lista: { paddingBottom: 8 } });
