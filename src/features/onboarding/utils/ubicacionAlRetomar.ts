import { LocationService } from '../../../services/locationService';

/** Los cuatro niveles de «¿Dónde vives?» tal como los muestra la cascada. */
export interface UbicacionDeLaFicha {
  pais: string;
  departamento: string;
  ciudad: string;
  distrito: string;
}

/**
 * La ubicación coherente al retomar la Ficha Inicial desde el servidor (#247).
 *
 * El servidor guarda `country`, `city` y `district`, pero nunca el departamento (el catálogo de `identidad_operativa` no tiene esa pregunta).
 * Sin borrador local, la ficha volvía con la ciudad y el distrito llenos y «Depto / Estado: Seleccionar»: una ciudad sin su departamento, que
 * además se vacía al tocar el departamento (#239). Acá se arregla sin tocar el servidor:
 *
 * - **El departamento sale de la ciudad** con el catálogo de la app (`LocationService.departamentoDeLaCiudad`).
 * - **Si no se puede decir con certeza** (la ciudad no está en el catálogo, está en más de un departamento o el país no tiene catálogo) no se
 *   inventa: departamento, ciudad y distrito quedan vacíos, para elegirlos de nuevo en la cascada. La cascada es de arriba abajo: ni una ciudad
 *   sin departamento ni un distrito sin ciudad. Lo ya guardado en el servidor no se toca hasta que la persona elige y guarda.
 * - **Sin ciudad** el distrito tampoco se muestra (queda vacío) y el departamento que ya hubiera se respeta.
 * - **Si la ficha ya traía un departamento** (la persona lo eligió antes en esta misma sesión), es suyo y no se discute.
 *
 * Solo toca departamento, ciudad y distrito: el país y la dirección siguen como estaban.
 */
export function ubicacionCoherenteAlRetomar(entrada: UbicacionDeLaFicha): Pick<UbicacionDeLaFicha, 'departamento' | 'ciudad' | 'distrito'> {
  const ciudad = entrada.ciudad.trim();
  if (!ciudad) return { departamento: entrada.departamento, ciudad: '', distrito: '' };
  if (entrada.departamento) return { departamento: entrada.departamento, ciudad: entrada.ciudad, distrito: entrada.distrito };
  const departamento = LocationService.departamentoDeLaCiudad(entrada.pais, ciudad);
  return departamento
    ? { departamento, ciudad: entrada.ciudad, distrito: entrada.distrito }
    : { departamento: '', ciudad: '', distrito: '' };
}
