import { ilustracionDeHabito, type DatosDeLaIlustracion } from '../../habits/utils/ilustracionDeHabito';

/**
 * El dibujo de cada hábito, para la pantalla de la alarma (spec 062). Las alarmas solo guardan el título; el ícono y la
 * clave de sistema los conoce Entrenar, que los anota acá. Sin anotar, se deduce del título.
 */
const CLAVE = 'renaser.alarmas.dibujos';

/* Se carga al usarlo: Entrenar importa este archivo y sus pruebas no traen el almacenamiento. */
function almacenamiento(): typeof import('@react-native-async-storage/async-storage').default {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const modulo = require('@react-native-async-storage/async-storage');
  return modulo.default ?? modulo;
}

export async function leerDibujos(): Promise<Record<string, string>> {
  try {
    return JSON.parse((await almacenamiento().getItem(CLAVE)) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export async function anotarDibujos(
  habitos: ReadonlyArray<{ habitoId?: string | null; systemKey?: string | null; iconKey?: string | null; title: string; dimension?: string | null }>,
): Promise<void> {
  if (habitos.length === 0) return;
  try {
    const dibujos = await leerDibujos();
    for (const h of habitos) {
      if (!h.habitoId) continue;
      const datos: DatosDeLaIlustracion = { systemKey: h.systemKey, iconKey: h.iconKey, titulo: h.title, dimension: h.dimension };
      dibujos[h.habitoId] = ilustracionDeHabito(datos);
    }
    await almacenamiento().setItem(CLAVE, JSON.stringify(dibujos));
  } catch {
    // Sin esto la pantalla usa el dibujo que sale del título.
  }
}
