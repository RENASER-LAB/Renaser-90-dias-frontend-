/** Qué se denuncia (spec 061). Los valores son los del servidor (`POST /api/v1/reports`). */
export type TipoDeObjetivo = 'PUBLICACION' | 'COMENTARIO' | 'MENSAJE' | 'PERSONA';

/** Sobre qué se abrió el «…»: lo justo para denunciar o bloquear. Nunca lleva a quien mira. */
export type DestinoDeModeracion = {
  tipo: TipoDeObjetivo;
  objetivoId: string;
  /** Solo en un mensaje: la conversación donde está (el servidor la usa para el contexto). */
  conversacionId?: string | null;
  /** Quien escribió lo denunciado. `null` si el servidor no lo mandó: sin él no se ofrece bloquear. */
  autorId: string | null;
  autorNombre: string;
};

export type TipoDeBloqueo = 'BLOQUEO' | 'SILENCIO';
export type EstadoDeBloqueo = 'ACTIVO' | 'EN_PAUSA' | 'SILENCIADA';

export type PersonaBloqueada = {
  usuarioId: string;
  nombre: string;
  avatarUrl: string | null;
  tipo: TipoDeBloqueo;
  estado: EstadoDeBloqueo;
};

export type ReglasDeLaComunidad = {
  version: number;
  texto: string;
  correo: string;
  plazoHoras: number;
  aceptada: boolean;
  /** El texto vigente es un borrador que el dueño todavía no aprobó. */
  borrador: boolean;
  /** El servidor exige aceptar las normas para publicar (interruptor `muro.normas`). */
  exigidas: boolean;
};

export type EstadoDeDenuncia = 'ABIERTA' | 'RESUELTA' | 'DESESTIMADA';
export type AccionDeResolucion = 'OCULTAR' | 'ELIMINAR' | 'SUSPENDER' | 'DESESTIMAR';

/** Una fila de la bandeja de Administración. Sin denunciantes: el servidor no los manda y la app no los pide. */
export type DenunciaDeLaBandeja = {
  id: string;
  tipo: TipoDeObjetivo;
  motivoPrincipal: string;
  personas: number;
  /** Instante en que vence el plazo (ISO), o `null`. */
  venceEn: string | null;
  prioridadAlta: boolean;
  formacion: string | null;
  estado: EstadoDeDenuncia;
  ocultadaSola: boolean;
};

export type DetalleDeDenuncia = DenunciaDeLaBandeja & {
  copiaTexto: string | null;
  copiaMediaUrl: string | null;
  motivos: { motivo: string; cantidad: number }[];
  contexto: { autor: string; texto: string }[];
  autorNombre: string | null;
  accion: string | null;
};
