import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, TAMANO_ICONO } from '../../../components/Icon';
import { Presionable } from '../../../components/Presionable';
import { MicroLabel } from '../../../components/ui';
import { fuentes } from '../../../theme/fuentes';
import { useTheme } from '../../../theme/ThemeContext';
import { modoDeHoy, type ModoDeLaFila } from '../utils/filaDelDia';
import { esDelHabito, type ItemDelDia } from '../utils/itemsDelDia';
import { armarListaDelDia, etiquetaDeLosHechos, minutosDeAhora } from '../utils/listaDelDia';
import { FilaDelDia } from './FilaDelDia';

/**
 * La lista de HOY, ordenada por la hora planificada (spec 014). Las reglas de qué va dónde son de
 * `armarListaDelDia`; acá solo se dibujan las secciones, en este orden:
 *
 * 1. lo que sigue, por hora (la primera fila con «Te toca ahora» o «Lo que sigue»);
 * 2. «Sin hora»;
 * 3. «Se te pasó la hora · todavía puedes registrarlos hoy»;
 * 4. lo que ya no se puede registrar (su día cerró), si lo hay;
 * y, antes de todo eso, plegado, «N registros completados» (2026-12-14: subió desde el final).
 *
 * Lo hecho sale con un fundido y la lista se acomoda (`FilaDelDia`). Los que se acaban de cumplir (`retenidos`)
 * se quedan en su lugar el tiempo justo para que el check se llene y suba su «+N».
 */
export function ListaDeHoy({
  items,
  ahoraMs,
  retenidos,
  onAbrir,
  onMarcar,
  onSubir,
  onAbrirPracticas,
  habitoResaltado = null,
  alVerResaltado,
}: {
  items: ItemDelDia[];
  ahoraMs: number;
  retenidos: ReadonlySet<string>;
  onAbrir: (item: ItemDelDia, modo: ModoDeLaFila) => void;
  onMarcar: (item: ItemDelDia) => void;
  onSubir?: (item: ItemDelDia) => void;
  /** «Planificar mis prácticas», al pie. Ausente = no se dibuja. */
  onAbrirPracticas?: () => void;
  /** El hábito recién creado, para resaltar su fila. */
  habitoResaltado?: string | null;
  alVerResaltado?: (y: number) => void;
}) {
  const { c, t } = useTheme();
  const [hechosAbiertos, setHechosAbiertos] = useState(false);
  const lista = useMemo(() => armarListaDelDia(items, minutosDeAhora(ahoraMs), retenidos), [items, ahoraMs, retenidos]);
  const quedaAlgo = lista.enCurso.length + lista.sinHora.length + lista.atrasados.length + lista.cerrados.length > 0;
  const hayHechos = lista.hechos.length > 0;
  // Los que se despiden cuentan como hechos para el plegado, pero siguen en su lugar hasta irse.
  const sumaDeHechos = lista.hechos.length;

  const fila = (item: ItemDelDia, modo: ModoDeLaFila, primero = false) => (
    <FilaDelDia
      key={item.clave}
      item={item}
      modo={modo}
      marca={primero ? lista.marcaDelPrimero : null}
      ahoraMs={ahoraMs}
      animada
      onAbrir={onAbrir}
      onMarcar={onMarcar}
      onSubir={onSubir}
      resaltada={esDelHabito(item, habitoResaltado)}
      alVerResaltada={alVerResaltado}
    />
  );

  return (
    <View>
      {!quedaAlgo && hayHechos ? (
        <View style={[estilos.terminaste, { borderColor: c.border, backgroundColor: c.cardBg }]}>
          <Text style={[t.cardTitle, { color: c.textStrong }]}>Terminaste lo de hoy</Text>
          <Text style={[t.body, { color: c.textSoft }]}>Mañana aparece lo que planificaste.</Text>
        </View>
      ) : null}

      {/* Lo ya registrado va plegado ARRIBA (rediseño del 2026-12-14; antes al final): se abre con un toque. */}
      {hayHechos ? (
        <View>
          <Presionable
            onPress={() => setHechosAbiertos(abierto => !abierto)}
            accessibilityRole="button"
            accessibilityState={{ expanded: hechosAbiertos }}
            accessibilityLabel={etiquetaDeLosHechos(sumaDeHechos)}
            style={estilos.plegado}
          >
            <Icon name="checkCheck" size={TAMANO_ICONO.normal} color={c.textSoft} />
            <Text style={[t.small, { color: c.textSoft, flex: 1 }]}>{etiquetaDeLosHechos(sumaDeHechos)}</Text>
            <View style={{ transform: [{ rotate: hechosAbiertos ? '-90deg' : '90deg' }] }}>
              <Icon name="chevron" size={TAMANO_ICONO.chico} color={c.chevron} />
            </View>
          </Presionable>
          {hechosAbiertos ? <View>{lista.hechos.map(item => fila(item, modoDeHoy('hechos')))}</View> : null}
        </View>
      ) : null}

      {lista.enCurso.length > 0 ? (
        <View style={estilos.grupo}>{lista.enCurso.map(item => fila(item, 'hoy', item === lista.primero))}</View>
      ) : null}

      {lista.sinHora.length > 0 ? (
        <View style={estilos.grupo}>
          <View style={estilos.rotulo}>
            <MicroLabel>Sin hora</MicroLabel>
          </View>
          {lista.sinHora.map(item => fila(item, modoDeHoy('sinHora')))}
        </View>
      ) : null}

      {lista.atrasados.length > 0 ? (
        <View style={estilos.grupo}>
          <View style={estilos.rotulo}>
            <MicroLabel>Se te pasó la hora · todavía puedes cumplir tu compromiso</MicroLabel>
          </View>
          {lista.atrasados.map(item => fila(item, modoDeHoy('atrasados')))}
        </View>
      ) : null}

      {lista.cerrados.length > 0 ? (
        <View style={estilos.grupo}>
          <View style={estilos.rotulo}>
            <MicroLabel>Ya no se pueden registrar</MicroLabel>
          </View>
          {lista.cerrados.map(item => fila(item, modoDeHoy('cerrados')))}
        </View>
      ) : null}

      {onAbrirPracticas ? (
        <Presionable
          onPress={onAbrirPracticas}
          accessibilityRole="button"
          accessibilityLabel="Planificar mis prácticas"
          style={[estilos.planificar, { backgroundColor: c.goldWash }]}
        >
          <Text style={[t.body, { color: c.goldInk, fontFamily: fuentes.seminegrita }]}>Planificar mis prácticas</Text>
          <Icon name="settings" size={TAMANO_ICONO.normal} color={c.goldInk} />
        </Presionable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: {},
  rotulo: { marginTop: 16, marginBottom: 4 },
  terminaste: { marginTop: 6, borderWidth: 1, borderRadius: 16, padding: 16, gap: 2 },
  // 48 de alto: el plegado se toca con una mano.
  plegado: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  planificar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, minHeight: 48, borderRadius: 15, marginTop: 16 },
});
