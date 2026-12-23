import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { CodigoRenaserModal } from '../../radar/components/CodigoRenaserModal';
import { HojaDeTuRadarDeHoy } from '../../radar/components/HojaDeTuRadarDeHoy';
import { HojaDelRegistroDeEstaHora } from '../../radar/components/HojaDelRegistroDeEstaHora';
import { useRadarEnHoy } from '../../radar/hooks/useRadarEnHoy';
import { FUERA_DE_HORARIO, HOY_SIN_RADAR, miRadarCorresponde, resumenDeMiRadarHoy, TEXTO_DEL_PIE_DE_MI_RADAR } from '../../radar/utils/miRadar';
import { etiquetaDeLaMitad, filasDeLasHorasDeHoy, resumenDelDiaDeHoy } from '../../radar/utils/mitadDelRadar';
import { horaEnPunto, type SlotRadar } from '../../radar/utils/slotsDelRadar';
import { MosaicoDeHoy } from './MosaicoDeHoy';
import { TituloDeSeccionDeHoy } from './TituloDeSeccionDeHoy';

/**
 * «Mi día» (spec 063 FR-008, mockup `hoy-fenix.html`): los hábitos, Mi Radar o el Código Renaser y, en `otros`, la clase diaria y el próximo
 * evento, en mosaicos de dos columnas. El que no aplica no deja hueco, y sin ninguno no se dibuja ni el título.
 *
 *  - **Hábitos:** cuántos van de cuántos y el que toca ahora. Lleva a Entrenar.
 *  - **Radar:** qué dice y qué hace en cada caso está en `radar/utils/mitadDelRadar.ts`; aquí solo se dibuja y se abre lo que pide: el
 *    formulario (los días 1 a 7, el obligatorio de `RadarContext`; desde el día 8, el mismo pero que se puede cerrar), la hoja de lo
 *    respondido, la hoja «Tu Radar de hoy» o Yo → Mi Radar.
 *  - **Letra grande** (`fontScale` > 1,15): un mosaico debajo del otro y nada se corta.
 *
 * El nombre del archivo es el de la tarjeta de dos mitades de la spec 016, que esto reemplaza (2026-12-23); la lógica del Radar es la misma.
 */
export interface DatosDeLaMitadDeHabitos {
  /** `8/18`, o `null` si no hay cifra (sin datos). */
  cifra: string | null;
  titulo: string;
  etiquetaAccesible: string;
}

