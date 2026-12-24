import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GoldButton } from '../../../components/GoldButton';
import { HojaDesdeAbajo } from '../../../components/hojaDesdeAbajo/HojaDesdeAbajo';
import { Icon } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { tacto } from '../../../utils/tacto';
import { IlustracionDeHabito } from '../../habits/components/IlustracionDeHabito';
import { RuedaHoraPicker } from '../../habits/components/RuedaHoraPicker';
import { emblemaDeLaDimension } from '../../habits/utils/ilustracionDeHabito';
import { DIAS_DEL_PLAN, type DiaDelPlan } from '../../habits/utils/semanaDelPlan';
import { REPETICIONES_RAPIDAS, etiquetaDeRepeticion, nombreCortoDelDia, nombreLargoDelDia } from '../utils/nuevoHabito';

/**
 * Las tres hojas del «Nuevo hábito» (rediseño de Entrenar, 2026-12-21, mockup `entrenar-nuevo-habito.html`): la dimensión, la hora y qué días se repite.
 * La hora y los días son un BORRADOR: cambian el hábito recién con «Aplicar»; cerrar la hoja los deja como estaban.
 */

/** Una fila de 53 con su línea abajo; la elegida, en dorado y con ✓. */
function Opcion({ etiqueta, elegida, onPress, ilustracion }: { etiqueta: string; elegida: boolean; onPress: () => void; ilustracion?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <Presionable
      onPress={() => {
        tacto.seleccion();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected: elegida, checked: elegida }}
      accessibilityLabel={etiqueta}
      style={[estilos.opcion, { borderBottomColor: c.divider }]}
    >
      {ilustracion}
      <Text style={[estilos.textoDeLaOpcion, { color: elegida ? c.goldInk : c.textStrong }]} numberOfLines={1}>{etiqueta}</Text>
      {elegida ? <Icon name="check" size={18} color={c.goldInk} strokeWidth={2.4} /> : null}
    </Presionable>
  );
}

export function HojaDeLaDimension({
  visible,
  dimensiones,
  elegida,
  alElegir,
  alCerrar,
}: {
  visible: boolean;
  dimensiones: readonly { key: string; nombre: string }[];
  elegida: string;
  alElegir: (dimension: string) => void;
  alCerrar: () => void;
}) {
  return (
    <HojaDesdeAbajo visible={visible} alCerrar={alCerrar} titulo="Dimensión" tituloGrande etiquetaCerrar="Cerrar">
      <View style={estilos.cuerpo} accessibilityRole="radiogroup">
        {dimensiones.map(d => (
          <Opcion
            key={d.key}
            etiqueta={d.nombre}
            elegida={d.key === elegida}
            onPress={() => {
              alElegir(d.key);
              alCerrar();
            }}
            ilustracion={<IlustracionDeHabito id={emblemaDeLaDimension(d.key)} ancho={44} />}
          />
        ))}
      </View>
    </HojaDesdeAbajo>
  );
}

