import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeContext';
import { ErrorDeCarga } from '../../sinRed/components/ErrorDeCarga';
import { PIEZAS_DE_PLAN } from '../arte/dibujosDePlan';
import { useEfectosDeLaRuta } from '../hooks/useEfectosDeLaRuta';
import type { RocaDiariaApi, EjeObjetivo } from '../types/objetivos.types';
import { fotoDeLaRuta } from '../utils/efectosDeLaRuta';
import {
  nivelesDeLaRuta,
  type EstadoDeLaSemanaDeLaRuta,
  type ItemDeLoQueViene,
  type NivelDeLaRuta,
} from '../utils/rutaDelPlan';
import { CabeceraDeLaSemana, LoQueViene, RutaDelPlan } from './RutaDelPlan';
import { EsqueletoDeLasFilas } from './EsqueletoDeLaRuta';
import { FilaDePlan } from './plan/FilaDePlan';
import { ListaDeLaSemana } from './plan/ListaDeLaSemana';

/**
 * El cuerpo de Plan como ruta (spec 058): la semana (en lista o en camino), y debajo «Cierra tu día», «Tu 80/20» y «Lo que viene»
 * (FR-003 y FR-009). No lee nada ni guarda nada: recibe lo que `PlanDelEje` ya tiene y avisa qué se tocó.
 */
export function ContenidoDeLaRuta({
  eje,
  acciones,
  hoyIso,
  estadoDeLaSemana,
  tituloDeLaSemana,
  revisada,
  puedeAgendar,
  sinLectura,
  error,
  plazo,
  avance,
  numeroSemana,
  rangoDeLaSemana,
  cierre,
  loQueViene,
  alTocarNivel,
  alTocarLaFranja,
  alAbrirOchentaVeinte,
  alTocarProximo,
  vista = 'lista',
  alCambiarDeVista,
  metaSeAbre = false,
}: {
  /** El día final de «Lo que viene» abre «Mi meta». */
  metaSeAbre?: boolean;
  eje: EjeObjetivo;
  acciones: readonly RocaDiariaApi[];
  hoyIso: string | null;
  estadoDeLaSemana: EstadoDeLaSemanaDeLaRuta;
  tituloDeLaSemana: string | null;
  revisada: number | null;
  puedeAgendar: boolean;
  sinLectura: boolean;
  error: string | null;
  plazo: string;
  avance: { cumplidas: number; total: number };
  numeroSemana: number;
  rangoDeLaSemana: string | null;
  cierre?: React.ReactNode;
  loQueViene: readonly ItemDeLoQueViene[];
  alTocarNivel: (nivel: NivelDeLaRuta) => void;
  alTocarLaFranja?: () => void;
  alAbrirOchentaVeinte: () => void;
  alTocarProximo: (item: ItemDeLoQueViene) => void;
  vista?: 'lista' | 'camino';
  alCambiarDeVista?: () => void;
}) {
  const { c } = useTheme();
  const niveles = useMemo(
    () => nivelesDeLaRuta({ acciones, hoyIso, eje, estadoDeLaSemana, tituloDeLaSemana, revisada, puedeAgendar, sinLectura, plazo }),
    [acciones, hoyIso, eje, estadoDeLaSemana, tituloDeLaSemana, revisada, puedeAgendar, sinLectura, plazo],
  );
  const cargada = estadoDeLaSemana !== 'cargando' && !sinLectura;
  const disparo = useEfectosDeLaRuta(fotoDeLaRuta(niveles, avance, eje, cargada));

  // Issue #298: sin haber podido leerla no se sabe si ya está armada; no se afirma que no.
  const sinTitulo =
    estadoDeLaSemana === 'cargando' ? 'Cargando tu semana…' : sinLectura && error ? 'Todavía no se pudo leer' : 'Todavía no la armas';

  const semana =
    sinLectura && error ? (
      <ErrorDeCarga mensaje={error} />
    ) : estadoDeLaSemana === 'cargando' ? (
      <EsqueletoDeLasFilas />
    ) : vista === 'camino' ? (
      <RutaDelPlan niveles={niveles} eje={eje} hoyIso={hoyIso} disparo={disparo} alTocar={alTocarNivel} />
    ) : (
      <ListaDeLaSemana niveles={niveles} eje={eje} hoyIso={hoyIso} disparo={disparo} alTocar={alTocarNivel} />
    );

  return (
    <View style={estilos.columna}>
      {/* Sin las metas no hay semana que mostrar: solo «Escribe tus metas» (2026-11-28). */}
      {estadoDeLaSemana === 'bloqueada' ? null : (
        <CabeceraDeLaSemana
          numeroSemana={numeroSemana}
          rango={rangoDeLaSemana}
          titulo={estadoDeLaSemana === 'planificada' || estadoDeLaSemana === 'cerrada' ? tituloDeLaSemana : null}
          avance={avance}
          alTocar={estadoDeLaSemana === 'cargando' || sinLectura ? undefined : alTocarLaFranja}
          disparo={disparo}
          mensajeSinTitulo={sinTitulo}
          vista={vista}
          alCambiarDeVista={cargada ? alCambiarDeVista : undefined}
        />
      )}

      {semana}

      {cierre}

      <View style={[estilos.bloque, { borderBottomColor: c.divider, borderTopColor: c.divider }, cierre ? null : estilos.conLineaArriba]}>
        <FilaDePlan
          dibujo={PIEZAS_DE_PLAN['ochenta-veinte']}
          titulo="Tu 80/20"
          detalle="Prioriza lo que más acerca tu meta."
          etiqueta="Tu 80/20. Prioriza lo que más acerca tu meta."
          alTocar={alAbrirOchentaVeinte}
        />
      </View>

      <LoQueViene items={loQueViene} eje={eje} metaSeAbre={metaSeAbre} alTocar={alTocarProximo} />
    </View>
  );
}

const estilos = StyleSheet.create({
  columna: { gap: 8 },
  bloque: { borderBottomWidth: 1 },
  conLineaArriba: { borderTopWidth: 1 },
});
