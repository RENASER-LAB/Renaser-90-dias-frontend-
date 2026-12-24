import React from 'react';

import { DIAS_DEL_PLAN, fechasIsoDeLaSemana, type DiaDelPlan } from '../../../habits/utils/semanaDelPlan';
import type { EjeObjetivo } from '../../types/objetivos.types';
import { ETIQUETA_EJE, EJES } from '../../types/objetivos.types';
import { TiraDeDias, type DiaDeLaTira } from './PiezasDeHoja';

const NOMBRE_CORTO: Record<DiaDelPlan, string> = { LUN: 'Lu', MAR: 'Ma', 'MIÉ': 'Mi', JUE: 'Ju', VIE: 'Vi', 'SÁB': 'Sá', DOM: 'Do' };
const NOMBRE_COMPLETO: Record<DiaDelPlan, string> = { LUN: 'Lunes', MAR: 'Martes', 'MIÉ': 'Miércoles', JUE: 'Jueves', VIE: 'Viernes', 'SÁB': 'Sábado', DOM: 'Domingo' };

/**
 * La semana de «Mi agenda»: la que dibuja el planificador (`fechasIsoDeLaSemana`), con candado en los días que ya no se agendan y un punto
 * por cada eje que tiene algo ese día. Qué día se puede tocar lo decide quien la usa.
 */
export function DiasDeLaAgenda({
  elegido,
  planificable,
  onAlternarDia,
  acciones,
}: {
  elegido: DiaDelPlan;
  planificable: (dia: DiaDelPlan) => boolean;
  onAlternarDia: (dia: DiaDelPlan) => void;
  acciones: readonly { fecha: string; eje: EjeObjetivo }[];
}) {
  const fechas = fechasIsoDeLaSemana();
  const dias: DiaDeLaTira[] = DIAS_DEL_PLAN.map(dia => {
    const iso = fechas[dia];
    const bloqueado = !planificable(dia);
    const ejes = EJES.filter(eje => acciones.some(a => a.fecha === iso && a.eje === eje));
    const numero = Number(iso.slice(8, 10));
    return {
      iso: dia,
      nombre: NOMBRE_CORTO[dia],
      numero,
      elegido: dia === elegido,
      bloqueado,
      ejes,
      etiqueta: [`${NOMBRE_COMPLETO[dia]} ${numero}`, bloqueado ? 'ya no se puede cambiar' : null, ejes.length > 0 ? `acciones en ${ejes.map(e => ETIQUETA_EJE[e]).join(', ')}` : null]
        .filter(Boolean)
        .join(', '),
    };
  });
  return <TiraDeDias dias={dias} alElegir={dia => onAlternarDia(dia as DiaDelPlan)} />;
}