export function HojaDeLaHora({
  visible,
  hora,
  minuto,
  alAplicar,
  alCerrar,
}: {
  visible: boolean;
  hora: number;
  minuto: number;
  alAplicar: (hora: number, minuto: number) => void;
  alCerrar: () => void;
}) {
  const { c } = useTheme();
  const [borrador, setBorrador] = useState({ hora, minuto });
  useEffect(() => {
    if (visible) setBorrador({ hora, minuto });
    // Solo al abrirse: mientras está abierta manda lo que se va eligiendo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  const texto = `${String(borrador.hora).padStart(2, '0')}:${String(borrador.minuto).padStart(2, '0')}`;
  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={alCerrar}
      titulo="Hora del hábito"
      tituloGrande
      etiquetaCerrar="Cerrar"
      pie={
        <View style={estilos.dosBotones}>
          <GoldButton variant="outline" label="Cancelar" onPress={alCerrar} textStyle={estilos.textoDeCancelar} style={estilos.boton} />
          <GoldButton
            label="Aplicar"
            accessibilityLabel={`Aplicar ${texto}`}
            onPress={() => {
              alAplicar(borrador.hora, borrador.minuto);
              alCerrar();
            }}
            textStyle={estilos.textoDelBoton}
            style={estilos.boton}
          />
        </View>
      }
    >
      <View style={estilos.cuerpo}>
        <View style={estilos.cabeceraDeLaHora} accessible={false} importantForAccessibility="no-hide-descendants">
          <IlustracionDeHabito id="despertar" ancho={42} />
          <Text style={[estilos.horaElegida, { color: c.goldInk }]}>{texto}</Text>
        </View>
        {/* La misma rueda del Horario. Se monta al abrir, en la hora que tenía el hábito. */}
        {visible ? (
          <RuedaHoraPicker horaInicial={hora} minutoInicial={minuto} onCambiar={(h, m) => setBorrador({ hora: h, minuto: m })} filas={5} variante="franja" conRotulos />
        ) : null}
        <Text style={[estilos.ayudaDeLaRueda, { color: c.textSoft }]}>
          {borrador.hora === 23 ? 'La última hora disponible es 23:40.' : 'Desliza o toca un número para elegirlo.'}
        </Text>
      </View>
    </HojaDesdeAbajo>
  );
}

export function HojaDeRepetir({
  visible,
  dias,
  alAplicar,
  alCerrar,
}: {
  visible: boolean;
  dias: ReadonlySet<DiaDelPlan>;
  alAplicar: (dias: Set<DiaDelPlan>) => void;
  alCerrar: () => void;
}) {
  const { c } = useTheme();
  const [borrador, setBorrador] = useState<Set<DiaDelPlan>>(new Set(dias));
  useEffect(() => {
    if (visible) setBorrador(new Set(dias));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  const alternar = (dia: DiaDelPlan) => {
    tacto.seleccion();
    setBorrador(prev => {
      const siguiente = new Set(prev);
      if (siguiente.has(dia)) siguiente.delete(dia);
      else siguiente.add(dia);
      return siguiente;
    });
  };
  const resumen = etiquetaDeRepeticion(borrador, true);
  return (
    <HojaDesdeAbajo
      visible={visible}
      alCerrar={alCerrar}
      titulo="Repetir"
      tituloGrande
      etiquetaCerrar="Cerrar"
      pie={
        <GoldButton
          label="Aplicar"
          accessibilityLabel={`Aplicar: ${resumen}`}
          // Sin ningún día no hay nada que repetir: se apaga acá y no al crear.
          disabled={borrador.size === 0}
          onPress={() => {
            alAplicar(borrador);
            alCerrar();
          }}
          textStyle={estilos.textoDelBoton}
          style={{ width: '100%' }}
        />
      }
    >
      <View style={estilos.cuerpo}>
        <View accessibilityRole="radiogroup">
          {REPETICIONES_RAPIDAS.map(r => (
            <Opcion key={r.etiqueta} etiqueta={r.etiqueta} elegida={resumen === r.etiqueta} onPress={() => setBorrador(new Set(r.dias))} />
          ))}
        </View>
        <Text style={[estilos.rotulo, { color: c.textStrong }]}>Elige los días</Text>
        <View style={estilos.dias}>
          {DIAS_DEL_PLAN.map(dia => {
            const marcado = borrador.has(dia);
            return (
              <Presionable
                key={dia}
                onPress={() => alternar(dia)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: marcado }}
                accessibilityLabel={nombreLargoDelDia(dia)}
                contenedorStyle={{ flex: 1 }}
                style={[estilos.dia, { borderColor: marcado ? 'transparent' : c.border, backgroundColor: marcado ? c.diaMarcado : 'transparent' }]}
              >
                <Text style={[estilos.textoDelDia, { color: marcado ? c.onGold : c.textStrong }]} maxFontSizeMultiplier={1.15}>{nombreCortoDelDia(dia)}</Text>
              </Presionable>
            );
          })}
        </View>
        <Text style={[estilos.resumen, { color: c.textSoft }]} accessibilityLiveRegion="polite">
          {borrador.size === 0 ? 'Elige al menos un día.' : resumen}
        </Text>
      </View>
    </HojaDesdeAbajo>
  );
}

const estilos = StyleSheet.create({
  cuerpo: { paddingHorizontal: 20, paddingBottom: 10 },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderBottomWidth: 1 },
  textoDeLaOpcion: { flex: 1, fontFamily: fuentes.redonda, fontSize: 16.5, lineHeight: 22, letterSpacing: -0.3 },
  rotulo: { fontFamily: fuentes.redondaFuerte, fontSize: 16.5, lineHeight: 22, letterSpacing: -0.4, marginTop: 18, marginBottom: 10 },
  dias: { flexDirection: 'row', gap: 4 },
  dia: { height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  textoDelDia: { fontFamily: fuentes.redondaFuerte, fontSize: 13.5, lineHeight: 18, letterSpacing: -0.2 },
  resumen: { fontFamily: fuentes.redonda, fontSize: 14.5, lineHeight: 19, letterSpacing: -0.2, marginTop: 10 },
  cabeceraDeLaHora: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  horaElegida: { fontFamily: fuentes.redondaFuerte, fontSize: 18, lineHeight: 24, letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  dosBotones: { flexDirection: 'row', gap: 10 },
  boton: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  ayudaDeLaRueda: { fontFamily: fuentes.redonda, fontSize: 13.5, lineHeight: 18, letterSpacing: -0.2, textAlign: 'center', marginTop: 8 },
  textoDelBoton: { fontSize: 17.5, letterSpacing: -0.3 },
  textoDeCancelar: { fontFamily: fuentes.redondaFuerte, fontSize: 17, letterSpacing: -0.3 },
});
