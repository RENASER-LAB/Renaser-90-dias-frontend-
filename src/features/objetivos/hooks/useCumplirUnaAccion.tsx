import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Alert } from '../../../components/Alerta';
import { EvidenciaHabitoModal } from '../../habits/components/EvidenciaHabitoModal';
import { avisoDeAccionBloqueada, sellarAccionDeTraining } from '../utils/registroDeAccionConFoto';
import { contextoDeLaHojaDeLaAccion, detalleDeLaAccionEnPlan, type AccionParaCumplir } from '../utils/cumplirUnaAccion';
import { useTheme } from '../../../theme/ThemeContext';
import { dibujoDeLaAccion } from '../arte/dibujoDeLaAccion';
import { letra } from '../components/hojas/estiloDeHoja';
import { Pieza } from '../components/hojas/PiezasDeHoja';

/**
 * «Cumplir sin salir» (spec 058, 2026-11-28; issue #270): abre la hoja de evidencia (foto, texto, audio o video) ENCIMA de la pantalla
 * donde está la persona, con la misma `EvidenciaHabitoModal` y el mismo sellado que usa Entrenar para sus acciones. No navega.
 *
 * - Un toque, un pedido: mientras se comprueba el cerrojo de Pareto, un segundo toque no hace nada; ya abierta, la hoja bloquea sus
 *   botones mientras sube.
 * - El gesto atrás: la hoja es una `HojaDesdeAbajo` y su `Modal` ya cierra con el atrás del sistema (no cierra la app).
 * - Lo que cambia se ve: `alCumplida` se llama con lo que el SERVIDOR ya confirmó (puntos otorgados); quien lo usa relee su lista.
 */
export function useCumplirUnaAccion({
  alCumplida,
  variante,
}: {
  alCumplida: (accion: AccionParaCumplir, puntosOtorgados: number) => void | Promise<void>;
  /** `plan` = la piel de las hojas de Plan. Sin ella (Hoy) la hoja es la de Entrenar. */
  variante?: 'plan';
}) {
  const [abierta, setAbierta] = useState<AccionParaCumplir | null>(null);
  /* La acción de la hoja, aparte del estado: la hoja se puede cerrar con la subida en camino y la respuesta tiene que saber de cuál era. */
  const deLaSubida = useRef<AccionParaCumplir | null>(null);
  const comprobando = useRef(false);

  const cumplir = useCallback((accion: AccionParaCumplir) => {
    if (comprobando.current) return;
    comprobando.current = true;
    // Antes de abrir: el cerrojo de Pareto (primero la verde) y lo agendado sin señal se avisan igual que en Entrenar.
    void avisoDeAccionBloqueada(accion.id)
      .then(aviso => {
        if (aviso) {
          Alert.alert(aviso.titulo, aviso.mensaje);
          return;
        }
        deLaSubida.current = accion;
        setAbierta(accion);
      })
      .finally(() => {
        comprobando.current = false;
      });
  }, []);

  const hoja = (
    <EvidenciaHabitoModal
      registroId={abierta?.id ?? null}
      sellarPersonalizado={abierta ? datos => sellarAccionDeTraining(abierta.id, datos) : undefined}
      titulo={abierta?.titulo ?? ''}
      contexto={abierta ? contextoDeLaHojaDeLaAccion(abierta) : undefined}
      presentacion={
        variante === 'plan' && abierta
          ? { titulo: 'Registrar evidencia', etiquetaDelBoton: 'Completar acción', encabezado: <AccionEnLaEvidencia accion={abierta} /> }
          : null
      }
      onCerrar={() => setAbierta(null)}
      onCompletado={async puntos => {
        const cumplida = deLaSubida.current;
        deLaSubida.current = null;
        setAbierta(null);
        if (cumplida) await alCumplida(cumplida, puntos);
      }}
    />
  );

  return { cumplir, hoja };
}

/** La acción que se va a cumplir, con su dibujo: lo primero de la hoja de evidencia de Plan. */
function AccionEnLaEvidencia({ accion }: { accion: AccionParaCumplir }) {
  const { c } = useTheme();
  return (
    <View style={estilos.accion}>
      <Pieza pieza={dibujoDeLaAccion(accion.titulo, accion.eje)} lado={62} />
      <View style={estilos.textos}>
        <Text style={[letra.grande, { fontSize: 21, lineHeight: 25, color: c.textStrong }]}>{accion.titulo}</Text>
        <Text style={[letra.detalle, { color: c.textSoft }]}>{detalleDeLaAccionEnPlan(accion)}</Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  accion: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  textos: { flex: 1, minWidth: 0, gap: 4 },
});
