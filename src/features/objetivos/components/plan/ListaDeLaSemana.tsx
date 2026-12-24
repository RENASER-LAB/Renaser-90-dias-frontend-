import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '../../../../theme/ThemeContext';
import { coloresPropiosDePlan, esNavidadEnPlan } from '../../arte/paletaDePlan';
import { useCascada, useEfectosDeUnaPieza } from '../../hooks/useEfectosDeUnaPieza';
import type { EjeObjetivo } from '../../types/objetivos.types';
import { respiraElSiguiente, retrasoDeLaCascada } from '../../utils/efectosDeLaRuta';
import type { NivelDeLaRuta } from '../../utils/rutaDelPlan';
import { detalleEnPantalla, dibujoDelNivel, nivelesDeLaLista, rotuloDelNivel, seTocaElNivel } from '../../utils/vistaDeLaRuta';
import type { DisparoDeEfectos } from '../RutaDelPlan';
import { FilaDePlan } from './FilaDePlan';

/** La semana en lista (2026-12-22): una fila por nivel de `nivelesDeLaRuta`. Es la vista con la que arranca Plan. */
export function ListaDeLaSemana({
  niveles,
  eje,
  hoyIso,
  disparo,
  alTocar,
}: {
  niveles: readonly NivelDeLaRuta[];
  eje: EjeObjetivo;
  hoyIso: string | null;
  disparo: DisparoDeEfectos;
  alTocar: (nivel: NivelDeLaRuta) => void;
}) {
  const reducido = useReducedMotion();
  const filas = nivelesDeLaLista(niveles);
  const siguiente = niveles.find(n => n.tipo === 'siguiente')?.clave ?? null;
  const haceCascada = useCascada(filas.length > 0);
  const [tocado, setTocado] = useState<string | null>(null);
  return (
    <View style={estilos.lista}>
      {filas.map((nivel, i) => (
        <FilaDelNivel
          key={nivel.clave}
          nivel={nivel}
          eje={eje}
          hoyIso={hoyIso}
          separador={i > 0}
          respira={respiraElSiguiente(nivel.clave, siguiente, tocado)}
          retraso={haceCascada ? retrasoDeLaCascada(i, filas.length) : null}
          pop={disparo.efectos.popDe.includes(nivel.clave) ? disparo.n : 0}
          cofreSeAbrio={nivel.tipo === 'cofre' && disparo.efectos.cofreSeAbrio ? disparo.n : 0}
          reducido={reducido}
          alTocar={() => {
            setTocado(nivel.clave);
            alTocar(nivel);
          }}
        />
      ))}
    </View>
  );
}

function FilaDelNivel({
  nivel,
  eje,
  hoyIso,
  separador,
  alTocar,
  ...efectos
}: {
  nivel: NivelDeLaRuta;
  eje: EjeObjetivo;
  hoyIso: string | null;
  separador: boolean;
  respira: boolean;
  retraso: number | null;
  pop: number;
  cofreSeAbrio: number;
  reducido: boolean;
  alTocar: () => void;
}) {
  const { c, mode } = useTheme();
  const navidad = esNavidadEnPlan();
  const propios = coloresPropiosDePlan(mode, navidad);
  const cumplido = nivel.tipo === 'cumplido';
  const { estiloNodo, estiloEntrada, estiloSello } = useEfectosDeUnaPieza({ cumplido, ...efectos });
  const destacado = nivel.tipo === 'siguiente' || nivel.tipo === 'metas' || nivel.tipo === 'arma';
  const colorTitulo = destacado || nivel.tipo === 'mas' ? c.goldInk : nivel.tipo === 'candado' ? c.textSoft : c.textStrong;
  return (
    <Animated.View style={estiloEntrada}>
      <FilaDePlan
        dibujo={dibujoDelNivel(nivel, eje, navidad)}
        titulo={nivel.titulo}
        detalle={detalleEnPantalla(nivel, hoyIso)}
        colorTitulo={colorTitulo}
        colorDetalle={cumplido ? propios.cumplido : nivel.tipo === 'siguiente' ? c.goldInk : c.textSoft}
        sello={cumplido || (nivel.tipo === 'cofre' && nivel.abierto) ? 'cumplido' : nivel.tipo === 'candado' ? 'candado' : nivel.tipo === 'mas' ? 'mas' : undefined}
        apagado={nivel.tipo === 'candado'}
        separador={separador}
        alTocar={seTocaElNivel(nivel) ? alTocar : undefined}
        etiqueta={rotuloDelNivel(nivel)}
        estiloDibujo={estiloNodo}
        estiloSello={cumplido ? estiloSello : undefined}
      />
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  lista: { paddingTop: 2 },
});
