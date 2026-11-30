/**
 * El plazo de atención de una denuncia (spec 061, FR-018) como lo lee Administración: «Vence en 18 h», «Vence en 40 min» o, ya
 * pasado, «Venció hace 2 h» (el rojo lo decide quien dibuja con `vencida`). El reloj entra por parámetro: sin él no hay prueba.
 */
export type PlazoDeDenuncia = { texto: string; vencida: boolean };

export function plazoDeLaDenuncia(venceEn: string | null, ahoraMs: number): PlazoDeDenuncia | null {
  if (!venceEn) return null;
  const vence = Date.parse(venceEn);
  if (Number.isNaN(vence)) return null;
  const falta = vence - ahoraMs;
  const vencida = falta <= 0;
  const minutos = Math.floor(Math.abs(falta) / 60_000);
  const cantidad = minutos >= 60 ? `${Math.floor(minutos / 60)} h` : `${Math.max(1, minutos)} min`;
  return { texto: vencida ? `Venció hace ${cantidad}` : `Vence en ${cantidad}`, vencida };
}

export function textoDePersonas(personas: number): string {
  return personas === 1 ? '1 persona' : `${personas} personas`;
}

export const ETIQUETA_DE_TIPO: Record<string, string> = {
  PUBLICACION: 'Publicación',
  COMENTARIO: 'Comentario',
  MENSAJE: 'Mensaje',
  PERSONA: 'Persona',
};
