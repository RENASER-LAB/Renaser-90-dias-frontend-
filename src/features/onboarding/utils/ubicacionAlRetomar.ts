import { LocationService } from '../../../services/locationService';

/**
 * El departamento de la Ficha Inicial al retomarla desde el servidor (#247).
 *
 * El servidor guarda `country`, `city` y `district`, pero nunca el departamento (el catálogo de `identidad_operativa` no tiene esa pregunta).
 * Sin borrador local, la ficha volvía con la ciudad y el distrito llenos y «Depto / Estado: Seleccionar»: una ciudad sin su departamento, que
 * además se vacía al tocar el departamento (#239). Acá solo se completa el departamento, y solo cuando es seguro:
 *
 * - **Si la ficha ya traía un departamento** (la persona lo eligió antes en esta misma sesión), es suyo y no se discute.
 * - **Si la ciudad está en el catálogo de la app** en un solo departamento de ese país, ese es el departamento
 *   (`LocationService.departamentoDeLaCiudad`).
 * - **Si no se puede decir con certeza** (la ciudad no está en el catálogo, como las del buscador de Google; está en más de un departamento; o el
 *   país no tiene catálogo) el departamento queda vacío, como antes de este arreglo. La ciudad y el distrito NO se tocan: se conservan tal como
 *   vienen del servidor, para no hacer perder a nadie lo que escribió cada vez que retoma la ficha.
 */
export function departamentoAlRetomar(entrada: { pais: string; departamento?: string; ciudad: string }): string {
  if (entrada.departamento) return entrada.departamento;
  if (!entrada.ciudad.trim()) return '';
  return LocationService.departamentoDeLaCiudad(entrada.pais, entrada.ciudad) ?? '';
}