export function TarjetaHabitoYRadar({
  habitos,
  onAbrirTraining,
  diaPrograma,
  inscrito,
  onAbrirMiRadar,
  sinHabitos = false,
  otros,
}: {
  habitos: DatosDeLaMitadDeHabitos;
  onAbrirTraining: () => void;
  /** `diaPrograma` e `inscrito` de `GET /home`. Sin Día 1 no hay mitad del Radar. */
  diaPrograma: number | null | undefined;
  inscrito: boolean | null | undefined;
  /** Yo → Mi Radar (`abrirMiRadar`), para planificarlo o cambiar las horas. */
  onAbrirMiRadar: () => void;
  /**
   * Spec 023, FR-014: la formación de la persona todavía no tiene hábitos. La mitad de hábitos no se dibuja (queda la del Radar, a todo
   * el ancho; sin Radar, ninguna). Por defecto `false`: la tarjeta es la de siempre.
   */
  sinHabitos?: boolean;
  /** Los demás mosaicos (clase diaria, próximo evento). Con `false` o `null` no cuentan. */
  otros?: React.ReactNode[];
}) {
  const { fontScale } = useWindowDimensions();
  const apilar = fontScale > 1.15;

  const [hoja, setHoja] = useState<'resumen' | 'horas' | null>(null);
  /* Desde el día 8 el formulario es de esta tarjeta; los días 1 a 7 es el obligatorio de `RadarContext`. */
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const radar = useRadarEnHoy({ diaPrograma, inscrito, hojaAbierta: hoja !== null });
  const { mitad, ahora } = radar;

  /* Lo que sigue a una hoja (el formulario, Yo) espera a que se vaya del todo: dos `Modal` a la vez, uno subiendo y otro bajando,
     no se llevan bien en Android (`alTerminarDeCerrar`, ver `HojaDelHabito`). */
  const despuesDeLaHoja = useRef<(() => void) | null>(null);
  const cerrarHoja = (luego?: () => void) => {
    despuesDeLaHoja.current = luego ?? null;
    setHoja(null);
  };
  const alIrseLaHoja = () => {
    const luego = despuesDeLaHoja.current;
    despuesDeLaHoja.current = null;
    luego?.();
  };

  const hoy = useMemo(() => resumenDeMiRadarHoy(radar.config, radar.registros, ahora), [radar.config, radar.registros, ahora]);
  const filas = useMemo(() => filasDeLasHorasDeHoy(hoy.horasDeHoy, radar.registros, ahora), [hoy.horasDeHoy, radar.registros, ahora]);
  const motivoSinRegistrar = !hoy.hoyTieneRadar
    ? HOY_SIN_RADAR
    : !hoy.dentroDelHorario
      ? FUERA_DE_HORARIO
      : hoy.yaRegistroEstaHora
        ? 'Ya registraste esta hora'
        : null;

  const slotDeAhora = useMemo<SlotRadar>(() => {
    const hora = ahora.getHours();
    return { hora, etiqueta: horaEnPunto(hora), cierraA: horaEnPunto(hora + 1) };
  }, [ahora]);

  const alTocarElRadar = () => {
    if (!mitad) return;
    switch (mitad.accion) {
      case 'formulario':
        if (miRadarCorresponde(diaPrograma)) setFormularioAbierto(true);
        else radar.abrirFormularioDeLaSemanaUno();
        break;
      case 'resumen':
        setHoja('resumen');
        break;
      case 'horas':
        setHoja('horas');
        break;
      case 'yo':
        onAbrirMiRadar();
        break;
      case 'ninguna':
        break;
    }
  };

  return (
    <>
      {sinHabitos && !mitad && !otros?.some(Boolean) ? null : (
        <View style={estilos.bloque}>
          <TituloDeSeccionDeHoy titulo="Mi día" enlace="Entrenar" onPress={onAbrirTraining} />
          <View style={estilos.mosaicos}>
            {sinHabitos ? null : (
              <MosaicoDeHoy
                apilado={apilar}
                icono="listChecks"
                rotulo="Hábitos"
                valor={habitos.cifra ? habitos.cifra.split('/')[0] : null}
                sobre={habitos.cifra ? `de ${habitos.cifra.split('/')[1]}` : null}
                linea={habitos.titulo}
                onPress={onAbrirTraining}
                accesibilidad={habitos.etiquetaAccesible}
              />
            )}
            {mitad ? (
              <MosaicoDeHoy
                apilado={apilar}
                icono={mitad.icono}
                rotulo={mitad.nombre}
                valor={mitad.hora ?? mitad.estado}
                linea={[mitad.hora ? mitad.estado : null, mitad.titulo].filter(Boolean).join(' · ') || null}
                tono={mitad.tono}
                destacado={mitad.destacada}
                onPress={mitad.accion === 'ninguna' ? undefined : alTocarElRadar}
                accesibilidad={etiquetaDeLaMitad(mitad)}
              />
            ) : null}
            {otros}
          </View>
        </View>
      )}

      <HojaDelRegistroDeEstaHora
        visible={hoja === 'resumen'}
        mitad={mitad}
        ahora={ahora}
        registros={radar.registros}
        leyendo={radar.leyendoRegistros}
        fallo={radar.falloAlLeerRegistros}
        onReintentar={() => void radar.releerRegistros()}
        onCerrar={() => cerrarHoja()}
        alTerminarDeCerrar={alIrseLaHoja}
      />
      <HojaDeTuRadarDeHoy
        visible={hoja === 'horas'}
        filas={filas}
        resumen={radar.config ? resumenDelDiaDeHoy(radar.config, ahora) : null}
        leyendo={radar.leyendoRegistros}
        motivoSinRegistrar={motivoSinRegistrar}
        onRegistrarAhora={() => cerrarHoja(() => setFormularioAbierto(true))}
        onCambiarHoras={() => cerrarHoja(onAbrirMiRadar)}
        onCerrar={() => cerrarHoja()}
        alTerminarDeCerrar={alIrseLaHoja}
      />
      {miRadarCorresponde(diaPrograma) ? (
        <CodigoRenaserModal
          visible={formularioAbierto}
          slot={slotDeAhora}
          obligatorio={false}
          usuarioId={radar.usuarioId}
          enviando={radar.enviando}
          error={radar.errorAlRegistrar}
          onEnviar={radar.registrar}
          onCerrar={() => setFormularioAbierto(false)}
          onLimpiarError={radar.limpiarErrorAlRegistrar}
          textoDelPie={TEXTO_DEL_PIE_DE_MI_RADAR}
        />
      ) : null}
    </>
  );
}

const estilos = StyleSheet.create({
  bloque: { gap: 4 },
  mosaicos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
