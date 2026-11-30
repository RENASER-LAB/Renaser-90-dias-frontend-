import { useCallback, useEffect, useRef, useState } from 'react';

import { Alert } from '../../../components/Alerta';
import { mensajeDeError } from '../../../services/http/apiClient';
import { tacto } from '../../../utils/tacto';
import { useFormacionDeLaComunidad } from '../../formaciones/hooks/useFormacionDeLaComunidad';
import { useRecargarAlVolverLaSenal } from '../../sinRed/useRecargarAlVolverLaSenal';
import { mensajeDeCargaEnLinea } from '../../sinRed/utils/sinSenal';
import { avisarMuroModerado } from '../../community/events/muroModerado';
import { leerDenuncia, listarDenuncias, resolverDenuncia } from '../api/moderacionApi';
import type { AccionDeResolucion, DenunciaDeLaBandeja, DetalleDeDenuncia } from '../types/moderacion.types';

export type FiltroDeLaBandeja = 'ABIERTA' | 'RESUELTA';

/**
 * «Denuncias» de Administración (spec 061, solo quien atiende: ADMIN y ALCHEMIST). La lista por estado y formación, paginada con
 * cursor; una lectura vieja no pisa a la nueva (`lectura`); «ver más» no borra lo que ya se ve. El detalle se pide al tocar una fila y
 * resolver es un pedido a la vez (`enCurso`). Nada del denunciante pasa por acá: el servidor no lo manda.
 */
export function useBandejaDeDenuncias() {
  const { formation, listo: formacionLista } = useFormacionDeLaComunidad();
  const [filtro, setFiltro] = useState<FiltroDeLaBandeja>('ABIERTA');
  const [filas, setFilas] = useState<DenunciaDeLaBandeja[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const [falloAlTraerMas, setFalloAlTraerMas] = useState(false);
  const [detalle, setDetalle] = useState<DetalleDeDenuncia | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [falloDelDetalle, setFalloDelDetalle] = useState<string | null>(null);
  const [resolviendo, setResolviendo] = useState<AccionDeResolucion | null>(null);
  const [aviso, setAviso] = useState<{ clave: number; texto: string } | null>(null);
  const lectura = useRef(0);
  const lecturaDelDetalle = useRef(0);
  const enCurso = useRef(false);
  const pidiendoMas = useRef(false);

  const cargar = useCallback(async () => {
    if (!formacionLista) return;
    const mia = ++lectura.current;
    setCargando(true);
    setFallo(null);
    setFalloAlTraerMas(false);
    try {
      const pagina = await listarDenuncias({ estado: filtro, formacion: formation });
      if (mia !== lectura.current) return;
      setFilas(pagina.filas);
      setCursor(pagina.siguiente);
    } catch (e) {
      if (mia === lectura.current) setFallo(mensajeDeCargaEnLinea(e, 'No pudimos cargar las denuncias.'));
    } finally {
      if (mia === lectura.current) setCargando(false);
    }
  }, [filtro, formation, formacionLista]);

  useEffect(() => {
    void cargar();
    return () => {
      lectura.current += 1;
    };
  }, [cargar]);

  useRecargarAlVolverLaSenal(cargar, fallo !== null);

  const traerMas = useCallback(async () => {
    if (cursor === null || pidiendoMas.current) return;
    pidiendoMas.current = true;
    setCargandoMas(true);
    setFalloAlTraerMas(false);
    const mia = lectura.current;
    try {
      const pagina = await listarDenuncias({ estado: filtro, formacion: formation, cursor });
      if (mia !== lectura.current) return;
      setFilas(previas => {
        const yaEstan = new Set((previas ?? []).map(f => f.id));
        return [...(previas ?? []), ...pagina.filas.filter(f => !yaEstan.has(f.id))];
      });
      setCursor(pagina.siguiente);
    } catch {
      if (mia === lectura.current) setFalloAlTraerMas(true);
    } finally {
      pidiendoMas.current = false;
      setCargandoMas(false);
    }
  }, [cursor, filtro, formation]);

  const abrir = useCallback(async (id: string) => {
    const mia = ++lecturaDelDetalle.current;
    setAbierta(id);
    setDetalle(null);
    setFalloDelDetalle(null);
    setCargandoDetalle(true);
    try {
      const d = await leerDenuncia(id);
      if (mia === lecturaDelDetalle.current) setDetalle(d);
    } catch (e) {
      if (mia === lecturaDelDetalle.current) setFalloDelDetalle(mensajeDeCargaEnLinea(e, 'No pudimos cargar esta denuncia.'));
    } finally {
      if (mia === lecturaDelDetalle.current) setCargandoDetalle(false);
    }
  }, []);

  const cerrar = useCallback(() => {
    lecturaDelDetalle.current += 1;
    setAbierta(null);
    setDetalle(null);
    setFalloDelDetalle(null);
  }, []);

  const resolver = useCallback(
    async (accion: AccionDeResolucion) => {
      if (!abierta || enCurso.current) return;
      enCurso.current = true;
      setResolviendo(accion);
      const id = abierta;
      try {
        await resolverDenuncia(id, accion);
        tacto.logro();
        setFilas(previas => (previas ? previas.filter(f => f.id !== id) : previas));
        setAviso({ clave: Date.now(), texto: accion === 'DESESTIMAR' ? 'Denuncia desestimada' : 'Denuncia resuelta' });
        // Si se ocultó o se eliminó algo del Muro, el Muro se relee solo.
        avisarMuroModerado();
        cerrar();
      } catch (e) {
        tacto.error();
        Alert.alert('No se pudo resolver', mensajeDeError(e, 'No se pudo resolver la denuncia. Inténtalo de nuevo.'));
      } finally {
        enCurso.current = false;
        setResolviendo(null);
      }
    },
    [abierta, cerrar],
  );

  /** «Eliminar para siempre» y «Suspender a la persona» no se deshacen: piden confirmación. */
  const confirmarYResolver = useCallback(
    (accion: 'ELIMINAR' | 'SUSPENDER') => {
      if (enCurso.current) return;
      const eliminar = accion === 'ELIMINAR';
      Alert.alert(
        eliminar ? '¿Eliminar esto para siempre?' : '¿Suspender a esta persona?',
        eliminar ? 'No se puede deshacer.' : 'No podrá entrar a la app hasta que la reactives desde Administración.',
        [
          { text: eliminar ? 'Eliminar para siempre' : 'Suspender', style: 'destructive', onPress: () => void resolver(accion) },
          { text: 'Cancelar', style: 'cancel' },
        ],
      );
    },
    [resolver],
  );

  return {
    filtro,
    setFiltro,
    filas,
    cargando,
    cargandoMas,
    fallo,
    falloAlTraerMas,
    hayMas: cursor !== null,
    recargar: cargar,
    traerMas,
    abierta,
    detalle,
    cargandoDetalle,
    falloDelDetalle,
    resolviendo,
    aviso,
    cerrarAviso: () => setAviso(null),
    abrir,
    cerrar,
    resolver,
    confirmarYResolver,
  };
}
