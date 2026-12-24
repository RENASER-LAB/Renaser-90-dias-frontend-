/** Algo@algo.algo, sin espacios. Lo demás lo decide el servidor, pero su mensaje de formato («email: debe ser una dirección…») no es para la persona. */
const FORMA_DE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const tieneFormaDeCorreo = (correo: string): boolean => FORMA_DE_CORREO.test(correo.trim());
