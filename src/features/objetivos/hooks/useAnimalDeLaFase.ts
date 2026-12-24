import { useEffect, useState } from 'react';

import { CLAVES_DE_FASE } from '../../home/hooks/useResumenHome';
import { ANIMAL_DE_FASE } from '../../yo/data/animalesDeFase';
import { useAnimalesDeFase } from '../../yo/hooks/useAnimalesDeFase';
import { animalConfigurado, type AnimalParaLaTarjeta } from '../../yo/utils/animalConfigurado';
import { dibujoDeLaFase, fondoDeLaFase, type FaseConDibujo } from '../arte/dibujosDePlan';

/**
 * Qué se dibuja en la franja o en la tarjeta de una fase (spec 058 FR-020): el animal lo manda Administración, igual que en Yo. Con una
 * imagen configurada, el fondo sin animal y encima esa imagen; sin configurar (o si no carga), el dibujo del mockup.
 */
export function useAnimalDeLaFase(tipo: 'franja-fase' | 'recorrido', numero: FaseConDibujo, opciones: { navidad: boolean; oscuro: boolean }) {
  const configurados = useAnimalesDeFase({ reutilizar: true });
  const animal = animalConfigurado(ANIMAL_DE_FASE[CLAVES_DE_FASE[numero - 1]], configurados[numero]);
  const [fallo, setFallo] = useState(false);
  useEffect(() => setFallo(false), [configurados]);
  const configurado: AnimalParaLaTarjeta['imagen'] | null = !fallo && configurados[numero]?.imagenUrl ? animal.imagen : null;
  return {
    dibujo: configurado ? fondoDeLaFase(tipo, numero, opciones) : dibujoDeLaFase(tipo, numero, opciones),
    configurado,
    alFallar: () => setFallo(true),
  };
}
