import { fuentes } from '../../../theme/fuentes';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '../../../components/Icon';
import { useTheme } from '../../../theme/ThemeContext';
import { sonidosQueSeOfrecen, type GrupoDeSonidos, type OpcionDeSonido, type SonidoDeAlarma } from '../sonidoDeAlarma';

/** Primero los que despiertan; los de siempre, al final. */
const ORDEN: readonly GrupoDeSonidos[] = ['temporada', 'alertar', 'relajar', 'basicos'];

/**
 * La lista de tonos de Yo → Alarmas. Una línea por tono, sin títulos ni explicaciones (2026-12-24, pedido del dueño: «mucho texto»; antes iban en grupos con
 * una descripción cada uno). La descripción queda para el lector de pantalla.
 *
 * Cada fila tiene dos toques distintos, uno al lado del otro (no uno dentro del otro): tocar el nombre lo ELIGE; el círculo con ▶ lo hace sonar sin elegirlo.
 * El círculo es de 48 px (regla §4 de .arnes/AGENTS.md).
 */
interface Props {
  elegido: SonidoDeAlarma;
  ocupado: boolean;
  onElegir: (sonido: SonidoDeAlarma) => void;
  onEscuchar: (sonido: SonidoDeAlarma) => void;
  /** El que está sonando ahora: su botón pasa de ▶ a ⏸. */
  sonando?: SonidoDeAlarma | null;
  /** Para las pruebas: la fecha con que se decide qué temporada se ofrece. */
  ahora?: Date;
}

export function SelectorDeSonido({ elegido, ocupado, onElegir, onEscuchar, sonando = null, ahora }: Props) {
  const { c } = useTheme();
  const ofrecidos = sonidosQueSeOfrecen(elegido, ahora);
  return (
    <View accessibilityRole="radiogroup">
      {ORDEN.flatMap(grupo => ofrecidos.filter(s => s.grupo === grupo)).map((s, i) => (
        <FilaDeSonido
          key={s.clave}
          opcion={s}
          primera={i === 0}
          elegida={elegido === s.clave}
          ocupado={ocupado}
          onElegir={onElegir}
          onEscuchar={onEscuchar}
          suena={sonando === s.clave}
        />
      ))}
    </View>
  );
}

function FilaDeSonido({ opcion, primera, elegida, ocupado, onElegir, onEscuchar, suena }: {
  opcion: OpcionDeSonido;
  primera: boolean;
  elegida: boolean;
  ocupado: boolean;
  onElegir: (sonido: SonidoDeAlarma) => void;
  onEscuchar: (sonido: SonidoDeAlarma) => void;
  suena: boolean;
}) {
  const { c } = useTheme();
  // «Solo vibrar» no se escucha: se prueba.
  const accion = suena ? 'Detener' : opcion.clave === 'vibrar' ? 'Probar' : 'Escuchar';
  return (
    <View style={[estilos.opcion, !primera && { borderTopWidth: 1, borderTopColor: c.divider }]}>
      <Pressable
        onPress={() => onElegir(opcion.clave)}
        disabled={ocupado}
        accessibilityRole="radio"
        accessibilityState={{ checked: elegida, disabled: ocupado }}
        accessibilityLabel={`${opcion.nombre}. ${opcion.detalle}`}
        style={estilos.eleccion}
      >
        {/* Un radio: vacío o con ✓ (2026-10-05). Antes el no elegido era el parlante, que se lee
            «escuchar», y escuchar es el botón de al lado. */}
        {elegida ? (
          <Icon name="checkCircle" size={20} color={c.goldInk} />
        ) : (
          <View testID="radio-vacio" style={[estilos.radioVacio, { borderColor: c.chevron }]} />
        )}
        <Text style={[estilos.nombre, { color: elegida ? c.goldInk : c.textStrong, fontFamily: elegida ? fuentes.seminegrita : fuentes.media }]}>{opcion.nombre}</Text>
      </Pressable>
      <Pressable
        onPress={() => onEscuchar(opcion.clave)}
        accessibilityRole="button"
        accessibilityLabel={`${accion} ${opcion.nombre}`}
        hitSlop={6}
        style={[estilos.escuchar, { backgroundColor: c.cardBgAlt }]}
      >
        <Icon name={suena ? 'pause' : 'play'} size={18} color={c.textStrong} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  nombre: { flex: 1, fontSize: 16, lineHeight: 22 },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56 },
  eleccion: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  escuchar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  /* El mismo círculo que el de `checkCircle` (radio 8 en la caja de 20) y el mismo grosor de trazo. */
  radioVacio: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.75, margin: 2 },
});
