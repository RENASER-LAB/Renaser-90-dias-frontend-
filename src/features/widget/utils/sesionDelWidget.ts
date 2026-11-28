/**
 * Spec 059 FR-017: qué hace el anfitrión del widget según el estado de la sesión.
 * Mientras se rehidrata la sesión guardada `user` es `null` y `isAuthenticated` es `false`, pero eso NO es «sin sesión»: publicar
 * «Entra a NaSer» en ese instante pisaba la copia buena en cada arranque (el widget pintaba sus acciones y a los segundos volvía a
 * «Entra a NaSer»). Solo se dice «sin sesión» cuando la rehidratación ya terminó y de verdad no hay usuario.
 */
export function queHacerConLaSesion(s: { sesionCargando: boolean; isAuthenticated: boolean; userId: string | null }): 'esperar' | 'sin-sesion' | 'con-sesion' {
  if (s.sesionCargando) return 'esperar';
  return s.isAuthenticated && s.userId ? 'con-sesion' : 'sin-sesion';
}
